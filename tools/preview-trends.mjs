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
// 3 Dec: stamp and reel photos used in a trend video for the first time (their place from the map).
LABEL.set('IMG_4032', ['Ponta do Rosto, Caniçal', 'Ponta do Rosto, Caniçal']);
LABEL.set('IMG_2660', ['Vereda do Areeiro', 'Pico do Areeiro trail']);
LABEL.set('IMG_3146', ['Fanal', 'Fanal']);
LABEL.set('IMG_0142', ['Vila Baleira, Porto Santo', 'Vila Baleira, Porto Santo']);
LABEL.set('IMG_2174', ['Rocha do Navio, Santana', 'Rocha do Navio, Santana']);
LABEL.set('IMG_2771', ['Levada do Alecrim', 'Levada do Alecrim']);
// 4 Dec, the second fresh batch.
LABEL.set('IMG_4042', ['Praia do Garajau', 'Garajau beach']);
LABEL.set('IMG_2578', ['Pico do Facho, Machico', 'Pico do Facho, Machico']);
LABEL.set('IMG_2618', ['Pico do Areeiro', 'Pico do Areeiro']);
LABEL.set('IMG_1136', ['Monte Palace, Funchal', 'Monte Palace, Funchal']);
LABEL.set('IMG_2760', ['Fajã dos Padres', 'Fajã dos Padres']);
LABEL.set('IMG_1207', ['Casas de Santana', 'Santana houses']);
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

  // 3 Dec: a second batch, made to start arguments in the comments. Opinions said as opinions.
  // Madeira ou Açores was toned down at the lead's word ("too offensive"): now a friendly
  // invitation to the Azoreans, no winner declared.
  'madeira-ou-acores': {
    title: ['Madeira ou Açores?', 'Madeira or the Azores?'],
    shots: [
      ['IMG_1074', 2.0, hook('Madeira ou Açores? Não é preciso escolher', 'Madeira or the Azores? No need to choose')],
      ['IMG_4037', 1.9, item(1, 'Caminhar acima das nuvens', 'Walking above the clouds')],
      ['IMG_2778', 1.9, item(2, 'Levadas pela floresta', 'Levadas through the forest')],
      ['IMG_0118', 1.9, item(3, 'Uma ilha de areia dourada ao lado', 'A golden sand island next door')],
      ['IMG_7768', 1.9, item(4, 'A banana', 'The bananas')],
      ['IMG_3167', 2.2, cta('Açorianos, qual é o vosso sítio preferido? 👇', 'Azoreans, what is your favourite spot?')],
    ],
  },

  // Red flags: the trip mistakes, said as a joke at the visitor's expense.
  'red-flags': {
    title: ['Red flags numa viagem à Madeira', 'Red flags on a Madeira trip'],
    shots: [
      ['IMG_3316', 2.0, hook('Red flags numa viagem à Madeira 🚩', 'Red flags on a Madeira trip')],
      ['IMG_8612', 2.0, item('🚩', 'Só saíste do Funchal para ir ao aeroporto', 'You only left Funchal for the airport')],
      ['IMG_2778', 1.9, item('🚩', 'Nem uma levada', 'Not a single levada')],
      ['IMG_4037', 2.1, item('🚩', 'Viste nuvens no Areeiro e desististe', 'Saw clouds on Areeiro and gave up')],
      ['IMG_7768', 1.9, item('🚩', 'Não provaste a banana da Madeira', 'Never tried a Madeira banana')],
      ['IMG_0145', 1.9, item('🚩', 'O Porto Santo ficou para a próxima', 'Porto Santo? Next time')],
      ['IMG_1074', 2.0, cta('Quantas tens? 👇', 'How many do you have?')],
    ],
  },

  // Honest ratings. The marks are opinions for the lead to veto; one low one is the bait.
  'notas-honestas': {
    title: ['Notas honestas', 'Honest ratings'],
    shots: [
      ['IMG_9890', 2.0, hook('Dei nota a sítios da Madeira. Sem filtro', 'Rating Madeira spots, no filter')],
      ['IMG_3190', 1.9, item('10/10', 'Miradouro do Guindaste', 'The Guindaste glass viewpoint')],
      ['IMG_7711', 1.9, item('8/10', 'Teleférico do Garajau', 'The Garajau cable car')],
      ['IMG_8485', 1.9, item('9/10', 'Prainha, Caniçal', 'A black sand cove')],
      ['IMG_8612', 1.9, item('6/10', 'Marina do Funchal', 'Funchal marina')],
      ['IMG_1074', 2.1, item('11/10', 'Fanal', 'Fanal')],
      ['IMG_3266', 2.0, cta('Concordas? Qual merecia mais? 👇', 'Agree? Which one deserves more?')],
    ],
  },

  // A short loop with one hot take.
  'banana': {
    title: ['A banana da Madeira', 'The Madeira banana'],
    shots: [
      ['IMG_7492', 2.2, hook('A banana da Madeira é mais pequena', 'Madeira bananas are smaller')],
      ['IMG_7768', 2.2, hook('E é a melhor do mundo', 'And the best in the world')],
      ['IMG_7768', 1.8, cta('Mudem-me a opinião 👇', 'Change my mind')],
    ],
  },

  // Gatekeeping: the quieter corners, "before I delete it".
  'nao-devia-partilhar': {
    title: ['Não devia partilhar isto', "I shouldn't be sharing this"],
    shots: [
      ['IMG_7704', 2.0, hook('Eu não devia partilhar isto 🤫', "I shouldn't be sharing this")],
      ...['IMG_1722', 'IMG_2706', 'IMG_9890', 'IMG_7764', 'IMG_3266', 'IMG_3315'].map((p) => [p, 1.3, pin]),
      ['IMG_3167', 2.0, cta('Guarda antes que eu apague', 'Save it before I delete it')],
    ],
  },

  // Part twos, for the first week at two a day: same formats, other places.
  'red-flags-2': {
    title: ['Red flags, parte 2', 'Red flags, part 2'],
    shots: [
      ['IMG_3265', 2.0, hook('Red flags numa viagem à Madeira, parte 2 🚩', 'Red flags on a Madeira trip, part 2')],
      ['IMG_3092', 1.9, item('🚩', 'Achaste que a Madeira era só o Funchal', 'You thought Madeira was just Funchal')],
      ['IMG_7338', 1.9, item('🚩', 'Não subiste ao Monte', 'You never went up to Monte')],
      ['IMG_3190', 1.9, item('🚩', 'Medo do vidro do Guindaste', 'Too scared for the Guindaste glass')],
      ['IMG_2785', 2.0, item('🚩', 'Nem molhaste os pés no Porto Moniz', 'Not even your feet in the Porto Moniz pools')],
      ['IMG_7770', 2.0, cta('Quantas tens agora? 👇', 'How many now?')],
    ],
  },

  'notas-honestas-2': {
    title: ['Notas honestas, parte 2', 'Honest ratings, part 2'],
    shots: [
      ['IMG_0255', 2.0, hook('Mais notas honestas à Madeira', 'More honest Madeira ratings')],
      ['IMG_7514', 1.9, item('10/10', 'Carros de cesto do Monte', 'The Monte toboggans'), 0],
      ['IMG_3195', 1.9, item('7/10', 'Casas de Santana', 'The Santana houses')],
      ['IMG_3315', 1.9, item('9/10', 'Câmara de Lobos', 'Câmara de Lobos')],
      ['IMG_7338', 1.9, item('9/10', 'Teleférico do Monte', 'The Monte cable car')],
      ['IMG_0145', 2.1, item('10/10', 'Porto Santo', 'Porto Santo')],
      ['IMG_7588', 2.0, cta('Santana com 7? Discute comigo 👇', 'Santana a 7? Fight me')],
    ],
  },

  'porto-santo-vs-algarve': {
    title: ['Porto Santo ou Algarve?', 'Porto Santo or the Algarve?'],
    shots: [
      ['IMG_0137', 2.2, hook('Opinião impopular: o Porto Santo é melhor que o Algarve', 'Unpopular opinion: Porto Santo beats the Algarve')],
      ['IMG_0121', 2.0, hook('E nem é perto', "And it's not even close")],
      ['IMG_0134', 2.0, cta('Mudem-me a opinião 👇', 'Change my mind')],
    ],
  },

  // Expectation and reality, and where the app's name comes from.
  'isto-e-bruma': {
    title: ['Isto tem nome: bruma', 'This has a name: bruma'],
    shots: [
      ['IMG_2665', 1.8, hook('Expectativa: a serra da Madeira', 'Expectation: Madeira mountains')],
      ['IMG_4037', 1.6, hook('Realidade', 'Reality')],
      ['IMG_4037', 2.4, cta('Isto tem nome: bruma', 'This has a name: bruma, the mist')],
      ['IMG_4037', 2.2, cta('E é o nome da nossa app', 'It is also our app’s name')],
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

  // 3 Dec, made to go up at once: photos never used in a trend video before.
  // Part two of "Isto não é o Japão": places that look like somewhere else, each pinned to where it is.
  'nao-e-a-irlanda': {
    title: ['Isto não é a Irlanda', "This isn't Ireland"],
    shots: [
      ['IMG_4032', 2.2, hook('Isto não é a Irlanda', "This isn't Ireland")],
      ['IMG_1219', 1.9, item('🌺', 'Nem o Havai', 'Nor Hawaii')],
      ['IMG_2651', 1.9, item('🏔️', 'Nem os Dolomitas', 'Nor the Dolomites')],
      ['IMG_3146', 1.9, item('🌳', 'Nem um conto de fadas', 'Nor a fairy tale')],
      ['IMG_0142', 1.9, item('🏝️', 'Nem as Caraíbas', 'Nor the Caribbean')],
      ['IMG_2174', 2.4, cta('É tudo a Madeira 💚', "It's all Madeira")],
    ],
  },

  // A two word explainer that settles an argument, and ends on the walk itself.
  'levada-ou-vereda': {
    title: ['Levada ou vereda?', 'Levada or vereda?'],
    shots: [
      ['IMG_2627', 2.2, hook('Levada ou vereda? Muita gente confunde', 'Levada or vereda? People mix them up')],
      ['IMG_2778', 2.6, item('1', 'Levada: um canal de água, com o caminho ao lado', 'Levada: a water channel, with the path beside it')],
      ['IMG_2771', 1.6, pin],
      ['IMG_2660', 2.6, item('2', 'Vereda: um trilho a pé pela serra', 'Vereda: a footpath over the mountains')],
      ['IMG_2764', 2.2, cta('E tu, és mais de qual? 👇', 'Which one are you?')],
    ],
  },

  // 4 Dec, the lead asked for more volume: four more, again from photos new to these videos.
  // Where you swim: the kinds of shore, each pinned.
  'onde-vais-a-banhos': {
    title: ['Onde vais a banhos?', 'Where do you swim?'],
    shots: [
      ['IMG_3506', 2.2, hook('Praias na Madeira: qual é a tua?', 'Beaches in Madeira: which is yours?')],
      ['IMG_4042', 1.9, item('1', 'Calhau', 'Pebbles')],
      ['IMG_1250', 1.9, item('2', 'Areia escura', 'Dark sand')],
      ['IMG_0050', 1.9, item('3', 'Piscinas no mar', 'Sea pools')],
      ['IMG_0118', 1.9, item('4', 'Areia dourada', 'Golden sand')],
      ['IMG_0054', 2.0, cta('1, 2, 3 ou 4? 👇', '1, 2, 3 or 4?')],
    ],
  },

  // Rate the view: no scores given, the comments give them.
  'da-nota-a-vista': {
    title: ['Dá nota à vista', 'Rate the view'],
    shots: [
      ['IMG_7770', 2.2, hook('Dá nota de 0 a 10 a cada vista 👇', 'Rate each view from 0 to 10')],
      ...['IMG_2578', 'IMG_3167', 'IMG_4036', 'IMG_0244'].map((p) => [p, 1.6, pin]),
      ['IMG_7770', 2.0, cta('Qual levou 10? 👇', 'Which one got a 10?')],
    ],
  },

  // A short loop, the surprise first.
  'flamingos': {
    title: ['Flamingos na Madeira', 'Flamingos in Madeira'],
    shots: [
      ['IMG_1136', 2.6, hook('Não sabia que havia flamingos na Madeira 🦩', "Didn't know Madeira had flamingos")],
      ['IMG_1136', 2.4, cta('Jardim Tropical Monte Palace, Funchal', 'Monte Palace Tropical Garden, Funchal')],
    ],
  },

  // Typical Madeira things: said as a list of what the island is like, not a claim that it is alone in it.
  'coisas-muito-madeira': {
    title: ['Coisas típicas da Madeira', 'Typical Madeira things'],
    shots: [
      ['IMG_2760', 2.0, hook('Coisas típicas da Madeira', 'Typical Madeira things')],
      ['IMG_1207', 1.9, item('1', 'Casas de colmo em Santana', 'Thatched houses in Santana')],
      ['IMG_2778', 1.9, item('2', 'Caminhar ao lado da água', 'Walking beside the water')],
      ['IMG_7514', 2.0, item('3', 'Descer o Monte num cesto', 'Riding down Monte in a basket'), 0],
      ['IMG_2618', 1.9, item('4', 'Subir ao Pico do Areeiro', 'Going up Pico do Areeiro')],
      ['IMG_2760', 2.0, cta('O que falta? 👇', 'What is missing?')],
    ],
  },

  // 5 Dec, filling the two 21:00 slots the voice videos left. Levels of height, each shown as it
  // is: a cable car, a glass viewpoint, a cable car down a cliff, the Areeiro ridge path.
  'medo-de-alturas': {
    title: ['Medo de alturas?', 'Scared of heights?'],
    shots: [
      ['IMG_2665', 2.4, hook('Madeira para quem tem medo de alturas 😅', 'Madeira if you are scared of heights')],
      ['IMG_7338', 1.9, item('1', 'Teleférico do Monte', 'Monte cable car')],
      ['IMG_3190', 1.9, item('2', 'Um miradouro de vidro', 'A glass viewpoint')],
      ['IMG_7711', 1.9, item('3', 'Teleférico do Garajau', 'Garajau cable car')],
      ['IMG_2660', 2.0, item('4', 'Vereda do Areeiro', 'Pico do Areeiro trail')],
      ['IMG_2665', 2.0, cta('Até onde chegavas? 👇', 'How far would you get?')],
    ],
  },

  // Skies only, no time of day claimed (sunrise and sunset cannot be told apart in a photo).
  'ceus-da-madeira': {
    title: ['Os céus da Madeira', "Madeira's skies"],
    shots: [
      ['IMG_3502', 2.4, hook('Ninguém fala dos céus da Madeira ☁️', "Nobody talks about Madeira's skies")],
      ...['IMG_4037', 'IMG_7704', 'IMG_7960', 'IMG_0137'].map((p) => [p, 1.7, pin]),
      ['IMG_3502', 2.0, cta('Qual é o teu céu preferido? 👇', 'Which sky is your favourite?')],
    ],
  },

  // 5 Dec, from the lead's new batch of photos. Each dish named only as what the plate plainly is.
  'comida-da-madeira': {
    title: ['Comida da Madeira', 'Madeira food'],
    shots: [
      ['IMG_3026', 2.4, hook('Comida da Madeira que tens de provar', 'Madeira food you have to try')],
      ['IMG_2496', 1.9, item('1', 'Espada com banana', 'Black scabbard fish with banana')],
      ['IMG_2486', 1.9, item('2', 'Lapas', 'Limpets')],
      ['IMG_5914', 1.9, item('3', 'Bolo do caco', "Madeira's bolo do caco bread")],
      ['IMG_3026', 1.9, item('4', 'Fruta do mercado', 'Fruit from the market')],
      ['IMG_2486', 2.0, cta('Qual provavas primeiro? 👇', 'Which would you try first?')],
    ],
  },

  // The same field in fog and in sun.
  'fanal-nevoeiro-ou-sol': {
    title: ['Fanal: nevoeiro ou sol?', 'Fanal: fog or sun?'],
    shots: [
      ['IMG_3270|IMG_2597', 2.8, { kind: 'split', pt: 'Fanal: nevoeiro ou sol?', en: 'Fanal: fog or sun?' }],
      ['IMG_3270', 2.2, pin],
      ['IMG_2597', 2.2, pin],
      ['IMG_2639', 2.0, cta('Nevoeiro ou sol? 👇', 'Fog or sun?')],
    ],
  },

  'levada-do-rei': {
    title: ['Levada do Rei', 'Levada do Rei'],
    shots: [
      ['IMG_7577', 2.4, hook('Segue a placa 🌿', 'Follow the sign')],
      ...['IMG_7581', 'IMG_7585', 'IMG_7605', 'IMG_7626', 'IMG_7668'].map((p) => [p, 1.6, pin]),
      ['IMG_7626', 2.0, cta('Já fizeste a Levada do Rei? 👇', 'Have you walked Levada do Rei?')],
    ],
  },

  'cabo-girao': {
    title: ['Cabo Girão', 'Cabo Girão'],
    shots: [
      ['IMG_6387', 2.6, hook('POV: olhas para baixo no Cabo Girão', 'POV: you look down at Cabo Girão')],
      ...['IMG_2387', 'IMG_2393'].map((p) => [p, 2.0, pin]),
      ['IMG_6387', 2.0, cta('Tinhas coragem? 👇', 'Would you dare?')],
    ],
  },

  'porto-da-cruz': {
    title: ['Porto da Cruz', 'Porto da Cruz'],
    shots: [
      ['IMG_6119', 2.4, hook('Já foste ao Porto da Cruz? 🌊', 'Have you been to Porto da Cruz?')],
      ...['IMG_5944', 'IMG_6030', 'IMG_6086', 'IMG_6128'].map((p) => [p, 1.7, pin]),
      ['IMG_6119', 2.0, cta('Guarda para a próxima volta 📌', 'Save it for your next drive')],
    ],
  },

  // A reveal: the cliff from the top, then what sits at its foot. Left out: IMG_1338 (a hand
  // holding a phone, a restaurant's sign) and IMG_1392 (a power pole across the view).
  'faja-dos-padres': {
    title: ['Fajã dos Padres', 'Fajã dos Padres'],
    shots: [
      ['IMG_1315', 2.6, hook('Lá em baixo, ao pé desta falésia… 👇', 'Down there, at the foot of this cliff')],
      ['IMG_1503', 2.2, pin],
      ['IMG_1405', 2.6, cta('Já desceste à Fajã dos Padres? 👇', 'Have you been down to Fajã dos Padres?')],
    ],
  },

  // 5 Dec, the second set from the lead's new photos. A quiz: the valley with no name on it,
  // then the answer.
  'onde-e-isto-curral': {
    title: ['Sabes onde é isto?', 'Do you know where this is?'],
    shots: [
      ['IMG_0974', 3.0, hook('Sabes onde é isto?', 'Do you know where this is?')],
      ['IMG_0971', 2.6, cta('Curral das Freiras', 'Curral das Freiras')],
      ['IMG_0974', 2.4, cta('Acertaste? 👇', 'Did you get it?')],
    ],
  },

  // A drive, west to east, the stops numbered in the order you reach them.
  'costa-norte-de-carro': {
    title: ['Costa norte, de carro', 'The north coast by car'],
    shots: [
      ['IMG_6866', 2.4, hook('Costa norte, de carro: 4 paragens', 'The north coast by car: 4 stops')],
      ['IMG_2455', 1.9, item('1', 'Miradouro do Véu da Noiva', 'Véu da Noiva viewpoint')],
      ['IMG_3119', 1.9, item('2', 'São Vicente', 'São Vicente')],
      ['IMG_6892', 1.9, item('3', 'São Jorge', 'São Jorge')],
      ['IMG_6763', 2.0, item('4', 'Rocha do Navio', 'Rocha do Navio')],
      ['IMG_6866', 2.0, cta('Que paragem juntavas? 👇', 'Which stop would you add?')],
    ],
  },

  // The same coast at three hours, each the time the photo itself records.
  'canico-a-qualquer-hora': {
    title: ['Caniço, a qualquer hora', 'Caniço, any time of day'],
    shots: [
      ['IMG_1038', 2.6, hook('Caniço às 11h45 ☀️', 'Caniço at 11:45 am')],
      ['IMG_1011', 2.4, hook('19h15', '7:15 pm')],
      ['IMG_8779', 2.8, hook('20h26', '8:26 pm')],
      ['IMG_8784', 2.2, cta('A que horas preferes? 👇', 'Which time do you prefer?')],
    ],
  },

  // Clouds below the ridge, the one thing the photo shows plainly.
  'acima-das-nuvens': {
    title: ['Acima das nuvens', 'Above the clouds'],
    shots: [
      ['IMG_0802', 2.6, hook('Acima das nuvens', 'Above the clouds')],
      ...['IMG_0766', 'IMG_2651', 'IMG_0794'].map((p) => [p, 1.8, pin]),
      ['IMG_0802', 2.2, cta('Já subiste ao Areeiro? 👇', 'Have you been up Pico do Areeiro?')],
    ],
  },

  'costa-oeste': {
    title: ['A costa oeste', 'The west coast'],
    shots: [
      ['IMG_6158', 2.6, hook('A costa oeste tem outras cores', 'The west coast has other colours')],
      ...['IMG_9983', 'IMG_9890', 'IMG_6309'].map((p) => [p, 1.8, pin]),
      ['IMG_6158', 2.2, cta('Já foste à costa oeste? 👇', 'Have you been to the west coast?')],
    ],
  },

  'sao-jorge': {
    title: ['São Jorge', 'São Jorge'],
    shots: [
      ['IMG_6890', 2.6, hook('Já paraste em São Jorge?', 'Have you stopped at São Jorge?')],
      ...['IMG_6894', 'IMG_6887'].map((p) => [p, 2.0, pin]),
      ['IMG_6890', 2.2, cta('Guarda para a próxima volta 📌', 'Save it for your next drive')],
    ],
  },

  // 5 Dec evening, the 21:00 week from Mon 21 Dec, from photos not used before. The lead found the
  // serif "Conduzir na Madeira" too serious; this one says the same things the relaxed way, in
  // the boxed format, and replaces it on Tue 22 Dec at 13:00.
  'conduzir-na-madeira': {
    title: ['Conduzir na Madeira', 'Driving in Madeira'],
    shots: [
      ['IMG_3119', 2.8, hook('Conduzir na Madeira: o guia descontraído 🚗', 'Driving in Madeira: the relaxed guide')],
      ['IMG_6866', 2.5, item('1', 'O GPS diz 20 minutos. As vistas dizem uma hora 😅', 'The GPS says 20 minutes. The views say an hour')],
      ['IMG_2455', 2.5, item('2', 'Vês um miradouro? Para. Ninguém tem pressa ☕', 'See a viewpoint? Stop. Nobody is in a hurry')],
      ['IMG_1208', 2.5, item('3', 'A descer, mudança baixa. Os travões agradecem 🙏', 'Downhill, low gear. Your brakes will thank you')],
      ['IMG_0771', 2.5, item('4', 'Nevoeiro na serra? Faz parte do passeio 😌', 'Fog in the mountains? Part of the ride')],
      ['IMG_1219', 2.2, cta('Guarda para a viagem 📌', 'Save it for your trip')],
    ],
  },

  'parque-tematico-santana': {
    title: ['Parque Temático, Santana', 'Santana theme park'],
    shots: [
      ['IMG_2719', 2.8, hook('Um lago com barcos a remos. Em Santana 🛶', 'A lake with rowing boats. In Santana')],
      ['IMG_2762', 2.3, hook('Os peixes vêm dizer olá 🐟', 'The fish come to say hello')],
      ['IMG_2775', 2.3, hook('E um pavão a passear 🦚', 'And a peacock out for a walk')],
      ['IMG_2719', 2.2, cta('Já conhecias? 👇', 'Did you know it?')],
    ],
  },

  // The radar dome on the summit; the sign on it says whose it is, the caption says what it is.
  'bola-do-areeiro': {
    title: ['A bola do Areeiro', 'The ball on Pico do Areeiro'],
    shots: [
      ['IMG_0764', 3.0, hook('No topo do Areeiro há uma bola gigante 👀', 'On top of Pico do Areeiro there is a giant ball')],
      ['IMG_0771', 2.6, hook('E mesmo ao lado, isto 👇', 'And right next to it, this')],
      ['IMG_0764', 2.2, cta('Sabias o que era? 👇', 'Did you know what it is?')],
    ],
  },

  'praias-de-calhau': {
    title: ['Praias de calhau', 'Pebble beaches'],
    shots: [
      ['IMG_2532', 2.8, hook('Na Madeira, a praia é assim 🪨', 'In Madeira, a beach looks like this')],
      ['IMG_6044', 1.9, pin],
      ['IMG_2830', 1.9, pin],
      ['IMG_5883', 2.4, hook('E sim, também há areia ⛱️', 'And yes, there is sand too')],
      ['IMG_2532', 2.2, cta('Calhau ou areia? 👇', 'Pebbles or sand?')],
    ],
  },

  'machico-de-cima-ou-de-baixo': {
    title: ['Machico: de cima ou de baixo?', 'Machico: from above or below?'],
    shots: [
      ['IMG_9804|IMG_5883', 2.8, { kind: 'split', pt: 'Machico: de cima ou cá em baixo?', en: 'Machico: from above or down below?' }],
      ['IMG_9804', 2.2, pin],
      ['IMG_5883', 2.2, pin],
      ['IMG_9858', 2.2, cta('De cima ou de baixo? 👇', 'Above or below?')],
    ],
  },

  // The same view a month apart, the dates the photos record.
  'ponta-do-rosto-dois-dias': {
    title: ['Ponta do Rosto: outubro ou novembro?', 'Ponta do Rosto: October or November?'],
    shots: [
      ['IMG_3306|IMG_5906', 2.8, { kind: 'split', pt: 'Ponta do Rosto: outubro ou novembro?', en: 'Ponta do Rosto: October or November?', a: '18 de outubro', b: '21 de novembro' }],
      ['IMG_3306', 2.2, pin],
      ['IMG_5906', 2.2, pin],
      ['IMG_5906', 2.2, cta('Qual escolhes? 👇', 'Which one would you pick?')],
    ],
  },

  // The 21:00 week from Mon 28 Dec (5 Dec, late), from the last untouched photos and older ones in
  // new company.
  'levada-do-rei-agua-ou-vista': {
    title: ['Levada do Rei: a água ou a vista?', 'Levada do Rei: the water or the view?'],
    shots: [
      ['IMG_2340|IMG_7608', 2.8, { kind: 'split', pt: 'Levada do Rei: a água ou a vista?', en: 'Levada do Rei: the water or the view?', a: 'A levada', b: 'A vista' }],
      ['IMG_2340', 2.2, pin],
      ['IMG_7608', 2.2, pin],
      ['IMG_7608', 2.2, cta('A água ou a vista? 👇', 'The water or the view?')],
    ],
  },

  'um-dia-no-monte': {
    title: ['Um dia no Monte', 'A day in Monte'],
    shots: [
      ['IMG_2842', 2.6, hook('Um dia no Monte 🌿', 'A day in Monte')],
      ['IMG_7548', 2.3, item('1', 'Sobe de teleférico 🚡', 'Go up by cable car')],
      ['IMG_7514', 2.0, item('2', 'Desce de carro de cesto 😄', 'Come down by toboggan'), 0],
      ['IMG_1136', 2.3, item('3', 'E pelo meio, flamingos 🦩', 'And flamingos along the way')],
      ['IMG_2842', 2.2, cta('Já fizeste as três? 👇', 'Have you done all three?')],
    ],
  },

  'em-2027-na-madeira': {
    title: ['Em 2027, na Madeira', 'In 2027, in Madeira'],
    shots: [
      ['IMG_2665', 2.6, hook('Em 2027, na Madeira: 5 coisas para fazer ✨', 'In 2027, in Madeira: 5 things to do')],
      ['IMG_2660', 2.0, item('1', 'Subir ao Pico do Areeiro', 'Climb Pico do Areeiro')],
      ['IMG_3270', 2.0, item('2', 'Ver o Fanal no nevoeiro', 'See Fanal in the fog')],
      ['IMG_4032', 2.0, item('3', 'Ir até ao fim da Ponta de São Lourenço', 'Walk to the end of Ponta de São Lourenço')],
      ['IMG_2785', 2.0, item('4', 'Nadar no Porto Moniz', 'Swim at Porto Moniz')],
      ['IMG_0134', 2.0, item('5', 'Atravessar para o Porto Santo', 'Cross over to Porto Santo')],
      ['IMG_2665', 2.2, cta('Qual fazes primeiro? 👇', 'Which one first?')],
    ],
  },

  'serra-ou-mar': {
    title: ['Sábado: serra ou mar?', 'Saturday: mountains or sea?'],
    shots: [
      ['IMG_0766|IMG_6023', 2.8, { kind: 'split', pt: 'Sábado: serra ou mar?', en: 'Saturday: mountains or sea?' }],
      ['IMG_0766', 2.2, pin],
      ['IMG_6023', 2.2, pin],
      ['IMG_0766', 2.2, cta('Serra ou mar? 👇', 'Mountains or sea?')],
    ],
  },

  // The 21:00 week from Mon 4 Jan (6 Dec), from the clips the lead added that morning. Each video
  // shot's last number is where in the clip it starts.
  'fogo-de-ano-novo': {
    title: ['Passagem de ano no Funchal', 'New Year in Funchal'],
    shots: [
      ['IMG_7290', 3.2, hook('Meia-noite no Funchal 🎆', 'Midnight in Funchal'), 0.3],
      ['IMG_7290', 3.0, pin, 3.5],
      ['IMG_7290', 2.6, cta('Estiveste lá? 👇', 'Were you there?'), 6.5],
    ],
  },

  // The halves share one start; the plane only shows in the Facho clip from about 14 s, so the
  // split opens on the window and the bay, and the pins carry the landing.
  'aterrar-ou-ver-aterrar': {
    title: ['Aterrar ou ver aterrar?', 'Landing or watching the landings?'],
    shots: [
      ['IMG_7166|IMG_9813', 2.8, { kind: 'split', pt: 'Aterrar ou ver aterrar?', en: 'Landing or watching the landings?', a: 'Da janela', b: 'Do Pico do Facho' }, 1.5],
      ['IMG_7166', 4.8, pin, 2.4],
      ['IMG_9813', 5.2, pin, 14.6],
      ['IMG_9813', 2.2, cta('Janela ou miradouro? 👇', 'Window or viewpoint?'), 19.8],
    ],
  },

  'navio-em-machico': {
    title: ['Um navio em Machico', 'A ship in Machico'],
    shots: [
      ['IMG_1447', 3.2, hook('Um navio à antiga na baía de Machico ⛵', 'An old-style ship in Machico bay'), 0],
      ['IMG_1447', 3.4, pin, 3.2],
      ['IMG_1447', 3.0, cta('Já tinhas visto? 👇', 'Had you seen it?'), 6.8],
    ],
  },

  'agua-doce-ou-salgada': {
    title: ['Água doce ou salgada?', 'Fresh water or salt water?'],
    shots: [
      ['IMG_2280|IMG_2563', 2.8, { kind: 'split', pt: 'Água doce ou água salgada?', en: 'Fresh water or salt water?', a: 'A levada', b: 'O mar' }, 0],
      ['IMG_2280', 3.0, pin, 3.0],
      ['IMG_2563', 2.6, pin, 3.0],
      ['IMG_2280', 2.2, cta('Doce ou salgada? 👇', 'Fresh or salt?'), 5.7],
    ],
  },

  // Full frame, as the lead asked (6 Dec): the two on the shore are far-off figures. It stops at
  // 6.8 s, because from about 7.5 s they run towards the camera and their faces show.
  'bruma-no-seixal': {
    title: ['Bruma no Seixal', 'Mist at Seixal'],
    shots: [
      ['IMG_7857', 2.6, hook('Seixal, num dia de janeiro ☀️', 'Seixal, one January day'), 0],
      ['IMG_7857', 2.2, hook('A luz a atravessar a bruma ✨', 'Light coming through the mist'), 2.6],
      ['IMG_7857', 2.0, cta('Já foste ao Seixal? 👇', 'Have you been to Seixal?'), 4.8],
    ],
  },

  'camara-de-lobos-ou-porto-moniz': {
    title: ['Sábado: Câmara de Lobos ou Porto Moniz?', 'Saturday: Câmara de Lobos or Porto Moniz?'],
    shots: [
      ['IMG_3316|IMG_2785', 2.8, { kind: 'split', pt: 'Sábado: Câmara de Lobos ou Porto Moniz?', en: 'Saturday: Câmara de Lobos or Porto Moniz?' }],
      ['IMG_3316', 2.2, pin],
      ['IMG_2785', 2.2, pin],
      ['IMG_3316', 2.2, cta('Sul ou norte? 👇', 'South or north?')],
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

// The English line is left out when it would only repeat the Portuguese, as with a place name (5 Dec).
const enLine = (o) => (o.en && o.en !== o.pt ? `<br><span class="tk en">${o.en}</span>` : '');

const overlay = (o, photo) => {
  if (o.kind === 'none') return '';
  if (o.kind === 'hook') return `<div class="hook"><span class="tk big">${o.pt}</span>${enLine(o)}</div>`;
  if (o.kind === 'item') return `<div class="item"><span class="num">${o.n}</span><div><span class="tk">${o.pt}</span>${enLine(o)}</div></div>${pinHtml(photo)}`;
  if (o.kind === 'cta') return `<div class="hook low"><span class="tk big">${o.pt}</span>${enLine(o)}</div>`;
  if (o.kind === 'pin') return pinHtml(photo);
  if (o.kind === 'split') {
    const [a, b] = photo.split('|');
    return `${o.pt ? `<div class="item"><div><span class="tk">${o.pt}</span><br><span class="tk en">${o.en}</span></div></div>` : ''}
      <div class="or">ou<small>or</small></div>
      <div class="pin" style="top:${o.pt ? 780 : 700}px">${PIN_SVG}<span>${o.a ?? label(a)[0]}</span></div>
      <div class="pin" style="top:1380px">${PIN_SVG}<span>${o.b ?? label(b)[0]}</span></div>`;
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
