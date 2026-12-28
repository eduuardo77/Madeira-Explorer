/**
 * The shipped road network, and the lines each screen draws from it (D-093).
 *
 * The impure half beside the pure modules in this folder, the same split as
 * `stampRules` / `stampAwards`: this file reaches into `content/` and keeps
 * state; everything it calls is pure and tested on Node.
 *
 * **Three callers, two kinds of line.** The map is private to the phone and
 * draws every road the trip travelled. The share card and the film leave the
 * phone, so they are built only from the masked export trace, and then cut at
 * the mask circle (`roadTrace.ts` says why the second step is not optional).
 *
 * ⚠ **The network is 2.7 MB of JSON compiled into the bundle, and decoding it
 * blocked the P30's JavaScript thread for 1,241 ms the first time (measured
 * 2026-09-27).** So it is required on first use, not at start-up, and decoded
 * in slices of `SLICE_MS` with a frame let through between them: the map is
 * on screen and answering while its roads are being prepared. Kept for the
 * life of the process once decoded. Matching runs the same way, and the map's
 * chains are kept in `matched_chain` so a cold start only matches what the
 * recorder added since (`chainStore.ts`).
 *
 * T-384: decoded once per install or update, then read back ready-made on
 * every later launch (`unpackedRoads.ts`). The JSON stays the source and the
 * way back: with no usable copy, it is decoded as above.
 */

import { carRoadShare, type Box as CarShareBox } from './carRoadShare';
import type { TraceSegment } from '../map/traceGeoJson';
import * as activityEventDao from '../storage/dao/activityEventDao';
import * as exportMatchDao from '../storage/dao/exportMatchDao';
import * as matchedChainDao from '../storage/dao/matchedChainDao';
import * as rawFixDao from '../storage/dao/rawFixDao';
import * as recordingEventDao from '../storage/dao/recordingEventDao';
import { activitiesAt } from '../recording/activityTimeline';
import { chainVersion, finishedPoint, fromStored, isFinished, keptBefore, resumeFrom, sameRoads, toStored } from './chainStore';
import { matchTraceInSteps, MOTION_CONTEXT_MS } from './mapMatch';
import type { MatchedChain, MatchFix, MatchStats } from './mapMatch';
import { markFixes, mergeExport, resumeExport } from './exportStore';
import { decodeRoadGraphInSteps } from './roadGraph';
import type { DecodePhase, RoadFile, RoadGraph } from './roadGraph';
import { keepUnpacked, readUnpacked } from './unpackedRoadsFile';
import {
  chainTimedRuns,
  clipOutsideCircles,
  latestMatchedTs,
  pointsSince,
  litSinceM,
} from './roadTrace';
import type { TimedPoint, TimedRun } from './roadTrace';
import { visitedEdges, visitedLengthM, hopLines, visitedLines } from './visitedRoads';
import type { VisitedLine } from './visitedRoads';
import { simplifyLine } from '../map/simplifyLine';

/** The longest the decoder runs before letting a frame through, ms. */
const SLICE_MS = 12;

export type NetworkTimings = {
  /** Whether the ready-made copy was used (T-384); then only `wallMs` is not zero. */
  unpacked: boolean;
  /** Evaluating the bundled JSON on first use. */
  requireMs: number;
  /** Time spent in each decode phase, summed over slices. */
  phaseMs: Record<DecodePhase, number>;
  /** First use to ready, including the frames let through. */
  wallMs: number;
  slices: number;
};

let graph: RoadGraph | null = null;
let loading: Promise<RoadGraph> | null = null;
let timings: NetworkTimings | null = null;

/** The network, decoded once, without holding the screen. */
export function loadRoadGraph(): Promise<RoadGraph> {
  if (graph !== null) {
    return Promise.resolve(graph);
  }
  if (loading === null) {
    loading = readOrDecode().catch((error: unknown) => {
      loading = null; // a later caller may try again
      throw error;
    });
  }
  return loading;
}

/** How loading the network went, once it has; null before. */
export function networkTimings(): NetworkTimings | null {
  return timings;
}

async function readOrDecode(): Promise<RoadGraph> {
  const started = Date.now();
  const ready = await readUnpacked();
  if (ready === null) {
    const decoded = await decodeInSlices();
    keepUnpacked(decoded);
    return decoded;
  }
  graph = ready;
  timings = {
    unpacked: true,
    requireMs: 0,
    phaseMs: { geometry: 0, lengths: 0, junctions: 0, grid: 0 },
    wallMs: Date.now() - started,
    slices: 0,
  };
  return graph;
}

