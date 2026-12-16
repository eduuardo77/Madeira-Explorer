/**
 * The trip video (T-369) drawn by the real `renderer.js` in a desktop browser,
 * from a job `buildVideoJob` makes of a synthetic trip on real roads.
 *
 *     node tools/preview-trip-video.mjs [--port 8124] [--shape round|south]
 *     → open http://localhost:8124/ (the page draws the six scenes)
 *     → tools/out/trip-video/contact-<shape>.jpg, the approved frames above the six
 *
 * The trip is made up: towns joined by the cheapest roads in
 * `content/roads.json`, one leg after another over several days. *round* goes
 * round the island, as the approved mock-up did; *south* stays on the south
 * coast. Nobody's data: safe to show anywhere.
 *
 * Serves the repository read-only and takes one POST, the contact sheet. Not
 * shipped; the phone runs the same renderer in its WebView.
 */

import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.removeAllListeners('warning');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => import(pathToFileURL(path.join(root, 'app/src', p)).href);
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
};
const port = Number(arg('port', '8124'));
const shape = arg('shape', 'round');

const { decodeRoadGraph } = await load('matching/roadGraph.ts');
const { composeSouvenir } = await load('souvenir/composition.ts');
const { buildVideoJob } = await load('souvenir/videoJob.ts');
const { applyTripLook, applyVideoPalette, applyVideoSatellite } = await load('map/videoPalette.ts');

// --- a synthetic trip on real roads ------------------------------------------------

const raw = JSON.parse(readFileSync(path.join(root, 'content/roads.json'), 'utf8'));
const g = decodeRoadGraph(raw);
const kind = raw.edgeKind;
const cost = { m: 0.6, p: 0.7, r: 0.8, t: 1.2 };
const weight = (e) => g.edgeLength[e] * (cost[kind[e].toLowerCase()] ?? 9);
function nearestNode(lat, lon) {
  let best = -1;
  let bd = Infinity;
  for (let e = 0; e < g.edgeCount; e += 1) {
    if (!'mprt'.includes(kind[e].toLowerCase())) continue;
    const i = g.pointStart[e];
    const d = Math.hypot(g.lat[i] - lat, (g.lon[i] - lon) * 0.84);
    if (d < bd) { bd = d; best = g.edgeFrom[e]; }
  }
  return best;
}
function route(a, b) {
  const dist = new Float64Array(g.nodeCount).fill(Infinity);
  const via = new Int32Array(g.nodeCount).fill(-1);
  const queue = [[0, a]];
  dist[a] = 0;
  while (queue.length) {
    let k = 0;
    for (let i = 1; i < queue.length; i += 1) if (queue[i][0] < queue[k][0]) k = i;
    const [d, n] = queue.splice(k, 1)[0];
    if (n === b) break;
    if (d > dist[n]) continue;
    for (let i = g.adjStart[n]; i < g.adjStart[n + 1]; i += 1) {
      const e = g.adjEdge[i];
      const m = g.edgeFrom[e] === n ? g.edgeTo[e] : g.edgeFrom[e];
      const nd = d + weight(e);
      if (nd < dist[m]) { dist[m] = nd; via[m] = e; queue.push([nd, m]); }
    }
  }
  const out = [];
  for (let n = b; n !== a; ) {
    const e = via[n];
    if (e < 0) return out;
    const pts = [];
    for (let i = g.pointStart[e]; i < g.pointStart[e + 1]; i += 1) pts.push([g.lat[i], g.lon[i]]);
    if (g.edgeTo[e] !== n) pts.reverse();
    out.unshift(...pts);
    n = g.edgeFrom[e] === n ? g.edgeTo[e] : g.edgeFrom[e];
  }
  return out;
}
// Towns, [lat, lon]. A tool's stand-in for where someone drove; never shipped.
const TOWN = {
  funchal: [32.65, -16.908], canico: [32.6505, -16.84], machico: [32.718, -16.766], santana: [32.805, -16.881],
  vicente: [32.805, -17.044], moniz: [32.866, -17.17], calheta: [32.72, -17.176], ribeira: [32.672, -17.063],
  poiso: [32.714, -16.888], camacha: [32.679, -16.844], canical: [32.743, -16.71], camara: [32.654, -16.976],
};
const DAYS = {
  round: [
    [['funchal', 'canico'], ['canico', 'machico']],
    [['machico', 'santana']],
    [['santana', 'vicente']],
    [['vicente', 'moniz']],
    [['moniz', 'calheta']],
    [['calheta', 'ribeira'], ['ribeira', 'funchal']],
    [['funchal', 'poiso'], ['canico', 'camacha']],
  ],
  south: [
    [['funchal', 'canico'], ['canico', 'machico']],
    [['funchal', 'camara']],
    [['camara', 'ribeira'], ['ribeira', 'calheta']],
  ],
}[shape];
if (!DAYS) throw new Error(`--shape round|south`);

