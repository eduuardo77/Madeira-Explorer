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
import { dayDrawnBoundsAt, headAt, planPacedFilm, type PacedAward, type PacedFilm, type TimedRoad } from './pacedFilm.ts';
import { CLOSE_CAMERA, DAY_CAMERA, DRIFT_ZOOM, easePath, videoCameraAt, videoCameraPath, zoomToHold, type VideoCamera } from './videoCamera.ts';
import { FREE_MARK_HALF, FREE_MARK_Y, overlayAt, planOverlay, videoDurationMs, type InfoMode, type OverlayFrame, type Tier } from './videoOverlay.ts';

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
  /**
   * Days on the road, as the trip viewer counts them ("Dia 26 de 26"), for the
   * closing figures (T-368). Absent, the days the pen draws, which drops a day
   * spent only on roads already lit or only near where the trip slept.
   */
  dayCount?: number;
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
  tier: Tier;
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
   * [atMs, lon, lat, zoom (MapLibre, one less than Google's), bearing (always
   * 0, north up), pitch (degrees), top padding (points: the centre that far
   * below the middle, doubled)] per frame.
   */
  frames: [number, number, number, number, number, number, number][];
  overlays: OverlayFrame[];
  /** The pen's strokes: points in 1e-5 degrees, [lon, lat], and when the pen reaches each. */
  strokes: { c: [number, number][]; t: number[] }[];
  /** The main island in a 100-wide box, as rings of [x, y]. */
  glyph: { width: number; height: number; rings: [number, number][][] };
  /** Where the pen passed each stamp, [lon, lat], in order: a frame's `visited` counts into it. */
  places: [number, number][];
};

const MS_PER_DAY = 86_400_000;

/**
 * The map's tilt, degrees, by camera: the video is a 3D map, relief raised
 * (the lead, 25 Nov 2026), always north up (bearing 0, the lead's word). The
 * close camera, nearer the ground, tilts further.
 */
export const PITCH: Record<CameraChoice, number> = { normal: 50, close: 60 };

/**
 * The camera's top padding, points, by camera: its centre sits half this below
 * the frame's middle. The close camera's centre is the pen, mostly on the south
 * coast: in the middle of a tilted frame, it left the lower half to the sea in
 * front (25 Nov). A day with *Normal* likewise (T-367, the lead's yes, 15 Dec
 * 2026): the island sat under the title with half the frame sea below it;
 * lowered, the title stands over open sea and the island fills the middle.
 */
export const LOWER: Record<CameraChoice, number> = { normal: 200, close: 150 };

/**
 * The whole trip with *Câmara normal* (the lead chose option C, 5 Dec 2026,
 * T-340): Madeira is wide and the frame tall, so at 50° the island was a thin
 * band high in a frame of sea. Tilted less it stands taller, the relief still
 * reads; closer on each day, and set lower, between the title and the mark.
 * A day's video keeps the 50° frame.
 */
/**
 * The camera's last easing (`easePath`, T-367): smoothed this wide, ms, and the
 * map never sliding faster than this on screen, points a second (the frame is
 * 360 wide): faster, the camera pulls back instead. *Mais perto* slides faster:
 * held to 150 it pulled back so far on the lead's trip that it was hardly
 * closer than *Normal*; at 220 it keeps its zoom (median 9.42 against 9.44
 * unheld) and its pan jolt stays under 0.5 points a frame.
 */
export const EASE: Record<CameraChoice, { smoothMs: number; panMaxPtPerS: number }> = {
  normal: { smoothMs: 450, panMaxPtPerS: 150 },
  close: { smoothMs: 450, panMaxPtPerS: 220 },
};
export const TRIP_PITCH = 35;
export const TRIP_LOWER = 120;
const TRIP_CAMERA = { ...DAY_CAMERA, zoomInMax: 1.0 };

/** The camera's tilt, lowering and pacing for these choices; `days`: the days drawn. */
export function cameraSetup(camera: CameraChoice, days: number): { pitch: number; lower: number; options: typeof DAY_CAMERA } {
  if (camera === 'close') return { pitch: PITCH.close, lower: LOWER.close, options: CLOSE_CAMERA };
  if (days > 1) return { pitch: TRIP_PITCH, lower: TRIP_LOWER, options: TRIP_CAMERA };
  return { pitch: PITCH.normal, lower: LOWER.normal, options: DAY_CAMERA };
}

/**
 * Where the day's road must stay, points: under the title and the day, above the
 * card (*Completa*). The sides were 12, and the road's glow is 16 wide at zoom
 * 12: a day ending at the side (where the mask cuts it near home) looked cut
 * by the frame, Caniço on 5 Dec 2026 (T-339).
 */
