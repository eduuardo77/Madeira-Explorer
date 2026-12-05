/**
 * What the map Reel draws, from a copy of the app's database (5 Dec 2026).
 *
 *     node tools/map-reel-data.mjs --db <copy of madeira.db> [--trip 31] [--from 2026-10-16] [--until 2026-10-18] [--out name]
 *     → tools/out/map-reel/<name>.json   (read by tools/render-map-reel.py; default name `data`)
 *
 * `--from` and `--until` are whole local days. The accommodation is found from the whole trip
 * (more nights, a surer answer), then only the chosen days are kept: a short window cut first
 * could miss the home and leave it unmasked.
 *
 * The trace goes through the app's own export path, as `preview-video-options.mjs` does: the
 * accommodation is detected and masked (D-040, 300 m), the fixes are matched to the roads
 * (`matchTrace`), and only the matched road is drawn, never a raw fix. Runs the matcher marks as
 * faded (its guess between two good stretches) are kept with `f: 1`, drawn lighter, as the app does. Also written: Madeira's municipalities and its main roads, the
 * still map the lit roads are drawn over. No Madeira knowledge here: it all comes from content/.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.removeAllListeners('warning');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => import(pathToFileURL(path.join(root, 'app/src', p)).href);
const { decodeRoadGraph } = await load('matching/roadGraph.ts');
const { matchTrace } = await load('matching/mapMatch.ts');
const { chainTimedRuns, clipOutsideCircle } = await load('matching/roadTrace.ts');
const { activitiesAt } = await load('recording/activityTimeline.ts');
const { keepSimplified } = await load('map/simplifyLine.ts');
const { detectAccommodation, maskTrace, MASK_RADIUS_M } = await load('souvenir/accommodation.ts');

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
}

const { DatabaseSync } = await import('node:sqlite');
const db = new DatabaseSync(arg('db', null), { readOnly: true });
const tripId = Number(arg('trip', db.prepare('SELECT max(id) AS id FROM trip').get().id));
const from = new Date(`${arg('from', '2000-01-01')}T00:00:00`).getTime();
const until = new Date(`${arg('until', '2100-01-01')}T00:00:00`).getTime() + 24 * 3600_000;

const fixes = db
  .prepare('SELECT ts, lat, lon, accuracy_m, speed_mps FROM raw_fix WHERE trip_id = ? ORDER BY ts')
  .all(tripId);
const accommodation = detectAccommodation(fixes);
const overnight = fixes.some((f) => {
  const h = new Date(f.ts).getHours();
  return h >= 1 && h < 5;
});
const whole = maskTrace(fixes, accommodation, overnight);
const masked = { ...whole, fixes: whole.fixes.filter((f) => f.ts >= from && f.ts < until) };
if (masked.fixes.length === 0) throw new Error(`nothing safe to show: ${masked.reason}`);

const events = db.prepare('SELECT ts, activity, transition FROM activity_event ORDER BY ts').all();
const labels = activitiesAt(events, masked.fixes.map((f) => f.ts));
const graph = decodeRoadGraph(JSON.parse(readFileSync(path.join(root, 'content/roads.json'), 'utf8')));
const { chains } = matchTrace(graph, masked.fixes.map((f, i) => ({ ...f, activity: labels[i] })));

const r5 = (v) => Math.round(v * 1e5) / 1e5;
const lit = [];
for (const chain of chains) {
  for (const run of chainTimedRuns(graph, chain)) {
    const pieces = accommodation === null ? [run.points] : clipOutsideCircle(run.points, accommodation, MASK_RADIUS_M);
    for (const piece of pieces) {
      const kept = keepSimplified(piece.map((p) => ({ ...p, accuracy_m: null })));
      if (kept.length >= 2) lit.push({ f: run.faded ? 1 : 0, p: kept.map((p) => [r5(p.lon), r5(p.lat), p.ts]) });
    }
  }
}

// The still map: the island's municipalities and its bigger roads (motorway to tertiary).
const regions = JSON.parse(readFileSync(path.join(root, 'content/regions.json'), 'utf8'));
const land = regions.features
  .filter((f) => f.properties.islandId === 'ilha-da-madeira')
  .map((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates));
const roads = [];
for (let e = 0; e < graph.edgeCount; e++) {
  const kind = graph.edgeKindCodes[e].toLowerCase();
  if (kind !== 'm' && kind !== 'p') continue;
  const line = [];
  for (let i = graph.pointStart[e]; i < graph.pointStart[e + 1]; i++) line.push([r5(graph.lon[i]), r5(graph.lat[i])]);
  roads.push(line);
}

const out = path.join(root, 'tools/out/map-reel');
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, `${arg('out', 'data')}.json`),
  JSON.stringify({ trip: tripId, mask: masked.reason, first: masked.fixes[0].ts, last: masked.fixes.at(-1).ts, lit, land, roads }));
console.log(`trip ${tripId}: ${lit.length} lit runs, ${roads.length} roads, mask: ${masked.reason}`);
