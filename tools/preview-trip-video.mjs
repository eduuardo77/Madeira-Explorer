/**
 * The trip video (T-369) drawn by the real `renderer.js` in a desktop browser,
 * from jobs `buildVideoJob` makes of synthetic trips on real roads, one for
 * every kind of trip the spec names (`docs/tripvideo/SPEC.md`).
 *
 *     node tools/preview-trip-video.mjs [--port 8124] [--types round,day,...]
 *     → open http://localhost:8124/ (the page draws every type in turn)
 *     → tools/out/trip-video/contact-<type>.jpg, the approved frames above the six
 *     → tools/out/trip-video/report.json: per type, the camera's turn, and
 *       anything readable drawn outside the Reels safe area, and any shot after
 *       3 s with no road on the map (noRoadAtMs). Keep the pane in view: a hidden
 *       page draws no frames and stalls.
 *
 * Frame scan: open http://localhost:8124/?scan=1 instead. Every one of each
 * type's frames is drawn in order and its map counted for black or see-through
 * pixels (nothing drawn: only sea may show, T-369), and checked for the
 * layout: a stamp cut by the edge, over the words or in the percentage scene,
 * land at the opening's title, the share of island in the bottom 40% while the
 * pen draws (bottomEmpty: under 5%). The faults go to report-scan.json and the worst of each type to scan-<type>-<frame>.png.
 * ?scan=1&only=day,levada scans those alone, to report-scan-day-levada.json: several pages can share the work.
 * ?shots=round:378,390;portosanto:300 saves those frames whole as shot-<type>-<frame>.png.
 *
 * A day's closer camera (T-374): --compare also makes each one-day type's job
 * with the whole island's camera. Open http://localhost:8124/?compare=1: that over the closer one,
 * tools/out/trip-video/closer-<type>.jpg, and closer-all.jpg, every type at one moment.
 *
 * Types: round (a whole trip round the island), day (one day of it), south
 * (stays on the south coast), short (a few km in Funchal), levada (a walk on a
 * levada only), portosanto, nostamps (the south trip with no stamp earned).
 *
 * The trips are made up: towns joined by the cheapest roads in
 * `content/roads.json`. Stamps are earned at the real places the route passes
 * (`content/pois.json`), drawn by the passport's own art; the percentage is
 * the real share of the island's roads for cars the route lit (D-119). Nobody's
 * data: safe to show anywhere.
 *
 * --jobs <folder>: write the jobs there and stop, no server (`render-trip-reel.mjs app-<type>`
 * draws them as marketing footage).
 *
 * Serves the repository read-only and takes POSTs of its own output. Not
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

const { decodeRoadGraph } = await load('matching/roadGraph.ts');
const { carRoadShare, sharePercent } = await load('matching/carRoadShare.ts');
const { buildVideoJob } = await load('souvenir/videoJob.ts');
const comparing = process.argv.includes('--compare');
const { DRAW_FROM_MS, DRAW_TO_MS } = await load('souvenir/tripTimeline.ts');
const { MIST_MARGIN_DEG } = await load('souvenir/videoMist.ts');
/** The island's land box, as the app passes it: the baked mist's box less its margin of sea. */
const landOf = (b) => ({ west: b.west + MIST_MARGIN_DEG, south: b.south + MIST_MARGIN_DEG, east: b.east - MIST_MARGIN_DEG, north: b.north - MIST_MARGIN_DEG });
const { videoRoads } = await load('souvenir/videoRoads.ts');
const { decodeRelief } = await load('souvenir/videoRelief.ts');
const { dayEnds } = await load('souvenir/accommodation.ts');
const { designFor } = await load('passport/stampArt.ts');
const { stampSvg } = await load('passport/stampSvg.ts');
const { applyTripLook, applyVideoPalette, applyVideoSatellite } = await load('map/videoPalette.ts');

// --- the trips ------------------------------------------------------------------------

const raw = JSON.parse(readFileSync(path.join(root, 'content/roads.json'), 'utf8'));
const g = decodeRoadGraph(raw);
const kind = raw.edgeKind;
const pack = JSON.parse(readFileSync(path.join(root, 'content/pois.json'), 'utf8'));

const DRIVE = { cost: { m: 0.6, p: 0.7, r: 0.8, t: 1.2 }, speed: 11 };
const WALK = { cost: { l: 1, f: 4, t: 6, r: 12 }, speed: 1.2 };

