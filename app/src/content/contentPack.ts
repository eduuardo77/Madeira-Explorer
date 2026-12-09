/**
 * The content pack: reading it, and refusing to believe it (T-040).
 *
 * WHAT THIS IS FOR
 * ----------------
 * `content/pois.json` is the curated list of places (T-066) — the one part of
 * this project that cannot be bought, copied or generated, and the only place
 * Madeira knowledge is allowed to live (D-017, CONTEXT §6.1 calls the rule
 * absolute). This module turns that file into typed values the app can use, and
 * is the boundary where hand-edited JSON stops being trusted.
 *
 * WHY IT VALIDATES AT RUNTIME WHEN THE FILE IS COMPILED IN
 * -------------------------------------------------------
 * TypeScript will happily infer a type for an imported JSON file, and that type
 * is a lie: it describes what the file contained on the machine that ran `tsc`,
 * not what it contains after somebody hand-edits 200 rows at midnight. A
 * mistyped category or a duplicated id must degrade to "that one place is
 * missing", never to a recorder that crashes on launch — the recorder is the
 * irreplaceable part (D-010) and the content pack is not.
 *
 * So: structural nonsense throws (the caller cannot proceed and must not treat
 * it as "there are no places"), while individual bad rows are dropped and
 * counted. `tools/validate-content.mjs` is the other half of this — it applies
 * the same rules, plus the ones only a human curating the list would care
 * about, and it runs on a laptop before anything is built.
 *
 * Pure: no Expo, no SQLite, no clock, no import of the JSON itself. That is
 * what makes it unit-testable (`contentPack.test.ts`).
 */

import { isUsableCoordinate } from '../recording/distance.ts';
import type { GeofencePlace } from '../recording/geofenceSelection.ts';
import { isMechanismRegionId } from '../recording/geofenceSelection.ts';
import { LANGUAGES, type Language } from '../i18n/languages.ts';
import { parseWindowStart } from '../entitlement/founder.ts';

/**
 * The five categories, and there is deliberately no "Other" (D-027). A place
 * that fits nowhere is a signal about the place, not a missing row.
 */
export const CATEGORIES = [
  'viewpoint',
  'levada',
  'village',
  'beach',
  'landmark',
] as const;

export type Category = (typeof CATEGORIES)[number];

/**
 * Which end of a place a geofence represents.
 *
 * Almost everything is a `main` — you arrive, you get the stamp. Levadas are
 * the exception and the reason this field exists: a levada stamp means "you
 * walked the whole thing", which is a trailhead crossing and an exit crossing
 * (D-009). Encoding that in the content pack rather than in code keeps the
 * award rules (T-071) retunable without re-curating anything.
 */
export const GEOFENCE_ROLES = ['main', 'start', 'end'] as const;

export type GeofenceRole = (typeof GEOFENCE_ROLES)[number];

export type PlaceGeofence = {
  /**
   * Globally unique across the whole pack, because this is the string that
   * lands in `geofence_event.poi_id` and is all the OS hands back to us.
   */
  id: string;
  role: GeofenceRole;
  lat: number;
  lon: number;
  radiusM: number;
};

export type Place = {
  id: string;
  /** Display name. The only field here a user ever reads. */
  name: string;
  category: Category;
  /**
   * The municipality this place is in — derived from the boundaries in
   * `content/regions.json`, never typed by hand (D-061).
   *
   * Feeds per-region progress, which v1 computes and does not show (D-062),
   * and the one region string a user does read: the line under the name on a
   * place card.
   */
  regionId: string;
  /** One for most places; a start and an end for a levada. */
  geofences: PlaceGeofence[];
  /**
   * One line on why the place is worth going to, per language (T-201, review
   * P1-4). Optional: a place without one shows a card with a line fewer. A
   * language missing here shows nothing in that language, never another
   * language's line — `validate-content.mjs` reports the gap.
   */
  why?: PlaceWhy;
  /**
   * True when the `why` line is a plain description (a route, where a place
   * is) rather than something surprising: the map's card then shows it without
   * the *Sabias?* label (T-283, the project lead's veto of a drafted list,
   * 2026-10-25). Absent means labelled.
   */
  whyPlain?: true;
  /**
   * An official walk's published figures (review H, 2026-10-09): a levada that
   * is a classified route (PR). Optional; most places have none, and a levada
   * with no official route has none either (only published figures).
   */
  walk?: PlaceWalk;
  /**
   * A shorter name for the stamp's band only, where the full one would print
   * cut (T-331, the lead's veto of a drafted list, 9 Dec 2026). The card, the
   * passport's lists and the screen reader keep `name`. Decoration like `why`:
   * a bad one is reported and dropped. Whether it fits the band is checked by
   * `validate-content.mjs`, which can reach the stamp's measure.
   */
  bandName?: string;
};

