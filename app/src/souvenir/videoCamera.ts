/**
 * The exported video's camera (T-329, D-112).
 *
 * The first by-day camera cut to each day's framing in under a second; on the
 * lead's trip it zoomed at up to 8.2 levels a second and reversed five times
 * ("the zoom-ins and zoom-outs are quite aggressive"). Here a day's framing is
 * only a target:
 *
 *   - at most `zoomInMax` levels closer than the whole trip (framed, never dived into);
 *   - smoothed over time with a Gaussian `smoothMs` wide, both ways, so the
 *     camera starts moving before a day and never overshoots, and short days
 *     blur into their neighbours instead of being chased;
 *   - the zoom held to `zoomRateMax` levels a second, and, when asked, the pan
 *     to `panMaxKmPerS`.
 *
 * Measured on trip 31 in the sketch: zoom at most 0.4 levels/s, 1.6 levels of
 * zoom travel over the drawing (the app's own film camera: 1.5 and 2.2).
 *
 * The close camera (*Câmara mais perto*) is the same machine with the pen as
 * its target (`follow`), `followZoom` levels in, smoothed less, its pan held.
 *
 * Zoom is Google's (256 px tiles), as `cameraFit.fitBounds` gives it. A
 * renderer with 512 px tiles (MapLibre) subtracts one.
 *
 * Pure: numbers in, a path out.
 */

import { fitBounds, type Bounds, type Viewport } from '../map/cameraFit.ts';

type Padding = NonNullable<Viewport['padding']>;

export type VideoCamera = { lon: number; lat: number; zoom: number };
export type CameraSample = VideoCamera & { atMs: number };

export type CameraDay = { startMs: number; bounds: [number, number, number, number] };

export type VideoCameraOptions = {
  zoomInMax: number;
  smoothMs: number;
  zoomRateMax: number;
  /** Closing in is slower than pulling out: a push, not a pump. Levels a second. */
  zoomInRateMax: number;
  /** km/s; 0 leaves the pan free. */
  panMaxKmPerS: number;
};

/**
 * The calm by-day camera, as the lead approved it in the sketch on 24 Nov 2026,
 * then made to keep the day's road in view (`keep`): days framed 0.5 levels in
 * rather than 0.7 and closed in on slowly, which held the extra zoom travel
 * that keeping costs to 1.9 levels over the lead's trip, from 1.8 (3.6 without them).
 */
export const DAY_CAMERA: VideoCameraOptions = { zoomInMax: 0.5, smoothMs: 700, zoomRateMax: 0.45, zoomInRateMax: 0.12, panMaxKmPerS: 0 };
/** *Câmara mais perto*: it follows the pen, so it smooths less and holds its pan. */
export const CLOSE_CAMERA: VideoCameraOptions = { zoomInMax: 1.3, smoothMs: 350, zoomRateMax: 0.45, zoomInRateMax: 0.45, panMaxKmPerS: 26 };

const KM_PER_DEG = 111.32;

/**
 * The camera for every `stepMs` of a film `durationMs` long.
 *
 * `follow(t)` (close camera) returns where the pen is, or null when there is
 * none; then the target is the whole trip. Without it, the target is the
 * framing of the day under way.
 */
