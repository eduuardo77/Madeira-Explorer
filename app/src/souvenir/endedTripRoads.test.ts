/**
 * An ended trip's roads are all lit, whoever asks and whenever (T-381).
 *
 *     cd app && npm test
 *
 * A trip mostly ends in the background, so what the map last matched is short
 * of the trip. On 26 Dec 2026 a user's totals said 19 stamps and 8.9 km: the
 * question read what was stored while the map was still matching the rest.
 *
 * This runs the real `sendTotals`, `tripViewerData`, `roadNetwork` and matcher
 * on the shipped network. Only the phone is replaced: the tables, by maps in
 * memory, and the modules Node cannot load.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { decodeRoadGraph, pointAt, type RoadFile } from '../matching/roadGraph.ts';
import type { MatchFix } from '../matching/mapMatch.ts';
import { randomRoute, rng, sampleTrip } from '../../../tools/lib/syntheticTrips.mjs';

type Trip = { id: number; started_ts: number; ended_ts: number | null };
type Phone = {
  trips: Trip[];
  fixes: Map<number, MatchFix[]>;
  chains: Map<number, { version: string; firstTs: number }[]>;
  progress: Map<number, { version: string; resumeTs: number }>;
  /** Trips whose whole trace was read, in order: what matching costs. */
  traceReads: number[];
};
const phone: Phone = { trips: [], fixes: new Map(), chains: new Map(), progress: new Map(), traceReads: [] };
Object.assign(globalThis, { phone });

const STUBS: Record<string, string> = {
  'expo-constants': `export default { expoConfig: { version: '0.0.0' } };`,
  unpackedRoadsFile: `export const readUnpacked = async () => null; export const keepUnpacked = () => {};`,
  poiCatalogue: `export const getContentPack = () => ({ places: [] });`,
  activityEventDao: `export const getEventsFor = async () => [];`,
  exportMatchDao: `export const getKept = async () => null; export const keep = async () => {};`,
  recordingEventDao: `export const log = async () => {}; export const logError = async (what, error) => { throw error; };`,
  stampAwardDao: `export const getAwards = async () => [];`,
  appStateDao: `export const AppStateKey = { TotalsAsk: 'totals_ask' }; export const get = async () => null; export const set = async () => {};`,
  tripDao: `
    export const getTrip = async (id) => phone.trips.find((trip) => trip.id === id) ?? null;
    export const getTripSummaries = async () => phone.trips;
    export const getTripOnShow = async () => phone.trips.at(-1) ?? null;`,
  rawFixDao: `
    export const getTraceFixes = async (id) => { phone.traceReads.push(id); return phone.fixes.get(id) ?? []; };
    export const getLastFix = async (id) => (phone.fixes.get(id) ?? []).at(-1) ?? null;
    export const countFixes = async (id) => (phone.fixes.get(id) ?? []).length;`,
  // The same rules as the SQL in matchedChainDao.ts.
  matchedChainDao: `
    export const getChains = async (id, version) => (phone.chains.get(id) ?? []).filter((c) => c.version === version);
    export const getProgress = async (id) => phone.progress.get(id) ?? null;
    export const saveFrom = async (id, version, fromTs, chains, resumeTs) => {
      const stand = (phone.chains.get(id) ?? []).filter((c) => c.version === version && c.firstTs < fromTs);
      phone.chains.set(id, [...stand, ...chains.map((c) => ({ ...c, version }))]);
      phone.progress.set(id, { version, resumeTs });
    };`,
};

