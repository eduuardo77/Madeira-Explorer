/**
 * The map's bottom edge: options for the project lead (1 Dec 2026).
 *
 *     node tools/preview-map-bottom-options.mjs <map.png>
 *     → tools/out/map-bottom-options.html
 *
 * The map is drawn under four layers at its foot: the passport stamp with its
 * counts, *Centrar*, the status or progress strip, and *Começar passeio*. Each
 * is as small as the lead agreed (D-090, D-095); the height comes from the
 * stacking, about 239 dp of a 780 dp screen. These options move the same
 * pieces, at the same sizes, and change nothing else.
 *
 * Drawn over a P30 shot of the map (1080 x 2340, shown at 1/3, so 1 px here is
 * 1 dp), taken with automatic recording on. Its foot is open sea, so the old
 * chrome is painted out with the sea's own colour; the Google logo is kept.
 * Today's stamp and button are the shot's own pixels; the rest uses the colours
 * sampled from the same shot (the strip #EEEFF2, the blue #0A5AAE, the green
 * #166934, which is `colors.good`). The chosen one is built in `PrimaryOverlay`
 * and seen on the P30.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const shot = process.argv[2];
if (!shot) {
  console.error('usage: preview-map-bottom-options.mjs <map.png>');
  process.exit(1);
}
const map = `data:image/png;base64,${readFileSync(shot).toString('base64')}`;

const SEA = '#8DD9ED';
const STRIP = '#EEEFF2';
const INK = '#1C1C1E';
const MUTED = '#5C5C63';
const BLUE = '#0A5AAE';
const GREEN = '#166934';

/** A piece of the shot, in its own pixels, placed at (x, y) dp. */
function sprite(px, x, y) {
  const [x0, y0, x1, y1] = px;
  const w = (x1 - x0) / 3;
  const h = (y1 - y0) / 3;
  return `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:url(${map}) -${x0 / 3}px -${y0 / 3}px / 360px 780px"></div>`;
}
// From the P30's uiautomator dump of the same screen.
const STAMP = [48, 1623, 351, 1926];
const BUTTON = [48, 2088, 1032, 2244];
const CENTRAR = [390, 1782, 690, 1878];

const paintOut = (top) =>
  `<div style="position:absolute;left:0;top:${top}px;width:360px;height:${752 - top}px;background:${SEA}"></div>`;

/**
 * The status strip. In a narrow column the words take two lines, and *A registar
 * automaticamente* alone is 201 dp on the P30, too wide beside the stamp; so the
 * narrow form says *Registo automático*, a wording change for the lead to judge.
 */
function strip(x, y, w, twoLines) {
  const h = twoLines ? 52 : 38;
  const today = `<span style="color:${MUTED};font-weight:400">260 m hoje</span>`;
  const body = twoLines
    ? `<div><span class="dot"></span>Registo automático</div><div style="padding-left:16px">${today}</div>`
    : `<div style="display:flex;justify-content:space-between;width:100%"><span><span class="dot"></span>A registar automaticamente</span>${today}</div>`;
  return `<div class="strip" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">${body}</div>`;
}

function walk(x, y, w) {
  return `<div class="walk" style="left:${x}px;top:${y}px;width:${w}px"><span class="play"></span>Começar passeio</div>`;
}

function roundCentrar(x, y) {
  return `<div class="round" style="left:${x}px;top:${y}px" aria-label="Centrar">
    <svg width="18" height="18" viewBox="0 0 24 24"><path d="M21 3 3 10.5l7.5 3 3 7.5z" fill="${BLUE}"/></svg></div>`;
}

