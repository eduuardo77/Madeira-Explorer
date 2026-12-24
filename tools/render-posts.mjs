/**
 * Photo posts and carousels in the design system's look (`PostPhoto`, `PostScreen`, `EndCard`), and the
 * covers of Reels (`StoreCard`): a flat field, a headline in two parts, a real photo or the phone under it.
 * Replaces `preview-carousels.mjs` and `preview-photo-posts.mjs` for new work: those draw the retired look.
 *
 *     node tools/render-posts.mjs [set]   → <dir>/instagram-NN.jpg (1080 x 1350), tiktok-NN.jpg (1080 x 1920)
 *
 * Photos are the clean copies `tools/prep-photos.py` makes (no GPS). The TikTok slides keep their words
 * clear of its buttons. The Instagram grid is a checkerboard (`marketing/instagram/feed-plan.md`), so a
 * grid square is all colour (`plain`, `stamp`, `screen`, a cover) or all photo (`full`), never half of each;
 * `node tools/render-posts.mjs grid` draws the profile as it will look. `focus`: which part of the photo stays, as CSS object-position.
 */
import { execFile, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { stampSvg } from './lib/svg-render.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const run = promisify(execFile);
const font = (w, n) => `@font-face{font-family:Inter;font-weight:${n};src:url(data:font/woff2;base64,${readFileSync(path.join(root, `docs/tripvideo/fonts/Inter-${w}.woff2`)).toString('base64')})}`;
const FONTS = font('ExtraBold', 800) + font('SemiBold', 600);
const FIELD = { green: '#1f6f4a', teal: '#12807a', blue: '#1b5f8c', purple: '#5b3f9e', orange: '#b5651d' };
const PLACES = new Map(JSON.parse(readFileSync(path.join(root, 'content/pois.json'), 'utf8')).places.map((p) => [p.id, p]));
const stamp = (id, size) => { const p = PLACES.get(id); return stampSvg(p.id, p.name, p.category, true).replace('<svg ', `<svg width="${size}" height="${size}" `); };
const file = (p) => pathToFileURL(path.join(root, p)).href;
const ICON = file('marketing/media/brand/icon.png');

const SETS = {
  'weather': {
    dir: 'marketing/carousels/madeira-by-weather', field: 'blue', slides: [
      { title: 'Cloudy in Madeira? <em>Try the other side.</em>', only: 'instagram', plain: 'Five swaps for a cloudy day.' },
      { title: 'Cloudy in Madeira? <em>Try the other side.</em>', only: 'tiktok', photo: 'IMG_2455', where: 'Véu da Noiva' },
      { title: 'North in cloud? <em>Go south.</em>', explain: 'The south coast is usually the warmer, drier side of the island.', photo: 'IMG_6313', where: 'Ponta do Garajau' },
      { title: 'Clear up high? <em>Go there first.</em>', explain: 'You can drive up to Pico do Areeiro, 1,818 m. Clouds often build during the morning.', photo: 'IMG_2665', where: 'Pico do Areeiro', focus: '50% 40%' },
      { title: 'Fog at Fanal? <em>Go anyway.</em>', explain: 'It suits the place. It is colder up there than on the coast, so bring a jacket.', photo: 'IMG_3270', where: 'Fanal', focus: '50% 85%' },
      { title: 'Rain in Funchal? <em>Go to the market.</em>', explain: 'Mercado dos Lavradores, open since 1940. Fruit, flowers and fish, under a roof.', photo: 'IMG_3026', where: 'Mercado dos Lavradores', focus: '50% 75%' },
      { title: 'Sun everywhere? <em>Porto Moniz.</em>', explain: 'Seawater pools formed in the lava, on the far north coast.', photo: 'IMG_2785', where: 'Porto Moniz', focus: '50% 60%' },
      { title: 'Wherever you end up, <em>it’s on your map.</em>', clip: 'trip-app-cloud', at: 9.6, note: 'Demo trip.' },
      { end: true },
    ],
  },
  'grid-posts': {
    dir: 'marketing/instagram/january-2027', slides: [
      { name: 'get-the-stamp', field: 'orange', title: 'Go there. <em>Get the stamp.</em>', explain: 'One for each place worth going to.', stamp: 'cabo-girao' },
      { name: 'camara-de-lobos', full: true, photo: 'IMG_3315', where: 'Câmara de Lobos', focus: '100% 60%' },
      { name: 'open-the-day', field: 'purple', title: 'What did we do on Monday? <em>Open the day and see.</em>', screen: 'tools/out/demo-db/shots/en/5-viewer.png', note: 'Demo trip.' },
      { name: 'stamp-monte-palace', full: true, photo: 'IMG_1136', where: 'Monte Palace, Funchal', badge: 'Stamp of the week', stamp: 'jardim-tropical-monte-palace' },
      { name: 'drive-to-1818', only: 'instagram', full: true, photo: 'IMG_0766', where: 'Pico do Areeiro, 1,818 m', focus: '50% 80%' },
    ],
  },
  // The pinned passport carousel. `stamps`: [place, size, left, top, turn], real stamps over a full colour cover.
  // `split`: `PostScreen` as the template has it, white under the cut. `scroll`: capture pixels scrolled off the top;
  // `hide`: [x0, y0, x1, y1, colour] in capture pixels, for counts.
  'pinned-passport': {
    dir: 'marketing/instagram/pinned-passport', field: 'blue', only: 'instagram', slides: [
      { title: 'Collect Madeira <em>like a passport.</em>', size: 92, stamps: [
        ['levada-do-caldeirao-verde', 390, 45, 390, -9], ['porto-da-cruz', 390, 645, 380, 9], ['praia-da-calheta', 390, 640, 890, -7],
        ['cabo-girao', 390, 50, 900, 8], ['pico-do-areeiro', 580, 250, 545, -4]] },
      { title: 'Reach a viewpoint. <em>Get its stamp.</em>', photo: 'IMG_2640', where: 'Pico do Areeiro', focus: '50% 70%', stamp: 'pico-do-areeiro' },
      { title: 'Walk a levada. <em>Get its stamp.</em>', photo: 'IMG_2771', where: 'Levada do Alecrim', focus: '50% 60%', stamp: 'levada-do-alecrim' },
      { title: 'Stop in a village. <em>That counts too.</em>', photo: 'IMG_1207', where: 'Santana', focus: '50% 60%', stamp: 'santana' },
      { title: 'Gold: been there. <em>Grey: still to go.</em>', screen: 'marketing/app-screens/v20/en/3.png', split: true, scroll: 750, hide: [[40, 1405, 340, 1490, '#f5eedc']], bar: '#f5eedc' },
      { title: 'The roads you take <em>draw themselves.</em>', screen: 'marketing/app-screens/v20/en/1.png', split: true, hide: [[60, 1290, 420, 1640, '#92dbee']], bar: '#92dbee' },
      { title: 'Porto Santo has <em>its own passport.</em>', photo: 'IMG_0134', where: 'Porto Santo', focus: '50% 80%', stamp: 'praia-do-porto-santo' },
      { end: true },
    ],
  },
  'areeiro': {
    dir: 'marketing/photography/drive-to-1818', field: 'green', only: 'tiktok', slides: [
      { title: '1,818 metres up. <em>You can drive there.</em>', photo: 'IMG_0766', where: 'Pico do Areeiro', focus: '50% 80%' },
    ],
  },
  'covers': {
    dir: 'marketing/reels/january-2027', cover: true, slides: [
      { name: 'before-you-land', field: 'green', title: 'Save this before <em>you land in Madeira.</em>', clip: 'trip-app-arrive', at: 9.6, note: 'Demo trip.' },
      { name: 'north-in-cloud', field: 'blue', title: 'The north is in cloud. <em>Drive anyway.</em>', clip: 'trip-app-cloud', at: 7.4, note: 'Demo trip.' },
      { name: 'one-beach', field: 'teal', title: 'The plan:<br>one beach. <em>The day:<br>half the island.</em>', plain: true, size: 116 },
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
.bar{position:absolute;left:0;right:0;top:0;height:65px;color:#1c1c1e}.bar b{position:absolute;left:63px;top:21px;font:600 26px/1 Inter}.bar svg{position:absolute;right:60px;top:21px;height:25px}
.stamp{position:absolute;z-index:2;left:0;right:0;display:flex;justify-content:center;filter:drop-shadow(0 30px 50px rgba(0,0,0,.35))}.stamp.corner{left:auto;right:72px}
.badge{position:absolute;z-index:3;left:86px;padding:16px 30px;border-radius:40px;background:#fff;color:#13202b;font:600 34px/1.2 Inter}
.end{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 110px}.end img{width:260px;height:260px;border-radius:60px}
.brand{margin-top:46px;font:800 110px/1.1 Inter;letter-spacing:-3px}.claim{margin-top:26px;font:800 48px/1.25 Inter;text-wrap:balance}.cta{margin-top:60px;font:600 34px/1.4 Inter;color:#f5c542}`;

// The phone's own status bar (notification icons) goes under a clean one, as in `store-shots.html`. `bar`: the screen's top colour.
const STATUS = '<svg viewBox="0 0 96 28" fill="currentColor"><path d="M0 9a22 22 0 0 1 32 0L16 26z"/><path d="M62 2v24H38z"/><rect x="74" y="4" width="16" height="22" rx="3"/><rect x="78" y="1" width="8" height="5" rx="1"/></svg>';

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
  const mark = `<div class="mark" style="bottom:${low}px"><img src="${ICON}">Bruma</div>`;
  if (s.full) {
    return `${head}<img class="photo" style="height:${H}px;object-position:${s.focus ?? '50% 50%'}" src="${file(`tools/out/photos/${s.photo}.jpg`)}"><div class="shade" style="height:${low + 290}px"></div>${mark}<div class="where" style="bottom:${low}px">${s.where}</div>${s.badge ? `<div class="badge" style="top:${tall ? 250 : 86}px">${s.badge}</div>` : ''}${s.stamp ? `<div class="stamp corner" style="bottom:${low + 90}px">${stamp(s.stamp, 340)}</div>` : ''}`;
  }
  const flat = `${head}<div class="band" style="height:100%;background:${c}"></div>`;
  if (s.plain) {
    return `${flat}<h1 style="top:${tall ? 520 : 330}px;font-size:${s.size ?? 124}px;letter-spacing:-3.6px;line-height:1.06">${s.title}${s.plain === true ? '' : `<span class="explain">${s.plain}</span>`}</h1>${cover ? '' : mark}`;
  }
  if (s.stamps) return `${flat}<h1 style="top:${top}px;font-size:${s.size}px;letter-spacing:-2.4px;line-height:1.08">${s.title}</h1>${s.stamps.map(([id, size, x, y, turn]) => `<div class="stamp" style="left:${x}px;right:auto;top:${y}px;transform:rotate(${turn}deg)">${stamp(id, size)}</div>`).join('')}`;
  if (s.stamp && !s.photo) return `${flat}${title}<div class="stamp" style="top:${top + 380}px">${stamp(s.stamp, 640)}</div>${mark}`;
  if (s.split) {
    const k = 740 / 1080;
    const hide = (s.hide ?? []).map(([x0, y0, x1, y1, fill]) => `<div style="position:absolute;left:${x0 * k}px;top:${(y0 - (s.scroll ?? 0)) * k}px;width:${(x1 - x0) * k}px;height:${(y1 - y0) * k}px;background:${fill}"></div>`).join('');
    return `${head}<div class="band" style="height:753px;background:${c}"></div>${title}<div class="phone" style="top:420px"><img style="margin-top:${-(s.scroll ?? 0) * k}px" src="${file(s.screen)}">${hide}<div class="bar" style="background:${s.bar}"><b>9:41</b>${STATUS}</div></div>`;
  }
  if (s.screen) return `${flat}${title}<div class="note" style="top:${top + 310}px">${s.note}</div><div class="phone" style="top:${top + 398}px"><img src="${file(s.screen)}"></div>`;
  if (s.clip) {
    return `${head}<div class="band" style="height:${cover ? '100%' : `${Math.round(H * 0.558)}px`};background:${c}"></div>${title}${s.note ? `<div class="note" style="top:${top + 214}px">${s.note}</div>` : ''}<div class="phone" style="top:${cover ? 541 + 40 : top + 328}px"><img src="${pathToFileURL(s.stillFile).href}"></div>`;
  }
  const split = (s.high ? 580 : 470) + (tall ? 198 : 0);
  return `${head}<div class="band" style="height:${split}px;background:${c}"></div>${title}<img class="photo" style="height:${H - split}px;object-position:${s.focus ?? '50% 50%'}" src="${file(`tools/out/photos/${s.photo}.jpg`)}"><div class="shade" style="height:${low + 290}px"></div><div class="mark" style="bottom:${low}px"><img src="${ICON}">Bruma</div><div class="where" style="bottom:${low}px">${s.where}</div>${s.stamp ? `<div class="stamp corner" style="top:${split - 140}px">${stamp(s.stamp, 330)}</div>` : ''}`;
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

/** The profile as a phone shows it: three columns, newest first, every square cropped to 3:4. */
async function grid() {
  const n = (f) => `marketing/instagram/january-2027/${f}.jpg`;
  const car = (d) => `marketing/carousels/${d}/instagram-01.jpg`;
  const reel = (f) => `marketing/reels/january-2027/${f}-cover.jpg`;
  const post = (i) => `marketing/instagram/post-${i}.png`;
  const squares = [
    n('drive-to-1818'), reel('north-in-cloud'), n('stamp-monte-palace'), n('open-the-day'), n('camara-de-lobos'), reel('one-beach'),
    car('levada-what-to-bring'), reel('before-you-land'), car('before-you-go'), n('get-the-stamp'), car('where-the-sand-is'), car('madeira-by-weather'),
    car('fireworks-where-to-watch'), post(7), 'marketing/photography/photo-08.jpg', post(6), 'marketing/stamp-of-the-week/week-07.jpg',
    { reel3: true }, 'marketing/photography/photo-04.jpg', post(3), 'marketing/stamp-of-the-week/week-04.jpg', 'marketing/reels/reel-2-cover.png', 'marketing/photography/photo-03.jpg',
  ];
  const frame = path.join(os.tmpdir(), `bruma-grid-${process.pid}.png`);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', '10.5', '-i', path.join(root, 'marketing/reels/reel-3-no-signal-no-account.mp4'), '-frames:v', '1', frame]);
  // The two pinned posts hold the first two squares; the new ones start in the third.
  const cells = ['<i>Pinned</i>', '<i>Pinned</i>', ...squares.map((s) => `<img src="${s.reel3 ? pathToFileURL(frame).href : file(s)}">`)];
  const H = Math.ceil(cells.length / 3) * 484;
  await shoot(`<!doctype html><meta charset="utf-8"><style>${FONTS}body{margin:0;width:1080px;height:${H}px;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#fff}img,i{width:100%;height:480px;object-fit:cover;display:block}i{background:#dfe2e6;font:600 34px/480px Inter;text-align:center;color:#56616d}</style>${cells.join('')}`, H, path.join(root, 'marketing/instagram/january-2027/grid-preview.jpg'));
  rmSync(frame, { force: true });
}

const only = process.argv[2];
if (only === 'grid') { await grid(); process.exit(0); }
if (only && !SETS[only]) throw new Error(`set: ${Object.keys(SETS).join(', ')}`);
for (const [name, set] of Object.entries(SETS)) {
  if (only && only !== name) continue;
  const dir = path.join(root, set.dir);
  mkdirSync(dir, { recursive: true });
  // One split for every photo of a carousel: the high one as soon as a slide explains something.
  const high = set.slides.some((s) => s.explain);
  const jobs = [];
  let ig = 0;
  let tt = 0;
  set.slides.forEach((s) => {
    if (s.clip) s.stillFile = still(s);
    const slide = { ...s, high };
    if (set.cover) jobs.push([slide, true, `${s.name}-cover.jpg`]);
    else {
      const to = s.only ?? set.only;
      const name = (app, i) => (s.name ? `${s.name}${app === 'tiktok' ? '-tiktok' : ''}.jpg` : `${app}-${String(i).padStart(2, '0')}.jpg`);
      if (to !== 'tiktok') jobs.push([slide, false, name('instagram', ig += 1)]);
      if (to !== 'instagram') jobs.push([slide, true, name('tiktok', tt += 1)]);
    }
  });
  for (let i = 0; i < jobs.length; i += 4) {
    await Promise.all(jobs.slice(i, i + 4).map(([s, tall, f]) => shoot(html(s, set.field, tall, set.cover), tall ? 1920 : 1350, path.join(dir, f))));
  }
  for (const s of set.slides) if (s.stillFile) rmSync(s.stillFile, { force: true });
}
