/**
 * Instagram Highlights for @bruma.madeira: four covers and the stories behind them.
 * Made 2 Dec 2026, reworked the same day to carry more than words on a colour.
 *
 *     bash tools/render-highlights.sh
 *
 *     highlights.html?cover=como       a cover, 1080 x 1080 (Instagram crops it to a circle)
 *     highlights.html?story=como-2     a story, 1080 x 1920
 *
 * Stories keep their text between 260 px and 1600 px from the top: above and below that,
 * Instagram draws the progress bar, the profile name and the reply bar.
 *
 * Pictures, and why these ones:
 *  - the app's own tour art (app/assets/tour/), the pictures the app shows its new users;
 *  - the Settings screen captured on the lead's P30 (marketing/highlights/source/), status bar
 *    cropped off, and only its erase section used: its privacy line is out of date (T-399);
 *  - stamps from the app's renderer; the lead's photos as metadata-free copies (prep-photos.py).
 * Not the app's stamp screen, passport or map captures: every one shows a count (D-114).
 * Every claim as the website and privacy policy word it, no dashes.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stampSvg } from './lib/svg-render.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const byId = new Map(JSON.parse(readFileSync(path.join(here, '..', 'content', 'pois.json'), 'utf8')).places.map((p) => [p.id, p]));
const stamp = (id, size, collected = true) => {
  const p = byId.get(id);
  if (p === undefined) throw new Error(`no place ${id}`);
  return stampSvg(p.id, p.name, p.category, collected).replace('<svg ', `<svg width="${size}" height="${size}" `);
};

const SHOT = 'demo-db/shots/pt/';
const TOUR = '../../app/assets/tour/';
const P30 = '../../marketing/highlights/source/';
const ICON = '../../app/assets/icon.png';
const C = { green: '#1f6f4a', teal: '#12807a', blue: '#1b5f8c', orange: '#b5651d', purple: '#5b3f9e', ink: '#13202b', sand: '#f3ede2', gold: '#e7c873' };
const KIND = { viewpoint: ['Miradouro', 'Viewpoint'], levada: ['Levada', 'Levada'], village: ['Aldeia', 'Village'], beach: ['Praia', 'Beach'], landmark: ['Monumento', 'Landmark'] };

// Building blocks.
const pill = (text, dark = false) => `<div class="pill${dark ? ' dark' : ''}">${text}</div>`;
const head = (pt, en, top = 360) => `<div class="head" style="top:${top}px"><div class="pt">${pt}</div><div class="en">${en}</div></div>`;
const step = (n, label) => pill(`<b>${n}</b> ${label}`);
const card = (src, { top, width, tilt = 0 }) =>
  `<div class="card" style="top:${top}px;width:${width}px;left:${(1080 - width) / 2}px;transform:rotate(${tilt}deg)"><img src="${src}"></div>`;
const phone = (img, { top = 760, pop = '' } = {}) =>
  `<div class="phone" style="top:${top}px"><img src="${img}"></div>${pop ? `<img class="pop" src="${SHOT}${pop}">` : ''}`;
const photo = (file, dim = 0) => `<img class="photo" src="photos/${file}.jpg"><div class="shade" style="--dim:${dim}"></div>`;
const mark = `<div class="mark"><img src="${ICON}">Bruma</div>`;
/** Stamps laid out by hand: [id, x, y, size, turn]. */
const scatter = (items, collected = () => true) => items.map(([id, x, y, size, turn]) =>
  `<div class="loose" style="left:${x}px;top:${y}px;transform:rotate(${turn}deg)">${stamp(id, size, collected(id))}</div>`).join('');
const glyph = (body, size = 300, colour = '#fff') =>
  `<svg class="glyph" viewBox="0 0 100 100" width="${size}" height="${size}" style="stroke:${colour}">${body}</svg>`;

