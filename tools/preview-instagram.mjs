/**
 * Bruma's first nine Instagram posts and its profile picture (marketing plan, 2 Dec 2026).
 *
 *     node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tools/preview-instagram.mjs
 *     → tools/out/instagram.html
 *
 * Render with headless Chrome (tools/render-instagram.sh does all of it):
 *     instagram.html?post=3      one post at Instagram's portrait size, window 1080 x 1350
 *     instagram.html?avatar      the profile picture, window 1080 x 1080
 *     instagram.html?grid        the profile grid as it will read, newest first
 *
 * Rules this page keeps, so the posts do not go stale or say what the app cannot:
 * - no count of places, levadas or stamps anywhere (D-114);
 * - never "works offline" or "nothing leaves your phone" (marketing plan, section 3);
 * - screens are the demo database's captures, nobody's real movements (D-016);
 * - stamps are drawn by the app's own renderer (`lib/svg-render.mjs`), never redrawn;
 * - no dashes in anything a reader sees (CLAUDE.md).
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stampSvg } from './lib/svg-render.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const pack = JSON.parse(readFileSync(path.join(here, '..', 'content', 'pois.json'), 'utf8'));
const byId = new Map(pack.places.map((place) => [place.id, place]));

const stamp = (id, size) => {
  const place = byId.get(id);
  if (place === undefined) throw new Error(`no place ${id} in content/pois.json`);
  return stampSvg(place.id, place.name, place.category, true).replace('<svg ', `<svg width="${size}" height="${size}" `);
};

// Paths are relative to tools/out/, where the page is written.
const SHOT = 'demo-db/shots/pt/';
const ICON = '../../app/assets/icon.png';

/** The store screenshots' palette (tools/store-shots.html), so the grid and the listing match. */
const C = { green: '#1f6f4a', teal: '#12807a', blue: '#1b5f8c', orange: '#b5651d', purple: '#5b3f9e', ink: '#13202b', sand: '#f3ede2' };

const head = (pt, en, dark = false) => `
  <div class="head${dark ? ' dark' : ''}"><div class="pt">${pt}</div><div class="en">${en}</div></div>`;

const phone = (img, pop = '') => `
  <div class="phone"><img src="${SHOT}${img}"></div>${pop ? `<img class="pop" src="${SHOT}${pop}">` : ''}`;

const mark = (dark = false) => `<div class="mark${dark ? ' dark' : ''}"><img src="${ICON}">Bruma</div>`;

/** In publishing order: post 1 goes up first and ends at the bottom right of the grid. */
const POSTS = [
  {
    bg: C.green,
    body: head('Cada caminho que fazes na Madeira, <em>desenhado no teu mapa.</em>', 'Every road you take on Madeira, lit up on your map.') + phone('1-map-island.png'),
  },
  {
    bg: C.blue,
    body: head('Guarda o telemóvel. <em>O mapa enche-se sozinho.</em>', 'Put your phone away. Your map fills in by itself.') + phone('2-map-close.png', '2-card.png'),
  },
  {
    bg: C.orange,
    body: head('Um carimbo em cada lugar <em>que vale a visita.</em>', 'A stamp at every place worth going to.') +
      `<div class="hero">${stamp('pico-do-areeiro', 600)}</div><div class="caption">Pico do Areeiro</div>` + mark(),
  },
  {
    bg: C.teal,
    body: head('Faz a levada. <em>O carimbo é teu.</em>', 'Walk the levada. The stamp is yours.') +
      `<div class="hero">${stamp('levada-do-caldeirao-verde', 600)}</div><div class="caption">Levada do Caldeirão Verde</div>` + mark(),
  },
  {
    bg: C.purple,
    body: head('Revive qualquer dia <em>e partilha-o.</em>', 'Relive any day, then share it.') + phone('5-viewer.png'),
  },
  {
    bg: C.ink,
    body: `<div class="type">
      <div class="big">Sem conta.<br><em>A tua viagem nunca nos é enviada.</em></div>
      <div class="small">No account. Your trip is never sent to us.</div></div>` + mark(),
  },
  {
    bg: C.sand,
    body: head('Miradouros, levadas, aldeias, <em>praias e monumentos.</em>', 'Viewpoints, levadas, villages, beaches and landmarks.', true) +
      `<div class="sheet">${['ponta-de-sao-lourenco', 'levada-das-25-fontes', 'porto-moniz', 'praia-do-porto-do-seixal', 'cabo-girao', 'pico-do-castelo']
        .map((id) => `<div>${stamp(id, 280)}</div>`).join('')}</div>` + mark(true),
  },
  {
    bg: C.blue,
    body: head('Sem rede, <em>continua a gravar.</em>', 'No signal, still recording.') + phone('1-map-zoom.png'),
  },
  {
    bg: C.green,
    body: `<div class="type centre">
      <img class="icon" src="${ICON}">
      <div class="big">Feito na Madeira.</div>
      <div class="small">Made in Madeira. Free on Google Play.</div></div>`,
  },
];

