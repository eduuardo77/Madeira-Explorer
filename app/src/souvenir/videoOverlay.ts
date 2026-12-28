/**
 * What the trip video shows over the map, frame by frame (T-369, D-119; the
 * look and the words the lead approved on 16 Dec 2026, `docs/tripvideo/`).
 *
 * Six scenes in 15 s (`tripTimeline.ts`), cut, not faded:
 *   - opening, the whole trip lit: "20 dias. 354 km. Uma ilha.";
 *   - drawing, under the mist: the stamps so far ("7 carimbos") and the km
 *     drawn, big; each stamp landing on its place as the pen passes it, and
 *     up to two place names beside the road;
 *   - percentage: the share of the island's roads for cars lit (D-119),
 *     rounded down, left out below 5%, the drawing words staying instead;
 *   - keepsake, north up: "Por onde andei" on one line (T-377), km, days and stamps, *Feito com
 *     Bruma*, the map credits, and two of the stamps earned.
 * The small mark (icon and name) stays top right until the keepsake. The map
 * credits are on the last card only (the lead, 16 and 17 Dec, D-119), though
 * the OSMF guidelines also ask for one in a corner of the map.
 *
 * ⚠ **No dates anywhere** (D-119): the days are counted, never named.
 *
 * Where things sit and how they look is the renderer's (`renderer.js`, the
 * design system's `bruma-trip*`); what shows and when is here, tested.
 *
 * Pure: the plan, the strings and a language in; words and numbers out. Every
 * value is a function of the frame's time alone.
 */

import { APP_NAME } from '../brand.ts';
import type { Language } from '../i18n/languages.ts';
import { PLURALS, STRINGS } from '../i18n/strings.ts';
import { plural, translate } from '../i18n/translate.ts';
import { headAt, type PacedFilm } from './pacedFilm.ts';
import { DRAW_FROM_MS, DRAW_TO_MS, SCENES, sceneAt, type TripScene } from './tripTimeline.ts';

/** A stamp lands, stays, and goes in this long. */
export const STAMP_MS = 1_500;
/** A place's name stays this long beside the road. */
export const LABEL_MS = 1_800;
/** At most this many names at once (the approved frames: two). */
export const MAX_LABELS = 2;
/** The head's tail: the last this-many ms of the pen's stroke. */
export const TAIL_MS = 300;
/** A move of the head longer than this fades it in rather than leaping, metres. */
const LONG_MOVE_M = 1500;

/** When the percentage scene starts and the keepsake. */
const PERCENT_FROM_MS = SCENES.find((s) => s.scene === 'percentage')!.fromMs;
const KEEPSAKE_FROM_MS = SCENES.find((s) => s.scene === 'keepsake')!.fromMs;

export type OverlayPlace = { name: string; lon: number; lat: number };

/**
 * A place the trip went by, for a trip that earned no stamp (T-369): its name
 * goes beside the road as the pen passes, so the middle is not only a line and
 * a number. `rank`: lower is better known (a village before a viewpoint).
 * Already held off the mask by the caller, as the stamps are.
 */
export type PassedPlace = OverlayPlace & { id: string; rank: number; fences: ReadonlyArray<{ lat: number; lon: number; radiusM: number }> };

export type OverlayInput = {
  language: Language;
  paced: PacedFilm;
  /** Days on the road, the trip viewer's count (`VideoJobInput.dayCount`); a day's video is 1. */
  tripDays: number;
  /** The trip's lit road, km (the passport's figure, D-101). */
  totalKm: number;
  /** Every stamp of the trip, the ones the pen passes and any it does not. */
  stampCount: number;
  /** The percentage, already rounded down (`carRoadShare.sharePercent`); null leaves the scene out. */
  sharePercent: number | null;
  /** Award place ids to their names and where they are. */
  places: ReadonlyMap<string, OverlayPlace>;
  /** Places the trip went by; named only when it shows no stamp. */
  passed?: ReadonlyArray<PassedPlace>;
  /** Who made the terrain, from the map style (D-017); NASA SRTM when not given. */
  relief?: string;
  /** Who made the satellite ground, from the map style; none when absent. */
  imagery?: string;
};

