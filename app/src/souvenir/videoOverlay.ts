/**
 * What the video you keep shows over the map, frame by frame (T-329, D-112).
 *
 * The sketch the lead approved (`tools/lib/video-natural-page.html`) decided
 * every word, fade and moment here; this module is that decision as code, so
 * the phone draws exactly what was approved. The renderer asks `overlayAt` for
 * a frame and draws what comes back; nothing about timing lives in it.
 *
 * What is on a frame (quiet since T-367; the lead, 15 Dec 2026: less text,
 * then "delete the date information and the stamps information too"):
 *   - while the pen draws: the pen's head, a comet that grows in, fades in
 *     after a long move and shrinks away as the camera pulls back; and the
 *     municipality the pen stays in, a tag on the map (`regionTags.ts`, not
 *     with *Nenhuma*);
 *   - at the close: a wave lights the roads in the order driven, and one card
 *     pops in, the destination and the road lit ("389 km de estradas acesas";
 *     the destination alone with *Nenhuma*);
 *   - the watermark (free: large; paid: small) and, free only, the end card.
 *
 * Pure: the plan, the strings and a language in; numbers and words out. Every
 * value is a function of the frame's time alone, so a video can be made frame
 * by frame in any order and comes out the same.
 */

import { APP_NAME } from '../brand.ts';
import type { Language } from '../i18n/languages.ts';
import { STRINGS } from '../i18n/strings.ts';
import { translate } from '../i18n/translate.ts';
import { headAt, type PacedFilm } from './pacedFilm.ts';
import { planRegionTags, TAG_MS, type RegionOutline, type RegionTag } from './regionTags.ts';
import { formatDateRange } from './shareCard.ts';

export type InfoMode = 'full' | 'discreet' | 'none';
export type Tier = 'free' | 'paid';

/** The free version's closing card. */
export const END_CARD_MS = 2200;
/** The head's tail: the last this-many ms of the pen's stroke. */
export const TAIL_MS = 300;

/**
 * The free mark's centre, points from the top, by *Informação* (T-338). It sat
 * at two thirds of the height, on the day's road around Caniço (5 Dec 2026): it
 * now has a band of its own low in the frame, which the day camera keeps the
 * road out of (`videoJob.ts`). With *Completa* the band is between the road and
 * the card, clear of the closing card's top (484).
 */
export const FREE_MARK_Y: Record<InfoMode, number> = { full: 462, discreet: 576, none: 576 };
/** Half the free mark's height, points: the island, the hairline and the name. */
export const FREE_MARK_HALF = 18;
/** A move of the head longer than this fades it in rather than leaping, metres. */
const LONG_MOVE_M = 1500;

export type OverlayInput = {
  language: Language;
  /** The destination's name, from content (D-017). */
  title: string;
  /** Who made the terrain, for the credit: from the map style (D-017); NASA SRTM when not given. */
  relief?: string;
  firstTs: number;
  lastTs: number;
  /** Days in the trip, for "Dia 17 de 62". */
  tripDays: number;
  paced: PacedFilm;
  /** Award place ids to their names. */
  placeNames: ReadonlyMap<string, string>;
  collected: number;
  /** `null` for a day: its stamps alone, "1 carimbo", not "1 de 84 lugares" (T-338). */
  total: number | null;
  drawStartMs: number;
  finaleAtMs: number;
  /** The film's own length; the free end card comes after it. */
  durationMs: number;
  info: InfoMode;
  tier: Tier;
  /** The municipalities, named as the pen stays in one (`regionTags.ts`); none when absent. */
  regions?: readonly RegionOutline[];
};

export type OverlayPlan = OverlayInput & {
  /** For each stroke, whether the head arrives at it from far away. */
  arrivesFar: boolean[];
  dates: string;
  regionTags: RegionTag[];
};

export type OverlayFrame = {
  /** `scale`: the title's card pops in, past full size and back (T-367, "fun, animated"). */
  title: { text: string; dates: string; opacity: number; offsetY: number; scale: number };
  line: { text: string; opacity: number } | null;
  /** The municipality the pen is staying in, a tag on the map at (lon, lat) that pops up and away. */
  place: { name: string; lon: number; lat: number; opacity: number; scale: number } | null;
  head: { lon: number; lat: number; opacity: number; scale: number; tail: [number, number][] } | null;
  /**
   * How lit the whole road network is, 0 to 1: nothing while drawing (the
   * fresh road glows on its own, in the painter), then at the close every
   * road lights up at once, peaks, and stays lit to the end.
   */
  roadGlow: number;
  /**
   * The close's wave, 0 before it: every road lights up in the order it was
   * driven, a bright front running through the trip from its first road
   * (0) past its last (1) in `WAVE_MS`. The glow is the front's alone now: a
   * glow on every road at once piled up over a town into one red patch.
   */
  roadWave: number;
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
  // Where the head would leap: a drawn stroke starting far from the last one's end.
  let previous: [number, number] | null = null;
  const arrivesFar = input.paced.strokes.map((stroke) => {
    if (stroke.quiet) return false;
    const first = stroke.coordinates[0];
    const far = previous === null || metresBetween(previous, first) > LONG_MOVE_M;
    previous = stroke.coordinates[stroke.coordinates.length - 1];
    return far;
  });

  const regionTags = input.info === 'none' || input.regions === undefined ? [] : planRegionTags(input.paced, input.regions, input.drawStartMs, input.finaleAtMs - 200);

  return { ...input, arrivesFar, regionTags, dates: formatDateRange(input.firstTs, input.lastTs, input.language) };
}

