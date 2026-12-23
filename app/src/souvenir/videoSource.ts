/**
 * One trip, gathered for the video you keep (T-329, D-112): the impure half of
 * `videoJob.ts`.
 *
 * ⚠ **The roads come from the masked export and nowhere else** (D-040): the
 * video leaves the phone, so it carries what the film would share, cut around
 * the place the trip slept, and it is refused when that place could not be
 * found. The same refusal, worded the same way, as the film (`refusalKey`).
 */

import { getContentPack } from '../content/poiCatalogue';
import { getRegions } from '../content/regionCatalogue';
import * as appStateDao from '../storage/dao/appStateDao';
import { AppStateKey } from '../storage/dao/appStateDao';
import type { Language } from '../i18n/languages';
import { prepareMapAssets, prepareMistAssets } from '../map/mapAssets';
import { MIST_FILES } from './mistFiles.generated';
import { buildMapStyle } from '../map/mapStyle';
import { applyTripLook, applyVideoPalette, applyVideoSatellite } from '../map/videoPalette';
import { sharePercent } from '../matching/carRoadShare';
import { carRoadShareFor, exportRoadSegments } from '../matching/roadNetwork';
import { stampSvg } from '../passport/stampSvg';
import { placeDesign } from '../ui/placeDesign';
import * as stampAwardDao from '../storage/dao/stampAwardDao';
import { isOutsideMasks, MASK_RADIUS_M } from './accommodation';
import type { ExportRefusal } from './exportTrace';
import { exportedTrip, getExportableTrace } from './exportTrace';
import { getSouvenirComposition } from './souvenirPlan';
import { loadTripView } from './tripViewerData';
import { IMAGERY_CREDIT, RELIEF_CREDIT } from '../map/reliefCredit';
import { buildVideoJob, prepareVideo, type PreparedVideo, type VideoJobInput, type VideoPlace } from './videoJob';
import { islandBox, type Box } from './videoMist';
import { decodeRelief } from './videoRelief';
import { videoRoads } from './videoRoads';
import { stampSpot } from './videoStampSpot';
export { videoFileName } from './videoFileName';

export type VideoSource =
  | { ok: true; tripId: number; input: VideoJobInput; mapStyle: string }
  | { ok: false; refusal: ExportRefusal | null };

/** Which places are named first when a trip shows no stamp: lower first. */
const PASSED_RANK: Record<string, number> = { village: 0, landmark: 1, beach: 2, viewpoint: 3, levada: 4 };

/** A stamp's image size, pixels: the design system's 452 px stamp on the 1080 px frame. */
const STAMP_PX = 452;

/** One day of a trip (the trip viewer's "this day"), or the whole trip when absent. */
export type VideoRange = { fromTs: number; toTs: number };