export function videoCameraPath(input: {
  whole: [number, number, number, number];
  days: readonly CameraDay[];
  viewport: Viewport;
  durationMs: number;
  stepMs: number;
  options: VideoCameraOptions;
  follow?: (atMs: number) => { lon: number; lat: number } | null;
  /**
   * What has to be on screen at each moment (the day's road drawn so far),
   * inside `padding`. Without it a smoothed camera cropped the day's own road
   * in 8% of frames on the lead's trip, a third of it at worst (T-329, 25 Nov 2026).
   */
  keep?: { boundsAt: (atMs: number) => Bounds | null; padding: Padding; pitch?: number; lower?: number };
}): CameraSample[] {
  const { viewport, stepMs, options } = input;
  const wholeFit = fitBounds(input.whole, viewport);
  if (wholeFit === null) return [];
  const whole: VideoCamera = { lon: wholeFit.coordinates.longitude, lat: wholeFit.coordinates.latitude, zoom: wholeFit.zoom };
  const dayCams = input.days.map((day) => {
    const fit = fitBounds(day.bounds, {
      ...viewport,
      padding: {
        top: (viewport.padding?.top ?? 0) + 20,
        bottom: (viewport.padding?.bottom ?? 0) + 20,
        left: (viewport.padding?.left ?? 0) + 16,
        right: (viewport.padding?.right ?? 0) + 16,
      },
    });
    if (fit === null) return whole;
    return { lon: fit.coordinates.longitude, lat: fit.coordinates.latitude, zoom: clamp(fit.zoom, whole.zoom, whole.zoom + options.zoomInMax) };
  });

  // The targets, frame by frame.
  const count = Math.max(1, Math.ceil(input.durationMs / stepMs) + 1);
  const raw: VideoCamera[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = i * stepMs;
    let day = -1;
    for (let d = 0; d < input.days.length; d += 1) if (input.days[d].startMs <= t) day = d;
    if (input.follow) {
      const pen = day < 0 ? null : input.follow(t);
      raw.push(pen === null ? whole : { lon: pen.lon, lat: pen.lat, zoom: whole.zoom + options.zoomInMax });
    } else {
      raw.push(day < 0 ? whole : dayCams[day]);
    }
  }

  // Smoothed both ways.
  const sigma = Math.max(1e-6, options.smoothMs / stepMs);
  const reach = Math.ceil(sigma * 3);
  const weights: number[] = [];
  for (let j = -reach; j <= reach; j += 1) weights.push(Math.exp(-(j * j) / (2 * sigma * sigma)));
  const out: VideoCamera[] = raw.map((_, i) => {
    let lon = 0;
    let lat = 0;
    let zoom = 0;
    let w = 0;
    for (let j = -reach; j <= reach; j += 1) {
      const r = raw[clamp(i + j, 0, count - 1)];
      const k = weights[j + reach];
      lon += r.lon * k;
      lat += r.lat * k;
      zoom += r.zoom * k;
      w += k;
    }
    return { lon: lon / w, lat: lat / w, zoom: zoom / w };
  });

  // Zoom speed held, forwards then backwards so neither end is favoured.
  const zoomStep = (options.zoomRateMax * stepMs) / 1000;
  holdBothWays(out, (prev, cur) => {
    cur.zoom = clamp(cur.zoom, prev.zoom - zoomStep, prev.zoom + zoomStep);
  });
  // What must stay in view: zoom out enough, never past the speed limit, so
  // the limit is met by starting earlier rather than by cropping.
  if (input.keep) {
    const { boundsAt, padding, pitch = 0, lower = 0 } = input.keep;
    const ceiling = out.map((camera, i) => zoomToHold(camera, boundsAt(i * stepMs), input.viewport, padding, pitch, lower));
    for (let i = 1; i < count; i += 1) ceiling[i] = Math.min(ceiling[i], ceiling[i - 1] + zoomStep);
    for (let i = count - 2; i >= 0; i -= 1) ceiling[i] = Math.min(ceiling[i], ceiling[i + 1] + zoomStep);
    out.forEach((camera, i) => {
      camera.zoom = Math.min(camera.zoom, ceiling[i]);
    });
  }
  // Closing in held slower still; this only ever zooms out, so nothing kept leaves the frame.
  const inStep = (Math.min(options.zoomInRateMax, options.zoomRateMax) * stepMs) / 1000;
  for (let i = 1; i < count; i += 1) out[i].zoom = Math.min(out[i].zoom, out[i - 1].zoom + inStep);
  // Pan speed held, when asked.
  if (options.panMaxKmPerS > 0) {
    const panStepDeg = (options.panMaxKmPerS * stepMs) / 1000 / KM_PER_DEG;
    holdBothWays(out, (prev, cur) => {
      const k = Math.cos((cur.lat * Math.PI) / 180);
      const dx = (cur.lon - prev.lon) * k;
      const dy = cur.lat - prev.lat;
      const d = Math.hypot(dx, dy);
      if (d > panStepDeg) {
        cur.lon = prev.lon + ((dx / d) * panStepDeg) / k;
        cur.lat = prev.lat + (dy / d) * panStepDeg;
      }
    });
  }

  return out.map((camera, i) => ({ ...camera, atMs: i * stepMs }));
}

