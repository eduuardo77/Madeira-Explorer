/**
 * The scenes of Bruma's first vertical videos, for Instagram Reels and TikTok (2 Dec 2026).
 *
 *     python tools/render-reels.py     (builds this page, draws each scene, encodes the videos)
 *
 * Each scene is one 1080 x 1920 still: reels.html?scene=<id>. The motion (a slow push in,
 * cross fades, stamps arriving one by one) is added by the encoder, so every frame here can be
 * looked at as a picture first.
 *
 * Same rules as the Instagram posts (tools/preview-instagram.mjs): no counts (D-114), demo
 * captures only, never a real trip (D-016), stamps from the app's own renderer, no dashes.
 * The phone sits low enough that the map's passport badge (it shows a count) falls below the
 * frame. Text stays inside the platforms' safe area: nothing in the bottom 420 px or the right 180 px,
 * where TikTok and Reels draw their buttons and captions.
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

const SHOT = 'demo-db/shots/pt/';
const ICON = '../../app/assets/icon.png';
const C = { green: '#1f6f4a', teal: '#12807a', blue: '#1b5f8c', orange: '#b5651d', purple: '#5b3f9e', ink: '#13202b', sand: '#f3ede2' };

const head = (pt, en, dark = false) =>
  `<div class="head${dark ? ' dark' : ''}"><div class="pt">${pt}</div>${en ? `<div class="en">${en}</div>` : ''}</div>`;
const phone = (img, pop = '') =>
  `<div class="phone"><img src="${SHOT}${img}"></div>${pop ? `<img class="pop" src="${SHOT}${pop}">` : ''}`;
const hook = (pt, en) =>
  `<div class="hook"><div class="pt">${pt}</div><div class="en">${en}</div></div>`;

const COLLECTION = ['ponta-de-sao-lourenco', 'levada-das-25-fontes', 'porto-moniz', 'praia-do-porto-do-seixal', 'cabo-girao', 'pico-do-castelo'];
const sheet = (n) =>
  `<div class="sheet">${COLLECTION.map((id, i) => `<div class="${i < n ? 'on' : 'off'}">${stamp(id, 300)}</div>`).join('')}</div>`;

const { reel: REEL_PHOTOS } = JSON.parse(readFileSync(path.join(here, '..', 'marketing', 'photos-map.json'), 'utf8'));
const photoBg = (photo, dim = false) =>
  `<img class="photo" src="photos/${photo}.jpg"><div class="shade${dim ? ' dim' : ''}"></div>`;
const KIND = { viewpoint: ['Miradouro', 'Viewpoint'], levada: ['Levada', 'Levada'], village: ['Aldeia', 'Village'],
  beach: ['Praia', 'Beach'], landmark: ['Monumento', 'Landmark'] };
const placeName = (id) => {
  const [pt, en] = KIND[byId.get(id).category];
  return `<div class="place"><div class="kind">${pt} · <span>${en}</span></div>${byId.get(id).name}</div>`;
};

const END = `<div class="end"><img class="icon" src="${ICON}"><div class="name">Bruma</div>
  <div class="line">Grátis no Google Play</div><div class="sub">Free on Google Play · Android</div>
  <div class="made">Feito na Madeira</div></div>`;

/** Every still the encoder uses, by id. */
const SCENES = {
  'seen-hook': { bg: C.green, body: hook('Quanto da Madeira <em>já viste mesmo?</em>', 'How much of Madeira have you really seen?') },
  'seen-island': { bg: C.blue, body: head('Liga o Bruma <em>uma vez.</em>', 'Turn Bruma on once.') + phone('1-map-island.png') },
  'seen-close': { bg: C.teal, body: head('O mapa enche-se <em>sozinho.</em>', 'Your map fills in by itself.') + phone('2-map-close.png', '2-card.png') },
  'seen-zoom': { bg: C.purple, body: head('Cada estrada e levada, <em>desenhada.</em>', 'Every road and levada, drawn.') + phone('1-map-zoom.png') },
  'seen-stamp': { bg: C.orange, body: head('E um carimbo em cada lugar <em>que vale a visita.</em>', 'And a stamp at every place worth going to.') + `<div class="hero">${stamp('pico-do-areeiro', 760)}</div>` },
  end: { bg: C.ink, body: END },

  'collect-hook': { bg: C.sand, dark: true, body: hook('Coleciona <em>a Madeira.</em>', 'Collect the island.') },
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`collect-${n}`, {
    bg: C.sand, dark: true,
    body: head('Chega lá. <em>O carimbo é teu.</em>', 'Get there. The stamp is yours.', true) + sheet(n),
  }])),
  // Reel 2's cover (14 Dec): the lead found the plain hook bland in the grid. The grid shows the
  // middle 3:4 (y 240 to 1680), so the words sit below 240 and the island map fills the rest.
  'collect-cover': { bg: C.sand, dark: true, body: `<div class="head dark" style="top:300px"><div class="pt" style="font-size:104px;letter-spacing:-3px">Coleciona <em>a Madeira.</em></div><div class="en">Collect the island.</div></div>` + phone('1-map-island.png').replace('class="phone"', 'class="phone" style="top:640px"') + `<div style="position:absolute;z-index:3;left:40px;right:40px;top:1330px;display:flex;justify-content:center;gap:10px;filter:drop-shadow(0 24px 30px rgba(0,0,0,.35))">${['ponta-de-sao-lourenco', 'cabo-girao', 'levada-das-25-fontes'].map((id, i) => `<div style="transform:rotate(${[-8, 3, 9][i]}deg)">${stamp(id, 300)}</div>`).join('')}</div>` },
  'collect-kinds': { bg: C.sand, dark: true, body: head('Da serra ao mar. <em>E o Porto Santo.</em>', 'From the mountains to the sea. And Porto Santo.', true) + sheet(6) },

  'quiet-hook': { bg: C.teal, body: hook('Numa levada, <em>sem rede?</em>', 'On a levada, with no signal?') },
  'quiet-record': { bg: C.blue, body: head('O Bruma continua <em>a gravar.</em>', 'Bruma keeps recording.') + phone('1-map-zoom.png') },
  'quiet-private': { bg: C.ink, body: hook('Sem conta. <em>A tua viagem nunca nos é enviada.</em>', 'No account. Your trip is never sent to us.') },
  'quiet-relive': { bg: C.purple, body: head('Revive cada dia <em>e partilha-o.</em>', 'Relive every day, then share it.') + phone('5-viewer.png') },

  // Reel 4: the lead's photos (tools/out/photos/, metadata-free copies made by prep-photos.py).
  // Each place is three layers the encoder moves separately: the photo (a slow drift), the name
  // (rises in) and the stamp (lands with a small bounce), drawn on a transparent page.
  'photo-hook': { bg: C.ink, body: photoBg(REEL_PHOTOS[0].photo, true) + hook('Quantos destes <em>já conheces?</em>', 'How many of these have you been to?') },
  ...Object.fromEntries(REEL_PHOTOS.flatMap(({ photo, place }, i) => [
    [`photo-${i + 1}`, { bg: C.ink, body: photoBg(photo) }],
    [`photo-${i + 1}-text`, { bg: 'transparent', clear: true, body: placeName(place) }],
    [`photo-${i + 1}-stampsolo`, { bg: 'transparent', clear: true, solo: true, body: `<div class="lone">${stamp(place, 520)}</div>` }],
  ])),
  'photo-app': { bg: C.blue, body: head('Liga o Bruma. <em>Coleciona-os todos.</em>', 'Turn Bruma on. Collect them all.') + phone('1-map-zoom.png') },

  // The end shot every video closes on (tools/render-end-shot.py animates these layers): the
  // phone rises with the island's roads lighting up on it, the line and the button arrive.
  // Replaced the still end card on 2 Dec, which the lead found weak.
  'endshot-bg': { bg: 'radial-gradient(120% 70% at 50% 78%, #2f8f63 0%, #1f6f4a 45%, #0f3d2a 100%)', body: '<div class="glow"></div>' },
  'endshot-text': { bg: 'transparent', clear: true, body: `<div class="eshot"><div class="brand"><img src="${ICON}">Bruma</div>
    <div class="pt">Cada estrada que percorres, <em>no teu mapa.</em></div><div class="en">Every road you travel, on your map.</div></div>` },
  'endshot-cta': { bg: 'transparent', clear: true, body: `<div class="ecta"><svg width="40" height="44" viewBox="0 0 20 22"><path d="M2 1.2 L18 11 L2 20.8 Z" fill="#13202b"/></svg>Grátis no Google Play</div>` },
  'endshot-phone': { bg: 'transparent', clear: true, body: '<div class="phone"></div>' },

  // Reel 5: screen recordings of the app on the emulator with the demo month
  // (tools/record-demo-reel.sh). The phone here is empty; tools/render-demo-reel.py plays the
  // recording inside it. The real screens show counts (D-114 is about our own copy); a
  // recording of the app as it is cannot avoid them, and the lead was told so on 2 Dec.
  'demo-hook': { bg: C.ink, body: hook('O Bruma, <em>como ele é.</em>', 'Bruma, as it really is.')
    + '<div class="note">Gravação do ecrã com dados de demonstração<br>Screen recording, demo data</div>' },
  'demo-map': { bg: C.blue, body: head('Cada estrada que percorres <em>fica acesa.</em>', 'Every road you travel stays lit.') + '<div class="phone"></div>' },
  'demo-passport': { bg: C.teal, body: head('Cada lugar <em>no teu passaporte.</em>', 'Every place, in your passport.') + '<div class="phone"></div>' },
  'demo-stamp': { bg: C.orange, body: head('Chega lá. <em>O carimbo é teu.</em>', 'Get there. The stamp is yours.') + '<div class="phone"></div>' },
  'demo-film': { bg: C.purple, body: head('Revive a viagem <em>inteira.</em>', 'Relive the whole trip.') + '<div class="phone"></div>' },
};

