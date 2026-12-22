/**
 * A trip, as the job the native video view plays and exports (T-329, D-112).
 *
 * Everything the phone needs to draw the video you keep, frame by frame:
 *   - the camera of each frame (`videoCamera.ts`, settled on the whole trip at
 *     the close and held through the end card), in MapLibre zoom;
 *   - what is drawn over the map on each frame (`videoOverlay.ts`);
 *   - the pen's strokes (`pacedFilm.ts`), in 1e-5 degrees, and their times;
 *   - the stamps it shows, as images drawn by `passport/stampSvg.ts`, and the app's name.
 *
 * The native side (`modules/video-export`) decides how things look and nothing
 * else: what shows and when is all here, tested, and the same output the
 * sketch in `tools/` draws and the spike measured on the P30.
 *
 * Pure: the trip's roads (already masked, D-040), awards and figures in.
 */

import { APP_NAME } from '../brand.ts';
import type { Language } from '../i18n/languages.ts';
import { headAt, planPacedFilm, type PacedAward, type PacedFilm, type TimedRoad } from './pacedFilm.ts';
import { orbitBearings, verticalReach, zoomToHoldPoints } from './videoCamera.ts';
import { drapePieces, type Box } from './videoMist.ts';
import { overlayAt, planOverlay, type OverlayFrame, type OverlayPlace, type PassedPlace } from './videoOverlay.ts';
import { closenessAt, DRAW_FROM_MS, DRAW_TO_MS, NORTH_UP_MS, roadClockAt, SCENES, smoothstep, tiltAt, TRIP_VIDEO_MS } from './tripTimeline.ts';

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

/** A place the trip earned a stamp at: its name, where it is, and its stamp as SVG markup (`stampSvg.ts`). */
export type VideoPlace = OverlayPlace & { svg: string; tiltDeg: number };

export type VideoJobInput = {
  /** The trip's roads as the masked export gives them (`exportRoadSegments`). */
  roads: readonly TimedRoad[];
  awards: readonly PacedAward[];
  /** The awarded places; an award whose place is missing is counted but not shown. */
  places: ReadonlyMap<string, VideoPlace>;
  /** Places the trip went by, outside the mask: named beside the road when no stamp is shown. */
  passed?: ReadonlyArray<PassedPlace>;
  /** The trip's lit road, km, each road once (the passport's figure, D-101). */
  totalKm: number;
  /**
   * Days on the road, as the trip viewer counts them ("Dia 26 de 26"); a day's
   * video is 1. ⚠ Never the calendar span: a trip left open said "90 dias"
   * where the viewer has 26 (fixed 16 Dec 2026, lost in T-368's revert, back in
   * T-373). Required, so leaving it out again does not compile.
   */
  dayCount: number;
  firstTs: number;
  /** A fix's local day, `YYYY-MM-DD`: only to pace the pen, never shown (D-119). */
  dayKey: (ts: number) => string;
  language: Language;
  /** The destination's name, from content (D-017): the file's name, not the video's words. */
  title: string;
  /** The share of the island's roads for cars lit, as `carRoadShare.sharePercent` gives it; null leaves the scene out. */
  sharePercent: number | null;
  /** Who made the terrain, for the credit (`map/reliefCredit`); NASA SRTM when not given. */
  relief?: string;
  /** Who made the satellite ground, for the credit (`map/reliefCredit`); none when absent. */
  imagery?: string;
  /**
   * The baked mist of the trip's island (`tools/bake-mist.mjs`): its box and
   * size, which the textures were drawn to, and on the phone the textures'
   * file URIs (`mapAssets.prepareMistAssets`). Absent, no mist.
   */
  mist?: { box: Box; width: number; height: number; urls?: { mist: string; coast: string; land: string } };
  /**
   * The trip's island, its land's box with no margin (from its municipalities'
   * outlines, D-017): the camera holds it and judges the turn against its middle.
   * Without it, the camera holds the trip and `MIN_HOLD_KM` round it.
   */
  island?: Box;
  /**
   * The video of one day of a trip: the camera comes closer to it while it is
   * drawn (`closerToTheDay`, T-374). A whole trip's never does, however small.
   */
  oneDay?: boolean;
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
  mist: { box: Box; width: number; height: number; urls?: { mist: string; coast: string; land: string }; pieces: ReturnType<typeof drapePieces> } | null;
  overlays: OverlayFrame[];
  /** The pen's strokes: points in 1e-5 degrees, [lon, lat], and when the pen reaches each. */
  strokes: { c: [number, number][]; t: number[] }[];
  /** The stamps the overlay names (`OverlayFrame.stamp`, `keepsake.stamps`), as SVG markup, untilted. */
  stamps: { id: string; svg: string; tiltDeg: number }[];
};