function nearestNode(lat, lon, mode) {
  let best = -1;
  let bd = Infinity;
  for (let e = 0; e < g.edgeCount; e += 1) {
    if (mode.cost[kind[e].toLowerCase()] === undefined) continue;
    for (const end of [g.pointStart[e], g.pointStart[e + 1] - 1]) {
      const d = Math.hypot(g.lat[end] - lat, (g.lon[end] - lon) * 0.84);
      if (d < bd) { bd = d; best = end === g.pointStart[e] ? g.edgeFrom[e] : g.edgeTo[e]; }
    }
  }
  return best;
}

/** The cheapest road from a to b: its points [lat, lon] and the edges it uses whole. */
function route(a, b, mode) {
  const weight = (e) => g.edgeLength[e] * (mode.cost[kind[e].toLowerCase()] ?? Infinity);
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
      const w = weight(e);
      if (!Number.isFinite(w)) continue;
      const m = g.edgeFrom[e] === n ? g.edgeTo[e] : g.edgeFrom[e];
      if (d + w < dist[m]) { dist[m] = d + w; via[m] = e; queue.push([d + w, m]); }
    }
  }
  const points = [];
  const edges = [];
  for (let n = b; n !== a; ) {
    const e = via[n];
    if (e < 0) return { points: [], edges: [] };
    const pts = [];
    for (let i = g.pointStart[e]; i < g.pointStart[e + 1]; i += 1) pts.push([g.lat[i], g.lon[i]]);
    if (g.edgeTo[e] !== n) pts.reverse();
    points.unshift(...pts);
    edges.push(e);
    n = g.edgeFrom[e] === n ? g.edgeTo[e] : g.edgeFrom[e];
  }
  return { points, edges };
}

/** A levada's line from content, its pieces joined end to nearest start: [lat, lon] points. */
function levadaLine(placeId) {
  const feature = JSON.parse(readFileSync(path.join(root, 'content/levadas.json'), 'utf8')).features.find((f) => f.properties.placeId === placeId);
  const pieces = feature.geometry.coordinates.map((line) => line.map(([lon, lat]) => [lat, lon]));
  const points = [...pieces.shift()];
  while (pieces.length) {
    const end = points[points.length - 1];
    let best = 0;
    let flip = false;
    let bd = Infinity;
    pieces.forEach((p, i) => {
      for (const [q, f] of [[p[0], false], [p[p.length - 1], true]]) {
        const d = Math.hypot(q[0] - end[0], q[1] - end[1]);
        if (d < bd) { bd = d; best = i; flip = f; }
      }
    });
    const next = pieces.splice(best, 1)[0];
    points.push(...(flip ? next.reverse() : next));
  }
  return { points, edges: [] };
}

// Towns, [lat, lon]. A tool's stand-in for where someone went; never shipped.
const TOWN = {
  funchal: [32.65, -16.908], canico: [32.6505, -16.84], machico: [32.718, -16.766], santana: [32.805, -16.881],
  vicente: [32.805, -17.044], moniz: [32.866, -17.17], calheta: [32.72, -17.176], ribeira: [32.672, -17.063],
  aeroporto: [32.6925, -16.7765], poiso: [32.714, -16.888], camacha: [32.679, -16.844], camara: [32.654, -16.976],
  lido: [32.6365, -16.9345], monte: [32.6745, -16.902], se: [32.6475, -16.9085],
  furadoA: [32.7352, -16.8863], furadoB: [32.7395, -16.847],
  baleira: [33.0593, -16.3337], calhetaPS: [33.0247, -16.38], camachaPS: [33.085, -16.331], portela: [33.0663, -16.3174],
};
const ROUND = [
  [['funchal', 'canico'], ['canico', 'machico']],
  [['machico', 'santana']],
  [['santana', 'vicente']],
  [['vicente', 'moniz']],
  [['moniz', 'calheta']],
  [['calheta', 'ribeira'], ['ribeira', 'funchal']],
  [['funchal', 'poiso'], ['canico', 'camacha']],
];
const SOUTH = [[['funchal', 'canico'], ['canico', 'machico']], [['funchal', 'camara']], [['camara', 'ribeira'], ['ribeira', 'calheta']]];
const TYPES = {
  round: { days: ROUND, mode: DRIVE, island: 'ilha-da-madeira', stamps: true },
  day: { days: [ROUND[0]], mode: DRIVE, island: 'ilha-da-madeira', stamps: true },
  south: { days: SOUTH, mode: DRIVE, island: 'ilha-da-madeira', stamps: true },
  short: { days: [[['se', 'lido'], ['lido', 'monte']]], mode: DRIVE, island: 'ilha-da-madeira', stamps: true },
  // Levadas are pieces of their own in the road graph: the walk follows the content's line.
  levada: { days: [[['furadoA', 'furadoB']]], mode: WALK, island: 'ilha-da-madeira', stamps: true, levada: 'levada-do-furado' },
  portosanto: { days: [[['baleira', 'calhetaPS'], ['calhetaPS', 'camachaPS']], [['camachaPS', 'portela'], ['portela', 'baleira']]], mode: DRIVE, island: 'porto-santo', stamps: true },
  nostamps: { days: SOUTH, mode: DRIVE, island: 'ilha-da-madeira', stamps: false },
  // One day like the lead's 21 Nov 2026: east, up to the north coast, back over the middle; no stamp earned.
  north: { days: [[['funchal', 'machico'], ['machico', 'santana'], ['santana', 'poiso'], ['poiso', 'funchal']]], mode: DRIVE, island: 'ilha-da-madeira', stamps: false },
  // Marketing: from the airport home to Santana, and three days round the west.
  home: { days: [[['aeroporto', 'machico'], ['machico', 'santana']]], mode: DRIVE, island: 'ilha-da-madeira', stamps: true },
  west: { days: [[['funchal', 'ribeira'], ['ribeira', 'calheta']], [['calheta', 'moniz']], [['moniz', 'vicente'], ['vicente', 'ribeira']]], mode: DRIVE, island: 'ilha-da-madeira', stamps: true },
  // Marketing, January 2027: from Funchal over to the north coast and back; the airport to Calheta; a beach that became the west.
  cloud: { days: [[['funchal', 'ribeira'], ['ribeira', 'vicente'], ['vicente', 'santana'], ['santana', 'poiso'], ['poiso', 'funchal']]], mode: DRIVE, island: 'ilha-da-madeira', stamps: true },
  arrive: { days: [[['aeroporto', 'funchal'], ['funchal', 'camara'], ['camara', 'ribeira'], ['ribeira', 'calheta']]], mode: DRIVE, island: 'ilha-da-madeira', stamps: true },
  beach: { days: [[['funchal', 'ribeira'], ['ribeira', 'calheta'], ['calheta', 'moniz'], ['moniz', 'vicente'], ['vicente', 'funchal']]], mode: DRIVE, island: 'ilha-da-madeira', stamps: true },
};
const wanted = arg('types', Object.keys(TYPES).join(',')).split(',');

