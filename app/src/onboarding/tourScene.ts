/**
 * The tutorial's one scene (T-347, the lead's ask: "more interactive", one
 * scene rather than three boxes of pictures).
 *
 * Three pages over one picture: the island with its roads drawing themselves
 * (page 1), a close-up where three stamps land (page 2), the island raised and
 * small with the stamps flown into a passport page (page 3). This module works
 * out the geometry: the island and the route in the scene's own units, each
 * page's camera, where every stamp sits. `Tour.tsx` moves between them.
 *
 * The island is the regions' outlines (`islandSilhouette.ts`), the route and the
 * places come from `content/tour.json` and the content pack (D-017: no island
 * knowledge in `app/`). Pure: no React, no `i18n/index.ts`.
 */

import type { Region } from '../content/regionPack.ts';
import { islandProjection } from './islandSilhouette.ts';

export type LonLat = [number, number];

/** `content/tour.json`, parsed. */
export type TourPack = {
  /** The three places whose stamps land on page 2. */
  landing: string[];
  /** Two more collected stamps, flown into the passport on page 3. */
  passport: string[];
  /** Places waiting in grey in the passport. */
  waiting: string[];
  /** The roads page 1 draws, in the order they draw. */
  route: LonLat[][];
};

const isLonLat = (v: unknown): v is LonLat =>
  Array.isArray(v) && v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number' &&
  Number.isFinite(v[0]) && Number.isFinite(v[1]);
const isIds = (v: unknown): v is string[] => Array.isArray(v) && v.every((id) => typeof id === 'string');

/** Null for anything not shaped as `tour.json`: the tutorial then keeps its plain pages. */
export function parseTourPack(raw: unknown): TourPack | null {
  if (raw === null || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!isIds(r.landing) || !isIds(r.passport) || !isIds(r.waiting) || !Array.isArray(r.route)) return null;
  const route = r.route.filter((run): run is LonLat[] => Array.isArray(run) && run.length >= 2 && run.every(isLonLat));
  if (route.length === 0 || r.landing.length === 0) return null;
  return { landing: r.landing, passport: r.passport, waiting: r.waiting, route };
}

/**
 * A page's camera over the map layer. The layer is the scene's size and is
 * moved as a whole: a point `p` of it is shown at `centre + (tx, ty) +
 * scale * (p - centre)`, which is what a translate then a scale about the
 * view's centre does.
 */
export type Camera = { tx: number; ty: number; scale: number };

export type ScenePlace = { id: string; x: number; y: number };

export type TourScene = {
  width: number;
  height: number;
  /** The island, one path per municipality, drawn `islandShift` to the right. */
  island: string[];
  islandShift: number;
  /** The route, each run with its length and its share of the drawing (0 to 1). */
  runs: Array<{ d: string; length: number; from: number; to: number }>;
  /** Page 2's stamps, where they land on the map. */
  landing: ScenePlace[];
  /** Page 3's other two collected stamps, on the map. */
  passport: ScenePlace[];
  /** One camera per page. */
  cameras: [Camera, Camera, Camera];
  /** The passport page on page 3. */
  card: { x: number; y: number; width: number; height: number };
  /** Its slots' centres, in scene units: the collected first, then the waiting. */
  slots: Array<{ x: number; y: number }>;
  /** A stamp's size in the passport. */
  slotStamp: number;
};

/** Room each side of the island on page 1. */
const SIDE = 16;
/** The close-up never zooms more than this: the island's own detail runs out. */
const MAX_ZOOM = 2.6;
/** Page 3: the island's scale, and its top's distance from the scene's top. */
const RAISED_SCALE = 0.5;
const RAISED_TOP = 6;
/** Room the close-up keeps round the landing places, for the stamps above them. */
export const LANDING_ROOM = { x: 70, top: 120, bottom: 40 };
/** The passport page's header, and its margins. */
const CARD_SIDE = 24;
const CARD_HEAD = 30;
const CARD_PAD = 8;

/** Where a camera shows a point of the map layer. */
export function onScreen(camera: Camera, width: number, height: number, x: number, y: number): [number, number] {
  return [width / 2 + camera.tx + camera.scale * (x - width / 2), height / 2 + camera.ty + camera.scale * (y - height / 2)];
}

/** The camera that shows map point (x, y) at screen point (sx, sy), at `scale`. */
function cameraOn(width: number, height: number, x: number, y: number, sx: number, sy: number, scale: number): Camera {
  return { tx: sx - width / 2 - scale * (x - width / 2), ty: sy - height / 2 - scale * (y - height / 2), scale };
}

