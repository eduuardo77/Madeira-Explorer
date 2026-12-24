/**
 * Map footage for marketing videos, drawn by the app's own trip video renderer
 * (`modules/video-export/.../video3d/renderer.js`, T-369) from trips nobody made,
 * on the real roads of `content/roads.json`. The studio cuts it like any clip.
 *
 *     node tools/render-trip-reel.mjs mercado [--sheet]
 *     → marketing/media/clips/trip-<scene>.mp4 (1080 x 1920, 30 fps, silent)
 *     → --sheet: every 20th frame only, tools/out/trip-reel/<scene>.jpg
 *
 * Scenes: mercado (every road down to Funchal at once), casa (the airport to
 * Santana), natal (the white island, then roads clearing it), semana (the
 * app's video of a made-up week, its own words kept, in English).
 *
 * app-<type>: the app's own video of a made-up trip, words and stamps kept, for the phone in the
 * studio's `Phone` template. Jobs first:
 *     node tools/preview-trip-video.mjs --types round,home,west,north --language en --jobs tools/out/trip-reel/app
 *
 * Not a preview of the app except `semana` and app-<type>: the other scenes give the renderer
 * their own camera and pen. For the app's video itself use `preview-trip-video.mjs`,
 * whose `job-round.json` (`--types round --language en`), copied to
 * `tools/out/trip-reel/week.json`, is what `semana` draws.
 *
 * Opens headless Chrome, which posts each frame back; the page must have a GPU.
 */

import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.removeAllListeners('warning');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => import(pathToFileURL(path.join(root, 'app/src', p)).href);
const scene = process.argv[2];
const sheet = process.argv.includes('--sheet');
const FPS = 30;
/** A port and files of its own for each scene, so several can render at once. */
const PORT = 8140 + ['mercado', 'casa', 'natal', 'semana', 'semana-limpa', 'app-round', 'app-home', 'app-west', 'app-north', 'app-south', 'app-cloud', 'app-arrive', 'app-beach'].indexOf(scene);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const { decodeRoadGraph } = await load('matching/roadGraph.ts');
const { splitByTime } = await load('souvenir/videoJob.ts');
const { drapePieces } = await load('souvenir/videoMist.ts');
const { applyTripLook, applyVideoPalette, applyVideoSatellite } = await load('map/videoPalette.ts');

// --- roads: the cheapest way between two places -------------------------------------

const raw = JSON.parse(readFileSync(path.join(root, 'content/roads.json'), 'utf8'));
const g = decodeRoadGraph(raw);
const COST = { m: 0.6, p: 0.7, r: 0.8, t: 1.2 };
const cost = (e) => COST[raw.edgeKind[e].toLowerCase()];

/** The nodes a car can reach from Funchal: a stray car park or a cut-off lane is never a start. */
let reachable = null;
function nearestNode([lat, lon], any = false) {
  if (reachable === null && !any) {
    const seen = new Uint8Array(g.nodeCount);
    const stack = [nearestNode([32.65, -16.908], true)];
    seen[stack[0]] = 1;
    while (stack.length) {
      const n = stack.pop();
      for (let i = g.adjStart[n]; i < g.adjStart[n + 1]; i += 1) {
        const e = g.adjEdge[i];
        const m = g.edgeFrom[e] === n ? g.edgeTo[e] : g.edgeFrom[e];
        if (cost(e) !== undefined && !seen[m]) { seen[m] = 1; stack.push(m); }
      }
    }
    reachable = seen;
  }
  let best = -1;
  let bd = Infinity;
  for (let e = 0; e < g.edgeCount; e += 1) {
    if (cost(e) === undefined || (!any && !reachable[g.edgeFrom[e]])) continue;
    for (const end of [g.pointStart[e], g.pointStart[e + 1] - 1]) {
      const d = Math.hypot(g.lat[end] - lat, (g.lon[end] - lon) * 0.84);
      if (d < bd) { bd = d; best = end === g.pointStart[e] ? g.edgeFrom[e] : g.edgeTo[e]; }
    }
  }
  return best;
}

