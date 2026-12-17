/**
 * The trip video's roads from the masked export (T-369, D-040): fewer points,
 * the same line, and still nothing inside the mask.
 *
 * The export is clipped round the places the trip slept and its days' ends (`exportRoadSegments`)
 * and then simplified for drawing (`keepSimplified`, 3 m). Simplifying after
 * the clip lets a chord across a bend dip back inside the circle by up to the
 * tolerance, so the simplified line is clipped once more. The renderer clears
 * the mist along exactly these lines and nothing else, so a line kept out of
 * the circle keeps the mist's holes out of it too.
 *
 * Pure: segments, the mask and its radius in; roads out.
 */

import { keepSimplified } from '../map/simplifyLine.ts';
import { clipOutsideCircles, type TimedPoint } from '../matching/roadTrace.ts';
import type { TimedRoad } from './pacedFilm.ts';

export function videoRoads(
  segments: ReadonlyArray<ReadonlyArray<TimedPoint>>,
  masks: ReadonlyArray<{ lat: number; lon: number }>,
  radiusM: number,
): TimedRoad[] {
  return segments.flatMap((fixes) => {
    const simple = keepSimplified(fixes);
    const pieces = clipOutsideCircles(simple, masks, radiusM);
    return pieces.filter((points) => points.length >= 2).map((points) => ({ points: points.map(({ ts, lat, lon }) => ({ ts, lat, lon })) }));
  });
}
