/**
 * The brand kit: what marketing/BRAND.md fixes, as values every generator shares (7 Dec 2026).
 *
 * Palette, the two typefaces, the island outline and the orange trace across it. The carousels
 * (preview-carousels.mjs, look 'brand') and the brand Reels (render-brand-reels.py, through
 * `node tools/lib/brand-kit.mjs`, which writes tools/out/brand/geometry.json) draw from here, so a
 * change to the brand is one change. Colours come from the app's own theme; change BRAND.md first.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mainIslandRings } from './icon-geometry.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

export const PALETTE = {
  trace: '#FF9A3C',  // the line, and at most one word per screen; never a background
  ink: '#1C1C1E',
  paper: '#F5EEDC',
  mist: '#E7E7EE',
  white: '#FFFFFF',
  gold: '#F2B820',   // stamps and the unlock only
};

/** The only two typefaces (BRAND.md §7): Instrument Serif for headlines, Inter for the rest. */
export const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Inter:wght@400;600&display=block';

/**
 * A road across the island, for the end card: Calheta along the south, a little inland, to
 * Machico, then up to the north coast at Santana. A gesture, not a route anyone drove; it reads
 * as "a trip on the island", which is all the card claims.
 */
const TRACE = [
  [-17.17, 32.735], [-17.09, 32.705], [-17.02, 32.68], [-16.95, 32.665], [-16.90, 32.662],
  [-16.84, 32.672], [-16.79, 32.715], [-16.81, 32.76], [-16.87, 32.79],
];

const LAT0 = 32.75;
const K = Math.cos((LAT0 * Math.PI) / 180);
const project = ([lon, lat]) => [lon * K, -lat];

/** Catmull-Rom through the points, sampled densely: a smooth line for both SVG and Python. */
function smooth(points, steps = 24) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(i + 2, points.length - 1)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/**
 * The island fitted into a box of w x h (centred, keeping its shape), as pixel coordinates:
 * { rings: [[[x, y], ...], ...], trace: [[x, y], ...], outlineD, traceD }.
 */
export function island(w, h) {
  const rings = mainIslandRings().map((r) => r.map(project));
  const all = rings.flat();
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const s = Math.min(w / (x1 - x0), h / (y1 - y0));
  const ox = (w - (x1 - x0) * s) / 2, oy = (h - (y1 - y0) * s) / 2;
  const fit = ([x, y]) => [+(ox + (x - x0) * s).toFixed(1), +(oy + (y - y0) * s).toFixed(1)];
  const px = rings.map((r) => r.map(fit));
  const trace = smooth(TRACE.map(project)).map(fit);
  const d = (pts, close) => 'M' + pts.map((p) => p.join(' ')).join('L') + (close ? 'Z' : '');
  return { rings: px, trace, outlineD: px.map((r) => d(r, true)).join(''), traceD: d(trace, false) };
}

/**
 * The island card as inline SVG: the coastline only, thin in Ink, the orange trace over it.
 * The rings are municipalities; stroking them at twice the width and filling them on top hides
 * every border between them and leaves only the coast.
 */
export function islandSvg(w, h, { stroke = 3, trace = 9, fill = PALETTE.paper } = {}) {
  const g = island(w, h);
  // The box grows by the stroke on each side so the coast is not clipped: point (x, y) of
  // island(w, h) sits at (x + stroke, y + stroke) in this SVG, at scale 1.
  return `<svg width="${w + 2 * stroke}" height="${h + 2 * stroke}" viewBox="${-stroke} ${-stroke} ${w + 2 * stroke} ${h + 2 * stroke}" xmlns="http://www.w3.org/2000/svg">
  <path d="${g.outlineD}" fill="${fill}" stroke="${PALETTE.ink}" stroke-width="${stroke * 2}" stroke-linejoin="round"/>
  <path d="${g.outlineD}" fill="${fill}" stroke="${fill}" stroke-width="1.5" stroke-linejoin="round"/>
  ${trace ? `<path d="${g.traceD}" fill="none" stroke="${PALETTE.trace}" stroke-width="${trace}" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
</svg>`;
}

// Run directly: write the geometry the Python renderers need.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = path.join(here, '..', 'out', 'brand');
  mkdirSync(out, { recursive: true });
  // The end card of the Reels: the island 840 wide, its coast drawn by Chrome, the trace by Python.
  writeFileSync(path.join(out, 'geometry.json'), JSON.stringify({
    palette: PALETTE, fonts: FONTS_URL, card: { ...island(840, 420), stroke: 3, svg: islandSvg(840, 420, { trace: 0 }) },
  }));
  console.log('tools/out/brand/geometry.json');
}
