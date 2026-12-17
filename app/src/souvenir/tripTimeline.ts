/**
 * The trip video's six scenes in time (T-369, D-119; the lead approved the
 * look on 16 Dec 2026, `docs/tripvideo/`).
 *
 * 15 s for every trip, free or paid. The road is shown whole for the opening,
 * then the mist comes down and the pen draws it again from the first metre;
 * the last scene is the whole trip, north up.
 *
 * The camera's pitch is keyed here per scene; its bearing and zoom follow the
 * person (`videoCamera.orbitBearings`), not a table.
 *
 * Pure: times in, numbers out.
 */

export const TRIP_VIDEO_MS = 15_000;

/**
 * The pen draws between these, ms: after the cut to mist, and done (its quiet
 * roads swept in too, `QUIET_SWEEP_MS` after) before the percentage, so the
 * road is whole and the km counter at its total first (the lead, 17 Dec 2026:
 * the percentage came while the road was still drawing; it ran to 12 s and
 * the percentage came at 10).
 */
export const DRAW_FROM_MS = 2_000;
export const DRAW_TO_MS = 9_600;
/** When the percentage comes: the whole road and its full km held a second first. */
export const PERCENT_FROM_MS = 10_600;
/** From here the camera comes round to north up, held from `NORTH_UP_MS`. */
export const CLOSE_FROM_MS = 13_000;
export const NORTH_UP_MS = 14_400;

export type TripScene = 'opening' | 'firstRoads' | 'stamp' | 'coast' | 'percentage' | 'keepsake';

export const SCENES: ReadonlyArray<{ scene: TripScene; fromMs: number }> = [
  { scene: 'opening', fromMs: 0 },
  { scene: 'firstRoads', fromMs: 2_000 },
  { scene: 'stamp', fromMs: 4_000 },
  { scene: 'coast', fromMs: 6_000 },
  { scene: 'percentage', fromMs: PERCENT_FROM_MS },
  { scene: 'keepsake', fromMs: 13_000 },
];

export function sceneAt(atMs: number): TripScene {
  let found: TripScene = 'opening';
  for (const s of SCENES) if (s.fromMs <= atMs) found = s.scene;
  return found;
}

/**
 * The time the roads (and the mist) are shown at: the whole trip for the
 * opening, then the pen's own clock. A frame whose clock is earlier than the
 * last one's is the cut: the renderer starts the roads and the mist over.
 */
export function roadClockAt(atMs: number): number {
  return atMs < DRAW_FROM_MS ? DRAW_TO_MS : atMs;
}

/**
 * The camera's tilt, degrees, at the middle of each scene, eased between. The
 * prototype's numbers, approved on 16 Dec.
 */
const KEYS: ReadonlyArray<{ atMs: number; pitch: number }> = [
  { atMs: 1_000, pitch: 50 },
  { atMs: 3_000, pitch: 48 },
  { atMs: 5_000, pitch: 56 },
  { atMs: 8_000, pitch: 56 },
  { atMs: 11_500, pitch: 46 },
  { atMs: NORTH_UP_MS, pitch: 38 },
];

export function tiltAt(atMs: number): { pitch: number } {
  if (atMs <= KEYS[0].atMs) return { pitch: KEYS[0].pitch };
  for (let k = 1; k < KEYS.length; k += 1) {
    if (atMs <= KEYS[k].atMs) {
      const a = KEYS[k - 1];
      const b = KEYS[k];
      return { pitch: a.pitch + (b.pitch - a.pitch) * smoothstep((atMs - a.atMs) / (b.atMs - a.atMs)) };
    }
  }
  return { pitch: KEYS[KEYS.length - 1].pitch };
}

/**
 * How much closer than the whole trip the camera may go, levels, while the pen
 * draws: none at the opening and the close, which show everything.
 */
export function closenessAt(atMs: number): number {
  const into = smoothstep((atMs - DRAW_FROM_MS) / 1_200);
  const out = 1 - smoothstep((atMs - (DRAW_TO_MS - 400)) / 1_600);
  return MAX_CLOSER * Math.min(into, out);
}
export const MAX_CLOSER = 0.7;

export function smoothstep(u: number): number {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
}
