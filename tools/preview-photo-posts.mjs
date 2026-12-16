/**
 * Plain photography posts for the Instagram feed, between the app and stamp posts (2 Dec 2026).
 *
 *     python tools/prep-photos.py          (once: metadata-free copies into tools/out/photos/)
 *     bash tools/render-photo-posts.sh     (builds this page and renders every post)
 *
 *     photo-posts.html?post=3   one post at 1080 x 1350
 *     photo-posts.html?feed     the feed as it will look after the plan in marketing/feed-plan.md
 *
 * Two designs. Entries marked `"design": "2 Dec"` in the map were posted or scheduled before 16 Dec
 * 2026 and keep the full photo; every other one is the photo card of marketing/BRAND.md §7, with the
 * place as its headline and `subject` picking the colour.
 *
 * A photo, its place and the Bruma mark; nothing to sell. They give the grid room
 * to breathe between the posts that explain the app. Photos and labels come from the
 * 'photography' group of marketing/photos-map.json. No counts (D-114), no dashes.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PHOTO_CARD_CSS, headline, photoCard } from './lib/photo-card.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const { photography } = JSON.parse(readFileSync(path.join(here, '..', 'marketing', 'photos-map.json'), 'utf8'));
const ICON = '../../app/assets/icon.png';
const PIN = `<svg viewBox="0 0 24 24" width="34" height="34"><path fill="#fff" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>`;

// zoom enlarges the photo from its top edge: it keeps the people at an event out of frame.
const card = ({ photo, label: [pt], subject, zoom }) => {
  const [first, ...rest] = pt.split(', ');  // 'Prainha, Caniçal' reads as the two parts of a headline
  return photoCard({ subject, title: headline(rest.length ? `${first},` : first, rest.join(', ')), photo: `photos/${photo}.jpg`, icon: ICON, zoom });
};

const post = ({ photo, label: [pt, en], zoom = 1 }) =>
  `<div class="post"><img class="photo" style="transform-origin:50% 0;transform:scale(${zoom})" src="photos/${photo}.jpg"><div class="shade"></div>
    <div class="where">${PIN}<div><div class="pt">${pt}</div>${en !== pt ? `<div class="en">${en}</div>` : ''}</div></div>
    <div class="mark"><img src="${ICON}">Bruma</div></div>`;

const draw = (entry) => (entry.design === '2 Dec' ? post(entry) : card(entry));

// The feed as scheduled in Business Suite on 3 Dec, to Wed 30 Dec, newest first
// (marketing/feed-plan.md). Posts alternate between a flat colour (app posts, reels 1 to 3) and
// a photo (photography, stamps, reel 4). With three columns that makes a checkerboard.
const FEED = [
  'ig:7', 'photo:8', 'ig:6', 'stamp:7', 'reel:3', 'photo:4', 'ig:3', 'stamp:4', 'reel:2', 'photo:3', 'ig:5', 'stamp:5', 'reel:1', 'photo:2', 'ig:4', 'reel:4', 'ig:2', 'photo:1', 'ig:1',
];
// Reel 4's cover is its Fanal frame (8.4 s), chosen so Areeiro does not sit beside photo 1.
const REEL_COVER = { 1: 'seen-hook', 2: 'collect-hook', 3: 'quiet-hook', 4: 'reel4-fanal' };
const tile = (entry) => {
  const [kind, n] = entry.split(':');
  if (kind === 'photo') return `<div class="cell">${draw(photography[n - 1])}</div>`;
  const src = kind === 'ig' ? `../../marketing/instagram/post-${n}.png`
    : kind === 'stamp' ? `../../marketing/stamp-of-the-week/week-${String(n).padStart(2, '0')}.jpg`
    : `reels-frames/${REEL_COVER[n]}.png`;
  return `<div class="cell img${kind === 'reel' ? ' reel' : ''}"><img src="${src}"></div>`;
};

const CSS = `${PHOTO_CARD_CSS}
* { box-sizing: border-box; margin: 0; }
body { background: #fff; font-family: Inter, system-ui, sans-serif; }
.post { position: relative; width: 1080px; height: 1350px; overflow: hidden; color: #fff; background: #222; }
.photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.shade { position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(0,0,0,0) 62%, rgba(0,0,0,.55) 100%); }
.where { position: absolute; left: 72px; bottom: 66px; display: flex; align-items: flex-start; gap: 14px; text-shadow: 0 2px 16px rgba(0,0,0,.4); }
.where svg { margin-top: 4px; flex: none; filter: drop-shadow(0 2px 8px rgba(0,0,0,.4)); }
.where .pt { font: 700 40px/1.15 Inter, sans-serif; }
.where .en { margin-top: 6px; font: 600 28px Inter, sans-serif; opacity: .8; }
.mark { position: absolute; right: 72px; bottom: 70px; display: flex; align-items: center; gap: 12px; font: 800 30px Inter, sans-serif; opacity: .92; }
.mark img { width: 46px; height: 46px; border-radius: 12px; }
body.feed { padding: 0; width: 1086px; }
.grid-wrap { display: grid; grid-template-columns: repeat(3, 360px); gap: 3px; }
.cell { position: relative; width: 360px; height: 480px; overflow: hidden; }
.cell .post, .cell .pcard { position: absolute; left: -12px; top: 0; transform: scale(.35556); transform-origin: 0 0; }
.cell.img img { position: absolute; left: 50%; top: 50%; width: 384px; transform: translate(-50%, -50%); }
.cell.img.reel img { width: 360px; }
`;

const html = `<!doctype html><html lang="pt"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body><div id="root"></div>
<script>
  const POSTS = ${JSON.stringify(photography.map(draw))};
  const FEED = ${JSON.stringify(FEED.map(tile))};
  const q = new URLSearchParams(location.search), root = document.getElementById('root');
  if (q.has('post')) root.innerHTML = POSTS[Number(q.get('post')) - 1];
  else { document.body.className = 'feed'; root.innerHTML = '<div class="grid-wrap">' + FEED.join('') + '</div>'; }
</script></body></html>`;

mkdirSync(path.join(here, 'out'), { recursive: true });
writeFileSync(path.join(here, 'out', 'photo-posts.html'), html, 'utf8');
const dashes = html.replace(/<style>[\s\S]*?<\/style>/, '').match(/[–—]/g);
if (dashes) throw new Error(`photo-posts.html contains ${dashes.length} dash character(s)`);
console.log(`tools/out/photo-posts.html: ${photography.length} posts, feed of ${FEED.length}`);
