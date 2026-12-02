/**
 * Options for the Highlight covers, drawn side by side as they would sit under the profile
 * (2 Dec 2026). The lead found the first set (white line icons on green) too plain.
 *
 *     node tools/preview-highlight-covers.mjs
 *     chrome --headless --screenshot ... tools/out/highlight-covers.html            (the comparison)
 *     chrome --headless --screenshot ... tools/out/highlight-covers.html?c=B-como   (one cover, 1080 x 1080)
 *
 * A  Selo: each cover a postage seal, perforated edge, one colour per Highlight.
 * B  Fotografia: the lead's own photos, darkened, a bold icon on top.
 * C  Carimbos: the app's own stamp artwork (the privacy one drawn to match).
 * D  Cor: a gradient per Highlight, contour lines like a hiking map, a bold filled icon.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stampSvg } from './lib/svg-render.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const byId = new Map(JSON.parse(readFileSync(path.join(here, '..', 'content', 'pois.json'), 'utf8')).places.map((p) => [p.id, p]));
const appStamp = (id, size) => {
  const p = byId.get(id);
  return stampSvg(p.id, p.name, p.category, true).replace('<svg ', `<svg width="${size}" height="${size}" `);
};

const IDS = ['como', 'carimbos', 'porto-santo', 'privacidade'];
const TITLES = { como: 'Como funciona', carimbos: 'Carimbos', 'porto-santo': 'Porto Santo', privacidade: 'Privacidade' };

/** Bold, filled icons on a 100 unit box; `cut` is drawn in the background colour. */
const ICON = {
  como: (cut) => `<path d="M18 86 C 26 60, 56 74, 52 50 S 66 22, 80 20" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/>
    <path d="M18 86 C 26 60, 56 74, 52 50 S 66 22, 80 20" fill="none" stroke="${cut}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="5 6"/>
    <path d="M80 6 a10 10 0 0 1 10 10 c0 8 -10 18 -10 18 s-10 -10 -10 -18 a10 10 0 0 1 10 -10z" fill="#fff"/><circle cx="80" cy="16" r="3.6" fill="${cut}"/>`,
  carimbos: (cut) => {
    const teeth = [];
    for (let i = 0; i < 7; i += 1) {
      const t = 20 + i * 10;
      teeth.push(`<circle cx="${t}" cy="14" r="3.4"/><circle cx="${t}" cy="86" r="3.4"/><circle cx="14" cy="${t}" r="3.4"/><circle cx="86" cy="${t}" r="3.4"/>`);
    }
    return `<rect x="14" y="14" width="72" height="72" fill="#fff"/><g fill="${cut}">${teeth.join('')}</g>
      <rect x="25" y="25" width="50" height="50" fill="none" stroke="${cut}" stroke-width="2.4"/>
      <path d="M29 68 L44 44 L53 56 L60 47 L71 68 Z" fill="${cut}"/><circle cx="61" cy="35" r="5.5" fill="${cut}"/>`;
  },
  'porto-santo': (cut) => `<circle cx="50" cy="40" r="17" fill="#fff"/>
    <g stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M50 10v6M22 40h6M72 40h6M30 20l4 4M70 20l-4 4"/></g>
    <path d="M10 70 q10 -8 20 0 t20 0 t20 0 t20 0 V92 H10 Z" fill="#fff"/>
    <path d="M10 82 q10 -8 20 0 t20 0 t20 0 t20 0" fill="none" stroke="${cut}" stroke-width="3.5"/>`,
  privacidade: (cut) => `<path d="M33 46 V34 a17 17 0 0 1 34 0 V46" fill="none" stroke="#fff" stroke-width="9"/>
    <rect x="22" y="44" width="56" height="44" rx="9" fill="#fff"/>
    <circle cx="50" cy="62" r="6" fill="${cut}"/><path d="M50 64 v12" stroke="${cut}" stroke-width="6" stroke-linecap="round"/>`,
};

const COLOUR = { como: '#12807a', carimbos: '#b5651d', 'porto-santo': '#d9a521', privacidade: '#13202b' };
const GRADIENT = {
  como: ['#1fa38f', '#0e5f63'], carimbos: ['#e08a3c', '#9b4a14'], 'porto-santo': ['#f2c94c', '#d18a12'], privacidade: ['#3b4b5c', '#0d1720'],
};
const PHOTO = { como: 'IMG_2778', carimbos: 'IMG_1207', 'porto-santo': 'IMG_0142', privacidade: 'IMG_3146' };

