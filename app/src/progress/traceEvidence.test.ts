/**
 * Tests for the evidence kept between stamp passes (T-384).
 *
 *     cd app && npm test
 *
 * One property matters: what is kept must equal what measuring the whole trip
 * again would say, after every batch. A stamp missed here is a stamp lost.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import type { Place } from '../content/contentPack.ts';
import type { TraceRow } from '../storage/traceCache.ts';
import { findArrivals } from './arrivalFromTrace.ts';
import { computeCoverage, type CoursePoint } from './levadaCoverage.ts';
import { gatherEvidence, type TraceEvidence } from './traceEvidence.ts';
import { rng } from '../../../tools/lib/syntheticTrips.mjs';

const read = (name: string) => JSON.parse(readFileSync(new URL(`../../../content/${name}`, import.meta.url), 'utf8'));
const places = read('pois.json').places as Place[];
const courses = new Map<string, CoursePoint[][]>(
  read('levadas.json').features.map((f: { properties: { placeId: string }; geometry: { coordinates: CoursePoint[][] } }) => [
    f.properties.placeId,
    f.geometry.coordinates,
  ])
);
const courseOf = (id: string) => courses.get(id) ?? null;

/** Batches wandering from place to place and along levadas, with vague fixes and late ones. */
function batches(seed: number): TraceRow[][] {
  const random = rng(seed);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)];
  let id = 0;
  let ts = 1_800_000_000_000;
  return Array.from({ length: 60 }, () => {
    const place = pick(places);
    const line = courses.get(place.id)?.[0];
    const centre = pick(place.geofences);
    const spread = random() < 0.5 ? 0.0015 : 0.006;
    return Array.from({ length: 5 + Math.floor(random() * 30) }, (_, i) => {
      const on = line === undefined ? null : line[Math.min(line.length - 1, i * 3)];
      ts += 20_000 + Math.floor(random() * 40_000);
      return {
        id: (id += 1),
        ts: random() < 0.05 ? ts - 3_600_000 : ts,
        lat: (on?.[1] ?? centre.lat) + (random() - 0.5) * spread,
        lon: (on?.[0] ?? centre.lon) + (random() - 0.5) * spread,
        accuracy_m: random() < 0.1 ? null : random() < 0.1 ? 400 : 5 + random() * 80,
        speed_mps: 1,
      };
    });
  });
}

const inOrder = (rows: TraceRow[]) => [...rows].sort((a, b) => a.ts - b.ts || a.id - b.id);

test('kept evidence equals measuring the whole trip again, after every batch', () => {
  for (const seed of [1, 2, 3]) {
    let rows: TraceRow[] = [];
    let kept: TraceEvidence | null = null;
    for (const batch of batches(seed)) {
      rows = inOrder([...rows, ...batch]);
      const evidence = gatherEvidence(kept, { tripId: 1, generation: 0 }, rows, courseOf);
      for (const place of places) {
        const line = courseOf(place.id);
        if (place.category === 'levada') {
          assert.deepEqual(evidence.coverageOf(place), line === null ? null : computeCoverage(line, rows), place.id);
        } else {
          assert.deepEqual(evidence.arrivalsOf(place), place.geofences.flatMap((g) => findArrivals(g, rows)), place.id);
        }
      }
      kept = evidence.kept;
    }
  }
});

test('a place nobody came near is not measured again, and one with a new fix is', () => {
  const rows = inOrder(batches(4).flat());
  const first = gatherEvidence(null, { tripId: 1, generation: 0 }, rows, courseOf);
  for (const place of places) place.category === 'levada' ? first.coverageOf(place) : first.arrivalsOf(place);
  assert.equal(first.measured(), places.filter((p) => p.category !== 'levada' || courseOf(p.id) !== null).length);

  const [visited, ...others] = places.filter((place) => place.category !== 'levada');
  const fix = { ...rows[rows.length - 1], id: rows.length + 1, lat: visited.geofences[0].lat, lon: visited.geofences[0].lon };
  const second = gatherEvidence(first.kept, { tripId: 1, generation: 0 }, [...rows, fix], courseOf);
  const far = others.filter((p) => p.geofences.every((g) => Math.abs(g.lat - fix.lat) > 0.05 || Math.abs(g.lon - fix.lon) > 0.05));
  for (const place of far) assert.equal(second.arrivalsOf(place), first.arrivalsOf(place), 'the very same reading');
  assert.equal(second.measured(), 0);
  second.arrivalsOf(visited);
  assert.equal(second.measured(), 1);
});

test('a place not asked about in one pass is measured in the next', () => {
  const rows = inOrder(batches(6).flat());
  const place = places.find((p) => p.category !== 'levada')!;
  const owner = { tripId: 1, generation: 0 };
  const first = gatherEvidence(null, owner, rows, courseOf);
  first.arrivalsOf(place);
  const there = { ...rows[rows.length - 1], id: rows.length + 1, lat: place.geofences[0].lat, lon: place.geofences[0].lon };
  const unasked = gatherEvidence(first.kept, owner, [...rows, there], courseOf);
  const third = gatherEvidence(unasked.kept, owner, [...rows, there], courseOf);
  assert.deepEqual(third.arrivalsOf(place), place.geofences.flatMap((g) => findArrivals(g, [...rows, there])));
});

test('another trip, an erase or a restore, or rows gone: everything is measured again', () => {
  const rows = inOrder(batches(5).flat());
  const place = places.find((p) => p.category !== 'levada')!;
  const first = gatherEvidence(null, { tripId: 1, generation: 0 }, rows, courseOf);
  first.arrivalsOf(place);
  const again = (tripId: number, generation: number, now: TraceRow[]) => {
    const evidence = gatherEvidence(first.kept, { tripId, generation }, now, courseOf);
    evidence.arrivalsOf(place);
    return evidence.measured();
  };
  assert.equal(again(1, 0, rows), 0);
  assert.equal(again(2, 0, rows), 1);
  assert.equal(again(1, 1, rows), 1);
  assert.equal(again(1, 0, rows.slice(1)), 1);
});
