/**
 * Options for the trip video's framing and last card, as stills beside today's
 * (docs/trip-video-improvements.md, items 3, 4 and 7). A proposal only: the
 * app's own files are read, never changed.
 *
 *     node tools/preview-trip-video.mjs --types short,levada,day,north,round   (leave it running)
 *     node tools/preview-trip-video-choices.mjs
 *     → open http://localhost:8124/tools/out/trip-video/options.html
 *     → tools/out/trip-video/options-framing.jpg, options-card.jpg
 *     → options.json: per option, how much of the road lies under Instagram's caption over the
 *       whole drawing (flat: the relief lifts the real road a few points higher)
 *
 * Framing, both with the road resting just above the Reels caption line:
 *   A: never nearer than today, and the island stays under the words;
 *   B: nearer, the day fills the width, and the island runs up behind the words;
 *   C: B's camera, the top faded into the sea so the words can be read.
 * Last card: A, the title on one line; B, that and no stamps. Both hold the island in the room that frees.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.removeAllListeners('warning');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { verticalReach, zoomToHoldPoints } = await import(pathToFileURL(path.join(root, 'app/src/souvenir/videoCamera.ts')).href);
const { MIST_MARGIN_DEG: M } = await import(pathToFileURL(path.join(root, 'app/src/souvenir/videoMist.ts')).href);
const out = path.join(root, 'tools/out/trip-video');
const viewport = { width: 360, height: 640 };
/** Where Instagram's caption may begin: reel-safe-bottom. */
const LINE = 640 - 670 / 3;
/** The road's lowest point rests here. */
const FLOOR = LINE - 14;
/** The island's top stays below this (videoJob HOLD_PADDING.top). */
const WORDS = 222;
/** B comes at most this much nearer than today, levels. */
const B_CLOSER = 1.3;
const CARD_MS = 14_800;
const STILL_MS = 8_200;

const mist = JSON.parse(readFileSync(path.join(root, 'content/mist/ilha-da-madeira.json'), 'utf8')).box;
const isl = { west: mist.west + M, south: mist.south + M, east: mist.east - M, north: mist.north - M };
const ring = Array.from({ length: 48 }, (_, a) => {
  const r = (a / 48) * 2 * Math.PI;
  return [(isl.west + isl.east) / 2 + (Math.cos(r) * (isl.east - isl.west)) / 2, (isl.south + isl.north) / 2 + (Math.sin(r) * (isl.north - isl.south)) / 2];
});

const result = {};
for (const name of ['short', 'levada', 'day', 'north', 'round']) {
  const job = JSON.parse(readFileSync(path.join(out, `job-${name}.json`), 'utf8'));
  const timed = job.strokes.flatMap((s) => s.c.map(([x, y], j) => [x / 1e5, y / 1e5, s.t[j]]));
  const road = timed.filter((_, i) => i % Math.ceil(timed.length / 600) === 0);
  const lons = road.map((p) => p[0]);
  const lats = road.map((p) => p[1]);
  const centre = { lon: (Math.min(...lons) + Math.max(...lons)) / 2, lat: (Math.min(...lats) + Math.max(...lats)) / 2 };
  const today = (f) => ({ lon: f[1], lat: f[2], zoom: f[3] + 1, bearing: f[4], pitch: f[5], lower: f[6] });
  const reach = (c, pts) => verticalReach(c, pts, viewport, c.pitch, c.bearing);
  /** The camera at `zoom`, lowered so the road's lowest point is on the floor. */
  const onFloor = (c, zoom) => {
    const at = { ...c, ...centre, zoom };
    return { ...at, lower: 2 * (FLOOR - 320 - reach(at, road).maxY) };
  };
  const top = (c, pts) => 320 + c.lower / 2 + reach(c, pts).minY;
  const nearest = (c, high, holds) => {
    let lo = c.zoom - 2;
    let hi = high;
    for (let n = 0; n < 24; n += 1) { const mid = (lo + hi) / 2; if (holds(onFloor(c, mid))) lo = mid; else hi = mid; }
    return onFloor(c, lo);
  };
  const options = {
    now: today,
    A: (f) => { const c = today(f); return nearest(c, c.zoom, (x) => top(x, ring) >= WORDS); },
    B: (f) => {
      const c = today(f);
      const sides = zoomToHoldPoints({ ...centre, zoom: 0 }, road, viewport, { left: 34, right: 34, top: 0, bottom: 0 }, c.pitch, 0, c.bearing);
      return nearest(c, Math.min(sides, c.zoom + B_CLOSER), (x) => top(x, road) >= WORDS + 8);
    },
  };
  const entry = { still: {}, belowLine: {}, width: {} };
  if (name !== 'round') {
    const drawing = job.frames.filter((f, i) => i % 12 === 0 && f[0] >= 4_800 && f[0] <= 9_600);
    for (const [key, camera] of Object.entries(options)) {
      entry.still[key] = camera(job.frames.find((f) => f[0] >= STILL_MS));
      const shares = drawing.map((f) => {
        const c = camera(f);
        const drawn = timed.filter((p) => p[2] <= f[0]);
        return drawn.filter((p) => 320 + c.lower / 2 + reach(c, [p]).maxY > LINE).length / Math.max(1, drawn.length);
      });
      entry.belowLine[key] = Math.round((100 * shares.reduce((a, b) => a + b, 0)) / shares.length);
    }
  }
  // The last card: the island held between the figures (150) and the mark (370), room for the relief above it.
  const last = job.frames.find((f) => f[0] >= CARD_MS);
  const c = today(last);
  const mid = { lon: (isl.west + isl.east) / 2, lat: (isl.south + isl.north) / 2 };
  const room = { top: 192, bottom: 640 - 348, left: 14, right: 14 };
  const zoom = zoomToHoldPoints({ ...mid, zoom: 0 }, ring, viewport, room, c.pitch, room.top - room.bottom, c.bearing);
  const r = reach({ ...c, ...mid, zoom }, ring);
  entry.card = { now: c, A: { ...c, ...mid, zoom, lower: 2 * ((room.top + 640 - room.bottom) / 2 - 320 - (r.minY + r.maxY) / 2) } };
  entry.card.B = entry.card.A;
  result[name] = entry;
  console.log(name, 'below the line, %:', JSON.stringify(entry.belowLine), 'zoom:', JSON.stringify(Object.fromEntries(Object.entries(entry.still).map(([k, v]) => [k, +v.zoom.toFixed(2)]))));
}
writeFileSync(path.join(out, 'options.json'), JSON.stringify(result, null, 1));

