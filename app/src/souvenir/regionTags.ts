/**
 * Where the pen is, named (T-367): a tag that pops up on the map as the pen
 * enters a municipality and stays there a while. On the whole trip the pen
 * crosses the island in a second or two, too fast to tell where it is (the
 * lead, 15 Dec 2026); the tag says it.
 *
 * Only a stay is named: the pen passing through a municipality on its way
 * somewhere is not. Tags come one at a time, each for `TAG_MS`; a stay that
 * starts while one is up is named when it is gone, if the pen is still there.
 * The municipality just named is not named again for `REPEAT_MS`.
 *
 * Pure: the paced pen and the outlines (from content, D-017) in; tags out.
 */

import { headAt, type PacedFilm } from './pacedFilm.ts';

/** A tag is up this long. */
export const TAG_MS = 1300;
/** The pen must stay in a municipality this long, from when it enters, to name it. */
export const STAY_MS = 600;
/** The same municipality is not named twice within this long. */
export const REPEAT_MS = 5000;
/** The pen's place is looked up this often. */
const STEP_MS = 40;

export type RegionOutline = { name: string; outline: ReadonlyArray<readonly [number, number]> };
export type RegionTag = { startMs: number; endMs: number; name: string; lon: number; lat: number };

export function planRegionTags(paced: PacedFilm, regions: readonly RegionOutline[], fromMs: number, untilMs: number): RegionTag[] {
  if (regions.length === 0 || untilMs <= fromMs) return [];
  const boxes = regions.map((region) => boxOf(region.outline));
  const regionAt = (lon: number, lat: number): number => {
    for (let i = 0; i < regions.length; i += 1) {
      const [w, s, e, n] = boxes[i];
      if (lon >= w && lon <= e && lat >= s && lat <= n && inside(regions[i].outline, lon, lat)) return i;
    }
    return -1;
  };

  // The pen's municipality over time: runs of one, the sea (-1) not breaking a run.
  type Run = { region: number; startMs: number; endMs: number; lon: number; lat: number };
  const runs: Run[] = [];
  for (let t = fromMs; t < untilMs; t += STEP_MS) {
    const head = headAt(paced, t);
    if (head === null) continue;
    const region = regionAt(head.lon, head.lat);
    if (region < 0) continue;
    const last = runs[runs.length - 1];
    if (last !== undefined && last.region === region) last.endMs = t + STEP_MS;
    else runs.push({ region, startMs: t, endMs: t + STEP_MS, lon: head.lon, lat: head.lat });
  }

  const tags: RegionTag[] = [];
  const lastNamed = new Map<number, number>();
  let freeAtMs = fromMs;
  for (const run of runs) {
    if (run.endMs - run.startMs < STAY_MS) continue;
    const startMs = Math.max(run.startMs, freeAtMs);
    // Named only while the pen is still there, with time to read it before the close.
    if (startMs > run.endMs - STAY_MS / 2 || startMs + TAG_MS > untilMs) continue;
    const named = lastNamed.get(run.region);
    if (named !== undefined && startMs - named < REPEAT_MS) continue;
    const at = startMs === run.startMs ? { lon: run.lon, lat: run.lat } : headAt(paced, startMs) ?? { lon: run.lon, lat: run.lat };
    tags.push({ startMs, endMs: startMs + TAG_MS, name: regions[run.region].name, lon: at.lon, lat: at.lat });
    lastNamed.set(run.region, startMs);
    freeAtMs = startMs + TAG_MS;
  }
  return tags;
}

function boxOf(ring: ReadonlyArray<readonly [number, number]>): [number, number, number, number] {
  let w = Infinity;
  let s = Infinity;
  let e = -Infinity;
  let n = -Infinity;
  for (const [lon, lat] of ring) {
    w = Math.min(w, lon);
    e = Math.max(e, lon);
    s = Math.min(s, lat);
    n = Math.max(n, lat);
  }
  return [w, s, e, n];
}

/** Even-odd ray cast. */
function inside(ring: ReadonlyArray<readonly [number, number]>, lon: number, lat: number): boolean {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