export type OverlayPlan = OverlayInput & {
  stamps: { startMs: number; placeId: string }[];
  labels: { startMs: number; placeId: string; below?: boolean }[];
  /** For each stroke, whether the head arrives at it from far away. */
  arrivesFar: boolean[];
  /** The two stamps the last card shows: the first earned and the last. */
  keepsakeStamps: string[];
};

export type OverlayFrame = {
  scene: TripScene;
  /** The opening's three lines; the last is the soft one. */
  opening: [string, string, string] | null;
  /** The line over the number: the stamps so far. */
  line: string | null;
  /** The one big number of the scene, and its unit beside it. */
  number: { value: string; unit: string } | null;
  /** The words under the percentage. */
  sub: string | null;
  keepsake: { title: string; stats: string; made: string; credits: string[]; stamps: string[] } | null;
  /** The small mark top right (icon and name), until the keepsake. */
  mark: boolean;
  compass: boolean;
  /** How far the top of the frame fades into the sea behind the words, 0 to 1: a close day's mountains stand there (T-377, set by `videoJob`). */
  shade: number;
  stamp: { placeId: string; lon: number; lat: number; scale: number; opacity: number; /** Where it goes with no room above its place: 1 right, -1 left (`stampSide`). */ side?: 1 | -1 } | null;
  labels: { text: string; lon: number; lat: number; opacity: number; /** Under its place, not over it (`labelBelow`). */ below?: boolean }[];
  head: { lon: number; lat: number; opacity: number; scale: number; tail: [number, number][] } | null;
};

export function planOverlay(input: OverlayInput): OverlayPlan {
  const awards = [...input.paced.awards].filter((a) => input.places.has(a.placeId)).sort((a, b) => a.atMs - b.atMs);
  // Each stamp lands when the pen passes its place, one at a time, while there is
  // drawing left to see it; the others get their name beside the road instead.
  const stamps: OverlayPlan['stamps'] = [];
  const labels: OverlayPlan['labels'] = [];
  const labelsTo = input.sharePercent === null ? DRAW_TO_MS : Math.min(DRAW_TO_MS, PERCENT_FROM_MS);
  // Every stamp gone before the percentage comes (the lead, 17 Dec 2026: one was
  // still landing over it).
  const stampsTo = labelsTo;
  for (const award of awards) {
    const free = stamps.length === 0 || stamps[stamps.length - 1].startMs + STAMP_MS <= award.atMs;
    if (free && award.atMs >= DRAW_FROM_MS && award.atMs + STAMP_MS <= stampsTo) {
      stamps.push({ startMs: award.atMs, placeId: award.placeId });
      continue;
    }
    const showing = labels.filter((l) => l.startMs + LABEL_MS > award.atMs).length;
    if (showing < MAX_LABELS && award.atMs + LABEL_MS * 0.6 <= labelsTo) labels.push({ startMs: award.atMs, placeId: award.placeId });
  }

  let previous: [number, number] | null = null;
  const arrivesFar = input.paced.strokes.map((stroke) => {
    if (stroke.quiet) return false;
    const first = stroke.coordinates[0];
    const far = previous === null || metresBetween(previous, first) > LONG_MOVE_M;
    previous = stroke.coordinates[stroke.coordinates.length - 1];
    return far;
  });

  const ids = awards.map((a) => a.placeId);
  const keepsakeStamps = ids.length === 0 ? [] : ids.length === 1 ? [ids[0]] : [ids[0], ids[ids.length - 1]];
  let places = input.places;
  if (awards.length === 0 && input.passed !== undefined && input.passed.length > 0) {
    const named = passedLabels(input.paced, input.passed, labelsTo);
    labels.push(...named.labels);
    places = new Map([...input.places, ...named.places]);
  }
  return { ...input, places, stamps, labels, arrivesFar, keepsakeStamps };
}

