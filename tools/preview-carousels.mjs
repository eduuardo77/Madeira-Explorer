/**
 * Photo carousels for the Instagram grid and TikTok photo mode (6 Dec 2026).
 *
 *     python tools/render-carousels.py      (builds this page, then draws every slide)
 *
 * Writes tools/out/carousels.html. One slide per load:
 *     carousels.html?set=<id>&n=<0..>&h=1350   Instagram, 1080 x 1350
 *     carousels.html?set=<id>&n=<0..>&h=1920   TikTok photo mode, 1080 x 1920
 *
 * Every set is in the Play Store identity since 16 Dec 2026 (marketing/BRAND.md §7), drawn by
 * tools/lib/cards.mjs: one colour field throughout, picked by `subject`, and the green end card.
 * A set with `places` opens on the list of them; a set with `items` opens on a photo.
 * `frozen: true` marks a set already posted or scheduled in an older look: its files are the
 * record, and render-carousels.py draws it only when it is named.
 * Every line on a slide says only what its photo plainly shows.
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARD_CSS, CARD_FONTS, endCard, headline, listCard, photoCard, textCard } from './lib/cards.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ICON = '../../app/assets/icon.png';

// [photo, name, what the photo shows (pt), (en)]
export const SETS = {
  // `tiktok: false` on the first three keeps the TikTok slides made on 6 Dec: they post by 6 Jan.
  miradouros: {
    subject: 'places', tiktok: false,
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
    subject: 'levadas', tiktok: false,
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
    subject: 'places', tiktok: false,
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
    subject: 'places', frozen: true,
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
    subject: 'levadas', frozen: true,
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
  // approaches; *Praias*, the one useful carousel, was the most shared post): a photo cover, one tip
  // or place per photo slide, a slide of words that hands over to Bruma (`hand`), the end card in the
  // set's own language. One language on screen (BRAND.md §6).
  'before-you-go': {
    subject: 'places', frozen: true, lang: 'en', cover: 'IMG_0802', coverPlace: 'Pico do Areeiro',
    title: 'Madeira tips <em>from someone who lives here.</em>',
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
    ]],
  },
  'quantos-ja-fizeste': {
    subject: 'places', frozen: true, lang: 'pt', cover: 'IMG_6383', coverPlace: 'Cabo Girão',
    title: 'Dez coisas para fazer na tua ilha. <em>Conta quantas já fizeste.</em>',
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
    ]],
  },
  // Instagram cut (10 Dec): Business Suite takes at most 10 photos, so eight places and no end card
  // (the slide of words says where to get it instead). Dropped: Levada do Rei and São Vicente.
  'quantos-ja-fizeste-ig': {
    subject: 'places', frozen: true, lang: 'pt', cover: 'IMG_6383', coverPlace: 'Cabo Girão', tiktok: false, noEnd: true,
    title: 'Oito coisas para fazer na tua ilha. <em>Conta quantas já fizeste.</em>',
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
    ]],
  },
  // 10 Dec 2026, marketing/archive/plan-30-dias-2026-12-11.md: N2, N5 and N7, each in English for the
  // Instagram grid (`tiktok: false`) and in Portuguese for a TikTok photo post. Frames from clips:
  // STK-calheta-sand (Pexels 39452114 at 18.5 s), IMG_7290-fireworks (the lead's, 1 Jan 2026, 4.5 s).
  // Seixal left out: the only shot of its beach has two children in the middle of the frame.
  'where-the-sand-is': {
    subject: 'levadas', lang: 'en', cover: 'IMG_0134', coverPlace: 'Porto Santo', tiktok: false,
    title: 'Most beaches in Madeira are stones. <em>Here is where the sand is.</em>',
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
    ]],
  },
  'onde-ha-areia': {
    subject: 'levadas', lang: 'pt', cover: 'IMG_0134', coverPlace: 'Porto Santo',
    title: 'A Madeira tem areia. <em>Só não é onde estás à espera.</em>',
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
    ]],
  },
  'fireworks-where-to-watch': {
    subject: 'places', lang: 'en', cover: 'IMG_7290-fireworks', coverPlace: 'Funchal, 1 January 2026', tiktok: false,
    title: 'Where locals watch <em>the Funchal fireworks.</em>',
    items: [
      ['IMG_8612', 'On the seafront.', 'Right under the fireworks, and full from early evening.'],
      ['IMG_3092', 'From above.', 'Funchal climbs the hill like an amphitheatre. A road or a viewpoint up the slope sees the whole bay.'],
      ['IMG_4086', 'Get there early.', 'Roads close and fill long before midnight. Park early, or walk down. And bring a layer: midnight is mild, not warm.'],
    ],
    hand: ['Keep the night.', [
      'Whatever road you take that night, Bruma draws it on your map.',
      'And the rest of the trip with it, by itself.',
    ]],
  },
  'fogo-onde-ver': {
    subject: 'places', lang: 'pt', cover: 'IMG_7290-fireworks', coverPlace: 'Funchal, 1 de janeiro de 2026',
    title: 'Fogo de fim de ano no Funchal. <em>Onde ver, de quem cá vive.</em>',
    items: [
      ['IMG_8612', 'Junto ao mar.', 'Mesmo por baixo do fogo, e cheio desde o início da noite.'],
      ['IMG_3092', 'Lá de cima.', 'O Funchal sobe a encosta como um anfiteatro. Qualquer estrada ou miradouro na subida vê a baía inteira.'],
      ['IMG_4086', 'Chega cedo.', 'As estradas fecham e enchem muito antes da meia-noite. Estaciona cedo, ou desce a pé. E leva um casaco.'],
    ],
    hand: ['Guarda a noite.', [
      'Seja qual for a estrada dessa noite, o Bruma desenha-a no teu mapa.',
      'E todas as outras do ano, sozinho.',
    ]],
  },
  'levada-what-to-bring': {
    subject: 'levadas', lang: 'en', cover: 'IMG_2340', coverPlace: 'Levada do Rei', tiktok: false,
    title: 'Levadas have tunnels. <em>Bring a torch, not your phone\'s.</em>',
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
    ]],
  },
  'levada-o-que-levar': {
    subject: 'levadas', lang: 'pt', cover: 'IMG_2340', coverPlace: 'Levada do Rei',
    title: 'O que levar para uma levada, <em>de quem as faz.</em>',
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
    ]],
  },
};

const src = (photo) => `photos/${photo}.jpg`;
/** A name becomes a headline: 'Prainha, Caniçal' in its two parts, and a full stop if it has none. */
const named = (name) => {
  if (/[.?!]$/.test(name)) return name;
  const [first, ...rest] = name.split(', ');
  return rest.length ? headline(`${first},`, rest.join(', ')) : headline(name);
};

