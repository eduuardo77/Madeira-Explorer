/**
 * Check content/pois.json before it reaches a phone (T-040, supports T-066).
 *
 *     node tools/validate-content.mjs
 *
 * Curating 150–250 places by hand is weeks of work, and the mistakes it
 * produces are the quiet kind: a category typo, a copy-pasted id, a longitude
 * missing its minus sign. On a phone each of those costs one stamp that never
 * fires, discovered — if ever — by a tourist on holiday. This catches them on a
 * laptop in under a second.
 *
 * It reuses the app's own parser rather than reimplementing the rules, so the
 * two can never drift apart. Node strips the TypeScript types as it loads it;
 * nothing needs building.
 *
 * On top of the app's rules it adds the checks that only matter to a human
 * curating the list — island bounds, levadas missing an end, places suspiciously
 * close together — plus a progress report against the 150–250 target.
 */

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { degreesToRing, pointInPolygon } from './lib/geo.mjs';

// Node grumbles once about `app/package.json` not declaring `"type": "module"`
// when it loads a TypeScript file from there. It cannot declare it — Expo's own
// config files are CommonJS — and the warning says nothing useful to anybody
// running this tool, so it is swallowed. That is also why the parser is
// imported dynamically below: a static import would run before this line.
process.removeAllListeners('warning');

const { countByCategory, parseContentPack } = await import(
  '../app/src/content/contentPack.ts'
);
// The app's own haversine, for the same reason as the parser: two definitions
// of "how far apart are two points" would let a curator's duplicate check
// disagree with what the phone actually does.
const { distanceM } = await import('../app/src/recording/distance.ts');
// The medal sets' own parser and checks, for the same reason: the validator and
// the phone must agree on what a medal is (T-234).
const { medalContentProblems, medalTitleGaps, parseMedalPack } = await import('../app/src/content/medalPack.ts');
// The stamp's own measure, so a short band name is checked against what the
// phone draws (T-331).
const { labelFitsBand } = await import('../app/src/passport/stampArt.ts');

const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);

// Takes an optional path, so a work-in-progress list can be checked without
// touching the real one: `node tools/validate-content.mjs draft.json`
const packPath =
  process.argv[2] === undefined
    ? path.join(repositoryRoot, 'content', 'pois.json')
    : path.resolve(process.argv[2]);

/**
 * The archipelago, with room to spare. Same box the OSM survey uses
 * (tools/osm-survey.py) so the two agree about what "in Madeira" means.
 * Island knowledge belongs here in `tools/`, never in `app/` (D-017).
 */
const BOUNDS = { south: 32.4, west: -17.32, north: 33.2, east: -16.2 };

/**
 * The curated canvas: **60–100 places, aiming at 80** (D-049).
 *
 * ⚠ This was 150–250 (D-002, CONTEXT §4.1) until 2026-08-12. It was cut because
 * of arithmetic nobody had done: a busy 7-day trip takes in perhaps 25–45
 * places, so against 250 a visitor finished around a tenth full and the
 * souvenir read `31 / 250`. That is the *same* failure CONTEXT §4.1 used to
 * reject island-wide road coverage — "the map would stay ~95% dark" — at a
 * smaller scale. At 80 the same trip finishes a third to half full, and the
 * headline reads `31 / 80`.
 */
const TARGET_MIN_PLACES = 60;
const TARGET_MAX_PLACES = 100;

/** Below this, two places are probably one place entered twice. */
const SUSPICIOUSLY_CLOSE_M = 100;

/**
 * Below this, two places of the same kind whose names contain one another are
 * probably one place under two names. See the check for why all three
 * conditions are needed.
 */
const DUPLICATE_NAME_M = 1000;

/**
 * How far outside its region a place may sit before it is the coordinate's
 * fault rather than the file's (T-067).
 *
 * `content/regions.json` is simplified at ~22 m, and a municipality boundary is
 * the shoreline, so a clifftop viewpoint can legitimately measure a few tens of
 * metres out to sea. Twice the tolerance is the slack; past it, the place is
 * genuinely in the water — and a geofence in the water is a stamp that cannot
 * be earned by standing at the place, which is the whole mechanic.
 */
const OFFSHORE_SLACK_M = 50;

const errors = [];
const warnings = [];