/** Names passed this close after one another, at the least, ms: one at a time reads better than two at once. */
export const PASSED_GAP_MS = 900;

/**
 * The names of the best known places the pen goes by (`PassedPlace`), each when
 * the pen first comes inside one of its fences, chosen best known first while
 * they fit: two at once at most, `PASSED_GAP_MS` apart, gone by `toMs`.
 */
function passedLabels(paced: PacedFilm, passed: ReadonlyArray<PassedPlace>, toMs: number): { labels: OverlayPlan['labels']; places: Map<string, OverlayPlace> } {
  const reached: { place: PassedPlace; atMs: number }[] = [];
  for (const place of passed) {
    let at = Infinity;
    for (const stroke of paced.strokes) {
      if (stroke.quiet || stroke.timesMs[0] >= at) continue;
      for (let k = 0; k < stroke.coordinates.length && stroke.timesMs[k] < at; k += 1) {
        const c = stroke.coordinates[k];
        if (place.fences.some((f) => metresBetween(c, [f.lon, f.lat]) <= f.radiusM)) {
          at = stroke.timesMs[k];
          break;
        }
      }
    }
    if (at >= DRAW_FROM_MS && at + LABEL_MS * 0.6 <= toMs) reached.push({ place, atMs: at });
  }
  reached.sort((a, b) => a.place.rank - b.place.rank || a.atMs - b.atMs);
  const chosen: { place: PassedPlace; atMs: number }[] = [];
  for (const r of reached) {
    const showing = chosen.filter((c) => c.atMs < r.atMs + LABEL_MS && r.atMs < c.atMs + LABEL_MS).length;
    const crowded = chosen.some((c) => Math.abs(c.atMs - r.atMs) < PASSED_GAP_MS);
    if (showing < MAX_LABELS && !crowded) chosen.push(r);
  }
  chosen.sort((a, b) => a.atMs - b.atMs);
  return {
    labels: chosen.map((c) => ({ startMs: c.atMs, placeId: c.place.id })),
    places: new Map(chosen.map((c) => [c.place.id, { name: c.place.name, lon: c.place.lon, lat: c.place.lat }])),
  };
}

