/**
 * Finding where the user sleeps, so it can be hidden (T-103, T-104, D-016).
 *
 * THE ONE GENUINE PRIVACY HOLE, AND IT IS IN THE BEST FEATURE
 * ----------------------------------------------------------
 * Everything else about this app is airtight: no backend, no account, no
 * analytics, no network (D-001). Then the souvenir video — the entire
 * distribution strategy (D-013) — takes the location history and posts it to a
 * public feed. A trace that returns to the same building every night publishes
 * where the user is staying **and when it is empty**, to an audience of
 * strangers, on the app's own encouragement.
 *
 * D-016 calls this the single real privacy risk in the design and requires the
 * fix to be **on by default**. Not a setting, not a prompt: the export is
 * masked unless the user goes looking for a way to turn it off.
 *
 * HOW IT FINDS THE PLACE
 * ----------------------
 * Overnight fixes only, clustered by proximity. Overnight because that is what
 * makes a place *accommodation* rather than a café you like — the definition is
 * "where they were at 3am", and it needs no map, no address lookup and no
 * network to answer.
 *
 * WHY IT IS DELIBERATELY BLUNT
 * ----------------------------
 * The mask radius is generous and the cluster test is crude, because the two
 * failure modes are not symmetric:
 *
 *   - **Masking too much** costs a little of the trace near the hotel. Nobody
 *     notices, and nobody is harmed.
 *   - **Masking too little** publishes somebody's address.
 *
 * So when in doubt, mask. That is the opposite of the generosity rule for
 * stamps (D-009), and for the same underlying reason: err toward the outcome
 * whose failure is cheap.
 *
 * Pure: no database, no clock. Tested in `accommodation.test.ts`.
 */

import type { Coordinate } from '../recording/distance.ts';
import { distanceM, isUsableCoordinate } from '../recording/distance.ts';

/** A fix, reduced to what this needs. */
export type OvernightFix = {
  ts: number;
  lat: number;
  lon: number;
  accuracy_m: number | null;
  /** Carried through masking for the road matcher's motion gate (D-093). */
  speed_mps?: number | null;
};

/**
 * The hours that count as "overnight", in local time.
 *
 * 01:00–05:00. Narrow on purpose: it excludes late dinners and early starts,
 * both of which happen away from the accommodation, and it is comfortably
 * inside the window even for somebody out until midnight.
 */
export const OVERNIGHT_START_HOUR = 1;
export const OVERNIGHT_END_HOUR = 5;

/**
 * How close two overnight fixes must be to count as the same place.
 *
 * 150 m absorbs GPS drift indoors — which is severe, because the phone is on a
 * bedside table behind a wall — without merging two hotels on the same street.
 */
export const CLUSTER_RADIUS_M = 150;

/**
 * How many overnight fixes a cluster needs before it is believed.
 *
 * Guards against a single stray night — a friend's sofa, a delayed flight — or
 * one wild fix becoming "home".
 */
export const MIN_CLUSTER_FIXES = 3;

/**
 * The radius hidden around the detected accommodation.
 *
 * ⚠ **Deliberately much larger than the cluster radius.** The point is not to
 * hide the building; it is to make the building unidentifiable. 300 m in a
 * dense part of Funchal covers hundreds of dwellings, which is what turns "his
 * flat" into "somewhere in this neighbourhood". A radius that merely covered
 * the GPS error would still point at one front door.
 */
export const MASK_RADIUS_M = 300;

export type Accommodation = {
  lat: number;
  lon: number;
  /** How many overnight fixes support it. More is more certain. */
  fixCount: number;
  /** How many separate nights. Two or more is a real stay, not one bad night. */
  nightCount: number;
};

function isOvernight(ts: number): boolean {
  const hour = new Date(ts).getHours();
  return hour >= OVERNIGHT_START_HOUR && hour < OVERNIGHT_END_HOUR;
}

/**
 * Which night a timestamp belongs to.
 *
 * An overnight fix at 02:00 on Tuesday belongs to Monday night. Without this,
 * one stay would count as two nights and a single restless night could look
 * like a pattern.
 */
function nightKey(ts: number): string {
  const date = new Date(ts);
  date.setHours(date.getHours() - OVERNIGHT_END_HOUR);
  return date.toDateString();
}

/**
 * Every place the user slept: a trip with several hotels has several (T-369).
 *
 * Greedy: the largest cluster of overnight fixes is taken, its members put
 * aside, and so on while a cluster still has `MIN_CLUSTER_FIXES`. Until 17 Dec
 * 2026 only the largest was found, so a trip's second hotel was exported.
 *
 * Empty when there is not enough evidence, which is the correct answer for a
 * day tripper, a first night, or a trip recorded too sparsely. **Empty must
 * never be read as "nothing to hide"**; see `maskTrace`.
 */
export function detectAccommodations(fixes: OvernightFix[]): Accommodation[] {
  let left = fixes.filter(
    (fix) =>
      isUsableCoordinate(fix) &&
      isOvernight(fix.ts) &&
      // A ±500 m fix would drag a cluster centre across a neighbourhood.
      (fix.accuracy_m === null || fix.accuracy_m <= CLUSTER_RADIUS_M)
  );
  const found: Accommodation[] = [];
  while (left.length >= MIN_CLUSTER_FIXES) {
    // Every fix seeds a candidate, and the candidate with the most members
    // wins. O(n²) over overnight fixes only, once per export.
    let best: OvernightFix[] = [];
    for (const seed of left) {
      const members = left.filter((other) => distanceM(seed, other) <= CLUSTER_RADIUS_M);
      if (members.length > best.length) best = members;
    }
    if (best.length < MIN_CLUSTER_FIXES) break;
    // The centroid, not the seed: the seed is an arbitrary member and could sit
    // at the edge of the cluster.
    let latSum = 0;
    let lonSum = 0;
    const nights = new Set<string>();
    for (const member of best) {
      latSum += member.lat;
      lonSum += member.lon;
      nights.add(nightKey(member.ts));
    }
    found.push({ lat: latSum / best.length, lon: lonSum / best.length, fixCount: best.length, nightCount: nights.size });
    const taken = new Set(best);
    left = left.filter((fix) => !taken.has(fix));
  }
  return found;
}

