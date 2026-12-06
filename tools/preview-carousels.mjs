/**
 * Photo carousels for the Instagram grid and TikTok photo mode (6 Dec 2026).
 *
 *     python tools/render-carousels.py      (builds this page, then draws every slide)
 *
 * Writes tools/out/carousels.html. One slide per load:
 *     carousels.html?set=<id>&n=<0..>&h=1350   Instagram, 1080 x 1350
 *     carousels.html?set=<id>&n=<0..>&h=1920   TikTok photo mode, 1080 x 1920
 *
 * The cover is a flat colour, in the app posts' palette, so in the grid a carousel counts as a
 * colour post and the checkerboard holds (marketing/feed-plan.md): the colour posts ran out in
 * January, the stamps did not. Then one place per slide, and Bruma last.
 * Every line on a slide says only what its photo plainly shows.
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ICON = '../../app/assets/icon.png';
const C = { green: '#1f6f4a', teal: '#12807a', blue: '#1b5f8c', orange: '#b5651d', purple: '#5b3f9e', ink: '#13202b' };

// [photo, name, what the photo shows (pt), (en)]
export const SETS = {
  miradouros: {
    bg: C.blue,
    title: ['Miradouros que valem <em>a paragem.</em>', 'Viewpoints worth the stop.'],
    places: [
      ['IMG_6383', 'Cabo Girão', 'A falésia sobre o mar', 'The cliff above the sea'],
      ['IMG_0766', 'Pico do Areeiro', 'O caminho entre os picos', 'The path between the peaks'],  // not IMG_3190: club stickers on the glass
      ['IMG_9804', 'Pico do Facho', 'A baía de Machico', 'Machico bay'],
      ['IMG_5906', 'Ponta do Rosto', 'Rochas no mar', 'Rocks in the sea'],
      ['IMG_2455', 'Véu da Noiva', 'Uma cascata a cair no mar', 'A waterfall into the sea'],
      ['IMG_7960', 'Ribeira da Janela', 'Um baloiço com vista', 'A swing with a view'],
    ],
  },
  caminhar: {
    bg: C.green,
    title: ['Para caminhar <em>na Madeira.</em>', 'Walks in Madeira.'],
    places: [
      ['IMG_2340', 'Levada do Rei', 'A água ao lado do caminho', 'The water beside the path'],
      ['IMG_1639', 'Levada do Alecrim', 'No fim, uma cascata', 'At the end, a waterfall'],
      ['IMG_2651', 'Vereda do Areeiro', 'Pela crista da serra', 'Along the ridge'],
      ['IMG_2546', 'Fanal', 'Árvores retorcidas e vacas', 'Twisted trees and cows'],
      ['IMG_7704', 'Ponta do Garajau', 'Um caminho até ao mar', 'A path out to sea'],
    ],
  },
  'costa-norte': {
    bg: C.teal,
    title: ['A costa norte, <em>de ponta a ponta.</em>', 'The north coast, end to end.'],
    places: [
      ['IMG_3119', 'São Vicente', 'A estrada junto ao mar', 'The road by the sea'],
      ['IMG_6763', 'Rocha do Navio', 'Hortênsias sobre a costa', 'Hydrangeas above the coast'],
      ['IMG_3195', 'Santana', 'As casas de colmo', 'The thatched houses'],
      ['IMG_6890', 'São Jorge', 'Uma casa de pedra no vale', 'A stone house in the valley'],
      ['IMG_6119', 'Penha d\'Águia', 'A rocha sobre o Porto da Cruz', 'The rock over Porto da Cruz'],
      ['IMG_6207', 'Faial', 'Ondas e falésias', 'Waves and cliffs'],
    ],
  },
  'vilas-a-beira-mar': {
    bg: C.orange,
    title: ['Vilas à beira-mar, <em>a sul e a oeste.</em>', 'Seaside towns, south and west.'],
    places: [
      ['IMG_3316', 'Câmara de Lobos', 'A baía dos barcos', 'The bay with the boats'],  // not IMG_3315: a fuel brand's sign
      ['IMG_6158', 'Paul do Mar', 'Ruas pintadas', 'Painted streets'],
      ['IMG_9890', 'Jardim do Mar', 'Um passeio junto ao mar', 'A walk by the sea'],
      ['IMG_0073', 'Machico', 'A baía vista de cima', 'The bay from above'],
      // Ribeira Brava (IMG_7764) left out: people fishing near enough to recognise.
      ['IMG_6309', 'Calheta', 'A marina ao fim da tarde', 'The marina late in the day'],
    ],
  },
  praias: {
    bg: C.purple,
    title: ['Praias da Madeira: <em>calhau, areia e dunas.</em>', 'Madeira\'s beaches: pebbles, sand and dunes.'],
    places: [
      ['IMG_5883', 'Praia de Machico', 'Areia dourada', 'Golden sand'],
      ['IMG_6044', 'Praia do Garajau', 'Calhau escuro', 'Dark pebbles'],
      ['IMG_2830', 'Reis Magos', 'Calhau e água calma', 'Pebbles and calm water'],
      ['IMG_2532', 'Praia Formosa', 'Calhau e uma rocha alta', 'Pebbles and a tall rock'],
      ['IMG_8485', 'Prainha', 'Areia preta', 'Black sand'],
      ['IMG_0134', 'Porto Santo', 'Areia e dunas', 'Sand and dunes'],
    ],
  },
};

const PIN = '<svg width="30" height="38" viewBox="0 0 24 30"><path d="M12 1a10 10 0 0 1 10 10c0 7.5-10 18-10 18S2 18.5 2 11A10 10 0 0 1 12 1z" fill="#fff"/><circle cx="12" cy="11" r="4" fill="#e0452b"/></svg>';

const cover = (s) => `<div class="slide flat" style="background:${s.bg}">
  <div class="head"><div class="pt">${s.title[0]}</div><div class="en">${s.title[1]}</div></div>
  <ol class="toc">${s.places.map((p) => `<li><span>${p[1]}</span></li>`).join('')}</ol>
  <div class="mark"><img src="${ICON}">Bruma</div><div class="swipe">Desliza · Swipe →</div></div>`;

const place = (p, n) => `<div class="slide"><img class="bg" src="photos/${p[0]}.jpg"><div class="shade"></div>
  <div class="item"><span class="num">${n}</span><div><span class="tk">${p[1]}</span><br><span class="tk sub">${p[2]}</span><br><span class="tk en">${p[3]}</span></div></div></div>`;

const end = () => `<div class="slide flat end"><img class="icon" src="${ICON}"><div class="ename">Bruma</div>
  <div class="eline">Cada estrada e levada que percorres, desenhada no teu mapa.</div>
  <div class="esub">Every road and levada you travel, on your map.</div>
  <div class="eplay">Grátis no Google Play · Free on Google Play</div></div>`;

const slides = Object.fromEntries(Object.entries(SETS).map(([id, s]) => [id, [cover(s), ...s.places.map((p, i) => place(p, i + 1)), end()]]));

const CSS = `
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: #000; font-family: Inter, system-ui, sans-serif; }
.slide { position: relative; width: 1080px; height: var(--h); overflow: hidden; color: #fff; background: ${C.ink}; }
.bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.shade { position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(0,0,0,.32), rgba(0,0,0,0) 30%); }
.head { position: absolute; left: 88px; right: 88px; top: var(--top); }
.head .pt { font: 800 92px/1.06 Inter, sans-serif; letter-spacing: -2.4px; }
.head .pt em { font-style: normal; opacity: .72; }
.head .en { margin-top: 26px; font: 600 38px/1.3 Inter, sans-serif; opacity: .78; }
.toc { position: absolute; left: 88px; right: 88px; bottom: var(--toc); list-style: none; counter-reset: n; }
.toc li { counter-increment: n; display: flex; align-items: center; gap: 24px; font: 700 44px/1 Inter, sans-serif; padding: 15px 0; border-top: 2px solid rgba(255,255,255,.22); }
.toc li::before { content: counter(n); flex: none; width: 62px; height: 62px; border-radius: 31px; background: rgba(255,255,255,.16); font: 800 34px/62px Inter, sans-serif; text-align: center; }
.mark { position: absolute; left: 88px; bottom: var(--mb); display: flex; align-items: center; gap: 18px; font: 800 40px Inter, sans-serif; letter-spacing: -.5px; }
.mark img { width: 64px; height: 64px; border-radius: 16px; }
.swipe { position: absolute; right: 88px; bottom: calc(var(--mb) + 12px); font: 700 36px Inter, sans-serif; opacity: .85; }
.item { position: absolute; left: 70px; right: 70px; top: var(--itop); display: flex; gap: 22px; align-items: flex-start; }
.num { flex: none; min-width: 96px; height: 96px; border-radius: 48px; background: #e0452b; color: #fff; font: 800 52px/96px Inter, sans-serif; text-align: center; box-shadow: 0 6px 20px rgba(0,0,0,.35); }
.tk { display: inline; background: #fff; color: #111; font: 800 58px/1.32 Inter, sans-serif; padding: 4px 18px; border-radius: 14px; letter-spacing: -.5px; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.tk.sub { display: inline-block; margin-top: 14px; font: 700 40px/1.3 Inter, sans-serif; }
.tk.en { display: inline-block; margin-top: 12px; background: rgba(0,0,0,.62); color: #fff; font: 700 34px/1.35 Inter, sans-serif; padding: 6px 16px; }
.end { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 0 110px; }
.end .icon { width: 260px; height: 260px; border-radius: 60px; }
.ename { margin-top: 46px; font: 800 110px Inter, sans-serif; letter-spacing: -3px; }
.eline { margin-top: 26px; font: 700 48px/1.25 Inter, sans-serif; }
.esub { margin-top: 18px; font: 600 36px/1.3 Inter, sans-serif; opacity: .7; }
.eplay { margin-top: 60px; font: 700 36px Inter, sans-serif; color: #f5c542; }
`;

const html = `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body><div id="root"></div>
<script>
  const SLIDES = ${JSON.stringify(slides)};
  const q = new URLSearchParams(location.search);
  const h = Number(q.get('h') || 1350), tall = h > 1500;
  const r = document.documentElement.style;
  // TikTok covers its own buttons over the right and the bottom: keep the words clear of them.
  r.setProperty('--h', h + 'px');
  r.setProperty('--top', (tall ? 230 : 110) + 'px');
  r.setProperty('--toc', (tall ? 420 : 190) + 'px');
  r.setProperty('--mb', (tall ? 300 : 72) + 'px');
  r.setProperty('--itop', (tall ? 230 : 90) + 'px');
  document.getElementById('root').innerHTML = SLIDES[q.get('set')][Number(q.get('n'))];
</script></body></html>`;

writeFileSync(path.join(here, 'out', 'carousels.html'), html);
writeFileSync(path.join(here, 'out', 'carousels.json'), JSON.stringify(Object.fromEntries(Object.entries(slides).map(([id, s]) => [id, s.length]))));
console.log('tools/out/carousels.html');
