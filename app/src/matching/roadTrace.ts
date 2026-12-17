/**
 * Matched roads as timed lines, and the privacy clip every export needs (D-093).
 *
 * TIMED LINES
 * -----------
 * The replay film (`souvenir/composition.ts`) paces its drawing by time: a
 * stamp lands when the line reaches it. Matched chains carry the time of each
 * matched fix as a distance along the route (`MatchedChain.anchors`), so any
 * point on the route gets its time by interpolating between the anchors either
 * side of it. Between two fixes that is a guess of steady speed, which is what
 * the film already assumed between fixes.
 *
 * THE CLIP, AND WHY IT IS GEOMETRIC
 * ---------------------------------
 * Exports hide everything within `MASK_RADIUS_M` of where the user slept
 * (D-016, D-040) by removing those fixes before anything is drawn. That was
 * enough while the drawing was fixes joined by straight lines (almost: a short
 * gap drew a chord across the circle). **It is not enough for matched roads:**
 * the matcher bridges a gap along the network, so the fixes before and after
 * the circle would be joined by the actual streets inside it, down to the one
 * the user sleeps on. So every exported line is cut where it crosses the
 * circle, exactly, and nothing inside it survives, whatever produced it.
 *
 * Pure. Tested in `roadTrace.test.ts`.
 */

import type { MatchedChain } from './mapMatch.ts';
import { edgeSlice, isFaded } from './roadGraph.ts';
import type { RoadGraph } from './roadGraph.ts';

export type TimedPoint = { lat: number; lon: number; ts: number };

/** A stretch of a chain's route that is all faded (tunnel, cable car) or all not. */
export type TimedRun = { points: TimedPoint[]; faded: boolean };

/** A chain's route as points, each with the time it was reached. */
export function chainTimedPath(graph: RoadGraph, chain: MatchedChain): TimedPoint[] {
  const points: TimedPoint[] = [];
  for (const run of chainTimedRuns(graph, chain)) {
    for (const point of run.points) {
      const last = points[points.length - 1];
      if (last !== undefined && last.lat === point.lat && last.lon === point.lon) {
        continue;
      }
      points.push(point);
    }
  }
  return points;
}

/**
 * A chain's route as timed runs, a new one wherever it goes into a tunnel or
 * comes out. Neighbouring runs share their boundary point, so drawn one after
 * the other the line stays continuous; the film fades the underground ones,
 * as the map does (D-093).
 */
export function chainTimedRuns(graph: RoadGraph, chain: MatchedChain): TimedRun[] {
  const runs: TimedRun[] = [];
  const anchors = chain.anchors;
  let atM = 0;
  let anchor = 0;

  const timeAt = (metres: number): number => {
    while (anchor < anchors.length - 2 && anchors[anchor + 1].atM < metres) {
      anchor += 1;
    }
    const a = anchors[anchor];
    const b = anchors[Math.min(anchor + 1, anchors.length - 1)];
    if (b.atM <= a.atM) {
      return metres <= a.atM ? a.ts : b.ts;
    }
    const t = Math.max(0, Math.min(1, (metres - a.atM) / (b.atM - a.atM)));
    return a.ts + t * (b.ts - a.ts);
  };

  for (const piece of chain.pieces) {
    const faded = isFaded(graph, piece.edge);
    const previous = runs[runs.length - 1];
    if (previous === undefined || previous.faded !== faded) {
      const boundary = previous?.points[previous.points.length - 1];
      runs.push({ points: boundary === undefined ? [] : [boundary], faded });
    }
    const run = runs[runs.length - 1];
    const slice = edgeSlice(graph, piece.edge, piece.from, piece.to);
    for (let i = 0; i < slice.length; i += 1) {
      if (i > 0) {
        atM += metres(slice[i - 1], slice[i]);
      }
      const [lat, lon] = slice[i];
      const last = run.points[run.points.length - 1];
      if (last !== undefined && last.lat === lat && last.lon === lon) {
        continue;
      }
      run.points.push({ lat, lon, ts: timeAt(atM) });
    }
  }
  return runs.filter((each) => each.points.length >= 2);
}

