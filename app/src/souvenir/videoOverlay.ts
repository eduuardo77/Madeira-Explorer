/**
 * What the video you keep shows over the map, frame by frame (T-329, D-112;
 * the cinematic pass, T-368).
 *
 * The renderer asks `overlayAt` for a frame and draws what comes back; nothing
 * about timing lives in it. The video reads as a short travel film in three acts:
 *
 *   1. **The opening** (before `drawStartMs`): the frame lifts out of shade as
 *      the camera reveals the island; the destination's name settles in large,
 *      its letters drawing together, the dates under a hairline; then it leaves
 *      for a small header at the top as the pen sets off.
 *   2. **The journey**: the header and the day at the top, the live figures
 *      under the header (*Discreta*; *Completa* adds the trip's progress as a
 *      hairline), the pen's head moving, and at each stamp a ring that pulses
 *      where the pen passed it, the place's name beside it. Every place passed
 *      stays a small dot.
 *   3. **The close** (from `finaleAtMs`): the camera pulls back to the whole
 *      island, the roads light up, the name returns, and the trip's figures rise
 *      one after another: road lit, days on the road, places. Then the mark; free ends on
 *      the end card.
 *
 * *Nenhuma* keeps the opening and the map, and nothing else: no figures, no
 * day, no names, and the title leaves after `TITLE_HOLD_MS`.
 *
 * Every figure is the trip's own (the job's input): nothing here is invented.
 *
 * Pure: the plan, the strings and a language in; numbers and words out. Every
 * value is a function of the frame's time alone, so a video can be made frame
 * by frame in any order and comes out the same.
 */

import { APP_NAME } from '../brand.ts';
import { DATE_LOCALES, type Language } from '../i18n/languages.ts';
import { PLURALS, STRINGS } from '../i18n/strings.ts';
import { plural, translate } from '../i18n/translate.ts';
import { headAt, type PacedFilm } from './pacedFilm.ts';
import { formatDateRange } from './shareCard.ts';

export type InfoMode = 'full' | 'discreet' | 'none';
export type Tier = 'free' | 'paid';

/** A stamp's ring and name stay this long; stamps landing meanwhile are counted into it. */
export const PILL_MS = 1400;
/** Each closing figure counts up over this long. */
export const COUNT_UP_MS = 1100;
/** With *Nenhuma*, the title leaves after this long. */
export const TITLE_HOLD_MS = 2200;
/** The free version's closing card. */
export const END_CARD_MS = 2200;
/** The head's tail: the last this-many ms of the pen's stroke. */
export const TAIL_MS = 300;
/** The closing figures start this long after the close, one every `STAT_STAGGER_MS`. */
export const STATS_AT_MS = 1100;
export const STAT_STAGGER_MS = 260;
/** How dark the first frame is: the island comes out of it as the camera reveals it. */
export const OPEN_SHADE = 0.45;
/** How dark the map settles at the close, so the figures read on any ground. */
export const CLOSE_SHADE = 0.22;

/**
 * The free mark's centre, points from the top (T-338): a band of its own low in
 * the frame, which the day camera keeps the road out of (`videoJob.ts`), and
 * under the closing figures. *Completa* had its card there; the card is gone
 * (T-368), so every mode shares the band.
 */
export const FREE_MARK_Y: Record<InfoMode, number> = { full: 576, discreet: 576, none: 576 };
/** Half the free mark's height, points: the island, the hairline and the name. */
export const FREE_MARK_HALF = 16;
/** The large title's baseline, points from the top: over the sea, above the island. */
export const TITLE_Y = 172;
/** The closing figures' baseline, points from the top: under the island, above the mark. */
export const STATS_Y = 474;
/** A move of the head longer than this fades it in rather than leaping, metres. */
const LONG_MOVE_M = 1500;

export type OverlayInput = {
  language: Language;
  /** The destination's name, from content (D-017). */
  title: string;
  /** Who made the terrain, for the credit: from the map style (D-017); NASA SRTM when not given. */
  relief?: string;
  /** Who made the satellite ground, for the credit, from the map style; none when absent. */
  imagery?: string;
  firstTs: number;
  lastTs: number;
  /** Days in the trip, for "Dia 17 de 62" and the closing figures. */
  tripDays: number;
  paced: PacedFilm;
  /** Award place ids to their names. */
  placeNames: ReadonlyMap<string, string>;
  collected: number;
  /** `null` for a day: its stamps alone, "1 carimbo", not "1 de 84 lugares" (T-338). */
  total: number | null;
  /** Days on the road, the trip viewer's count, for the closing figures; absent, the days the pen draws. */
  dayCount?: number;
  drawStartMs: number;
  finaleAtMs: number;
  /** The video's own length before the free end card. */
  durationMs: number;
  info: InfoMode;
  tier: Tier;
};

