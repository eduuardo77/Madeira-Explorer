// The frame and where text may go. Pure: no React, no Remotion, so it is tested under Node.
//
// Instagram covers parts of a Reel with its own buttons and caption. The margins below are Meta's
// ad-spec figures (14% top, 35% bottom, 6% sides) plus the button rail on the right; they are
// third-party numbers, not an Instagram promise, so the slots sit well inside them.

export const W = 1080;
export const H = 1920;
export const FPS = 30;

export const SAFE = {top: 270, bottom: 670, left: 65, right: 120} as const;

export type Box = {x: number; y: number; w: number; h: number};

// The safe rectangle: anything a viewer must read sits inside it.
export const SAFE_BOX: Box = {
  x: SAFE.left,
  y: SAFE.top,
  w: W - SAFE.left - SAFE.right,
  h: H - SAFE.top - SAFE.bottom,
};

// Text slots. Centred on the frame (x 120 to 960), so the right-hand button rail is clear.
export const SLOTS = {
  hook: {x: 120, y: 300, w: 840, h: 380},
  center: {x: 120, y: 760, w: 840, h: 380},
  caption: {x: 120, y: 1010, w: 840, h: 170},
  // The demo-data note under an app screen (BRAND §8: app on screen shows demo data only).
  note: {x: 120, y: 1190, w: 840, h: 50},
  // The same note over the app's trip video: the strip of sea between its figures and the island.
  sea: {x: 120, y: 650, w: 840, h: 50},
  // The map's makers, under a two line hook: required wherever trip:<scene> footage shows without its own last card.
  credit: {x: 120, y: 545, w: 840, h: 40},
  // On the colour field above the phone (template Phone): left aligned, two lines, the second quieter.
  field: {x: 86, y: 275, w: 860, h: 215},
  // The demo-data note between them.
  demo: {x: 86, y: 500, w: 860, h: 40},
} as const satisfies Record<string, Box>;

// The phone's screen in the template Phone, before the camera goes into it.
export const PHONE = {x: 160, y: 585, w: 760, bezel: 20, radius: 84} as const;

export type SlotName = keyof typeof SLOTS;

export const inside = (inner: Box, outer: Box): boolean =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.w <= outer.x + outer.w &&
  inner.y + inner.h <= outer.y + outer.h;

// Type sizes and line limits per text style.
export const TYPE = {
  hook: {family: 'headline', maxSize: 92, minSize: 64, maxLines: 2},
  caption: {family: 'sans', maxSize: 58, minSize: 44, maxLines: 2},
  note: {family: 'sans', maxSize: 30, minSize: 26, maxLines: 1},
  credit: {family: 'sans', maxSize: 26, minSize: 20, maxLines: 1},
} as const;

export const COLOURS = {
  green: '#1F6F4A',
  ink: '#1C1C1E',
  mist: '#E7E7EE',
  white: '#FFFFFF',
  gold: '#F2B820',
} as const;

export const END_CARD_SECONDS = 1.2;