/**
 * A counter of road lit, each stretch once however often it is travelled
 * (L6, 2026-10-09: the app shows one distance, *km de estradas acesas*, as the
 * passport always has). A stretch is a pair of the network's own points, so a
 * road driven there and back is the same stretch both ways. It used to be a
 * trip meter here, a road driven twice counting twice, and the viewer's day
 * then read 60 km beside a trip of 47.
 */
export function onceEachStretch(): (a: { lat: number; lon: number }, b: { lat: number; lon: number }, length: number) => number {
  const seen = new Set<string>();
  const key = (p: { lat: number; lon: number }) => `${p.lat.toFixed(6)},${p.lon.toFixed(6)}`;
  return (a, b, length) => {
    const [first, second] = [key(a), key(b)].sort();
    const stretch = `${first}|${second}`;
    if (seen.has(stretch)) return 0;
    seen.add(stretch);
    return length;
  };
}

/**
 * Road lit after `sinceTs`, in metres, each stretch once: the map's *"14 km
 * today"*. A stretch that straddles `sinceTs` counts its share by time.
 * Tunnels count: the user went through.
 */
export function litSinceM(
  graph: RoadGraph,
  chains: readonly MatchedChain[],
  sinceTs: number
): number {
  const count = onceEachStretch();
  let total = 0;
  for (const chain of chains) {
    const anchors = chain.anchors;
    if (anchors.length === 0 || anchors[anchors.length - 1].ts <= sinceTs) {
      continue;
    }
    for (const run of chainTimedRuns(graph, chain)) {
      for (let i = 1; i < run.points.length; i += 1) {
        const a = run.points[i - 1];
        const b = run.points[i];
        if (b.ts <= sinceTs) {
          continue;
        }
        const length = metres([a.lat, a.lon], [b.lat, b.lon]);
        const share = a.ts >= sinceTs || b.ts <= a.ts ? 1 : (b.ts - sinceTs) / (b.ts - a.ts);
        total += count(a, b, length * share);
      }
    }
  }
  return total;
}

/**
 * The route the chains travelled after `sinceTs`, as `[lon, lat]` points for
 * framing the camera on what is new (the map, 2026-10-04). Empty when nothing
 * was travelled since.
 */
export function pointsSince(
  graph: RoadGraph,
  chains: readonly MatchedChain[],
  sinceTs: number
): [number, number][] {
  const out: [number, number][] = [];
  for (const chain of chains) {
    const anchors = chain.anchors;
    if (anchors.length === 0 || anchors[anchors.length - 1].ts <= sinceTs) {
      continue;
    }
    const path = chainTimedPath(graph, chain);
    path.forEach((point, i) => {
      const previous = path[i - 1];
      if (point.ts <= sinceTs) {
        return;
      }
      // Where the new stretch begins, between two shape points: a straight
      // road has only its two ends, and framing needs the stretch, not a dot.
      if (previous !== undefined && previous.ts <= sinceTs && point.ts > previous.ts) {
        const t = (sinceTs - previous.ts) / (point.ts - previous.ts);
        out.push([
          previous.lon + (point.lon - previous.lon) * t,
          previous.lat + (point.lat - previous.lat) * t,
        ]);
      }
      out.push([point.lon, point.lat]);
    });
  }
  return out;
}

/** The time of the last fix any chain matched, or null with no chains. */
export function latestMatchedTs(chains: readonly MatchedChain[]): number | null {
  let latest: number | null = null;
  for (const chain of chains) {
    const last = chain.anchors[chain.anchors.length - 1];
    if (last !== undefined && (latest === null || last.ts > latest)) {
      latest = last.ts;
    }
  }
  return latest;
}

function metres(a: [number, number], b: [number, number]): number {
  const x = (b[1] - a[1]) * 111_320 * Math.cos((a[0] * Math.PI) / 180);
  const y = (b[0] - a[0]) * 110_540;
  return Math.sqrt(x * x + y * y);
}

