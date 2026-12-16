/**
 * A trip, as the job the native video view plays and exports (T-329, D-112).
 *
 * Everything the phone needs to draw the video you keep, frame by frame:
 *   - the camera of each frame (`videoCamera.ts`, settled on the whole trip at
 *     the close and held through the end card), in MapLibre zoom;
 *   - what is drawn over the map on each frame (`videoOverlay.ts`);
 *   - the pen's strokes (`pacedFilm.ts`), in 1e-5 degrees, and their times;
 *   - the watermark's island and the app's name.
 *
 * The native side (`modules/video-export`) decides how things look and nothing
 * else: what shows and when is all here, tested, and the same output the
 * sketch in `tools/` draws and the spike measured on the P30.
 *
 * Pure: the trip's roads (already masked, D-040), awards and figures in.
 */

import { APP_NAME } from '../brand.ts';
import type { Language } from '../i18n/languages.ts';
import type { Film } from './frame.ts';
import { headAt, planPacedFilm, type PacedAward, type PacedFilm, type TimedRoad } from './pacedFilm.ts';
import { orbitBearings, zoomToHoldPoints } from './videoCamera.ts';
import { drapePieces, type Box } from './videoMist.ts';
import { overlayAt, planOverlay, type InfoMode, type OverlayFrame, type Tier } from './videoOverlay.ts';
import { closenessAt, DRAW_FROM_MS, DRAW_TO_MS, NORTH_UP_MS, roadClockAt, tiltAt, TRIP_VIDEO_MS } from './tripTimeline.ts';

/** The video's frame, in points: 9:16, as phones show stories and reels. */
export const VIDEO_WIDTH = 360;
export const VIDEO_HEIGHT = 640;
/** Points to pixels: 1080 x 1920. */
export const VIDEO_PIXEL_RATIO = 3;
/**
 * Frames a second. 60 since T-367 (15 Dec 2026; the lead: "the video movement is
 * still a bit choppy"): a rendered map has no motion blur, so at 30 a moving
 * camera steps, plainly, on phones whose screens run at 60 or more.
 */
export const VIDEO_FPS = 60;

export type CameraChoice = 'normal' | 'close';

export type VideoChoices = { info: InfoMode; camera: CameraChoice };

export type VideoJobInput = {
  film: Film;
  /** The trip's roads as the masked export gives them (`exportRoadSegments`). */
  roads: readonly TimedRoad[];
  awards: readonly PacedAward[];
  placeNames: ReadonlyMap<string, string>;
  /** The trip's lit road, km, each road once (the passport's figure, D-101). */
  totalKm: number;
  firstTs: number;
  lastTs: number;
  /** A fix's local day, `YYYY-MM-DD`. */
  dayKey: (ts: number) => string;
  language: Language;
  /** The destination's name, from content (D-017). */
  title: string;
  /** Who made the terrain, for the credit (`map/reliefCredit`); NASA SRTM when not given. */
  relief?: string;
  /** Who made the satellite ground, for the credit (`map/reliefCredit`); none when absent. */
  imagery?: string;
  /** Each municipality's outline on the main island, [lon, lat], for the watermark. */
  islandOutlines: ReadonlyArray<ReadonlyArray<readonly [number, number]>>;
  /**
   * The baked mist of the trip's island (`tools/bake-mist.mjs`): its box and
   * size, which the textures were drawn to. Absent, no mist.
   */
  mist?: { box: Box; width: number; height: number };
  tier: Tier;
  /** Still asked by the save screen; D-119 removes both choices (phase 3). The camera is the orbit. */
  choices: VideoChoices;
};

export type VideoJob = {
  width: number;
  height: number;
  pixelRatio: number;
  fps: number;
  appName: string;
  durationMs: number;
  /**
   * [atMs, lon, lat, zoom (MapLibre, one less than Google's), bearing (degrees,
   * the way the camera faces, unwrapped: it turns, T-369), pitch (degrees), top
   * padding (points: the centre that far below the middle, doubled), the road's
   * clock (ms: the roads and the mist as the pen had them then; a clock earlier
   * than the frame before is the cut to mist)] per frame.
   */
  frames: [number, number, number, number, number, number, number, number][];
  /** The mist's canvas and where each piece of it is draped (`videoMist.drapePieces`); null without one. */
  mist: { box: Box; width: number; height: number; pieces: ReturnType<typeof drapePieces> } | null;
  overlays: OverlayFrame[];
  /** The pen's strokes: points in 1e-5 degrees, [lon, lat], and when the pen reaches each. */
  strokes: { c: [number, number][]; t: number[] }[];
  /** The main island in a 100-wide box, as rings of [x, y]. */
  glyph: { width: number; height: number; rings: [number, number][][] };
};