const SIDE = 28;
const KEEP_PADDING: Record<InfoMode, { top: number; bottom: number; left: number; right: number }> = {
  // *Completa* had a card at the foot; its figures sit under the header now (T-368).
  full: { top: 112, bottom: 28, left: SIDE, right: SIDE },
  discreet: { top: 112, bottom: 28, left: SIDE, right: SIDE },
  none: { top: 40, bottom: 28, left: SIDE, right: SIDE },
};

/** The gap kept between the day's road and the free mark's band, points (T-338). */
const MARK_CLEARANCE = 16;

/** Where the day's road must stay: free, also above the mark's band (T-338). */
export function keepPadding(info: InfoMode, tier: Tier): { top: number; bottom: number; left: number; right: number } {
  const base = KEEP_PADDING[info];
  if (tier !== 'free') return base;
  const markTop = FREE_MARK_Y[info] - FREE_MARK_HALF;
  return { ...base, bottom: Math.max(base.bottom, VIDEO_HEIGHT - markTop + MARK_CLEARANCE) };
}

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
  /** The video before the free end card: the opening, the pen, the close. */
  durationMs: number;
  strokes: VideoJob['strokes'];
  glyph: VideoJob['glyph'];
};

/**
 * The video's own timing (T-368): the film's pen, given an opening and a close
 * of its own. The in-app film opens on the pen in 1.2 s and closes in 3; a
 * video someone scrolls to needs the place first and the figures last:
 *
 *   - `VIDEO_OPEN_MS`: the island revealed and named before the pen sets off;
 *   - the pen exactly as long as the film's;
 *   - `VIDEO_CLOSE_MS`: the pull back to the whole island, the roads lit, the
 *     name again and the figures one after another, then a beat to read them.
 */
export const VIDEO_OPEN_MS = 2800;
export const VIDEO_CLOSE_MS = 5200;

export function prepareVideo(input: Omit<VideoJobInput, 'choices' | 'tier'>): PreparedVideo {
  const { film } = input;
  const filmDrawMs = film.scenes.find((scene) => scene.kind === 'draw')?.startMs ?? 0;
  const filmFinaleMs = film.scenes.find((scene) => scene.kind === 'finale')?.startMs ?? film.durationMs;
  const drawStartMs = VIDEO_OPEN_MS;
  const finaleAtMs = drawStartMs + (filmFinaleMs - filmDrawMs);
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
    durationMs: finaleAtMs + VIDEO_CLOSE_MS,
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
 * The opening and the close frame the whole island, as a documentary would
 * (T-368): about `HERO_WIDTH` of the frame's width, centred, tilted
 * `HERO_PITCH` so the relief reads, under the title and over the figures.
 * The opening comes down from nearly straight above and further out
 * (`REVEAL_ZOOM`, `REVEAL_PITCH`) and settles onto it as the name does.
 * Always north up (the lead, 25 Nov 2026).
 */
export const HERO_WIDTH = 0.72;
export const HERO_PITCH = 42;
export const REVEAL_ZOOM = 0.5;
export const REVEAL_PITCH = 14;
/** How long the camera takes to leave the opening shot for the pen, and to come back to it at the close, ms. */
export const OPEN_BLEND_MS = 1800;
export const CLOSE_BLEND_MS = 2200;

/** The whole island as the opening and the close frame it, Google zoom; `bounds`: the island and the trip. */
export function heroCamera(bounds: [number, number, number, number]): VideoCamera {
  const [west, south, east, north] = bounds;
  const centre = { lon: (west + east) / 2, lat: (south + north) / 2, zoom: 0 };
  const side = (VIDEO_WIDTH * (1 - HERO_WIDTH)) / 2;
  const zoom = zoomToHold(centre, bounds, { width: VIDEO_WIDTH, height: VIDEO_HEIGHT }, { left: side, right: side, top: 200, bottom: 200 }, HERO_PITCH, 0);
  return { ...centre, zoom: Number.isFinite(zoom) ? zoom : 12 };
}

/** The job for these choices; pass `prepared` (`prepareVideo`) to skip redoing the pacing. */
export function buildVideoJob(input: VideoJobInput, prepared: PreparedVideo = prepareVideo(input)): VideoJob {
  const { film, choices } = input;
  const { paced, drawStartMs, finaleAtMs } = prepared;
  const finale = film.scenes.find((scene) => scene.kind === 'finale');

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
    dayCount: input.dayCount,
    drawStartMs,
    finaleAtMs,
    durationMs: prepared.durationMs,
    info: choices.info,
    tier: input.tier,
    relief: input.relief,
    imagery: input.imagery,
  });

  // The camera while the pen draws: the frame is the whole height but for the header.
  const viewport = { width: VIDEO_WIDTH, height: VIDEO_HEIGHT, padding: { top: 120, bottom: 130, left: 24, right: 24 } };
  const whole = boundsOf(paced.strokes.flatMap((stroke) => stroke.coordinates));
  const stepMs = 1000 / VIDEO_FPS;
  const setup = cameraSetup(choices.camera, paced.days.length);
  const path = easePath(
    videoCameraPath({
      whole,
      days: paced.days.map((day) => ({ startMs: day.startMs, bounds: day.bounds })),
      viewport,
      durationMs: prepared.durationMs,
      stepMs,
      options: setup.options,
      follow: choices.camera === 'close' ? (t) => (t < finaleAtMs ? headAt(paced, t) : null) : undefined,
      // The day's road stays on screen: below the header, clear of the sides and the mark.
      keep:
        choices.camera === 'close'
          ? undefined
          : { boundsAt: (t) => (t < finaleAtMs ? dayDrawnBoundsAt(paced, t) : null), padding: keepPadding(choices.info, input.tier), pitch: setup.pitch, lower: setup.lower },
    }),
    EASE[choices.camera],
  );
  const islandBounds = boundsOf([...input.islandOutlines.flat(), [whole[0], whole[1]], [whole[2], whole[3]]]);
  const hero = heroCamera(islandBounds);

  const durationMs = videoDurationMs(plan);
  const frames: VideoJob['frames'] = [];
  const overlays: OverlayFrame[] = [];
  for (let i = 0; i * stepMs <= durationMs; i += 1) {
    const t = i * stepMs;
    const cam = videoCameraAt(path, Math.min(t, prepared.durationMs));
    if (cam === null) break;
    const shot = cameraShot(t, { ...cam, pitch: setup.pitch, lower: setup.lower }, hero, { drawStartMs, finaleAtMs, endMs: durationMs });
    frames.push([Math.round(t), shot.lon, shot.lat, shot.zoom - 1, 0, round2(shot.pitch), round2(shot.lower)]);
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
    places: plan.places.map((p) => [p.lon, p.lat]),
  };
}