/** Points [lon, lat] of the cheapest road from a to b. */
function route(from, to) {
  const a = nearestNode(from);
  const b = nearestNode(to);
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
      if (cost(e) === undefined) continue;
      const w = g.edgeLength[e] * cost(e);
      const m = g.edgeFrom[e] === n ? g.edgeTo[e] : g.edgeFrom[e];
      if (d + w < dist[m]) { dist[m] = d + w; via[m] = e; queue.push([d + w, m]); }
    }
  }
  const points = [];
  for (let n = b; n !== a; ) {
    const e = via[n];
    if (e < 0) throw new Error(`no road from ${from} to ${to}`);
    const pts = [];
    for (let i = g.pointStart[e]; i < g.pointStart[e + 1]; i += 1) pts.push([g.lon[i], g.lat[i]]);
    if (g.edgeTo[e] !== n) pts.reverse();
    points.unshift(...pts);
    n = g.edgeFrom[e] === n ? g.edgeTo[e] : g.edgeFrom[e];
  }
  return points;
}

const km = (a, b) => Math.hypot((a[0] - b[0]) * 0.84, a[1] - b[1]) * 111.2;
/** Distance along a line at each of its points, km. */
function along(points) {
  const out = [0];
  for (let i = 1; i < points.length; i += 1) out.push(out[i - 1] + km(points[i - 1], points[i]));
  return out;
}
/** A pen's stroke: `timeAt(share of the way)` ms, cut so no piece lands in a burst. */
function stroke(points, timeAt) {
  const d = along(points);
  const total = d[d.length - 1];
  const s = splitByTime(points, d.map((x) => timeAt(x / total)), 1000 / FPS);
  return { c: s.coordinates.map(([x, y]) => [Math.round(x * 1e5), Math.round(y * 1e5)]), t: s.timesMs.map(Math.round) };
}

const ease = (u) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };
const mix = (a, b, u) => a + (b - a) * u;
/** Camera keys [ms, lon, lat, zoom, bearing, pitch, lower]; eased from one to the next. A key at the same ms as the last is a cut. */
function camera(keys, ms) {
  let i = keys.length - 1;
  while (i > 0 && keys[i][0] > ms) i -= 1;
  const a = keys[i];
  const b = keys[i + 1];
  if (!b || b[0] === a[0]) return a.slice(1);
  const u = (ms - a[0]) / (b[0] - a[0]);
  // Ease only into and out of rest: `flat` keys keep a slow turn from stopping between them.
  const e = a[7] === 'flat' ? u : ease(u);
  return a.slice(1, 7).map((v, k) => mix(v, b[k + 1], e));
}

// --- the scenes -----------------------------------------------------------------------

// Towns, [lat, lon]. A tool's stand-in for where someone went; never shipped.
const TOWN = {
  mercado: [32.6489, -16.9042], funchal: [32.65, -16.908], canico: [32.6505, -16.84], machico: [32.718, -16.766],
  canical: [32.738, -16.738], santana: [32.805, -16.881], jorge: [32.826, -16.905], cruz: [32.772, -16.829],
  vicente: [32.805, -17.044], moniz: [32.866, -17.17], calheta: [32.72, -17.176], pargo: [32.811, -17.262],
  ribeira: [32.672, -17.063], ponta: [32.68, -17.1], camacha: [32.679, -16.844], camara: [32.654, -16.976],
  curral: [32.72, -16.97], poiso: [32.714, -16.888], aeroporto: [32.6925, -16.7765],
};