/**
 * A classified walk as its official page gives it: the route number, the
 * distance (one way when the page also gives `returnKm`), the expected time in
 * minutes, and the difficulty when stated. Figures exactly as published.
 */
export type PlaceWalk = {
  route: string;
  km: number;
  returnKm?: number;
  minutes: number;
  difficulty?: 'easy' | 'moderate';
};

/**
 * The founder window as content gives it: `start` a `YYYY-MM-DD` date (midnight
 * UTC) or null until the public release, `months` how long it stays open.
 */
export type FounderWindow = { start: string | null; months: number };

/** `{ en, pt, de }`, each optional. See `Place.why`. */
export type PlaceWhy = Partial<Record<Language, string>>;

/**
 * A place whose geofence ends the trip, not a place that earns a stamp
 * (D-012): the airports and the Funchal cruise terminal.
 *
 * Kept apart from `places` on purpose. They are monitored like anything else
 * — the geofence manager needs them in its window — but they must never be
 * judged by the stamp rules. "Congratulations, you collected Madeira Airport"
 * is not a reward.
 */
export type DeparturePoint = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  radiusM: number;
};

export type ContentPack = {
  formatVersion: number;
  /**
   * What to call the place this pack covers, as the user would say it —
   * "Madeira". Null when the pack does not name itself.
   *
   * ⚠ **This field is why D-017 can stay absolute.** The reveal notification
   * wants to say "Your Madeira map is ready", which is warmer than "Your map
   * is ready" and is the copy on the moment D-012 calls the best in the
   * product. Hardcoding it in `app/` would have meant shipping for anywhere
   * else required editing code rather than swapping a `content/` directory —
   * so the name lives here instead, and the app reads it (T-116a).
   *
   * D-042 reserved exactly this for the souvenir's title card and declined to
   * add a literal for it; the same field now serves both.
   */
  destination: string | null;
  /**
   * The Play product that unlocks this pack's passport (T-156b, D-089), or null
   * when the pack sells nothing. Content rather than code because a second
   * region would be a second product (D-017).
   *
   * ⚠ **A Play product ID is permanent:** it cannot be renamed, and a deleted one
   * cannot be reused. Change it here only together with Play Console.
   */
  productId: string | null;
  /**
   * When buying earns the founder stamp (T-233, D-089 rule 6), or null when
   * the pack offers none. `start` stays null until the public release sets it
   * (`entitlement/founder.ts` has the rule).
   */
  founderWindow: FounderWindow | null;
  /**
   * The last day of the launch price (D-110), `YYYY-MM-DD`, or null when there
   * is none. The app holds no price: this only dates the line that says so.
   */
  launchPriceUntil: string | null;
  /**
   * Islands hidden until the user has been there (D-024, T-067a), by the
   * `islandId` of `content/regions.json`. Empty when the pack hides nothing.
   * Since D-107 their stamps are also paid only, never one of the free five.
   */
  hiddenIslands: string[];
  /**
   * Islands with a passport of their own (D-109): their places are counted,
   * collected and given free stamps apart from the main island's, and they
   * earn one medal for the island. Empty when the pack has one passport.
   */
  islandPassports: string[];
  places: Place[];
  /** Optional: a pack with none simply never ends a trip by airport. */
  departurePoints: DeparturePoint[];
};

/** A row that was dropped, and why. Surfaced in the diary and the validator. */
export type ContentProblem = {
  where: string;
  problem: string;
};

export type ParsedContentPack = {
  pack: ContentPack;
  /** Rows dropped during parsing. Empty is the only acceptable state at release. */
  problems: ContentProblem[];
};

export const SUPPORTED_FORMAT_VERSION = 1;

/**
 * Radius bounds. Outside these a row is dropped rather than trusted.
 *
 * The floor exists because both platforms treat very small regions as
 * approximate, so a 10 m geofence is a stamp that never fires. The ceiling
 * exists because a 5 km "place" would award a stamp to somebody driving past on
 * the VR1, and a collection where that happens is worthless (CONTEXT §4.4).
 * Generosity within these bounds is encouraged — D-032 is explicit that missing
 * a levada is the worse failure.
 */