/**
 * Posts for later dates, outside the opening nine: extra.html?extra=<id>, rendered to
 * marketing/instagram/post-<id>.png. Their dates are in marketing/archive/feed-plan.md.
 */
const EXTRA = {
  // The week of 22 Feb 2027: the launch price ends on 28 February (site/index.html says the same).
  'launch-price': {
    bg: C.purple,
    body: head('Preço de lançamento <em>só até 28 de fevereiro.</em>', 'Launch price, until 28 February only.') +
      `<div class="price"><div class="now">2,99 €</div><div class="then">depois, 5,99 €<span>then €5.99</span></div></div>
      <div class="pair">${stamp('pico-do-areeiro', 300)}${stamp('pico-do-castelo', 300)}</div>
      <div class="deal"><b>Madeira e Porto Santo, para sempre. Um só pagamento.</b>
        <span>Both islands, for good. One payment.</span></div>` + mark(),
  },
};

const CSS = `
.price { position: absolute; left: 88px; right: 88px; top: 400px; display: flex; align-items: flex-end; gap: 34px; }
.price .now { flex: none; white-space: nowrap; font: 800 186px/0.9 Inter, sans-serif; letter-spacing: -6px; }
.price .then { padding-bottom: 14px; white-space: nowrap; font: 700 42px/1.2 Inter, sans-serif; opacity: .85; }
.price .then span { display: block; margin-top: 6px; font: 600 32px Inter, sans-serif; opacity: .85; }
.pair { position: absolute; left: 0; right: 0; top: 660px; display: flex; justify-content: center; gap: 60px; filter: drop-shadow(0 24px 40px rgba(0,0,0,.35)); }
.pair svg:first-child { transform: rotate(-6deg); } .pair svg:last-child { transform: rotate(6deg); }
.deal { position: absolute; left: 88px; right: 88px; top: 1030px; }
.deal b { display: block; font: 800 44px/1.2 Inter, sans-serif; letter-spacing: -.8px; }
.deal span { display: block; margin-top: 8px; font: 600 32px Inter, sans-serif; opacity: .8; }
* { box-sizing: border-box; margin: 0; }
body { background: #e9e9ec; font-family: Inter, system-ui, sans-serif; }
.post { position: relative; width: 1080px; height: 1350px; overflow: hidden; background: var(--bg); color: #fff; flex: none; }
.head { position: absolute; left: 88px; right: 88px; top: 92px; z-index: 2; }
.head .pt { font: 800 66px/1.1 Inter, sans-serif; letter-spacing: -1.6px; }
.head .pt em { font-style: normal; opacity: .72; }
.head .en { margin-top: 22px; font: 600 34px/1.3 Inter, sans-serif; opacity: .78; }
.head.dark { color: ${C.ink}; }
.phone { position: absolute; z-index: 2; left: 250px; top: 470px; width: 580px; height: 1260px; border-radius: 76px;
         border: 14px solid #111; background: #111; overflow: hidden; box-shadow: 0 50px 90px -30px rgba(0,0,0,.5); }
.phone img { display: block; width: 100%; }
.pop { position: absolute; z-index: 3; left: 150px; width: 780px; top: 940px; transform: rotate(-2.5deg);
       filter: drop-shadow(0 26px 40px rgba(0,0,0,.45)); }
.hero { position: absolute; left: 0; right: 0; top: 470px; display: flex; justify-content: center; filter: drop-shadow(0 30px 50px rgba(0,0,0,.35)); }
.caption { position: absolute; left: 0; right: 0; top: 1120px; text-align: center; font: 700 38px Inter, sans-serif; opacity: .9; }
.sheet { position: absolute; left: 110px; right: 110px; top: 480px; display: grid; grid-template-columns: repeat(3, 1fr); row-gap: 40px; justify-items: center; }
.type { position: absolute; left: 96px; right: 96px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; }
.type .big { font: 800 92px/1.08 Inter, sans-serif; letter-spacing: -2.4px; }
.type .big em { font-style: normal; opacity: .7; }
.type .small { margin-top: 44px; font: 600 40px/1.3 Inter, sans-serif; opacity: .78; }
.type.centre { align-items: center; text-align: center; }
.type .icon { width: 280px; height: 280px; border-radius: 64px; margin-bottom: 70px; box-shadow: 0 30px 60px -20px rgba(0,0,0,.45); }
.mark { position: absolute; left: 88px; bottom: 72px; display: flex; align-items: center; gap: 18px; font: 800 40px Inter, sans-serif; letter-spacing: -.5px; }
.mark img { width: 64px; height: 64px; border-radius: 16px; }
.mark.dark { color: ${C.ink}; }
body.grid { padding: 24px; }
.grid-wrap { display: grid; grid-template-columns: repeat(3, 360px); gap: 4px; width: 1088px; }
.cell { width: 360px; height: 450px; overflow: hidden; }
.cell .post { transform: scale(.3333); transform-origin: 0 0; }
.avatar { width: 1080px; height: 1080px; background: #fff; display: flex; align-items: center; justify-content: center; }
.avatar img { width: 1080px; height: 1080px; }
`;