const SCENES = {
  /** Everybody arrives together, so whoever lives furthest has to leave first. */
  mercado() {
    const homes = ['moniz', 'pargo', 'calheta', 'ponta', 'ribeira', 'vicente', 'jorge', 'santana', 'cruz', 'canical', 'machico', 'camacha', 'canico', 'curral', 'camara', 'poiso'];
    const ways = homes.map((h) => route(TOWN[h], TOWN.mercado));
    const length = ways.map((w) => along(w).at(-1));
    const longest = Math.max(...length);
    const FROM = -500;
    const TO = 9_300;
    return {
      durationMs: 10_800,
      pens: ways.map((w, i) => ({ points: w, timeAt: (u) => TO - (1 - u) * (length[i] / longest) * (TO - FROM) })),
      keys: [
        [0, -17.15, 32.835, 10.55, 150, 44, 250],
        [3_300, -17.12, 32.825, 10.2, 172, 44, 240],
        [3_300, -17.0, 32.755, 9.15, 38, 50, 110],
        [6_000, -16.98, 32.745, 9.3, 14, 52, 120],
        [6_000, -16.93, 32.70, 9.75, -28, 56, 130],
        [10_800, -16.906, 32.668, 10.55, 6, 52, 130],
      ],
    };
  },
  /** One road home, from the airport to the north coast. */
  casa() {
    const way = route(TOWN.aeroporto, TOWN.santana);
    const TO = 6_000;
    return {
      durationMs: 8_600,
      pens: [{ points: way, timeAt: (u) => mix(-300, TO, u) }],
      goesOutAt: 8_600,
      keys: [
        [0, -16.785, 32.70, 10.5, -66, 58, 130],
        [3_300, -16.79, 32.735, 10.3, -36, 58, 130],
        [3_300, -16.83, 32.79, 10.15, 128, 57, 130],
        [8_600, -16.88, 32.80, 10.65, 196, 54, 130],
      ],
    };
  },
  /** 0 to 5 s nothing drawn: only the white mountains. Then the roads. */
  natal() {
    const CUT = 5_000;
    const legs = [
      ['funchal', 'canico', 'machico', 'santana', 'vicente', 'moniz', 'calheta', 'ribeira', 'funchal'],
      ['vicente', 'ribeira'], ['funchal', 'poiso', 'santana'], ['camara', 'curral'],
    ];
    const from = [CUT - 200, CUT + 1_600, CUT + 700, CUT + 2_400];
    return {
      durationMs: 11_000,
      pens: legs.map((l, i) => {
        const points = l.slice(1).flatMap((to, k) => route(TOWN[l[k]], TOWN[to]));
        return { points, timeAt: (u) => mix(from[i], CUT + (i === 0 ? 4_800 : 4_600), u) };
      }),
      keys: [
        [0, -16.95, 32.755, 9.9, -40, 62, 130, 'flat'],
        [5_000, -16.96, 32.755, 9.9, -4, 62, 130],
        [5_000, -16.97, 32.75, 9.3, 62, 50, 120],
        [11_000, -16.985, 32.75, 9.0, 8, 46, 120],
      ],
    };
  },
};

const EMPTY = { scene: 'road', opening: null, line: null, number: null, sub: null, keepsake: null, mark: false, compass: false, shade: 0, stamp: null, labels: [], head: null };
const out = path.join(root, 'tools/out/trip-reel');
mkdirSync(out, { recursive: true });