export const MIN_GEOFENCE_RADIUS_M = 40;
export const MAX_GEOFENCE_RADIUS_M = 2000;

class ContentPackError extends Error {}

/**
 * Parse and validate a content pack.
 *
 * Throws only when the file is structurally unusable. Individual bad places are
 * dropped and reported in `problems`.
 */
export function parseContentPack(raw: unknown): ParsedContentPack {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new ContentPackError('content pack is not a JSON object');
  }

  const root = raw as Record<string, unknown>;

  if (root.formatVersion !== SUPPORTED_FORMAT_VERSION) {
    throw new ContentPackError(
      `content pack formatVersion is ${String(root.formatVersion)}, expected ${SUPPORTED_FORMAT_VERSION}`
    );
  }

  if (!Array.isArray(root.places)) {
    throw new ContentPackError('content pack has no `places` array');
  }

  const problems: ContentProblem[] = [];
  const places: Place[] = [];
  const seenPlaceIds = new Set<string>();
  const seenGeofenceIds = new Set<string>();

  for (let index = 0; index < root.places.length; index += 1) {
    const place = parsePlace(
      root.places[index],
      index,
      seenPlaceIds,
      seenGeofenceIds,
      problems
    );
    if (place !== null) {
      places.push(place);
    }
  }

  const departurePoints: DeparturePoint[] = [];
  if (root.departurePoints !== undefined) {
    if (!Array.isArray(root.departurePoints)) {
      throw new ContentPackError('`departurePoints` is not an array');
    }
    for (let index = 0; index < root.departurePoints.length; index += 1) {
      const point = parseDeparturePoint(
        root.departurePoints[index],
        `departurePoints[${index}]`,
        seenGeofenceIds,
        problems
      );
      if (point !== null) {
        departurePoints.push(point);
        seenGeofenceIds.add(point.id);
      }
    }
  }

  return {
    pack: {
      formatVersion: SUPPORTED_FORMAT_VERSION,
      destination: parseDestination(root.destination, problems),
      productId: parseProductId(root.productId, problems),
      founderWindow: parseFounderWindow(root.founderWindow, problems),
      launchPriceUntil: parseLaunchPriceUntil(root.launchPriceUntil, problems),
      hiddenIslands: parseIslandList(root.hiddenIslands, 'hiddenIslands', problems),
      islandPassports: parseIslandList(root.islandPassports, 'islandPassports', problems),
      places,
      departurePoints,
    },
    problems,
  };
}

/**
 * The pack's own name for the place it covers.
 *
 * Absent is fine and is not a problem worth reporting — a pack that does not
 * name itself simply gets the generic copy. A *present but wrong* value is
 * reported, because it means somebody tried and the app is about to silently
 * ignore them.
 */
function parseDestination(
  raw: unknown,
  problems: ContentProblem[]
): string | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  if (typeof raw !== 'string' || raw.trim() === '') {
    problems.push({
      where: 'destination',
      problem: 'must be a non-empty string if present',
    });
    return null;
  }
  return raw.trim();
}

/**
 * `hiddenIslands` and `islandPassports`: island ids, as `regions.json` spells
 * them. Absent means none. A wrong entry is reported and dropped, which shows
 * that island rather than hiding it: a visible island is a smaller mistake than
 * a missing one.
 */
function parseIslandList(raw: unknown, where: string, problems: ContentProblem[]): string[] {
  if (raw === undefined || raw === null) {
    return [];
  }
  if (!Array.isArray(raw)) {
    problems.push({ where, problem: 'must be an array of island ids' });
    return [];
  }
  const ids: string[] = [];
  raw.forEach((id, index) => {
    if (typeof id !== 'string' || id.trim() === '') {
      problems.push({ where: `${where}[${index}]`, problem: 'must be a non-empty string' });
    } else if (!ids.includes(id.trim())) {
      ids.push(id.trim());
    }
  });
  return ids;
}

/** Play's rule for a product ID: a lowercase letter or digit, then those, `_` or `.`. */
const PRODUCT_ID = /^[a-z0-9][a-z0-9_.]*$/;

/** Absent sells nothing; present but invalid is reported, like the destination. */
function parseProductId(raw: unknown, problems: ContentProblem[]): string | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  if (typeof raw !== 'string' || !PRODUCT_ID.test(raw)) {
    problems.push({
      where: 'productId',
      problem: 'must be lowercase letters, digits, "_" or ".", starting with a letter or digit',
    });
    return null;
  }
  return raw;
}