type Shot = VideoCamera & { pitch: number; lower: number };

/**
 * The camera of one frame (T-368): the island revealed, then the pen's path,
 * then the island again.
 *
 *   - the opening shot comes down onto the whole island, from `REVEAL_PITCH`
 *     and `REVEAL_ZOOM` wider to `HERO_PITCH` and the hero framing, eased all
 *     the way, and hands over to the path over `OPEN_BLEND_MS` as the pen sets off;
 *   - the close takes the path back to the hero framing over `CLOSE_BLEND_MS`
 *     and drifts in by `DRIFT_ZOOM` to the last frame, so it is never still.
 *
 * Zoom is Google's; the blend is linear in it, so a pull back reads as one move.
 */
export function cameraShot(t: number, path: Shot, hero: VideoCamera, at: { drawStartMs: number; finaleAtMs: number; endMs: number }): Shot {
  const reveal = easeInOut(t / Math.max(1, at.drawStartMs + OPEN_BLEND_MS / 2));
  const opening: Shot = {
    lon: hero.lon,
    lat: hero.lat,
    zoom: hero.zoom - REVEAL_ZOOM * (1 - reveal),
    pitch: REVEAL_PITCH + (HERO_PITCH - REVEAL_PITCH) * reveal,
    lower: 0,
  };
  const settleFrom = at.finaleAtMs - 300;
  const drift = smoothstep((t - (settleFrom + CLOSE_BLEND_MS)) / Math.max(1, at.endMs - settleFrom - CLOSE_BLEND_MS));
  const closing: Shot = { lon: hero.lon, lat: hero.lat, zoom: hero.zoom + DRIFT_ZOOM * drift, pitch: HERO_PITCH, lower: 0 };
  const intoPath = easeInOut((t - (at.drawStartMs - OPEN_BLEND_MS / 3)) / OPEN_BLEND_MS);
  const backOut = easeInOut((t - settleFrom) / CLOSE_BLEND_MS);
  return mixShot(mixShot(opening, path, intoPath), closing, backOut);
}

function mixShot(a: Shot, b: Shot, u: number): Shot {
  return {
    lon: a.lon + (b.lon - a.lon) * u,
    lat: a.lat + (b.lat - a.lat) * u,
    zoom: a.zoom + (b.zoom - a.zoom) * u,
    pitch: a.pitch + (b.pitch - a.pitch) * u,
    lower: a.lower + (b.lower - a.lower) * u,
  };
}

function easeInOut(u: number): number {
  const x = Math.min(1, Math.max(0, u));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function smoothstep(u: number): number {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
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
