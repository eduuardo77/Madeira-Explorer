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
import { fitBounds } from '../map/cameraFit.ts';
import type { Language } from '../i18n/languages.ts';
import type { Film } from './frame.ts';
import { dayDrawnBoundsAt, easeDays, headAt, penWindowBounds, planPacedFilm, type PacedAward, type PacedFilm, type TimedRoad } from './pacedFilm.ts';
import { cameraBreath, CLOSE_CAMERA, DAY_CAMERA, DRIFT_ZOOM, easePath, openCamera, settleCamera, squareBox, turnedBearings, videoCameraAt, videoCameraPath, zoomToHold } from './videoCamera.ts';
import type { RegionOutline } from './regionTags.ts';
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
  firstTs: number;
  lastTs: number;
  /** A fix's local day, `YYYY-MM-DD`. */
  dayKey: (ts: number) => string;
  language: Language;
  /** The destination's name, from content (D-017). */
  title: string;
  /** Each municipality's outline on the main island, [lon, lat], for the watermark. */
  /**
   * The town streets among the roads, each stretch as `streetKey` of its two
   * ends (`streetPairs`): drawn finer than main roads (T-367). None when absent.
   */
  streets?: ReadonlySet<string>;
  /** Who made the terrain, for the credit (`map/reliefCredit`); NASA SRTM when not given. */
  relief?: string;
  islandOutlines: ReadonlyArray<ReadonlyArray<readonly [number, number]>>;
  /** Each municipality's name and outline, from content (D-017): named as the pen stays in one. */
  regions?: readonly RegionOutline[];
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
  /**
   * The pen's strokes: points in 1e-5 degrees, [lon, lat], and when the pen
   * reaches each; `s`, when any is, 1 for each stretch that is a town street.
   */
  strokes: { c: [number, number][]; t: number[]; s?: number[] }[];
  /** The main island in a 100-wide box, as rings of [x, y]. */
  glyph: { width: number; height: number; rings: [number, number][][] };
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

/**
 * A day with *Normal*: the turned camera (T-367, built for the lead to watch,
 * 15 Dec 2026, not decided). It frames the road the pen drew in the last
 * `TURNED_WINDOW.backMs` and will draw in the next `aheadMs`, as a square so
 * it holds at any bearing, and faces from the sea in to the island's middle
 * (`videoCamera.turnedBearings`), tilted further than the north-up day was.
 * The lead's aims: always see where the line is and where it is going; not a
 * camera tight behind the pen, not flat.
 */
export const TURNED_WINDOW = { backMs: 1500, aheadMs: 2000 };
export const TURNED_PITCH = 55;
export const TURNED_LOWER = 120;
export const TURNED_TURN = { smoothMs: 1500, maxDegPerS: 30 };
const TURNED_CAMERA = { zoomInMax: 2.2, smoothMs: 700, zoomRateMax: 0.45, zoomInRateMax: 0.3, panMaxKmPerS: 0 };

/** The camera's tilt, lowering and pacing for these choices; `days`: the days drawn. */
export function cameraSetup(camera: CameraChoice, days: number): { pitch: number; lower: number; options: typeof DAY_CAMERA; turned: boolean } {
  if (camera === 'close') return { pitch: PITCH.close, lower: LOWER.close, options: CLOSE_CAMERA, turned: false };
  if (days > 1) return { pitch: TRIP_PITCH, lower: TRIP_LOWER, options: TRIP_CAMERA, turned: false };
  return { pitch: TURNED_PITCH, lower: TURNED_LOWER, options: TURNED_CAMERA, turned: true };
}

/**
 * Where the day's road must stay, points: under the title and the day, above the
 * card (*Completa*). The sides were 12, and the road's glow is 16 wide at zoom
 * 12: a day ending at the side (where the mask cuts it near home) looked cut
 * by the frame, Caniço on 5 Dec 2026 (T-339).
 */