export function overlayAt(plan: OverlayPlan, atMs: number): OverlayFrame {
  const { language, info, tier, finaleAtMs, durationMs } = plan;
  const t = Math.max(0, Math.min(atMs, videoDurationMs(plan)));
  const finale = t >= finaleAtMs;
  const ending = tier === 'free' && t > durationMs;
  // The trip's own figure exactly (a glide stopped a kilometre short on the P30: 374 against 375).
  const km = Math.round(plan.paced.drawnKm.length > 0 ? plan.paced.drawnKm[plan.paced.drawnKm.length - 1][1] : 0);

  // Quiet while the pen draws (T-367; the lead, 15 Dec 2026: less text, "delete
  // the date information and the stamps information too"): no day, no counter,
  // no stamp names, no dates. Only the municipality the pen stays in, on the
  // map. At the close one card pops in: the destination and, but with
  // *Nenhuma*, the road lit.
  const titleIn = fadeIn(t, finaleAtMs + 100, 500);
  const title = { text: plan.title, dates: '', opacity: ending ? 0 : titleIn, offsetY: (1 - titleIn) * 10, scale: 0.8 + 0.2 * popIn(t, finaleAtMs + 100, 650) };
  const line =
    info !== 'none' && finale && !ending && km > 0
      ? { opacity: fadeIn(t, finaleAtMs + 250, 500), text: translate(STRINGS['video.line.closeKm'], language, { km }) }
      : null;

  const tag = finale ? undefined : plan.regionTags.find((p) => t >= p.startMs && t < p.endMs);
  const place =
    tag === undefined
      ? null
      : (() => {
          const u = (t - tag.startMs) / TAG_MS;
          return {
            name: tag.name,
            lon: tag.lon,
            lat: tag.lat,
            opacity: Math.min(clamp01(u / 0.08), 1 - easeOut((u - 0.82) / 0.18)),
            scale: u < 0.8 ? easeOutBack(u / 0.25) : 1 - 0.6 * easeIn((u - 0.8) / 0.2),
          };
        })();

  return {
    title,
    line,
    place,
    head: finale ? null : headFrame(plan, t),
    roadGlow: roadGlowAt(t - finaleAtMs),
    roadWave: roadWaveAt(t - finaleAtMs),
    watermark: { tier, opacity: ending ? 0 : 1, centreY: FREE_MARK_Y[info] },
    endCard: ending
      ? { text: translate(STRINGS['video.endCard'], language, { app: APP_NAME }), opacity: fadeIn(t, durationMs, 450), scale: 0.96 + 0.04 * fadeIn(t, durationMs, 450) }
      : null,
    credit: translate(STRINGS['video.credit'], language, { relief: plan.relief ?? translate(STRINGS['video.reliefFallback'], language) }),
  };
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

/** The close's wave (`OverlayFrame.roadWave`): past the last road by `WAVE_PAST`, so its front leaves. */
export function roadWaveAt(sinceFinaleMs: number): number {
  if (sinceFinaleMs <= 0) return 0;
  // Mostly even: eased in and out alone, it rushed through the middle of the trip.
  const u = clamp01(sinceFinaleMs / WAVE_MS);
  return (1 + WAVE_PAST) * (0.7 * u + 0.3 * easeInOut(u));
}

export const WAVE_MS = 2200;
const WAVE_PAST = 0.2;

const GLOW_RISE_MS = 450;
const GLOW_SETTLE_MS = 1200;
export const GLOW_REST = 0.55;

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

function easeIn(u: number): number {
  return Math.pow(clamp01(u), 3);
}

function easeInOut(u: number): number {
  const v = clamp01(u);
  return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
}

/** Eases out past 1 and back: a pop. */
function easeOutBack(u: number): number {
  const v = clamp01(u) - 1;
  return 1 + 2.70158 * v * v * v + 1.70158 * v * v;
}

function popIn(t: number, startMs: number, ms: number): number {
  return easeOutBack((t - startMs) / ms);
}

function fadeIn(t: number, startMs: number, ms: number): number {
  return easeOut((t - startMs) / ms);
}