/**
 * The close: from `fromMs`, ease the path over `overMs` to rest on `target`
 * (the whole trip, centred), and hold it there to the end. The by-day path
 * parks the island where a card would leave room; without the card it should
 * sit in the middle (the lead saw it sink to the bottom edge, 24 Nov).
 */
export function settleCamera(path: readonly CameraSample[], target: VideoCamera, fromMs: number, overMs: number): CameraSample[] {
  return path.map((sample) => {
    const u = easeInOut((sample.atMs - fromMs) / overMs);
    if (u <= 0) return sample;
    return {
      atMs: sample.atMs,
      lon: sample.lon + (target.lon - sample.lon) * u,
      lat: sample.lat + (target.lat - sample.lat) * u,
      zoom: sample.zoom + (target.zoom - sample.zoom) * u,
    };
  });
}

/**
 * Zoom added to the camera at `atMs` so it is never still at either end: the
 * film opens a little wide and settles in while the title rises, and after the
 * close it keeps drifting in, slowly, to the last frame (the close sat frozen
 * for three seconds, 25 Nov). Levels, Google's; negative is wider.
 */
export function cameraBreath(atMs: number, at: { openMs: number; driftFromMs: number; endMs: number }): number {
  const opening = -OPEN_ZOOM * (1 - Math.sin((Math.PI / 2) * clamp(atMs / Math.max(1, at.openMs), 0, 1)));
  const u = clamp((atMs - at.driftFromMs) / Math.max(1, at.endMs - at.driftFromMs), 0, 1);
  return opening + DRIFT_ZOOM * u * u * (3 - 2 * u);
}

/** How wide the film opens, and how far the close drifts in, levels. */
export const OPEN_ZOOM = 0.25;
export const DRIFT_ZOOM = 0.12;

/**
 * The opening: held on `target` (the whole trip, centred) until `untilMs -
 * overMs`, then eased onto the path by `untilMs`. The mirror of `settleCamera`.
 */
export function openCamera(path: readonly CameraSample[], target: VideoCamera, untilMs: number, overMs: number): CameraSample[] {
  return path.map((sample) => {
    const u = easeInOut((sample.atMs - (untilMs - overMs)) / overMs);
    if (u >= 1) return sample;
    return {
      atMs: sample.atMs,
      lon: target.lon + (sample.lon - target.lon) * u,
      lat: target.lat + (sample.lat - target.lat) * u,
      zoom: target.zoom + (sample.zoom - target.zoom) * u,
    };
  });
}

/**
 * The last pass over a finished path, so it moves like a camera operator's and
 * not a program's (T-367; the lead, 15 Dec 2026: "still a bit choppy, you can
 * easily tell it's AI").
 *
 * Every limit above is a clamp, and a clamp turns a smooth curve into straight
 * runs with corners: the zoom went from still to its limit in one frame (jolts
 * of 15 levels/s² on the lead's trip), and the close camera slid at its pan cap
 * for whole seconds, 408 points a second, more than a frame's width. Here:
 *
 *   1. where the map would slide faster than `panMaxPtPerS` on screen, the
 *      camera pulls back instead, as a drone climbs to cross a valley;
 *   2. the zoom is eased so it only ever ends wider than it was: a moving
 *      minimum over the smoothing's reach, then the smoothing, which never
 *      rises above the minimum it smooths, so nothing kept in frame leaves it;
 *   3. the centre is smoothed the same width.
 *
 * Zoom is Google's (256 px tiles).
 */