async function decodeInSlices(): Promise<RoadGraph> {
  const started = Date.now();
  // Required here, not imported at the top: evaluating 2.7 MB of JSON is work
  // the app should not do at start-up for a screen that may not need it yet.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const file = require('../../../content/roads.json') as RoadFile;
  const requireMs = Date.now() - started;

  const phaseMs: Record<DecodePhase, number> = { geometry: 0, lengths: 0, junctions: 0, grid: 0 };
  const run = await runInSlices(decodeRoadGraphInSteps(file), (phase, ms) => {
    phaseMs[phase] += ms;
  });
  graph = run.value;
  // ⚠ The module system keeps what `require` returned for the life of the
  // process, so the file's 60,000 encoded polylines would sit beside the
  // decoded graph for good. Nothing reads them again: emptied once decoded
  // (T-254, memory). Only after a successful decode, so a retry still has them.
  file.edgeGeometry = [];
  file.edgeNodes = [];
  timings = { unpacked: false, requireMs, phaseMs, wallMs: Date.now() - started, slices: run.slices };
  return graph;
}

/**
 * Run a stepwise computation `SLICE_MS` at a time, letting a frame through
 * between slices. `onStep` hears what each step yielded and how long it took.
 */
async function runInSlices<Y, R>(
  steps: Generator<Y, R, void>,
  onStep?: (value: Y, ms: number) => void
): Promise<{ value: R; slices: number; busyMs: number }> {
  let slices = 0;
  let busyMs = 0;
  for (;;) {
    const sliceStart = Date.now();
    slices += 1;
    for (;;) {
      const before = Date.now();
      const next = steps.next();
      const ms = Date.now() - before;
      busyMs += ms;
      if (next.done === true) {
        return { value: next.value, slices, busyMs };
      }
      if (onStep !== undefined) {
        onStep(next.value, ms);
      }
      if (Date.now() - sliceStart >= SLICE_MS) {
        break;
      }
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }
}

export type RoadLines = {
  /** [lat, lon] points, each line following the roads; faded ones apart. */
  lines: VisitedLine[];
  /** Each travelled stretch counted once, metres. */
  lengthM: number;
  /** Metres travelled along the roads since local midnight, as a trip meter counts. */
  todayM: number;
  /** The last fix any lit road was matched from, or null with nothing lit. */
  latestTs: number | null;
  /** Of what was matched this time. */
  stats: MatchStats;
  /** Chains reused from `matched_chain`, and chains matched now. */
  keptChains: number;
  newChains: number;
  /** Time spent matching this time, summed over slices, for the diary. */
  elapsedMs: number;
  /** Time spent building `lines`, for the diary; null when the last ones stood (T-384). */
  drawMs: number | null;
  /** False when this is the in-memory answer and nothing was done now. */
  fresh: boolean;
};

/**
 * The last answer, keyed by what it was computed from. Opening the map again
 * with no new fixes costs nothing; one new fix rematches the trip, which is
 * the simple and safe choice while a trip is thousands of fixes, not millions.
 */
let cached: { key: string; value: RoadLines; chains: MatchedChain[]; day: number } | null = null;

/**
 * The lines last built, with the chains they were built from (T-384). While
 * recording, nearly every return to the map brings one more fix and no new
 * road; the same array back is what tells the map there is nothing to redraw.
 */
let drawn: { version: string; lit: readonly MatchedChain[]; lines: VisitedLine[]; lengthM: number } | null = null;

function linesFor(network: RoadGraph, lit: readonly MatchedChain[]): { lines: VisitedLine[]; lengthM: number; drawMs: number | null } {
  if (drawn !== null && drawn.version === network.version && sameRoads(drawn.lit, lit)) {
    return { lines: drawn.lines, lengthM: drawn.lengthM, drawMs: null };
  }
  const started = Date.now();
  const visited = visitedEdges(network, lit);
  // Drawn only: fewer points for the map; the lengths are untouched.
  // T-356: with the matcher's hops drawn as short links, so a walk across a
  // square OpenStreetMap leaves unjoined does not light a piece touching nothing.
  const lines = [...visitedLines(network, visited), ...hopLines(network, lit)].map((line) => ({
    ...line,
    points: simplifyLine(line.points),
  }));
  const lengthM = visitedLengthM(visited);
  drawn = { version: network.version, lit, lines, lengthM };
  return { lines, lengthM, drawMs: Date.now() - started };
}

function keyOf(network: RoadGraph, fixes: readonly MatchFix[]): string {
  const first = fixes[0]?.ts ?? 0;
  const last = fixes[fixes.length - 1]?.ts ?? 0;
  return `${network.version}:${fixes.length}:${first}:${last}`;
}

/**
 * Every road the trip travelled, for the map. Private: never exported.
 *
 * `fixes` are the trip's, in time order (`rawFixDao.getTraceFixes`).
 */
export async function roadLinesFor(
  tripId: number,
  fixes: readonly MatchFix[],
  /**
   * T-314 C: the other trips, lit with this one (the map shows every trip).
   * Only `lines` and `lengthM` take them in; today, the latest fix and the
   * timed runs stay this trip's. Empty for one trip alone (the trip viewer).
   */
  earlierTripIds: readonly number[] = []
): Promise<RoadLines> {
  const network = await loadRoadGraph();
  const earlier = earlierTripIds.length === 0 ? [] : await earlierChains(network, earlierTripIds);
  const key = `${tripId}:${earlierTripIds.join(',')}:${keyOf(network, fixes)}`;
  if (cached !== null && cached.key === key) {
    // ⚠ The day can change with no new fix: "today" is recounted, not cached.
    const todayM =
      cached.day === startOfToday()
        ? cached.value.todayM
        : litSinceM(network, cached.chains, startOfToday());
    return { ...cached.value, todayM, fresh: false };
  }

  const version = chainVersion(network.version);
  const { kept, fresh, run } = await oneMatching(async () => {
    const fromTs = resumeFrom(await matchedChainDao.getProgress(tripId), version);
    const kept = keptBefore(await matchedChainDao.getChains(tripId, version), fromTs);

    // The minute before the resume point is context for the motion gate, not
    // matched again.
    const subset = await withActivities(fixes.filter((fix) => fix.ts >= fromTs - MOTION_CONTEXT_MS));
    const run = await runInSlices(matchTraceInSteps(network, subset, { fromTs }));
    const fresh = run.value.chains;
    await matchedChainDao.saveFrom(
      tripId,
      version,
      fromTs,
      fresh.map(toStored),
      run.value.resumeTs ?? fromTs
    );
    return { kept, fresh, run };
  });

  const chains = [...kept.map(fromStored), ...fresh];
  // T-314 C: a road driven on two trips is one road, so the trips are merged
  // edge by edge before anything is drawn; lines never stack.
  const lit = earlier.length === 0 ? chains : [...earlier, ...chains];
  const value: RoadLines = {
    ...linesFor(network, lit),
    todayM: litSinceM(network, chains, startOfToday()),
    latestTs: latestMatchedTs(chains),
    stats: run.value.stats,
    keptChains: kept.length,
    newChains: fresh.length,
    elapsedMs: run.busyMs,
    fresh: true,
  };
  cached = { key, value, chains, day: startOfToday() };
  return value;
}

let earlierCached: { key: string; chains: MatchedChain[] } | null = null;

/**
 * The other trips' matched chains (T-314 C), each finished first and then read
 * once per network version.
 */
async function earlierChains(network: RoadGraph, tripIds: readonly number[]): Promise<MatchedChain[]> {
  const key = `${chainVersion(network.version)}:${tripIds.join(',')}`;
  if (earlierCached !== null && earlierCached.key === key) {
    return earlierCached.chains;
  }
  const chains: MatchedChain[] = [];
  for (const tripId of tripIds) {
    chains.push(...(await finishTripRoads(tripId)));
  }
  earlierCached = { key, chains };
  return chains;
}

/**
 * All of an **ended** trip's chains, matching and storing what is missing.
 *
 * ⚠ Stored chains are not the whole trip (T-381): they stop where the map last
 * matched, and a trip mostly ends in the background. Taking any stored chain as
 * a finished trip sent 8.9 km for a trip of 19 stamps, and left the rest of an
 * ended trip dark on the map once a new one began.
 *
 * Matched once: a finished trip, even one matched to nothing, is known by its
 * resume point (`isFinished`) and only read after that.
 */
export async function finishTripRoads(tripId: number): Promise<MatchedChain[]> {
  const network = await loadRoadGraph();
  const version = chainVersion(network.version);
  return oneMatching(async () => {
    const lastFix = await rawFixDao.getLastFix(tripId);
    if (lastFix === null) {
      return [];
    }
    const progress = await matchedChainDao.getProgress(tripId);
    const stored = await matchedChainDao.getChains(tripId, version);
    if (isFinished(progress, version, lastFix.ts)) {
      return stored.map(fromStored);
    }
    const fromTs = resumeFrom(progress, version);
    // The whole trace, not the minute before `fromTs`: a speed the phone copied
    // is only known by its first appearance, which may be days back
    // (`staleSpeed.ts`). Only what follows `fromTs` is matched.
    const fixes = await withActivities(await rawFixDao.getTraceFixes(tripId));
    const { chains } = (await runInSlices(matchTraceInSteps(network, fixes, { fromTs }))).value;
    await matchedChainDao.saveFrom(tripId, version, fromTs, chains.map(toStored), finishedPoint(lastFix.ts));
    return [...keptBefore(stored, fromTs).map(fromStored), ...chains];
  });
}

let matchingRunning: Promise<unknown> = Promise.resolve();

/**
 * One matching at a time, from reading the resume point to storing the next:
 * the map and the totals question start together on the same trip, and the
 * second then finds the first one's work done.
 * ⚠ Never call it from inside itself: it would wait for itself.
 */
function oneMatching<T>(work: () => Promise<T>): Promise<T> {
  const run = matchingRunning.then(work);
  matchingRunning = run.catch(() => undefined);
  return run;
}

/**
 * The route lit after `sinceTs`, `[lon, lat]`, from the last `roadLinesFor`
 * answer: what the map frames when it is shown again (`returnFraming.ts`).
 */
export async function routeSince(sinceTs: number): Promise<[number, number][]> {
  if (cached === null) {
    return [];
  }
  return pointsSince(await loadRoadGraph(), cached.chains, sinceTs);
}

/**
 * The trip's lit roads as timed runs, from the last `roadLinesFor` answer: what
 * the trip viewer splits into days (T-253). Empty until `roadLinesFor` has run
 * for this trip, so the caller asks for the lines first.
 *
 * ⚠ Unmasked: the viewer is on the phone, for its owner. Anything that leaves
 * the phone goes through `exportRoadSegments`, which masks.
 */
export async function timedRunsFor(tripId: number): Promise<TimedRun[]> {
  if (cached === null || !cached.key.startsWith(`${tripId}:`)) {
    return [];
  }
  const graph = await loadRoadGraph();
  return cached.chains.flatMap((chain) => chainTimedRuns(graph, chain));
}

export type StoredRoads = {
  /** Each trip's lit roads as timed runs, for its days (`tripDays`). */
  runs: Map<number, TimedRun[]>;
  /** Each trip's road lit, each stretch counted once, metres. */
  litM: Map<number, number>;
};

/**
 * What matching stored for these trips, without matching again (T-262): for
 * the passport, which summarises trips it is not showing. A trip never
 * matched (never on the map) has no runs and no metres.
 *
 * ⚠ Unmasked, like `timedRunsFor`: on the phone, for its owner.
 */
export async function storedRoadsFor(tripIds: readonly number[]): Promise<StoredRoads> {
  const graph = await loadRoadGraph();
  const version = chainVersion(graph.version);
  const runs = new Map<number, TimedRun[]>();
  const litM = new Map<number, number>();
  for (const tripId of tripIds) {
    const chains = (await matchedChainDao.getChains(tripId, version)).map(fromStored);
    runs.set(tripId, chains.flatMap((chain) => chainTimedRuns(graph, chain)));
    litM.set(tripId, visitedLengthM(visitedEdges(graph, chains)));
  }
  return { runs, litM };
}

/**
 * The share of an island's roads for cars a trip lit (T-369, D-119): the trip
 * video's percentage. From what matching stored, as `storedRoadsFor` reads it;
 * 0 for a trip never matched. `box` is the trip's island, from content.
 */
export async function carRoadShareFor(tripId: number, box: CarShareBox): Promise<number> {
  const graph = await loadRoadGraph();
  const chains = (await matchedChainDao.getChains(tripId, chainVersion(graph.version))).map(fromStored);
  return carRoadShare(graph, visitedEdges(graph, chains), box);
}

/** Local midnight, on the phone's clock. */
function startOfToday(): number {
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  return day.getTime();
}

let exportCached: { key: string; value: TraceSegment[] } | null = null;
/** The export being matched now, or the last one: the next waits for it. */
let exportRunning: Promise<unknown> = Promise.resolve();

/**
 * The fixes, each labelled with what the phone's motion sensors said at the
 * time (D-094), from the stored transitions. Labelled here, at match time, and
 * not trusted from `raw_fix.activity_type`, because a transition can reach the
 * app after the fixes it applies to were stored. No transitions (no
 * permission, another platform): every label is `unknown` and matching is as
 * it was before D-094.
 */
async function withActivities(fixes: readonly MatchFix[]): Promise<MatchFix[]> {
  if (fixes.length === 0) {
    return [];
  }
  try {
    let first = Infinity;
    let last = -Infinity;
    for (const fix of fixes) {
      first = Math.min(first, fix.ts);
      last = Math.max(last, fix.ts);
    }
    const events = await activityEventDao.getEventsFor(first, last);
    if (events.length === 0) {
      return [...fixes];
    }
    const labels = activitiesAt(events, fixes.map((fix) => fix.ts));
    return fixes.map((fix, i) => ({ ...fix, activity: labels[i] }));
  } catch {
    return [...fixes];
  }
}

/**
 * The roads travelled, as timed strokes safe to leave the phone.
 *
 * `fixes` must already be the masked export trace (`getExportableTrace`);
 * `masks` are the points it was masked around (`ExportableTrace.masks`: the
 * places slept and each day's ends), and `maskRadiusM` their radius. Strokes are in time order, as the film draws them.
 *
 * ⚠ One at a time (T-378): the passport asks on opening and the replay a moment
 * later, and two matchings of the same trip side by side took twice as long.
 */
export function exportRoadSegments(
  fixes: readonly MatchFix[],
  masks: ReadonlyArray<{ lat: number; lon: number }>,
  maskRadiusM: number,
  tripId: number
): Promise<TraceSegment[]> {
  const run = exportRunning.then(() => exportSegmentsNow(fixes, masks, maskRadiusM, tripId));
  exportRunning = run.catch(() => undefined);
  return run;
}

/** The masked trace's chains, matching only what changed since they were kept (`exportStore.ts`). */
async function exportChains(network: RoadGraph, fixes: readonly MatchFix[], tripId: number): Promise<MatchedChain[]> {
  const version = chainVersion(network.version);
  // Kept chains only save time: without them the trip is matched whole, as before.
  const kept = await exportMatchDao.getKept(tripId, version).catch(() => null);
  if (kept !== null && kept.whole === markFixes(fixes, []).whole) {
    return kept.chains.map(fromStored);
  }
  const resume = resumeExport(kept, fixes);
  const subset = await withActivities(fixes.filter((fix) => fix.ts >= resume.fromTs - MOTION_CONTEXT_MS));
  const { value } = await runInSlices(matchTraceInSteps(network, subset, { fromTs: resume.fromTs }));
  const next = mergeExport(version, fixes, resume, value);
  await exportMatchDao
    .keep(tripId, next)
    .catch((error: unknown) => recordingEventDao.logError('keep export match', error));
  return next.chains.map(fromStored);
}

async function exportSegmentsNow(
  fixes: readonly MatchFix[],
  masks: ReadonlyArray<{ lat: number; lon: number }>,
  maskRadiusM: number,
  tripId: number
): Promise<TraceSegment[]> {
  const network = await loadRoadGraph();
  // The passport asks the film planner whether there is a film on every visit
  // (T-217), so the same trace arrives again and again.
  const key = `${keyOf(network, fixes)}:${masks.map((m) => `${m.lat},${m.lon}`).join(';')}:${maskRadiusM}`;
  if (exportCached !== null && exportCached.key === key) {
    return exportCached.value;
  }
  const chains = await exportChains(network, fixes, tripId);
  const segments: TraceSegment[] = [];
  for (const chain of chains) {
    // Run by run, so the film can fade tunnels and cable cars.
    for (const run of chainTimedRuns(network, chain)) {
      const pieces: TimedPoint[][] = clipOutsideCircles(run.points, masks, maskRadiusM);
      for (const piece of pieces) {
        if (piece.length >= 2) {
          segments.push({
            fixes: piece.map((point) => ({
              ts: point.ts,
              lat: point.lat,
              lon: point.lon,
              accuracy_m: null,
            })),
            faded: run.faded,
          });
        }
      }
    }
  }
  exportCached = { key, value: segments };
  return segments;
}