const DAY_MS = 86_400_000;
const T0 = Date.parse('2026-10-05T09:00:00Z');
const kmBetween = (a, b) => Math.hypot(a.lat - b.lat, (a.lon - b.lon) * 0.84) * 111.2;

function makeTrip(name) {
  const type = TYPES[name];
  const roads = [];
  const visited = new Map();
  type.days.forEach((legs, d) => {
    let ts = T0 + d * DAY_MS;
    for (const [from, to] of legs) {
      const { points, edges } = type.levada ? levadaLine(type.levada) : route(nearestNode(...TOWN[from], type.mode), nearestNode(...TOWN[to], type.mode), type.mode);
      if (points.length < 2) throw new Error(`${name}: no way from ${from} to ${to}`);
      for (const e of edges) visited.set(e, [[0, g.edgeLength[e]]]);
      const fixes = [];
      for (let i = 0; i < points.length; i += 1) {
        if (i > 0) ts += Math.max(1000, (kmBetween({ lat: points[i][0], lon: points[i][1] }, { lat: points[i - 1][0], lon: points[i - 1][1] }) * 1000 / type.mode.speed) * 1000);
        fixes.push({ ts: Math.round(ts), lat: points[i][0], lon: points[i][1] });
      }
      roads.push(fixes);
      ts += 3_600_000;
    }
  });
  const all = roads.flat();
  const km = roads.reduce((sum, r) => sum + r.slice(1).reduce((s, p, i) => s + kmBetween(p, r[i]), 0), 0);

  // Stamps at the real places the route passes within their geofence.
  const awards = [];
  const places = new Map();
  if (type.stamps) {
    for (const place of pack.places) {
      let best = null;
      for (const fence of place.geofences) {
        for (const p of all) {
          const m = kmBetween(p, fence) * 1000;
          if (m <= fence.radiusM + 30 && (best === null || p.ts < best.ts)) best = { ts: p.ts, fence };
        }
      }
      if (best === null) continue;
      awards.push({ placeId: place.id, awardedTs: best.ts });
      const design = designFor(place.id, place.category, undefined, place.bandName);
      const at = place.geofences[0];
      places.set(place.id, { name: place.name, lon: at.lon, lat: at.lat, svg: stampSvg(place.id, design, place.name, true, 452), tiltDeg: design.tiltDeg });
    }
    awards.sort((a, b) => a.awardedTs - b.awardedTs);
  }

  const mistMeta = JSON.parse(readFileSync(path.join(root, `content/mist/${type.island}.json`), 'utf8'));
  const share = carRoadShare(g, visited, mistMeta.box);
  const input = {
    // Masked as the app masks it (T-369): 300 m round where each day began and ended.
    roads: videoRoads(roads, dayEnds(roads.flat().map((f) => ({ ...f, accuracy_m: 10 }))), 300),
    awards,
    places,
    // As videoSource gives it: every place, best known first (T-369).
    passed: pack.places.filter((p) => p.geofences.length > 0).map((p) => ({
      id: p.id, name: p.name, lon: p.geofences[0].lon, lat: p.geofences[0].lat,
      rank: { village: 0, landmark: 1, beach: 2, viewpoint: 3, levada: 4 }[p.category] ?? 9,
      fences: p.geofences.map(({ lat, lon, radiusM }) => ({ lat, lon, radiusM })),
    })),
    totalKm: km,
    firstTs: all[0].ts,
    dayCount: type.days.length,
    dayKey: (ts) => new Date(ts).toISOString().slice(0, 10),
    language: arg('language', 'pt'),
    title: 'Madeira',
    // A day's video has no percentage (`videoSource.ts`).
    sharePercent: type.days.length === 1 ? null : sharePercent(share),
    relief: 'Regional Government of Madeira (MDT 2018)',
    imagery: 'Sentinel-2 cloudless 2016, EOX',
    mist: mistMeta,
    island: landOf(mistMeta.box),
    heights: decodeRelief(JSON.parse(readFileSync(path.join(root, `content/mist/${type.island}-heights.json`), 'utf8'))),
    oneDay: type.days.length === 1,
  };
  const job = buildVideoJob(input);
  if (comparing && type.days.length === 1) writeFileSync(path.join(out, `job-${name}-whole.json`), JSON.stringify(buildVideoJob({ ...input, oneDay: false })));
  const bearings = job.frames.map((f) => f[4]);
  const rates = bearings.slice(1).map((b, i) => (b - bearings[i]) * job.fps);
  const jolts = rates.slice(1).map((r, i) => Math.abs(r - rates[i]) * job.fps);
  const camera = {
    from: Math.round(bearings[0]), to: Math.round(bearings.at(-1)),
    turn: Math.round(Math.abs(bearings.at(-1) - bearings[0])),
    maxDegPerS: Number(Math.max(...rates.map(Math.abs)).toFixed(1)),
    maxDegPerS2: Math.round(Math.max(...jolts)),
    zoom: [Math.min(...job.frames.map((f) => f[3])).toFixed(2), Math.max(...job.frames.map((f) => f[3])).toFixed(2)],
    // The longest the bearing stays within 2 degrees while the pen draws, ms (never over 2,000: the lead, 17 Dec).
    longestHoldMs: (() => {
      const d = job.frames.filter((f) => f[0] >= DRAW_FROM_MS && f[0] <= DRAW_TO_MS);
      let longest = 0;
      for (let a = 0; a < d.length; a += 1) {
        let lo = d[a][4], hi = lo, b = a;
        while (b + 1 < d.length && Math.max(hi, d[b + 1][4]) - Math.min(lo, d[b + 1][4]) <= 2) { b += 1; lo = Math.min(lo, d[b][4]); hi = Math.max(hi, d[b][4]); }
        longest = Math.max(longest, d[b][0] - d[a][0]);
      }
      return Math.round(longest);
    })(),
  };
  const summary = { days: type.days.length, km: Math.round(km), stamps: awards.length, share: Number((share * 100).toFixed(1)), percent: sharePercent(share), camera };
  console.log(`${name}: ${JSON.stringify(summary)}`);
  return { job, island: type.island, summary };
}

