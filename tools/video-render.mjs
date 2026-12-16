/**
 * The trip video, exported on this computer (T-368): the app's own job and the
 * phone's own renderer, so a change can be watched without a build.
 *
 *     node tools/video-render.mjs --db <copy of madeira.db> [--trip 31] [--day 2026-12-08]
 *          [--tier free|paid] [--info discreet|full|none] [--camera normal|close]
 *          [--ratio 1] [--fps 30] [--out <dir>] [--stills 0,1.5,3,...]
 *
 * What is the app's and what is not:
 *   - the job is `buildVideoJob` itself, fed the way `videoSource.ts` feeds it:
 *     the trip's matched roads, its stamps, the places' names, the island's
 *     outline, the credits from the style;
 *   - the map style is `light.json` through the app's `applyVideoPalette` and
 *     `applyVideoSatellite`, the tiles the APK ships;
 *   - the pixels are `assets/video3d/renderer.js`, exporting through WebCodecs
 *     and mp4-muxer exactly as on the phone, in desktop Chrome (headless, the
 *     GPU in software). The MP4 is what the renderer muxed, untouched.
 *
 * Not the app's: the roads are **unmasked** (the phone cuts them around the
 * place the trip slept, D-040), and the lit kilometres are the matched roads'
 * length, each counted once, not the trip viewer's figure; the days are the
 * days the pen draws, not the viewer's count (`dayCount` is left out). Fonts are this
 * computer's, not Android's. `--ratio 1` (360 x 640) and `--fps 30` (every
 * other frame) only make it quicker; the phone renders 1080 x 1920 at 60.
 *
 * ⚠ The output shows a real trip: it goes to the scratchpad or `tools/out/`,
 * never into a commit unless the lead says so (D-016).
 */

import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.removeAllListeners('warning');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => import(pathToFileURL(path.join(root, 'app/src', p)).href);

