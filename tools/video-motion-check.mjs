/**
 * The trip video's motion (T-367, T-369): how the camera moves, frame by frame.
 *
 *     node tools/video-motion-check.mjs --job tools/out/trip-video/job-day.json [--job ...]
 *     node tools/video-motion-check.mjs --jobs tools/out/trip-video
 *     node tools/video-motion-check.mjs --db <copy of madeira.db> [--trip 31] [--day 2026-12-08]
 *
 * `--job` reads a job as `tools/preview-trip-video.mjs` writes it; `--jobs` every
 * `job-*.json` in a folder; `--db` builds one from a real trip the way the app
 * does (roads matched, the island's box for the turn; no stamps, no 300 m
 * mask: the camera is the same either way). It reports:
 *
 *   - **turn**: the bearing's speed, degrees a second (the spec: about 60 at
 *     most, eased in and out), and its change, degrees a second squared;
 *   - **stalls**: a turn that stops and starts again: the speed falls under 5
 *     degrees a second and climbs back over 20 before the turn is done. The eye
 *     reads that as a stutter, however smooth each frame is;
 *   - **reversals**: the turn changing direction while moving (more than 5
 *     degrees a second each way), the swing's two ends excepted;
 *   - **pan**: points a second the map's centre slides under the 360 point
 *     frame, and its change from one frame to the next, points a frame squared;
 *   - **zoom**: levels a second, and its change, levels a second squared;
 *   - **tilt**: the pitch's range.
 *
 * Numbers only, never a place, so its output may be pasted anywhere.
 */

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.removeAllListeners('warning');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => import(pathToFileURL(path.join(root, 'app/src', p)).href);

const args = process.argv.slice(2);
const all = (name) => args.flatMap((a, i) => (a === `--${name}` ? [args[i + 1]] : []));
const arg = (name, fallback) => all(name)[0] ?? fallback;

const jobs = [];
for (const file of all('job')) jobs.push([path.basename(file, '.json'), JSON.parse(readFileSync(file, 'utf8'))]);
for (const dir of all('jobs')) {
  for (const file of readdirSync(dir).filter((f) => /^job-.*\.json$/.test(f)).sort()) {
    jobs.push([file.replace(/^job-|\.json$/g, ''), JSON.parse(readFileSync(path.join(dir, file), 'utf8'))]);
  }
}
if (arg('db', null) !== null) jobs.push(await fromDatabase(arg('db'), arg('trip', null), arg('day', null)));
if (jobs.length === 0) {
  console.error('usage: --job <file> | --jobs <folder> | --db <copy of madeira.db> [--trip n] [--day yyyy-mm-dd]');
  process.exit(1);
}
for (const [name, job] of jobs) report(name, job);

/** A job built from a real trip, the way the app builds one (videoSource.ts), without the mask and the stamps. */
async function fromDatabase(file, trip, day) {
  const { decodeRoadGraph } = await load('matching/roadGraph.ts');
  const { matchTrace } = await load('matching/mapMatch.ts');
  const { chainTimedRuns } = await load('matching/roadTrace.ts');
  const { activitiesAt } = await load('recording/activityTimeline.ts');
  const { buildVideoJob } = await load('souvenir/videoJob.ts');
  const { MIST_MARGIN_DEG } = await load('souvenir/videoMist.ts');
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(file, { readOnly: true });
  const tripId = Number(trip ?? db.prepare('SELECT max(id) AS id FROM trip').get().id);
  const fromTs = day === null ? -Infinity : new Date(`${day}T00:00:00`).getTime();
  const toTs = day === null ? Infinity : fromTs + 24 * 3600_000;
  const fixes = db.prepare('SELECT ts, lat, lon, accuracy_m, speed_mps FROM raw_fix WHERE trip_id = ? ORDER BY ts').all(tripId)
    .filter((f) => f.ts >= fromTs && f.ts < toTs);
  if (fixes.length < 2) throw new Error(`trip ${tripId}: no fixes`);
  const events = db.prepare('SELECT ts, activity, transition FROM activity_event ORDER BY ts').all();
  const labels = activitiesAt(events, fixes.map((f) => f.ts));
  const graph = decodeRoadGraph(JSON.parse(readFileSync(path.join(root, 'content/roads.json'), 'utf8')));
  const { chains } = matchTrace(graph, fixes.map((f, i) => ({ ...f, activity: labels[i] })));
  const roads = chains.flatMap((chain) => chainTimedRuns(graph, chain)).filter((run) => run.points.length >= 2).map((run) => ({ points: run.points }));
  // The island holding most of the trip, as videoSource.tripIsland picks it.
  const islands = ['ilha-da-madeira', 'porto-santo'].map((id) => JSON.parse(readFileSync(path.join(root, `content/mist/${id}.json`), 'utf8')));
  const inBox = (b) => fixes.filter((f) => f.lon >= b.west && f.lon <= b.east && f.lat >= b.south && f.lat <= b.north).length;
  const mist = islands.reduce((best, m) => (inBox(m.box) > inBox(best.box) ? m : best));
  const job = buildVideoJob({
    roads, awards: [], places: new Map(), totalKm: 0, firstTs: fixes[0].ts, lastTs: fixes[fixes.length - 1].ts,
    dayKey: (ts) => new Date(ts).toISOString().slice(0, 10), language: 'pt', title: 'Madeira', sharePercent: null, mist,
    island: { west: mist.box.west + MIST_MARGIN_DEG, south: mist.box.south + MIST_MARGIN_DEG, east: mist.box.east - MIST_MARGIN_DEG, north: mist.box.north - MIST_MARGIN_DEG },
  });
  return [`trip ${tripId}${day ? ` day ${day}` : ''}`, job];
}

