/**
 * Where a landing stamp could sit in the trip video, as stills beside today's.
 * ⚠ The lead chose A on 23 Dec 2026 and it shipped, so "Today" now draws A too; the committed sheet shows the old one.
 * A proposal: the app's renderer is read, its `stampPlace` replaced in the page only.
 *
 *     node tools/preview-trip-video.mjs --types short,levada,day,round   (leave it running)
 *     node tools/preview-stamp-choices.mjs
 *     → open http://localhost:8124/tools/out/trip-video/stamp-choices.html
 *     → tools/out/trip-video/stamp-choices.jpg
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const V = '/app/modules/video-export/android/src/main/assets/video3d';
writeFileSync(path.join(root, 'tools/out/trip-video/stamp-choices.html'), `<!doctype html><meta charset="utf-8">
<style>html,body{margin:0;background:#0a375c;overflow:hidden}#stage{position:fixed;left:0;top:0;width:360px;height:640px;transform-origin:0 0}#map,#overlay{position:absolute;left:0;top:0;width:360px;height:640px}</style>
<div id="stage"><div id="map"></div><canvas id="overlay"></canvas></div>
<script src="${V}/lib/maplibre-gl.js"></script><script src="${V}/lib/pmtiles.js"></script><script src="${V}/lib/mp4-muxer.js"></script><script src="${V}/encoderLadder.js"></script><script src="${V}/renderer.js"></script>
<script>
const get = (f) => fetch('/tools/out/trip-video/' + f, { cache: 'no-store' }).then((r) => r.json());
const LINE = 640 - 670 / 3, FULL = 452 / 3;
const shipped = { place: stampPlace, land: landingStamp };
/** A stamp of \`size\` points at (cx, cy), its place still ringed. */
const fixed = (size, where) => {
  stampPlace = (s) => {
    const art = stampImages.get(s.placeId); const [px, py] = project(s.lon, s.lat);
    if (!art) return null;
    const [cx, cy] = where(px, py, size); const r = (size * s.scale) / 2;
    return { art, px, py, cx, cy, box: { x0: cx - r, x1: cx + r, y0: cy - r, y1: cy + r } };
  };
  landingStamp = (ctx, s, at) => {
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, s.opacity));
    ctx.strokeStyle = ON; ctx.lineWidth = 8 / 3; ctx.beginPath(); ctx.arc(at.px, at.py, 14, 0, Math.PI * 2); ctx.stroke();
    drawStamp(ctx, at.art, at.cx, at.cy, size * s.scale); ctx.restore();
  };
};
const clampX = (x, size) => Math.min(354 - size * 0.62, Math.max(6 + size * 0.62, x));
const CHOICES = [
  ['Today', 'big, on top of the place', () => { stampPlace = shipped.place; landingStamp = shipped.land; }],
  ['A: smaller', 'just above the place', () => fixed(88, (x, y, s) => [clampX(x, s), Math.max(200 + s * 0.62, y - 18 - s * 0.55)])],
  ['B: in the sea', 'low, always the same spot', () => fixed(FULL, () => [180, LINE + 98])],
  ['C: by the words', 'small, always top right', () => fixed(88, () => [SAFE.right - 46, 246])],
];
const ROWS = [['short', 165, 'Funchal'], ['levada', 170, 'A levada'], ['day', 495, 'South coast'], ['round', 320, 'Whole trip']];
(async () => {
  const [style] = await Promise.all([get('style.json')]);
  const icon = await fetch('/app/assets/icon.png').then((r) => r.blob()).then((b) => new Promise((res) => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); }));
  const W = 405, H = 720, gap = 18, side = 210, top = 92;
  const sheet = document.createElement('canvas'); sheet.width = side + CHOICES.length * (W + gap) + gap; sheet.height = top + ROWS.length * (H + gap);
  const x = sheet.getContext('2d'); x.fillStyle = '#f2f2f7'; x.fillRect(0, 0, sheet.width, sheet.height);
  const full = document.createElement('canvas'); full.width = 1080; full.height = 1920; const fc = full.getContext('2d');
  await loadFonts();
  const say = (s, px, py, size, w, color) => { x.fillStyle = color; x.font = w + ' ' + size + 'px Inter'; x.fillText(s, px, py); };
  CHOICES.forEach(([a, b], k) => { const px = side + gap + k * (W + gap); say(a, px, 42, 30, 800, '#1c1c1e'); say(b, px, 72, 20, 600, '#5c5c63'); });
  for (const [r, [name, at, title]] of ROWS.entries()) {
    const jobData = await get('job-' + name + '.json'); const m = '/content/mist/ilha-da-madeira-';
    await bruma.load(jobData, style, icon, { mist: m + 'mist.texture', coast: m + 'coast.texture', land: m + 'land.texture' });
    exporting = { cancelled: false }; map.setPixelRatio(3);
    // The cut to mist is drawn before going on: run past it in one breath, the opening's whole road stays lit.
    for (let i = 0; i <= at; i += 1) { if (i % 6 !== 0 && i !== at) continue; showFrame(i); if (i === 120 || i === 126) await settled(map, 15000); }
    for (let n = 0; n < 2; n += 1) { await settled(map, 15000); map.terrain.sourceCache.freeRtt(); map.triggerRepaint(); await settled(map, 15000); }
    for (const [k, [, , use]] of CHOICES.entries()) {
      use(); map.triggerRepaint(); await settled(map, 15000);
      composeFrame(fc, at, 1080, 1920, 3); fc.setTransform(1, 0, 0, 1, 0, 0);
      const px = side + gap + k * (W + gap), py = top + r * (H + gap), ly = py + (LINE / 640) * H;
      x.drawImage(full, px, py, W, H);
      x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 2; x.setLineDash([10, 8]); x.beginPath(); x.moveTo(px, ly); x.lineTo(px + W, ly); x.stroke(); x.setLineDash([]);
    }
    say(title, 24, top + r * (H + gap) + 44, 28, 800, '#1c1c1e');
    exporting = null;
  }
  await fetch('/save?name=stamp-choices.jpg', { method: 'POST', body: await new Promise((r) => sheet.toBlob(r, 'image/jpeg', 0.92)) });
})().catch((e) => fetch('/save?name=stamp-choices-error.txt', { method: 'POST', body: String(e && e.stack || e) }));
</script>`);