const { decodeRoadGraph } = await load('matching/roadGraph.ts');
const { matchTrace } = await load('matching/mapMatch.ts');
const { chainTimedRuns } = await load('matching/roadTrace.ts');
const { activitiesAt } = await load('recording/activityTimeline.ts');
const { keepSimplified } = await load('map/simplifyLine.ts');
const { distanceM } = await load('recording/distance.ts');
const { composeSouvenir } = await load('souvenir/composition.ts');
const { buildVideoJob, prepareVideo } = await load('souvenir/videoJob.ts');
const { applyVideoPalette, applyVideoSatellite } = await load('map/videoPalette.ts');

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
};
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const FFMPEG = spawnSync('python', ['-c', 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'], { encoding: 'utf8' }).stdout.trim();

const { DatabaseSync } = await import('node:sqlite');
const db = new DatabaseSync(arg('db'), { readOnly: true });
const tripId = Number(arg('trip', db.prepare('SELECT max(id) AS id FROM trip').get().id));
const day = arg('day', null);
const tier = arg('tier', 'free');
const info = arg('info', 'discreet');
const camera = arg('camera', 'normal');
const ratio = Number(arg('ratio', '1'));
const fps = Number(arg('fps', '30'));
const outDir = path.resolve(arg('out', path.join(root, 'tools/out/t368')));
const name = arg('name', `${day ?? `trip${tripId}`}-${tier}-${info}-${camera}`);
mkdirSync(outDir, { recursive: true });

const fromTs = day === null ? -Infinity : new Date(`${day}T00:00:00`).getTime();
const toTs = day === null ? Infinity : fromTs + 24 * 3600_000;
const inRange = (ts) => ts >= fromTs && ts < toTs;

// --- the trip, as `videoSource.ts` gathers it (unmasked) ------------------------
const fixes = db.prepare('SELECT ts, lat, lon, accuracy_m, speed_mps FROM raw_fix WHERE trip_id = ? ORDER BY ts').all(tripId);
const events = db.prepare('SELECT ts, activity, transition FROM activity_event ORDER BY ts').all();
const labels = activitiesAt(events, fixes.map((fix) => fix.ts));
const graph = decodeRoadGraph(JSON.parse(readFileSync(path.join(root, 'content/roads.json'), 'utf8')));
const { chains } = matchTrace(graph, fixes.map((fix, i) => ({ ...fix, activity: labels[i] })));
const runs = chains.flatMap((chain) => chainTimedRuns(graph, chain))
  .map((run) => keepSimplified(run.points.filter((p) => inRange(p.ts)).map((p) => ({ ...p, accuracy_m: null }))))
  .filter((points) => points.length >= 2);
const pack = JSON.parse(readFileSync(path.join(root, 'content/pois.json'), 'utf8'));
const places = new Map(pack.places.map((place) => [place.id, place.name]));
const awards = db.prepare('SELECT place_id, awarded_ts FROM stamp_award WHERE trip_id = ? ORDER BY awarded_ts').all(tripId)
  .filter((a) => places.has(a.place_id) && inRange(a.awarded_ts))
  .map((a) => ({ placeId: a.place_id, awardedTs: a.awarded_ts }));
const inside = fixes.filter((f) => inRange(f.ts));
const film = composeSouvenir({
  trace: { fixes: inside, safeToShare: true, reason: 'video-render' },
  stamps: awards.map((a) => ({ placeId: a.placeId, awardedTs: a.awardedTs })),
  totalPlaces: pack.places.length, gapThresholdMs: 0,
  roads: runs.map((points) => ({ faded: false, fixes: points })),
});
if (!film.renderable) throw new Error(`no film: ${film.reason}`);

// Lit km: each matched road once, on a 40 m grid (not the trip viewer's own figure).
const seen = new Set();
let litM = 0;
for (const points of runs) {
  for (let k = 1; k < points.length; k += 1) {
    const cell = `${Math.round(points[k].lat / 0.00036)}:${Math.round(points[k].lon / 0.00043)}`;
    const d = distanceM(points[k - 1], points[k]);
    if (!seen.has(cell)) litM += d;
    seen.add(cell);
  }
}

const regions = JSON.parse(readFileSync(path.join(root, 'content/regions.json'), 'utf8'));
const islandOutlines = regions.features
  .filter((f) => f.properties.islandId === 'ilha-da-madeira')
  .map((f) => {
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    // The largest by area, as `regionPack.largestRing` (by points, Santa Cruz's was the Desertas).
    const area = (ring) => Math.abs(ring.reduce((sum, [x, y], i) => { const [x2, y2] = ring[(i + 1) % ring.length]; return sum + x * y2 - x2 * y; }, 0));
    return polys.map((p) => p[0]).sort((a, b) => area(b) - area(a))[0];
  });

const styleText = readFileSync(path.join(root, 'app/assets/map/light.json'), 'utf8');
const meta = JSON.parse(styleText).metadata;
const dayKey = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const input = {
  film, roads: runs.map((points) => ({ points })), awards, placeNames: places, totalKm: litM / 1000,
  firstTs: day === null ? db.prepare('SELECT started_ts FROM trip WHERE id = ?').get(tripId).started_ts : fromTs,
  lastTs: day === null ? inside[inside.length - 1].ts : fromTs,
  dayKey, language: arg('lang', 'pt'), title: pack.destination ?? '',
  relief: meta['madeira:relief'] || undefined, imagery: meta['madeira:imagery'] || undefined,
  islandOutlines, tier, choices: { info, camera },
};
const job = buildVideoJob(input, prepareVideo(input));

// Quicker than the phone, when asked: fewer pixels, every other frame.
const every = Math.max(1, Math.round(job.fps / fps));
job.frames = job.frames.filter((_, i) => i % every === 0);
job.overlays = job.overlays.filter((_, i) => i % every === 0);
job.fps = job.fps / every;
job.pixelRatio = ratio;

// --- the style, as the app paints it, on this server ------------------------------
let server;
const port = await new Promise((resolve) => {
  server = http.createServer(handle).listen(0, '127.0.0.1', () => resolve(server.address().port));
});
const base = `http://127.0.0.1:${port}/app/assets/map`;
let style = JSON.parse(styleText
  .replaceAll('{{TILES_PMTILES}}', `pmtiles://${base}/madeira.pmtiles`)
  .replaceAll('{{TERRAIN_PMTILES}}', `pmtiles://${base}/madeira-terrain.pmtiles`)
  .replaceAll('{{GLYPHS}}', `${base}/fonts`));
style = applyVideoPalette(style);
if (input.imagery) style = applyVideoSatellite(style, `pmtiles://${base}/madeira-satellite.pmtiles`);

const page = {
  '/job.json': JSON.stringify(job),
  '/style.json': JSON.stringify(style),
};
let finished;
const done = new Promise((resolve) => { finished = resolve; });

function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST') {
    const parts = [];
    req.on('data', (c) => parts.push(c));
    req.on('end', () => {
      const body = Buffer.concat(parts);
      if (url.pathname === '/log') process.stdout.write(`  page: ${body.toString()}\n`);
      if (url.pathname === '/save') finished({ ok: true, bytes: body });
      if (url.pathname === '/fail') finished({ ok: false, message: body.toString() });
      res.end('ok');
    });
    return;
  }
  if (page[url.pathname]) { res.setHeader('content-type', 'application/json'); res.end(page[url.pathname]); return; }
  const file = path.join(root, decodeURIComponent(url.pathname));
  if (!file.startsWith(root) || !existsSync(file)) { res.statusCode = 404; res.end(); return; }
  const type = file.endsWith('.js') ? 'text/javascript' : file.endsWith('.html') ? 'text/html' : file.endsWith('.png') ? 'image/png' : 'application/octet-stream';
  res.setHeader('content-type', type);
  res.end(readFileSync(file));
}