const G = {
  route: `<path d="M22 78 C 30 52, 52 70, 50 50 S 70 26, 78 22" /><circle cx="22" cy="78" r="6" class="fill"/><circle cx="78" cy="22" r="6" class="fill"/>`,
  stamp: `<rect x="22" y="22" width="56" height="56" rx="3" stroke-dasharray="4 4.4"/><rect x="30" y="30" width="40" height="40" rx="2"/><path d="M34 62 L45 46 L52 55 L58 48 L66 62 Z" class="fill"/><circle cx="58" cy="38" r="4" class="fill"/>`,
  sun: `<circle cx="50" cy="40" r="13"/><path d="M50 16v6M26 40h6M68 40h6M33 23l4 4M67 23l-4 4"/><path d="M18 66 q8 -6 16 0 t16 0 t16 0 t16 0"/><path d="M18 78 q8 -6 16 0 t16 0 t16 0 t16 0"/>`,
  lock: `<rect x="28" y="46" width="44" height="34" rx="5"/><path d="M37 46 V36 a13 13 0 0 1 26 0 V46"/><circle cx="50" cy="61" r="4" class="fill"/><path d="M50 65 v6"/>`,
  phone: `<rect x="36" y="14" width="28" height="52" rx="5"/><path d="M46 59 h8"/>`,
  server: `<rect x="30" y="20" width="40" height="16" rx="3"/><rect x="30" y="42" width="40" height="16" rx="3"/><circle cx="38" cy="28" r="2" class="fill"/><circle cx="38" cy="50" r="2" class="fill"/>`,
};

// The map a shared picture shows: a day's route, and the stretch round where you slept left out.
const SHARE_DIAGRAM = `<svg class="share" viewBox="0 0 800 600">
  <rect x="0" y="0" width="800" height="600" rx="40" fill="#f3ede2"/>
  <path d="M120 470 C 200 430, 230 330, 330 320 S 470 380, 520 280 S 620 140, 690 120" fill="none" stroke="#e8792b" stroke-width="16" stroke-linecap="round"/>
  <path d="M60 520 C 80 505, 100 490, 120 470" fill="none" stroke="#e8792b" stroke-width="16" stroke-linecap="round" stroke-dasharray="2 26" opacity=".35"/>
  <circle cx="95" cy="495" r="78" fill="#f3ede2" stroke="#13202b" stroke-width="5" stroke-dasharray="14 12"/>
  <g transform="translate(95 495)" stroke="#13202b" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-26 6 L0 -20 L26 6 M-18 0 V26 H18 V0"/><path d="M-36 -36 L36 36"/></g>
  <circle cx="690" cy="120" r="16" fill="#13202b"/>
</svg>`;