/**
 * The region boundaries, as `{ id, name, polygons }`.
 *
 * Missing is a warning rather than an error: the boundaries are derived from
 * OSM and can be rebuilt in a minute, and a curator checking a draft list
 * should not be blocked by a file they did not touch.
 */
async function readRegions() {
  const regionPath = path.resolve(repositoryRoot, 'content', 'regions.json');
  let raw;
  try {
    raw = JSON.parse(await readFile(regionPath, 'utf8'));
  } catch {
    warn('regions.json', 'missing or unreadable - run: node tools/build-regions.mjs');
    return [];
  }

  return (raw.features ?? []).flatMap((feature) => {
    const { id, name, islandId } = feature?.properties ?? {};
    const geometry = feature?.geometry;
    if (typeof id !== 'string' || typeof name !== 'string') {
      return [];
    }
    // One feature per region, whether the region is one island or several.
    const polygons =
      geometry?.type === 'Polygon'
        ? [geometry.coordinates]
        : geometry?.type === 'MultiPolygon'
          ? geometry.coordinates
          : [];
    return polygons.length === 0 ? [] : [{ id, name, islandId, polygons }];
  });
}

/** A `[lon, lat]` for a place: its first geofence. */
function pointOf(place) {
  const first = place.geofences[0];
  return first === undefined ? null : [first.lon, first.lat];
}

/** How far outside every region a point is, in metres. */
function metresOutside(point, regions) {
  let degrees = Infinity;
  for (const region of regions) {
    for (const polygon of region.polygons) {
      for (const ring of polygon) {
        degrees = Math.min(degrees, degreesToRing(point, ring));
      }
    }
  }
  return Math.round(degrees * 111000);
}

function error(where, message) {
  errors.push(`${where}: ${message}`);
}

function warn(where, message) {
  warnings.push(`${where}: ${message}`);
}