// Metro resolves a missing extension and Node does not, so it is added here.
registerHooks({
  resolve(specifier, context, next) {
    const stub = STUBS[path.basename(specifier)];
    if (stub !== undefined) return { url: `stub:${path.basename(specifier)}`, shortCircuit: true };
    if (specifier.startsWith('.') && context.parentURL?.startsWith('file:') === true) {
      const url = new URL(`${specifier}.ts`, context.parentURL).href;
      if (existsSync(fileURLToPath(url))) return next(url, context);
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (!url.startsWith('stub:')) return next(url, context);
    return { format: 'module', source: STUBS[url.slice('stub:'.length)], shortCircuit: true };
  },
});

const matching = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../matching/roadNetwork.ts');
Object.assign(globalThis, { require: createRequire(matching) }); // the network is required on first use
const { roadLinesFor } = await import('../matching/roadNetwork.ts');
const { pendingTotalsQuestion } = await import('./sendTotals.ts');

const graph = decodeRoadGraph(
  JSON.parse(readFileSync(path.resolve(path.dirname(matching), '../../../content/roads.json'), 'utf8')) as RoadFile
);

const DAY_MS = 86_400_000;
const START_TS = Date.UTC(2026, 11, 10, 9);

/**
 * A walk from near a point, then ten minutes at rest. ⚠ A seed each: two walks
 * from one seed repeat their speeds, and the matcher takes the second's for
 * stale copies (`staleSpeed.ts`).
 */
function walk(seed: number, lat: number, lon: number, lengthM: number, startTs: number): MatchFix[] {
  let start = -1;
  for (let e = 0; e < graph.edgeCount && start < 0; e += 1) {
    const p = graph.pointStart[e];
    if (Math.abs(graph.lat[p] - lat) < 0.002 && Math.abs(graph.lon[p] - lon) < 0.002 && 'rf'.includes(graph.edgeKindCodes[e])) start = e;
  }
  assert.ok(start >= 0, 'a road near the start');
  const random = rng(seed);
  const { fixes } = sampleTrip(graph, pointAt, randomRoute(graph, start, lengthM, random, 'rf'), random, {
    speedMps: 1.4, intervalS: 10, sigmaM: 5, correlationS: 60, outlierRate: 0, accuracyM: 6,
  });
  const moved: MatchFix[] = fixes.map((fix: MatchFix) => ({ ...fix, ts: fix.ts - fixes[0].ts + startTs }));
  const last = moved[moved.length - 1];
  for (let t = 1; t <= 60; t += 1) moved.push({ ...last, ts: last.ts + t * 10_000, speed_mps: 0.03 + 0.04 * random() });
  return moved;
}

const dayOne = walk(1, 32.6496, -16.9086, 1500, START_TS);
const wholeTrip = [
  ...dayOne,
  ...walk(2, 32.648, -16.902, 6000, START_TS + DAY_MS),
  ...walk(3, 32.652, -16.915, 6000, START_TS + 2 * DAY_MS),
];
const ended = wholeTrip[wholeTrip.length - 1].ts;

/** What the whole trip lights when matched at once, metres. */
phone.fixes.set(99, wholeTrip);
const wholeM = (await roadLinesFor(99, wholeTrip)).lengthM;

/** Trip `id`: the map open on day one, never again, and the trip then ended. */
async function endedUnseen(id: number): Promise<void> {
  phone.fixes.set(id, dayOne);
  const seenM = (await roadLinesFor(id, dayOne)).lengthM;
  assert.ok(seenM > 0 && seenM < wholeM / 2, `day one is part of the trip (${seenM} of ${wholeM} m)`);
  phone.fixes.set(id, wholeTrip);
}

test('the totals question says the whole trip, though the map had matched only its first day', async () => {
  await endedUnseen(1);
  phone.trips = [{ id: 1, started_ts: START_TS, ended_ts: ended }];

  // The map starts matching at the same opening, as it does on the phone.
  const [question] = await Promise.all([pendingTotalsQuestion(ended + 1000), roadLinesFor(1, wholeTrip)]);

  assert.ok(question !== null, 'the trip is asked about');
  assert.ok(Math.abs(question.litM - wholeM) < 1, `${question.litM} m asked, ${wholeM} m travelled`);
});

test('the map lights all of an ended trip when a new trip began before it was opened', async () => {
  await endedUnseen(2);
  const newTrip = dayOne.map((fix) => ({ ...fix, ts: fix.ts + 20 * DAY_MS }));

  // The new trip walks day one again, so together they light exactly the old trip.
  const { lengthM } = await roadLinesFor(3, newTrip, [2]);

  assert.ok(Math.abs(lengthM - wholeM) < 1, `${lengthM} m lit, ${wholeM} m travelled`);
});

test('an ended trip is finished once, not at every launch', async () => {
  await endedUnseen(4);
  const nowhere: MatchFix[] = [0, 1, 2].map((i) => ({ ts: START_TS + i * 10_000, lat: 32.2, lon: -16.2, accuracy_m: 5, speed_mps: 0 }));
  phone.fixes.set(5, nowhere); // matched to nothing: the P30's 29 August test trips
  phone.fixes.set(6, dayOne);
  await roadLinesFor(6, dayOne, [4, 5]);

  phone.traceReads = [];
  await roadLinesFor(6, dayOne, [5, 4]); // another order misses the in-memory answer, as a launch does

  assert.deepEqual(phone.traceReads, []);
});

test('a fix that lights nothing new hands back the very lines on show; a new road, new ones (T-384)', async () => {
  phone.fixes.set(7, dayOne);
  const first = await roadLinesFor(7, dayOne);
  const last = dayOne[dayOne.length - 1];
  const still = [...dayOne, { ...last, ts: last.ts + 10_000, speed_mps: 0.05 }];

  const second = await roadLinesFor(7, still);
  assert.equal(second.fresh, true, 'the new fix was matched');
  assert.equal(second.lines, first.lines, 'the same array, so the map has nothing to redraw');
  assert.equal(second.lengthM, first.lengthM);

  const third = await roadLinesFor(7, wholeTrip);
  assert.notEqual(third.lines, first.lines);
  assert.ok(Math.abs(third.lengthM - wholeM) < 1, `${third.lengthM} m lit, ${wholeM} m travelled`);

  // Another trip's roads joining these are roads too.
  phone.fixes.set(8, dayOne);
  await roadLinesFor(8, dayOne);
  const joined = await roadLinesFor(8, dayOne, [7]);
  assert.ok(joined.lengthM > first.lengthM + 1000);
});