export function easePath(path: readonly CameraSample[], options: { smoothMs: number; panMaxPtPerS: number }): CameraSample[] {
  const n = path.length;
  if (n < 3) return path.map((s) => ({ ...s }));
  const stepMs = path[1].atMs - path[0].atMs;
  const sigma = Math.max(1e-6, options.smoothMs / stepMs);
  const reach = Math.ceil(sigma * 3);
  const weights: number[] = [];
  for (let j = -reach; j <= reach; j += 1) weights.push(Math.exp(-(j * j) / (2 * sigma * sigma)));
  const smooth = (values: readonly number[]) =>
    values.map((_, i) => {
      let sum = 0;
      let w = 0;
      for (let j = -reach; j <= reach; j += 1) {
        const k = weights[j + reach];
        sum += values[clamp(i + j, 0, n - 1)] * k;
        w += k;
      }
      return sum / w;
    });

  const lon = smooth(path.map((s) => s.lon));
  const lat = smooth(path.map((s) => s.lat));
  // 1. Pulled back where the slide would be too fast, from the smoothed centre's speed.
  const perStep = (options.panMaxPtPerS * stepMs) / 1000;
  const cap = path.map((s, i) => {
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    const world = Math.hypot(mercX(lon[b]) - mercX(lon[a]), mercY(lat[b]) - mercY(lat[a])) / (b - a);
    return world > 0 ? Math.min(s.zoom, Math.log2(perStep / (256 * world))) : s.zoom;
  });
  // 2. Eased, never closer than the path or the cap: a moving minimum, then the smoothing.
  const floor = cap.map((_, i) => {
    let m = Infinity;
    for (let j = -reach; j <= reach; j += 1) m = Math.min(m, cap[clamp(i + j, 0, n - 1)]);
    return m;
  });
  const zoom = smooth(floor);
  return path.map((s, i) => ({ atMs: s.atMs, lon: lon[i], lat: lat[i], zoom: zoom[i] }));
}

/** The camera at `atMs`, between samples. */
export function videoCameraAt(path: readonly CameraSample[], atMs: number): VideoCamera | null {
  if (path.length === 0) return null;
  const step = path.length > 1 ? path[1].atMs - path[0].atMs : 1;
  const f = clamp(atMs / step, 0, path.length - 1);
  const i = Math.floor(f);
  const u = f - i;
  const a = path[i];
  const b = path[Math.min(path.length - 1, i + 1)];
  return { lon: a.lon + (b.lon - a.lon) * u, lat: a.lat + (b.lat - a.lat) * u, zoom: a.zoom + (b.zoom - a.zoom) * u };
}

/**
 * MapLibre's camera (4.7.1, as vendored): a 36.87° vertical field of view, so it
 * stands 1.5 frame heights from the centre it looks at.
 */
const CAMERA_FOV = 0.6435011087932844;

/**
 * The closest zoom (Google's) at which `bounds` sits inside the padded frame, the
 * camera's centre unmoved, the map tilted `pitchDeg` (north up).
 *
 * ⚠ The video is tilted 50° (T-339): its near half, the bottom of the frame, is
 * magnified. Held as if seen from straight above, a day on the south coast went
 * out at the left edge at Caniço (5 Dec 2026). The relief's height is left out.
 *
 * `lower`: the frame's top padding as sent to MapLibre (the job's frames), which
 * puts the centre half that far below the frame's middle.
 */
export function zoomToHold(
  camera: VideoCamera,
  bounds: Bounds | null,
  viewport: Viewport,
  padding: Padding,
  pitchDeg = 0,
  lower = 0,
  bearingDeg = 0,
): number {
  if (bounds === null) return Infinity;
  if (pitchDeg > 0 || bearingDeg % 360 !== 0) {
    const [west, south, east, north] = bounds;
    return zoomToHoldPoints(camera, [[west, north], [east, north], [west, south], [east, south]], viewport, padding, pitchDeg, lower, bearingDeg);
  }
  const [west, south, east, north] = bounds;
  const halfW = viewport.width / 2;
  const halfH = viewport.height / 2;
  const below = lower / 2;
  const cx = mercX(camera.lon);
  const cy = mercY(camera.lat);
  // World width in points that each edge allows; the smallest wins.
  let world = Infinity;
  const allow = (offset: number, room: number) => {
    if (offset > 1e-12) world = Math.min(world, Math.max(1, room) / offset);
  };
  allow(mercX(east) - cx, halfW - (padding.right ?? 0));
  allow(cx - mercX(west), halfW - (padding.left ?? 0));
  allow(mercY(south) - cy, halfH - below - (padding.bottom ?? 0));
  allow(cy - mercY(north), halfH + below - (padding.top ?? 0));
  return world === Infinity ? Infinity : Math.log2(world / 256);
}