const DAY_MS = 86_400_000;
const T0 = Date.parse('2026-10-05T09:00:00Z');
const roads = [];
DAYS.forEach((legs, d) => {
  let ts = T0 + d * DAY_MS;
  for (const [from, to] of legs) {
    const points = route(nearestNode(...TOWN[from]), nearestNode(...TOWN[to]));
    const fixes = [];
    for (let i = 0; i < points.length; i += 1) {
      if (i > 0) ts += Math.max(1000, Math.hypot(points[i][0] - points[i - 1][0], (points[i][1] - points[i - 1][1]) * 0.84) * 111_000 / 11 * 1000);
      fixes.push({ ts: Math.round(ts), lat: points[i][0], lon: points[i][1] });
    }
    if (fixes.length < 2) throw new Error(`no road from ${from} to ${to}`);
    roads.push({ points: fixes });
    ts += 3_600_000;
  }
});
const fixes = roads.flatMap((r) => r.points.map((p) => ({ ...p, accuracy_m: 10 })));
const km = roads.reduce((sum, r) => sum + r.points.slice(1).reduce((s, p, i) => s + Math.hypot(p.lat - r.points[i].lat, (p.lon - r.points[i].lon) * 0.84) * 111.2, 0), 0);
const awardAt = (k) => roads[Math.min(roads.length - 1, k)].points[Math.floor(roads[Math.min(roads.length - 1, k)].points.length / 2)].ts;
const awards = [0, 2, 4].map((k, i) => ({ placeId: `p${i}`, awardedTs: awardAt(k) }));
const composition = composeSouvenir({
  trace: { fixes, safeToShare: true, reason: 'synthetic' },
  stamps: awards,
  totalPlaces: 83,
  gapThresholdMs: 30 * 60_000,
  roads: roads.map((r) => ({ fixes: r.points.map((p) => ({ ...p, accuracy_m: null })), faded: false })),
});
if (!composition.renderable) throw new Error(composition.reason);

const mistMeta = JSON.parse(readFileSync(path.join(root, 'content/mist/ilha-da-madeira.json'), 'utf8'));
const t0 = Date.now();
const job = buildVideoJob({
  film: composition,
  roads,
  awards,
  placeNames: new Map(awards.map((a) => [a.placeId, a.placeId])),
  totalKm: km,
  firstTs: fixes[0].ts,
  lastTs: fixes[fixes.length - 1].ts,
  dayKey: (ts) => new Date(ts).toISOString().slice(0, 10),
  language: 'pt',
  title: 'Madeira',
  relief: 'Regional Government of Madeira (MDT 2018)',
  imagery: 'Sentinel-2 cloudless 2016, EOX',
  islandOutlines: [],
  mist: mistMeta,
  tier: 'free',
  choices: { info: 'discreet', camera: 'normal' },
});
const bearings = job.frames.map((f) => f[4]);
const maxRate = Math.max(...bearings.slice(1).map((b, i) => Math.abs(b - bearings[i]))) * job.fps;
console.log(`trip: ${DAYS.length} days, ${Math.round(km)} km; job in ${Date.now() - t0} ms, ${job.frames.length} frames, bearing ${bearings[0].toFixed(0)} to ${bearings[bearings.length - 1].toFixed(0)}, at most ${maxRate.toFixed(1)} deg/s`);

// --- the style, as the app builds it (`videoSource.ts`) ------------------------------

const origin = `http://localhost:${port}`;
const lightText = readFileSync(path.join(root, 'app/assets/map/light.json'), 'utf8')
  .replaceAll('{{TILES_PMTILES}}', `pmtiles://${origin}/app/assets/map/madeira.pmtiles`)
  .replaceAll('{{TERRAIN_PMTILES}}', `pmtiles://${origin}/app/assets/map/madeira-terrain.pmtiles`)
  .replaceAll('{{GLYPHS}}', `${origin}/app/assets/map/fonts`);
const style = applyTripLook(applyVideoSatellite(applyVideoPalette(JSON.parse(lightText)), `pmtiles://${origin}/app/assets/map/madeira-satellite.pmtiles`));

const out = path.join(root, 'tools/out/trip-video');
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, 'job.json'), JSON.stringify(job));
writeFileSync(path.join(out, 'style.json'), JSON.stringify(style));

// --- the page and the server ----------------------------------------------------------