const CSS = `
* { box-sizing: border-box; margin: 0; }
body { background: #000; font-family: Inter, system-ui, sans-serif; }
.scene { position: relative; width: 1080px; height: 1920px; overflow: hidden; background: var(--bg); color: #fff; }
.scene.dark { color: ${C.ink}; }
.head { position: absolute; left: 90px; right: 180px; top: 210px; z-index: 2; }
.head .pt { font: 800 82px/1.08 Inter, sans-serif; letter-spacing: -2px; }
.head .pt em, .hook .pt em { font-style: normal; opacity: .7; }
.head .en { margin-top: 26px; font: 600 40px/1.3 Inter, sans-serif; opacity: .78; }
.hook { position: absolute; left: 90px; right: 180px; top: 0; bottom: 420px; display: flex; flex-direction: column; justify-content: center; }
.hook .pt { font: 800 124px/1.04 Inter, sans-serif; letter-spacing: -3.5px; }
.hook .en { margin-top: 44px; font: 600 48px/1.3 Inter, sans-serif; opacity: .78; }
.phone { position: absolute; z-index: 1; left: 170px; top: 720px; width: 740px; height: 1600px; border-radius: 96px;
         border: 18px solid #111; background: #111; overflow: hidden; box-shadow: 0 60px 110px -30px rgba(0,0,0,.55); }
.phone img { display: block; width: 100%; }
.photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.shade { position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(0,0,0,.35) 0%, rgba(0,0,0,0) 25%, rgba(0,0,0,0) 45%, rgba(0,0,0,.6) 100%); }
.shade.dim { background: rgba(0,0,0,.45); }
.hook { z-index: 2; }
.glow { position: absolute; left: 90px; right: 90px; top: 900px; height: 900px; border-radius: 50%; background: radial-gradient(closest-side, rgba(245,197,66,.28), rgba(245,197,66,0)); }
.eshot { position: absolute; left: 90px; right: 180px; top: 150px; }
.eshot .brand { display: flex; align-items: center; gap: 22px; font: 800 60px Inter, sans-serif; letter-spacing: -1px; }
.eshot .brand img { width: 104px; height: 104px; border-radius: 24px; box-shadow: 0 10px 30px rgba(0,0,0,.35); }
.eshot .pt { margin-top: 44px; font: 800 86px/1.06 Inter, sans-serif; letter-spacing: -2.5px; }
.eshot .pt em { font-style: normal; color: #f5c542; }
.eshot .en { margin-top: 22px; font: 600 38px/1.3 Inter, sans-serif; opacity: .8; }
.ecta { position: absolute; left: 90px; top: 668px; display: inline-flex; align-items: center; gap: 20px; padding: 0 44px 0 38px; height: 104px;
  border-radius: 52px; background: #f5c542; color: #13202b; font: 800 46px Inter, sans-serif; box-shadow: 0 14px 34px rgba(0,0,0,.3); }
.note { position: absolute; left: 90px; right: 180px; bottom: 470px; font: 600 34px/1.4 Inter, sans-serif; opacity: .6; }
.place { position: absolute; left: 90px; right: 180px; top: 210px; font: 800 84px/1.05 Inter, sans-serif; letter-spacing: -2px; text-shadow: 0 4px 30px rgba(0,0,0,.45); }
.place .kind { margin-bottom: 14px; font: 700 36px Inter, sans-serif; letter-spacing: 0; opacity: .92; }
.place .kind span { font-weight: 600; opacity: .75; }
.scene.solo { width: 680px; height: 680px; }
.lone { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; filter: drop-shadow(0 30px 40px rgba(0,0,0,.5)); }
.pop { position: absolute; z-index: 3; left: 70px; width: 940px; top: 1230px; transform: rotate(-2.5deg); filter: drop-shadow(0 30px 46px rgba(0,0,0,.45)); }
.hero { position: absolute; left: 0; right: 0; top: 720px; display: flex; justify-content: center; filter: drop-shadow(0 40px 60px rgba(0,0,0,.35)); }
.sheet { position: absolute; left: 70px; right: 70px; top: 700px; display: grid; grid-template-columns: repeat(2, 1fr); row-gap: 30px; justify-items: center; }
.sheet .off { opacity: 0; }
.end { position: absolute; left: 0; right: 0; top: 0; bottom: 300px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
.end .icon { width: 300px; height: 300px; border-radius: 68px; box-shadow: 0 30px 60px -20px rgba(0,0,0,.6); }
.end .name { margin-top: 56px; font: 800 120px Inter, sans-serif; letter-spacing: -3px; }
.end .line { margin-top: 30px; font: 700 56px Inter, sans-serif; }
.end .sub { margin-top: 14px; font: 600 40px Inter, sans-serif; opacity: .7; }
.end .made { margin-top: 70px; font: 600 38px Inter, sans-serif; opacity: .55; letter-spacing: 1px; }
`;

const scene = (s) => `<div class="scene${s.dark ? ' dark' : ''}${s.solo ? ' solo' : ''}${s.clear ? ' clear' : ''}" style="--bg:${s.bg}">${s.body}</div>`;

const html = `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body><div id="root"></div>
<script>
  const SCENES = ${JSON.stringify(Object.fromEntries(Object.entries(SCENES).map(([id, s]) => [id, scene(s)])))};
  const id = new URLSearchParams(location.search).get('scene');
  document.getElementById('root').innerHTML = SCENES[id] ?? '<p style="color:#fff">' + Object.keys(SCENES).join(' ') + '</p>';
  if (document.querySelector('.scene.clear')) document.body.style.background = 'transparent';
</script></body></html>`;

mkdirSync(path.join(here, 'out'), { recursive: true });
writeFileSync(path.join(here, 'out', 'reels.html'), html, 'utf8');
const dashes = html.replace(/<style>[\s\S]*?<\/style>/, '').match(/[–—]/g);
if (dashes) throw new Error(`reels.html contains ${dashes.length} dash character(s)`);
console.log(Object.keys(SCENES).join('\n'));