const options = [
  {
    name: 'Today',
    chrome: 239,
    why: 'Four layers stacked: the stamp row, the strip, the button.',
    risk: '',
    draw: '',
  },
  {
    name: 'A · the strip joins the stamp',
    chrome: 209,
    why: 'The status or progress moves into the stamp\'s row, where Centrar was; Centrar becomes a round button at the row\'s right.',
    risk: 'Saves 30 dp. The strip needs two lines and shorter words (<i>Registo automático</i>) beside the stamp. The stamp stays 16 dp above the button.',
    draw:
      paintOut(530) +
      sprite(STAMP, 16, 579) +
      strip(129, 628, 215, true) +
      roundCentrar(300, 571) +
      sprite(BUTTON, 16, 696),
  },
  {
    name: 'B · the stamp beside the button',
    chrome: 190,
    why: 'The stamp sits at the foot, left of the strip and the button; Centrar is a round button above them, right.',
    risk: 'Saves 49 dp, and 106 dp over the left two thirds. The same shorter words as A. The button is 207 dp wide, not full width, and has the stamp 16 dp to its left: the one control that must never be pressed by accident gains a neighbour.',
    draw:
      paintOut(530) +
      sprite(STAMP, 16, 647) +
      strip(137, 640, 207, true) +
      roundCentrar(300, 586) +
      walk(137, 696, 207),
  },
  {
    name: 'C · the status goes to the top',
    chrome: 201,
    why: 'What the recorder is doing moves up beside the settings button; the foot keeps the stamp, Centrar and the button.',
    risk: 'Saves 38 dp at the foot but adds a pill at the top. Only the status moves up: a place\'s progress strip would stay at the foot when it shows.',
    draw:
      paintOut(530) +
      `<div class="strip" style="left:80px;top:52px;width:264px;height:52px"><div><span class="dot"></span>A registar automaticamente</div><div style="padding-left:16px;color:${MUTED};font-weight:400">260 m hoje</div></div>` +
      sprite(STAMP, 16, 579) +
      sprite(CENTRAR, 130, 632) +
      sprite(BUTTON, 16, 696),
  },
];

const frames = options
  .map(
    (o) => `<figure>
  <div class="phone"><img src="${map}" width="360" height="780" alt="">${o.draw}
    <div class="ruler" style="top:${780 - o.chrome}px"></div></div>
  <figcaption><b>${o.name}</b><span class="dp">${o.chrome} dp of 780 under the map's chrome at the foot</span>
  <p>${o.why}</p>${o.risk ? `<p class="risk">${o.risk}</p>` : ''}</figcaption>
</figure>`
  )
  .join('\n');

const html = `<!doctype html><meta charset="utf-8"><title>Map bottom options</title>
<style>
  body { margin: 0; padding: 24px; background: #1C1C1E; color: #F2F2F7; font: 14px/1.4 Roboto, 'Segoe UI', sans-serif; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .lead { color: #D1D1D6; margin: 0 0 20px; max-width: 1500px; }
  .row { display: flex; gap: 24px; align-items: flex-start; }
  figure { margin: 0; width: 360px; }
  .phone { position: relative; width: 360px; height: 780px; overflow: hidden; border-radius: 18px; }
  .phone img { display: block; }
  .ruler { position: absolute; left: 0; right: 0; border-top: 2px dashed #E5484D; }
  figcaption { margin-top: 10px; }
  figcaption b { display: block; font-size: 16px; }
  .dp { color: #FFD479; font-size: 13px; }
  figcaption p { margin: 6px 0 0; color: #D1D1D6; }
  .risk { color: #FFB4A8 !important; }
  .strip { position: absolute; box-sizing: border-box; background: ${STRIP}; border-radius: 14px; padding: 6px 12px;
    display: flex; flex-direction: column; justify-content: center; color: ${INK}; font-size: 14px; font-weight: 600; line-height: 19px; }
  .dot { display: inline-block; width: 8px; height: 8px; border-radius: 4px; background: ${GREEN}; margin-right: 8px; vertical-align: 1px; }
  .walk { position: absolute; height: 52px; border-radius: 26px; background: ${GREEN}; color: #FFF; font-size: 16px; font-weight: 600;
    display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 1px 3px rgba(0,0,0,.18); }
  .play { width: 0; height: 0; border-left: 10px solid #FFF; border-top: 6px solid transparent; border-bottom: 6px solid transparent; }
  .round { position: absolute; width: 44px; height: 44px; border-radius: 22px; background: ${STRIP}; display: flex; align-items: center; justify-content: center; }
</style>
<h1>The map's bottom edge</h1>
<p class="lead">Every piece keeps the size agreed in D-090 and D-095; only where they sit changes. The red line is the top of the chrome at the foot. P30 shot, 1 Dec 2026, automatic recording on.</p>
<div class="row">${frames}</div>`;

mkdirSync(path.join(here, 'out'), { recursive: true });
const out = path.join(here, 'out', 'map-bottom-options.html');
writeFileSync(out, html);
console.log(out);
