/**
 * The masked trip's kept chains (T-378).
 *
 *     cd app && npm test
 *
 * ⚠⚠ What matters: whatever is hidden between two visits, the roads must be the
 * ones a whole matching of today's masked trace gives. A road kept after the
 * mask took its fixes would leave the phone in a video (D-040).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { fromStored } from './chainStore.ts';
import { markFixes, mergeExport, resumeExport, type KeptExport } from './exportStore.ts';
import { matchTrace, MOTION_CONTEXT_MS, type MatchedChain, type MatchFix } from './mapMatch.ts';
import { decodeRoadGraph, pointAt, type RoadFile } from './roadGraph.ts';
import { visitedEdges } from './visitedRoads.ts';
import { distanceM } from '../recording/distance.ts';
import { randomRoute, rng, sampleTrip } from '../../../tools/lib/syntheticTrips.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

/** The shipped network, for a realistic trip. */
const graph = decodeRoadGraph(
  JSON.parse(readFileSync(path.join(repoRoot, 'content/roads.json'), 'utf8')) as RoadFile
);

/** Three walks in Funchal with stops between them, and the desk-like rest after. */
function dayOfWalks(): MatchFix[] {
  const starts = [[32.6496, -16.9086], [32.6480, -16.9020], [32.6520, -16.9150]];
  const fixes: MatchFix[] = [];
  let clock = 1_800_000_000_000;
  starts.forEach(([lat, lon], i) => {
    const random = rng(4242 + i);
    const found = [];
    for (let e = 0; e < graph.edgeCount && found.length === 0; e += 1) {
      const p = graph.pointStart[e];
      if (Math.abs(graph.lat[p] - lat) < 0.001 && Math.abs(graph.lon[p] - lon) < 0.001 && 'rf'.includes(graph.edgeKindCodes[e])) {
        found.push(e);
      }
    }
    const steps = randomRoute(graph, found[0], 1500, random, 'rf');
    const trip = sampleTrip(graph, pointAt, steps, random, {
      speedMps: 1.4, intervalS: 10, sigmaM: 5, correlationS: 60, outlierRate: 0.01, accuracyM: 6,
    });
    const offset = clock - trip.fixes[0].ts;
    for (const fix of trip.fixes) {
      fixes.push({ ...fix, ts: fix.ts + offset });
    }
    clock = fixes[fixes.length - 1].ts;
    // A coffee: twenty minutes at rest, reporting almost no speed.
    const [restLat, restLon] = [fixes[fixes.length - 1].lat, fixes[fixes.length - 1].lon];
    for (let t = 1; t <= 120; t += 1) {
      fixes.push({ ts: clock + t * 10_000, lat: restLat, lon: restLon, accuracy_m: 5, speed_mps: 0.05 });
    }
    clock += 121 * 10_000;
  });
  return fixes;
}

function litByEdge(chains: MatchedChain[]): Map<number, number> {
  const out = new Map<number, number>();
  for (const [edge, intervals] of visitedEdges(graph, chains)) {
    out.set(edge, intervals.reduce((sum, [a, b]) => sum + (b - a), 0));
  }
  return out;
}

/** One visit, as `roadNetwork.ts` makes it; `matched` is how many fixes were matched again. */
function visit(kept: KeptExport | null, fixes: MatchFix[]): { kept: KeptExport; matched: number; fromTs: number } {
  const resume = resumeExport(kept, fixes);
  const subset = fixes.filter((fix) => fix.ts >= resume.fromTs - MOTION_CONTEXT_MS);
  const result = matchTrace(graph, subset, { fromTs: resume.fromTs });
  return { kept: mergeExport('v', fixes, resume, result), matched: subset.length, fromTs: resume.fromTs };
}

function sameRoads(kept: KeptExport, fixes: MatchFix[], when: string) {
  const whole = litByEdge(matchTrace(graph, fixes).chains);
  const lit = litByEdge(kept.chains.map(fromStored));
  assert.deepEqual([...lit.keys()].sort(), [...whole.keys()].sort(), `${when}: the same edges lit`);
  for (const [edge, metres] of whole) assert.ok(Math.abs((lit.get(edge) ?? 0) - metres) < 0.5, `${when}: edge ${edge}`);
}

const DAY = dayOfWalks();
const hiding = (centre: MatchFix, fixes: MatchFix[]) => fixes.filter((fix) => distanceM(fix, centre) > 300);

test('a trip that grows between visits gives the same roads, matching only what is new', () => {
  let kept: KeptExport | null = null;
  let least = Infinity;
  for (let upTo = 150; upTo < DAY.length + 150; upTo += 150) {
    const seen = DAY.slice(0, upTo);
    const v = visit(kept, seen);
    kept = v.kept;
    least = Math.min(least, v.matched / seen.length);
    sameRoads(kept, seen, `${seen.length} fixes`);
  }
  assert.ok(least < 0.5, `some visit matched under half again, not ${least}`);
});

test('a road hidden since the last visit is gone, wherever along the trip it lies', () => {
  const first = visit(null, DAY).kept;
  assert.ok(first.starts.length >= 2, 'more than one place to resume from');
  for (const at of [0.05, 0.4, 0.75, 0.98]) {
    const masked = hiding(DAY[Math.floor(DAY.length * at)], DAY);
    assert.ok(masked.length < DAY.length);
    sameRoads(visit(first, masked).kept, masked, `hidden at ${at}`);
  }
});

test('hiding something late keeps the walks before it', () => {
  const first = visit(null, DAY).kept;
  const masked = hiding(DAY[Math.floor(DAY.length * 0.98)], DAY);
  assert.ok(Number.isFinite(visit(first, masked).fromTs));
});

test('the mark is of the exact fixes: one gone, moved or added changes it', () => {
  const whole = markFixes(DAY, []).whole;
  assert.equal(markFixes([...DAY], []).whole, whole);
  assert.notEqual(markFixes(DAY.slice(1), []).whole, whole);
  assert.notEqual(markFixes(DAY.map((f, i) => (i === 9 ? { ...f, lat: f.lat + 1e-6 } : f)), []).whole, whole);
  assert.notEqual(markFixes([...DAY, { ...DAY[0], ts: DAY[DAY.length - 1].ts + 1000 }], []).whole, whole);
});