const HIGHLIGHTS = {
  como: {
    title: 'Como funciona',
    cover: G.route,
    stories: [
      { bg: C.ink, body: photo('IMG_2660', 0.5) + pill('Como funciona · How it works') +
        `<div class="hook"><div class="pt">Liga uma vez. <em>Depois, é só andar.</em></div><div class="en">Turn it on once. Then just go.</div>
          <div class="steps"><span>1 Gravar</span><span>2 Acender</span><span>3 Carimbar</span><span>4 Reviver</span></div></div>` + mark },
      { bg: C.blue, body: step(1, 'Gravar · Record') + head('Liga a gravação automática <em>uma vez.</em>', 'Turn on automatic recording once. Bruma keeps going while the app is closed.') +
        phone(`${SHOT}2-map-close.png`, { pop: '2-card.png' }) },
      { bg: C.teal, body: step(2, 'Acender · Light up') + head('Anda ou conduz. <em>As tuas estradas acendem-se.</em>', 'Walk or drive anywhere: roads and levadas both count.') +
        card(`${TOUR}roads.jpg`, { top: 800, width: 720, tilt: -2 }) +
        `<div class="chips" style="top:1600px"><span>A pé · On foot</span><span>De carro · By car</span><span>Sem rede · No signal</span></div>` },
      { bg: C.ink, body: step(3, 'Carimbar · Stamp') + head('Chega lá <em>e o carimbo aparece sozinho.</em>', 'Reach a place worth going to and its stamp appears by itself.') +
        card(`${TOUR}stamp.jpg`, { top: 850, width: 860, tilt: 1.5 }) },
      { bg: C.purple, body: step(4, 'Reviver · Relive') + head('Revive qualquer dia <em>e partilha-o.</em>', 'Relive any day, then share it as a picture of your map.') +
        phone(`${SHOT}5-viewer.png`) },
      { bg: C.green, body: `<div class="hook centre"><img class="icon" src="${ICON}"><div class="pt">Experimenta <em>na próxima saída.</em></div>
        <div class="en">Try it on your next trip out.<br>Grátis no Google Play · Free on Google Play</div>
        <div class="sticker">Link sticker here<br>Google Play</div></div>` },
    ],
  },
  carimbos: {
    title: 'Carimbos',
    cover: G.stamp,
    stories: [
      { bg: C.sand, dark: true, body: pill('Carimbos · Stamps', true) +
        scatter([
          ['pico-do-areeiro', 60, 380, 320, -10], ['levada-das-25-fontes', 380, 360, 310, 6], ['porto-moniz', 700, 400, 310, -4],
          ['praia-do-porto-do-seixal', 150, 680, 290, 8], ['cabo-girao', 450, 650, 320, -7], ['fanal', 760, 700, 280, 10],
          ['santana', 40, 960, 290, -3], ['levada-do-furado', 330, 970, 310, 9], ['camara-de-lobos', 650, 990, 300, -9],
        ]) + `<div class="bottomline"><div class="pt">Coleciona <em>a Madeira.</em></div><div class="en">Collect the island, one place at a time.</div></div>` },
      { bg: C.green, body: head('Um carimbo em cada lugar <em>que vale a visita.</em>', 'A stamp at every place worth going to, of five kinds.', 300) +
        `<div class="kinds">${['pico-do-areeiro', 'levada-das-25-fontes', 'porto-moniz', 'praia-do-porto-do-seixal', 'cabo-girao'].map((id) => {
          const p = byId.get(id); const [pt, en] = KIND[p.category];
          return `<div class="kind">${stamp(id, 190)}<div><b>${pt}</b><span>${en}</span><i>${p.name}</i></div></div>`;
        }).join('')}</div>` },
      { bg: C.ink, body: head('Os que te faltam <em>esperam por ti, a cinzento.</em>', 'The ones you have not reached yet wait for you, in grey.', 300) +
        `<div class="grid9">${['pico-do-areeiro', 'fanal', 'levada-do-furado', 'santana', 'cabo-girao', 'prainha', 'levada-do-norte', 'porto-moniz', 'achada-do-teixeira']
          .map((id, i) => `<div>${stamp(id, 250, [0, 2, 3, 7].includes(i))}</div>`).join('')}</div>` },
      { bg: C.ink, body: photo('IMG_1207', 0.15) + pill('Carimbo da semana · Stamp of the week') +
        head('Todas as sextas, <em>um lugar novo.</em>', 'Every Friday, a new place.') + `<div class="corner">${stamp('santana', 360)}</div>` +
        `<div class="sticker low">Poll sticker here<br>Já lá foste? Sim / Ainda não</div>` },
    ],
  },
  'porto-santo': {
    title: 'Porto Santo',
    cover: G.sun,
    stories: [
      { bg: C.ink, body: photo('IMG_0142', 0.35) + pill('Porto Santo') +
        `<div class="hook"><div class="pt">E o Porto Santo <em>também.</em></div><div class="en">And Porto Santo too.</div></div>` + mark },
      { bg: C.gold, dark: true, body: head('Uma ilha, <em>um passaporte só seu.</em>', 'One island, a passport of its own.', 300) +
        scatter([
          ['pico-do-castelo', 90, 760, 380, -8], ['vila-baleira', 560, 720, 400, 6], ['praia-do-porto-santo', 120, 1150, 360, 5],
          ['fonte-da-areia', 560, 1160, 360, -6], ['pico-de-ana-ferreira', 370, 980, 330, 2],
        ]) },
      { bg: C.ink, body: photo('IMG_0142') + head('Vila Baleira', 'Aldeia · Village, Porto Santo') + `<div class="corner">${stamp('vila-baleira', 360)}</div>` + mark },
      { bg: C.blue, body: head('As tuas estradas <em>acendem-se lá também.</em>', 'Your roads light up there too, and one payment unlocks both islands.', 300) +
        `<div class="pair"><div style="transform:rotate(-8deg)">${stamp('pico-do-areeiro', 420)}<span>Madeira</span></div>
          <div style="transform:rotate(7deg)">${stamp('pico-do-castelo', 420)}<span>Porto Santo</span></div></div>` },
    ],
  },
  privacidade: {
    title: 'Privacidade',
    cover: G.lock,
    stories: [
      { bg: C.ink, body: pill('Privacidade · Privacy') + `<div class="badge">${glyph(G.lock, 360)}</div>` +
        head('Sem conta.<br><em>Sem anúncios.</em>', 'No account and no ads. Nothing to sign up for.', 1060) },
      { bg: C.ink, body: head('A app nunca nos envia<br><em>o teu percurso.</em>', 'The app never sends us your route.', 300) +
        `<div class="flow">${glyph(G.phone, 300)}<div class="arrow"><i></i></div>${glyph(G.server, 300)}</div>
         <div class="note">Depois de uma viagem, pode pedir para nos enviar alguns números dela. Só se tocares em Partilhar.<br><span>After a trip it may ask to send us a few of its numbers. Only if you tap Share.</span></div>
         <div class="note" style="top:1310px">O mapa vem da Google, que vê que parte da ilha tens no ecrã. Nunca a tua viagem.<br><span>The map comes from Google, which sees which part of the island is on your screen. Never your trip.</span></div>` },
      { bg: C.ink, body: head('Ao partilhar, <em>onde dormiste é retirado primeiro.</em>', 'When you share a picture of your map, where you slept is removed first, every time.', 300) +
        `<div class="sharewrap">${SHARE_DIAGRAM}</div>` },
      { bg: C.ink, body: head('Apagar tudo? <em>Um toque nas Definições.</em>', 'Erase everything? One tap in Settings.', 300) +
        `<div class="crop"><img src="${P30}settings-p30.png"><div class="ring"></div></div>` },
    ],
  },
};