export type OverlayPlan = OverlayInput & {
  pills: { startMs: number; endMs: number; name: string; more: number; lon: number; lat: number }[];
  /** Where the pen was as it passed each stamp, in the order passed, and when. */
  places: { lon: number; lat: number; atMs: number }[];
  /** For each stroke, whether the head arrives at it from far away. */
  arrivesFar: boolean[];
  dates: string;
};

export type OverlayStat = { value: string; label: string; opacity: number; offsetY: number };

export type OverlayFrame = {
  /** How dark the map is drawn, 0 to 1: the opening lifts out of it, the close settles into a little. */
  shade: number;
  /** The large title. `spread`: letter spacing, ems, drawing together as it settles. */
  title: { text: string; dates: string; opacity: number; spread: number; offsetY: number; rule: number } | null;
  /** The small header while the pen draws: the destination and the dates. */
  header: { text: string; dates: string; opacity: number } | null;
  day: { text: string; date: string; opacity: number } | null;
  /** The figures as the pen draws (*Discreta*, *Completa*); `progress` only with *Completa*. */
  live: { km: string; unit: string; stamps: string; opacity: number; progress: number | null } | null;
  /** The stamp just passed: a ring pulsing where the pen passed it, the name beside it. */
  place: { lon: number; lat: number; name: string; more: string; opacity: number; pulse: number } | null;
  /** How many of the plan's places (`OverlayPlan.places`) show as dots. */
  visited: number;
  /** The closing figures, one after another. */
  summary: { opacity: number; stats: OverlayStat[] } | null;
  head: { lon: number; lat: number; opacity: number; scale: number; tail: [number, number][] } | null;
  /**
   * How lit the whole road network is, 0 to 1: nothing while drawing (the
   * fresh road glows on its own, in the painter), then at the close every
   * road lights up at once, peaks, and stays lit to the end.
   */
  roadGlow: number;
  /**
   * How visible the map's own names are, 0 to 1: there while the pen draws, to
   * keep you oriented; gone at the close, where they sat on the route and the
   * places (T-368), so the last shot is the island and the trip alone.
   */
  mapLabels: number;
  /** `centreY`: points from the top; the paid mark sits in a corner and ignores it. */
  watermark: { tier: Tier; opacity: number; centreY: number };
  endCard: { text: string; opacity: number; scale: number } | null;
  credit: string;
};

/** The whole video's length, the free end card included. */
export function videoDurationMs(plan: OverlayInput): number {
  return plan.durationMs + (plan.tier === 'free' ? END_CARD_MS : 0);
}

export function planOverlay(input: OverlayInput): OverlayPlan {
  const awards = [...input.paced.awards].sort((a, b) => a.atMs - b.atMs);
  // Where the pen was as it passed each stamp: on the road the trip took, so on the trip's own fixes.
  const places = awards.flatMap((award) => {
    const head = headAt(input.paced, award.atMs);
    return head === null ? [] : [{ lon: head.lon, lat: head.lat, atMs: award.atMs }];
  });
  // Stamp names, queued so each is read; the ring stays where the first of them was passed.
  const pills: OverlayPlan['pills'] = [];
  for (let i = 0; i < awards.length; ) {
    const startMs = Math.max(awards[i].atMs, pills.length > 0 ? pills[pills.length - 1].endMs : 0);
    if (startMs + PILL_MS > input.finaleAtMs - 200) break;
    let j = i + 1;
    while (j < awards.length && awards[j].atMs < startMs + PILL_MS) j += 1;
    const at = headAt(input.paced, awards[i].atMs);
    if (at !== null) {
      pills.push({ startMs, endMs: startMs + PILL_MS, name: input.placeNames.get(awards[i].placeId) ?? '', more: j - i - 1, lon: at.lon, lat: at.lat });
    }
    i = j;
  }

  // Where the head would leap: a drawn stroke starting far from the last one's end.
  let previous: [number, number] | null = null;
  const arrivesFar = input.paced.strokes.map((stroke) => {
    if (stroke.quiet) return false;
    const first = stroke.coordinates[0];
    const far = previous === null || metresBetween(previous, first) > LONG_MOVE_M;
    previous = stroke.coordinates[stroke.coordinates.length - 1];
    return far;
  });

  return { ...input, pills, places, arrivesFar, dates: formatDateRange(input.firstTs, input.lastTs, input.language) };
}