/**
 * The launch price's last day (D-110): a `YYYY-MM-DD` date or absent. A typo
 * is reported and dropped, so it can never put the line up for good.
 */
function parseLaunchPriceUntil(raw: unknown, problems: ContentProblem[]): string | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'string' || parseWindowStart(raw) === null) {
    problems.push({ where: 'launchPriceUntil', problem: 'must be a real date written YYYY-MM-DD' });
    return null;
  }
  return raw;
}

/**
 * The founder window (T-233): `{ "start": "YYYY-MM-DD" | null, "months": n }`.
 *
 * `start` is null until the public release, and that is a valid pack: nobody
 * is a founder yet. A start that is not a real date, or a month count outside
 * 1 to 24, is reported and the whole window dropped, so a typo cannot quietly
 * hand the stamp to everybody or to nobody.
 */
function parseFounderWindow(raw: unknown, problems: ContentProblem[]): FounderWindow | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  const where = 'founderWindow';
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    problems.push({ where, problem: 'must be an object with "start" and "months"' });
    return null;
  }
  const { start, months } = raw as { start?: unknown; months?: unknown };
  if (typeof months !== 'number' || !Number.isInteger(months) || months < 1 || months > 24) {
    problems.push({ where, problem: '"months" must be a whole number from 1 to 24' });
    return null;
  }
  if (start === null || start === undefined) {
    return { start: null, months };
  }
  if (typeof start !== 'string' || parseWindowStart(start) === null) {
    problems.push({ where, problem: '"start" must be null or a real date written YYYY-MM-DD' });
    return null;
  }
  return { start, months };
}

/**
 * Departure points share the geofence id namespace with places — the OS hands
 * back one string and the app has to know which kind of thing it was.
 */
function parseDeparturePoint(
  raw: unknown,
  where: string,
  seenGeofenceIds: Set<string>,
  problems: ContentProblem[]
): DeparturePoint | null {
  const geofence = parseGeofence(raw, where, problems);
  if (geofence === null) {
    return null;
  }
  if (seenGeofenceIds.has(geofence.id)) {
    problems.push({ where, problem: `duplicate geofence id ${geofence.id}` });
    return null;
  }

  const row = raw as Record<string, unknown>;
  const name = row.name;
  if (typeof name !== 'string' || name.length === 0) {
    problems.push({ where, problem: 'missing or empty `name`' });
    return null;
  }

  return {
    id: geofence.id,
    name,
    lat: geofence.lat,
    lon: geofence.lon,
    radiusM: geofence.radiusM,
  };
}

/**
 * Parse one place, and register its ids on success.
 *
 * Registration happens here rather than in the caller's loop because the rule
 * being enforced — "an accepted place owns its ids from now on" — belongs to
 * the function that decides whether to accept it. Splitting the two would leave
 * duplicate detection depending on the caller remembering to do its half.
 */
