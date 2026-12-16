/**
 * A stamp as SVG markup, from the same element list `ui/StampArt.tsx` draws
 * (`stampArt.stampElements`).
 *
 * For what is drawn outside React: the trip video carries the stamps it shows
 * as images (T-369, D-119: "never redraw one"), and the preview tools draw the
 * same markup (`tools/lib/svg-render.mjs` imports this). One drawing of the
 * list, so the video, the tools and the app cannot disagree.
 *
 * Pure: a design in, a string out.
 */

import { CANVAS, GLOW_PAD_UNITS, stampElements, toPolygon, type Postmark, type StampDesign, type StampElement } from './stampArt.ts';

export function escapeXml(text: string): string {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function attrs(element: Record<string, unknown>): string {
  const out: string[] = [];
  for (const [key, value] of Object.entries(element)) {
    if (key === 'kind' || key === 'text' || key === 'clip' || value === undefined) continue;
    // camelCase to kebab-case: strokeWidth becomes stroke-width.
    out.push(`${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${value}"`);
  }
  return out.join(' ');
}

/**
 * The elements of a drawing as SVG markup, the way the art modules describe
 * them. `clipId` names the clip path an element with `clip: true` uses; a
 * drawing without one passes null.
 */
export function elementsBody(elements: readonly StampElement[] | readonly Record<string, unknown>[], clipId: string | null): string {
  return (elements as readonly Record<string, unknown>[])
    .map((element) => {
      if (element.kind === 'text') {
        const { text, textLength, ...rest } = element;
        // `textLength` and `lengthAdjust` are camelCase in SVG itself.
        const fit = textLength === null || textLength === undefined ? '' : ` textLength="${textLength}" lengthAdjust="spacingAndGlyphs"`;
        return `<text ${attrs(rest)}${fit} text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="700" letter-spacing="0.6">${escapeXml(String(text))}</text>`;
      }
      // Which elements clip is the art module's decision, not this file's.
      const clip = element.clip === true && clipId !== null ? ` clip-path="url(#${clipId})"` : '';
      return `<${String(element.kind)} ${attrs(element)}${clip} />`;
    })
    .join('\n      ');
}

/**
 * One collected or uncollected stamp as a standalone `<svg>`, `sizePx` wide,
 * untilted: the caller turns it by `design.tiltDeg` (an image of an SVG drops
 * a root `style` transform). The viewBox has room for the collected glow.
 *
 * `postmark` is the day it was earned; the trip video passes null, since it
 * shows no dates (D-119).
 */
export function stampSvg(id: string, design: StampDesign, name: string, collected: boolean, sizePx: number, postmark: Postmark | null = null): string {
  const pad = GLOW_PAD_UNITS;
  const clipId = `panel-${id.replace(/[^A-Za-z0-9_-]/g, '_')}`;
  const body = elementsBody(stampElements(design, name, collected, postmark), clipId);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="${-pad} ${-pad} ${CANVAS + 2 * pad} ${CANVAS + 2 * pad}">
      <defs><clipPath id="${clipId}"><polygon points="${toPolygon(design.panel)}" /></clipPath></defs>
      ${body}
    </svg>`;
}