/** Where the user slept most often, or null: the first of `detectAccommodations`. */
export function detectAccommodation(fixes: OvernightFix[]): Accommodation | null {
  return detectAccommodations(fixes)[0] ?? null;
}

/**
 * Where each day of the trace began and ended (T-369, 17 Dec 2026).
 *
 * A day trip has no overnight fixes, and until then it was exported whole: the
 * video drew the road out of the front door and back to it. Every local day's
 * first and last fix is hidden now, and its first and last fix of usable
 * accuracy too, since a wild first fix could sit far from the door while the
 * next good one stands on it.
 */
export function dayEnds(fixes: readonly OvernightFix[]): Coordinate[] {
  const byDay = new Map<string, OvernightFix[]>();
  for (const fix of fixes) {
    if (!isUsableCoordinate(fix)) continue;
    const key = new Date(fix.ts).toDateString();
    const day = byDay.get(key);
    if (day === undefined) byDay.set(key, [fix]);
    else day.push(fix);
  }
  const ends: Coordinate[] = [];
  const add = (fix: OvernightFix | undefined) => {
    if (fix !== undefined && !ends.some((p) => p.lat === fix.lat && p.lon === fix.lon)) ends.push({ lat: fix.lat, lon: fix.lon });
  };
  for (const day of byDay.values()) {
    const sorted = [...day].sort((a, b) => a.ts - b.ts);
    const good = sorted.filter((fix) => fix.accuracy_m === null || fix.accuracy_m <= CLUSTER_RADIUS_M);
    add(sorted[0]);
    add(sorted[sorted.length - 1]);
    add(good[0]);
    add(good[good.length - 1]);
  }
  return ends;
}

export type MaskResult = {
  /** The fixes safe to export. */
  fixes: OvernightFix[];
  /** How many were withheld. */
  removedCount: number;
  /**
   * Every point hidden within `MASK_RADIUS_M`: the places slept and each
   * day's ends. Whatever else leaves the phone (the road after matching, the
   * stamps, the place names) is held off these too (`isOutsideMasks`).
   */
  centres: Coordinate[];
  /**
   * Why nothing is left, when nothing is: `withheld` (a night recorded and
   * its place not found), `hidden` (all of it near a place slept), `ends`
   * (all of it near where its days began and ended). Null when fixes remain.
   */
  emptyBecause: 'withheld' | 'hidden' | 'ends' | null;
  /** Always present. Goes in the diary, and explains a suspiciously short trace. */
  reason: string;
};

/**
 * Remove everything within the mask radius of every place slept and of where
 * each day began and ended.
 *
 * ⚠ **No accommodation found does not mean "export everything".** With
 * overnight data present it means the app could not work out what to hide,
 * and the export is refused. With none, the day's ends are still hidden: a day
 * trip starts at somebody's door as surely as a holiday does.
 *
 * That is the whole safety property of this module, and it is the one thing
 * here that must never be "simplified".
 */
export function maskTrace(
  fixes: OvernightFix[],
  accommodations: readonly Accommodation[],
  hadOvernightData: boolean
): MaskResult {
  if (accommodations.length === 0 && hadOvernightData) {
    // Overnight fixes exist but did not resolve to a place. Something is
    // there and we cannot see it; refuse rather than guess.
    return {
      fixes: [],
      removedCount: fixes.length,
      centres: [],
      emptyBecause: 'withheld',
      reason: 'overnight data present but no accommodation identified — export withheld',
    };
  }

  const slept: Coordinate[] = accommodations.map(({ lat, lon }) => ({ lat, lon }));
  const centres = [...slept, ...dayEnds(fixes)];
  const kept = fixes.filter((fix) => isOutsideMasks(fix, centres));
  const emptyBecause = kept.length > 0
    ? null
    : fixes.some((fix) => isOutsideMasks(fix, slept)) ? 'ends' : 'hidden';

  return {
    fixes: kept,
    removedCount: fixes.length - kept.length,
    centres,
    emptyBecause,
    reason: `masked ${MASK_RADIUS_M} m around ${slept.length} place(s) slept and ${centres.length - slept.length} day end(s)`,
  };
}

/** True when `position` is farther than the mask radius from every centre. */
export function isOutsideMasks(position: Coordinate, centres: readonly Coordinate[], radiusM: number = MASK_RADIUS_M): boolean {
  // A degree of latitude is at least 110.5 km: a centre farther north or south
  // than the radius cannot be in reach, and most are, so skip the trigonometry.
  const latReach = radiusM / 110_000;
  for (const centre of centres) {
    if (Math.abs(position.lat - centre.lat) > latReach) continue;
    if (distanceM(position, centre) <= radiusM) return false;
  }
  return true;
}

/** True when this position would be hidden. For tests and for T-110. */
export function isMasked(
  position: Coordinate,
  accommodation: Accommodation
): boolean {
  return distanceM(position, accommodation) <= MASK_RADIUS_M;
}