// A seal: a circle with a scalloped, perforated edge.
const seal = (fill) => {
  const n = 36, r = 470, bump = 20;
  const pts = [];
  for (let i = 0; i <= n * 8; i += 1) {
    const a = (i / (n * 8)) * Math.PI * 2;
    const rr = r + bump * Math.cos(a * n);
    pts.push(`${(540 + rr * Math.cos(a)).toFixed(1)},${(540 + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `<svg class="full" viewBox="0 0 1080 1080"><rect width="1080" height="1080" fill="#f3ede2"/>
    <polygon points="${pts.join(' ')}" fill="${fill}"/>
    <circle cx="540" cy="540" r="405" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="7" stroke-dasharray="3 18" stroke-linecap="round"/></svg>`;
};

// Contour lines, like a hiking map, drawn once and reused.
const CONTOURS = (() => {
  const rings = [];
  for (let k = 0; k < 9; k += 1) {
    const pts = [];
    for (let i = 0; i <= 120; i += 1) {
      const a = (i / 120) * Math.PI * 2;
      const r = 120 + k * 70 + 26 * Math.sin(a * 3 + k * 0.7) + 14 * Math.cos(a * 5 - k);
      pts.push(`${(700 + r * Math.cos(a)).toFixed(1)},${(380 + r * Math.sin(a)).toFixed(1)}`);
    }
    rings.push(`<polygon points="${pts.join(' ')}"/>`);
  }
  return `<g fill="none" stroke="rgba(255,255,255,.16)" stroke-width="5">${rings.join('')}</g>`;
})();

const icon = (id, cut, size = 470) =>
  `<svg class="icon" viewBox="0 0 100 100" width="${size}" height="${size}">${ICON[id](cut)}</svg>`;

const PRIVACY_STAMP = `<svg width="760" height="760" viewBox="0 0 100 100">
  <rect x="8" y="8" width="84" height="84" rx="4" fill="#13202b"/>
  <rect x="8" y="8" width="84" height="84" rx="4" fill="none" stroke="#f5c542" stroke-width="3" stroke-dasharray="1 4.2" stroke-linecap="round"/>
  <rect x="16" y="16" width="68" height="52" fill="#e9e2d0"/>
  <g transform="translate(25 18) scale(.5)">${ICON.privacidade('#13202b').replaceAll('#fff', '#13202b').replace('fill="#13202b"/><path', 'fill="#e9e2d0"/><path').replace('stroke="#13202b" stroke-width="6"', 'stroke="#e9e2d0" stroke-width="6"')}</g>
  <rect x="16" y="70" width="68" height="15" fill="#f5c542"/>
  <text x="50" y="81" text-anchor="middle" font-family="Inter, sans-serif" font-weight="800" font-size="8.4" fill="#13202b" letter-spacing=".6">PRIVACIDADE</text></svg>`;

const STYLE = {
  A: (id) => `<div class="cv">${seal(COLOUR[id])}<div class="mid">${icon(id, COLOUR[id], 520)}</div></div>`,
  B: (id) => `<div class="cv"><img class="photo" src="photos/${PHOTO[id]}.jpg"><div class="dim"></div><div class="mid">${icon(id, "#2b2b2b", 560)}</div></div>`,
  C: (id) => `<div class="cv" style="background:#f3ede2"><div class="mid">${
    id === 'como' ? appStamp('levada-das-25-fontes', 820) : id === 'carimbos' ? appStamp('pico-do-areeiro', 820)
      : id === 'porto-santo' ? appStamp('pico-do-castelo', 820) : PRIVACY_STAMP}</div></div>`,
  D: (id) => `<div class="cv" style="background:linear-gradient(145deg, ${GRADIENT[id][0]}, ${GRADIENT[id][1]})">
    <svg class="full" viewBox="0 0 1080 1080">${CONTOURS}</svg><div class="mid">${icon(id, GRADIENT[id][1], 580)}</div></div>`,
};

const NAMES = { A: 'A · Selo', B: 'B · Fotografia', C: 'C · Carimbos da app', D: 'D · Cor e curvas de nível' };

const CSS = `
* { box-sizing: border-box; margin: 0; }
body { background: #fff; font-family: Inter, system-ui, sans-serif; color: #13202b; }
.cv { position: relative; width: 1080px; height: 1080px; overflow: hidden; background: #222; }
.cv .full { position: absolute; inset: 0; width: 100%; height: 100%; }
.cv .photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.cv .dim { position: absolute; inset: 0; background: radial-gradient(circle, rgba(0,0,0,.25), rgba(0,0,0,.55)); }
.cv .mid { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; }
.cv .icon { filter: drop-shadow(0 10px 24px rgba(0,0,0,.25)); }
.cv svg[width="820"], .cv svg[width="760"] { filter: drop-shadow(0 24px 36px rgba(0,0,0,.25)); }
body.sheet { padding: 40px 50px; width: 1000px; }
.opt { margin-bottom: 46px; }
.opt h2 { font: 800 30px Inter, sans-serif; margin-bottom: 20px; }
.circles { display: flex; gap: 34px; }
.hl { width: 190px; text-align: center; font: 600 22px Inter, sans-serif; }
.ring { width: 190px; height: 190px; border-radius: 50%; padding: 6px; border: 2px solid #d6d6d6; margin-bottom: 12px; }
.ring > div { width: 174px; height: 174px; border-radius: 50%; overflow: hidden; }
.ring .cv { transform: scale(.16111); transform-origin: 0 0; }
`;

const covers = {};
for (const k of Object.keys(STYLE)) for (const id of IDS) covers[`${k}-${id}`] = STYLE[k](id);
const sheet = Object.keys(STYLE).map((k) => `<div class="opt"><h2>${NAMES[k]}</h2><div class="circles">${
  IDS.map((id) => `<div class="hl"><div class="ring"><div>${covers[`${k}-${id}`]}</div></div>${TITLES[id]}</div>`).join('')}</div></div>`).join('');

const html = `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body><div id="root"></div>
<script>
  const COVERS = ${JSON.stringify(covers)};
  const q = new URLSearchParams(location.search), root = document.getElementById('root');
  if (q.has('c')) root.innerHTML = COVERS[q.get('c')];
  else { document.body.className = 'sheet'; root.innerHTML = ${JSON.stringify(sheet)}; }
</script></body></html>`;

mkdirSync(path.join(here, 'out'), { recursive: true });
writeFileSync(path.join(here, 'out', 'highlight-covers.html'), html, 'utf8');
console.log(Object.keys(covers).join(' '));