console.log(`${name}: ${job.frames.length} frames, ${(job.durationMs / 1000).toFixed(1)} s, ${Math.round(360 * ratio)} x ${Math.round(640 * ratio)} at ${job.fps} fps`);
const started = Date.now();
const chrome = spawn(CHROME, [
  '--headless=new', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist',
  '--window-size=360,640', '--hide-scrollbars', `--user-data-dir=${path.join(outDir, '.chrome')}`,
  `http://127.0.0.1:${port}/tools/lib/video-render-page.html`,
], { stdio: 'ignore' });
const result = await done;
chrome.kill();
server.close();
if (!result.ok) throw new Error(result.message);
const mp4 = path.join(outDir, `${name}.mp4`);
writeFileSync(mp4, result.bytes);
console.log(`  ${mp4} (${(result.bytes.length / 1e6).toFixed(1)} MB) in ${Math.round((Date.now() - started) / 1000)} s`);

// Stills, for looking: a sheet of moments.
const stills = (arg('stills', '0.4,1.2,2.2,3.2,6,10,end-3.2,end-1.6,end-0.1')).split(',');
const at = stills.map((s) => (s.startsWith('end') ? job.durationMs / 1000 + Number(s.slice(3)) : Number(s)));
const pngs = at.map((t, k) => {
  const png = path.join(outDir, `${name}-${k}.png`);
  spawnSync(FFMPEG, ['-y', '-loglevel', 'error', '-ss', String(Math.max(0, t)), '-i', mp4, '-frames:v', '1', '-vf', 'scale=360:-1', png]);
  return png;
});
const sheet = path.join(outDir, `${name}-sheet.jpg`);
const inputs = pngs.flatMap((p) => ['-i', p]);
spawnSync(FFMPEG, ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', `${pngs.map((_, k) => `[${k}]`).join('')}hstack=inputs=${pngs.length}`, '-q:v', '3', sheet]);
console.log(`  sheet ${sheet} at ${at.map((t) => t.toFixed(1)).join(', ')} s`);