function report(name, job) {
  const fps = job.fps ?? 60;
  const frames = job.frames;
  // MapLibre zoom (512 point tiles at the 360 point frame): the world is 512 * 2^z points wide.
  const mx = (lon) => (lon + 180) / 360;
  const my = (lat) => (1 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / Math.PI) / 2;
  const deg = [];
  const pan = [];
  const zoom = [];
  for (let i = 1; i < frames.length; i += 1) {
    const [, lon0, lat0, z0, b0] = frames[i - 1];
    const [, lon1, lat1, z1, b1] = frames[i];
    deg.push((b1 - b0) * fps);
    const world = 512 * 2 ** ((z0 + z1) / 2);
    pan.push([(mx(lon1) - mx(lon0)) * world, (my(lat1) - my(lat0)) * world]);
    zoom.push((z1 - z0) * fps);
  }
  const degAcc = deg.slice(1).map((d, i) => (d - deg[i]) * fps);
  const panSpeed = pan.map(([x, y]) => Math.hypot(x, y) * fps);
  const panJolt = pan.slice(1).map(([x, y], i) => Math.hypot(x - pan[i][0], y - pan[i][1]));
  const zoomAcc = zoom.slice(1).map((d, i) => (d - zoom[i]) * fps);

  // Stalls: moving (over 20), then under 5, then over 20 again, the same way round.
  let stalls = 0;
  let reversals = 0;
  let state = 'still';
  let lastDir = 0;
  for (const d of deg) {
    const a = Math.abs(d);
    if (state === 'moving' && a < 5) state = 'stopped';
    else if (a > 20) {
      const dir = Math.sign(d);
      if (state === 'stopped' && dir === lastDir) stalls += 1;
      state = 'moving';
      lastDir = dir;
    }
  }
  // Reversals: the direction flips between two moving spells; a swing (out and back) has one by design.
  let dir = 0;
  for (const d of deg) {
    if (Math.abs(d) <= 5) continue;
    const s = Math.sign(d);
    if (dir !== 0 && s !== dir) reversals += 1;
    dir = s;
  }
  const turned = frames[frames.length - 1][4] - frames[0][4];
  const abs = (xs) => xs.map(Math.abs);
  const max = (xs) => Math.max(0, ...abs(xs));
  const pct = (xs, p) => { const s = abs(xs).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] : 0; };
  const f = (n, d = 1) => n.toFixed(d);
  const pitch = frames.map((fr) => fr[5]).filter(Number.isFinite);
  console.log(`${name}: ${frames.length} frames at ${fps} fps, turned ${f(turned, 0)} degrees`);
  console.log(`  turn deg/s      p95 ${f(pct(deg, 95))}  max ${f(max(deg))}`);
  console.log(`  turn deg/s²     p95 ${f(pct(degAcc, 95))}  max ${f(max(degAcc))}`);
  console.log(`  stalls ${stalls}  reversals ${reversals}${Math.abs(turned) < 1 && reversals <= 1 ? ' (a swing: one is its way back)' : ''}`);
  console.log(`  pan pt/s        p95 ${f(pct(panSpeed, 95))}  max ${f(max(panSpeed))}`);
  console.log(`  pan jolt pt/f²  p95 ${f(pct(panJolt, 95), 2)}  max ${f(max(panJolt), 2)}`);
  console.log(`  zoom lv/s       p95 ${f(pct(zoom, 95), 2)}  max ${f(max(zoom), 2)};  lv/s² max ${f(max(zoomAcc), 2)};  levels ${f(Math.min(...frames.map((fr) => fr[3])), 2)} to ${f(Math.max(...frames.map((fr) => fr[3])), 2)}`);
  if (pitch.length) console.log(`  tilt            ${f(Math.min(...pitch))} to ${f(Math.max(...pitch))} degrees`);
}