/**
 * The pen's pacing (most of the work, 0.8 s on the P30 for the lead's trip)
 * and its strokes as sent: made once per trip and kept.
 */
export type PreparedVideo = {
  paced: PacedFilm;
  drawStartMs: number;
  finaleAtMs: number;
  strokes: VideoJob['strokes'];
};

export function prepareVideo(input: VideoJobInput): PreparedVideo {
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
  const { paced } = prepared;
  const durationMs = TRIP_VIDEO_MS;
  const plan = planOverlay({
    language: input.language,
    paced,
    tripDays: input.dayCount,
    totalKm: input.totalKm,
    stampCount: input.awards.length,
    sharePercent: input.sharePercent,
    places: input.places,
    passed: input.passed,
    relief: input.relief,
    imagery: input.imagery,
  });

  const stepMs = 1000 / VIDEO_FPS;
  const orbit = orbitCamera(paced, durationMs, stepMs, input.island);
  const cameras = input.oneDay === true && input.island !== undefined ? closerToTheDay(orbit, paced, stepMs, input.island) : orbit;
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
    stamps: [...new Set([...plan.stamps.map((s) => s.placeId), ...plan.keepsakeStamps])].map((id) => {
      const place = input.places.get(id)!;
      return { id, svg: place.svg, tiltDeg: place.tiltDeg };
    }),
    mist: input.mist ? { ...input.mist, pieces: drapePieces(input.mist.box, input.mist) } : null,
  };
}

/**
 * Where the island is held while the pen draws, points of the 360 x 640 frame:
 * under the words at the top (they end near 192 with the compass; the relief
 * and its mist stand up to 20 points over the coast this room holds), and resting on this room's floor rather than
 * floating in its middle (`orbitCamera`), so the frame's lower part is island,
 * not open sea (the lead, 17 Dec 2026: "the bottom 40% is empty sea"). The
 * sides only just: the island is meant to fill the width (T-368: about 90%).
 * The map may run under the Reels caption; nothing readable is put there.
 */
export const HOLD_PADDING = { top: 222, bottom: 140, left: 6, right: 6 };
/**
 * The opening's room (0 to 2 s): below the title's last line, which ends near
 * 245 points (`renderer.js` `opening`), with room for the relief standing up
 * off the coast, and wider than the frame, so the island is big and the frame
 * crops its ends, as in the approved first frame (the lead, 17 Dec: it went
 * behind the title, and touched it).
 */
export const OPENING_ROOM = { top: 285, bottom: 110, left: -64, right: -64 };
/** The opening's room gives way to the drawing's this long after the cut to mist, ms. */
export const OPENING_EASE_MS = 900;
/** The drawing room's lowering when it is filled, centred (MapLibre's top padding, points). */
export const LOWER = HOLD_PADDING.top - HOLD_PADDING.bottom;
/**
 * The last card's room for the map ends above its "Feito com" mark (top 1148 of
 * 1920 in the design system, `bruma-trip-mark.is-keepsake`: 383 points), so the
 * island sits above the mark and the credits, as in the approved close; eased
 * in over `KEEPSAKE_EASE_MS` up to the card.
 */
export const KEEPSAKE_HOLD_BOTTOM = VIDEO_HEIGHT - 1148 / 3 + 8;
export const KEEPSAKE_EASE_MS = 1_200;
/** The room's bottom at `atMs` once the opening is over, points. */
export function holdBottomAt(atMs: number): number {
  const keepsakeMs = SCENES.find((s) => s.scene === 'keepsake')!.fromMs;
  return HOLD_PADDING.bottom + (KEEPSAKE_HOLD_BOTTOM - HOLD_PADDING.bottom) * smoothstep((atMs - (keepsakeMs - KEEPSAKE_EASE_MS)) / KEEPSAKE_EASE_MS);
}
/** The room the island is held in at `atMs`: the opening's, eased into the drawing's, then the last card's. */
export function roomAt(atMs: number): { top: number; bottom: number; left: number; right: number } {
  const u = smoothstep((atMs - DRAW_FROM_MS) / OPENING_EASE_MS);
  const mix = (a: number, b: number) => a + (b - a) * u;
  return {
    top: mix(OPENING_ROOM.top, HOLD_PADDING.top),
    bottom: mix(OPENING_ROOM.bottom, holdBottomAt(atMs)),
    left: mix(OPENING_ROOM.left, HOLD_PADDING.left),
    right: mix(OPENING_ROOM.right, HOLD_PADDING.right),
  };
}
/**
 * Without the island's box, the least the camera holds, km from the trip's
 * middle. With it, the camera holds the whole island (`orbitCamera`).
 */