/**
 * The closest zoom (Google's) at which every point, [lon, lat], sits inside the
 * padded frame, the camera's centre unmoved, tilted `pitchDeg` and turned to
 * face `bearingDeg` (MapLibre's: the direction the camera looks, clockwise from
 * north). T-369: the trip video turns, so a box's corners no longer stand for
 * what is in it; a turned box's corners lie out in the sea and held the island
 * small. The relief's height is left out.
 */
export function zoomToHoldPoints(
  camera: VideoCamera,
  points: ReadonlyArray<readonly [number, number]>,
  viewport: Viewport,
  padding: Padding,
  pitchDeg = 0,
  lower = 0,
  bearingDeg = 0,
): number {
  if (points.length === 0) return Infinity;
  const below = lower / 2;
  const halfW = viewport.width / 2;
  const halfH = viewport.height / 2;
  const distance = (0.5 / Math.tan(CAMERA_FOV / 2)) * viewport.height;
  const sin = Math.sin((pitchDeg * Math.PI) / 180);
  const cos = Math.cos((pitchDeg * Math.PI) / 180);
  const b = (bearingDeg * Math.PI) / 180;
  const bs = Math.sin(b);
  const bc = Math.cos(b);
  const cx = mercX(camera.lon);
  const cy = mercY(camera.lat);
  // Offsets from the centre in world units, turned to the screen: x right, y toward the viewer.
  const offsets = points.map(([lon, lat]) => {
    const dx = mercX(lon) - cx;
    const dy = mercY(lat) - cy;
    return [dx * bc + dy * bs, -dx * bs + dy * bc];
  });
  // Every point moves out from the centre as the zoom grows, so the fit is a threshold.
  const fits = (zoom: number) => {
    const world = 256 * 2 ** zoom;
    for (const [dx, dy] of offsets) {
      const gx = dx * world;
      const gy = dy * world;
      const depth = distance - gy * sin;
      if (depth <= 1) return false;
      const x = (distance * gx) / depth;
      const y = (distance * gy * cos) / depth;
      if (x > halfW - (padding.right ?? 0) || -x > halfW - (padding.left ?? 0)) return false;
      if (y > halfH - below - (padding.bottom ?? 0) || -y > halfH + below - (padding.top ?? 0)) return false;
    }
    return true;
  };
  let low = 0;
  let high = 24;
  if (fits(high)) return Infinity;
  if (!fits(low)) return low;
  for (let i = 0; i < 40; i += 1) {
    const mid = (low + high) / 2;
    if (fits(mid)) low = mid;
    else high = mid;
  }
  return low;
}

/**
 * How far above and below the camera's centre `points` reach on screen, points
 * of the frame, at `camera.zoom` (Google's), tilted `pitchDeg` and turned to
 * `bearingDeg`, as `zoomToHoldPoints` projects them: y grows down the frame.
 * Null when none is in front of the camera. The relief's height is left out.
 */
export function verticalReach(
  camera: VideoCamera,
  points: ReadonlyArray<readonly [number, number]>,
  viewport: Viewport,
  pitchDeg = 0,
  bearingDeg = 0,
): { minY: number; maxY: number } | null {
  const distance = (0.5 / Math.tan(CAMERA_FOV / 2)) * viewport.height;
  const sin = Math.sin((pitchDeg * Math.PI) / 180);
  const cos = Math.cos((pitchDeg * Math.PI) / 180);
  const b = (bearingDeg * Math.PI) / 180;
  const world = 256 * 2 ** camera.zoom;
  const cx = mercX(camera.lon);
  const cy = mercY(camera.lat);
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [lon, lat] of points) {
    const dx = mercX(lon) - cx;
    const dy = mercY(lat) - cy;
    const gy = (-dx * Math.sin(b) + dy * Math.cos(b)) * world;
    const depth = distance - gy * sin;
    if (depth <= 1) continue;
    const y = (distance * gy * cos) / depth;
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  return minY === Infinity ? null : { minY, maxY };
}

// --- the turn (T-369) -----------------------------------------------------------

