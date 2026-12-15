/**
 * The exported video's motion, measured on a real trip (T-367).
 *
 *     node tools/video-motion-check.mjs --db <copy of madeira.db> [--trip 31] [--day 2026-12-08] [--camera normal|close]
 *
 * Builds the job the way the app does (`buildVideoJob`), from the film
 * `film-check.mjs` composes (unmasked, without stamps: the camera is the same
 * either way), and reports how the camera moves on screen, frame by frame:
 *
 *   - **pan**: points per second the map slides under the frame (the frame is 360 wide);
 *   - **pan jolt**: how much that speed changes from one frame to the next, points
 *     per frame per frame. A smooth camera eases; a jolt is what reads as choppy;
 *   - **zoom**: levels per second, and its change frame to frame.
 *
 * It also reports how the road is revealed: the longest time between two
 * pieces the renderer switches on, while the pen moves.
 *
 * Numbers only, never a place, so its output may be pasted anywhere.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.removeAllListeners('warning');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => import(pathToFileURL(path.join(root, 'app/src', p)).href);

const { decodeRoadGraph } = await load('matching/roadGraph.ts');
const { matchTrace } = await load('matching/mapMatch.ts');
const { chainTimedRuns } = await load('matching/roadTrace.ts');
const { activitiesAt } = await load('recording/activityTimeline.ts');
const { keepSimplified } = await load('map/simplifyLine.ts');
const { composeSouvenir } = await load('souvenir/composition.ts');
const { buildVideoJob, EASE } = await load('souvenir/videoJob.ts');

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
};
const { DatabaseSync } = await import('node:sqlite');
const db = new DatabaseSync(arg('db'), { readOnly: true });
const tripId = Number(arg('trip', db.prepare('SELECT max(id) AS id FROM trip').get().id));
const day = arg('day', null);
const camera = arg('camera', 'normal');
// To try other easings: --pan <pt/s> --smooth <ms> (EASE is the app's object, changed here only).
if (arg('pan', null) !== null) EASE[camera].panMaxPtPerS = Number(arg('pan'));
if (arg('smooth', null) !== null) EASE[camera].smoothMs = Number(arg('smooth'));
const fromTs = day === null ? -Infinity : new Date(`${day}T00:00:00`).getTime();
const toTs = day === null ? Infinity : fromTs + 24 * 3600_000;
const inRange = (ts) => ts >= fromTs && ts < toTs;

const fixes = db.prepare('SELECT ts, lat, lon, accuracy_m, speed_mps FROM raw_fix WHERE trip_id = ? ORDER BY ts').all(tripId);
const events = db.prepare('SELECT ts, activity, transition FROM activity_event ORDER BY ts').all();
const labels = activitiesAt(events, fixes.map((fix) => fix.ts));
const graph = decodeRoadGraph(JSON.parse(readFileSync(path.join(root, 'content/roads.json'), 'utf8')));
const { chains } = matchTrace(graph, fixes.map((fix, i) => ({ ...fix, activity: labels[i] })));
const runs = chains.flatMap((chain) => chainTimedRuns(graph, chain))
  .map((run) => keepSimplified(run.points.filter((p) => inRange(p.ts)).map((p) => ({ ...p, accuracy_m: null }))))
  .filter((points) => points.length >= 2);
const film = composeSouvenir({
  trace: { fixes: fixes.filter((f) => inRange(f.ts)), safeToShare: true, reason: 'motion-check' },
  stamps: [], totalPlaces: 0, gapThresholdMs: 0,
  roads: runs.map((points) => ({ faded: false, fixes: points })),
});
if (!film.renderable) throw new Error(`no film: ${film.reason}`);
const dayKey = (ts) => new Date(ts).toISOString().slice(0, 10);
const inside = fixes.filter((f) => inRange(f.ts));
const job = buildVideoJob({
  film, roads: runs.map((points) => ({ points })), awards: [], placeNames: new Map(), totalKm: 0,
  firstTs: inside[0].ts, lastTs: inside[inside.length - 1].ts, dayKey, language: 'pt', title: 'Madeira',
  islandOutlines: [], tier: 'free', choices: { info: 'discreet', camera },
});

// MapLibre zoom (512 px tiles): the world is 512 * 2^z points wide.
const mx = (lon) => (lon + 180) / 360;
const my = (lat) => (1 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / Math.PI) / 2;
const fps = job.fps;
const v = [];
const z = [];
for (let i = 1; i < job.frames.length; i += 1) {
  const [, lon0, lat0, z0] = job.frames[i - 1];
  const [, lon1, lat1, z1] = job.frames[i];
  const world = 512 * 2 ** ((z0 + z1) / 2);
  v.push([(mx(lon1) - mx(lon0)) * world, (my(lat1) - my(lat0)) * world]);
  z.push(z1 - z0);
}
const pct = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] : 0; };
const speed = v.map(([x, y]) => Math.hypot(x, y) * fps);
const jolt = v.slice(1).map(([x, y], i) => Math.hypot(x - v[i][0], y - v[i][1]));
const zoomRate = z.map((d) => Math.abs(d) * fps);
const zoomJolt = z.slice(1).map((d, i) => Math.abs(d - z[i]) * fps * fps);
const f = (n) => n.toFixed(2);
console.log(`trip ${tripId}${day ? ` day ${day}` : ''}, camera ${camera}: ${job.frames.length} frames at ${fps} fps`);
console.log(`  pan pt/s        median ${f(pct(speed, 50))}  p95 ${f(pct(speed, 95))}  max ${f(Math.max(...speed))}`);
console.log(`  pan jolt pt/f²  median ${f(pct(jolt, 50))}  p95 ${f(pct(jolt, 95))}  max ${f(Math.max(...jolt))}  frames over 1: ${jolt.filter((j) => j > 1).length}`);
const zs = job.frames.map((fr) => fr[3]);
console.log(`  zoom level      median ${f(pct(zs, 50))}  p90 ${f(pct(zs, 90))}`);
console.log(`  zoom lv/s       p95 ${f(pct(zoomRate, 95))}  max ${f(Math.max(...zoomRate))}`);
console.log(`  zoom jolt lv/s² p95 ${f(pct(zoomJolt, 95))}  max ${f(Math.max(...zoomJolt))}`);
let gap = 0;
for (const s of job.strokes) for (let k = 1; k < s.t.length; k += 1) gap = Math.max(gap, s.t[k] - s.t[k - 1]);
console.log(`  road reveal: longest piece ${gap} ms (a frame is ${f(1000 / fps)})`);