const SIDE = 28;
const KEEP_PADDING: Record<InfoMode, { top: number; bottom: number; left: number; right: number }> = {
  full: { top: 112, bottom: 214, left: SIDE, right: SIDE },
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
  /** The film as the video times it (`videoFilm`). */
  film: Film;
  paced: PacedFilm;
  drawStartMs: number;
  finaleAtMs: number;
  strokes: VideoJob['strokes'];
  glyph: VideoJob['glyph'];
};

/**
 * The video's own timing (T-367; the lead, 15 Dec 2026: shorter, a strong
 * opening). The film's (`composition.ts`) is the in-app replay's and stays: a
 * beat on the whole island, up to 14 s of drawing, a 3 s close. The video
 * opens already low on the pen, draws in at most `drawMaxMs` (the trip was
 * 18 s), and closes on the whole island with the wave and one card.
 */
export const VIDEO_TIMING = { openMs: 250, drawMaxMs: 10_000, closeMs: 3_200 };

/** The film retimed for the video: its scenes' starts and lengths, nothing else. */
export function videoFilm(film: Film): Film {
  const draw = film.scenes.find((scene) => scene.kind === 'draw');
  const drawMs = Math.min(draw?.durationMs ?? 0, VIDEO_TIMING.drawMaxMs);
  const { openMs, closeMs } = VIDEO_TIMING;
  const scenes = film.scenes.map((scene) =>
    scene.kind === 'establish'
      ? { ...scene, startMs: 0, durationMs: openMs }
      : scene.kind === 'draw'
        ? { ...scene, startMs: openMs, durationMs: drawMs }
        : { ...scene, startMs: openMs + drawMs, durationMs: closeMs },
  );
  return { ...film, scenes, durationMs: openMs + drawMs + closeMs };
}