export function overlayAt(plan: OverlayPlan, atMs: number): OverlayFrame {
  const { language } = plan;
  const t = Math.max(0, atMs);
  const scene = sceneAt(t);
  const km = Math.round(plan.totalKm);
  const days = plural(PLURALS['video.days'], plan.tripDays, language);
  const stampsWord = (n: number) => plural(PLURALS['video.stamps'], n, language);
  const credit = translate(STRINGS['video.credit'], language, { relief: plan.relief ?? translate(STRINGS['video.reliefFallback'], language) });

  const frame: OverlayFrame = {
    scene,
    opening: null,
    line: null,
    number: null,
    sub: null,
    keepsake: null,
    mark: true,
    compass: scene !== 'opening' && scene !== 'keepsake',
    shade: 0,
    stamp: null,
    labels: [],
    head: null,
  };

  if (scene === 'opening') {
    frame.opening = [`${days}.`, translate(STRINGS['video.opening.km'], language, { km }), translate(STRINGS['video.opening.island'], language)];
    return frame;
  }

  if (scene === 'keepsake') {
    frame.mark = false;
    const stats = [`${km} km`, days, ...(plan.stampCount > 0 ? [stampsWord(plan.stampCount)] : [])].join(' · ');
    frame.keepsake = {
      title: translate(STRINGS['video.keepsake.title'], language).replace('\n', ' '),
      stats,
      made: translate(STRINGS['video.keepsake.made'], language, { app: APP_NAME }),
      // All three makers, the URL the guidelines ask of closing credits.
      credits: [`${credit}`, [plan.imagery, translate(STRINGS['video.credit.url'], language)].filter(Boolean).join(' · ')],
      stamps: plan.keepsakeStamps,
    };
    return frame;
  }

  // Drawing, and the percentage.
  const drawTo = Math.min(t, DRAW_TO_MS);
  if (scene === 'percentage' && plan.sharePercent !== null) {
    frame.number = { value: `${plan.sharePercent}%`, unit: '' };
    frame.sub = translate(STRINGS['video.share.of'], language);
  } else {
    const finalKm = plan.paced.drawnKm.length > 0 ? plan.paced.drawnKm[plan.paced.drawnKm.length - 1][1] : 0;
    const shownKm = t >= DRAW_TO_MS ? finalKm : smoothKmAt(plan.paced, drawTo);
    frame.number = { value: String(Math.round(shownKm)), unit: translate(STRINGS['video.unit.km'], language) };
    // From the first stamp on: "0 carimbos" over most of a day that earns one late
    // reads as a verdict on it (the film's last card says no zero either, T-217).
    const sofar = plan.paced.awards.filter((a) => a.atMs <= drawTo).length;
    if (sofar > 0) frame.line = stampsWord(sofar);
  }

  const landing = plan.stamps.find((s) => t >= s.startMs && t < s.startMs + STAMP_MS);
  if (landing !== undefined) {
    const place = plan.places.get(landing.placeId)!;
    const u = t - landing.startMs;
    frame.stamp = {
      placeId: landing.placeId,
      lon: place.lon,
      lat: place.lat,
      // Lands: from a little large to its size, quickly, then holds.
      scale: 1 + 0.35 * (1 - easeOut(u / 260)),
      opacity: Math.min(easeOut(u / 140), 1 - easeOut((u - (STAMP_MS - 240)) / 240)),
    };
  }
  frame.labels = plan.labels
    .filter((l) => t >= l.startMs && t < l.startMs + LABEL_MS)
    .map((l) => {
      const place = plan.places.get(l.placeId)!;
      const u = t - l.startMs;
      return { text: place.name, lon: place.lon, lat: place.lat, below: l.below === true, opacity: Math.min(easeOut(u / 200), 1 - easeOut((u - (LABEL_MS - 300)) / 300)) };
    });
  frame.head = headFrame(plan, t);
  return frame;
}

/** The pen's head: grows in as drawing starts, fades in after a long move, shrinks away before the close. */
function headFrame(plan: OverlayPlan, t: number): OverlayFrame['head'] {
  if (t <= DRAW_FROM_MS || t >= DRAW_TO_MS) return null;
  const head = headAt(plan.paced, t);
  if (head === null) return null;
  const stroke = plan.paced.strokes[head.strokeIndex];
  const scale = easeOut((t - DRAW_FROM_MS) / 400) * (1 - easeOut((t - (DRAW_TO_MS - 500)) / 500));
  const opacity = scale * (plan.arrivesFar[head.strokeIndex] ? easeOut((t - stroke.timesMs[0]) / 160) : 1);
  const tail: [number, number][] = [];
  stroke.timesMs.forEach((time, i) => {
    if (time >= t - TAIL_MS && time <= t) tail.push(stroke.coordinates[i]);
  });
  tail.push([head.lon, head.lat]);
  return { lon: head.lon, lat: head.lat, opacity, scale, tail };
}

/** Km drawn, averaged over the last 175 ms so the figure glides rather than ticks. */
function smoothKmAt(paced: PacedFilm, atMs: number): number {
  let sum = 0;
  for (let k = 0; k < 8; k += 1) sum += kmAt(paced, atMs - k * 25);
  return sum / 8;
}

function kmAt(paced: PacedFilm, atMs: number): number {
  const steps = paced.drawnKm;
  let lo = 0;
  let hi = steps.length - 1;
  let best = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (steps[mid][0] <= atMs) {
      best = steps[mid][1];
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}

function metresBetween(a: readonly [number, number], b: readonly [number, number]): number {
  const k = Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180);
  return Math.hypot((b[0] - a[0]) * k, b[1] - a[1]) * 111_320;
}

function easeOut(u: number): number {
  const x = Math.min(1, Math.max(0, u));
  return 1 - Math.pow(1 - x, 3);
}

/** The keepsake's start, for the renderer's tests and the preview. */
export const KEEPSAKE_MS = KEEPSAKE_FROM_MS;
