/**
 * The levada pages of bruma.lol: /levadas (English), /levadas-pt, /levadas-de.
 *
 *     node tools/build-site-levadas.mjs      (build-site.mjs runs it too)
 *
 * Why they exist (marketing/downloads-plan-2026-12-09.md): people planning a trip search for
 * "Levada do Furado distance" or "levada walks Madeira", and the site had one page that answered
 * none of that. These pages answer it from the app's own content, so they can never claim a
 * levada the passport does not have, and they move when content/pois.json does.
 *
 * Rules, as for every page of the site and every piece of marketing (marketing/BRAND.md):
 *  - no count of places or levadas anywhere (D-114): the list is the list, never "18 levadas";
 *  - nothing the app does not do: it gives no directions, the map needs a connection;
 *  - no dash characters (build-site.mjs fails on one).
 * The map is drawn from content/levadas.json and content/regions.json, simplified.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const site = path.join(root, 'site');
const read = (f) => JSON.parse(readFileSync(path.join(root, 'content', f), 'utf8'));

const pois = read('pois.json');
const allPlaces = findPlaces(pois);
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

const regions = read('regions.json').features;
const regionName = Object.fromEntries(regions.map((f) => [f.properties.id, f.properties.name]));
const madeiraRegions = regions.filter((f) => f.properties.islandId === 'ilha-da-madeira');
const lines = read('levadas.json').features;

const levadas = allPlaces
  .filter((p) => p.category === 'levada')
  // The waymarked walks (a PR number, a distance) first: they are what people search for.
  .sort((a, b) => pr(a) - pr(b) || a.name.localeCompare(b.name, 'pt'));
function pr(p) { const m = /PR(\d+(?:\.\d+)?)/.exec(p.walk?.route ?? ''); return m ? Number(m[1]) : 999; }

// ---------------------------------------------------------------- text

const T = {
  en: {
    file: 'levadas.html', lang: 'en',
    title: 'Levada walks in Madeira: distance, time and difficulty',
    desc: 'The levadas in Bruma’s passport, with their official route number, distance, walking time and difficulty. Walk one and it is drawn on your own map.',
    h1: 'Levada walks in Madeira',
    intro: 'The levadas in Bruma’s passport, with the official route number, distance, time and difficulty where the walk has one. Walk one with Bruma recording and it is drawn on your own map, and its stamp is yours. Your first levada is free.',
    mapAlt: 'A map of Madeira with the levadas below drawn in orange',
    check: 'Trails close after storms and rockfalls. Check that a walk is open before you go. Bruma does not give directions: it records where you went.',
    oneWay: 'one way', there: 'there and back', each: 'each way',
    easy: 'easy', moderate: 'moderate', difficult: 'difficult',
    h: 'h', cta: 'Every levada you walk, drawn on your map. Free on Google Play, for Android.',
    home: 'What is Bruma?', other: 'Também em português', other2: 'Auch auf Deutsch',
  },
  pt: {
    file: 'levadas-pt.html', lang: 'pt',
    title: 'Levadas da Madeira: distância, tempo e dificuldade',
    desc: 'As levadas do passaporte do Bruma, com o número oficial do percurso, a distância, o tempo e a dificuldade. Percorre uma e fica desenhada no teu mapa.',
    h1: 'Levadas da Madeira',
    intro: 'As levadas do passaporte do Bruma, com o número oficial do percurso, a distância, o tempo e a dificuldade quando o percurso os tem. Percorre uma com o Bruma a gravar e fica desenhada no teu mapa, e o carimbo é teu. A primeira levada é grátis.',
    mapAlt: 'Mapa da Madeira com as levadas desta página desenhadas a laranja',
    check: 'Os percursos fecham depois de temporais e derrocadas. Confirma que está aberto antes de ir. O Bruma não dá direções: grava por onde andaste.',
    oneWay: 'só ida', there: 'ida e volta', each: 'cada sentido',
    easy: 'fácil', moderate: 'moderado', difficult: 'difícil',
    h: 'h', cta: 'Cada levada que fazes, desenhada no teu mapa. Grátis no Google Play, para Android.',
    home: 'O que é o Bruma?', other: 'In English', other2: 'Auch auf Deutsch',
  },
  de: {
    file: 'levadas-de.html', lang: 'de',
    title: 'Levadawanderungen auf Madeira: Länge, Zeit und Schwierigkeit',
    desc: 'Die Levadas in Brumas Pass, mit offizieller Wegnummer, Länge, Gehzeit und Schwierigkeit. Wer eine geht, sieht sie auf der eigenen Karte.',
    h1: 'Levadawanderungen auf Madeira',
    intro: 'Die Levadas in Brumas Pass, mit offizieller Wegnummer, Länge, Gehzeit und Schwierigkeit, wo der Weg sie hat. Gehen Sie eine, während Bruma aufzeichnet, und sie erscheint auf Ihrer eigenen Karte, mit ihrem Stempel. Die erste Levada ist kostenlos.',
    mapAlt: 'Karte von Madeira mit den Levadas dieser Seite in Orange',
    check: 'Nach Unwettern und Steinschlag werden Wege gesperrt. Prüfen Sie vor dem Aufbruch, ob der Weg offen ist. Bruma gibt keine Wegbeschreibung: es zeichnet auf, wo Sie waren.',
    oneWay: 'einfach', there: 'hin und zurück', each: 'pro Richtung',
    easy: 'leicht', moderate: 'mittel', difficult: 'schwer',
    h: 'Std.', cta: 'Jede Levada, die Sie gehen, auf Ihrer Karte. Kostenlos bei Google Play, für Android.',
    home: 'Was ist Bruma?', other: 'In English', other2: 'Também em português',
  },
};
const others = { en: ['pt', 'de'], pt: ['en', 'de'], de: ['en', 'pt'] };
const url = (l) => `https://bruma.lol/${T[l].file.replace('.html', '')}`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (n, l) => (l === 'en' ? String(n) : String(n).replace('.', ','));
function duration(min, t) {
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} ${t.h} ${String(m).padStart(2, '0')}` : `${h} ${t.h}`;
}
function facts(p, l) {
  const t = T[l], w = p.walk;
  if (!w) return '';
  const bits = [];
  if (w.route) bits.push(esc(w.route));
  if (w.km) {
    bits.push(w.returnKm
      ? `${num(w.km, l)} km ${t.each}, ${num(w.returnKm, l)} km ${t.there}`
      : `${num(w.km, l)} km ${t.oneWay}`);
  }
  if (w.minutes) bits.push(duration(w.minutes, t));
  if (w.difficulty && t[w.difficulty]) bits.push(t[w.difficulty]);
  return bits.join(' · ');
}

// ---------------------------------------------------------------- map

const W = 720, H = 340, PAD = 12;
// The main island only: the Desertas belong to Santa Cruz's polygon and would shrink the map.
const mainRing = (r) => r.reduce((a, c) => a + c[0], 0) / r.length < -16.64;
const islandRings = madeiraRegions.flatMap((f) => rings(f.geometry)).filter(mainRing);
const allCoords = islandRings.flat();
const lons = allCoords.map((c) => c[0]), lats = allCoords.map((c) => c[1]);
const [minLon, maxLon, minLat, maxLat] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
const kx = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
const scale = Math.min((W - 2 * PAD) / ((maxLon - minLon) * kx), (H - 2 * PAD) / (maxLat - minLat));
const proj = ([lon, lat]) => [PAD + (lon - minLon) * kx * scale, H - PAD - (lat - minLat) * scale];
function rings(g) {
  if (g.type === 'Polygon') return g.coordinates;
  if (g.type === 'MultiPolygon') return g.coordinates.flat();
  if (g.type === 'LineString') return [g.coordinates];
  if (g.type === 'MultiLineString') return g.coordinates;
  return [];
}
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
const wanted = new Set(levadas.map((p) => p.id));
const svg = `<svg class="levada-map" viewBox="0 0 ${W} ${H}" role="img" aria-label="ALT">
  <path d="${islandRings.map((r) => pathOf(r, true)).join('')}" fill="var(--card)" stroke="var(--muted)" stroke-width="0.6" stroke-opacity="0.5"/>
  <path d="${lines.filter((f) => wanted.has(f.properties.placeId)).flatMap((f) => rings(f.geometry)).map((r) => pathOf(r, false)).join('')}" fill="none" stroke="#FF9A3C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

// ---------------------------------------------------------------- page

const PLAY = 'https://play.google.com/store/apps/details?id=com.proa.madeira';
const playButton = readFileSync(path.join(site, 'index.html'), 'utf8').match(/<a class="store"[\s\S]*?<\/a>/)[0];

for (const l of Object.keys(T)) {
  const t = T[l];
  const items = levadas.map((p) => {
    const f = facts(p, l);
    return `    <li>
      <h3>${esc(p.name)}</h3>
      <p class="where">${esc(regionName[p.regionId] ?? '')}${f ? ` · ${f}` : ''}</p>
      <p>${esc((p.why && (p.why[l] ?? p.why.en)) ?? '')}</p>
    </li>`;
  }).join('\n');
  const html = `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.title)} | Bruma</title>
<meta name="description" content="${esc(t.desc)}">
<link rel="canonical" href="${url(l)}">
${Object.keys(T).map((x) => `<link rel="alternate" hreflang="${x}" href="${url(x)}">`).join('\n')}
<meta property="og:type" content="article">
<meta property="og:url" content="${url(l)}">
<meta property="og:title" content="${esc(t.title)}">
<meta property="og:description" content="${esc(t.desc)}">
<meta property="og:image" content="https://bruma.lol/icon.png">
<link rel="stylesheet" href="style.css">
<link rel="icon" href="icon.png">
<script>window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };</script>
<script defer src="/_vercel/insights/script.js"></script>
<style>
  .levada-map { width: 100%; height: auto; margin: 8px 0 4px; }
  .levadas { list-style: none; padding: 0; margin: 0; }
  .levadas li { padding: 18px 0; border-top: 1px solid var(--line); }
  .levadas h3 { margin: 0 0 2px; font-size: 18px; }
  .levadas .where { margin: 0 0 6px; color: var(--muted); font-size: 15px; }
  .levadas p { margin: 0; }
  .note { color: var(--muted); font-size: 15px; }
  .cta { margin: 40px 0 8px; padding: 20px; border-radius: 14px; background: var(--card); }
  .cta p { margin: 0 0 14px; }
  .langs a { margin-right: 14px; }
</style>
</head>
<body>
<!-- GENERATED by tools/build-site-levadas.mjs from content/. Do not edit. -->
<main>
  <header>
    <h1>${esc(t.h1)}</h1>
    <p class="intro">${esc(t.intro)}</p>
    <div class="stores">${playButton.replace(/href="[^"]*"/, `href="${PLAY}"`)}</div>
  </header>
  ${svg.replace('ALT', esc(t.mapAlt))}
  <p class="note">${esc(t.check)}</p>
  <ul class="levadas">
${items}
  </ul>
  <div class="cta">
    <p>${esc(t.cta)}</p>
    <div class="stores">${playButton.replace(/href="[^"]*"/, `href="${PLAY}"`)}</div>
  </div>
  <p class="langs">${others[l].map((x) => `<a href="${T[x].file.replace('.html', '')}" hreflang="${x}">${esc(T[x].lang === 'pt' ? 'Em português' : T[x].lang === 'de' ? 'Auf Deutsch' : 'In English')}</a>`).join('')}</p>
  <a class="back" href="/">${esc(t.home)}</a>
</main>
<footer>
  <span>&copy; 2026 Bruma</span>
  <a href="/">Home</a>
  <a href="privacy">Privacy</a>
</footer>
</body>
</html>
`;
  writeFileSync(path.join(site, t.file), html, 'utf8');
}

// A sitemap, so search engines find the pages without waiting for a link.
const pages = ['', 'levadas', 'levadas-pt', 'levadas-de', 'privacy'];
writeFileSync(path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>https://bruma.lol/${p}</loc></url>`).join('\n')}\n</urlset>\n`, 'utf8');
writeFileSync(path.join(site, 'robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /get\nSitemap: https://bruma.lol/sitemap.xml\n', 'utf8');

console.log(`site/levadas*.html: ${levadas.length} levadas in three languages; sitemap.xml, robots.txt`);
