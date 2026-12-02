/**
 * Instagram Highlights for @bruma.madeira: four covers and the stories behind them (2 Dec 2026).
 *
 *     bash tools/render-highlights.sh
 *
 *     highlights.html?cover=como       a cover, 1080 x 1080 (Instagram crops it to a circle)
 *     highlights.html?story=como-2     a story, 1080 x 1920
 *
 * Stories keep their text between 260 px and 1600 px from the top: above and below that,
 * Instagram draws the progress bar, the profile name and the reply bar.
 * Same rules as the posts: no counts (D-114, which is why the app's stamp screen is not used:
 * it says "4 de 12 lugares"), demo captures only (D-016), the lead's photos only as the
 * metadata-free copies in tools/out/photos/, every claim as the website and privacy policy word
 * it, no dashes.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stampSvg } from './lib/svg-render.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const byId = new Map(JSON.parse(readFileSync(path.join(here, '..', 'content', 'pois.json'), 'utf8')).places.map((p) => [p.id, p]));
const stamp = (id, size) => {
  const p = byId.get(id);
  if (p === undefined) throw new Error(`no place ${id}`);
  return stampSvg(p.id, p.name, p.category, true).replace('<svg ', `<svg width="${size}" height="${size}" `);
};

const SHOT = 'demo-db/shots/pt/';
const ICON = '../../app/assets/icon.png';
const C = { green: '#1f6f4a', teal: '#12807a', blue: '#1b5f8c', orange: '#b5651d', purple: '#5b3f9e', ink: '#13202b', sand: '#f3ede2' };

const head = (pt, en) => `<div class="head"><div class="pt">${pt}</div><div class="en">${en}</div></div>`;
const phone = (img, pop = '') => `<div class="phone"><img src="${SHOT}${img}"></div>${pop ? `<img class="pop" src="${SHOT}${pop}">` : ''}`;
const type = (pt, en) => `<div class="type"><div class="big">${pt}</div><div class="small">${en}</div></div>`;
const mark = `<div class="mark"><img src="${ICON}">Bruma</div>`;
const photo = (file) => `<img class="photo" src="photos/${file}.jpg"><div class="shade"></div>`;

/** The covers: one white line drawing each, on the brand green, centred for the circle crop. */
const GLYPH = {
  como: `<path d="M22 78 C 30 52, 52 70, 50 50 S 70 26, 78 22" /><circle cx="22" cy="78" r="6" class="fill"/><circle cx="78" cy="22" r="6" class="fill"/>`,
  carimbos: `<rect x="22" y="22" width="56" height="56" rx="3" stroke-dasharray="4 4.4"/><rect x="30" y="30" width="40" height="40" rx="2"/><path d="M34 62 L45 46 L52 55 L58 48 L66 62 Z" class="fill"/><circle cx="58" cy="38" r="4" class="fill"/>`,
  'porto-santo': `<circle cx="50" cy="40" r="13"/><path d="M50 16v6M50 58v0M26 40h6M68 40h6M33 23l4 4M67 23l-4 4"/><path d="M18 66 q8 -6 16 0 t16 0 t16 0 t16 0"/><path d="M18 78 q8 -6 16 0 t16 0 t16 0 t16 0"/>`,
  privacidade: `<rect x="28" y="46" width="44" height="34" rx="5"/><path d="M37 46 V36 a13 13 0 0 1 26 0 V46"/><circle cx="50" cy="61" r="4" class="fill"/><path d="M50 65 v6"/>`,
};
const cover = (id) => `<div class="cover"><svg viewBox="0 0 100 100">${GLYPH[id]}</svg></div>`;