function makeJob() {
  if (scene.startsWith('app-')) return JSON.parse(readFileSync(path.join(out, `app/job-${scene.slice(4)}.json`), 'utf8'));
  if (scene === 'semana' || scene === 'semana-limpa') {
    const week = JSON.parse(readFileSync(path.join(root, 'tools/out/trip-reel/week.json'), 'utf8'));
    // `limpa`: the same week with its road and nothing written, for a hook to go over.
    return scene === 'semana' ? week : { ...week, overlays: week.overlays.map((o) => ({ ...EMPTY, head: o.head })) };
  }
  if (!SCENES[scene]) throw new Error(`scene: ${Object.keys(SCENES).join(', ')} semana or semana-limpa`);
  const s = SCENES[scene]();
  const mist = JSON.parse(readFileSync(path.join(root, 'content/mist/ilha-da-madeira.json'), 'utf8'));
  const strokes = s.pens.map((p) => stroke(p.points, p.timeAt));
  const frames = [];
  const heads = [];
  for (let i = 0; i < Math.round((s.durationMs * FPS) / 1000); i += 1) {
    const ms = (i * 1000) / FPS;
    frames.push([Math.round(ms), ...camera(s.keys, ms).slice(0, 6), Math.round(ms)]);
    heads.push(strokes.flatMap(({ c, t }) => {
      const first = t[0];
      const last = t[t.length - 1];
      const gone = s.goesOutAt ?? last;
      if (ms < first || ms > Math.max(last, gone) + 400) return [];
      let k = 0;
      while (k < t.length - 1 && t[k + 1] <= ms) k += 1;
      return [{ lon: c[k][0] / 1e5, lat: c[k][1] / 1e5, opacity: Math.min(1, Math.max(0, 1 - (ms - Math.max(last, gone)) / 400)), scale: 1, tail: [] }];
    }));
  }
  return {
    width: 360, height: 640, pixelRatio: 3, fps: FPS, appName: 'Bruma', durationMs: s.durationMs, frames, strokes, stamps: [],
    overlays: frames.map(() => EMPTY), heads, mist: { ...mist, pieces: drapePieces(mist.box, mist) },
  };
}
writeFileSync(path.join(out, `job-${scene}.json`), JSON.stringify(makeJob()));

const origin = `http://localhost:${PORT}`;
const light = readFileSync(path.join(root, 'app/assets/map/light.json'), 'utf8')
  .replaceAll('{{TILES_PMTILES}}', `pmtiles://${origin}/app/assets/map/madeira.pmtiles`)
  .replaceAll('{{TERRAIN_PMTILES}}', `pmtiles://${origin}/app/assets/map/madeira-terrain.pmtiles`)
  .replaceAll('{{GLYPHS}}', `${origin}/app/assets/map/fonts`);
writeFileSync(path.join(out, `style-${scene}.json`), JSON.stringify(applyTripLook(applyVideoSatellite(applyVideoPalette(JSON.parse(light)), `pmtiles://${origin}/app/assets/map/madeira-satellite.pmtiles`))));

// --- the page ---------------------------------------------------------------------------

const V = '/app/modules/video-export/android/src/main/assets/video3d';
const page = `<!doctype html><meta charset="utf-8">
<style>html,body{margin:0;background:#0a375c;overflow:hidden}#stage{position:fixed;left:0;top:0;width:360px;height:640px;transform-origin:0 0}
#map,#overlay{position:absolute;left:0;top:0;width:360px;height:640px}</style>
<div id="stage"><div id="map"></div><canvas id="overlay"></canvas></div>
<script src="${V}/lib/maplibre-gl.js"></script><script src="${V}/lib/pmtiles.js"></script><script src="${V}/lib/mp4-muxer.js"></script>
<script src="${V}/encoderLadder.js"></script><script src="${V}/renderer.js"></script>
<script>
(async () => {
  const get = (f) => fetch('/tools/out/trip-reel/' + f, { cache: 'no-store' }).then((r) => r.json());
  const [j, style] = await Promise.all([get('job-${scene}.json'), get('style-${scene}.json')]);
  const icon = await fetch('/app/assets/icon.png').then((r) => r.blob()).then((b) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); }));
  const m = '/content/mist/ilha-da-madeira-';
  await bruma.load(j, style, icon, { mist: m + 'mist.texture', coast: m + 'coast.texture', land: m + 'land.texture' });
  exporting = { cancelled: false };
  map.setPixelRatio(3);
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const cx = c.getContext('2d');
  const step = j.fps / ${FPS};
  for (let i = 0; i < j.frames.length; i += step) {
    showFrame(i);
    if (${sheet} && (i / step) % 20 !== 0) continue;
    await settled(map, 15000);
    if (map.terrain) { map.terrain.sourceCache.freeRtt(); map.triggerRepaint(); await settled(map, 15000); }
    composeFrame(cx, i, 1080, 1920, 3);
    for (const h of (j.heads ? j.heads[i] : [])) head(cx, h);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.96));
    await fetch('/frame?n=' + i / step, { method: 'POST', body: blob });
  }
  await fetch('/done', { method: 'POST' });
})().catch((e) => fetch('/failed', { method: 'POST', body: String(e && e.stack || e) }));
</script>`;

