/**
 * The place pages of bruma.lol, one per kind of place and language:
 * levadas, viewpoints, beaches, villages and landmarks, in English, Portuguese and German.
 *
 *     node tools/build-site-places.mjs      (build-site.mjs runs it too)
 *
 * Why they exist (marketing/archive/downloads-plan-2026-12-09.md §7): the lead spends no money on
 * marketing, and people planning a trip search for "Levada do Furado distance" or "miradouros
 * Madeira". These pages answer from the app's own content, so they never list a place the
 * passport lacks and they move when content/pois.json does.
 *
 * Rules, as for every page of the site and every piece of marketing (marketing/BRAND.md):
 *  - no count of places anywhere (D-114): the list is the list, never "18 levadas";
 *  - nothing the app does not do: it gives no directions, the map needs a connection;
 *  - no dash characters (build-site.mjs fails on one).
 * The map is drawn from content/levadas.json and content/regions.json, simplified. It shows the
 * main island only (the Desertas sit inside Santa Cruz's polygon and would shrink it); Porto
 * Santo's places are listed under their own heading.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const site = path.join(root, 'site');
const read = (f) => JSON.parse(readFileSync(path.join(root, 'content', f), 'utf8'));

function findPlaces(obj) {
  // pois.json nests its places; find the array whose items have a category.
  const stack = [obj];
  while (stack.length) {
    const o = stack.pop();
    if (Array.isArray(o) && o.length && o[0] && typeof o[0] === 'object' && 'category' in o[0]) return o;
    if (o && typeof o === 'object') stack.push(...Object.values(o));
  }
  throw new Error('no places found in content/pois.json');
}
const allPlaces = findPlaces(read('pois.json'));

const regions = read('regions.json').features;
const regionName = Object.fromEntries(regions.map((f) => [f.properties.id, f.properties.name]));
const regionIsland = Object.fromEntries(regions.map((f) => [f.properties.id, f.properties.islandId]));
const madeiraRegions = regions.filter((f) => f.properties.islandId === 'ilha-da-madeira');
const lines = read('levadas.json').features;
const LANGS = ['en', 'pt', 'de'];

// ---------------------------------------------------------------- text

const FIRST_FREE = {
  en: 'Your first five stamps are free.',
  pt: 'Os primeiros cinco carimbos são grátis.',
  de: 'Die ersten fünf Stempel sind kostenlos.',
};
const REACH = {
  en: 'Reach one with Bruma recording and its stamp is yours, and every road you took to get there is drawn on your own map.',
  pt: 'Chega lá com o Bruma a gravar e o carimbo é teu, e cada estrada que fizeste até lá fica desenhada no teu mapa.',
  de: 'Erreichen Sie einen Ort, während Bruma aufzeichnet, und sein Stempel gehört Ihnen, mit jeder Straße dorthin auf Ihrer eigenen Karte.',
};

// slug per language: the levada pages keep the addresses they went live with on 9 Dec.
const KINDS = {
  levada: {
    slug: { en: 'levadas', pt: 'levadas-pt', de: 'levadas-de' },
    nav: { en: 'Levada walks', pt: 'Levadas', de: 'Levadas' },
    title: {
      en: 'Levada walks in Madeira: distance, time and difficulty',
      pt: 'Levadas da Madeira: distância, tempo e dificuldade',
      de: 'Levadawanderungen auf Madeira: Länge, Zeit und Schwierigkeit',
    },
    desc: {
      en: 'The levadas in Bruma’s passport, with their official route number, distance, walking time and difficulty. Walk one and it is drawn on your own map.',
      pt: 'As levadas do passaporte do Bruma, com o número oficial do percurso, a distância, o tempo e a dificuldade. Percorre uma e fica desenhada no teu mapa.',
      de: 'Die Levadas in Brumas Pass, mit offizieller Wegnummer, Länge, Gehzeit und Schwierigkeit. Wer eine geht, sieht sie auf der eigenen Karte.',
    },
    h1: { en: 'Levada walks in Madeira', pt: 'Levadas da Madeira', de: 'Levadawanderungen auf Madeira' },
    intro: {
      en: 'The levadas in Bruma’s passport, with the official route number, distance, time and difficulty where the walk has one. Walk one with Bruma recording and it is drawn on your own map, and its stamp is yours. Your first levada is free.',
      pt: 'As levadas do passaporte do Bruma, com o número oficial do percurso, a distância, o tempo e a dificuldade quando o percurso os tem. Percorre uma com o Bruma a gravar e fica desenhada no teu mapa, e o carimbo é teu. A primeira levada é grátis.',
      de: 'Die Levadas in Brumas Pass, mit offizieller Wegnummer, Länge, Gehzeit und Schwierigkeit, wo der Weg sie hat. Gehen Sie eine, während Bruma aufzeichnet, und sie erscheint auf Ihrer eigenen Karte, mit ihrem Stempel. Die erste Levada ist kostenlos.',
    },
    note: {
      en: 'Trails close after storms and rockfalls. Check that a walk is open before you go. Bruma does not give directions: it records where you went.',
      pt: 'Os percursos fecham depois de temporais e derrocadas. Confirma que está aberto antes de ir. O Bruma não dá direções: grava por onde andaste.',
      de: 'Nach Unwettern und Steinschlag werden Wege gesperrt. Prüfen Sie vor dem Aufbruch, ob der Weg offen ist. Bruma gibt keine Wegbeschreibung: es zeichnet auf, wo Sie waren.',
    },
    cta: {
      en: 'Every levada you walk, drawn on your map. Free on Google Play, for Android.',
      pt: 'Cada levada que fazes, desenhada no teu mapa. Grátis no Google Play, para Android.',
      de: 'Jede Levada, die Sie gehen, auf Ihrer Karte. Kostenlos bei Google Play, für Android.',
    },
  },
  viewpoint: {
    slug: { en: 'viewpoints', pt: 'miradouros', de: 'aussichtspunkte' },
    nav: { en: 'Viewpoints', pt: 'Miradouros', de: 'Aussichtspunkte' },
    title: {
      en: 'Viewpoints in Madeira and Porto Santo worth the drive',
      pt: 'Miradouros da Madeira e do Porto Santo que valem a viagem',
      de: 'Aussichtspunkte auf Madeira und Porto Santo, die den Weg lohnen',
    },
    desc: {
      en: 'The viewpoints in Bruma’s passport, from the peaks to the sea cliffs, each with one line on why it is worth going.',
      pt: 'Os miradouros do passaporte do Bruma, dos picos às falésias, cada um com uma linha sobre porque vale a pena.',
      de: 'Die Aussichtspunkte in Brumas Pass, von den Gipfeln bis zu den Klippen, jeder mit einer Zeile, warum er sich lohnt.',
    },
    h1: { en: 'Viewpoints in Madeira', pt: 'Miradouros da Madeira', de: 'Aussichtspunkte auf Madeira' },
  },
  beach: {
    slug: { en: 'beaches', pt: 'praias', de: 'straende' },
    nav: { en: 'Beaches', pt: 'Praias', de: 'Strände' },
    title: {
      en: 'Beaches in Madeira and Porto Santo',
      pt: 'Praias da Madeira e do Porto Santo',
      de: 'Strände auf Madeira und Porto Santo',
    },
    desc: {
      en: 'The beaches in Bruma’s passport, pebble, black sand and Porto Santo’s golden one, each with one line on why it is worth going.',
      pt: 'As praias do passaporte do Bruma, de calhau, de areia preta e a dourada do Porto Santo, cada uma com uma linha sobre porque vale a pena.',
      de: 'Die Strände in Brumas Pass, Kiesel, schwarzer Sand und der goldene von Porto Santo, jeder mit einer Zeile, warum er sich lohnt.',
    },
    h1: { en: 'Beaches in Madeira and Porto Santo', pt: 'Praias da Madeira e do Porto Santo', de: 'Strände auf Madeira und Porto Santo' },
  },
  village: {
    slug: { en: 'villages', pt: 'aldeias', de: 'doerfer' },
    nav: { en: 'Villages', pt: 'Freguesias e vilas', de: 'Dörfer' },
    title: {
      en: 'Villages in Madeira worth a stop',
      pt: 'Vilas e freguesias da Madeira que valem uma paragem',
      de: 'Dörfer auf Madeira, die einen Halt lohnen',
    },
    desc: {
      en: 'The villages in Bruma’s passport, from the north coast to the fishing villages of the south west, each with one line on why it is worth a stop.',
      pt: 'As vilas e freguesias do passaporte do Bruma, da costa norte às vilas piscatórias do sudoeste, cada uma com uma linha sobre porque vale a paragem.',
      de: 'Die Dörfer in Brumas Pass, von der Nordküste bis zu den Fischerdörfern im Südwesten, jedes mit einer Zeile, warum es einen Halt lohnt.',
    },
    h1: { en: 'Villages in Madeira', pt: 'Vilas e freguesias da Madeira', de: 'Dörfer auf Madeira' },
  },
  landmark: {
    slug: { en: 'landmarks', pt: 'lugares', de: 'sehenswuerdigkeiten' },
    nav: { en: 'Landmarks', pt: 'Lugares', de: 'Sehenswürdigkeiten' },
    title: {
      en: 'Landmarks in Madeira and Porto Santo',
      pt: 'Lugares a não perder na Madeira e no Porto Santo',
      de: 'Sehenswürdigkeiten auf Madeira und Porto Santo',
    },
    desc: {
      en: 'The landmarks in Bruma’s passport, gardens, forts, lava caves and more, each with one line on why it is worth going.',
      pt: 'Os lugares do passaporte do Bruma, jardins, fortes, grutas de lava e mais, cada um com uma linha sobre porque vale a pena.',
      de: 'Die Sehenswürdigkeiten in Brumas Pass, Gärten, Festungen, Lavahöhlen und mehr, jede mit einer Zeile, warum sie sich lohnt.',
    },
    h1: { en: 'Landmarks in Madeira', pt: 'Lugares a não perder na Madeira', de: 'Sehenswürdigkeiten auf Madeira' },
  },
};
for (const [kind, k] of Object.entries(KINDS)) {
  if (kind === 'levada') continue;
  k.intro = Object.fromEntries(LANGS.map((l) => [l, `${k.desc[l]} ${REACH[l]} ${FIRST_FREE[l]}`]));
  k.note = {
    en: 'Bruma does not give directions: it records where you went. The map needs a connection; recording does not.',
    pt: 'O Bruma não dá direções: grava por onde andaste. O mapa precisa de rede; a gravação não.',
    de: 'Bruma gibt keine Wegbeschreibung: es zeichnet auf, wo Sie waren. Die Karte braucht Netz, die Aufzeichnung nicht.',
  };
  k.cta = {
    en: 'Every road you take, on your map, and a stamp for each place. Free on Google Play, for Android.',
    pt: 'Cada caminho que fazes, no teu mapa, e um carimbo em cada sítio. Grátis no Google Play, para Android.',
    de: 'Jede Straße, die Sie fahren, auf Ihrer Karte, und ein Stempel für jeden Ort. Kostenlos bei Google Play, für Android.',
  };
}

const UI = {
  en: { oneWay: 'one way', there: 'there and back', each: 'each way', easy: 'easy', moderate: 'moderate', difficult: 'difficult', h: 'h', home: 'What is Bruma?', more: 'More places', ps: 'Porto Santo', mapAlt: 'A map of Madeira with the places on this page in orange', langName: 'In English' },
  pt: { oneWay: 'só ida', there: 'ida e volta', each: 'cada sentido', easy: 'fácil', moderate: 'moderado', difficult: 'difícil', h: 'h', home: 'O que é o Bruma?', more: 'Mais sítios', ps: 'Porto Santo', mapAlt: 'Mapa da Madeira com os sítios desta página a laranja', langName: 'Em português' },
  de: { oneWay: 'einfach', there: 'hin und zurück', each: 'pro Richtung', easy: 'leicht', moderate: 'mittel', difficult: 'schwer', h: 'Std.', home: 'Was ist Bruma?', more: 'Weitere Orte', ps: 'Porto Santo', mapAlt: 'Karte von Madeira mit den Orten dieser Seite in Orange', langName: 'Auf Deutsch' },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (n, l) => (l === 'en' ? String(n) : String(n).replace('.', ','));
const pageUrl = (kind, l) => `https://bruma.lol/${KINDS[kind].slug[l]}`;
function duration(min, u) {
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} ${u.h} ${String(m).padStart(2, '0')}` : `${h} ${u.h}`;
}
function facts(p, l) {
  const u = UI[l], w = p.walk;
  if (!w) return '';
  const bits = [];
  if (w.route) bits.push(esc(w.route));
  if (w.km) bits.push(w.returnKm ? `${num(w.km, l)} km ${u.each}, ${num(w.returnKm, l)} km ${u.there}` : `${num(w.km, l)} km ${u.oneWay}`);
  if (w.minutes) bits.push(duration(w.minutes, u));
  if (w.difficulty && u[w.difficulty]) bits.push(u[w.difficulty]);
  return bits.join(' · ');
}
function pr(p) { const m = /PR(\d+(?:\.\d+)?)/.exec(p.walk?.route ?? ''); return m ? Number(m[1]) : 999; }

// ---------------------------------------------------------------- map

const W = 720, H = 340, PAD = 12;
function rings(g) {
  if (g.type === 'Polygon') return g.coordinates;
  if (g.type === 'MultiPolygon') return g.coordinates.flat();
  if (g.type === 'LineString') return [g.coordinates];
  if (g.type === 'MultiLineString') return g.coordinates;
  return [];
}
const mainRing = (r) => r.reduce((a, c) => a + c[0], 0) / r.length < -16.64;
const islandRings = madeiraRegions.flatMap((f) => rings(f.geometry)).filter(mainRing);
const allCoords = islandRings.flat();
const lons = allCoords.map((c) => c[0]), lats = allCoords.map((c) => c[1]);
const [minLon, maxLon, minLat, maxLat] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
const kx = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
const scale = Math.min((W - 2 * PAD) / ((maxLon - minLon) * kx), (H - 2 * PAD) / (maxLat - minLat));
const proj = ([lon, lat]) => [PAD + (lon - minLon) * kx * scale, H - PAD - (lat - minLat) * scale];
function pathOf(coords, close) {
  let d = '', last = null;
  for (const c of coords) {
    const [x, y] = proj(c);
    if (last && Math.hypot(x - last[0], y - last[1]) < 1.2) continue; // simplify to ~1 px
    d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    last = [x, y];
  }
  return close ? d + 'Z' : d;
}
const islandPath = islandRings.map((r) => pathOf(r, true)).join('');
function mapSvg(kind, places, alt) {
  let marks;
  if (kind === 'levada') {
    const wanted = new Set(places.map((p) => p.id));
    marks = `<path d="${lines.filter((f) => wanted.has(f.properties.placeId)).flatMap((f) => rings(f.geometry)).map((r) => pathOf(r, false)).join('')}" fill="none" stroke="#FF9A3C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else {
    marks = places.map((p) => {
      const g = p.geofences?.[0];
      if (!g) return '';
      const [x, y] = proj([g.lon, g.lat]);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="#FF9A3C" stroke="var(--bg)" stroke-width="2"><title>${esc(p.name)}</title></circle>`;
    }).join('');
  }
  return `<svg class="place-map" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(alt)}">
  <path d="${islandPath}" fill="var(--card)" stroke="var(--muted)" stroke-width="0.6" stroke-opacity="0.5"/>
  ${marks}
</svg>`;
}

// ---------------------------------------------------------------- page

const PLAY = 'https://play.google.com/store/apps/details?id=com.proa.madeira';
const playButton = readFileSync(path.join(site, 'index.html'), 'utf8')
  .match(/<a class="store"[\s\S]*?<\/a>/)[0].replace(/href="[^"]*"/, `href="${PLAY}"`);

function item(p, l) {
  const f = p.category === 'levada' ? facts(p, l) : '';
  return `    <li>
      <h3>${esc(p.name)}</h3>
      <p class="where">${esc(regionName[p.regionId] ?? '')}${f ? ` · ${f}` : ''}</p>
      <p>${esc((p.why && (p.why[l] ?? p.why.en)) ?? '')}</p>
    </li>`;
}

const written = [];
for (const [kind, k] of Object.entries(KINDS)) {
  const places = allPlaces
    .filter((p) => p.category === kind)
    .sort((a, b) => pr(a) - pr(b) || a.name.localeCompare(b.name, 'pt'));
  if (!places.length) continue;
  const onMadeira = places.filter((p) => regionIsland[p.regionId] !== 'porto-santo');
  const onPortoSanto = places.filter((p) => regionIsland[p.regionId] === 'porto-santo');

  for (const l of LANGS) {
    const u = UI[l];
    const nav = Object.entries(KINDS)
      .filter(([other]) => other !== kind)
      .map(([other, o]) => `<a href="/${o.slug[l]}">${esc(o.nav[l])}</a>`).join(' · ');
    const langs = LANGS.filter((x) => x !== l).map((x) => `<a href="/${k.slug[x]}" hreflang="${x}">${esc(UI[x].langName)}</a>`).join('');
    const html = `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(k.title[l])} | Bruma</title>
<meta name="description" content="${esc(k.desc[l])}">
<link rel="canonical" href="${pageUrl(kind, l)}">
${LANGS.map((x) => `<link rel="alternate" hreflang="${x}" href="${pageUrl(kind, x)}">`).join('\n')}
<meta property="og:type" content="article">
<meta property="og:url" content="${pageUrl(kind, l)}">
<meta property="og:title" content="${esc(k.title[l])}">
<meta property="og:description" content="${esc(k.desc[l])}">
<meta property="og:image" content="https://bruma.lol/icon.png">
<link rel="stylesheet" href="style.css">
<link rel="icon" href="icon.png">
<script>window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };</script>
<script defer src="/_vercel/insights/script.js"></script>
<style>
  .place-map { width: 100%; height: auto; margin: 8px 0 4px; }
  .places { list-style: none; padding: 0; margin: 0; }
  .places li { padding: 18px 0; border-top: 1px solid var(--line); }
  .places h3 { margin: 0 0 2px; font-size: 18px; }
  .places .where { margin: 0 0 6px; color: var(--muted); font-size: 15px; }
  .places p { margin: 0; }
  .note { color: var(--muted); font-size: 15px; }
  .cta { margin: 40px 0 8px; padding: 20px; border-radius: 14px; background: var(--card); }
  .cta p { margin: 0 0 14px; }
  .langs a { margin-right: 14px; }
</style>
</head>
<body>
<!-- GENERATED by tools/build-site-places.mjs from content/. Do not edit. -->
<main>
  <header>
    <h1>${esc(k.h1[l])}</h1>
    <p class="intro">${esc(k.intro[l])}</p>
    <div class="stores">${playButton}</div>
  </header>
  ${mapSvg(kind, onMadeira, u.mapAlt)}
  <p class="note">${esc(k.note[l])}</p>
  <ul class="places">
${onMadeira.map((p) => item(p, l)).join('\n')}
  </ul>${onPortoSanto.length ? `
  <h2>${esc(u.ps)}</h2>
  <ul class="places">
${onPortoSanto.map((p) => item(p, l)).join('\n')}
  </ul>` : ''}
  <div class="cta">
    <p>${esc(k.cta[l])}</p>
    <div class="stores">${playButton}</div>
  </div>
  <p>${esc(u.more)}: ${nav}</p>
  <p class="langs">${langs}</p>
  <a class="back" href="/">${esc(u.home)}</a>
</main>
<footer>
  <span>&copy; 2026 Bruma</span>
  <a href="/">Home</a>
  <a href="privacy">Privacy</a>
</footer>
</body>
</html>
`;
    writeFileSync(path.join(site, `${k.slug[l]}.html`), html, 'utf8');
    written.push(k.slug[l]);
  }
}

// A sitemap, so search engines find the pages without waiting for a link.
const pages = ['', ...written, 'privacy'];
writeFileSync(path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>https://bruma.lol/${p}</loc></url>`).join('\n')}\n</urlset>\n`, 'utf8');
writeFileSync(path.join(site, 'robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /get\nSitemap: https://bruma.lol/sitemap.xml\n', 'utf8');

console.log(`site: ${written.length} place pages (${written.join(', ')}); sitemap.xml, robots.txt`);