/**
 * The trip video's bearing, degrees, for every `stepMs` from 0 to `durationMs`
 * (T-369, D-119; the lead approved the look on 16 Dec 2026: the island turns).
 *
 * It opens north up, the whole trip lit as the close will show it. Then the
 * camera follows the person, not a fixed tour: while the pen draws, it
 * looks from the pen's side of the trip toward its middle, so the road being
 * drawn is on the near side, seen in from the sea. Then:
 *
 *   - one turn in one direction, from where the pen starts to north up at the
 *     close (none, or one whole turn, either way round), or, for a trip that
 *     stayed on one side, a gentle swing of at most `SWING_DEG` and back:
 *     whichever strays least from where the pen asks to be seen from, each
 *     degree turned counted against it; in a turn, where the pen asks for the
 *     way back, the camera waits;
 *   - never faster than `maxDegPerS`, held from both ends, so it reaches north up
 *     (a whole number of turns: 0, 360 or -360) by `northUpMs` and holds it;
 *   - eased: smoothed `smoothMs` wide, which keeps both the one direction and
 *     the speed limit.
 *
 * A trip that stayed on one coast swings gently; one round the island turns
 * once. Pure: the pen's position by time in, bearings out (unwrapped: never
 * reduce them mod 360, or a turn through north jumps).
 */