const post = (p) => `<div class="post" style="--bg:${p.bg}">${p.body}</div>`;

const html = `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>
<div id="root"></div>
<script>
  const POSTS = ${JSON.stringify(POSTS.map(post))};
  const EXTRA = ${JSON.stringify(Object.fromEntries(Object.entries(EXTRA).map(([id, p]) => [id, post(p)])))};
  const q = new URLSearchParams(location.search);
  const root = document.getElementById('root');
  if (q.has('avatar')) root.innerHTML = '<div class="avatar"><img src="${ICON}"></div>';
  else if (q.has('extra')) root.innerHTML = EXTRA[q.get('extra')];
  else if (q.has('post')) root.innerHTML = POSTS[Number(q.get('post')) - 1];
  else {
    document.body.className = 'grid';
    // Instagram shows the newest post first: post 9 at the top left.
    root.innerHTML = '<div class="grid-wrap">' + POSTS.slice().reverse().map((p) => '<div class="cell">' + p + '</div>').join('') + '</div>';
  }
</script></body></html>`;

mkdirSync(path.join(here, 'out'), { recursive: true });
writeFileSync(path.join(here, 'out', 'instagram.html'), html, 'utf8');

const dashes = html.replace(/<style>[\s\S]*?<\/style>/, '').match(/[–—]/g);
if (dashes) throw new Error(`instagram.html contains ${dashes.length} dash character(s)`);
console.log(`tools/out/instagram.html: ${POSTS.length} posts`);