/**
 * The parts of a line outside every one of several circles of one radius
 * (the export's mask, `accommodation.maskTrace`): each circle in reach of the
 * line clips what the ones before it left. Circles that cannot touch the
 * line's box are skipped, so a long trip's hundred day ends cost little.
 */
export function clipOutsideCircles(
  line: readonly TimedPoint[],
  centres: ReadonlyArray<{ lat: number; lon: number }>,
  radiusM: number
): TimedPoint[][] {
  let pieces: TimedPoint[][] = line.length >= 2 ? [[...line]] : [];
  if (centres.length === 0) return pieces;
  let south = Infinity;
  let north = -Infinity;
  let west = Infinity;
  let east = -Infinity;
  for (const p of line) {
    south = Math.min(south, p.lat);
    north = Math.max(north, p.lat);
    west = Math.min(west, p.lon);
    east = Math.max(east, p.lon);
  }
  const dLat = radiusM / 110_000;
  for (const centre of centres) {
    const dLon = radiusM / (110_000 * Math.max(0.05, Math.cos((centre.lat * Math.PI) / 180)));
    if (centre.lat < south - dLat || centre.lat > north + dLat || centre.lon < west - dLon || centre.lon > east + dLon) continue;
    pieces = pieces.flatMap((piece) => clipOutsideCircle(piece, centre, radiusM));
  }
  return pieces;
}

/**
 * The parts of a line outside a circle, as separate lines. Crossing points
 * are placed exactly on the circle, with their time interpolated.
 */
export function clipOutsideCircle(
  line: readonly TimedPoint[],
  centre: { lat: number; lon: number },
  radiusM: number
): TimedPoint[][] {
  const scaleX = 111_320 * Math.cos((centre.lat * Math.PI) / 180);
  const scaleY = 110_540;
  const toXY = (p: TimedPoint): [number, number] => [
    (p.lon - centre.lon) * scaleX,
    (p.lat - centre.lat) * scaleY,
  ];
  const inside = (p: TimedPoint): boolean => {
    const [x, y] = toXY(p);
    return x * x + y * y <= radiusM * radiusM;
  };
  const at = (a: TimedPoint, b: TimedPoint, t: number): TimedPoint => ({
    lat: a.lat + t * (b.lat - a.lat),
    lon: a.lon + t * (b.lon - a.lon),
    ts: a.ts + t * (b.ts - a.ts),
  });

  const out: TimedPoint[][] = [];
  let current: TimedPoint[] = [];
  const flush = () => {
    if (current.length >= 2) {
      out.push(current);
    }
    current = [];
  };

  for (let i = 0; i < line.length; i += 1) {
    const p = line[i];
    if (i === 0) {
      if (!inside(p)) {
        current.push(p);
      }
      continue;
    }
    const a = line[i - 1];
    // Where along a → b the segment meets the circle: |a + t(b - a)| = r.
    const [ax, ay] = toXY(a);
    const [bx, by] = toXY(p);
    const dx = bx - ax;
    const dy = by - ay;
    const qa = dx * dx + dy * dy;
    const qb = 2 * (ax * dx + ay * dy);
    const qc = ax * ax + ay * ay - radiusM * radiusM;
    const disc = qb * qb - 4 * qa * qc;
    const crossings: number[] = [];
    if (qa > 0 && disc > 0) {
      const root = Math.sqrt(disc);
      for (const t of [(-qb - root) / (2 * qa), (-qb + root) / (2 * qa)]) {
        if (t > 0 && t < 1) {
          crossings.push(t);
        }
      }
    }

    let wasInside = inside(a);
    for (const t of crossings) {
      const cross = at(a, p, t);
      if (wasInside) {
        current.push(cross); // leaving the circle: a new line starts here
      } else {
        current.push(cross); // entering it: this line ends here
        flush();
      }
      wasInside = !wasInside;
    }
    if (!inside(p)) {
      current.push(p);
    }
  }
  flush();
  return out;
}