export function orbitBearings(input: {
  centre: { lon: number; lat: number };
  /** How far the trip reaches from its centre, degrees of latitude: below a share of it, the pen is "in the middle". */
  radiusDeg: number;
  penAt: (atMs: number) => { lon: number; lat: number } | null;
  durationMs: number;
  stepMs: number;
  drawFromMs: number;
  drawToMs: number;
  northUpMs: number;
  maxDegPerS?: number;
  smoothMs?: number;
  lookAheadMs?: number;
  /** False for a trip that stayed in one small part of its island: it swings, never turns. */
  turns?: boolean;
  /**
   * True for a trip that reached its island's far (north) side: it turns, never
   * only swings, so that coast is seen from the north (the lead, 17 Dec 2026: a
   * day to Santana swung 30 degrees and held one angle for 7 s).
   */
  mustTurn?: boolean;
  /**
   * Seen from here while the pen draws, whatever side the pen is on, degrees the
   * camera faces: the side no mountain hides the road from (`videoRelief`, T-377).
   */
  side?: number;
}): number[] {
  const { stepMs } = input;
  const maxDegPerS = input.maxDegPerS ?? ORBIT_MAX_DEG_PER_S;
  const smoothMs = input.smoothMs ?? ORBIT_SMOOTH_MS;
  const lookAheadMs = input.lookAheadMs ?? ORBIT_LOOK_AHEAD_MS;
  const count = Math.max(1, Math.floor(input.durationMs / stepMs) + 1);
  const k = Math.cos((input.centre.lat * Math.PI) / 180);

  // Where the pen asks to be seen from, as a unit vector (summed, so it can be smoothed), per frame.
  const wish: ([number, number] | null)[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = i * stepMs;
    // The opening shows the whole trip as the close will: from the south, north up.
    if (t < input.drawFromMs) { wish.push([0, 1]); continue; }
    if (t > input.drawToMs) { wish.push(null); continue; }
    if (input.side !== undefined) {
      wish.push([Math.sin((input.side * Math.PI) / 180), Math.cos((input.side * Math.PI) / 180)]);
      continue;
    }
    const pen = input.penAt(Math.min(input.drawToMs, t + lookAheadMs));
    if (pen === null) { wish.push(null); continue; }
    // Facing from the pen toward the centre.
    const east = (input.centre.lon - pen.lon) * k;
    const north = input.centre.lat - pen.lat;
    const d = Math.hypot(east, north);
    // Near the middle the direction means little: weighed by how far out the pen is.
    const w = Math.min(1, d / Math.max(1e-9, input.radiusDeg * 0.6));
    wish.push(d < 1e-12 ? null : [(east / d) * w, (north / d) * w]);
  }
  // Smoothed over a wide window, so short days do not swing the camera about.
  const sigma = Math.max(1e-6, WISH_SMOOTH_MS / stepMs);
  const reach = Math.ceil(sigma * 3);
  const desired: (number | null)[] = wish.map((_, i) => {
    let e = 0;
    let n = 0;
    for (let j = -reach; j <= reach; j += 1) {
      const v = wish[i + j];
      if (!v) continue;
      const g = Math.exp(-(j * j) / (2 * sigma * sigma));
      e += v[0] * g;
      n += v[1] * g;
    }
    return Math.hypot(e, n) < 1e-9 ? null : (Math.atan2(e, n) * 180) / Math.PI;
  });
  // Frames with no wish hold the nearest one; a trip with none faces north.
  const firstWish = desired.find((d) => d !== null) ?? 0;
  let held = firstWish;
  const want = desired.map((d) => (d === null ? held : (held = d)));
  const start = wrap180(want[0]);
  const step = (maxDegPerS * stepMs) / 1000;
  const closeFrom = Math.floor(input.northUpMs / stepMs);

  // Each way round, ending north up where it began or one whole turn on. From
  // the nearest north: rounding up or down from a start a hair off north
  // (-0.1 degrees) counted a whole turn too many, and a trip round the island
  // turned 720 degrees (17 Dec 2026).
  const north = Math.round(start / 360) * 360;
  const candidate = (dir: 1 | -1, turns: 0 | 1): number[] => {
    const end = north + dir * 360 * turns;
    const low = Math.min(start, end);
    const high = Math.max(start, end);
    const b: number[] = [start];
    for (let i = 1; i < count; i += 1) {
      const prev = b[i - 1];
      const d = clamp(prev + wrap180(want[i] - prev), low, high);
      b.push(dir > 0 ? Math.max(prev, d) : Math.min(prev, d));
    }
    for (let i = Math.floor(input.drawToMs / stepMs) + 1; i < count; i += 1) b[i] = end;
    // The speed limit from the start, then from the end, which pins north up.
    for (let i = 1; i < count; i += 1) b[i] = clamp(b[i], b[i - 1] - step, b[i - 1] + step);
    for (let i = closeFrom; i < count; i += 1) b[i] = end;
    for (let i = count - 2; i >= 0; i -= 1) b[i] = clamp(b[i], b[i + 1] - step, b[i + 1] + step);
    // Never a wait inside the turn: where the pen doubles back the camera only
    // slows, to half its average speed at least. Waiting read as a stutter (a
    // Porto Santo trip stopped and started twice, 17 Dec). Half the camera
    // plus half a steady turn: still one way, still under the speed limit.
    // From where it first moves to where it last moves (over 5 degrees a second).
    const moving = (i: number) => Math.abs(b[i + 1] - b[i]) > (5 * stepMs) / 1000;
    let m0 = 0;
    while (m0 < count - 1 && !moving(m0)) m0 += 1;
    let m1 = count - 2;
    while (m1 > m0 && !moving(m1)) m1 -= 1;
    m1 += 1;
    // And from the first frame the pen draws to north up: a turn that waited for
    // the pen at the start, or arrived early, held still while the road drew.
    if (m1 > m0) {
      m0 = Math.min(m0, Math.floor(input.drawFromMs / stepMs));
      m1 = Math.max(m1, Math.min(count - 1, closeFrom));
    }
    if (m1 - m0 > 1) {
      for (let i = m0 + 1; i < m1; i += 1) b[i] = (b[i] + b[m0] + ((b[m1] - b[m0]) * (i - m0)) / (m1 - m0)) / 2;
    }
    return b;
  };
  // A trip on one side of the island: a gentle swing out and back, no turn at
  // all, toward the side the pen asks for on average. Always moving: out from
  // the first frame the pen draws to the middle of the way to north up, then
  // back, a straight run eased at the turnaround (`SWING_TURN_MS`). Clamped to
  // the pen's wish it held at its limit for seconds (7 s on the lead's 21 Nov
  // day, 17 Dec 2026).
  const swing = (): number[] => {
    let e = 0;
    let n = 0;
    for (let i = 0; i < count; i += 1) {
      const t = i * stepMs;
      if (t < input.drawFromMs || t > input.drawToMs || wish[i] === null) continue;
      e += Math.sin((want[i] * Math.PI) / 180);
      n += Math.cos((want[i] * Math.PI) / 180);
    }
    const side = Math.atan2(e, n) >= 0 ? 1 : -1;
    const from = input.drawFromMs;
    const to = input.northUpMs;
    const mid = (from + to) / 2;
    const raw = Array.from({ length: count }, (_, i) => {
      const t = i * stepMs;
      const u = t <= from || t >= to ? 0 : 1 - Math.abs(t - mid) / (mid - from);
      return side * SWING_DEG * u;
    });
    // The turnaround eased, the ends too: smoothing keeps it under the straight run's speed.
    const sigma = SWING_TURN_MS / stepMs;
    const reach = Math.ceil(sigma * 3);
    const b = raw.map((_, i) => {
      let sum = 0;
      let w = 0;
      for (let j = -reach; j <= reach; j += 1) {
        const g = Math.exp(-(j * j) / (2 * sigma * sigma));
        sum += raw[clamp(i + j, 0, count - 1)] * g;
        w += g;
      }
      return sum / w;
    });
    for (let i = closeFrom; i < count; i += 1) b[i] = 0;
    return b;
  };
  // What a camera costs: each frame, how far it is from where the pen asks to be
  // seen from, plus every degree it turns, so it does not turn for little.
  const cost = (b: readonly number[]): number => {
    let c = 0;
    for (let i = 0; i < count; i += 1) {
      if (wish[i] !== null) c += Math.abs(wrap180(b[i] - want[i]));
      if (i > 0) c += TURN_COST * count * Math.abs(b[i] - b[i - 1]);
    }
    return c;
  };
  let raw = input.mustTurn ? candidate(1, 1) : swing();
  let best = input.mustTurn ? Infinity : cost(raw);
  const options = input.turns === false ? [] : input.mustTurn ? ([[1, 1], [-1, 1]] as const) : ([[1, 0], [-1, 0], [1, 1], [-1, 1]] as const);
  for (const [dir, turns] of options) {
    const b = candidate(dir, turns);
    const c = cost(b);
    if (c < best) {
      best = c;
      raw = b;
    }
  }

  // Eased: smoothing a sequence that only moves one way, at most `step` a frame, keeps both.
  const s = Math.max(1e-6, smoothMs / stepMs);
  const r = Math.ceil(s * 3);
  const weights: number[] = [];
  for (let j = -r; j <= r; j += 1) weights.push(Math.exp(-(j * j) / (2 * s * s)));
  return raw.map((_, i) => {
    let sum = 0;
    let w = 0;
    for (let j = -r; j <= r; j += 1) {
      const g = weights[j + r];
      sum += raw[clamp(i + j, 0, count - 1)] * g;
      w += g;
    }
    return sum / w;
  });
}

