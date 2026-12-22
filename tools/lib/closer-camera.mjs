/**
 * A closer camera for a day's video (T-374): a proposal for the lead, not in
 * the app. The opening and the last card keep the whole island, as approved
 * (D-119); between them the camera holds the day instead, never more than
 * `maxLevels` closer and never so near that the island's far edge rises behind
 * the words. The turn and the tilt are the app's own, untouched.
 */

const S = new URL('../../app/src/souvenir/', import.meta.url);
const { headAt } = await import(new URL('pacedFilm.ts', S));
const { verticalReach, zoomToHoldPoints } = await import(new URL('videoCamera.ts', S));
const { closenessAt, smoothstep } = await import(new URL('tripTimeline.ts', S));
const { CENTRE_SMOOTH_MS, LEAN, roomAt, VIDEO_HEIGHT, VIDEO_WIDTH, ZOOM_SMOOTH_MS } = await import(new URL('videoJob.ts', S));

/** The day's circle has this much room round it. */
const MARGIN = 1.3;
/** A day needing less than this many levels keeps today's camera: it fills the frame already (the crossing day needs 1.04). */
const WORTH_LEVELS = 1.2;
/** In after the cut to mist, out before the last card, ms. */
const IN = [2_000, 4_400];
const OUT = [10_800, 13_400];

export function closerFrames(job, paced, island, maxLevels) {
  const pts = paced.strokes.flatMap((s) => s.coordinates);
  const lons = pts.map((p) => p[0]);
  const lats = pts.map((p) => p[1]);
  const day = { lon: (Math.min(...lons) + Math.max(...lons)) / 2, lat: (Math.min(...lats) + Math.max(...lats)) / 2 };
  const k = Math.cos((day.lat * Math.PI) / 180);
  const half = { lon: (island.east - island.west) / 2, lat: (island.north - island.south) / 2 };
  const middle = { lon: (island.west + island.east) / 2, lat: (island.south + island.north) / 2 };
  const radius = Math.max(...pts.map(([x, y]) => Math.hypot((x - day.lon) * k, y - day.lat)));
  const wanted = Math.log2((half.lon * k) / (radius * MARGIN));
  const levels = Math.min(maxLevels, wanted);
  if (levels < WORTH_LEVELS) return { frames: job.frames, levels: 0 };

  const stepMs = 1000 / job.fps;
  const viewport = { width: VIDEO_WIDTH, height: VIDEO_HEIGHT };
  const near = job.frames.map((_, i) => {
    const t = i * stepMs;
    return smoothstep((t - IN[0]) / (IN[1] - IN[0])) * (1 - smoothstep((t - OUT[0]) / (OUT[1] - OUT[0])));
  });
  // What is held: the island's own ellipse, shrunk and moved to the day.
  const held = near.map((u) => {
    const size = 2 ** (-levels * u);
    const c = { lon: middle.lon + (day.lon - middle.lon) * u, lat: middle.lat + (day.lat - middle.lat) * u };
    const ring = Array.from({ length: 24 }, (_, a) => {
      const r = (a / 24) * 2 * Math.PI;
      return [c.lon + Math.cos(r) * half.lon * size, c.lat + Math.sin(r) * half.lat * size];
    });
    return { c, ring };
  });
  let pen = null;
  const centre = held.map(({ c }, i) => {
    const t = i * stepMs;
    pen = headAt(paced, t) ?? pen;
    // Today's lean toward the pen, given up as the camera comes near: the day is all in frame.
    const lean = pen === null ? 0 : (closenessAt(t) / 0.7) * LEAN * (1 - near[i]);
    return pen === null ? c : { lon: c.lon + (pen.lon - c.lon) * lean, lat: c.lat + (pen.lat - c.lat) * lean };
  });
  const lon = smooth(centre.map((c) => c.lon), CENTRE_SMOOTH_MS / stepMs);
  const lat = smooth(centre.map((c) => c.lat), CENTRE_SMOOTH_MS / stepMs);
  // The island's own ring: its far edge stays under the words however near the
  // camera is (what D-119 found: the mist behind the km and the compass).
  const whole = Array.from({ length: 24 }, (_, a) => {
    const r = (a / 24) * 2 * Math.PI;
    return [middle.lon + Math.cos(r) * half.lon, middle.lat + Math.sin(r) * half.lat];
  });
  /** The lowering that puts the held day on the room's floor, and the one that puts the island's top under the words. */
  const places = (i, z) => {
    const room = roomAt(i * stepMs);
    const f = job.frames[i];
    const at = { lon: lon[i], lat: lat[i], zoom: z };
    const day = verticalReach(at, held[i].ring, viewport, f[5], f[4]);
    const all = verticalReach(at, whole, viewport, f[5], f[4]);
    if (day === null || all === null) return null;
    return { onFloor: 2 * (VIDEO_HEIGHT / 2 - room.bottom - day.maxY), underTop: 2 * (room.top - VIDEO_HEIGHT / 2 - all.minY) };
  };
  const zoom = smooth(job.frames.map((f, i) => {
    const room = roomAt(i * stepMs);
    const today = f[3] + 1;
    const fit = zoomToHoldPoints({ lon: lon[i], lat: lat[i], zoom: 0 }, held[i].ring, viewport, { ...room, top: 0, bottom: 0 }, f[5], 0, f[4]);
    let low = Math.min(today, fit);
    let high = Math.max(today, fit);
    for (let n = 0; n < 24; n += 1) {
      const mid = (low + high) / 2;
      const p = places(i, mid);
      if (p !== null && p.underTop <= p.onFloor) low = mid; else high = mid;
    }
    return today + (low - today) * near[i];
  }), ZOOM_SMOOTH_MS / stepMs);
  const lower = smooth(zoom.map((z, i) => {
    const p = places(i, z);
    return p === null ? job.frames[i][6] : job.frames[i][6] + (Math.max(p.onFloor, p.underTop) - job.frames[i][6]) * near[i];
  }), ZOOM_SMOOTH_MS / stepMs);
  return { levels, frames: job.frames.map((f, i) => [f[0], lon[i], lat[i], zoom[i] - 1, f[4], f[5], lower[i], f[7]]) };
}

function smooth(values, sigma) {
  const reach = Math.ceil(sigma * 3);
  const last = values.length - 1;
  return values.map((_, i) => {
    let sum = 0;
    let w = 0;
    for (let j = -reach; j <= reach; j += 1) {
      const g = Math.exp(-(j * j) / (2 * sigma * sigma));
      sum += values[Math.min(last, Math.max(0, i + j))] * g;
      w += g;
    }
    return sum / w;
  });
}