export const MIN_HOLD_KM = 5;
/**
 * A trip reaching less than this share of its island's half-width swings and
 * never turns: a walk inland turned the whole island round for 9 km.
 */
export const SMALL_TRIP_SHARE = 0.25;
/**
 * A trip reaching this share of its island's half-height north of the middle
 * has reached the north coast: on Madeira about 32.79 degrees, north of the
 * central massif, short of Santana (32.805) and São Vicente.
 */
export const NORTH_REACH = 0.35;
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
 * tilt, and the closest zoom that holds the whole trip and its whole island so
 * turned (the ellipse inside the island's box; `MIN_HOLD_KM` round the trip
 * without one), closer while the pen draws, the centre leaning toward the pen.
 *
 * The island, as the approved frames have it (zoom 9.2 to 9.85 in every scene):
 * framed on the trip alone, a walk or a day on the south coast had the island's
 * middle and its mist rise behind the words (T-369, 17 Dec), and the close cropped
 * the island.
 *
 * The turn is judged against the island's middle when its box is given: "which
 * side of the island" is the island's, not the trip's. Against the trip's own
 * middle, a day along one coast had its two ends on opposite sides and turned
 * a whole circle (T-369 phase 3).
 */
export function orbitCamera(paced: PacedFilm, durationMs: number, stepMs: number, island?: Box): OrbitFrame[] {
  const points = thin(paced.strokes.flatMap((stroke) => stroke.coordinates), 400);
  if (points.length === 0) return [];
  const [west, south, east, north] = boundsOf(points);
  const centre = { lon: (west + east) / 2, lat: (south + north) / 2 };
  const k = Math.cos((centre.lat * Math.PI) / 180);
  const radiusDeg = Math.max(1e-4, ...points.map(([lon, lat]) => Math.hypot((lon - centre.lon) * k, lat - centre.lat)));
  const islandRadiusDeg = island ? Math.hypot((island.east - island.west) * k, island.north - island.south) / 2 : radiusDeg;
  const islandCentre = island ? { lon: (island.west + island.east) / 2, lat: (island.south + island.north) / 2 } : null;
  // A trip that reached its island's north coast turns, whatever its size, so
  // that coast is seen from the north (the lead, 17 Dec 2026).
  const reachesNorth = island !== undefined && points.some(([, lat]) => lat >= (island.south + island.north) / 2 + NORTH_REACH * (island.north - island.south) / 2);
  const bearings = orbitBearings({
    centre: islandCentre ?? centre,
    radiusDeg: Math.max(radiusDeg, islandRadiusDeg),
    turns: reachesNorth || radiusDeg >= SMALL_TRIP_SHARE * islandRadiusDeg,
    mustTurn: reachesNorth,
    penAt: (t) => headAt(paced, t),
    durationMs,
    stepMs,
    drawFromMs: DRAW_FROM_MS,
    drawToMs: DRAW_TO_MS,
    northUpMs: NORTH_UP_MS,
  });
  const count = bearings.length;
  const viewport = { width: VIDEO_WIDTH, height: VIDEO_HEIGHT };

  // The centre (the island's, holding it; else the trip's), leaning toward where the pen is, eased.
  const frameCentre = islandCentre ?? centre;
  const lean = (t: number) => (closenessAt(t) / Math.max(1e-9, closenessAt((DRAW_FROM_MS + DRAW_TO_MS) / 2))) * LEAN;
  let lastPen = frameCentre;
  const rawLon: number[] = [];
  const rawLat: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = i * stepMs;
    const pen = headAt(paced, t);
    if (pen !== null) lastPen = pen;
    const u = lean(t);
    rawLon.push(frameCentre.lon + (lastPen.lon - frameCentre.lon) * u);
    rawLat.push(frameCentre.lat + (lastPen.lat - frameCentre.lat) * u);
  }
  const lon = gaussian(rawLon, CENTRE_SMOOTH_MS / stepMs);
  const lat = gaussian(rawLat, CENTRE_SMOOTH_MS / stepMs);

  // The zoom: the whole trip held as turned and tilted, then closer by the scene's closeness.
  const minDeg = MIN_HOLD_KM / 111.32;
  for (let a = 0; a < 24; a += 1) {
    const r = (a / 24) * 2 * Math.PI;
    points.push(island
      ? [(island.west + island.east) / 2 + (Math.cos(r) * (island.east - island.west)) / 2, (island.south + island.north) / 2 + (Math.sin(r) * (island.north - island.south)) / 2]
      : [centre.lon + (Math.cos(r) * minDeg) / k, centre.lat + Math.sin(r) * minDeg]);
  }
  const tilts = Array.from({ length: count }, (_, i) => tiltAt(i * stepMs));
  const rooms = Array.from({ length: count }, (_, i) => roomAt(i * stepMs));
  const target = tilts.map((tilt, i) => {
    const room = rooms[i];
    const fit = zoomToHoldPoints({ lon: lon[i], lat: lat[i], zoom: 0 }, points, viewport, room, tilt.pitch, room.top - room.bottom, bearings[i]);
    return Math.min(fit, 18) + closenessAt(i * stepMs);
  });
  const zoomStep = (ZOOM_RATE_MAX * stepMs) / 1000;
  for (let i = 1; i < count; i += 1) target[i] = Math.min(Math.max(target[i], target[i - 1] - zoomStep), target[i - 1] + zoomStep);
  for (let i = count - 2; i >= 0; i -= 1) target[i] = Math.min(Math.max(target[i], target[i + 1] - zoomStep), target[i + 1] + zoomStep);
  const zoom = gaussian(target, ZOOM_SMOOTH_MS / stepMs);

  // Lowered so the island rests on its room's floor: held in the room's middle,
  // an island narrower than the room floated high with open sea below it (the
  // lead, 17 Dec 2026). When it is taller than the room (turned end on, the pen
  // drawing close in), its top stays under the words and the frame's foot crops
  // it: overflowing both ways, its mist rose behind the km and the compass (the
  // 21 Nov day on the P30, 17 Dec).
  const half = VIDEO_HEIGHT / 2;
  const tops: number[] = [];
  const rawLower = zoom.map((z, i) => {
    const room = rooms[i];
    const centred = room.top - room.bottom;
    const reach = verticalReach({ lon: lon[i], lat: lat[i], zoom: z }, points, viewport, tilts[i].pitch, bearings[i]);
    if (reach === null) { tops.push(-Infinity); return centred; }
    const onFloor = 2 * (VIDEO_HEIGHT - room.bottom - half - reach.maxY);
    const underTop = 2 * (room.top - half - reach.minY);
    tops.push(underTop);
    return onFloor >= underTop ? onFloor : underTop;
  });
  // Eased, and never so that the island's top rises over the room's: smoothing
  // alone let it rise 13 points into the words at the start of a turn.
  const lower = gaussian(rawLower, ZOOM_SMOOTH_MS / stepMs).map((l, i) => Math.max(l, tops[i]));

  return bearings.map((bearing, i) => ({ lon: lon[i], lat: lat[i], zoom: zoom[i], bearing, pitch: tilts[i].pitch, lower: lower[i] }));
}