export async function loadVideoSource(tripId: number | undefined, language: Language, range?: VideoRange): Promise<VideoSource> {
  const trip = await exportedTrip(tripId);
  if (trip === null) return { ok: false, refusal: null };

  // The trace and the trip's figures read side by side; the trace is handed to
  // the film planner so it is not read twice (0.4 s on the P30, T-329).
  const [trace, view, allAwards] = await Promise.all([
    getExportableTrace({ quiet: true, tripId: trip.id }),
    loadTripView(trip.id, 'stored'),
    stampAwardDao.getAwards(trip.id),
  ]);
  if (view === null) return { ok: false, refusal: null };
  if (!trace.safeToShare) return { ok: false, refusal: trace.refusal ?? null };
  const composition = await getSouvenirComposition({ quiet: true, tripId: trip.id, range, trace });
  if (!composition.renderable) return { ok: false, refusal: composition.refusal ?? null };

  // A day is cut out of the whole trip's masked roads, as its film is (`souvenirPlan.ts`).
  const inRange = (ts: number) => range === undefined || (ts >= range.fromTs && ts < range.toTs);
  const segments = (await exportRoadSegments(trace.fixes, trace.masks, MASK_RADIUS_M, trip.id))
    .map((segment) => segment.fixes.filter((fix) => inRange(fix.ts)))
    .filter((fixes) => fixes.length >= 2);
  // Fewer points, the same line, and clipped again: simplifying can cut a bend back into the mask.
  const roads = videoRoads(segments, trace.masks, MASK_RADIUS_M);
  // Hiding can leave nothing to draw (a short trip all near where it began and
  // ended): say so rather than export an empty map (T-369).
  if (roads.length === 0) return { ok: false, refusal: 'ends' };
  const pack = getContentPack();
  const byId = new Map(pack.places.map((place) => [place.id, place]));
  const awards = allAwards
    .filter((award) => byId.has(award.place_id) && inRange(award.awarded_ts))
    .map((award) => ({ placeId: award.place_id, awardedTs: award.awarded_ts }));
  // The stamps as images, drawn from the passport's own design (D-119: never
  // redrawn), with no postmark: the video carries no dates.
  const places = new Map<string, VideoPlace>();
  for (const { placeId, awardedTs } of awards) {
    const place = byId.get(placeId);
    if (place === undefined || places.has(placeId)) continue;
    // A stamp or its name inside the mask would point at the door the road was
    // cut away from: counted, never shown (T-369).
    if (!place.geofences.every((fence) => isOutsideMasks(fence, trace.masks))) continue;
    const design = placeDesign(place.id, place.category);
    const at = stampSpot(place.geofences, awardedTs, roads);
    if (at === null) continue;
    places.set(placeId, { name: place.name, lon: at.lon, lat: at.lat, svg: stampSvg(place.id, design, place.name, true, STAMP_PX), tiltDeg: design.tiltDeg });
  }
  // The places the trip went by, outside the mask, best known first: named
  // beside the road when no stamp is shown (T-369). A village is better known
  // than a landmark, a beach or a viewpoint; a levada's start least.
  const passed = pack.places
    .filter((place) => place.geofences.length > 0 && place.geofences.every((fence) => isOutsideMasks(fence, trace.masks)))
    .map((place) => ({
      id: place.id,
      name: place.name,
      lon: place.geofences[0].lon,
      lat: place.geofences[0].lat,
      rank: PASSED_RANK[place.category] ?? 9,
      fences: place.geofences.map(({ lat, lon, radiusM }) => ({ lat, lon, radiusM })),
    }));
  // The trip's island, for the percentage and the camera: the one holding most of its road.
  const island = tripIsland(segments.flat());
  const share = range === undefined && island !== null ? await carRoadShareFor(trip.id, island.withMargin) : null;
  // The figure the trip viewer shows: the trip's lit road, or the day's.
  const litM = range === undefined ? view.litM : view.days.find((day) => day.startTs === range.fromTs)?.litM;

  const assets = await prepareMapAssets();
  // The island's baked mist (T-369), when the bake made one for it.
  const mistFiles = island === null ? undefined : MIST_FILES[island.id];
  const mist = mistFiles === undefined || island === null
    ? undefined
    : { ...mistFiles.meta, urls: await prepareMistAssets(mistFiles, island.id) };
  const painted = applyVideoPalette(JSON.parse(buildMapStyle('light', assets)));
  // On satellite ground when the style names its maker (T-367, the lead's choice).
  // The trip video's dark sea and no names (T-369) over the satellite ground.
  const mapStyle = applyTripLook(IMAGERY_CREDIT === null ? painted : applyVideoSatellite(painted, assets.satelliteUrl));

  return {
    ok: true,
    tripId: trip.id,
    mapStyle: JSON.stringify(mapStyle),
    input: {
      roads,
      awards,
      places,
      passed,
      totalKm: (litM ?? 0) / 1000,
      // The viewer's own count of days, as the km are its own figure (T-373).
      dayCount: range === undefined ? view.days.length : 1,
      firstTs: range?.fromTs ?? trip.started_ts,
      dayKey: localDayKey,
      language,
      title: pack.destination ?? '',
      // A day's video leaves the percentage out: a day lights too little of an island to say.
      sharePercent: sharePercent(share),
      island: island?.land,
      oneDay: range !== undefined,
      mist,
      // The island's heights, so the camera looks from a side that shows the road (T-377).
      heights: mistFiles === undefined ? undefined : decodeRelief(mistFiles.heights),
      relief: RELIEF_CREDIT ?? undefined,
      imagery: IMAGERY_CREDIT ?? undefined,
    },
  };
}