async function main() {
  let raw;
  try {
    raw = JSON.parse(await readFile(packPath, 'utf8'));
  } catch (cause) {
    console.error(`Could not read ${packPath}\n  ${cause.message}`);
    process.exit(1);
  }

  let parsed;
  try {
    parsed = parseContentPack(raw);
  } catch (cause) {
    // Structural failure. The app would refuse to start on this.
    console.error(`content/pois.json is not a usable content pack:\n  ${cause.message}`);
    process.exit(1);
  }

  // Everything the app itself would drop.
  for (const problem of parsed.problems) {
    // A bad `why` line or `walk` is dropped and its place kept (T-201, review
    // H), so it is a warning: the error list means "this place will not reach the app".
    if (problem.problem.startsWith('`why') || problem.problem.startsWith('`walk') || problem.problem.startsWith('`bandName')) {
      warn(problem.where, problem.problem);
    } else {
      error(problem.where, problem.problem);
    }
  }

  const places = parsed.pack.places;

  // --- checks the app does not make, because only a curator can act on them ---

  // A short band name exists only to print whole (T-331); one that is still
  // cut, or that the full name never needed, is a curation mistake.
  for (const place of places) {
    if (place.bandName === undefined) continue;
    if (!labelFitsBand(place.name, place.category, place.bandName)) {
      warn(place.id, `bandName "${place.bandName}" is still cut on the stamp's band`);
    } else if (labelFitsBand(place.name, place.category)) {
      warn(place.id, `bandName "${place.bandName}" is not needed: the full name already fits`);
    }
  }

  const allGeofences = [];
  for (const place of places) {
    for (const geofence of place.geofences) {
      allGeofences.push({ place, geofence });
    }

    if (
      !place.geofences.some(
        (geofence) =>
          geofence.lat >= BOUNDS.south &&
          geofence.lat <= BOUNDS.north &&
          geofence.lon >= BOUNDS.west &&
          geofence.lon <= BOUNDS.east
      )
    ) {
      error(place.id, 'no geofence is inside the Madeira archipelago — check the signs');
    }

    if (place.category === 'levada') {
      const roles = place.geofences.map((geofence) => geofence.role);
      if (!roles.includes('start') || !roles.includes('end')) {
        // A levada stamp means "you walked the whole thing" (D-009). One
        // geofence would award it to somebody who parked at the trailhead.
        warn(
          place.id,
          'a levada should have a `start` and an `end` geofence — one alone awards the stamp for arriving'
        );
      }
    } else if (place.geofences.length > 1) {
      warn(place.id, `${place.geofences.length} geofences on a ${place.category}; is that intended?`);
    }
  }

  // Two places on top of each other is nearly always the same place twice.
  for (let i = 0; i < allGeofences.length; i += 1) {
    for (let j = i + 1; j < allGeofences.length; j += 1) {
      const a = allGeofences[i];
      const b = allGeofences[j];
      if (a.place.id === b.place.id) {
        continue;
      }
      const metres = distanceM(a.geofence, b.geofence);
      if (metres < SUSPICIOUSLY_CLOSE_M) {
        warn(
          `${a.geofence.id} / ${b.geofence.id}`,
          `${Math.round(metres)} m apart — duplicate, or two stamps for one arrival?`
        );
      }
    }
  }

  // Two stamps for one place, which the 100 m check above cannot see.
  //
  // ⚠ **Found by this: `Cabo Girão` and `Monumento Natural do Cabo Girão`,
  // 745 m apart** — the cliff and its protected-area designation, curated as
  // two landmarks. A visitor who walks to the skywalk would earn one of them
  // and wonder about the other.
  //
  // The rule is deliberately narrow, because the loose version is useless
  // here: half the island's places share a word with their neighbour, and
  // legitimately — *Calheta* the village and *Praia da Calheta* its beach,
  // *Caniçal* and *Levada do Caniçal*. What is suspicious is all three of
  // **same category**, one name **wholly contained** in the other, and **under
  // a kilometre apart**. *Câmara de Lobos* and *Estreito de Câmara de Lobos*
  // are two real villages and clear it on distance, at 2.5 km.
  for (let i = 0; i < places.length; i += 1) {
    for (let j = i + 1; j < places.length; j += 1) {
      const a = places[i];
      const b = places[j];
      if (a.category !== b.category) {
        continue;
      }
      const wordsOf = (place) =>
        place.name
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, ' ')
          .trim()
          .split(' ');
      const [shorter, longer] =
        a.name.length <= b.name.length ? [a, b] : [b, a];
      const longerWords = wordsOf(longer);
      if (!wordsOf(shorter).every((word) => longerWords.includes(word))) {
        continue;
      }
      const metres = distanceM(a.geofences[0], b.geofences[0]);
      if (metres < DUPLICATE_NAME_M) {
        warn(
          `${a.id} / ${b.id}`,
          `two ${a.category}s ${Math.round(metres)} m apart, and one name contains the other — the same place twice?`
        );
      }
    }
  }

  // --- report ---

  // Departure points (T-099): monitored, never stampable. A pack with none
  // simply never ends a trip at an airport, which is worth saying out loud
  // rather than leaving as a silent gap.
  for (const point of parsed.pack.departurePoints) {
    if (
      point.lat < BOUNDS.south ||
      point.lat > BOUNDS.north ||
      point.lon < BOUNDS.west ||
      point.lon > BOUNDS.east
    ) {
      error(point.id, 'departure point is outside the Madeira archipelago');
    }
    // A departure circle over a place people stop at ends their trip there: the
    // Funchal ferry terminal's 500 m reached the hotels and restaurants by the
    // marina, and a two-hour lunch ended the lead's trip (18 Oct 2026).
    for (const { place, geofence } of allGeofences) {
      const metres = distanceM(point, geofence);
      if (metres < point.radiusM) {
        error(point.id, `departure circle reaches ${place.id} (${Math.round(metres)} m away): a long stop there would end the trip`);
      }
    }
  }
  if (parsed.pack.departurePoints.length === 0) {
    warn(
      'departurePoints',
      'none defined - no trip will ever end at an airport (D-012, T-099)'
    );
  }

  // The pack's own name for where it covers (T-116a). Absent is legal and the
  // app falls back to generic copy, but it is almost certainly an oversight —
  // the reveal notification is the best moment in the product (D-012) and
  // "Your map is ready" is a colder sentence than it needs to be.
  if (parsed.pack.destination === null) {
    warn(
      'destination',
      'not set - the reveal will say "Your map is ready" rather than naming the place'
    );
  }

  // The product that unlocks the passport (T-156b, D-089). Absent means the
  // app offers nothing to buy, which for this pack would be a release with no
  // way to pay: an error, not a warning.
  if (parsed.pack.productId === null) {
    error('productId', 'not set - the passport could never be unlocked (D-089)');
  }

  // The founder window (T-233). Null until the public release sets the date;
  // `tools/smoke-release.mjs` refuses a release while it is, so here it is
  // only a reminder. Absent altogether means the pack offers no founder stamp.
  if (parsed.pack.founderWindow === null) {
    warn('founderWindow', 'not set - nobody can ever earn the founder stamp (D-089 rule 6)');
  } else if (parsed.pack.founderWindow.start === null) {
    warn('founderWindow', 'start is null - nobody is a founder until the public release sets it');
  }

  // Every levada should have a course to draw (D-055). A missing one is not a
  // broken pack — the card still works, it just shows a marker and no walk —
  // but it is invisible in the app and obvious here, which is the right place
  // for it to be noticed. Almost always a spelling difference against OSM.
  const levadas = places.filter((place) => place.category === 'levada');
  if (levadas.length > 0) {
    const coursePath = path.resolve(repositoryRoot, 'content', 'levadas.json');
    let courses = new Set();
    try {
      const raw = JSON.parse(await readFile(coursePath, 'utf8'));
      for (const feature of raw.features ?? []) {
        const id = feature?.properties?.placeId;
        if (typeof id === 'string') {
          courses.add(id);
        }
      }
    } catch {
      warn(
        'levadas.json',
        'missing or unreadable - run: node tools/build-levadas.mjs'
      );
    }

    for (const levada of levadas) {
      if (!courses.has(levada.id)) {
        warn(
          levada.id,
          `no course in levadas.json, so "Show on map" draws a marker and no walk. ` +
            `Check the name against OSM, then re-run: node tools/build-levadas.mjs`
        );
      }
    }
  }

  // Every place should be in the region it claims, and every region should
  // exist (T-067). `regionId` is derived from the boundaries rather than typed,
  // so a mismatch means the boundaries or the coordinates moved since the last
  // build — not that somebody made a judgement call.
  const regions = await readRegions();
  const regionNames = new Map(regions.map((region) => [region.id, region.name]));

  // A hidden island (D-024, T-067a) must be one regions.json knows, or the
  // gate has nothing to hide and nothing to detect arrival on.
  for (const [where, ids] of [
    ['hiddenIslands', parsed.pack.hiddenIslands],
    ['islandPassports', parsed.pack.islandPassports],
  ]) {
    for (const islandId of ids) {
      if (regions.length > 0 && !regions.some((region) => region.islandId === islandId)) {
        error(where, `"${islandId}" is no region's islandId in regions.json`);
      }
    }
  }

  for (const place of places) {
    if (regions.length === 0) {
      break;
    }
    if (!regionNames.has(place.regionId)) {
      error(
        place.id,
        `region "${place.regionId}" is not in regions.json — run: node tools/build-regions.mjs --assign`
      );
    }

    const point = pointOf(place);
    if (point === null) {
      continue;
    }

    const containing = regions.find((region) =>
      region.polygons.some((polygon) => pointInPolygon(point, polygon))
    );
    if (containing !== undefined) {
      if (containing.id !== place.regionId) {
        error(
          place.id,
          `sits in ${containing.name} but is filed under "${place.regionId}" — run: node tools/build-regions.mjs --assign`
        );
      }
      continue;
    }

    // Outside every boundary. Distance decides whether that is the simplified
    // shoreline or a coordinate in the sea.
    const metres = metresOutside(point, regions);
    if (metres > OFFSHORE_SLACK_M) {
      warn(
        place.id,
        `${metres} m out to sea — no geofence there can be reached on foot. Check the coordinate against OSM.`
      );
    }
  }

  // The set medals (T-234, OQ-3): every entry parses, every region exists,
  // and every set has at least three places. Checked against the pack here
  // because a medal for one stop is not a set, and a typo in a region id would
  // otherwise be a medal nobody could ever earn.
  const medalPath = path.resolve(repositoryRoot, 'content', 'medals.json');
  let medalRaw = null;
  try {
    medalRaw = JSON.parse(await readFile(medalPath, 'utf8'));
  } catch {
    error('medals.json', 'missing or unreadable - the passport would have no set medals (D-089)');
  }
  if (medalRaw !== null) {
    const medalPack = parseMedalPack(medalRaw);
    for (const problem of medalPack.problems) {
      error(problem.where, problem.problem);
    }
    for (const gap of medalTitleGaps(medalPack.medals)) {
      warn('medals.json', gap);
    }
    if (regions.length > 0) {
      for (const problem of medalContentProblems(medalPack.medals, places, new Set(regionNames.keys()))) {
        error('medals.json', problem);
      }
    }
  }

  const byCategory = countByCategory(parsed.pack);
  const byRegion = new Map();
  for (const place of places) {
    byRegion.set(place.regionId, (byRegion.get(place.regionId) ?? 0) + 1);
  }

  const shownPath = path.relative(repositoryRoot, packPath).replace(/\\/g, '/');
  console.log(`${shownPath} — ${places.length} places, ${allGeofences.length} geofences, ${parsed.pack.departurePoints.length} departure points\n`);

  console.log('By category (D-027 — the passport has exactly these five rows):');
  for (const [category, count] of Object.entries(byCategory)) {
    const bar = '█'.repeat(Math.min(40, count));
    console.log(`  ${category.padEnd(10)} ${String(count).padStart(4)}  ${bar}`);
  }

  if (byRegion.size > 0) {
    // Named, because a slug is not what the user will read and a region with
    // no name here is a region that does not exist (D-027, T-067).
    console.log('\nBy region (the map screen’s "where next", D-027):');
    const sorted = [...byRegion.entries()].sort((a, b) => b[1] - a[1]);
    for (const [regionId, count] of sorted) {
      const name = regionNames.get(regionId) ?? `${regionId} — UNKNOWN REGION`;
      console.log(`  ${name.padEnd(24)} ${String(count).padStart(4)}`);
    }
  }

  // T-201: the "why go" line. A place without one is counted, not warned
  // about — the card simply has a line fewer. A place with some languages and
  // not others *is* warned about: the card shows nothing in the missing one.
  const WHY_LANGUAGES = ['en', 'pt', 'de'];
  // Measured in the workbench 2026-09-24: the card's text is 324 px wide at
  // 17 px, and an 89-character line took 2 lines, so 140 is about 3-4. Room for
  // German, which runs longer; past it the line becomes the description the
  // card deliberately does not have (PlaceCardView).
  const WHY_MAX_CHARS = 140;
  let withWhy = 0;
  for (const place of places) {
    if (place.why === undefined) continue;
    withWhy += 1;
    const missing = WHY_LANGUAGES.filter((language) => place.why[language] === undefined);
    if (missing.length > 0) {
      warn(place.id, `\`why\` has no ${missing.join(', ')} — the card shows no line in that language`);
    }
    for (const [language, line] of Object.entries(place.why)) {
      if (line.length > WHY_MAX_CHARS) {
        warn(place.id, `\`why.${language}\` is ${line.length} characters; a card line is at most ${WHY_MAX_CHARS}`);
      }
    }
  }
  // T-283: a plain line with no line to be plain is a mistake in the pack.
  for (const place of places) {
    if (place.whyPlain === true && place.why === undefined) {
      warn(place.id, '`whyPlain` is set but the place has no `why` line');
    }
  }
  const plain = places.filter((place) => place.whyPlain === true).length;
  console.log(`\nWhy go (T-201): ${withWhy} of ${places.length} places have a line, ${plain} of them plain (no label).`);

  if (warnings.length > 0) {
    console.log(`\n${warnings.length} warning(s):`);
    for (const warning of warnings) {
      console.log(`  ? ${warning}`);
    }
  }

  if (errors.length > 0) {
    console.log(`\n${errors.length} error(s) — these places will NOT reach the app:`);
    for (const message of errors) {
      console.log(`  ✗ ${message}`);
    }
  }

  console.log('');
  if (errors.length > 0) {
    console.log('FAILED.');
    process.exit(1);
  }

  if (places.length === 0) {
    console.log('Valid, and empty. T-066 is where the places come from.');
  } else if (places.length < TARGET_MIN_PLACES) {
    console.log(
      `Valid. ${places.length} of the ${TARGET_MIN_PLACES}–${TARGET_MAX_PLACES} target (D-002) — ${TARGET_MIN_PLACES - places.length} to go.`
    );
  } else if (places.length > TARGET_MAX_PLACES) {
    console.log(
      `Valid, but ${places.length} is past the ${TARGET_MAX_PLACES} ceiling. A canvas that never fills is the risk D-002 exists to avoid.`
    );
  } else {
    console.log(`Valid, and within the ${TARGET_MIN_PLACES}–${TARGET_MAX_PLACES} target.`);
  }
}

await main();
