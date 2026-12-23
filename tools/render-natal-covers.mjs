/**
 * Covers for the Christmas 2026 Reels: the design system's `StoreCard` (field to 1071 px, white
 * headline in two parts) over a still of the video, or with the phone across the cut for the app's own video.
 *
 *     node tools/render-natal-covers.mjs   → marketing/reels/natal-2026/<slug>-capa.png
 *
 * The title starts at 290, not the card's 150: the profile grid crops a cover to 3:4 (y 240 to 1680).
 * Stills come from the clips `render-trip-reel.mjs` makes and the catalogue, so render those first.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const font = (w) => `data:font/woff2;base64,${readFileSync(path.join(root, `docs/tripvideo/fonts/Inter-${w}.woff2`)).toString('base64')}`;
/** `y`: how far down the still the picture under the cut begins, px of 1920. */
const COVERS = [
  { slug: 'forget-the-roads', field: '#5B3F9E', title: 'You’ll forget the roads. <em>Your phone won’t.</em>', clip: 'trip-app-west', at: 6.8, phone: true },
  { slug: 'madeira-in-january', field: '#12807A', title: 'This is Madeira <em>in January.</em>', clip: 'iph-7857', at: 6.4, y: 640 },
  { slug: 'white-christmas', field: '#1F6F4A', title: 'Our white Christmas <em>is just mist.</em>', clip: 'trip-app-south', at: 5.6, phone: true },
  { slug: 'week-in-ten-seconds', field: '#5B3F9E', title: 'A week in Madeira, <em>in ten seconds.</em>', clip: 'trip-app-round', at: 8.0, phone: true },
  { slug: 'still-not-home', field: '#1F6F4A', title: 'I landed an hour ago. <em>I’m still not home.</em>', clip: 'trip-app-home', at: 6.6, phone: true },
];
for (const c of COVERS) {
  const tmp = path.join(os.tmpdir(), `bruma-capa-${c.slug}`);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(c.at), '-i', path.join(root, `marketing/media/clips/${c.clip}.mp4`), '-frames:v', '1', `${tmp}.png`]);
  const still = pathToFileURL(`${tmp}.png`).href;
  writeFileSync(`${tmp}.html`, `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Inter;font-weight:800;src:url(${font('ExtraBold')})}
body{margin:0;width:1080px;height:1920px;overflow:hidden;position:relative;background:#fff}
.band{position:absolute;inset:0 0 auto;height:1071px;background:${c.field}}
h1{position:absolute;left:86px;right:86px;top:290px;margin:0;font:800 ${c.phone ? 86 : 118}px/1.1 Inter;letter-spacing:-3px;color:#fff;text-wrap:balance}
em{font-style:normal;color:rgba(255,255,255,.72)}
.photo{position:absolute;left:0;top:1071px;width:1080px;height:849px;overflow:hidden}.photo img{position:absolute;top:-${c.y ?? 0}px;width:1080px}
.phone{position:absolute;left:150px;top:541px;width:780px;height:1693px;box-sizing:border-box;border:20px solid #13202b;border-radius:109px;background:#0a375c;overflow:hidden;box-shadow:0 86px 173px -52px rgba(0,0,0,.35)}.phone img{width:100%;display:block}
</style><div class="band"></div><h1>${c.title}</h1>${c.phone ? `<div class="phone"><img src="${still}"></div>` : `<div class="photo"><img src="${still}"></div>`}`);
  const to = path.join(root, `marketing/reels/natal-2026/${c.slug}-capa.png`);
  execFileSync(CHROME, ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', '--force-device-scale-factor=1', '--window-size=1080,1920', `--screenshot=${to}`, pathToFileURL(`${tmp}.html`).href], { stdio: 'ignore' });
  for (const ext of ['png', 'html']) rmSync(`${tmp}.${ext}`);
  console.log(path.relative(root, to));
}