const jobsOnly = arg('jobs', null);
const out = path.resolve(root, jobsOnly ?? 'tools/out/trip-video');
mkdirSync(out, { recursive: true });
const summaries = {};
for (const name of wanted) {
  const { job, island, summary } = makeTrip(name);
  summaries[name] = { ...summary, island };
  writeFileSync(path.join(out, `job-${name}.json`), JSON.stringify(job));
}
writeFileSync(path.join(out, 'types.json'), JSON.stringify(summaries));
if (jobsOnly) process.exit(0);

// --- the style, as the app builds it (`videoSource.ts`) ------------------------------

const origin = `http://localhost:${port}`;
const lightText = readFileSync(path.join(root, 'app/assets/map/light.json'), 'utf8')
  .replaceAll('{{TILES_PMTILES}}', `pmtiles://${origin}/app/assets/map/madeira.pmtiles`)
  .replaceAll('{{TERRAIN_PMTILES}}', `pmtiles://${origin}/app/assets/map/madeira-terrain.pmtiles`)
  .replaceAll('{{GLYPHS}}', `${origin}/app/assets/map/fonts`);
const style = applyTripLook(applyVideoSatellite(applyVideoPalette(JSON.parse(lightText)), `pmtiles://${origin}/app/assets/map/madeira-satellite.pmtiles`));
writeFileSync(path.join(out, 'style.json'), JSON.stringify(style));