export async function savedVideoUri(tripId: number, range?: VideoRange): Promise<string | null> {
  const uris = await appStateDao.getJson<Record<string, string>>(AppStateKey.VideoUris);
  return uris?.[savedKey(tripId, range)] ?? null;
}

export async function rememberSavedVideo(tripId: number, uri: string, range?: VideoRange): Promise<void> {
  const uris = (await appStateDao.getJson<Record<string, string>>(AppStateKey.VideoUris)) ?? {};
  await appStateDao.setJson(AppStateKey.VideoUris, { ...uris, [savedKey(tripId, range)]: uri });
}

/** One video kept per trip, and one per day of it: "31", "31:2026-10-17". */
function savedKey(tripId: number, range?: VideoRange): string {
  return range === undefined ? String(tripId) : `${tripId}:${localDayKey(range.fromTs)}`;
}

/**
 * Everything the video screen needs before it can show anything: the trip,
 * the person's choices, the pacing (`prepareVideo`) and the job for those
 * choices. Asked for early, by the film once it stops playing, so that
 * opening the screen finds it made (it took 2.4 s on the P30); the screen asks
 * again and gets the same promise. Kept five minutes, for one trip or day.
 */
export function readyVideo(tripId: number | undefined, language: Language, range?: VideoRange): Promise<ReadyVideo> {
  const key = `${tripId ?? ''}|${language}|${range?.fromTs ?? ''}|${range?.toTs ?? ''}`;
  const now = Date.now();
  if (ready !== null && ready.key === key && now - ready.atMs < READY_FOR_MS) return ready.value;
  const value = (async (): Promise<ReadyVideo> => {
    const source = await loadVideoSource(tripId, language, range);
    if (!source.ok) return { source, prepared: null, job: null };
    const prepared = prepareVideo(source.input);
    return { source, prepared, job: JSON.stringify(buildVideoJob(source.input, prepared)) };
  })();
  ready = { key, atMs: now, value };
  // A failure is not kept: the screen asks again and reports it.
  value.catch(() => {
    if (ready?.value === value) ready = null;
  });
  return value;
}

/** The page could not load what was made (a map file gone since): the next opening makes it again. */
export function forgetReadyVideo(): void {
  ready = null;
}

export type ReadyVideo = { source: VideoSource; prepared: PreparedVideo | null; job: string | null };

const READY_FOR_MS = 5 * 60_000;
let ready: { key: string; atMs: number; value: Promise<ReadyVideo> } | null = null;

/**
 * The island most of the trip's road is on, as a box from content: each
 * island's municipalities' outlines (D-017): the land's box, and the same with
 * the mist's margin of sea round it. Null when none holds any of it.
 */
function tripIsland(points: ReadonlyArray<{ lat: number; lon: number }>): { id: string; land: Box; withMargin: Box } | null {
  const byIsland = new Map<string, Array<ReadonlyArray<readonly [number, number]>>>();
  for (const region of getRegions()) {
    if (region.outline === null) continue;
    const key = region.islandId ?? '';
    byIsland.set(key, [...(byIsland.get(key) ?? []), region.outline]);
  }
  let best: { id: string; land: Box; withMargin: Box; count: number } | null = null;
  for (const [id, outlines] of byIsland) {
    const box = islandBox(outlines);
    const count = points.filter((p) => p.lon >= box.west && p.lon <= box.east && p.lat >= box.south && p.lat <= box.north).length;
    if (count > 0 && (best === null || count > best.count)) best = { id, land: islandBox(outlines, 0), withMargin: box, count };
  }
  return best === null ? null : { id: best.id, land: best.land, withMargin: best.withMargin };
}

/** A fix's local day, `YYYY-MM-DD`, as the trip viewer counts days. */
function localDayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