const V = '/app/modules/video-export/android/src/main/assets/video3d';
writeFileSync(path.join(out, 'options.html'), `<!doctype html><meta charset="utf-8">
<style>html,body{margin:0;background:#0a375c;overflow:hidden}#stage{position:fixed;left:0;top:0;width:360px;height:640px;transform-origin:0 0}#map,#overlay{position:absolute;left:0;top:0;width:360px;height:640px}</style>
<div id="stage"><div id="map"></div><canvas id="overlay"></canvas></div>
<script src="${V}/lib/maplibre-gl.js"></script><script src="${V}/lib/pmtiles.js"></script><script src="${V}/lib/mp4-muxer.js"></script><script src="${V}/encoderLadder.js"></script><script src="${V}/renderer.js"></script>
<script>
const get = (f) => fetch('/tools/out/trip-video/' + f, { cache: 'no-store' }).then((r) => r.json());
const save = async (name, c) => fetch('/save?name=' + name, { method: 'POST', body: typeof c === 'string' ? c : await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92)) });
const LINE = ${LINE};
const shippedCard = keepsake;
const shippedOverlay = paintOverlay;
function shadedOverlay(ctx, o, f) {
  const g = ctx.createLinearGradient(0, 0, 0, 290);
  g.addColorStop(0, 'rgba(10,55,92,0.96)'); g.addColorStop(0.66, 'rgba(10,55,92,0.86)'); g.addColorStop(1, 'rgba(10,55,92,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 360, 290);
  shippedOverlay(ctx, o, f);
}
function optionCard(ctx, k, stamps) {
  const title = k.title.join(' ');
  const size = fitSize(ctx, [title], 160 / 3, 800, -4.8 / 3, SAFE.right - MARGIN);
  text(ctx, title, MARGIN, baseline(SAFE.top, size, 1), size, ON, 800, 'left', (-4.8 / 3) * (size / (160 / 3)));
  fitText(ctx, k.stats, MARGIN, baseline(SAFE.top + size + 10, 52 / 3, 1), 52 / 3, 600, SOFT, 0, SAFE.right - MARGIN);
  // The mark, the credits and the stamps exactly as shipped: its title and figures drawn off the frame.
  const real = text;
  text = (c, s, x, y, ...rest) => { if (!k.title.includes(s) && s !== k.stats) real(c, s, x, y, ...rest); };
  try { shippedCard(ctx, { ...k, stamps: stamps ? k.stamps : [] }); } finally { text = real; }
}
(async () => {
  const [opts, style] = await Promise.all([get('options.json'), get('style.json')]);
  const icon = await fetch('/app/assets/icon.png').then((r) => r.blob()).then((b) => new Promise((res) => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); }));
  const W = 405, H = 720, gap = 18, side = 250, headH = 92;
  const full = document.createElement('canvas'); full.width = 1080; full.height = 1920;
  const fc = full.getContext('2d');
  const sheet = (rows, cols) => { const c = document.createElement('canvas'); c.width = side + cols * (W + gap) + gap; c.height = headH + rows * (H + gap); const x = c.getContext('2d'); x.fillStyle = '#f2f2f7'; x.fillRect(0, 0, c.width, c.height); return [c, x]; };
  const say = (x, s, px, py, size, w = 700, color = '#1c1c1e') => { x.fillStyle = color; x.font = w + ' ' + size + 'px Inter'; x.letterSpacing = '0px'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText(s, px, py); };
  const still = async (i, cam) => {
    map.jumpTo({ center: [cam.lon, cam.lat], zoom: cam.zoom - 1, bearing: cam.bearing, pitch: cam.pitch, padding: lowered(cam.lower) });
    for (let n = 0; n < 2; n += 1) { await settled(map, 20000); if (map.terrain) { map.terrain.sourceCache.freeRtt(); map.triggerRepaint(); await settled(map, 20000); } }
    fc.setTransform(1, 0, 0, 1, 0, 0);
    composeFrame(fc, i, 1080, 1920, 3);
    fc.setTransform(1, 0, 0, 1, 0, 0);
  };
  const days = [['short', 'Funchal', '7 km'], ['levada', 'A levada', 'Furado'], ['day', 'South coast', 'Funchal to Machico'], ['north', 'Across', 'the island']];
  const cards = [['day', 'One day', ''], ['round', 'Whole trip', '']];
  const [fs, fx] = sheet(days.length, 4); const [cs, cx] = sheet(cards.length, 3);
  const heads = (x, list) => list.forEach(([a, b], k) => { const px = side + gap + k * (W + gap); say(x, a, px, 42, 30, 800); say(x, b, px, 72, 20, 600, '#5c5c63'); });
  await loadFonts();
  heads(fx, [['Today', 'as in the app'], ['A: higher', 'island stays below the words'], ['B: higher and closer', 'island runs behind the words'], ['C: like B', 'top darkened for the words']]);
  heads(cx, [['Today', 'as in the app'], ['A: title on one line', 'more room for the island'], ['B: title on one line', 'and no stamps']]);
  const widths = {};
  for (const name of ['short', 'levada', 'day', 'north', 'round']) {
    const jobData = await get('job-' + name + '.json');
    const m = '/content/mist/ilha-da-madeira-';
    await bruma.load(jobData, style, icon, { mist: m + 'mist.texture', coast: m + 'coast.texture', land: m + 'land.texture' });
    exporting = { cancelled: false }; map.setPixelRatio(3);
    const at = jobData.frames.findIndex((f) => f[0] >= ${STILL_MS}); const end = jobData.frames.findIndex((f) => f[0] >= ${CARD_MS});
    for (let i = 0; i <= end; i += 1) {
      if (i % 6 !== 0 && i !== at && i !== end) continue;
      showFrame(i);
      const row = days.findIndex((d) => d[0] === name); const cardRow = cards.findIndex((d) => d[0] === name);
      if (i === at && row >= 0) for (const [k, key] of ['now', 'A', 'B', 'C'].entries()) {
        paintOverlay = key === 'C' ? shadedOverlay : shippedOverlay;
        await still(i, opts[name].still[key === 'C' ? 'B' : key]);
        paintOverlay = shippedOverlay;
        let x0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const s of jobData.strokes) s.c.forEach(([x, y], j) => { if (s.t[j] > jobData.frames[i][7]) return; const p = map.project([x / 1e5, y / 1e5]); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
        (widths[name] ??= {})[key] = { roadWidth: Math.round((100 * (x1 - x0)) / 360), roadBottom: Math.round(y1) };
        const px = side + gap + k * (W + gap), py = headH + row * (H + gap);
        fx.drawImage(full, px, py, W, H);
        // What Instagram's caption may cover: a veil and its edge.
        const ly = py + (LINE / 640) * H;
        fx.fillStyle = 'rgba(0,0,0,0.28)'; fx.fillRect(px, ly, W, py + H - ly);
        fx.strokeStyle = 'rgba(255,255,255,0.85)'; fx.lineWidth = 2; fx.setLineDash([10, 8]); fx.beginPath(); fx.moveTo(px, ly); fx.lineTo(px + W, ly); fx.stroke(); fx.setLineDash([]);
        if (k === 0) { say(fx, days[row][1], 24, py + 44, 32, 800); say(fx, days[row][2], 24, py + 74, 20, 600, '#5c5c63'); }
        say(fx, "Instagram's caption may cover this", px + 12, py + H - 14, 17, 600, 'rgba(255,255,255,0.8)');
      }
      if (i === end && cardRow >= 0) for (const [k, key] of ['now', 'A', 'B'].entries()) {
        keepsake = key === 'now' ? shippedCard : (c, d) => optionCard(c, d, key === 'A');
        await still(i, opts[name].card[key]);
        keepsake = shippedCard;
        const py = headH + cardRow * (H + gap);
        cx.drawImage(full, side + gap + k * (W + gap), py, W, H);
        if (k === 0) say(cx, cards[cardRow][1], 24, py + 44, 28, 800);
      }
    }
    exporting = null;
    await save('options-progress.txt', name + ' ' + JSON.stringify(widths[name] || ''));
  }
  await save('options-widths.json', JSON.stringify(widths, null, 1));
  await save('options-card.jpg', cs); await save('options-framing.jpg', fs);
  document.title = 'done';
})().catch((e) => save('options-progress.txt', 'failed: ' + (e && e.stack || e)));
</script>`);