const CSS = `
* { box-sizing: border-box; margin: 0; }
body { background: #000; font-family: Inter, system-ui, sans-serif; }
.story { position: relative; width: 1080px; height: 1920px; overflow: hidden; background: var(--bg); color: #fff; }
.story.dark { color: ${C.ink}; }
em { font-style: normal; opacity: .7; }
.pill { position: absolute; left: 88px; top: 260px; z-index: 4; padding: 14px 28px; border-radius: 40px; background: rgba(255,255,255,.16);
        font: 700 32px Inter, sans-serif; backdrop-filter: blur(6px); }
.pill b { display: inline-flex; width: 46px; height: 46px; margin: -6px 10px -6px -12px; border-radius: 50%; background: #fff; color: ${C.ink};
          align-items: center; justify-content: center; font: 800 28px Inter, sans-serif; }
.pill.dark { background: rgba(19,32,43,.08); }
.head { position: absolute; left: 88px; right: 88px; z-index: 3; }
.head .pt { font: 800 76px/1.08 Inter, sans-serif; letter-spacing: -2px; }
.head .en { margin-top: 22px; font: 600 36px/1.35 Inter, sans-serif; opacity: .8; }
.photo ~ .head .pt, .photo ~ .hook .pt { text-shadow: 0 4px 30px rgba(0,0,0,.45); }
.hook { position: absolute; left: 88px; right: 88px; top: 360px; bottom: 360px; z-index: 3; display: flex; flex-direction: column; justify-content: center; }
.hook .pt { font: 800 112px/1.04 Inter, sans-serif; letter-spacing: -3.4px; }
.hook .en { margin-top: 36px; font: 600 44px/1.4 Inter, sans-serif; opacity: .85; }
.hook.centre { align-items: center; text-align: center; }
.hook.centre .pt { font-size: 92px; }
.hook .icon { width: 220px; height: 220px; border-radius: 50px; margin-bottom: 64px; box-shadow: 0 30px 60px -20px rgba(0,0,0,.5); }
.steps { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 56px; }
.steps span, .chips span { padding: 14px 24px; border-radius: 30px; background: rgba(255,255,255,.18); font: 700 32px Inter, sans-serif; }
.chips { position: absolute; left: 88px; right: 88px; z-index: 3; display: flex; flex-wrap: wrap; gap: 14px; }
/* Room kept for a sticker added in Instagram (marketing/highlights/README.md); never printed. */
.sticker { visibility: hidden; margin-top: 70px; padding: 26px 40px; border: 4px dashed rgba(255,255,255,.55); border-radius: 28px; font: 700 30px/1.4 Inter, sans-serif; opacity: .8; }
.sticker.low { position: absolute; left: 88px; top: 1320px; z-index: 3; background: rgba(0,0,0,.25); }
.phone { position: absolute; z-index: 1; left: 190px; width: 700px; height: 1500px; border-radius: 90px;
         border: 18px solid #111; background: #111; overflow: hidden; box-shadow: 0 60px 110px -30px rgba(0,0,0,.55); }
.phone img { display: block; width: 100%; }
.pop { position: absolute; z-index: 3; left: 70px; width: 940px; top: 1260px; transform: rotate(-2.5deg); filter: drop-shadow(0 30px 46px rgba(0,0,0,.45)); }
.card { position: absolute; z-index: 2; border-radius: 48px; overflow: hidden; box-shadow: 0 50px 90px -30px rgba(0,0,0,.6); border: 10px solid rgba(255,255,255,.9); }
.card img { display: block; width: 100%; }
.photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.shade { position: absolute; inset: 0; background:
  linear-gradient(rgba(0,0,0,var(--dim)), rgba(0,0,0,var(--dim))),
  linear-gradient(to bottom, rgba(0,0,0,.55) 0%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 60%, rgba(0,0,0,.5) 100%); }
.corner { position: absolute; z-index: 3; right: 80px; bottom: 420px; transform: rotate(6deg); filter: drop-shadow(0 30px 40px rgba(0,0,0,.5)); }
.mark { position: absolute; z-index: 3; left: 88px; bottom: 330px; display: flex; align-items: center; gap: 18px; font: 800 44px Inter, sans-serif; }
.mark img { width: 70px; height: 70px; border-radius: 18px; }
.loose { position: absolute; filter: drop-shadow(0 18px 26px rgba(0,0,0,.28)); }
.bottomline { position: absolute; left: 88px; right: 88px; top: 1320px; }
.bottomline .pt { font: 800 104px/1.04 Inter, sans-serif; letter-spacing: -3px; }
.bottomline .en { margin-top: 20px; font: 600 38px Inter, sans-serif; opacity: .75; }
.kinds { position: absolute; left: 88px; right: 88px; top: 640px; display: flex; flex-direction: column; gap: 22px; }
.kind { display: flex; align-items: center; gap: 36px; padding: 6px 30px 6px 10px; border-radius: 36px; background: rgba(255,255,255,.1); }
.kind svg { flex: none; filter: drop-shadow(0 12px 18px rgba(0,0,0,.3)); }
.kind b { display: block; font: 800 50px Inter, sans-serif; letter-spacing: -1px; }
.kind span { font: 600 32px Inter, sans-serif; opacity: .7; }
.kind i { display: block; margin-top: 6px; font: italic 600 30px Inter, sans-serif; opacity: .85; }
.grid9 { position: absolute; left: 80px; right: 80px; top: 760px; display: grid; grid-template-columns: repeat(3, 1fr); row-gap: 40px; justify-items: center; }
.grid9 > div { filter: drop-shadow(0 14px 22px rgba(0,0,0,.4)); }
.pair { position: absolute; left: 0; right: 0; top: 760px; display: flex; justify-content: center; gap: 30px; }
.pair > div { display: flex; flex-direction: column; align-items: center; gap: 26px; filter: drop-shadow(0 30px 40px rgba(0,0,0,.35)); }
.pair span { font: 800 44px Inter, sans-serif; }
.badge { position: absolute; left: 0; right: 0; top: 480px; display: flex; justify-content: center; }
.badge .glyph { padding: 90px; width: 540px; height: 540px; border-radius: 50%; background: rgba(255,255,255,.08); box-shadow: 0 0 0 30px rgba(255,255,255,.04); }
.glyph { fill: none; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
.glyph .fill { fill: currentColor; stroke: none; }
.badge .glyph, .flow .glyph { color: #fff; }
.flow { position: absolute; left: 60px; right: 60px; top: 610px; display: flex; align-items: center; justify-content: center; }
.arrow { position: relative; width: 200px; height: 8px; background: repeating-linear-gradient(90deg, rgba(255,255,255,.6) 0 18px, transparent 18px 32px); }
.arrow i { position: absolute; left: 20px; right: 20px; top: 50%; height: 14px; margin-top: -7px; border-radius: 7px; background: #e5484d; transform: rotate(-38deg); }
.note { position: absolute; left: 88px; right: 88px; top: 1000px; font: 700 40px/1.35 Inter, sans-serif; }
.note span { display: block; margin-top: 18px; font: 600 32px/1.4 Inter, sans-serif; opacity: .7; }
.sharewrap { position: absolute; left: 140px; right: 140px; top: 760px; filter: drop-shadow(0 40px 60px rgba(0,0,0,.5)); }
.share { display: block; width: 100%; height: auto; }
/* Only the erase section of the capture: above it is the version 15 line that said there was no server. */
.crop { position: absolute; z-index: 2; left: 70px; top: 720px; width: 940px; height: 486px; border-radius: 48px; overflow: hidden; box-shadow: 0 50px 90px -30px rgba(0,0,0,.6); }
.crop img { position: absolute; left: 0; top: -1305px; width: 940px; }
.ring { position: absolute; left: 32px; top: 80px; width: 876px; height: 177px; border: 8px solid #f5c542; border-radius: 44px; box-shadow: 0 0 40px rgba(245,197,66,.6); }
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
const cover = (h) => `<div class="cover"><svg viewBox="0 0 100 100">${h.cover}</svg></div>`;
const STORIES = Object.fromEntries(Object.entries(HIGHLIGHTS).flatMap(([id, h]) => h.stories.map((s, i) => [`${id}-${i + 1}`, story(s)])));
const COVERS = Object.fromEntries(Object.entries(HIGHLIGHTS).map(([id, h]) => [id, cover(h)]));
// The covers are style A, the seals the lead chose on 2 Dec (tools/preview-highlight-covers.mjs).
const SHEET = Object.keys(HIGHLIGHTS).map((id) => `<div class="row"><div class="c"><img src="../../marketing/highlights/cover-${id}.png" width="160" height="160"></div>${
  HIGHLIGHTS[id].stories.map((_, i) => `<div class="s">${STORIES[`${id}-${i + 1}`]}</div>`).join('')}</div>`).join('');

const html = `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,600;0,700;0,800;1,600&display=swap" rel="stylesheet">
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