function parsePlace(
  raw: unknown,
  index: number,
  seenPlaceIds: Set<string>,
  seenGeofenceIds: Set<string>,
  problems: ContentProblem[]
): Place | null {
  const where = `places[${index}]`;

  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    problems.push({ where, problem: 'not an object' });
    return null;
  }

  const row = raw as Record<string, unknown>;
  const id = row.id;

  if (typeof id !== 'string' || id.length === 0) {
    problems.push({ where, problem: 'missing or empty `id`' });
    return null;
  }
  // `__` is reserved for regions that are mechanism rather than content —
  // currently just the geofence manager's anchor (D-033).
  if (isMechanismRegionId(id)) {
    problems.push({ where: `${where} (${id})`, problem: 'id starts with the reserved `__`' });
    return null;
  }
  if (seenPlaceIds.has(id)) {
    problems.push({ where: `${where} (${id})`, problem: 'duplicate place id' });
    return null;
  }

  const named = `${where} (${id})`;

  const name = row.name;
  if (typeof name !== 'string' || name.length === 0) {
    problems.push({ where: named, problem: 'missing or empty `name`' });
    return null;
  }

  const category = row.category;
  if (!isCategory(category)) {
    problems.push({
      where: named,
      problem: `category ${JSON.stringify(category)} is not one of ${CATEGORIES.join(', ')}`,
    });
    return null;
  }

  const regionId = row.regionId;
  if (typeof regionId !== 'string' || regionId.length === 0) {
    problems.push({ where: named, problem: 'missing or empty `regionId`' });
    return null;
  }

  if (!Array.isArray(row.geofences) || row.geofences.length === 0) {
    problems.push({ where: named, problem: 'has no geofences' });
    return null;
  }

  // A place is all-or-nothing: half a levada would credit a walk the user did
  // not finish, which is exactly the generosity boundary in CONTEXT §4.4.
  //
  // Ids are collected into a local set first, so that a place colliding with
  // *itself* is caught by the same check as a place colliding with an earlier
  // one — and so that a rejected place leaves nothing registered behind it.
  const geofences: PlaceGeofence[] = [];
  const claimedIds = new Set<string>();
  for (let i = 0; i < row.geofences.length; i += 1) {
    const geofence = parseGeofence(row.geofences[i], `${named}.geofences[${i}]`, problems);
    if (geofence === null) {
      return null;
    }
    if (seenGeofenceIds.has(geofence.id) || claimedIds.has(geofence.id)) {
      problems.push({
        where: `${named}.geofences[${i}]`,
        problem: `duplicate geofence id ${geofence.id}`,
      });
      return null;
    }
    claimedIds.add(geofence.id);
    geofences.push(geofence);
  }

  seenPlaceIds.add(id);
  for (const geofenceId of claimedIds) {
    seenGeofenceIds.add(geofenceId);
  }

  const why = parseWhy(row.why, named, problems);
  const whyPlain = parseWhyPlain(row.whyPlain, named, problems);
  const walk = parseWalk(row.walk, named, problems);
  const bandName = parseBandName(row.bandName, named, problems);
  return {
    id,
    name,
    category,
    regionId,
    geofences,
    ...(why === undefined ? {} : { why }),
    ...(whyPlain ? { whyPlain: true as const } : {}),
    ...(walk === undefined ? {} : { walk }),
    ...(bandName === undefined ? {} : { bandName }),
  };
}

/** The optional stamp band name (T-331): a non-empty string, or reported and dropped. */
function parseBandName(raw: unknown, where: string, problems: ContentProblem[]): string | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (typeof raw !== 'string' || raw.trim() === '') {
    problems.push({ where, problem: '`bandName` must be a non-empty string' });
    return undefined;
  }
  return raw.trim();
}

/**
 * The optional `whyPlain` flag (T-283). Decoration like `why`: anything but
 * `true` or `false` is reported and read as absent, and the place is kept.
 */
function parseWhyPlain(raw: unknown, where: string, problems: ContentProblem[]): boolean {
  if (raw === undefined || raw === false) {
    return false;
  }
  if (raw !== true) {
    problems.push({ where, problem: '`whyPlain` must be true or false' });
    return false;
  }
  return true;
}

/**
 * The optional official-walk figures (review H). Like `why`, decoration: a bad
 * one is reported and dropped, and the place is kept.
 */
function parseWalk(raw: unknown, where: string, problems: ContentProblem[]): PlaceWalk | undefined {
  if (raw === undefined) {
    return undefined;
  }
  const bad = (problem: string) => {
    problems.push({ where, problem: `\`walk\` ${problem}` });
    return undefined;
  };
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return bad('must be an object like { "route": "PR10", "km": 11, "minutes": 300 }');
  }
  const { route, km, returnKm, minutes, difficulty } = raw as Record<string, unknown>;
  const positive = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0;
  if (typeof route !== 'string' || route.trim() === '') return bad('needs a route, like "PR10"');
  if (!positive(km) || !positive(minutes)) return bad('needs a positive km and minutes');
  if (returnKm !== undefined && !positive(returnKm)) return bad('returnKm must be a positive number');
  if (difficulty !== undefined && difficulty !== 'easy' && difficulty !== 'moderate') {
    return bad('difficulty must be "easy" or "moderate"');
  }
  return {
    route: route.trim(),
    km,
    minutes,
    ...(returnKm === undefined ? {} : { returnKm }),
    ...(difficulty === undefined ? {} : { difficulty }),
  };
}

/**
 * The optional "why go" line (T-201).
 *
 * ⚠ **A bad line never costs the place.** The stamp is what the place is for;
 * the line is decoration. So a malformed `why` is reported and dropped, and the
 * place is kept — the opposite of a bad geofence, which drops the place.
 */
