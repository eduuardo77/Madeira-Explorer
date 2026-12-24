/**
 * Photo posts and carousels in the design system's look (`PostPhoto`, `PostScreen`, `EndCard`), and the
 * covers of Reels (`StoreCard`): a flat field, a headline in two parts, a real photo or the phone under it.
 * Replaces `preview-carousels.mjs` and `preview-photo-posts.mjs` for new work: those draw the retired look.
 *
 *     node tools/render-posts.mjs [set]   → <dir>/instagram-NN.jpg (1080 x 1350), tiktok-NN.jpg (1080 x 1920)
 *
 * Photos are the clean copies `tools/prep-photos.py` makes (no GPS). The TikTok slides keep their words
 * clear of its buttons. `focus`: which part of the photo stays, as CSS object-position.
 */
import { execFile, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const run = promisify(execFile);
const font = (w, n) => `@font-face{font-family:Inter;font-weight:${n};src:url(data:font/woff2;base64,${readFileSync(path.join(root, `docs/tripvideo/fonts/Inter-${w}.woff2`)).toString('base64')})}`;
const FONTS = font('ExtraBold', 800) + font('SemiBold', 600);
const FIELD = { green: '#1f6f4a', teal: '#12807a', blue: '#1b5f8c', purple: '#5b3f9e' };
const file = (p) => pathToFileURL(path.join(root, p)).href;
const ICON = file('marketing/media/brand/icon.png');

const SETS = {
  'weather': {
    dir: 'marketing/carousels/madeira-by-weather', field: 'blue', slides: [
      { title: 'Cloudy in Madeira? <em>Try the other side.</em>', photo: 'IMG_2455', where: 'Véu da Noiva' },
      { title: 'North in cloud? <em>Go south.</em>', explain: 'The south coast is usually the warmer, drier side of the island.', photo: 'IMG_6313', where: 'Ponta do Garajau' },
      { title: 'Clear up high? <em>Go there first.</em>', explain: 'You can drive up to Pico do Areeiro, 1,818 m. Clouds often build during the morning.', photo: 'IMG_2665', where: 'Pico do Areeiro', focus: '50% 40%' },
      { title: 'Fog at Fanal? <em>Go anyway.</em>', explain: 'It suits the place. It is colder up there than on the coast, so bring a jacket.', photo: 'IMG_3270', where: 'Fanal', focus: '50% 85%' },
      { title: 'Rain in Funchal? <em>Go to the market.</em>', explain: 'Mercado dos Lavradores, open since 1940. Fruit, flowers and fish, under a roof.', photo: 'IMG_3026', where: 'Mercado dos Lavradores', focus: '50% 75%' },
      { title: 'Sun everywhere? <em>Porto Moniz.</em>', explain: 'Seawater pools formed in the lava, on the far north coast.', photo: 'IMG_2785', where: 'Porto Moniz', focus: '50% 60%' },
      { title: 'Wherever you end up, <em>it’s on your map.</em>', clip: 'trip-app-cloud', at: 9.6, note: 'Demo trip.' },
      { end: true },
    ],
  },
  'areeiro': {
    dir: 'marketing/photography/drive-to-1818', field: 'green', slides: [
      { title: '1,818 metres up. <em>You can drive there.</em>', photo: 'IMG_0766', where: 'Pico do Areeiro', focus: '50% 80%' },
    ],
  },
  'covers': {
    dir: 'marketing/reels/january-2027', cover: true, slides: [
      { name: 'before-you-land', field: 'green', title: 'Save this before <em>you land in Madeira.</em>', clip: 'trip-app-arrive', at: 9.6, note: 'Demo trip.' },
      { name: 'north-in-cloud', field: 'green', title: 'The north is in cloud. <em>Drive anyway.</em>', clip: 'trip-app-cloud', at: 7.4, note: 'Demo trip.' },
      { name: 'one-beach', field: 'green', title: 'The plan: one beach. <em>The day: half the island.</em>', size: 78, clip: 'trip-app-beach', at: 9.6, note: 'Demo trip.' },
    ],
  },
};

const CSS = `${FONTS}
*{box-sizing:border-box}body{margin:0;width:1080px;overflow:hidden;position:relative;background:#fff;color:#fff;font-family:Inter}
.band{position:absolute;inset:0 0 auto}
h1{position:absolute;z-index:2;left:86px;right:86px;margin:0;font:800 86px/1.12 Inter;letter-spacing:-2.3px;text-wrap:pretty}
em{display:block;font-style:normal;color:rgba(255,255,255,.72)}
.explain{display:block;margin-top:28px;font:600 38px/1.35 Inter;letter-spacing:0;text-wrap:pretty}
.photo{position:absolute;left:0;bottom:0;width:1080px;object-fit:cover}
.shade{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(to top,rgba(0,0,0,.72),rgba(0,0,0,0))}
.mark{position:absolute;z-index:3;left:86px;display:flex;align-items:center;gap:18px;font:800 40px/64px Inter;letter-spacing:-.5px}.mark img{width:64px;height:64px;border-radius:16px}
.where{position:absolute;z-index:3;right:86px;font:600 38px/64px Inter}
.note{position:absolute;z-index:2;left:86px;font:600 34px/1.3 Inter;color:rgba(255,255,255,.72)}
.phone{position:absolute;left:150px;width:780px;height:1693px;border:20px solid #111;border-radius:109px;background:#0a375c;overflow:hidden;box-shadow:0 86px 173px -52px rgba(0,0,0,.35)}.phone img{width:100%;display:block}
.end{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 110px}.end img{width:260px;height:260px;border-radius:60px}
.brand{margin-top:46px;font:800 110px/1.1 Inter;letter-spacing:-3px}.claim{margin-top:26px;font:800 48px/1.25 Inter;text-wrap:balance}.cta{margin-top:60px;font:600 34px/1.4 Inter;color:#f5c542}`;

function still(s) {
  const to = path.join(os.tmpdir(), `bruma-post-${process.pid}-${s.clip}-${s.at}.png`);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(s.at), '-i', path.join(root, `marketing/media/clips/${s.clip}.mp4`), '-frames:v', '1', to]);
  return to;
}

