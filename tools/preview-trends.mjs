/**
 * Trend format videos and carousels for TikTok and Reels, from the lead's photos and videos
 * (2 Dec 2026). Every one of them is about the island first; Bruma comes in at the end.
 *
 *     python tools/prep-photos.py       (clean copies: no GPS, no sound)
 *     python tools/render-trends.py     (builds this page, draws each layer, encodes, renders the carousels)
 *
 * trends.html?o=<reel>-<n>   one shot's text, on a transparent 1080 x 1920 page
 * trends.html?c=<set>-<n>    one carousel slide, 1080 x 1350, photo included
 * Run with node, this prints the plan as JSON for the encoder.
 *
 * The text is drawn the way TikTok's own text tool draws it (white boxes, black words), so it
 * reads as native rather than as an advert. Rules as for every post: no counts of the app's
 * places (D-114), no dashes, Portuguese first, nobody recognisable who did not agree, and only
 * facts that are plainly true of the photo. Text stays out of the bottom 420 px and the right
 * 180 px, where TikTok and Reels draw their buttons.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const map = JSON.parse(readFileSync(path.join(here, '..', 'marketing', 'photos-map.json'), 'utf8'));
const LABEL = new Map([...map.trends, ...map.trendVideos, ...map.photography].map((e) => [e.photo, e.label]));
LABEL.set('IMG_2785', ['Piscinas do Porto Moniz', 'Porto Moniz pools']);
const VIDEOS = new Set(map.trendVideos.map((e) => e.photo));
const label = (photo) => {
  const l = LABEL.get(photo);
  if (!l) throw new Error(`${photo}: not in photos-map.json`);
  return l;
};

// A shot: [photo or video, seconds, overlay, start second for a video]
// Overlays: hook(pt, en), item(n, pt, en), pin (the photo's own label), split, none.
const hook = (pt, en) => ({ kind: 'hook', pt, en });
const item = (n, pt, en) => ({ kind: 'item', n, pt, en });
const pin = { kind: 'pin' };
const none = { kind: 'none' };
const cta = (pt, en) => ({ kind: 'cta', pt, en });

const REELS = {
  // The montage: hard cuts on the beat, the place named small on every shot.
  'madeira-em-15-segundos': {
    title: ['A Madeira em 15 segundos', 'Madeira in 15 seconds'],
    shots: [
      ['IMG_2651', 1.3, hook('A Madeira em 15 segundos', 'Madeira in 15 seconds')],
      ...['IMG_3167', 'IMG_7960', 'IMG_9908', 'IMG_1074', 'IMG_3190', 'IMG_7518', 'IMG_7514', 'IMG_3195',
        'IMG_8485', 'IMG_3315', 'IMG_3477', 'IMG_4037', 'IMG_0135', 'IMG_7711', 'IMG_3428', 'IMG_7548',
        'IMG_0073', 'IMG_3176', 'IMG_9983', 'IMG_7770'].map((p) => [p, 0.62, pin, VIDEOS.has(p) ? 1.2 : 0]),
      ['IMG_2640', 1.6, cta('Guarda para a tua viagem', 'Save it for your trip')],
    ],
  },

  // A list: five things to do, each named and numbered.
  '5-coisas-para-fazer': {
    title: ['5 coisas para fazer na Madeira', '5 things to do in Madeira'],
    shots: [
      ['IMG_2640', 1.8, hook('5 coisas para fazer na Madeira', '5 things to do in Madeira')],
      ['IMG_7514', 1.8, item(1, 'Descer nos carros de cesto do Monte', 'Ride the Monte toboggans'), 0],
      ['IMG_3195', 2.0, item(2, 'Ver as casas de Santana', 'See the Santana houses')],
      ['IMG_3477', 2.6, item(3, 'Ver um avião a aterrar', 'Watch a plane land'), 9.0],
      ['IMG_2778', 2.0, item(4, 'Caminhar numa levada', 'Walk a levada')],
      ['IMG_2785', 2.0, item(5, 'Nadar nas piscinas do Porto Moniz', 'Swim in the Porto Moniz pools')],
      ['IMG_2651', 1.8, cta('Qual falta na lista?', 'What is missing from the list?')],
    ],
  },

  // Hidden gems: the places a first visit tends to miss.
  'joias-escondidas': {
    title: ['Joias escondidas da Madeira', "Madeira's hidden gems"],
    shots: [
      ['IMG_0244', 1.8, hook('Joias escondidas da Madeira', "Madeira's hidden gems")],
      ['IMG_8485', 2.0, item(1, 'Prainha, Caniçal', 'A black sand cove')],
      ['IMG_3428', 2.0, item(2, 'O túnel da Praia Formosa', 'The Praia Formosa tunnel')],
      ['IMG_7711', 2.0, item(3, 'Teleférico do Garajau', 'The Garajau cable car')],
      ['IMG_7960', 2.0, item(4, 'Baloiço da Ribeira da Janela', 'The Ribeira da Janela swing')],
      ['IMG_9908', 2.4, item(5, 'Cascata do Paul do Mar', 'Paul do Mar waterfall'), 0.3],
      ['IMG_3190', 2.0, item(6, 'Miradouro do Guindaste', 'The Guindaste glass viewpoint')],
      ['IMG_3167', 1.8, cta('Guarda para a tua viagem', 'Save it for your trip')],
    ],
  },

  // This or that: two halves, the viewer picks in the comments.
  'qual-escolhes': {
    title: ['Qual escolhes?', 'Which one?'],
    shots: [
      ['IMG_2651|IMG_8485', 2.6, { kind: 'split', pt: 'Qual escolhes?', en: 'Which one would you pick?' }],
      ['IMG_1074|IMG_0135', 2.2, { kind: 'split' }],
      ['IMG_7522|IMG_3315', 2.2, { kind: 'split' }],
      ['IMG_3195|IMG_9983', 2.2, { kind: 'split' }],
      ['IMG_7548|IMG_3190', 2.2, { kind: 'split' }],
      ['IMG_4037', 2.0, cta('Diz nos comentários', 'Tell us in the comments')],
    ],
  },

  // A day plan, by the clock. The times are a suggestion, said as one.
  'um-dia-no-funchal': {
    title: ['Um dia no Funchal', 'A day in Funchal'],
    shots: [
      ['IMG_3092', 1.8, hook('Um dia no Funchal', 'A day in Funchal')],
      ['IMG_8584', 1.9, item('09:00', 'Forte de São Tiago', 'São Tiago Fort')],
      ['IMG_7338', 1.9, item('10:00', 'Teleférico até ao Monte', 'Cable car up to Monte')],
      ['IMG_7522', 1.9, item('11:00', 'Jardim do Monte Palace', 'Monte Palace garden')],
      ['IMG_7514', 1.8, item('13:00', 'Descer de carro de cesto', 'Ride down by toboggan'), 0],
      ['IMG_8612', 1.9, item('16:00', 'Passear na marina', 'A walk by the marina')],
      ['IMG_0054', 1.9, item('18:00', 'Mergulho no Lido', 'A swim at the Lido')],
      ['IMG_8196', 1.9, item('21:00', 'Teatro Baltazar Dias', 'A night at the theatre')],
      ['IMG_7548', 1.8, cta('Guarda para a tua viagem', 'Save it for your trip')],
    ],
  },

  // The airport: three angles on the landing everyone films.
  'a-aterragem': {
    title: ['A aterragem', 'The landing'],
    shots: [
      ['IMG_3477', 4.2, hook('A aterragem de que toda a gente fala', 'The landing everyone talks about'), 0],
      ['IMG_7687', 3.0, pin, 2.0],
      ['IMG_3477', 3.4, pin, 10.0],
      ['IMG_8142', 3.2, pin, 3.4],
      ['IMG_0073', 1.8, cta('Bem-vindo à Madeira', 'Welcome to Madeira')],
    ],
  },

  // "This isn't Japan": Monte Palace's oriental garden, then where it really is.
  'nao-e-o-japao': {
    title: ['Isto não é o Japão', "This isn't Japan"],
    shots: [
      ['IMG_7518', 1.8, hook('Isto não é o Japão', "This isn't Japan")],
      ['IMG_7522', 1.1, none], ['IMG_7524', 1.1, none], ['IMG_7436', 1.1, none], ['IMG_7423', 1.1, none],
      ['IMG_7548', 2.6, hook('É a Madeira', "It's Madeira")],
      ['IMG_7522', 2.0, cta('Jardim Tropical Monte Palace, Funchal', 'Monte Palace Tropical Garden, Funchal')],
    ],
  },

  // The other island.
  'porto-santo': {
    title: ['A Madeira também é isto', 'Madeira is this too'],
    shots: [
      ['IMG_0135', 2.0, hook('A Madeira também é isto', 'Madeira is this too')],
      ['IMG_0121', 1.4, none], ['IMG_0134', 1.4, none], ['IMG_0118', 1.4, none], ['IMG_0137', 1.4, none],
      ['IMG_0145', 2.2, cta('Porto Santo', 'Porto Santo')],
    ],
  },
};

// Carousels, 1080 x 1350: the lists again, as save-for-later slides.
const CAROUSELS = {
  'joias-escondidas': { cover: ['IMG_0244', 'Joias escondidas da Madeira', "Madeira's hidden gems"], from: 'joias-escondidas' },
  '5-coisas-para-fazer': { cover: ['IMG_2640', '5 coisas para fazer na Madeira', '5 things to do in Madeira'], from: '5-coisas-para-fazer' },
  'um-dia-no-funchal': { cover: ['IMG_3092', 'Um dia no Funchal', 'A day in Funchal'], from: 'um-dia-no-funchal' },
};
// A video shot has a still for its slide: a frame render-trends.py takes from the clean copy, or a photo.
const STILL = { IMG_7514: 'IMG_7514-still', IMG_3477: 'IMG_3477-still', IMG_9908: 'IMG_9983' };

const PIN_SVG = '<svg width="34" height="42" viewBox="0 0 24 30"><path d="M12 1a10 10 0 0 1 10 10c0 7.5-10 18-10 18S2 18.5 2 11A10 10 0 0 1 12 1z" fill="#fff"/><circle cx="12" cy="11" r="4" fill="#e0452b"/></svg>';

const overlay = (o, photo) => {
  if (o.kind === 'none') return '';
  if (o.kind === 'hook') return `<div class="hook"><span class="tk big">${o.pt}</span><br><span class="tk en">${o.en}</span></div>`;
  if (o.kind === 'item') return `<div class="item"><span class="num">${o.n}</span><div><span class="tk">${o.pt}</span><br><span class="tk en">${o.en}</span></div></div>${pinHtml(photo)}`;
  if (o.kind === 'cta') return `<div class="hook low"><span class="tk big">${o.pt}</span><br><span class="tk en">${o.en}</span></div>`;
  if (o.kind === 'pin') return pinHtml(photo);
  if (o.kind === 'split') {
    const [a, b] = photo.split('|');
    return `${o.pt ? `<div class="item"><div><span class="tk">${o.pt}</span><br><span class="tk en">${o.en}</span></div></div>` : ''}
      <div class="or">ou<small>or</small></div>
      <div class="pin" style="top:${o.pt ? 780 : 700}px">${PIN_SVG}<span>${label(a)[0]}</span></div>
      <div class="pin" style="top:1380px">${PIN_SVG}<span>${label(b)[0]}</span></div>`;
  }
  throw new Error(o.kind);
};
const pinHtml = (photo) => `<div class="pin">${PIN_SVG}<span>${label(photo)[0]}</span></div>`;

const img = (photo, cls = 'bg') => `<img class="${cls}" src="photos/${STILL[photo] && !photo.includes('|') ? STILL[photo] : photo}.jpg">`;

const slide = (set, n) => {
  const c = CAROUSELS[set];
  const shots = REELS[c.from].shots.filter((s) => s[2].kind === 'item');
  if (n === 0) {
    return `<div class="car">${img(c.cover[0])}<div class="shade"></div>
      <div class="ctitle"><span class="tk big">${c.cover[1]}</span><br><span class="tk en">${c.cover[2]}</span></div>
      <div class="swipe">Desliza · Swipe</div></div>`;
  }
  if (n > shots.length) {
    return `<div class="car end"><img class="icon" src="../../app/assets/icon.png"><div class="ename">Bruma</div>
      <div class="eline">Cada estrada e levada que percorres, desenhada no teu mapa.</div>
      <div class="esub">Every road and levada you travel, on your map.</div>
      <div class="eplay">Grátis no Google Play · Free on Google Play</div></div>`;
  }
  const [photo, , o] = shots[n - 1];
  return `<div class="car">${img(photo)}<div class="shade"></div>
    <div class="citem"><span class="num">${o.n}</span><div><span class="tk">${o.pt}</span><br><span class="tk en">${o.en}</span></div></div>
    <div class="cpin">${PIN_SVG}<span>${label(photo)[0]}</span></div></div>`;
};

const CSS = `
* { box-sizing: border-box; margin: 0; }
html, body { background: transparent; font-family: Inter, system-ui, sans-serif; }
.frame { position: relative; width: 1080px; height: 1920px; overflow: hidden; }
.tk { display: inline; background: #fff; color: #111; font: 800 58px/1.32 Inter, sans-serif; padding: 4px 18px;
  border-radius: 14px; -webkit-box-decoration-break: clone; box-decoration-break: clone; letter-spacing: -0.5px; }
.tk.big { font-size: 76px; line-height: 1.3; }
.tk.en { display: inline-block; margin-top: 16px; background: rgba(0,0,0,.62); color: #fff; font: 700 36px/1.35 Inter, sans-serif; padding: 6px 16px; }
.hook { position: absolute; left: 90px; right: 180px; top: 560px; text-align: center; }
.hook.low { top: 640px; }
.item { position: absolute; left: 90px; right: 180px; top: 230px; display: flex; gap: 22px; align-items: flex-start; }
.num { flex: none; min-width: 96px; height: 96px; padding: 0 20px; border-radius: 48px; background: #e0452b; color: #fff;
  font: 800 52px/96px Inter, sans-serif; text-align: center; box-shadow: 0 6px 20px rgba(0,0,0,.35); }
.pin { position: absolute; left: 90px; right: 180px; top: 1380px; display: flex; align-items: center; gap: 14px;
  color: #fff; font: 700 40px Inter, sans-serif; text-shadow: 0 2px 14px rgba(0,0,0,.7), 0 0 3px rgba(0,0,0,.5); }
.pin svg { flex: none; filter: drop-shadow(0 2px 6px rgba(0,0,0,.5)); }
.or { position: absolute; left: 430px; top: 850px; width: 220px; height: 220px; border-radius: 50%; background: #fff; color: #111;
  font: 800 84px/1 Inter, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: 0 10px 40px rgba(0,0,0,.45); }
.or small { font: 700 34px Inter, sans-serif; opacity: .55; margin-top: 4px; }
.car { position: relative; width: 1080px; height: 1350px; overflow: hidden; background: #13202b; }
.car .bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.car .shade { position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(0,0,0,.28), rgba(0,0,0,0) 35%, rgba(0,0,0,0) 70%, rgba(0,0,0,.4)); }
.ctitle { position: absolute; left: 70px; right: 70px; top: 120px; }
.swipe { position: absolute; right: 60px; bottom: 60px; color: #fff; font: 700 36px Inter, sans-serif; text-shadow: 0 2px 12px rgba(0,0,0,.6); }
.citem { position: absolute; left: 70px; right: 70px; top: 90px; display: flex; gap: 22px; align-items: flex-start; }
.cpin { position: absolute; left: 70px; bottom: 70px; display: flex; align-items: center; gap: 14px; color: #fff; font: 700 40px Inter, sans-serif; text-shadow: 0 2px 14px rgba(0,0,0,.7); }
.car.end { background: #13202b; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 0 110px; }
.car.end .icon { width: 260px; height: 260px; border-radius: 60px; }
.ename { margin-top: 46px; font: 800 110px Inter, sans-serif; letter-spacing: -3px; }
.eline { margin-top: 26px; font: 700 48px/1.25 Inter, sans-serif; }
.esub { margin-top: 18px; font: 600 36px/1.3 Inter, sans-serif; opacity: .7; }
.eplay { margin-top: 60px; font: 700 36px Inter, sans-serif; color: #f5c542; }
`;

const overlays = {};
const plan = { reels: [], carousels: [] };
for (const [id, reel] of Object.entries(REELS)) {
  const shots = reel.shots.map(([src, secs, o, start = 0], n) => {
    const oid = `${id}-${n}`;
    overlays[oid] = overlay(o, src);
    return { src: src.split('|'), video: src.split('|').map((s) => VIDEOS.has(s)), secs, start, overlay: o.kind === 'none' ? null : oid };
  });
  plan.reels.push({ id, title: reel.title, shots });
}
const slides = {};
for (const set of Object.keys(CAROUSELS)) {
  const n = REELS[CAROUSELS[set].from].shots.filter((s) => s[2].kind === 'item').length;
  const ids = [];
  for (let k = 0; k <= n + 1; k += 1) { slides[`${set}-${k}`] = slide(set, k); ids.push(`${set}-${k}`); }
  plan.carousels.push({ id: set, slides: ids });
}

const html = `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body><div id="root"></div>
<script>
  const O = ${JSON.stringify(overlays)}, C = ${JSON.stringify(slides)};
  const q = new URLSearchParams(location.search), root = document.getElementById('root');
  if (q.has('o')) root.innerHTML = '<div class="frame">' + O[q.get('o')] + '</div>';
  else if (q.has('c')) root.innerHTML = C[q.get('c')];
</script></body></html>`;
mkdirSync(path.join(here, 'out'), { recursive: true });
writeFileSync(path.join(here, 'out', 'trends.html'), html, 'utf8');
console.log(JSON.stringify(plan));