export function prepareVideo(input: Omit<VideoJobInput, 'choices' | 'tier'>): PreparedVideo {
  const film = videoFilm(input.film);
  const drawStartMs = film.scenes.find((scene) => scene.kind === 'draw')?.startMs ?? 0;
  const finaleAtMs = film.scenes.find((scene) => scene.kind === 'finale')?.startMs ?? film.durationMs;
  // Eased through each day: one steady speed a day changed pace in a frame (T-367).
  const paced = easeDays(planPacedFilm({
    roads: input.roads,
    awards: input.awards,
    drawFromMs: drawStartMs,
    drawMs: finaleAtMs - drawStartMs,
    dayKey: input.dayKey,
    tripStartKey: input.dayKey(input.firstTs),
    totalKm: input.totalKm,
  }));
  return {
    film,
    paced,
    drawStartMs,
    finaleAtMs,
    strokes: paced.strokes.map((stroke) => {
      const times = stroke.quiet ? sweepTimes(stroke.coordinates, stroke.timesMs[0], QUIET_SWEEP_MS) : stroke.timesMs;
      const flags = input.streets ? stroke.coordinates.slice(1).map((b, k) => (input.streets!.has(streetKey(stroke.coordinates[k], b)) ? 1 : 0)) : undefined;
      const split = splitByTime(stroke.coordinates, times, 1000 / VIDEO_FPS, flags);
      return {
        c: split.coordinates.map(([lon, lat]) => [Math.round(lon * 1e5), Math.round(lat * 1e5)]),
        t: split.timesMs.map(Math.round),
        ...(split.flags !== undefined && split.flags.includes(1) ? { s: split.flags } : {}),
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
  /** One per stretch; carried to each piece it is cut into. */
  flags?: readonly number[],
): { coordinates: [number, number][]; timesMs: number[]; flags?: number[] } {
  const outC: [number, number][] = [];
  const outT: number[] = [];
  const outF: number[] = [];
  for (let k = 0; k < coordinates.length; k += 1) {
    if (k > 0) {
      const [ax, ay] = coordinates[k - 1];
      const [bx, by] = coordinates[k];
      const ta = timesMs[k - 1];
      const tb = timesMs[k];
      const pieces = Math.ceil((tb - ta) / maxMs);
      if (flags) for (let j = 0; j < Math.max(1, pieces); j += 1) outF.push(flags[k - 1] ?? 0);
      for (let j = 1; j < pieces; j += 1) {
        const u = j / pieces;
        outC.push([ax + (bx - ax) * u, ay + (by - ay) * u]);
        outT.push(ta + (tb - ta) * u);
      }
    }
    outC.push([coordinates[k][0], coordinates[k][1]]);
    outT.push(timesMs[k]);
  }
  return flags ? { coordinates: outC, timesMs: outT, flags: outF } : { coordinates: outC, timesMs: outT };
}

/** A stretch between two points, either way round, as `streetPairs` keys it. */
export function streetKey(a: readonly [number, number], b: readonly [number, number]): string {
  const ka = `${Math.round(a[0] * 1e5)},${Math.round(a[1] * 1e5)}`;
  const kb = `${Math.round(b[0] * 1e5)},${Math.round(b[1] * 1e5)}`;
  return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
}

/** The stretches of `roads` that end on a point marked a town street (`TraceFix.street`). */
export function streetPairs(roads: readonly { points: ReadonlyArray<{ lat: number; lon: number; street?: true }> }[]): Set<string> {
  const keys = new Set<string>();
  for (const { points } of roads) {
    for (let k = 1; k < points.length; k += 1) {
      if (points[k].street) keys.add(streetKey([points[k - 1].lon, points[k - 1].lat], [points[k].lon, points[k].lat]));
    }
  }
  return keys;
}

/** The job for these choices; pass `prepared` (`prepareVideo`) to skip redoing the pacing. */
export function buildVideoJob(input: VideoJobInput, prepared: PreparedVideo = prepareVideo(input)): VideoJob {
  const { choices } = input;
  const { film, paced, drawStartMs, finaleAtMs } = prepared;
  const finale = film.scenes.find((scene) => scene.kind === 'finale');

  const plan = planOverlay({
    language: input.language,
    title: input.title,
    relief: input.relief,
    firstTs: input.firstTs,
    lastTs: input.lastTs,
    tripDays: Math.round((Date.parse(`${input.dayKey(input.lastTs)}T00:00:00Z`) - Date.parse(`${input.dayKey(input.firstTs)}T00:00:00Z`)) / MS_PER_DAY) + 1,
    paced,
    placeNames: input.placeNames,
    collected: finale?.kind === 'finale' ? finale.collected : input.awards.length,
    total: finale?.kind === 'finale' ? finale.total : input.awards.length,
    drawStartMs,
    finaleAtMs,
    durationMs: film.durationMs,
    info: choices.info,
    tier: input.tier,
    regions: input.regions,
  });

  // The camera: the frame without the info card is the whole height but for the title.
  const bottom = choices.info === 'full' ? 230 : 130;
  const viewport = { width: VIDEO_WIDTH, height: VIDEO_HEIGHT, padding: { top: 120, bottom, left: 24, right: 24 } };
  const whole = boundsOf(paced.strokes.flatMap((stroke) => stroke.coordinates));
  const stepMs = 1000 / VIDEO_FPS;
  const setup = cameraSetup(choices.camera, paced.days.length);
  const camera = cameraPath();

  function cameraPath() {
    const path = videoCameraPath({
      whole,
      days: paced.days.map((day) => ({ startMs: day.startMs, bounds: day.bounds })),
      viewport,
      durationMs: film.durationMs,
      stepMs,
      options: setup.options,
      // From the first frame (T-367: it opens on the pen, low, not on the island).
      follow: choices.camera === 'close' ? (t) => (t < finaleAtMs ? headAt(paced, Math.max(t, drawStartMs + 1)) : null) : undefined,
      frame: setup.turned ? (t) => (t < finaleAtMs ? penWindowBounds(paced, t, TURNED_WINDOW.backMs, TURNED_WINDOW.aheadMs) : null) : undefined,
      // The day's road stays on screen: below the title, above the card, clear of the sides.
      // (Not for the turned camera: the hold is worked out north up; its square framing holds instead.)
      keep:
        choices.camera === 'close' || setup.turned
          ? undefined
          : { boundsAt: (t) => (t < finaleAtMs ? dayDrawnBoundsAt(paced, t) : null), padding: keepPadding(choices.info, input.tier), pitch: setup.pitch, lower: setup.lower },
    });
    const restPadding = { top: 120, bottom: bottom + 20, left: SIDE, right: SIDE };
    const rest = fitBounds(setup.turned ? squareBox(whole) : whole, { width: VIDEO_WIDTH, height: VIDEO_HEIGHT, padding: restPadding });
    if (rest === null) return path;
    // Opens on the whole trip, centred, as it closes: the smoothed path was
    // already leaning toward the first day under the title, the island's far
    // end cut off (25 Nov). It joins the path as the pen starts. Fitted as seen
    // tilted: from straight above, the near corners went to the frame's edge (T-339).
    const centre = { lon: rest.coordinates.longitude, lat: rest.coordinates.latitude, zoom: rest.zoom };
    const held = setup.turned ? rest.zoom + DRIFT_ZOOM : zoomToHold(centre, whole, { width: VIDEO_WIDTH, height: VIDEO_HEIGHT }, restPadding, setup.pitch, setup.lower);
    // The close drifts in by DRIFT_ZOOM after it settles (`cameraBreath`): held for that too.
    const centred = { ...centre, zoom: Math.min(rest.zoom, held - DRIFT_ZOOM) };
    // The close camera opens already low on the pen (T-367): the whole island is the ending's.
    const opened = choices.camera === 'close' ? path : openCamera(path, centred, drawStartMs + 300, 1200);
    return easePath(settleCamera(opened, centred, finaleAtMs - 600, 1500), EASE[choices.camera]);
  }

  // The turned camera's bearing, a sample per frame of the path (same step).
  const bearings = setup.turned ? turnedBearings(camera, islandCentre(input.islandOutlines, whole), stepMs, TURNED_TURN) : null;
  const bearingAt = (t: number) => (bearings === null ? 0 : bearings[Math.min(bearings.length - 1, Math.max(0, Math.round(t / stepMs)))]);

  const durationMs = videoDurationMs(plan);
  const breath = { openMs: drawStartMs + 400, driftFromMs: finaleAtMs + 900, endMs: durationMs };
  const frames: VideoJob['frames'] = [];
  const overlays: OverlayFrame[] = [];
  for (let i = 0; i * stepMs <= durationMs; i += 1) {
    const t = i * stepMs;
    const cam = videoCameraAt(camera, Math.min(t, film.durationMs));
    if (cam === null) break;
    frames.push([Math.round(t), cam.lon, cam.lat, cam.zoom + cameraBreath(t, breath) - 1, bearingAt(Math.min(t, film.durationMs)), setup.pitch, setup.lower]);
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
  };
}

/**
 * The middle of the island the trip is on: the outlines (municipalities)
 * whose boxes meet the trip's box, grown by those that meet them in turn, so
 * a whole island joins up and one across the sea (Porto Santo) does not.
 * What the turned camera faces. From the content's outlines (D-017).
 */
export function islandCentre(outlines: VideoJobInput['islandOutlines'], trip: [number, number, number, number]): { lon: number; lat: number } {
  const boxes = outlines.filter((ring) => ring.length > 0).map((ring) => boundsOf(ring));
  const meets = (a: readonly number[], b: readonly number[]) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
  let island: [number, number, number, number] | null = null;
  const taken = boxes.map(() => false);
  for (let grew = true; grew; ) {
    grew = false;
    boxes.forEach((box, i) => {
      if (taken[i] || !meets(box, island ?? trip)) return;
      taken[i] = true;
      grew = true;
      island = island === null ? box : [Math.min(island[0], box[0]), Math.min(island[1], box[1]), Math.max(island[2], box[2]), Math.max(island[3], box[3])];
    });
  }
  const [w, s, e, n] = island ?? trip;
  return { lon: (w + e) / 2, lat: (s + n) / 2 };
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