export function overlayAt(plan: OverlayPlan, atMs: number): OverlayFrame {
  const { language, info, tier, drawStartMs, finaleAtMs, durationMs } = plan;
  const t = Math.max(0, Math.min(atMs, videoDurationMs(plan)));
  const finale = t >= finaleAtMs;
  const ending = tier === 'free' && t > durationMs;
  const drawTo = Math.min(t, finaleAtMs);
  const showFigures = info !== 'none' && !ending;
  // Gliding while drawn; at the close, the trip's own figure exactly (the
  // glide stopped a kilometre short on the P30: 374 against the viewer's 375).
  const finalKm = plan.paced.drawnKm.length > 0 ? plan.paced.drawnKm[plan.paced.drawnKm.length - 1][1] : 0;
  const km = Math.round(finale ? finalKm : smoothKmAt(plan.paced, drawTo));
  const stampsNow = plan.paced.awards.filter((award) => award.atMs <= drawTo).length;

  // 1. The opening: shade lifting, the title settling in, then leaving for the header.
  const openShade = OPEN_SHADE * (1 - fadeIn(t, 0, 1500));
  const closeShade = info === 'none' ? 0 : CLOSE_SHADE * fadeIn(t, finaleAtMs + 300, 900) * (ending ? 0 : 1);
  // Already a third in on the first frame, which is the one a feed may show still.
  const titleIn = 0.35 + 0.65 * fadeIn(t, 0, 1000);
  const titleOut = info === 'none' ? fadeIn(t, TITLE_HOLD_MS, 500) : fadeIn(t, drawStartMs - 500, 550);
  const titleBack = info === 'none' || ending ? 0 : fadeIn(t, finaleAtMs + 500, 800);
  const opening = titleIn * (1 - titleOut);
  const titleOpacity = finale ? titleBack : opening;
  const title =
    titleOpacity > 0.001
      ? {
          text: plan.title,
          dates: plan.dates,
          opacity: titleOpacity,
          // The letters draw together as the name settles (0.55 em to 0.14 em).
          spread: finale ? 0.14 : 0.14 + 0.41 * (1 - fadeIn(t, 0, 1800)),
          // `0 -`, not a bare minus: -0 does not survive JSON, and the job must.
          offsetY: finale ? (1 - titleBack) * 10 : 0 - titleOut * 14,
          rule: finale ? titleBack : fadeIn(t, 500, 900),
        }
      : null;
  const headerOpacity = info === 'none' || finale ? 0 : fadeIn(t, drawStartMs - 100, 600) * (1 - fadeIn(t, finaleAtMs - 300, 400));
  const header = headerOpacity > 0.001 ? { text: plan.title, dates: plan.dates, opacity: headerOpacity } : null;

  // 2. The journey.
  const live =
    showFigures && headerOpacity > 0.001
      ? {
          km: String(km),
          unit: 'km',
          stamps: plural(PLURALS['video.stamps'], stampsNow, language),
          opacity: headerOpacity,
          progress: info === 'full' ? clamp01((drawTo - drawStartMs) / (finaleAtMs - drawStartMs)) : null,
        }
      : null;

  const dayNow = [...plan.paced.days].reverse().find((day) => day.startMs <= drawTo) ?? null;
  const day =
    // A one-day video has no "Dia 1 de 1": its date is under the title already.
    dayNow !== null && info !== 'none' && !finale && plan.tripDays > 1
      ? {
          text: translate(STRINGS['video.day'], language, { day: dayNow.dayNumber, days: plan.tripDays }),
          date: new Date(`${dayNow.key}T12:00:00Z`).toLocaleDateString(DATE_LOCALES[language], { day: 'numeric', month: 'long', timeZone: 'UTC' }),
          opacity: headerOpacity,
        }
      : null;

  const current = info === 'none' ? undefined : plan.pills.find((p) => t >= p.startMs && t < p.endMs);
  const place =
    current === undefined
      ? null
      : (() => {
          const u = (t - current.startMs) / PILL_MS;
          return {
            lon: current.lon,
            lat: current.lat,
            name: current.name,
            more: current.more > 0 ? translate(STRINGS['video.more'], language, { count: current.more }) : '',
            opacity: Math.min(easeOut(u / 0.15), 1 - easeOut((u - 0.8) / 0.2)),
            pulse: clamp01(u / 0.7),
          };
        })();
  const visited = info === 'none' ? 0 : plan.places.filter((p) => p.atMs <= drawTo).length;

  // 3. The close: the trip's figures, one after another, each counting up.
  const summary = showFigures && finale ? closingFigures(plan, t, finalKm) : null;

  return {
    shade: Math.max(openShade, closeShade),
    title,
    header,
    day,
    live,
    place,
    visited,
    summary,
    head: finale ? null : headFrame(plan, t),
    roadGlow: roadGlowAt(t - finaleAtMs),
    mapLabels: 1 - fadeIn(t, finaleAtMs, 900),
    watermark: { tier, opacity: ending ? 0 : 1, centreY: FREE_MARK_Y[info] },
    endCard: ending
      ? { text: translate(STRINGS['video.endCard'], language, { app: APP_NAME }), opacity: fadeIn(t, durationMs, 450), scale: 0.96 + 0.04 * fadeIn(t, durationMs, 450) }
      : null,
    credit:
      translate(STRINGS['video.credit'], language, { relief: plan.relief ?? translate(STRINGS['video.reliefFallback'], language) }) +
      // The satellite's maker on a line of its own: on one line the credit ran under the mark.
      (plan.imagery ? `\n${plan.imagery}` : ''),
  };
}

