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
 * colour post and the checkerboard holds (marketing/archive/feed-plan.md): the colour posts ran out in
 * January, the stamps did not. Then one place per slide, and Bruma last.
 * Every line on a slide says only what its photo plainly shows.
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PALETTE as B, FONTS_URL, islandSvg } from './lib/brand-kit.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ICON = '../../app/assets/icon.png';
const C = { green: '#1f6f4a', teal: '#12807a', blue: '#1b5f8c', orange: '#b5651d', purple: '#5b3f9e', ink: '#13202b' };

// [photo, name, what the photo shows (pt), (en)]
export const SETS = {
  // From 18 Jan 2027 every set is in the brand look (marketing/BRAND.md): `look: 'brand'`, a photo
  // cover (`cover` is the index of the place whose photo it is), Portuguese only on the slides.
  // `tiktok: false` keeps the TikTok slides made on 6 Dec in the old look: they post before 18 Jan.
  miradouros: {
    look: 'brand', cover: 2, tiktok: false,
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
    look: 'brand', cover: 2, tiktok: false,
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
    look: 'brand', cover: 4, tiktok: false,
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
  // 10 Dec 2026: two "useful" sets for the trip planner and the local (the lead asked for new
  // approaches; *Praias*, the one useful carousel, was the most shared post). `look: 'tips'`:
  // a photo cover, one tip or place per photo slide, a Paper slide that hands over to Bruma, the end
  // card in the set's own language. One language on screen (BRAND.md §6).
  'before-you-go': {
    look: 'tips', lang: 'en', cover: 'IMG_0802', coverPlace: 'Pico do Areeiro',
    title: 'Madeira tips from someone who lives here.',
    items: [
      ['IMG_0974', 'Rent a small car.', 'Roads climb steeply and villages get narrow. A small car makes every bend easier.'],
      ['IMG_2651', 'Check the peaks, not Funchal.', 'Funchal can be sunny while Pico do Areeiro sits in cloud. Look at a mountain webcam before you drive up.'],
      ['IMG_7668', 'Bring a torch for the levadas.', 'Some walks go through long dark tunnels, and the paths are wet. Wear shoes with grip.'],
      ['IMG_6044', 'Most beaches are pebbles.', 'For sand, go to Machico, Prainha or the long beach on Porto Santo.'],
      ['IMG_3119', 'The north is another island.', 'Greener, wilder, wetter, and the sea hits harder. Give it a whole day.'],
      ['IMG_2496', 'Order espada with banana.', 'Black scabbard fish with fried banana. It sounds wrong. Order it anyway.'],
      ['IMG_1639', 'Start early.', 'The popular levadas and their car parks are quieter in the morning.'],
    ],
    hand: ['Keep the whole trip.', [
      'Bruma draws every road you drive and every levada you walk onto your own map, by itself.',
      'Install it before you fly. By the airport you have the whole trip on one map.',
    ], 'Free on Google Play. Android only, for now.'],
  },
  'quantos-ja-fizeste': {
    look: 'tips', lang: 'pt', cover: 'IMG_6383', coverPlace: 'Cabo Girão',
    title: 'Dez coisas para fazer na tua ilha. Conta quantas já fizeste.',
    items: [
      ['IMG_0802', 'Pico do Areeiro', 'Subir acima das nuvens'],
      ['IMG_2627', 'Pico Ruivo', 'Lá chegar a pé, desde o Areeiro'],
      ['IMG_1639', 'Levada do Alecrim', 'Até à cascata'],
      ['IMG_7585', 'Levada do Rei', 'Ao lado da água, dentro da Laurissilva'],
      ['IMG_0974', 'Curral das Freiras', 'O vale visto de cima'],
      ['IMG_2455', 'Véu da Noiva', 'Uma cascata a cair no mar'],
      ['IMG_4032', 'Ponta do Rosto', 'Onde a ilha acaba em rocha e mar'],
      ['IMG_3119', 'São Vicente', 'A costa norte, colada ao mar'],
      ['IMG_6044', 'Praia do Garajau', 'Um mergulho debaixo da falésia'],
      ['IMG_0134', 'Porto Santo', 'A praia comprida'],
    ],
    hand: ['O Bruma conta por ti.', [
      'Cada um destes sítios tem um carimbo no Bruma. O Porto Santo tem o seu próprio passaporte.',
      'Chegas lá, o carimbo é teu. E cada estrada e levada fica desenhada no teu mapa.',
    ], 'Grátis no Google Play. Só Android, por agora.'],
  },
  // Instagram cut (10 Dec): Business Suite takes at most 10 photos, so eight places and no end card
  // (the Paper slide already says where to get it). Dropped: Levada do Rei and São Vicente.
  'quantos-ja-fizeste-ig': {
    look: 'tips', lang: 'pt', cover: 'IMG_6383', coverPlace: 'Cabo Girão', tiktok: false, noEnd: true,
    title: 'Oito coisas para fazer na tua ilha. Conta quantas já fizeste.',
    items: [
      ['IMG_0802', 'Pico do Areeiro', 'Subir acima das nuvens'],
      ['IMG_2627', 'Pico Ruivo', 'Lá chegar a pé, desde o Areeiro'],
      ['IMG_1639', 'Levada do Alecrim', 'Até à cascata'],
      ['IMG_0974', 'Curral das Freiras', 'O vale visto de cima'],
      ['IMG_2455', 'Véu da Noiva', 'Uma cascata a cair no mar'],
      ['IMG_4032', 'Ponta do Rosto', 'Onde a ilha acaba em rocha e mar'],
      ['IMG_6044', 'Praia do Garajau', 'Um mergulho debaixo da falésia'],
      ['IMG_0134', 'Porto Santo', 'A praia comprida'],
    ],
    hand: ['O Bruma conta por ti.', [
      'Cada um destes sítios tem um carimbo no Bruma. O Porto Santo tem o seu próprio passaporte.',
      'Chegas lá, o carimbo é teu. E cada estrada e levada fica desenhada no teu mapa.',
    ], 'Grátis no Google Play. Só Android, por agora.'],
  },
  // 10 Dec 2026, marketing/archive/plan-30-dias-2026-12-11.md: N2, N5 and N7, each in English for the
  // Instagram grid (`tiktok: false`) and in Portuguese for a TikTok photo post. Frames from clips:
  // STK-calheta-sand (Pexels 39452114 at 18.5 s), IMG_7290-fireworks (the lead's, 1 Jan 2026, 4.5 s).
  // Seixal left out: the only shot of its beach has two children in the middle of the frame.
  'where-the-sand-is': {
    look: 'tips', lang: 'en', cover: 'IMG_0134', coverPlace: 'Porto Santo', tiktok: false,
    title: 'Most beaches in Madeira are stones. Here is where the sand is.',
    items: [
      ['STK-calheta-sand', 'Calheta', 'Golden sand, brought in, and calm water inside the breakwater.'],
      ['IMG_5883', 'Machico', 'Golden sand in the bay where the island\'s story began.'],
      ['IMG_8485', 'Prainha, Caniçal', 'Black sand, the island\'s own. A small cove, worth the road down.'],
      ['IMG_0137', 'Porto Santo', 'Nine kilometres of golden sand, a ferry ride away.'],
      ['IMG_2532', 'The rest are stones.', 'Praia Formosa and most of the coast. Bring water shoes, and swim anyway.'],
    ],
    hand: ['Keep every beach.', [
      'Every beach worth going to has a stamp in Bruma. Reach it and it is yours.',
      'And every road you take to get there is drawn on your map, by itself.',
    ], 'Free on Google Play. Android only, for now.'],
  },
  'onde-ha-areia': {
    look: 'tips', lang: 'pt', cover: 'IMG_0134', coverPlace: 'Porto Santo',
    title: 'A Madeira tem areia. Só não é onde estás à espera.',
    items: [
      ['STK-calheta-sand', 'Calheta', 'Areia dourada, trazida de fora, e água calma dentro do molhe.'],
      ['IMG_5883', 'Machico', 'Areia dourada na baía onde a história da ilha começou.'],
      ['IMG_8485', 'Prainha, Caniçal', 'Areia preta, da própria ilha. Pequena, e vale a descida.'],
      ['IMG_0137', 'Porto Santo', 'Nove quilómetros de areia dourada, a uma viagem de barco.'],
      ['IMG_2532', 'O resto é calhau.', 'A Praia Formosa e quase toda a costa. Leva sapatos de água, e mergulha na mesma.'],
    ],
    hand: ['Cada praia, um carimbo.', [
      'Cada praia que vale a pena tem um carimbo no Bruma. Chegas lá, é teu.',
      'E cada estrada que fazes até lá fica desenhada no teu mapa, sozinha.',
    ], 'Grátis no Google Play. Só Android, por agora.'],
  },
  'fireworks-where-to-watch': {
    look: 'tips', lang: 'en', cover: 'IMG_7290-fireworks', coverPlace: 'Funchal, 1 January 2026', tiktok: false,
    title: 'Where locals watch the Funchal fireworks.',
    items: [
      ['IMG_8612', 'On the seafront.', 'Right under the fireworks, and full from early evening.'],
      ['IMG_3092', 'From above.', 'Funchal climbs the hill like an amphitheatre. A road or a viewpoint up the slope sees the whole bay.'],
      ['IMG_4086', 'Get there early.', 'Roads close and fill long before midnight. Park early, or walk down. And bring a layer: midnight is mild, not warm.'],
    ],
    hand: ['Keep the night.', [
      'Whatever road you take that night, Bruma draws it on your map.',
      'And the rest of the trip with it, by itself.',
    ], 'Free on Google Play. Android only, for now.'],
  },
  'fogo-onde-ver': {
    look: 'tips', lang: 'pt', cover: 'IMG_7290-fireworks', coverPlace: 'Funchal, 1 de janeiro de 2026',
    title: 'Fogo de fim de ano no Funchal. Onde ver, de quem cá vive.',
    items: [
      ['IMG_8612', 'Junto ao mar.', 'Mesmo por baixo do fogo, e cheio desde o início da noite.'],
      ['IMG_3092', 'Lá de cima.', 'O Funchal sobe a encosta como um anfiteatro. Qualquer estrada ou miradouro na subida vê a baía inteira.'],
      ['IMG_4086', 'Chega cedo.', 'As estradas fecham e enchem muito antes da meia-noite. Estaciona cedo, ou desce a pé. E leva um casaco.'],
    ],
    hand: ['Guarda a noite.', [
      'Seja qual for a estrada dessa noite, o Bruma desenha-a no teu mapa.',
      'E todas as outras do ano, sozinho.',
    ], 'Grátis no Google Play. Só Android, por agora.'],
  },
  'levada-what-to-bring': {
    look: 'tips', lang: 'en', cover: 'IMG_2340', coverPlace: 'Levada do Rei', tiktok: false,
    title: 'Levadas have tunnels. Bring a torch, not your phone\'s.',
    items: [
      ['IMG_7668', 'A real torch.', 'Some tunnels are long, dark and wet. A phone\'s light runs out, and you want your hands free.'],
      ['IMG_7626', 'A rain layer.', 'The weather in the mountains is not the weather in Funchal. Pack one whatever the sky says.'],
      ['IMG_1635', 'Shoes with grip.', 'The path is wet stone and roots. Trainers slip.'],
      ['IMG_7605', 'Water, and an early start.', 'Walks take longer than the map says, and the popular ones fill up later in the day.'],
      ['IMG_7637', 'Check it is open.', 'Look the trail up on the official recommended walks page before you go. Some close after storms.'],
    ],
    hand: ['Keep every levada.', [
      'Every levada you walk is drawn on your own map, by itself.',
      'Your first levada is free.',
    ], 'Free on Google Play. Android only, for now.'],
  },
  'levada-o-que-levar': {
    look: 'tips', lang: 'pt', cover: 'IMG_2340', coverPlace: 'Levada do Rei',
    title: 'O que levar para uma levada, de quem as faz.',
    items: [
      ['IMG_7668', 'Uma lanterna a sério.', 'Há túneis compridos, escuros e molhados. A luz do telemóvel acaba, e queres as mãos livres.'],
      ['IMG_7626', 'Um casaco para a chuva.', 'O tempo na serra não é o tempo no Funchal. Leva um, seja qual for o céu.'],
      ['IMG_1635', 'Sapatos que agarrem.', 'O caminho é pedra molhada e raízes. Ténis escorregam.'],
      ['IMG_7605', 'Água, e sair cedo.', 'Demora mais do que o mapa diz, e as mais conhecidas enchem ao longo do dia.'],
      ['IMG_7637', 'Ver se está aberta.', 'Antes de ir, procura o percurso na página oficial dos percursos recomendados. Alguns fecham depois de temporais.'],
    ],
    hand: ['Cada levada fica no mapa.', [
      'Cada levada que fazes fica desenhada no teu mapa, sozinha.',
      'A tua primeira levada é grátis.',
    ], 'Grátis no Google Play. Só Android, por agora.'],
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

// ---------- the brand look (BRAND.md §7): photo cover, serif, Inter, the orange rule, Paper end ----------

const plain = (t) => t.replace(/<\/?em>/g, '');

const coverB = (s) => {
  const p = s.places[s.cover ?? 0];
  return `<div class="slide"><img class="bg" src="photos/${p[0]}.jpg"><div class="topshade"></div><div class="botshade"></div>
  <div class="bhead"><div class="btitle">${plain(s.title[0])}</div><div class="rule"></div></div>
  <div class="bfoot"><div class="bplace">${p[1]}</div><div class="bswipe">Desliza</div></div></div>`;
};

const placeB = (p, n) => `<div class="slide"><img class="bg" src="photos/${p[0]}.jpg"><div class="botshade"></div>
  <div class="bitem"><div class="bnum">${String(n).padStart(2, '0')}</div><div class="bname">${p[1]}</div><div class="bline">${p[2]}</div></div></div>`;

const textB = (title, lines, note = '') => `<div class="slide paper"><div class="ptext">
  <div class="ptitle">${title}</div><div class="rule"></div>
  ${lines.map((l) => `<div class="pline">${l}</div>`).join('')}
  ${note ? `<div class="pnote">${note}</div>` : ''}</div></div>`;

const endB = (lang = 'pt') => `<div class="slide paper bend"><div class="eisland">${islandSvg(840, 420)}</div>
  <div class="bbrand">Bruma</div><div class="bclaim">${lang === 'en' ? 'Every road you take, on your map.' : 'Cada caminho que fazes, no teu mapa.'}</div>
  <div class="bplay">${lang === 'en' ? 'Free on Google Play' : 'Grátis no Google Play'}</div></div>`;

const tipsSlides = (s) => [
  `<div class="slide"><img class="bg" src="photos/${s.cover}.jpg"><div class="topshade strong"></div><div class="botshade"></div>
  <div class="bhead"><div class="btitle">${s.title}</div><div class="rule"></div></div>
  <div class="bfoot"><div class="bplace">${s.coverPlace}</div><div class="bswipe">${s.lang === 'en' ? 'Swipe' : 'Desliza'}</div></div></div>`,
  ...s.items.map((p, i) => placeB(p, i + 1).replace('<div class="botshade">', '<div class="tipshade">')),
  textB(...s.hand),
  ...(s.noEnd ? [] : [endB(s.lang)]),
];

const brandSlides = (s) => [coverB(s), ...s.places.filter((_, i) => i !== (s.cover ?? 0)).map((p, i) => placeB(p, i + 2)), endB()];

// App posts as two slide carousels in the brand look (they replace post-8.png and post-9.png on
// the grid, where every post is now a photo). Instagram only.
export const POSTS = {
  'sem-rede': [
    `<div class="slide"><img class="bg" src="photos/IMG_7668.jpg"><div class="topshade strong"></div><div class="botshade"></div>
      <div class="bhead"><div class="btitle">Sem rede, continua a gravar.</div><div class="rule"></div></div>
      <div class="bfoot"><div class="bplace">Levada do Rei</div><div class="bswipe">Desliza</div></div></div>`,
    textB('A gravação não precisa de rede.', [
      'Debaixo da Laurissilva ou no fundo de um vale, o Bruma continua a gravar.',
      'A viagem aparece no mapa quando voltares a ter ligação.',
    ], 'O mapa em si precisa de ligação para carregar.'),
    endB(),
  ],
  'feito-na-madeira': [
    `<div class="slide"><img class="bg" src="photos/IMG_4037.jpg"><div class="topshade strong"></div><div class="botshade"></div>
      <div class="bhead"><div class="btitle">Feito na Madeira.</div><div class="rule"></div></div>
      <div class="bfoot"><div class="bplace">Nuvens na serra</div><div class="bswipe">Desliza</div></div></div>`,
    textB('Grátis, sem limite.', [
      'O mapa e a gravação, para sempre.',
      'Os primeiros cinco carimbos e a primeira levada também.',
      'Sem conta, sem anúncios, sem subscrição.',
    ], 'Só Android, por agora.'),
    endB(),
  ],
};

const slides = {
  ...Object.fromEntries(Object.entries(SETS).map(([id, s]) => [id,
    s.look === 'tips' ? tipsSlides(s) : s.look === 'brand' ? brandSlides(s) : [cover(s), ...s.places.map((p, i) => place(p, i + 1)), end()]])),
  ...POSTS,
};
const tiktokOf = (id) => !(id in POSTS) && SETS[id].tiktok !== false;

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

/* brand look */
.topshade { position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(0,0,0,.42), rgba(0,0,0,0) 46%); }
.topshade.strong { background: linear-gradient(to bottom, rgba(0,0,0,.55), rgba(0,0,0,.12) 40%, rgba(0,0,0,0) 55%); }
.botshade { position: absolute; inset: 0; background: linear-gradient(to top, rgba(0,0,0,.55), rgba(0,0,0,0) 38%); }
.bhead { position: absolute; left: 90px; right: var(--right); top: var(--btop); text-align: center; }
.btitle { text-wrap: balance; font: 400 104px/1.02 'Instrument Serif', serif; color: #fff; text-shadow: 0 2px 18px rgba(0,0,0,.25); }
.rule { width: 120px; height: 5px; border-radius: 3px; background: ${B.trace}; margin: 34px auto 0; }
.bfoot { position: absolute; left: 90px; right: var(--right); bottom: var(--bbot); display: flex; justify-content: space-between; align-items: baseline; }
.bplace { font: 600 34px Inter, sans-serif; color: #fff; }
.bswipe { font: 400 30px Inter, sans-serif; color: rgba(255,255,255,.85); }
.bitem { position: absolute; left: 90px; right: var(--right); bottom: var(--bbot); color: #fff; }
.bnum { font: 600 28px Inter, sans-serif; letter-spacing: 3px; color: ${B.trace}; }
.bname { margin-top: 10px; font: 400 92px/1.02 'Instrument Serif', serif; }
.bline { margin-top: 14px; font: 400 38px/1.3 Inter, sans-serif; color: rgba(255,255,255,.92); }
.tipshade { position: absolute; inset: 0; background: linear-gradient(to top, rgba(0,0,0,.78), rgba(0,0,0,.55) calc(var(--bbot) + 330px), rgba(0,0,0,0) calc(var(--bbot) + 620px)); }
.paper { background: ${B.paper}; color: ${B.ink}; }
.ptext { position: absolute; left: 110px; right: var(--right2); top: 0; bottom: var(--pbot); display: flex; flex-direction: column; justify-content: center; }
.ptitle { text-wrap: balance; font: 400 88px/1.05 'Instrument Serif', serif; }
.ptext .rule { margin: 34px 0 44px; }
.pline { font: 400 42px/1.4 Inter, sans-serif; margin-bottom: 26px; }
.pnote { margin-top: 18px; font: 400 32px/1.4 Inter, sans-serif; color: #6B604E; }
.bend { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding-bottom: var(--endpad); }
.bbrand { margin-top: 40px; font: 400 128px/1 'Instrument Serif', serif; }
.bclaim { margin-top: 22px; font: 400 40px/1.3 Inter, sans-serif; }
.bplay { margin-top: 70px; font: 600 30px Inter, sans-serif; color: #6B604E; }
`;

const html = `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=block" rel="stylesheet">
<link href="${FONTS_URL}" rel="stylesheet">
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
  // Brand look. Instagram's grid shows the middle 1080 x 1440 of a tall post, so on 1350 the whole
  // slide is safe; on TikTok the words keep clear of its buttons (right 180, bottom 420).
  r.setProperty('--right', (tall ? 180 : 90) + 'px');
  r.setProperty('--right2', (tall ? 180 : 110) + 'px');
  r.setProperty('--btop', (tall ? 300 : 150) + 'px');
  r.setProperty('--bbot', (tall ? 440 : 80) + 'px');
  r.setProperty('--pbot', (tall ? 420 : 60) + 'px');
  r.setProperty('--endpad', (tall ? 260 : 0) + 'px');
  document.getElementById('root').innerHTML = SLIDES[q.get('set')][Number(q.get('n'))];
</script></body></html>`;

writeFileSync(path.join(here, 'out', 'carousels.html'), html);
writeFileSync(path.join(here, 'out', 'carousels.json'), JSON.stringify(Object.fromEntries(Object.entries(slides).map(([id, s]) => [id, { count: s.length, tiktok: tiktokOf(id), dir: id in POSTS ? `marketing/instagram/${id}` : `marketing/carousels/${id}` }]))));
console.log('tools/out/carousels.html');
