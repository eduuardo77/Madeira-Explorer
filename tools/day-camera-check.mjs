/**
 * Every day of a real trip through the day video's camera (T-374): how much
 * more of the frame its road fills, and whether the motion and the words hold.
 *
 *     node tools/day-camera-check.mjs <copy of madeira.db> [trip id]
 *
 * Masked as the app masks: 300 m round the trip's day ends and where it slept.
 * Prints figures only, never a place.
 */
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => import(pathToFileURL(path.join(root, 'app/src', p)).href);
const { decodeRoadGraph } = await load('matching/roadGraph.ts');
const { matchTrace } = await load('matching/mapMatch.ts');
const { chainTimedRuns } = await load('matching/roadTrace.ts');
const { activitiesAt } = await load('recording/activityTimeline.ts');
const { detectAccommodations, dayEnds } = await load('souvenir/accommodation.ts');
const { videoRoads } = await load('souvenir/videoRoads.ts');
const V = await load('souvenir/videoJob.ts');
const { verticalReach } = await load('souvenir/videoCamera.ts');
const { MIST_MARGIN_DEG: m } = await load('souvenir/videoMist.ts');

const db = new DatabaseSync(process.argv[2], { readOnly: true });
const tripId = Number(process.argv[3] ?? db.prepare('SELECT max(id) AS id FROM trip').get().id);
const fixes = db.prepare('SELECT ts, lat, lon, accuracy_m, speed_mps FROM raw_fix WHERE trip_id = ? ORDER BY ts').all(tripId);
const labels = activitiesAt(db.prepare('SELECT ts, activity, transition FROM activity_event ORDER BY ts').all(), fixes.map((f) => f.ts));
const graph = decodeRoadGraph(JSON.parse(readFileSync(path.join(root, 'content/roads.json'), 'utf8')));
const runs = matchTrace(graph, fixes.map((f, i) => ({ ...f, activity: labels[i] }))).chains.flatMap((c) => chainTimedRuns(graph, c)).map((r) => r.points);
const masks = [...detectAccommodations(fixes), ...dayEnds(fixes)].map(({ lat, lon }) => ({ lat, lon }));
const { box } = JSON.parse(readFileSync(path.join(root, 'content/mist/ilha-da-madeira.json'), 'utf8'));
const island = { west: box.west + m, south: box.south + m, east: box.east - m, north: box.north - m };
const dayKey = (ts) => new Date(ts).toLocaleDateString('sv');
const ring = Array.from({ length: 24 }, (_, a) => [(island.west + island.east) / 2 + Math.cos(a * Math.PI / 12) * (island.east - island.west) / 2, (island.south + island.north) / 2 + Math.sin(a * Math.PI / 12) * (island.north - island.south) / 2]);
const VIEW = { width: V.VIDEO_WIDTH, height: V.VIDEO_HEIGHT };

/** The largest share of the frame's width or height the road drawn so far reaches, tilt and all. */
function fills(job) {
  const pts = job.strokes.flatMap((s) => s.c.map(([x, y], i) => [x / 1e5, y / 1e5, s.t[i]])).filter((_, i, all) => all.length < 1500 || i % Math.ceil(all.length / 1500) === 0);
  const d = (0.5 / Math.tan(0.6435011087932844 / 2)) * 640;
  const mx = (l) => (l + 180) / 360;
  const my = (l) => (1 - Math.log(Math.tan(Math.PI / 4 + (l * Math.PI) / 360)) / Math.PI) / 2;
  let most = 0;
  for (let i = 150; i < 750; i += 15) {
    const [, lon, lat, zoom, bearing, pitch, , clock] = job.frames[i];
    const world = 512 * 2 ** zoom;
    const [b, p] = [bearing * Math.PI / 180, pitch * Math.PI / 180];
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [x, y, t] of pts) {
      if (t > clock) continue;
      const [dx, dy] = [(mx(x) - mx(lon)) * world, (my(y) - my(lat)) * world];
      const [gx, gy] = [dx * Math.cos(b) + dy * Math.sin(b), -dx * Math.sin(b) + dy * Math.cos(b)];
      const depth = d - gy * Math.sin(p);
      const [sx, sy] = [(d * gx) / depth, (d * gy * Math.cos(p)) / depth];
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    most = Math.max(most, Math.min(1, (x1 - x0) / 360), Math.min(1, (y1 - y0) / 640));
  }
  return Math.round(most * 100);
}

const before = [];
const after = [];
let n = 0;
for (const key of [...new Set(fixes.map((f) => dayKey(f.ts)))]) {
  const roads = videoRoads(runs.map((r) => r.filter((p) => dayKey(p.ts) === key)).filter((r) => r.length >= 2), masks, 300);
  if (roads.length === 0) continue;
  n += 1;
  const input = { roads, awards: [], places: new Map(), dayCount: 1, totalKm: 1, firstTs: roads[0].points[0].ts, dayKey, language: 'pt', title: '', sharePercent: null, island };
  const prepared = V.prepareVideo(input);
  const whole = V.buildVideoJob(input, prepared);
  const at = performance.now();
  const job = V.buildVideoJob({ ...input, oneDay: true }, prepared);
  const ms = performance.now() - at;
  const same = JSON.stringify(job.frames) === JSON.stringify(whole.frames);
  const rate = Math.max(...job.frames.slice(1).map((f, i) => Math.abs(f[3] - job.frames[i][3]) * 60));
  let top = Infinity;
  for (const [t, lon, lat, zoom, bearing, pitch, lower] of job.frames) {
    if (t < 3000 || t > 12500) continue;
    top = Math.min(top, 320 + lower / 2 + verticalReach({ lon, lat, zoom: zoom + 1 }, ring, VIEW, pitch, bearing).minY);
  }
  before.push(fills(whole));
  after.push(fills(job));
  console.log(`day ${String(n).padStart(2)}: fills ${before.at(-1)}% -> ${after.at(-1)}%${same ? ' (unchanged)' : ''}, zoom ${whole.frames[420][3].toFixed(2)} -> ${job.frames[420][3].toFixed(2)}, fastest ${rate.toFixed(2)} levels/s, island top ${top.toFixed(0)} pt, ${ms.toFixed(0)} ms`);
}
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
console.log(`${n} days: median ${median(before)}% -> ${median(after)}%`);