const frameDir = path.join(out, `${scene}-frames`);
rmSync(frameDir, { recursive: true, force: true });
mkdirSync(frameDir, { recursive: true });
const profile = path.join(os.tmpdir(), `bruma-trip-reel-${process.pid}`);
let chrome;
let count = 0;
const MIME = { '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.texture': 'image/png', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const url = new URL(req.url, origin);
  if (req.method === 'POST') {
    const chunks = [];
    req.on('data', (d) => chunks.push(d));
    req.on('end', () => {
      res.end('ok');
      const body = Buffer.concat(chunks);
      if (url.pathname === '/frame') {
        writeFileSync(path.join(frameDir, `${String(url.searchParams.get('n')).padStart(5, '0')}.jpg`), body);
        count += 1;
        if (count % 60 === 0) console.log(`${count} frames`);
      } else if (url.pathname === '/failed') { console.error(body.toString()); finish(1); } else finish(0);
    });
    return;
  }
  if (url.pathname === '/') { res.setHeader('content-type', 'text/html'); res.end(page); return; }
  const file = path.resolve(root, `.${decodeURIComponent(url.pathname)}`);
  if (!file.startsWith(root + path.sep)) { res.statusCode = 403; res.end(); return; }
  try {
    const bytes = readFileSync(file);
    res.setHeader('content-type', MIME[path.extname(file)] ?? 'application/octet-stream');
    // The packs are read by range: whole, each request would send the full pack.
    const range = /^bytes=(\d+)-(\d+)$/.exec(req.headers.range ?? '');
    if (range) {
      res.statusCode = 206;
      const end = Math.min(Number(range[2]), bytes.length - 1);
      res.setHeader('content-range', `bytes ${range[1]}-${end}/${bytes.length}`);
      res.end(bytes.subarray(Number(range[1]), end + 1));
    } else res.end(bytes);
  } catch { res.statusCode = 404; res.end(); }
});

function finish(code) {
  chrome?.kill();
  server.close();
  server.closeAllConnections();
  if (code === 0) {
    if (sheet) {
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', listFile(), '-vf', 'scale=270:-1,tile=9x3', '-frames:v', '1', path.join(out, `${scene}.jpg`)]);
      console.log(`tools/out/trip-reel/${scene}.jpg`);
    } else {
      const to = path.join(root, `marketing/media/clips/trip-${scene}.mp4`);
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', path.join(frameDir, '%05d.jpg'), '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', to]);
      console.log(`marketing/media/clips/trip-${scene}.mp4, ${count} frames`);
    }
  }
  process.exit(code);
}
function listFile() {
  const list = path.join(out, `${scene}.txt`);
  const names = Array.from({ length: count }, (_, k) => `file '${path.join(frameDir, `${String(k * 20).padStart(5, '0')}.jpg`).replaceAll('\\', '/')}'`);
  writeFileSync(list, names.join('\n'));
  return list;
}

server.listen(PORT, () => {
  chrome = spawn(CHROME, ['--headless=new', '--use-angle=d3d11', '--enable-gpu', '--hide-scrollbars', '--window-size=360,640', '--no-first-run', `--user-data-dir=${profile}`, `${origin}/`], { stdio: 'ignore' });
});
setTimeout(() => { console.error(`timed out after ${count} frames`); finish(1); }, 40 * 60_000);
