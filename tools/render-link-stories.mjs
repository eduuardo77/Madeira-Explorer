/**
 * A week of Instagram Stories made for the link sticker (marketing/archive/downloads-plan-2026-12-09.md
 * §3 item 4): 3,044 profile visits gave 37 bio link taps in 30 days (the earlier "1 link click" was a different metric), and a sticker is one tap where the bio link
 * is two. Each Story leaves a clear band (y 1180 to 1420 on 1080 x 1920) for the sticker, which
 * the lead adds in the Instagram app (stickers cannot be added from outside it).
 *
 *     node tools/render-link-stories.mjs        -> marketing/stories/link-week/*.jpg
 *
 * BRAND.md: real photos and real app screens (demo data), Instrument Serif hooks of at most
 * eight words, Inter for the rest, no emoji, no dash, no counts; the orange line once, and never
 * beside the app map's own orange (§7, the two oranges).
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { PALETTE, FONTS_URL } from './lib/brand-kit.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const out = path.join(root, 'marketing', 'stories', 'link-week');
const work = path.join(here, 'out', 'link-stories');
mkdirSync(out, { recursive: true });
mkdirSync(work, { recursive: true });
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const photo = (id) => pathToFileURL(path.join(here, 'out', 'photos', `${id}.jpg`)).href;
const screen = (f) => pathToFileURL(path.join(root, 'marketing', 'app-screens', 'v18', f)).href;

// kind 'photo': full bleed; kind 'app': a clean screen in a thin phone outline on Paper.
const STORIES = [
  { id: '1-quanto-ja-viste', kind: 'photo', src: photo('IMG_2665'), place: 'Pico do Areeiro',
    hook: 'Quanto da Madeira já viste mesmo?', sub: 'Liga o Bruma uma vez. O teu mapa enche-se sozinho.' },
  // The viewer, not the map or the passport: those two screens show a count of places (D-114).
  { id: '2-cada-dia', kind: 'app', src: screen('5-viewer.png'),
    hook: 'Cada dia da viagem, desenhado.', sub: 'Revê qualquer dia e partilha-o.', note: 'Dados de demonstração' },
  { id: '3-cada-levada', kind: 'photo', src: photo('IMG_2771'), place: 'Levada do Alecrim',
    hook: 'Cada levada fica desenhada.', sub: 'Percorre-a e o carimbo é teu. A primeira levada é grátis.' },
  { id: '4-um-carimbo', kind: 'photo', src: photo('IMG_2174'), place: 'Miradouro da Rocha do Navio',
    hook: 'Um carimbo por cada sítio.', sub: 'Miradouros, levadas, vilas, praias. O passaporte guarda os que já tens.' },
  { id: '5-este-carimbo', kind: 'photo', src: photo('IMG_2785'), place: 'Piscinas Naturais do Porto Moniz',
    hook: 'Este carimbo ainda não é teu.', sub: 'Chega lá com o Bruma a gravar.' },
  { id: '6-sem-conta', kind: 'photo', src: photo('IMG_1207'), place: 'Santana',
    hook: 'Sem conta. Sem anúncios.', sub: 'A tua viagem nunca nos é enviada. Grátis no Google Play, para Android.' },
  { id: '7-before-you-fly', kind: 'photo', src: photo('IMG_3146'), place: 'Fanal',
    hook: 'Install it before you fly.', sub: 'By the airport, your whole trip is on one map. Free on Google Play, Android.' },
];

const css = `
  @import url('${FONTS_URL}');
  * { margin: 0; box-sizing: border-box; }
  body { width: 1080px; height: 1920px; overflow: hidden; font-family: Inter, sans-serif; }
  .bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .shade { position: absolute; inset: 0;
    background: linear-gradient(180deg, rgba(0,0,0,.62) 0%, rgba(0,0,0,.42) 30%, rgba(0,0,0,.12) 48%, rgba(0,0,0,0) 56%, rgba(0,0,0,0) 74%, rgba(0,0,0,.45) 100%); }
  .top { position: absolute; left: 90px; right: 90px; top: 250px; text-align: center; }
  h1 { font-family: 'Instrument Serif', serif; font-weight: 400; font-size: 100px; line-height: 1.04; letter-spacing: -0.5px; }
  .rule { height: 6px; width: 180px; border-radius: 3px; margin: 34px auto 30px; background: ${PALETTE.trace}; }
  .sub { font-weight: 600; font-size: 44px; line-height: 1.3; }
  .photo h1, .photo .sub { color: ${PALETTE.white}; text-shadow: 0 0 24px rgba(0,0,0,.35); }
  .place { position: absolute; left: 0; right: 0; bottom: 150px; text-align: center; color: ${PALETTE.white};
    font-size: 34px; font-weight: 400; opacity: .9; text-shadow: 0 0 16px rgba(0,0,0,.4); }
  .mark { position: absolute; left: 0; right: 0; bottom: 84px; text-align: center; font-family: 'Instrument Serif', serif; font-size: 52px; }
  .photo .mark { color: ${PALETTE.white}; text-shadow: 0 0 16px rgba(0,0,0,.4); }
  /* The app kind: Paper, the hook above, the phone between hook and the sticker band. */
  .app { background: ${PALETTE.paper}; color: ${PALETTE.ink}; }
  .app .top { top: 150px; }
  .app h1 { font-size: 88px; }
  .app .sub { font-size: 38px; font-weight: 400; margin-top: 26px; color: #3a3a3c; }
  .phone { position: absolute; left: 50%; top: 440px; transform: translateX(-50%); width: 470px; height: 990px;
    border: 3px solid ${PALETTE.ink}; border-radius: 52px; padding: 14px; background: ${PALETTE.ink}; }
  .phone img { width: 100%; height: 100%; object-fit: cover; object-position: top; border-radius: 40px; display: block; }
  .app .mark { color: ${PALETTE.ink}; bottom: 70px; }
  .demo { position: absolute; top: 1446px; left: 0; right: 0; text-align: center; font-size: 26px; color: #6e6e73; }
`;

// Portuguese verbs keep their hyphen but never break a line on it (enche-se).
const nb = (t) => t.replace(/(\p{L})-(\p{L})/gu, '$1‑$2');

function html(s) {
  s = { ...s, hook: nb(s.hook), sub: nb(s.sub) };
  const top = s.kind === 'photo'
    ? `<div class="top"><h1>${s.hook}</h1><div class="rule"></div><p class="sub">${s.sub}</p></div>`
    // No orange rule beside an app screen: the map draws its roads in a different orange (BRAND §7).
    : `<div class="top"><h1>${s.hook}</h1><p class="sub">${s.sub}</p></div>`;
  const body = s.kind === 'photo'
    ? `<img class="bg" src="${s.src}"><div class="shade"></div>${top}<p class="place">${s.place}</p><p class="mark">Bruma</p>`
    : `${top}<div class="phone"><img src="${s.src}"></div><p class="demo">${s.note ?? ''}</p><p class="mark">Bruma</p>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body class="${s.kind}">${body}</body></html>`;
}

for (const s of STORIES) {
  if (/[\u2013\u2014]/.test(s.hook + s.sub)) throw new Error(`${s.id}: a dash`);
  if (s.hook.split(/\s+/).length > 8) throw new Error(`${s.id}: hook over eight words`);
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