function parseWhy(
  raw: unknown,
  where: string,
  problems: ContentProblem[]
): PlaceWhy | undefined {
  if (raw === undefined) {
    return undefined;
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    problems.push({ where, problem: '`why` must be an object of languages, like { "en": "…" }' });
    return undefined;
  }
  const why: PlaceWhy = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!(LANGUAGES as readonly string[]).includes(key)) {
      problems.push({ where, problem: `\`why\` has an unknown language ${JSON.stringify(key)}` });
      continue;
    }
    if (typeof value !== 'string' || value.trim() === '') {
      problems.push({ where, problem: `\`why.${key}\` must be a non-empty string` });
      continue;
    }
    why[key as Language] = value.trim();
  }
  return Object.keys(why).length === 0 ? undefined : why;
}

function parseGeofence(
  raw: unknown,
  where: string,
  problems: ContentProblem[]
): PlaceGeofence | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    problems.push({ where, problem: 'not an object' });
    return null;
  }

  const row = raw as Record<string, unknown>;

  const id = row.id;
  if (typeof id !== 'string' || id.length === 0) {
    problems.push({ where, problem: 'missing or empty `id`' });
    return null;
  }
  if (isMechanismRegionId(id)) {
    problems.push({ where, problem: 'id starts with the reserved `__`' });
    return null;
  }

  // `role` is optional and almost always absent; only levadas need it.
  const role = row.role === undefined ? 'main' : row.role;
  if (!isRole(role)) {
    problems.push({
      where,
      problem: `role ${JSON.stringify(role)} is not one of ${GEOFENCE_ROLES.join(', ')}`,
    });
    return null;
  }

  // The `typeof` narrowing is this module's job — the input is `unknown`. What
  // counts as a usable coordinate afterwards is `distance.ts`'s job, and it must
  // be the same answer the geofence selector will give, or a row could pass here
  // and be silently dropped there.
  const lat = row.lat;
  const lon = row.lon;
  if (
    typeof lat !== 'number' ||
    typeof lon !== 'number' ||
    !isUsableCoordinate({ lat, lon })
  ) {
    problems.push({ where, problem: 'lat/lon missing or not a usable coordinate' });
    return null;
  }

  const radiusM = row.radiusM;
  if (
    typeof radiusM !== 'number' ||
    !Number.isFinite(radiusM) ||
    radiusM < MIN_GEOFENCE_RADIUS_M ||
    radiusM > MAX_GEOFENCE_RADIUS_M
  ) {
    problems.push({
      where,
      problem: `radiusM must be a number between ${MIN_GEOFENCE_RADIUS_M} and ${MAX_GEOFENCE_RADIUS_M}`,
    });
    return null;
  }

  return { id, role, lat, lon, radiusM };
}

function isCategory(value: unknown): value is Category {
  return (
    typeof value === 'string' && (CATEGORIES as readonly string[]).includes(value)
  );
}

function isRole(value: unknown): value is GeofenceRole {
  return (
    typeof value === 'string' &&
    (GEOFENCE_ROLES as readonly string[]).includes(value)
  );
}

/**
 * Flatten a pack into what the geofence manager monitors (T-039).
 *
 * One entry per *geofence*, not per place: a levada contributes two, and both
 * have to be monitored independently because the user reaches them hours apart.
 * Which place a crossing belongs to is looked up later, by the stamp rules.
 */
export function toGeofencePlaces(pack: ContentPack): GeofencePlace[] {
  const places: GeofencePlace[] = [];
  for (const place of pack.places) {
    for (const geofence of place.geofences) {
      places.push({
        poiId: geofence.id,
        lat: geofence.lat,
        lon: geofence.lon,
        radiusM: geofence.radiusM,
      });
    }
  }
  // Departure points are monitored alongside the places. They earn nothing —
  // the stamp rules only ever iterate `pack.places` — but the trip cannot end
  // at an airport the OS was never watching (D-012).
  for (const point of pack.departurePoints) {
    places.push({
      poiId: point.id,
      lat: point.lat,
      lon: point.lon,
      radiusM: point.radiusM,
    });
  }
  return places;
}

/** Places per category, for the passport's five rows and for the validator. */
export function countByCategory(pack: ContentPack): Record<Category, number> {
  const counts: Record<Category, number> = {
    viewpoint: 0,
    levada: 0,
    village: 0,
    beach: 0,
    landmark: 0,
  };
  for (const place of pack.places) {
    counts[place.category] += 1;
  }
  return counts;
}