// --- the page and the server ----------------------------------------------------------

const VIDEO3D = '/app/modules/video-export/android/src/main/assets/video3d';
const page = `<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;background:#0a375c;overflow:hidden}
#stage{position:fixed;left:0;top:0;width:360px;height:640px;transform-origin:0 0}
#map,#overlay{position:absolute;left:0;top:0;width:360px;height:640px}</style></head>
<body><div id="stage"><div id="map"></div><canvas id="overlay"></canvas></div><p id="status" style="position:fixed;right:8px;bottom:8px;color:#fff;font:14px sans-serif"></p>
<script src="${VIDEO3D}/lib/maplibre-gl.js"></script><script src="${VIDEO3D}/lib/pmtiles.js"></script><script src="${VIDEO3D}/lib/mp4-muxer.js"></script>
<script src="${VIDEO3D}/encoderLadder.js"></script>
<script src="${VIDEO3D}/renderer.js"></script>
<script>
(async () => {
  const say = (m) => { document.getElementById('status').textContent = m; console.log(m); };
  const get = (f) => fetch('/tools/out/trip-video/' + f, { cache: 'no-store' }).then((r) => r.json());
  const [types, styleData] = await Promise.all([get('types.json'), get('style.json')]);
  const iconUrl = await fetch('/app/assets/icon.png').then((r) => r.blob()).then((b) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); }));
  const approved = await new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = '/docs/tripvideo/reference/approved-frames.jpg'; });
  const SAFE = { top: 90, bottom: 640 - 670 / 3, left: 65 / 3, right: 360 - 40 };
  // Every type in one page, as the app reloads in one page; ?at=n starts at the n-th type.
  // A load stalled here once only because the pane was hidden (no frames drawn); keep it in view.
  const params = new URLSearchParams(location.search);
  if (params.has('compare')) { await compare(types, styleData, iconUrl); return; }
  if (params.has('scan') || params.has('shots')) { await scan(types, styleData, iconUrl, params); return; }
  const at = Number(params.get('at') || 0);
  const report = at === 0 ? {} : await get('report.json');
  for (const [name, summary] of Object.entries(types).slice(at)) {
    const jobData = await get('job-' + name + '.json');
    say(name + ': loading');
    const isl = summary.island;
    await bruma.load(jobData, styleData, iconUrl, { mist: '/content/mist/' + isl + '-mist.texture', coast: '/content/mist/' + isl + '-coast.texture', land: '/content/mist/' + isl + '-land.texture' });
    exporting = { cancelled: false };
    map.setPixelRatio(3);
    const W = 1080, H = 1920, S = 0.4;
    const sheet = document.createElement('canvas');
    const cell = Math.round(W * S), gap = 16;
    sheet.width = 6 * cell + 7 * gap;
    const approvedH = Math.round(approved.height * (sheet.width - 2 * gap) / approved.width);
    sheet.height = gap + approvedH + gap + Math.round(H * S) + gap + 40;
    const sc = sheet.getContext('2d');
    sc.fillStyle = '#111'; sc.fillRect(0, 0, sheet.width, sheet.height);
    sc.drawImage(approved, gap, gap, sheet.width - 2 * gap, approvedH);
    const frame = document.createElement('canvas'); frame.width = W; frame.height = H;
    const fc = frame.getContext('2d');
    // The scenes' moments; the third at the first stamp landing, when there is one.
    const firstStamp = jobData.overlays.findIndex((o) => o.stamp && o.stamp.scale === 1);
    const shots = [1000, 3700, firstStamp > 0 ? jobData.frames[firstStamp][0] + 300 : 5700, 8200, 11800, 14800];
    const order = shots.map((t, k) => [t, k]).sort((a, b) => a[0] - b[0]);
    const outside = [];
    const noRoad = [];
    let k = 0;
    for (let i = 0; i < jobData.frames.length && k < order.length; i += 1) {
      const [t, slot] = order[k];
      if (jobData.frames[i][0] < t && i % 6 !== 0) continue;
      showFrame(i);
      if (jobData.frames[i][0] < t) continue;
      await settled(map, 15000);
      map.terrain && map.terrain.sourceCache.freeRtt(); map.triggerRepaint(); await settled(map, 15000);
      fc.setTransform(1, 0, 0, 1, 0, 0);
      // Cleared each shot: a blank map must show as black, not as the last shot.
      fc.fillStyle = '#000'; fc.fillRect(0, 0, W, H);
      fc.drawImage(map.getCanvas(), 0, 0, W, H);
      // The road's own orange on the map, before the overlay: none once drawing has begun is a fault.
      const px = fc.getImageData(0, 0, W, H).data;
      let road = 0;
      for (let p = 0; p < px.length; p += 16) if (px[p] > 200 && px[p + 1] > 60 && px[p + 1] < 160 && px[p + 2] < 90) road += 1;
      if (jobData.frames[i][0] > 3000 && road === 0) noRoad.push(Math.round(jobData.frames[i][0]));
      fc.scale(3, 3);
      window.brumaDrawn = [];
      paintOverlay(fc, jobData.overlays[i], jobData.frames[i]);
      for (const b of window.brumaDrawn) {
        if (b.free) continue;
        const off = b.x0 < SAFE.left - 0.5 || b.x1 > SAFE.right + 0.5 || b.y0 < SAFE.top - 0.5 || b.y1 > SAFE.bottom + 0.5;
        if (off) outside.push({ t: jobData.frames[i][0], s: b.s, box: [b.x0, b.y0, b.x1, b.y1].map((v) => Math.round(v)) });
      }
      window.brumaDrawn = null;
      sc.drawImage(frame, gap + slot * (cell + gap), gap + approvedH + gap, cell, Math.round(H * S));
      sc.fillStyle = '#fff'; sc.font = '22px sans-serif';
      sc.fillText((jobData.frames[i][0] / 1000).toFixed(1) + ' s, bearing ' + Math.round(jobData.frames[i][4]), gap + slot * (cell + gap), sheet.height - 16);
      say(name + ': shot ' + (k + 1));
      k += 1;
    }
    sc.fillStyle = '#fff'; sc.font = 'bold 26px sans-serif';
    sc.fillText(name + ': ' + JSON.stringify(summary), gap, gap + approvedH + gap - 2);
    const blob = await new Promise((r) => sheet.toBlob(r, 'image/jpeg', 0.88));
    await fetch('/save?name=contact-' + name + '.jpg', { method: 'POST', body: blob });
    report[name] = { ...summary, outsideSafeArea: outside, noRoadAtMs: noRoad };
    exporting = null;
  }
  await fetch('/save?name=report.json', { method: 'POST', body: JSON.stringify(report, null, 1) });
  say('done');
  window.done = true;
})().catch((e) => { document.getElementById('status').textContent = 'failed: ' + (e && e.stack || e); console.error(e); });

/** The whole island's framing (top row) and the closer one (bottom) at the same moments, and how much of the frame the road fills. */
async function compare(types, styleData, iconUrl) {
  const say = (m) => { document.getElementById('status').textContent = m; console.log(m); };
  const TIMES = [1000, 3700, 5700, 8200, 11800, 14800];
  const W = 432, H = 768, gap = 14, head = 44;
  const names = Object.keys(types).filter((n) => types[n].days === 1);
  const all = document.createElement('canvas');
  all.width = names.length * 2 * (W + gap) + gap; all.height = head + H + gap;
  const ac = all.getContext('2d'); ac.fillStyle = '#111'; ac.fillRect(0, 0, all.width, all.height);
  const report = {};
  const full = document.createElement('canvas'); full.width = 1080; full.height = 1920;
  const fc = full.getContext('2d');
  const label = (c, text, x, y) => { c.fillStyle = '#fff'; c.font = 'bold 24px sans-serif'; c.fillText(text, x, y); };
  for (const [n, name] of names.entries()) {
    const sheet = document.createElement('canvas');
    sheet.width = TIMES.length * (W + gap) + gap; sheet.height = 2 * (head + H) + gap;
    const sc = sheet.getContext('2d'); sc.fillStyle = '#111'; sc.fillRect(0, 0, sheet.width, sheet.height);
    for (const [row, kind] of ['whole island', 'closer'].entries()) {
      const jobData = await fetch('/tools/out/trip-video/job-' + name + (row ? '' : '-whole') + '.json', { cache: 'no-store' }).then((r) => r.json());
      const isl = types[name].island;
      say(name + ' ' + kind + ': loading');
      await bruma.load(jobData, styleData, iconUrl, { mist: '/content/mist/' + isl + '-mist.texture', coast: '/content/mist/' + isl + '-coast.texture', land: '/content/mist/' + isl + '-land.texture' });
      exporting = { cancelled: false };
      map.setPixelRatio(3);
      const fills = [];
      let k = 0;
      for (let i = 0; i < jobData.frames.length && k < TIMES.length; i += 1) {
        const due = jobData.frames[i][0] >= TIMES[k];
        if (!due && i % 6 !== 0) continue;
        showFrame(i);
        if (!due) continue;
        await settled(map, 15000);
        if (map.terrain) { map.terrain.sourceCache.freeRtt(); map.triggerRepaint(); await settled(map, 15000); }
        fc.setTransform(1, 0, 0, 1, 0, 0); fc.fillStyle = '#000'; fc.fillRect(0, 0, 1080, 1920);
        composeFrame(fc, i, 1080, 1920, 3);
        fc.setTransform(1, 0, 0, 1, 0, 0);
        // The road drawn so far, as the map projects it: its reach over the frame's width.
        let x0 = Infinity, x1 = -Infinity;
        for (const s of jobData.strokes) s.c.forEach(([x, y], j) => {
          if (s.t[j] > jobData.frames[i][7]) return;
          const p = map.project([x / 1e5, y / 1e5]); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x);
        });
        fills.push(Math.round((100 * (x1 - x0)) / 360));
        const y = row * (head + H) + head;
        sc.drawImage(full, gap + k * (W + gap), y, W, H);
        label(sc, (k === 0 ? name + ', ' + kind + ': ' : '') + (TIMES[k] / 1000).toFixed(1) + ' s, zoom ' + jobData.frames[i][3].toFixed(1) + ', road ' + fills[k] + '%', gap + k * (W + gap), y - 14);
        if (TIMES[k] === 8200) {
          if (row) await fetch('/save?name=closer-' + name + '-full.png', { method: 'POST', body: await new Promise((r) => full.toBlob(r, 'image/png')) });
          const x = gap + (n * 2 + row) * (W + gap);
          ac.drawImage(full, x, head, W, H); label(ac, name + ', ' + kind + ', road ' + fills[k] + '%', x, head - 14);
        }
        say(name + ' ' + kind + ': shot ' + (k + 1));
        k += 1;
      }
      (report[name] ??= {})[kind] = fills;
      exporting = null;
    }
    await fetch('/save?name=closer-' + name + '.jpg', { method: 'POST', body: await new Promise((r) => sheet.toBlob(r, 'image/jpeg', 0.9)) });
  }
  await fetch('/save?name=closer-all.jpg', { method: 'POST', body: await new Promise((r) => all.toBlob(r, 'image/jpeg', 0.9)) });
  await fetch('/save?name=report-closer.json', { method: 'POST', body: JSON.stringify(report) });
  say('done'); window.done = true;
}

/**
 * Every frame of every type, in order (the roads and mist are stateful), its
 * map drawn over black and counted: a pixel black or see-through is a place
 * the map drew nothing. ?shots= saves chosen frames whole instead.
 */
async function scan(types, styleData, iconUrl, params) {
  const say = (m) => { document.getElementById('status').textContent = m; console.log(m); };
  const shots = {};
  for (const part of (params.get('shots') || '').split(';').filter(Boolean)) {
    const [name, list] = part.split(':');
    shots[name] = new Set(list.split(',').map(Number));
  }
  const only = params.get('only');
  const names = params.has('shots') ? Object.keys(shots) : only ? only.split(',') : Object.keys(types);
  const report = {};
  const W = 360, H = 640;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const cx = c.getContext('2d', { willReadFrequently: true });
  for (const name of names) {
    const jobData = await fetch('/tools/out/trip-video/job-' + name + '.json', { cache: 'no-store' }).then((r) => r.json());
    const isl = types[name].island;
    await bruma.load(jobData, styleData, iconUrl, { mist: '/content/mist/' + isl + '-mist.texture', coast: '/content/mist/' + isl + '-coast.texture', land: '/content/mist/' + isl + '-land.texture' });
    exporting = { cancelled: false };
    const want = shots[name];
    map.setPixelRatio(want ? 3 : 1);
    const bad = [];
    const layout = { stampCut: [], stampOverWords: [], stampInPercentage: [], landByTitle: [], bottomEmpty: [], bottomLandMin: 1 };
    let worst = { n: 0, i: -1 };
    const last = want ? Math.max(...want) : jobData.frames.length - 1;
    for (let i = 0; i <= last; i += 1) {
      showFrame(i);
      if (want && !want.has(i)) continue;
      await settled(map, 15000);
      if (map.terrain) { map.terrain.sourceCache.freeRtt(); map.triggerRepaint(); await settled(map, 15000); }
      if (want) {
        const full = document.createElement('canvas'); full.width = 1080; full.height = 1920;
        const fx = full.getContext('2d');
        // Over black first, so a frame the export forgot to fill shows as black here too.
        fx.fillStyle = '#000'; fx.fillRect(0, 0, 1080, 1920);
        composeFrame(fx, i, 1080, 1920, 3);
        const blob = await new Promise((r) => full.toBlob(r, 'image/png'));
        await fetch('/save?name=shot-' + name + '-' + i + '.png', { method: 'POST', body: blob });
        continue;
      }
      // The map alone over its sea: how much of it is land (or mist, or road) where.
      cx.fillStyle = '#0a375c'; cx.fillRect(0, 0, W, H);
      cx.drawImage(map.getCanvas(), 0, 0, W, H);
      const land = cx.getImageData(0, 0, W, H).data;
      const isLand = (p) => Math.abs(land[p] - 10) + Math.abs(land[p + 1] - 55) + Math.abs(land[p + 2] - 92) > 60;
      // The frame as the export composes it (renderer.js composeFrame), over black.
      cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H);
      window.brumaDrawn = [];
      composeFrame(cx, i, W, H, 1);
      const drawn = window.brumaDrawn; window.brumaDrawn = null;
      const ov = jobData.overlays[i];
      const t = jobData.frames[i][0];
      const words = drawn.filter((b) => !b.free);
      for (const st of drawn.filter((b) => b.stamp)) {
        if (st.x0 < 0 || st.y0 < 0 || st.x1 > W || st.y1 > H) layout.stampCut.push([i, st.s]);
        if (words.some((b) => st.x0 < b.x1 && b.x0 < st.x1 && st.y0 < b.y1 && b.y0 < st.y1)) layout.stampOverWords.push([i, st.s]);
        if (ov.scene === 'percentage' || ov.number && ov.number.unit === '') layout.stampInPercentage.push(i);
      }
      if (ov.opening) {
        const titleBottom = Math.ceil(Math.max(...words.map((b) => b.y1)));
        let n = 0;
        for (let y = 0; y <= titleBottom + 4; y += 1) for (let x = 0; x < W; x += 1) if (isLand((y * W + x) * 4)) n += 1;
        if (n > 0) layout.landByTitle.push([i, n, titleBottom]);
      }
      if (t >= 2600 && t < 13000) {
        let n = 0;
        for (let y = Math.round(H * 0.6); y < H; y += 1) for (let x = 0; x < W; x += 1) if (isLand((y * W + x) * 4)) n += 1;
        const share = n / (W * (H - Math.round(H * 0.6)));
        layout.bottomLandMin = Math.min(layout.bottomLandMin, share);
        if (share < 0.05) layout.bottomEmpty.push(i);
      }
      const px = cx.getImageData(0, 0, W, H).data;
      let n = 0;
      let top = H;
      for (let p = 0; p < px.length; p += 4) {
        if (px[p] < 8 && px[p + 1] < 8 && px[p + 2] < 8) { n += 1; top = Math.min(top, Math.floor(p / 4 / W)); }
      }
      if (n > 0) bad.push([i, n, top]);
      if (n > worst.n) worst = { n, i };
      if (i % 60 === 0) {
        say(name + ': frame ' + i + ', ' + bad.length + ' with black');
        fetch('/save?name=scan-progress.txt', { method: 'POST', body: name + ' ' + i + ' black ' + bad.length + ' ' + new Date().toISOString() });
      }
    }
    if (!want && worst.i >= 0) {
      showFrame(worst.i); await settled(map, 15000);
      cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H); composeFrame(cx, worst.i, W, H, 1);
      const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
      await fetch('/save?name=scan-' + name + '-' + worst.i + '.png', { method: 'POST', body: blob });
    }
    const few = (a) => ({ count: a.length, first: a.slice(0, 4) });
    report[name] = { frames: jobData.frames.length, framesWithBlack: bad.length, worst, first: bad.slice(0, 3), lastBad: bad.slice(-3),
      stampCut: few(layout.stampCut), stampOverWords: few(layout.stampOverWords), stampInPercentage: few(layout.stampInPercentage),
      landByTitle: few(layout.landByTitle), bottomEmpty: few(layout.bottomEmpty), bottomLandMin: Number(layout.bottomLandMin.toFixed(3)) };
    say(name + ': ' + bad.length + ' frames with black');
    exporting = null;
  }
  if (!params.has('shots')) await fetch('/save?name=report-scan' + (only ? '-' + only.replaceAll(',', '-') : '') + '.json', { method: 'POST', body: JSON.stringify(report, null, 1) });
  say('done'); window.done = true;
}
</script></body></html>`;

const MIME = { '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.texture': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.pmtiles': 'application/octet-stream', '.pbf': 'application/x-protobuf', '.html': 'text/html' };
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
    res.setHeader('content-type', MIME[path.extname(file)] ?? 'application/octet-stream');
    res.end(bytes);
  } catch {
    res.statusCode = 404;
    res.end();
  }
}).listen(port, () => console.log(`open ${origin}/`));