const HIGHLIGHTS = {
  como: {
    title: 'Como funciona',
    stories: [
      { bg: C.green, body: `<div class="hook"><img class="icon" src="${ICON}"><div class="pt">Como funciona <em>o Bruma.</em></div><div class="en">How Bruma works.</div></div>` },
      { bg: C.blue, body: head('1. Liga a gravação automática <em>uma vez.</em>', 'Turn on automatic recording once.') + phone('2-map-close.png', '2-card.png') },
      { bg: C.teal, body: head('2. Anda, conduz, faz a levada. <em>O mapa enche-se sozinho.</em>', 'Walk, drive, do the levada. Your map fills in by itself.') + phone('1-map-zoom.png') },
      { bg: C.orange, body: head('3. Chega a um lugar <em>e o carimbo é teu.</em>', 'Reach a place and its stamp is yours.') + `<div class="hero">${stamp('pico-do-areeiro', 640)}</div>` },
      { bg: C.purple, body: head('4. Revive qualquer dia <em>e partilha-o.</em>', 'Relive any day, then share it.') + phone('5-viewer.png') },
      { bg: C.ink, body: `<div class="hook centre"><img class="icon" src="${ICON}"><div class="pt">Grátis no Google Play.</div><div class="en">Free on Google Play · Android<br>Link na bio · Link in bio</div></div>` },
    ],
  },
  carimbos: {
    title: 'Carimbos',
    stories: [
      { bg: C.orange, body: head('Um carimbo em cada lugar <em>que vale a visita.</em>', 'A stamp at every place worth going to.') + `<div class="hero">${stamp('pico-do-areeiro', 640)}</div>` },
      { bg: C.sand, dark: true, body: head('Miradouros, levadas, aldeias, <em>praias e monumentos.</em>', 'Viewpoints, levadas, villages, beaches and landmarks.') +
        `<div class="sheet">${['ponta-de-sao-lourenco', 'levada-das-25-fontes', 'porto-moniz', 'praia-do-porto-do-seixal', 'cabo-girao', 'santana'].map((id) => `<div>${stamp(id, 300)}</div>`).join('')}</div>` },
      { bg: C.ink, body: photo('IMG_1207') + head('Todas as sextas, <em>o carimbo da semana.</em>', 'Every Friday, the stamp of the week.') + `<div class="corner">${stamp('santana', 360)}</div>` + mark },
    ],
  },
  'porto-santo': {
    title: 'Porto Santo',
    stories: [
      { bg: C.blue, body: head('O Porto Santo tem <em>o seu próprio passaporte.</em>', 'Porto Santo has a passport of its own.') +
        `<div class="sheet">${['pico-do-castelo', 'vila-baleira', 'praia-do-porto-santo', 'fonte-da-areia'].map((id) => `<div>${stamp(id, 330)}</div>`).join('')}</div>` },
      { bg: C.ink, body: photo('IMG_0142') + head('Vila Baleira', 'Porto Santo') + `<div class="corner">${stamp('vila-baleira', 360)}</div>` + mark },
      { bg: C.orange, body: head('As tuas estradas acendem-se <em>lá também.</em>', 'Your roads light up there too. One payment unlocks both islands.') + `<div class="hero">${stamp('pico-do-castelo', 640)}</div>` },
    ],
  },
  privacidade: {
    title: 'Privacidade',
    stories: [
      { bg: C.ink, body: type('Sem conta. <em>Sem servidor.</em>', 'No account, and no server behind the app.') + mark },
      { bg: C.ink, body: type('A tua viagem <em>nunca nos é enviada.</em>', 'Your trip is never sent to us.') + mark },
      { bg: C.ink, body: type('Ao partilhar, <em>onde dormiste é retirado primeiro.</em>', 'When you share a picture of your map, where you slept is removed first, every time.') + mark },
      { bg: C.ink, body: type('Apagar tudo? <em>Um botão nas Definições.</em>', 'Erase everything? One button in Settings.<br><br>bruma.lol/privacy') + mark },
    ],
  },
};