function html(s, field, tall, cover) {
  const H = tall ? 1920 : 1350;
  const top = tall ? 290 : 92; // tall: clear of the app's own bar, and of the grid's 3:4 crop
  const c = FIELD[s.field ?? field];
  const low = tall ? 420 : 72; // tall: clear of TikTok's caption
  const head = `<!doctype html><meta charset="utf-8"><style>${CSS}body{height:${H}px}</style>`;
  if (s.end) return `${head}<div class="band" style="height:100%;background:${FIELD.green}"></div><div class="end"><img src="${ICON}"><div class="brand">Bruma</div><div class="claim">Every road you take, on your map.</div><div class="cta">Free map on Google Play, for Android.<br>Link in bio.</div></div>`;
  const title = `<h1 style="top:${top}px${s.size ? `;font-size:${s.size}px` : ''}">${s.title}${s.explain ? `<span class="explain">${s.explain}</span>` : ''}</h1>`;
  if (s.clip) {
    return `${head}<div class="band" style="height:${Math.round(H * 0.558)}px;background:${c}"></div>${title}${s.note ? `<div class="note" style="top:${top + 214}px">${s.note}</div>` : ''}<div class="phone" style="top:${cover ? 541 + 40 : top + 328}px"><img src="${pathToFileURL(s.stillFile).href}"></div>`;
  }
  const split = (s.high ? 580 : 470) + (tall ? 198 : 0);
  return `${head}<div class="band" style="height:${split}px;background:${c}"></div>${title}<img class="photo" style="height:${H - split}px;object-position:${s.focus ?? '50% 50%'}" src="${file(`tools/out/photos/${s.photo}.jpg`)}"><div class="shade" style="height:${low + 290}px"></div><div class="mark" style="bottom:${low}px"><img src="${ICON}">Bruma</div><div class="where" style="bottom:${low}px">${s.where}</div>`;
}

async function shoot(markup, H, to) {
  const tmp = path.join(os.tmpdir(), `bruma-post-${process.pid}-${path.basename(path.dirname(to))}-${path.basename(to)}`);
  writeFileSync(`${tmp}.html`, markup);
  await run(CHROME, ['--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', '--force-device-scale-factor=1', `--user-data-dir=${tmp}.profile`,
    `--window-size=1080,${H}`, `--screenshot=${tmp}.png`, pathToFileURL(`${tmp}.html`).href]);
  // JPEG without metadata; the last word on what leaves this machine.
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', `${tmp}.png`, '-map_metadata', '-1', '-q:v', '2', '-pix_fmt', 'yuvj444p', to]);
  for (const x of ['.html', '.png', '.profile']) rmSync(tmp + x, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  console.log(path.relative(root, to));
}

const only = process.argv[2];
if (only && !SETS[only]) throw new Error(`set: ${Object.keys(SETS).join(', ')}`);
for (const [name, set] of Object.entries(SETS)) {
  if (only && only !== name) continue;
  const dir = path.join(root, set.dir);
  mkdirSync(dir, { recursive: true });
  // One split for every photo of a carousel: the high one as soon as a slide explains something.
  const high = set.slides.some((s) => s.explain);
  const jobs = [];
  set.slides.forEach((s, i) => {
    if (s.clip) s.stillFile = still(s);
    const slide = { ...s, high };
    const n = String(i + 1).padStart(2, '0');
    if (set.cover) jobs.push([slide, true, `${s.name}-cover.jpg`]);
    else jobs.push([slide, false, `instagram-${n}.jpg`], [slide, true, `tiktok-${n}.jpg`]);
  });
  for (let i = 0; i < jobs.length; i += 4) {
    await Promise.all(jobs.slice(i, i + 4).map(([s, tall, f]) => shoot(html(s, set.field, tall, set.cover), tall ? 1920 : 1350, path.join(dir, f))));
  }
  for (const s of set.slides) if (s.stillFile) rmSync(s.stillFile, { force: true });
}
