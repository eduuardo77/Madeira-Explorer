/**
 * A week of Instagram Stories made for the link sticker (marketing/archive/downloads-plan-2026-12-09.md
 * §3 item 4): 3,044 profile visits gave 37 bio link taps in 30 days (the earlier "1 link click" was a
 * different metric), and a sticker is one tap where the bio link is two. Each Story leaves a clear band (y 1180 to 1420 on 1080 x 1920) for the sticker, which
 * the lead adds in the Instagram app (stickers cannot be added from outside it).
 *
 *     node tools/render-link-stories.mjs        -> marketing/stories/link-week/*.jpg
 *
 * The Play Store identity of marketing/BRAND.md §7 (16 Dec 2026), from tools/lib/cards.mjs: the hook,
 * at most eight words, on the colour field that matches its subject, the photo or the app's phone
 * below. No emoji, no dash, no counts. The seven JPEGs in the folder are the 9 Dec ones, in the
 * look retired since, until this runs again.
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { CARD_CSS, CARD_FONTS, photoCard } from './lib/cards.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const out = path.join(root, 'marketing', 'stories', 'link-week');
const work = path.join(here, 'out', 'link-stories');
mkdirSync(out, { recursive: true });
mkdirSync(work, { recursive: true });
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ICON = pathToFileURL(path.join(root, 'app', 'assets', 'icon.png')).href;
const photo = (id) => pathToFileURL(path.join(here, 'out', 'photos', `${id}.jpg`)).href;
const screen = (f) => pathToFileURL(path.join(root, 'marketing', 'app-screens', 'v18', f)).href;

// kind 'photo': the photo under the field; kind 'app': a clean screen in the phone, across the cut.
const STORIES = [
  { id: '1-quanto-ja-viste', subject: 'roads', kind: 'photo', src: photo('IMG_2665'), place: 'Pico do Areeiro',
    hook: 'Quanto da Madeira <em>já viste mesmo?</em>', sub: 'Liga o Bruma uma vez. O teu mapa enche-se sozinho.' },
  // The viewer, not the map or the passport: those two screens show a count of places (D-114).
  { id: '2-cada-dia', subject: 'sharing', kind: 'app', src: screen('5-viewer.png'),
    hook: 'Cada dia da viagem, <em>desenhado.</em>', sub: 'Revê qualquer dia e partilha-o.', note: 'Dados de demonstração' },
  { id: '3-cada-levada', subject: 'levadas', kind: 'photo', src: photo('IMG_2771'), place: 'Levada do Alecrim',
    hook: 'Cada levada <em>fica desenhada.</em>', sub: 'Percorre-a e o carimbo é teu. A primeira levada é grátis.' },
  { id: '4-um-carimbo', subject: 'stamps', kind: 'photo', src: photo('IMG_2174'), place: 'Miradouro da Rocha do Navio',
    hook: 'Um carimbo <em>por cada sítio.</em>', sub: 'Miradouros, levadas, vilas, praias. O passaporte guarda os que já tens.' },
  { id: '5-este-carimbo', subject: 'stamps', kind: 'photo', src: photo('IMG_2785'), place: 'Piscinas Naturais do Porto Moniz',
    hook: 'Este carimbo <em>ainda não é teu.</em>', sub: 'Chega lá com o Bruma a gravar.' },
  { id: '6-sem-conta', subject: 'privacy', kind: 'photo', src: photo('IMG_1207'), place: 'Santana',
    hook: 'Sem conta. <em>Sem anúncios.</em>', sub: 'A tua viagem nunca nos é enviada. Mapa grátis no Google Play, para Android.' },
  { id: '7-before-you-fly', subject: 'roads', kind: 'photo', src: photo('IMG_3146'), place: 'Fanal',
    hook: 'Install it <em>before you fly.</em>', sub: 'By the airport, your whole trip is on one map. Free map on Google Play, Android.' },
];

const css = `
  @import url('${CARD_FONTS}');
  * { margin: 0; box-sizing: border-box; }
  body { width: 1080px; height: 1920px; overflow: hidden; }
  ${CARD_CSS}
  /* A Story: clear of the profile bar (top 250) and of the reply bar; the sticker band stays free. */
  .tall .pcard { --top: 250px; --field: 820px; --bot: 150px; --right: 86px; }
  .phone { position: absolute; left: 150px; top: 700px; width: 780px; height: 1693px; border: 20px solid #111; border-radius: 109px;
    background: #111; overflow: hidden; box-shadow: 0 86px 173px -52px rgba(0,0,0,.35); }
  .phone img { width: 100%; display: block; }
  .app { --c: #5b3f9e; }
  .app::after { content: ''; position: absolute; left: 0; right: 0; top: 1071px; bottom: 0; background: #fff; }
  .app .phone { z-index: 2; }
  .demo { position: absolute; left: 86px; right: 86px; top: 190px; font: 600 28px/1.3 Inter, sans-serif; opacity: .72; }
`;

// Portuguese verbs keep their hyphen but never break a line on it (enche-se).
const nb = (t) => t.replace(/(\p{L})-(\p{L})/gu, '$1‑$2');

function html(s) {
  s = { ...s, hook: nb(s.hook), sub: nb(s.sub) };
  const body = s.kind === 'photo'
    ? photoCard({ subject: s.subject, title: s.hook, line: s.sub, photo: s.src, where: s.place, icon: ICON })
    : `<div class="pcard app"><p class="demo">${s.note ?? ''}</p><div class="phead"><div class="ptitle">${s.hook}</div><div class="pline">${s.sub}</div></div>
       <div class="phone"><img src="${s.src}"></div></div>`;
  return `<!doctype html><html class="tall"><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`;
}

for (const s of STORIES) {
  if (/[\u2013\u2014]/.test(s.hook + s.sub)) throw new Error(`${s.id}: a dash`);
  if (s.hook.replace(/<\/?em>/g, '').split(/\s+/).length > 8) throw new Error(`${s.id}: hook over eight words`);
  const page = path.join(work, `${s.id}.html`);
  writeFileSync(page, html(s), 'utf8');
  const png = path.join(work, `${s.id}.png`);
  if (existsSync(png)) rmSync(png);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
    '--window-size=1080,1920', '--virtual-time-budget=8000', `--screenshot=${png}`, pathToFileURL(page).href], { stdio: 'ignore' });
  execFileSync('python', ['-c', `from PIL import Image; Image.open(r'${png}').convert('RGB').save(r'${path.join(out, s.id + '.jpg')}', quality=92)`]);
  console.log(`marketing/stories/link-week/${s.id}.jpg`);
}

// A sheet of all seven at 360 px wide, to judge them the way they are seen.
execFileSync('python', ['-c', `
from PIL import Image; import glob
fs = sorted(glob.glob(r'${out}/*.jpg')); fs = [f for f in fs if 'sheet' not in f]
w, h = 360, 640; sheet = Image.new('RGB', (w * len(fs) + 10 * (len(fs) - 1), h), 'white')
for i, f in enumerate(fs): sheet.paste(Image.open(f).resize((w, h)), (i * (w + 10), 0))
sheet.save(r'${path.join(work, 'sheet.jpg')}', quality=88)
`]);
console.log('tools/out/link-stories/sheet.jpg');