const MS_PER_DAY = 86_400_000;

/**
 * The part of a job that the choices do not change: the pen's pacing (most of
 * the work, 0.8 s on the P30 for the lead's trip), its strokes as sent, the
 * watermark. Made once per trip, so a change of *Informação* or *Câmara*
 * only redoes the camera and the overlay.
 */
export type PreparedVideo = {
  paced: PacedFilm;
  drawStartMs: number;
  finaleAtMs: number;
  strokes: VideoJob['strokes'];
  glyph: VideoJob['glyph'];
};

export function prepareVideo(input: Omit<VideoJobInput, 'choices' | 'tier'>): PreparedVideo {
  // The pen keeps the trip video's own time (T-369), whatever the film's length.
  const drawStartMs = DRAW_FROM_MS;
  const finaleAtMs = DRAW_TO_MS;
  const paced = planPacedFilm({
    roads: input.roads,
    awards: input.awards,
    drawFromMs: drawStartMs,
    drawMs: finaleAtMs - drawStartMs,
    dayKey: input.dayKey,
    tripStartKey: input.dayKey(input.firstTs),
    totalKm: input.totalKm,
  });
  return {
    paced,
    drawStartMs,
    finaleAtMs,
    strokes: paced.strokes.map((stroke) => {
      const times = stroke.quiet ? sweepTimes(stroke.coordinates, stroke.timesMs[0], QUIET_SWEEP_MS) : stroke.timesMs;
      const split = splitByTime(stroke.coordinates, times, 1000 / VIDEO_FPS);
      return {
        c: split.coordinates.map(([lon, lat]) => [Math.round(lon * 1e5), Math.round(lat * 1e5)]),
        t: split.timesMs.map(Math.round),
      };
    }),
    glyph: islandGlyph(input.islandOutlines),
  };
}

/**
 * How long a day's quiet roads take to sweep in, ms (T-367). They used to land
 * in one frame as the day closed, the one burst left once the pen's road was
 * cut to frames: 150 points of road at once on the lead's 8 Dec video.
 */
export const QUIET_SWEEP_MS = 600;

/** Times along a line, from `fromMs`, spread by distance over `overMs`. */
export function sweepTimes(coordinates: readonly (readonly [number, number])[], fromMs: number, overMs: number): number[] {
  const along = [0];
  for (let k = 1; k < coordinates.length; k += 1) {
    const [ax, ay] = coordinates[k - 1];
    const [bx, by] = coordinates[k];
    along.push(along[k - 1] + Math.hypot((bx - ax) * Math.cos((ay * Math.PI) / 180), by - ay));
  }
  const total = along[along.length - 1];
  return along.map((a) => fromMs + (total > 0 ? (a / total) * overMs : 0));
}

/**
 * A stroke with points added so no piece takes the pen longer than `maxMs`.
 *
 * The renderer switches a piece on whole once the pen reaches its far end. A
 * simplified road is long straight pieces, so the road arrived in bursts behind
 * a pen that glided: on the 8 Dec day video, frames alternated between no new
 * road and 30 to 54 new pixels (T-367, 15 Dec 2026). Cut to a frame each, the
 * road keeps up with the pen. Pieces drawn at once (equal times) are left whole.
 */
export function splitByTime(
  coordinates: readonly (readonly [number, number])[],
  timesMs: readonly number[],
  maxMs: number,
): { coordinates: [number, number][]; timesMs: number[] } {
  const outC: [number, number][] = [];
  const outT: number[] = [];
  for (let k = 0; k < coordinates.length; k += 1) {
    if (k > 0) {
      const [ax, ay] = coordinates[k - 1];
      const [bx, by] = coordinates[k];
      const ta = timesMs[k - 1];
      const tb = timesMs[k];
      const pieces = Math.ceil((tb - ta) / maxMs);
      for (let j = 1; j < pieces; j += 1) {
        const u = j / pieces;
        outC.push([ax + (bx - ax) * u, ay + (by - ay) * u]);
        outT.push(ta + (tb - ta) * u);
      }
    }
    outC.push([coordinates[k][0], coordinates[k][1]]);
    outT.push(timesMs[k]);
  }
  return { coordinates: outC, timesMs: outT };
}

/**
 * The trip video (T-369, D-119): 15 s, the camera turning round the trip as the
 * pen draws it under the mist. Pass `prepared` (`prepareVideo`) to skip redoing the pacing.
 */