const VIDEO3D = '/app/modules/video-export/android/src/main/assets/video3d';
// The six scenes, a moment in each (the approved stills' times).
const SHOTS = [1000, 3700, 5700, 9200, 11800, 14800];
const page = `<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;background:#0a375c;overflow:hidden}
#stage{position:fixed;left:0;top:0;width:360px;height:640px;transform-origin:0 0}
#map,#overlay{position:absolute;left:0;top:0;width:360px;height:640px}</style></head>
<body><div id="stage"><div id="map"></div><canvas id="overlay"></canvas></div><p id="status" style="position:fixed;right:8px;bottom:8px;color:#fff;font:14px sans-serif"></p>
<script src="${VIDEO3D}/lib/maplibre-gl.js"></script><script src="${VIDEO3D}/lib/pmtiles.js"></script><script src="${VIDEO3D}/lib/mp4-muxer.js"></script>
<script src="${VIDEO3D}/renderer.js"></script>
<script>
(async () => {
  const say = (m) => { document.getElementById('status').textContent = m; console.log(m); };
  const [jobData, styleData] = await Promise.all(['job.json', 'style.json'].map((f) => fetch('/tools/out/trip-video/' + f).then((r) => r.json())));
  say('loading');
  await bruma.load(jobData, styleData, null, { mist: '/content/mist/ilha-da-madeira-mist.png', coast: '/content/mist/ilha-da-madeira-coast.png', land: '/content/mist/ilha-da-madeira-land.png' });
  // As saving does: the map at 3x, frames drawn whole.
  exporting = { cancelled: false };
  map.setPixelRatio(3);
  const W = 1080, H = 1920, S = 0.4;
  const approved = await new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = '/docs/tripvideo/reference/approved-frames.jpg'; });
  const sheet = document.createElement('canvas');
  const cell = Math.round(W * S), gap = 16;
  sheet.width = 6 * cell + 7 * gap;
  const approvedH = Math.round(approved.height * (sheet.width - 2 * gap) / approved.width);
  sheet.height = gap + approvedH + gap + Math.round(H * S) + gap;
  const sc = sheet.getContext('2d');
  sc.fillStyle = '#111'; sc.fillRect(0, 0, sheet.width, sheet.height);
  sc.drawImage(approved, gap, gap, sheet.width - 2 * gap, approvedH);
  const frame = document.createElement('canvas'); frame.width = W; frame.height = H;
  const fc = frame.getContext('2d');
  const shots = ${JSON.stringify(SHOTS)};
  // Walk the frames in order, as saving does, so the roads and the mist build up as they would.
  let k = 0;
  const times = [];
  for (let i = 0; i < jobData.frames.length && k < shots.length; i += 1) {
    if (jobData.frames[i][0] < shots[k] && i % 6 !== 0) continue;
    const t0 = performance.now();
    showFrame(i);
    if (jobData.frames[i][0] < shots[k]) continue;
    await settled(map, 15000);
    // The mist's drape lands a render later than the camera: one more, settled.
    map.terrain && map.terrain.sourceCache.freeRtt(); map.triggerRepaint(); await settled(map, 15000);
    times.push(Math.round(performance.now() - t0));
    fc.setTransform(1, 0, 0, 1, 0, 0);
    fc.drawImage(map.getCanvas(), 0, 0, W, H);
    fc.scale(3, 3);
    paintOverlay(fc, jobData.overlays[i]);
    sc.drawImage(frame, gap + k * (cell + gap), gap + approvedH + gap, cell, Math.round(H * S));
    say('shot ' + (k + 1) + ' at ' + jobData.frames[i][0] + ' ms, bearing ' + jobData.frames[i][4].toFixed(0));
    k += 1;
  }
  const blob = await new Promise((r) => sheet.toBlob(r, 'image/jpeg', 0.9));
  await fetch('/save?name=contact-${shape}.jpg', { method: 'POST', body: blob });
  say('done: ' + times.join(' ms, ') + ' ms');
  window.done = true;
})().catch((e) => { document.getElementById('status').textContent = 'failed: ' + (e && e.stack || e); console.error(e); });
</script></body></html>`;

const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.pmtiles': 'application/octet-stream', '.pbf': 'application/x-protobuf', '.html': 'text/html' };
createServer((req, res) => {
  const url = new URL(req.url, origin);
  if (req.method === 'POST' && url.pathname === '/save') {
    const name = path.basename(url.searchParams.get('name') ?? 'contact.jpg');
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      writeFileSync(path.join(out, name), Buffer.concat(chunks));
      console.log(`saved tools/out/trip-video/${name}`);
      res.end('ok');
    });
    return;
  }
  if (url.pathname === '/') { res.setHeader('content-type', 'text/html'); res.end(page); return; }
  const file = path.join(root, decodeURIComponent(url.pathname));
  if (!file.startsWith(root)) { res.statusCode = 403; res.end(); return; }
  try {
    const bytes = readFileSync(file);
    res.setHeader('content-type', TYPES[path.extname(file)] ?? 'application/octet-stream');
    res.end(bytes);
  } catch {
    res.statusCode = 404;
    res.end();
  }
}).listen(port, () => console.log(`open ${origin}/`));