const placesSlides = (s) => [
  listCard({ subject: s.subject, title: s.title[0], items: s.places.map((p) => p[1]), icon: ICON }),
  ...s.places.map((p) => photoCard({ subject: s.subject, title: named(p[1]), line: p[2], photo: src(p[0]), icon: ICON })),
  endCard({ icon: ICON }),
];

// Without an end card the slide of words says where to get it.
const WHERE = { pt: 'Mapa grátis no Google Play, para Android. Link na bio.', en: 'Free map on Google Play, Android. Link in bio.' };
const itemsSlides = (s) => [
  photoCard({ subject: s.subject, high: true, title: s.title, photo: src(s.cover), where: s.coverPlace, icon: ICON }),
  ...s.items.map(([photo, name, line]) => photoCard({ subject: s.subject, high: true, title: named(name), line, photo: src(photo), icon: ICON })),
  textCard({ subject: s.subject, title: s.hand[0], lines: s.hand[1], note: s.noEnd ? WHERE[s.lang] : '', icon: ICON }),
  ...(s.noEnd ? [] : [endCard({ icon: ICON, lang: s.lang })]),
];

// App posts as three slide carousels (they replace post-8.png and post-9.png). Instagram only.
export const POSTS = {
  'sem-rede': [
    photoCard({ subject: 'places', title: 'Sem rede, <em>continua a gravar.</em>', photo: src('IMG_7668'), where: 'Levada do Rei', icon: ICON }),
    textCard({ subject: 'places', title: 'A gravação não precisa de rede.', lines: [
      'Debaixo da Laurissilva ou no fundo de um vale, o Bruma continua a gravar.',
      'A viagem aparece no mapa quando voltares a ter ligação.',
    ], note: 'O mapa em si precisa de ligação para carregar.', icon: ICON }),
    endCard({ icon: ICON }),
  ],
  'feito-na-madeira': [
    photoCard({ subject: 'roads', title: 'Feito na Madeira.', photo: src('IMG_4037'), where: 'Nuvens na serra', icon: ICON }),
    textCard({ subject: 'roads', title: 'Mapa grátis, <em>sem limite.</em>', lines: [
      'O mapa e a gravação, para sempre.',
      'Os primeiros cinco carimbos e a primeira levada também.',
      'Sem conta, sem anúncios, sem subscrição.',
    ], note: 'Só Android, por agora.', icon: ICON }),
    endCard({ icon: ICON }),
  ],
};

const slides = {
  ...Object.fromEntries(Object.entries(SETS).map(([id, s]) => [id, s.items ? itemsSlides(s) : placesSlides(s)])),
  ...POSTS,
};
const tiktokOf = (id) => !(id in POSTS) && SETS[id].tiktok !== false;

const html = `<!doctype html><html lang="pt"><head><meta charset="utf-8"><link href="${CARD_FONTS}" rel="stylesheet">
<style>* { box-sizing: border-box; margin: 0; padding: 0; }${CARD_CSS}</style></head><body><div id="root"></div>
<script>
  const SLIDES = ${JSON.stringify(slides)};
  const q = new URLSearchParams(location.search);
  // Instagram's grid shows the middle 1080 x 1440 of a tall post, so on 1350 the whole slide is
  // safe; on TikTok the words keep clear of its buttons (right 180, bottom 420).
  if (Number(q.get('h') || 1350) > 1500) document.documentElement.className = 'tall';
  document.getElementById('root').innerHTML = SLIDES[q.get('set')][Number(q.get('n'))];
</script></body></html>`;
if (/[\u2013\u2014]/.test(JSON.stringify(slides))) throw new Error('a dash in a carousel');

writeFileSync(path.join(here, 'out', 'carousels.html'), html);
writeFileSync(path.join(here, 'out', 'carousels.json'), JSON.stringify(Object.fromEntries(Object.entries(slides).map(([id, s]) => [id, { count: s.length, tiktok: tiktokOf(id), frozen: SETS[id]?.frozen === true, dir: id in POSTS ? `marketing/instagram/${id}` : `marketing/carousels/${id}` }]))));
console.log('tools/out/carousels.html');