const CSS = `
* { box-sizing: border-box; margin: 0; }
body { background: #000; font-family: Inter, system-ui, sans-serif; }
.story { position: relative; width: 1080px; height: 1920px; overflow: hidden; background: var(--bg); color: #fff; }
.story.dark { color: ${C.ink}; }
.head { position: absolute; left: 88px; right: 88px; top: 270px; z-index: 2; }
.head .pt { font: 800 78px/1.08 Inter, sans-serif; letter-spacing: -2px; }
.head .pt em, .hook .pt em, .type .big em { font-style: normal; opacity: .7; }
.head .en { margin-top: 24px; font: 600 38px/1.3 Inter, sans-serif; opacity: .8; }
.hook { position: absolute; left: 88px; right: 88px; top: 260px; bottom: 320px; display: flex; flex-direction: column; justify-content: center; }
.hook.centre { align-items: center; text-align: center; }
.hook .icon { width: 220px; height: 220px; border-radius: 50px; margin-bottom: 70px; box-shadow: 0 30px 60px -20px rgba(0,0,0,.5); }
.hook .pt { font: 800 118px/1.04 Inter, sans-serif; letter-spacing: -3.5px; }
.hook.centre .pt { font-size: 96px; }
.hook .en { margin-top: 40px; font: 600 44px/1.4 Inter, sans-serif; opacity: .8; }
.phone { position: absolute; z-index: 1; left: 190px; top: 700px; width: 700px; height: 1500px; border-radius: 90px;
         border: 18px solid #111; background: #111; overflow: hidden; box-shadow: 0 60px 110px -30px rgba(0,0,0,.55); }
.phone img { display: block; width: 100%; }
.pop { position: absolute; z-index: 3; left: 70px; width: 940px; top: 1220px; transform: rotate(-2.5deg); filter: drop-shadow(0 30px 46px rgba(0,0,0,.45)); }
.hero { position: absolute; left: 0; right: 0; top: 760px; display: flex; justify-content: center; filter: drop-shadow(0 40px 60px rgba(0,0,0,.35)); }
.sheet { position: absolute; left: 90px; right: 90px; top: 700px; display: grid; grid-template-columns: repeat(2, 1fr); row-gap: 36px; justify-items: center; filter: drop-shadow(0 20px 30px rgba(0,0,0,.25)); }
.photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.shade { position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(0,0,0,.55) 0%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 60%, rgba(0,0,0,.5) 100%); }
.photo ~ .head .pt { text-shadow: 0 4px 30px rgba(0,0,0,.4); }
.corner { position: absolute; right: 80px; bottom: 420px; transform: rotate(6deg); filter: drop-shadow(0 30px 40px rgba(0,0,0,.5)); }
.type { position: absolute; left: 96px; right: 96px; top: 260px; bottom: 320px; display: flex; flex-direction: column; justify-content: center; }
.type .big { font: 800 104px/1.06 Inter, sans-serif; letter-spacing: -3px; }
.type .small { margin-top: 48px; font: 600 44px/1.35 Inter, sans-serif; opacity: .8; }
.mark { position: absolute; left: 88px; bottom: 330px; display: flex; align-items: center; gap: 18px; font: 800 44px Inter, sans-serif; }
.mark img { width: 70px; height: 70px; border-radius: 18px; }
.cover { width: 1080px; height: 1080px; background: ${C.green}; display: flex; align-items: center; justify-content: center; }
.cover svg { width: 520px; height: 520px; fill: none; stroke: #fff; stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; }
.cover svg .fill { fill: #fff; stroke: none; }
body.sheet-view { padding: 30px; background: #fff; }
.row { display: flex; gap: 12px; align-items: flex-start; margin-bottom: 24px; }
.row .c { width: 160px; height: 160px; border-radius: 50%; overflow: hidden; flex: none; }
.row .c .cover { transform: scale(.14815); transform-origin: 0 0; }
.row .s { width: 135px; height: 240px; overflow: hidden; flex: none; border-radius: 8px; }
.row .s .story { transform: scale(.125); transform-origin: 0 0; }
`;

const story = (s) => `<div class="story${s.dark ? ' dark' : ''}" style="--bg:${s.bg}">${s.body}</div>`;
const STORIES = Object.fromEntries(Object.entries(HIGHLIGHTS).flatMap(([id, h]) => h.stories.map((s, i) => [`${id}-${i + 1}`, story(s)])));
const COVERS = Object.fromEntries(Object.keys(HIGHLIGHTS).map((id) => [id, cover(id)]));
const SHEET = Object.keys(HIGHLIGHTS).map((id) => `<div class="row"><div class="c">${COVERS[id]}</div>${
  HIGHLIGHTS[id].stories.map((_, i) => `<div class="s">${STORIES[`${id}-${i + 1}`]}</div>`).join('')}</div>`).join('');

const html = `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body><div id="root"></div>
<script>
  const STORIES = ${JSON.stringify(STORIES)}, COVERS = ${JSON.stringify(COVERS)};
  const q = new URLSearchParams(location.search), root = document.getElementById('root');
  if (q.has('story')) root.innerHTML = STORIES[q.get('story')];
  else if (q.has('cover')) root.innerHTML = COVERS[q.get('cover')];
  else { document.body.className = 'sheet-view'; root.innerHTML = ${JSON.stringify(SHEET)}; }
</script></body></html>`;

mkdirSync(path.join(here, 'out'), { recursive: true });
writeFileSync(path.join(here, 'out', 'highlights.html'), html, 'utf8');
const dashes = html.replace(/<style>[\s\S]*?<\/style>/, '').match(/[–—]/g);
if (dashes) throw new Error(`highlights.html contains ${dashes.length} dash character(s)`);
console.log(JSON.stringify({ covers: Object.keys(COVERS), stories: Object.keys(STORIES) }));