const pathOf = (points: Array<[number, number]>) =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;

/**
 * The scene for a `width` by `height` box, or null when there is nothing to
 * draw it from (no island, no route, a place the pack does not have).
 */
export function tourScene(input: {
  regions: readonly Region[];
  pack: TourPack;
  /** Each place's position, by id, from the content pack. */
  places: ReadonlyMap<string, LonLat>;
  width: number;
  height: number;
}): TourScene | null {
  const { width, height, pack } = input;
  const projection = islandProjection(input.regions, width - 2 * SIDE, height);
  if (projection === null) return null;
  const project = ([lon, lat]: LonLat): [number, number] => {
    const [x, y] = projection.project(lon, lat);
    return [x + SIDE, y];
  };
  const placeAt = (id: string): ScenePlace | null => {
    const at = input.places.get(id);
    if (at === undefined) return null;
    const [x, y] = project(at);
    return { id, x, y };
  };
  const landing = pack.landing.map(placeAt);
  const passport = pack.passport.map(placeAt);
  if (landing.some((p) => p === null) || passport.some((p) => p === null)) return null;

  // The route, thinned to what shows at the close-up's zoom.
  const projected = pack.route.map((run) => {
    const kept: Array<[number, number]> = [];
    for (const point of run.map(project)) {
      const last = kept[kept.length - 1];
      if (last === undefined || Math.hypot(point[0] - last[0], point[1] - last[1]) >= 0.4) kept.push(point);
    }
    return kept;
  }).filter((run) => run.length >= 2);
  if (projected.length === 0) return null;
  const lengths = projected.map((run) =>
    run.slice(1).reduce((sum, point, i) => sum + Math.hypot(point[0] - run[i][0], point[1] - run[i][1]), 0)
  );
  const total = lengths.reduce((a, b) => a + b, 0) || 1;
  let done = 0;
  const runs = projected.map((run, i) => {
    const from = done / total;
    done += lengths[i];
    return { d: pathOf(run), length: lengths[i], from, to: done / total };
  });

  // Page 1: the whole island, as drawn.
  const whole: Camera = { tx: 0, ty: 0, scale: 1 };

  // Page 2: close on the landing places, with room above them for the stamps.
  const land = landing as ScenePlace[];
  const minX = Math.min(...land.map((p) => p.x));
  const maxX = Math.max(...land.map((p) => p.x));
  const minY = Math.min(...land.map((p) => p.y));
  const maxY = Math.max(...land.map((p) => p.y));
  const zoom = Math.max(
    1,
    Math.min(
      MAX_ZOOM,
      (width - 2 * LANDING_ROOM.x) / Math.max(1, maxX - minX),
      (height - LANDING_ROOM.top - LANDING_ROOM.bottom) / Math.max(1, maxY - minY)
    )
  );
  const close = cameraOn(
    width, height,
    (minX + maxX) / 2, (minY + maxY) / 2,
    width / 2, LANDING_ROOM.top + (height - LANDING_ROOM.top - LANDING_ROOM.bottom) / 2,
    zoom
  );

  // Page 3: the island small at the top, the passport page under it.
  const islandMid = projection.top + projection.height / 2;
  const raised = cameraOn(width, height, width / 2, islandMid, width / 2, RAISED_TOP + (projection.height * RAISED_SCALE) / 2, RAISED_SCALE);
  const cardY = Math.round(RAISED_TOP + projection.height * RAISED_SCALE * 0.75);
  const card = { x: CARD_SIDE, y: cardY, width: width - 2 * CARD_SIDE, height: height - cardY };
  const cell = Math.min((card.width - 2 * CARD_PAD) / 3, (card.height - CARD_HEAD - CARD_PAD) / 3);
  const gridLeft = card.x + (card.width - 3 * cell) / 2;
  const slots = Array.from({ length: 9 }, (_, i) => ({
    x: gridLeft + cell * ((i % 3) + 0.5),
    y: card.y + CARD_HEAD + cell * (Math.floor(i / 3) + 0.5),
  }));

  return {
    width,
    height,
    island: projection.paths,
    islandShift: SIDE,
    runs,
    landing: land,
    passport: passport as ScenePlace[],
    cameras: [whole, close, raised],
    card,
    slots,
    slotStamp: Math.floor(cell * 0.92),
  };
}
