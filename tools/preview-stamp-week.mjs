/**
 * "Stamp of the week": the lead's photo of a place, with that place's stamp over it (2 Dec 2026).
 *
 *     python tools/prep-photos.py         (once: metadata-free copies into tools/out/photos/)
 *     bash tools/render-stamp-week.sh     (builds this page and renders every post)
 *
 *     stamp-week.html?post=3    one post at 1080 x 1350
 *     stamp-week.html?grid      all of them, three across
 *
 * The photo and place pairs come from marketing/photos-map.json; names, kinds and stamps from
 * content/pois.json and the app's own stamp renderer. Same rules as the other posts: no counts
 * (D-114), no dashes, nobody in a photo who has not agreed to be there.
 *
 * Two designs. Entries marked `"design": "2 Dec"` in the map were scheduled before 16 Dec 2026 and
 * keep the title over the photo; every other one is the photo card of marketing/BRAND.md §7.
 *
 * The field turns through five colours of the palette, one a week (the lead, 16 Dec 2026), so
 * the grid is not one orange block and neighbouring weeks never match.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PHOTO_CARD_CSS, headline, photoCard } from './lib/photo-card.mjs';
import { stampSvg } from './lib/svg-render.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => JSON.parse(readFileSync(path.join(here, '..', p), 'utf8'));
const places = new Map(read('content/pois.json').places.map((p) => [p.id, p]));
const { stampOfTheWeek } = read('marketing/photos-map.json');

const KIND = {
  viewpoint: ['Miradouro', 'Viewpoint'], levada: ['Levada', 'Levada'], village: ['Aldeia', 'Village'],
  beach: ['Praia', 'Beach'], landmark: ['Monumento', 'Landmark'],
};
const ICON = '../../app/assets/icon.png';
/** The fields the weeks turn through, in order (BRAND.md §7): orange, green, teal, blue, purple. */
const ROTATION = ['stamps', 'roads', 'levadas', 'places', 'sharing'];

const post = ({ photo, place: id, design }, index) => {
  const place = places.get(id);
  if (place === undefined) throw new Error(`no place ${id}`);
  const [pt, en] = KIND[place.category];
  const svg = stampSvg(place.id, place.name, place.category, true).replace('<svg ', '<svg width="330" height="330" ');
  if (design !== '2 Dec') {
    const week = index + 1;
    const subject = ROTATION[(week - 1) % ROTATION.length];
    return photoCard({ subject, title: headline('Carimbo da semana:', place.name), photo: `photos/${photo}.jpg`, where: pt, stamp: svg, icon: ICON });
  }
  return `<div class="post"><img class="photo" src="photos/${photo}.jpg"><div class="shade"></div>
    <div class="tag">Carimbo da semana · <span>Stamp of the week</span></div>
    <div class="stamp">${svg}</div>
    <div class="words"><div class="kind">${pt} · <span>${en}</span></div><div class="name">${place.name}</div></div>
    <div class="mark"><img src="${ICON}">Bruma</div></div>`;
};

const CSS = `${PHOTO_CARD_CSS}
* { box-sizing: border-box; margin: 0; }
body { background: #e9e9ec; font-family: Inter, system-ui, sans-serif; }
.post { position: relative; width: 1080px; height: 1350px; overflow: hidden; color: #fff; background: #222; }
.photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.shade { position: absolute; inset: 0; background:
  linear-gradient(to bottom, rgba(0,0,0,.42) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 52%, rgba(0,0,0,.72) 100%); }
.tag { position: absolute; left: 72px; top: 68px; padding: 14px 26px; border-radius: 40px; background: rgba(255,255,255,.92);
       color: #13202b; font: 700 30px Inter, sans-serif; }
.tag span { font-weight: 600; opacity: .6; }
.stamp { position: absolute; right: 56px; bottom: 210px; filter: drop-shadow(0 24px 36px rgba(0,0,0,.5)); }
.words { position: absolute; left: 72px; right: 72px; bottom: 150px; }
.kind { font: 700 32px Inter, sans-serif; opacity: .9; }
.kind span { font-weight: 600; opacity: .75; }
.name { margin-top: 10px; max-width: 600px; font: 800 76px/1.05 Inter, sans-serif; letter-spacing: -1.8px; text-shadow: 0 4px 24px rgba(0,0,0,.35); }
.mark { position: absolute; left: 72px; bottom: 60px; display: flex; align-items: center; gap: 16px; font: 800 36px Inter, sans-serif; }
.mark img { width: 56px; height: 56px; border-radius: 14px; }
body.grid { padding: 24px; }
.grid-wrap { display: grid; grid-template-columns: repeat(3, 360px); gap: 4px; }
.cell { width: 360px; height: 450px; overflow: hidden; } .cell .post, .cell .pcard { transform: scale(.3333); transform-origin: 0 0; }
`;

const html = `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body><div id="root"></div>
<script>
  const POSTS = ${JSON.stringify(stampOfTheWeek.map(post))};
  const q = new URLSearchParams(location.search), root = document.getElementById('root');
  if (q.has('post')) root.innerHTML = POSTS[Number(q.get('post')) - 1];
  else { document.body.className = 'grid'; root.innerHTML = '<div class="grid-wrap">' + POSTS.map((p) => '<div class="cell">' + p + '</div>').join('') + '</div>'; }
</script></body></html>`;

mkdirSync(path.join(here, 'out'), { recursive: true });
writeFileSync(path.join(here, 'out', 'stamp-week.html'), html, 'utf8');
const dashes = html.replace(/<style>[\s\S]*?<\/style>/, '').match(/[–—]/g);
if (dashes) throw new Error(`stamp-week.html contains ${dashes.length} dash character(s)`);
console.log(`tools/out/stamp-week.html: ${stampOfTheWeek.length} posts`);