/** How much closer a day's video comes at the most, levels: a day of a few streets is not chased all the way in. */
export const DAY_MAX_CLOSER = 1.8;
/**
 * A day that needs less than this to fill the frame keeps the whole island's
 * camera: a day to Santana and back over the middle needs 1.04.
 */
export const DAY_WORTH_CLOSER = 1.2;
/** The room round the day's circle, times its radius. */
export const DAY_MARGIN = 1.3;
/** The camera comes in after the cut to mist, and is back on the whole island before the last card, ms. */
export const DAY_IN_MS = [DRAW_FROM_MS, 4_800] as const;
export const DAY_OUT_MS = [DRAW_TO_MS, 12_500] as const;

/**
 * The orbit, closer to the one day it draws (T-374; the lead, 22 Dec 2026,
 * amending D-119's whole island in every frame): on the lead's own days the
 * road filled a median 30% of the frame.
 *
 * The turn, the tilt, the opening and the last card are the orbit's own. In
 * between, what is held is the island's ellipse shrunk onto the day, and **the
 * whole island's far edge still stays under the words**: the camera comes only
 * as near as leaves it there with the day on the room's floor. Nearer, the
 * middle's mist stood behind the km, which is why D-119 held the island.
 */
export function closerToTheDay(orbit: readonly OrbitFrame[], paced: PacedFilm, stepMs: number, island: Box): OrbitFrame[] {
  const points = paced.strokes.flatMap((stroke) => stroke.coordinates);
  if (points.length === 0) return [...orbit];
  const [west, south, east, north] = boundsOf(points);
  const day = { lon: (west + east) / 2, lat: (south + north) / 2 };
  const k = Math.cos((day.lat * Math.PI) / 180);
  const middle = { lon: (island.west + island.east) / 2, lat: (island.south + island.north) / 2 };
  const half = { lon: (island.east - island.west) / 2, lat: (island.north - island.south) / 2 };
  const radiusDeg = points.reduce((most, [x, y]) => Math.max(most, Math.hypot((x - day.lon) * k, y - day.lat)), 1e-4);
  const wanted = Math.log2((half.lon * k) / (radiusDeg * DAY_MARGIN));
  if (wanted < DAY_WORTH_CLOSER) return [...orbit];
  const levels = Math.min(DAY_MAX_CLOSER, wanted);

  const viewport = { width: VIDEO_WIDTH, height: VIDEO_HEIGHT };
  const ring = (centre: { lon: number; lat: number }, size: number) => Array.from({ length: 24 }, (_, a): [number, number] => {
    const r = (a / 24) * 2 * Math.PI;
    return [centre.lon + Math.cos(r) * half.lon * size, centre.lat + Math.sin(r) * half.lat * size];
  });
  const whole = ring(middle, 1);
  const near = orbit.map((_, i) => {
    const t = i * stepMs;
    return smoothstep((t - DAY_IN_MS[0]) / (DAY_IN_MS[1] - DAY_IN_MS[0])) * (1 - smoothstep((t - DAY_OUT_MS[0]) / (DAY_OUT_MS[1] - DAY_OUT_MS[0])));
  });
  // From the orbit's own centre to the day's: its lean toward the pen goes as the day comes to fill the frame.
  const lon = orbit.map((f, i) => f.lon + (day.lon - f.lon) * near[i]);
  const lat = orbit.map((f, i) => f.lat + (day.lat - f.lat) * near[i]);
  const held = near.map((u) => ring({ lon: middle.lon + (day.lon - middle.lon) * u, lat: middle.lat + (day.lat - middle.lat) * u }, 2 ** (-levels * u)));

  /** MapLibre's lowering that rests what is held on the room's floor, and the one that puts the island's top under the words. */
  const lowerings = (i: number, zoom: number) => {
    const room = roomAt(i * stepMs);
    const camera = { lon: lon[i], lat: lat[i], zoom };
    const dayReach = verticalReach(camera, held[i], viewport, orbit[i].pitch, orbit[i].bearing);
    const islandReach = verticalReach(camera, whole, viewport, orbit[i].pitch, orbit[i].bearing);
    if (dayReach === null || islandReach === null) return null;
    return { onFloor: 2 * (VIDEO_HEIGHT / 2 - room.bottom - dayReach.maxY), underTop: 2 * (room.top - VIDEO_HEIGHT / 2 - islandReach.minY) };
  };
  // Only the difference from the orbit is eased: easing the orbit itself again
  // lagged behind it, and the road lay over the last card's credits a moment.
  const zoom = gaussian(orbit.map((f, i) => {
    if (near[i] === 0) return 0;
    const { left, right } = roomAt(i * stepMs);
    const sides = zoomToHoldPoints({ lon: lon[i], lat: lat[i], zoom: 0 }, held[i], viewport, { left, right, top: 0, bottom: 0 }, f.pitch, 0, f.bearing);
    let low = Math.min(f.zoom, sides);
    let high = Math.max(f.zoom, sides);
    for (let n = 0; n < 12; n += 1) {
      const mid = (low + high) / 2;
      const at = lowerings(i, mid);
      if (at !== null && at.underTop <= at.onFloor) low = mid;
      else high = mid;
    }
    return (low - f.zoom) * near[i];
  }), ZOOM_SMOOTH_MS / stepMs).map((d, i) => orbit[i].zoom + d);
  const placed = zoom.map((z, i) => (near[i] === 0 ? null : lowerings(i, z)));
  const lower = gaussian(orbit.map((f, i) => {
    const at = placed[i];
    return at === null ? 0 : (Math.max(at.onFloor, at.underTop) - f.lower) * near[i];
  }), ZOOM_SMOOTH_MS / stepMs).map((d, i) => Math.max(orbit[i].lower + d, placed[i]?.underTop ?? -Infinity));

  return orbit.map((f, i) => ({ ...f, lon: lon[i], lat: lat[i], zoom: zoom[i], lower: lower[i] }));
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
