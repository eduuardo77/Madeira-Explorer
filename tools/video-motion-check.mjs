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
const { buildVideoJob, prepareVideo, EASE } = await load('souvenir/videoJob.ts');
const { headAt } = await load('souvenir/pacedFilm.ts');
const { frameAt } = await load('souvenir/frame.ts');
const { cameraPath } = await load('souvenir/replayMap.ts');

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
const jobInput = {
  film, roads: runs.map((points) => ({ points })), awards: [], placeNames: new Map(), totalKm: 0,
  firstTs: inside[0].ts, lastTs: inside[inside.length - 1].ts, dayKey, language: 'pt', title: 'Madeira',
  islandOutlines: [], tier: 'free', choices: { info: 'discreet', camera },
};
const prepared = prepareVideo(jobInput);
const job = buildVideoJob(jobInput, prepared);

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

// The pen as the viewer sees it: its head's motion on screen, the camera's taken out (flat; the tilt ignored).
// The video against the in-app film (Google's map, 256 px tiles, the P30's 360 x 780 window), both at 60 fps.
function penOnScreen(label, heads, cams, tileSize) {
  const pos = heads.map((h, i) => {
    if (h === null) return null;
    const c = cams[i];
    const world = tileSize * 2 ** c.zoom;
    return [(mx(h.lon) - mx(c.lon)) * world, (my(h.lat) - my(c.lat)) * world];
  });
  const step = [];
  for (let i = 1; i < pos.length; i += 1) if (pos[i] && pos[i - 1]) step.push(Math.hypot(pos[i][0] - pos[i - 1][0], pos[i][1] - pos[i - 1][1]));
  const moving = step.filter((s) => s > 0.05);
  const change = [];
  for (let i = 1; i < step.length; i += 1) change.push(Math.abs(step[i] - step[i - 1]));
  console.log(`  ${label}: pen on screen pt/frame median ${f(pct(moving, 50))} p95 ${f(pct(moving, 95))}; hops over 15 pt ${step.filter((s) => s > 15).length}; speed change pt/frame p95 ${f(pct(change, 95))}, over 2: ${change.filter((c) => c > 2).length}`);
}
{
  const ms = (i) => i * (1000 / 60);
  const n = Math.floor(film.durationMs / (1000 / 60));
  const vHeads = []; const vCams = [];
  for (let i = 0; i < n; i += 1) {
    const fi = Math.min(job.frames.length - 1, Math.round((ms(i) / 1000) * fps));
    const fr = job.frames[fi];
    vHeads.push(ms(i) < prepared.finaleAtMs ? headAt(prepared.paced, ms(i)) : null);
    vCams.push({ lon: fr[1], lat: fr[2], zoom: fr[3] });
  }
  penOnScreen('video  ', vHeads, vCams, 512);
  const path = cameraPath(film, { width: 360, height: 780, padding: { top: 64, bottom: 160, left: 24, right: 24 } });
  const camAt = (t) => {
    let k = 0; while (k + 1 < path.length && path[k + 1].atMs <= t) k += 1;
    const a = path[k], b = path[Math.min(k + 1, path.length - 1)];
    const u = b.atMs > a.atMs ? Math.min(1, Math.max(0, (t - a.atMs) / (b.atMs - a.atMs))) : 0;
    return { lon: a.camera.coordinates.longitude + (b.camera.coordinates.longitude - a.camera.coordinates.longitude) * u,
      lat: a.camera.coordinates.latitude + (b.camera.coordinates.latitude - a.camera.coordinates.latitude) * u,
      zoom: a.camera.zoom + (b.camera.zoom - a.camera.zoom) * u };
  };
  const aHeads = []; const aCams = [];
  for (let i = 0; i < n; i += 1) {
    const fr = frameAt(film, ms(i));
    const last = fr.kind === 'draw' && fr.strokes.length ? fr.strokes[fr.strokes.length - 1] : null;
    aHeads.push(last && last.length ? { lon: last[last.length - 1][0], lat: last[last.length - 1][1] } : null);
    aCams.push(camAt(ms(i)));
  }
  penOnScreen('in-app ', aHeads, aCams, 256);
  const aSpeed = []; for (let i = 1; i < n; i += 1) { const w = 256 * 2 ** aCams[i].zoom; aSpeed.push(Math.hypot(mx(aCams[i].lon) - mx(aCams[i - 1].lon), my(aCams[i].lat) - my(aCams[i - 1].lat)) * w * 60); }
  const aJolt = []; for (let i = 1; i < aSpeed.length; i += 1) aJolt.push(Math.abs(aSpeed[i] - aSpeed[i - 1]) / 60);
  console.log(`  in-app camera: pan pt/s median ${f(pct(aSpeed, 50))} p95 ${f(pct(aSpeed, 95))}; jolt pt/f² p95 ${f(pct(aJolt, 95))} max ${f(Math.max(...aJolt))}; zoom median ${f(pct(aCams.map((c) => c.zoom - 1), 50))} (as MapLibre)`);
}