/** About 60 degrees a second at most (the spec), kept a little under. */
export const ORBIT_MAX_DEG_PER_S = 55;
/** The easing's width, ms. */
export const ORBIT_SMOOTH_MS = 220;
/** The camera turns toward where the pen is going, this far ahead, ms. */
export const ORBIT_LOOK_AHEAD_MS = 900;
/** How widely the pen's wish is averaged, ms: a day's few hundred ms do not swing it. */
const WISH_SMOOTH_MS = 700;
/** A degree turned, weighed against a degree of the pen's wish missed for the whole video, as a share. */
const TURN_COST = 0.04;
/** The gentle swing's reach either side of north up, degrees, for a trip that stayed on one side. */
export const SWING_DEG = 30;
/** How long a swing takes to turn round at its widest, ms (a Gaussian's width): never a hold. */
export const SWING_TURN_MS = 260;
/** The swing's speed limit, degrees a second: 60 degrees across in three seconds. */
export const SWING_MAX_DEG_PER_S = 20;

export function wrap180(deg: number): number {
  return ((((deg + 180) % 360) + 360) % 360) - 180;
}

function mercX(lon: number): number {
  return (lon + 180) / 360;
}

function mercY(lat: number): number {
  return (1 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / Math.PI) / 2;
}

function holdBothWays(path: VideoCamera[], hold: (prev: VideoCamera, cur: VideoCamera) => void): void {
  for (let i = 1; i < path.length; i += 1) hold(path[i - 1], path[i]);
  for (let i = path.length - 2; i >= 0; i -= 1) hold(path[i + 1], path[i]);
}

function easeInOut(u: number): number {
  const x = clamp(u, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}
