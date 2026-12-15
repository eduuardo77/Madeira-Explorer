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
// Pans to 36 km/s since the video draws in 10 s at most, not 14 (T-367): held to 26, the
// faster pen left it pulled back over the whole island for much of the trip.
export const CLOSE_CAMERA: VideoCameraOptions = { zoomInMax: 1.3, smoothMs: 350, zoomRateMax: 0.45, zoomInRateMax: 0.45, panMaxKmPerS: 36 };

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
   * The box to frame at each moment, or null for the whole (the turned day
   * camera, T-367). Fitted as a square, so it holds at any bearing.
   */
  frame?: (atMs: number) => Bounds | null;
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
    if (input.frame) {
      const box = day < 0 ? null : input.frame(t);
      const fit = box === null ? null : fitBounds(squareBox(box), viewport);
      raw.push(fit === null ? whole : { lon: fit.coordinates.longitude, lat: fit.coordinates.latitude, zoom: clamp(fit.zoom, whole.zoom, whole.zoom + options.zoomInMax) });
    } else if (input.follow) {
      // From the first frame: the caller says where the pen will start (T-367, the video opens on it).
      const pen = input.follow(t);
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
export function zoomToHold(camera: VideoCamera, bounds: Bounds | null, viewport: Viewport, padding: Padding, pitchDeg = 0, lower = 0): number {
  if (bounds === null) return Infinity;
  if (pitchDeg > 0) return zoomToHoldTilted(camera, bounds, viewport, padding, pitchDeg, lower);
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

function zoomToHoldTilted(camera: VideoCamera, bounds: Bounds, viewport: Viewport, padding: Padding, pitchDeg: number, lower: number): number {
  const below = lower / 2;
  const [west, south, east, north] = bounds;
  const halfW = viewport.width / 2;
  const halfH = viewport.height / 2;
  const distance = (0.5 / Math.tan(CAMERA_FOV / 2)) * viewport.height;
  const sin = Math.sin((pitchDeg * Math.PI) / 180);
  const cos = Math.cos((pitchDeg * Math.PI) / 180);
  const cx = mercX(camera.lon);
  const cy = mercY(camera.lat);
  // Offsets from the centre in world units, y toward the viewer (south).
  const corners = [
    [mercX(west) - cx, mercY(north) - cy],
    [mercX(east) - cx, mercY(north) - cy],
    [mercX(west) - cx, mercY(south) - cy],
    [mercX(east) - cx, mercY(south) - cy],
  ];
  // Every point moves out from the centre as the zoom grows, so the fit is a threshold.
  const fits = (zoom: number) => {
    const world = 256 * 2 ** zoom;
    for (const [dx, dy] of corners) {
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

/** `box` grown to a square on the ground, about its middle: fitted so, it holds at any bearing. */
export function squareBox([west, south, east, north]: [number, number, number, number]): [number, number, number, number] {
  const k = Math.cos((((south + north) / 2) * Math.PI) / 180);
  const halfDeg = Math.max((east - west) * k, north - south) / 2;
  const midLon = (west + east) / 2;
  const midLat = (south + north) / 2;
  return [midLon - halfDeg / k, midLat - halfDeg, midLon + halfDeg / k, midLat + halfDeg];
}

/**
 * Which way the turned camera faces along `path`, degrees clockwise from north
 * (T-367; the lead, 15 Dec 2026, on a view turned to the north coast: "the
 * turn view is nice"). It looks from the sea in towards `centre` (the island's
 * middle), so the coast being drawn is in front and the mountains behind it,
 * and the line is not lost behind a ridge. The way to the centre is averaged
 * as a vector, so a camera near the middle, where that way is unsure, counts
 * for little; smoothed `smoothMs` wide and turned at most `maxDegPerS`.
 */
export function turnedBearings(
  path: readonly VideoCamera[],
  centre: { lon: number; lat: number },
  stepMs: number,
  options: { smoothMs: number; maxDegPerS: number }
): number[] {
  const k = Math.cos((centre.lat * Math.PI) / 180);
  const vx = path.map((c) => (centre.lon - c.lon) * k);
  const vy = path.map((c) => centre.lat - c.lat);
  const sigma = Math.max(1e-6, options.smoothMs / stepMs);
  const reach = Math.ceil(sigma * 3);
  const n = path.length;
  const raw: number[] = [];
  for (let i = 0; i < n; i += 1) {
    let sx = 0;
    let sy = 0;
    for (let j = -reach; j <= reach; j += 1) {
      const w = Math.exp(-(j * j) / (2 * sigma * sigma));
      const m = clamp(i + j, 0, n - 1);
      sx += vx[m] * w;
      sy += vy[m] * w;
    }
    raw.push((Math.atan2(sx, sy) * 180) / Math.PI);
  }
  // Unwrapped, so a turn through north is not a spin the long way round.
  for (let i = 1; i < n; i += 1) raw[i] = raw[i - 1] + ((((raw[i] - raw[i - 1]) % 360) + 540) % 360) - 180;
  const step = (options.maxDegPerS * stepMs) / 1000;
  for (let i = 1; i < n; i += 1) raw[i] = clamp(raw[i], raw[i - 1] - step, raw[i - 1] + step);
  for (let i = n - 2; i >= 0; i -= 1) raw[i] = clamp(raw[i], raw[i + 1] - step, raw[i + 1] + step);
  return raw;
}