export function buildVideoJob(input: VideoJobInput, prepared: PreparedVideo = prepareVideo(input)): VideoJob {
  const { film } = input;
  const { paced, drawStartMs, finaleAtMs } = prepared;
  const finale = film.scenes.find((scene) => scene.kind === 'finale');
  const durationMs = TRIP_VIDEO_MS;

  // The old overlay is kept for the pen's head and the credit only; the new words come in phase 3.
  const plan = planOverlay({
    language: input.language,
    title: input.title,
    firstTs: input.firstTs,
    lastTs: input.lastTs,
    tripDays: Math.round((Date.parse(`${input.dayKey(input.lastTs)}T00:00:00Z`) - Date.parse(`${input.dayKey(input.firstTs)}T00:00:00Z`)) / MS_PER_DAY) + 1,
    paced,
    placeNames: input.placeNames,
    collected: finale?.kind === 'finale' ? finale.collected : input.awards.length,
    total: finale?.kind === 'finale' ? finale.total : input.awards.length,
    drawStartMs,
    finaleAtMs,
    durationMs,
    info: input.choices.info,
    // D-119: everyone gets the same video, no end card.
    tier: 'paid',
    relief: input.relief,
    imagery: input.imagery,
  });

  const stepMs = 1000 / VIDEO_FPS;
  const cameras = orbitCamera(paced, durationMs, stepMs);
  const frames: VideoJob['frames'] = [];
  const overlays: OverlayFrame[] = [];
  for (let i = 0; i < cameras.length; i += 1) {
    const t = i * stepMs;
    const c = cameras[i];
    frames.push([Math.round(t), c.lon, c.lat, c.zoom - 1, c.bearing, c.pitch, c.lower, roadClockAt(t)]);
    overlays.push(overlayAt(plan, t));
  }

  return {
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    pixelRatio: VIDEO_PIXEL_RATIO,
    fps: VIDEO_FPS,
    appName: APP_NAME,
    durationMs,
    frames,
    overlays,
    strokes: prepared.strokes,
    glyph: prepared.glyph,
    mist: input.mist ? { ...input.mist, pieces: drapePieces(input.mist.box, input.mist) } : null,
  };
}

/**
 * Where the trip has to fit, points of the 360 x 640 frame: the words stand
 * above it (phase 3), so the top is kept; the bottom too, where the approved
 * frames leave open sea; the sides only just, the island is meant to fill the
 * width (T-368: about 90% of it).
 */
export const HOLD_PADDING = { top: 210, bottom: 170, left: 6, right: 6 };
/**
 * The frame's lowering (MapLibre's top padding, points): the centre sits half
 * this below the middle, so in the middle of the room `HOLD_PADDING` leaves.
 * The prototype's per-scene lowering fought the hold and sank the island.
 */
export const LOWER = HOLD_PADDING.top - HOLD_PADDING.bottom;
/** How far the camera's centre leans toward the pen while it draws, a share of the way. */
export const LEAN = 0.35;
/** The zoom's easing, ms, and the most it changes, Google levels a second. */
export const ZOOM_SMOOTH_MS = 450;
export const ZOOM_RATE_MAX = 0.6;
/** The centre's easing, ms. */
export const CENTRE_SMOOTH_MS = 600;

export type OrbitFrame = { lon: number; lat: number; zoom: number; bearing: number; pitch: number; lower: number };

/**
 * The camera of every frame (zoom Google's): the orbit's bearing, the scene's
 * tilt, and the closest zoom that holds the whole trip so turned, closer while
 * the pen draws, the centre leaning toward the pen.
 */
