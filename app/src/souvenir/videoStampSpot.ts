/**
 * Where on the map a stamp lands in the trip video, and what gives way to it (T-377, 23 Dec 2026).
 *
 * It used to land on the place's first geofence. A levada has two, one at each
 * end, and is earned anywhere along it: a stamp of the Levada dos Tornos earned
 * 5 km from its start landed on that start, at the frame's edge and nowhere
 * near the road being drawn.
 *
 * So: the geofence the trip was at when the stamp was earned; at none, the spot
 * on the drawn road at that moment. The road is already cut away from the
 * places slept and the days' ends, so neither can point at a door.
 *
 * Pure: geofences, the drawn road and the moment in; a point out.
 */

import { distanceM } from '../recording/distance.ts';
import type { TimedRoad } from './pacedFilm.ts';

type Point = { lat: number; lon: number };

/** The road speaks for the moment only when it was drawn within this long of it, ms: past it, it is hidden or a gap. */
const ROAD_NEAR_MS = 15 * 60_000;

/** Just outside a geofence still means that place, metres: a landmark's stamp stays on the landmark. */
const FENCE_NEAR_M = 500;

export function stampSpot(fences: ReadonlyArray<Point & { radiusM: number }>, earnedTs: number, roads: readonly TimedRoad[]): Point | null {
  if (fences.length === 0) return null;
  const on = roadAt(roads, earnedTs);
  if (on === null) return { lat: fences[0].lat, lon: fences[0].lon };
  const nearest = fences.reduce((a, b) => (distanceM(on, b) < distanceM(on, a) ? b : a));
  const there = distanceM(on, nearest) <= nearest.radiusM + FENCE_NEAR_M;
  return there || on.awayMs > ROAD_NEAR_MS ? { lat: nearest.lat, lon: nearest.lon } : { lat: on.lat, lon: on.lon };
}

/** The drawn road's point at `ts`, or the one nearest to it in time and how far off it is. */
function roadAt(roads: readonly TimedRoad[], ts: number): (Point & { awayMs: number }) | null {
  let best: (Point & { awayMs: number }) | null = null;
  for (const { points } of roads) {
    for (let i = 0; i < points.length; i += 1) {
      const p = points[i];
      const next = points[i + 1];
      // A straight stretch keeps only its two ends: between them, by time.
      if (next !== undefined && p.ts <= ts && ts <= next.ts) {
        const u = next.ts === p.ts ? 0 : (ts - p.ts) / (next.ts - p.ts);
        return { lat: p.lat + (next.lat - p.lat) * u, lon: p.lon + (next.lon - p.lon) * u, awayMs: 0 };
      }
      const awayMs = Math.abs(p.ts - ts);
      if (best === null || awayMs < best.awayMs) best = { lat: p.lat, lon: p.lon, awayMs };
    }
  }
  return best;
}

type Camera = { lon: number; lat: number; zoom: number; bearing: number; pitch: number };

/** How far `to` lies from `from` on screen, points right and up, as if the ground were flat. */
function flatOffset(to: Point, from: Point, camera: Camera): [number, number] {
  const scale = (256 * 2 ** camera.zoom) / 360;
  const turn = (camera.bearing * Math.PI) / 180;
  const east = (to.lon - from.lon) * scale;
  const north = ((to.lat - from.lat) * scale) / Math.cos((from.lat * Math.PI) / 180);
  return [
    east * Math.cos(turn) - north * Math.sin(turn),
    (east * Math.sin(turn) + north * Math.cos(turn)) * Math.cos((camera.pitch * Math.PI) / 180),
  ];
}

/**
 * Whether a place's name goes under it: over it, the ring of a stamp landing
 * close by would be written across (seen on a real day, 23 Dec 2026).
 * The heights are `renderer.js` `placeLabel`'s and the ring's `STAMP_RING`.
 */
export function labelBelow(at: Point & { name: string }, ringed: readonly Point[], camera: Camera): boolean {
  const half = at.name.length * 4 + 4;
  return ringed.some((ring) => {
    const [right, up] = flatOffset(ring, at, camera);
    return Math.abs(right) < half + 16 && up > 8 - 16 && up < 29 + 16;
  });
}

/** The box beside a place that a stamp would cover, points: from and to sideways, and below and above the place. */
const BESIDE = { from: 18, to: 115, below: 45, above: 60 };

/**
 * The side a stamp goes to when the words leave no room above its place: 1 the
 * right, -1 the left. The one with less of the road under it, and never one the
 * frame's edge would push back over the place.
 *
 * Flat, seen from the camera's tilt: enough to choose a side, not to draw by.
 */
export function stampSide(
  at: Point,
  camera: Camera,
  strokes: ReadonlyArray<{ coordinates: ReadonlyArray<readonly [number, number]> }>,
  width: number,
): 1 | -1 {
  const onScreen = (lon: number, lat: number, from: Point) => flatOffset({ lon, lat }, from, camera);
  const x = width / 2 + onScreen(at.lon, at.lat, camera)[0];
  if (x + BESIDE.to > width) return -1;
  if (x - BESIDE.to < 0) return 1;
  let left = 0;
  let right = 0;
  for (const { coordinates } of strokes) {
    for (let i = 1; i < coordinates.length; i += 1) {
      const a = onScreen(coordinates[i - 1][0], coordinates[i - 1][1], at);
      const b = onScreen(coordinates[i][0], coordinates[i][1], at);
      const steps = Math.min(200, Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)));
      const each = Math.hypot(b[0] - a[0], b[1] - a[1]) / steps;
      for (let k = 0; k < steps; k += 1) {
        const u = (k + 0.5) / steps;
        const sx = a[0] + (b[0] - a[0]) * u;
        const sy = a[1] + (b[1] - a[1]) * u;
        if (sy < -BESIDE.below || sy > BESIDE.above || Math.abs(sx) < BESIDE.from || Math.abs(sx) > BESIDE.to) continue;
        if (sx > 0) right += each;
        else left += each;
      }
    }
  }
  if (left === right) return x < width / 2 ? 1 : -1;
  return right < left ? 1 : -1;
}
