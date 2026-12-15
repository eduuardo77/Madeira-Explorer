/**
 * The municipality tags (T-367): a stay is named, a pass is not, one at a time.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import type { PacedFilm } from './pacedFilm.ts';
import { planRegionTags, REPEAT_MS, STAY_MS, TAG_MS } from './regionTags.ts';

const square = (w: number, e: number): [number, number][] => [[w, 0], [e, 0], [e, 1], [w, 1], [w, 0]];
const regions = [
  { name: 'West', outline: square(0, 1) },
  { name: 'Middle', outline: square(1, 2) },
  { name: 'East', outline: square(2, 3) },
];

/** One stroke along the line lat 0.5, at `lon` at each time. */
function pen(points: [number, number][]): PacedFilm {
  return {
    strokes: [{ coordinates: points.map(([, lon]) => [lon, 0.5] as [number, number]), timesMs: points.map(([t]) => t), quiet: false }],
    days: [],
    awards: [],
    drawnKm: [],
  } as unknown as PacedFilm;
}

test('a stay is named where the pen enters; a pass through is not', () => {
  // West for 2 s, through Middle in 0.2 s, East for 2 s.
  const film = pen([[0, 0.1], [2000, 0.9], [2100, 1.5], [2200, 2.1], [4200, 2.9]]);
  const tags = planRegionTags(film, regions, 0, 4200);
  assert.deepEqual(tags.map((tag) => tag.name), ['West', 'East']);
  assert.ok(tags[0].lon < 1 && tags[1].lon > 2);
  for (const tag of tags) assert.equal(tag.endMs - tag.startMs, TAG_MS);
});

test('tags come one at a time: a stay begun under one is named after it, if the pen is still there', () => {
  // West 0.8 s, then East for 3 s: East waits for West's tag to go.
  const film = pen([[0, 0.1], [800, 0.9], [810, 2.1], [3800, 2.9]]);
  const tags = planRegionTags(film, regions, 0, 3800);
  assert.deepEqual(tags.map((tag) => tag.name), ['West', 'East']);
  assert.ok(tags[1].startMs >= tags[0].endMs);
  assert.ok(tags[0].endMs - tags[0].startMs >= STAY_MS);
});

test('the same municipality is not named again soon after', () => {
  const film = pen([[0, 0.1], [1500, 0.9], [1510, 1.1], [3000, 1.9], [3010, 0.9], [4500, 0.1]]);
  const tags = planRegionTags(film, regions, 0, 4500 + REPEAT_MS);
  assert.deepEqual(tags.map((tag) => tag.name), ['West', 'Middle']);
});

test('no outlines, no tags', () => {
  assert.deepEqual(planRegionTags(pen([[0, 0.1], [3000, 0.9]]), [], 0, 3000), []);
});