export function orbitCamera(paced: PacedFilm, durationMs: number, stepMs: number): OrbitFrame[] {
  const points = thin(paced.strokes.flatMap((stroke) => stroke.coordinates), 400);
  if (points.length === 0) return [];
  const [west, south, east, north] = boundsOf(points);
  const centre = { lon: (west + east) / 2, lat: (south + north) / 2 };
  const k = Math.cos((centre.lat * Math.PI) / 180);
  const radiusDeg = Math.max(1e-4, ...points.map(([lon, lat]) => Math.hypot((lon - centre.lon) * k, lat - centre.lat)));
  const bearings = orbitBearings({
    centre,
    radiusDeg,
    penAt: (t) => headAt(paced, t),
    durationMs,
    stepMs,
    drawFromMs: DRAW_FROM_MS,
    drawToMs: DRAW_TO_MS,
    northUpMs: NORTH_UP_MS,
  });
  const count = bearings.length;
  const viewport = { width: VIDEO_WIDTH, height: VIDEO_HEIGHT };

  // The centre, leaning toward where the pen is, eased.
  const lean = (t: number) => (closenessAt(t) / Math.max(1e-9, closenessAt((DRAW_FROM_MS + DRAW_TO_MS) / 2))) * LEAN;
  let lastPen = centre;
  const rawLon: number[] = [];
  const rawLat: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = i * stepMs;
    const pen = headAt(paced, t);
    if (pen !== null) lastPen = pen;
    const u = lean(t);
    rawLon.push(centre.lon + (lastPen.lon - centre.lon) * u);
    rawLat.push(centre.lat + (lastPen.lat - centre.lat) * u);
  }
  const lon = gaussian(rawLon, CENTRE_SMOOTH_MS / stepMs);
  const lat = gaussian(rawLat, CENTRE_SMOOTH_MS / stepMs);

  // The zoom: the whole trip held as turned and tilted, then closer by the scene's closeness.
  const tilts = Array.from({ length: count }, (_, i) => tiltAt(i * stepMs));
  const target = tilts.map((tilt, i) => {
    const fit = zoomToHoldPoints({ lon: lon[i], lat: lat[i], zoom: 0 }, points, viewport, HOLD_PADDING, tilt.pitch, LOWER, bearings[i]);
    return Math.min(fit, 18) + closenessAt(i * stepMs);
  });
  const zoomStep = (ZOOM_RATE_MAX * stepMs) / 1000;
  for (let i = 1; i < count; i += 1) target[i] = Math.min(Math.max(target[i], target[i - 1] - zoomStep), target[i - 1] + zoomStep);
  for (let i = count - 2; i >= 0; i -= 1) target[i] = Math.min(Math.max(target[i], target[i + 1] - zoomStep), target[i + 1] + zoomStep);
  const zoom = gaussian(target, ZOOM_SMOOTH_MS / stepMs);

  return bearings.map((bearing, i) => ({ lon: lon[i], lat: lat[i], zoom: zoom[i], bearing, pitch: tilts[i].pitch, lower: LOWER }));
}

function gaussian(values: readonly number[], sigma: number): number[] {
  const n = values.length;
  const reach = Math.ceil(Math.max(1e-6, sigma) * 3);
  const weights: number[] = [];
  for (let j = -reach; j <= reach; j += 1) weights.push(Math.exp(-(j * j) / (2 * sigma * sigma)));
  return values.map((_, i) => {
    let sum = 0;
    let w = 0;
    for (let j = -reach; j <= reach; j += 1) {
      const g = weights[j + reach];
      sum += values[Math.min(n - 1, Math.max(0, i + j))] * g;
      w += g;
    }
    return sum / w;
  });
}

/** At most about `max` of the points, evenly through them. */
function thin<T>(points: readonly T[], max: number): T[] {
  if (points.length <= max) return [...points];
  const every = points.length / max;
  return Array.from({ length: max }, (_, i) => points[Math.floor(i * every)]);
}

/**
 * The main island in a 100-wide box: each outline thinned to every sixth
 * point, projected with longitude squeezed by the island's latitude.
 */
export function islandGlyph(outlines: VideoJobInput['islandOutlines']): VideoJob['glyph'] {
  const points = outlines.flat();
  if (points.length === 0) return { width: 100, height: 0, rings: [] };
  const midLat = (Math.min(...points.map((p) => p[1])) + Math.max(...points.map((p) => p[1]))) / 2;
  const k = Math.cos((midLat * Math.PI) / 180);
  const project = ([lon, lat]: readonly [number, number]): [number, number] => [lon * k, -lat];
  // The box from every point, before thinning: a thinned small outline can be one point.
  const all = points.map(project);
  const x0 = Math.min(...all.map((p) => p[0]));
  const x1 = Math.max(...all.map((p) => p[0]));
  const y0 = Math.min(...all.map((p) => p[1]));
  const y1 = Math.max(...all.map((p) => p[1]));
  if (!(x1 > x0)) return { width: 100, height: 0, rings: [] };
  const rings = outlines.map((ring) => ring.filter((_, i) => i % 6 === 0).map(project));
  const scale = 100 / (x1 - x0);
  const round = (v: number) => Math.round(v * 10) / 10;
  return {
    width: 100,
    height: round((y1 - y0) * scale),
    rings: rings.map((ring) => ring.map(([x, y]) => [round((x - x0) * scale), round((y - y0) * scale)])),
  };
}

function boundsOf(points: ReadonlyArray<readonly [number, number]>): [number, number, number, number] {
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const [lon, lat] of points) {
    west = Math.min(west, lon);
    east = Math.max(east, lon);
    south = Math.min(south, lat);
    north = Math.max(north, lat);
  }
  return [west, south, east, north];
}