/**
 * The closing figures: the road lit, the days (a trip of more than one), the
 * places (when any was stamped), each counting up from nothing as it rises in.
 */
function closingFigures(plan: OverlayPlan, t: number, finalKm: number): NonNullable<OverlayFrame['summary']> {
  const { language } = plan;
  const figures: { value: number; label: (n: number) => string }[] = [
    { value: Math.round(finalKm), label: () => translate(STRINGS['video.stat.km'], language) },
  ];
  // Days on the road, as the trip viewer counts them ("Dia 26 de 26"), not the calendar span:
  // on the P30 the close said 84 days for a trip the viewer counts as 26, and the days the
  // pen draws said 20 (16 Dec 2026). The pen's days are the fallback only.
  const daysOut = plan.dayCount ?? plan.paced.days.length;
  if (daysOut > 1) figures.push({ value: daysOut, label: (n) => plural(PLURALS['video.stat.days'], n, language) });
  if (plan.collected > 0) {
    figures.push({
      value: plan.collected,
      label: (n) => (plan.total === null ? plural(PLURALS['video.card.stamps'], n, language) : plural(PLURALS['video.hero.places'], n, language)),
    });
  }
  const startMs = plan.finaleAtMs + STATS_AT_MS;
  const stats = figures.map((figure, k) => {
    const from = startMs + k * STAT_STAGGER_MS;
    const shown = fadeIn(t, from, 700);
    const value = Math.round(figure.value * easeOut((t - from) / COUNT_UP_MS));
    // The label agrees with the figure the video ends on, not each number counted through.
    return { value: String(value), label: figure.label(figure.value), opacity: shown, offsetY: (1 - shown) * 12 };
  });
  return { opacity: fadeIn(t, startMs - 200, 600), stats };
}

/** The pen's head: grows in as drawing starts, fades in after a long move, shrinks away before the close. */
function headFrame(plan: OverlayPlan, t: number): OverlayFrame['head'] {
  if (t <= plan.drawStartMs) return null;
  const head = headAt(plan.paced, t);
  if (head === null) return null;
  const stroke = plan.paced.strokes[head.strokeIndex];
  const scale = easeOut((t - plan.drawStartMs) / 400) * (1 - easeOut((t - (plan.finaleAtMs - 500)) / 500));
  const opacity = scale * (plan.arrivesFar[head.strokeIndex] ? easeOut((t - stroke.timesMs[0]) / 160) : 1);
  const tail: [number, number][] = [];
  stroke.timesMs.forEach((time, i) => {
    if (time >= t - TAIL_MS && time <= t) tail.push(stroke.coordinates[i]);
  });
  tail.push([head.lon, head.lat]);
  return { lon: head.lon, lat: head.lat, opacity, scale, tail };
}

/** The close's light: up in `GLOW_RISE_MS`, then down to `GLOW_REST` over `GLOW_SETTLE_MS`. */
export function roadGlowAt(sinceFinaleMs: number): number {
  if (sinceFinaleMs <= 0) return 0;
  if (sinceFinaleMs < GLOW_RISE_MS) return easeOut(sinceFinaleMs / GLOW_RISE_MS);
  return 1 - (1 - GLOW_REST) * easeOut((sinceFinaleMs - GLOW_RISE_MS) / GLOW_SETTLE_MS);
}

const GLOW_RISE_MS = 450;
const GLOW_SETTLE_MS = 1200;
export const GLOW_REST = 0.55;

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

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function easeOut(u: number): number {
  return 1 - Math.pow(1 - clamp01(u), 3);
}

function fadeIn(t: number, startMs: number, ms: number): number {
  return easeOut((t - startMs) / ms);
}
