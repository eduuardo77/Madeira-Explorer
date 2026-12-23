/**
 * Keeping the masked trip's matched chains between starts of the app (T-378).
 *
 * The replay and the video draw the trip's road matched from the *masked*
 * trace (D-040), and that was matched whole in every process: 21 to 26 s on the
 * P30 for the lead's trip before the first replay appeared (23 Dec 2026).
 *
 * ⚠ **`chainStore.ts`'s rule is not enough here.** The map's trace only grows,
 * so its one resume point always stands. The masked trace also *loses* fixes
 * behind it: a new day that ends near an old road hides a piece of that road.
 * Resuming past the change would keep showing what is now hidden.
 *
 * So every point matching can resume from is kept with a mark of the fixes that
 * led to it, the minute after it included (`MOTION_CONTEXT_MS`: the motion gate
 * looks ahead). Matching resumes from the latest one whose mark is still the
 * same, and everything after it is matched again. Whoever draws the chains
 * still cuts them at today's masks.
 *
 * Pure. Tested in `exportStore.test.ts`.
 */

import { keptBefore, toStored, type StoredChain } from './chainStore.ts';
import { MOTION_CONTEXT_MS, type MatchFix, type MatchResult } from './mapMatch.ts';

/** A place matching can resume from, and the mark of the fixes up to a minute past it. */
export type MarkedStart = { ts: number; mark: string };

export type KeptExport = {
  version: string;
  /** The mark of every fix it was matched from: the same again, and there is nothing to match. */
  whole: string;
  starts: MarkedStart[];
  chains: StoredChain[];
};

/** The mark of all of `fixes`, and of those up to a minute past each start. Both in time order. */
export function markFixes(fixes: readonly MatchFix[], starts: readonly number[]): { whole: string; starts: MarkedStart[] } {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  let count = 0;
  const mark = () => `${count}:${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`;
  const add = (value: number) => {
    a = Math.imul(a ^ value, 0x01000193);
    b = Math.imul(b ^ value, 0x5bd1e995) ^ (b >>> 15);
  };
  const out: MarkedStart[] = [];
  let next = 0;
  for (const fix of fixes) {
    while (next < starts.length && fix.ts > starts[next] + MOTION_CONTEXT_MS) {
      out.push({ ts: starts[next], mark: mark() });
      next += 1;
    }
    add(Math.floor(fix.ts / 0x100000000));
    add(fix.ts % 0x100000000 | 0);
    add(Math.round(fix.lat * 1e7));
    add(Math.round(fix.lon * 1e7));
    count += 1;
  }
  for (; next < starts.length; next += 1) out.push({ ts: starts[next], mark: mark() });
  return { whole: mark(), starts: out };
}

/** What stands of `kept` for these fixes, and from when to match again; minus infinity is the beginning. */
export type Resume = { fromTs: number; chains: StoredChain[]; starts: number[] };

export function resumeExport(kept: KeptExport | null, fixes: readonly MatchFix[]): Resume {
  const starts = kept?.starts ?? [];
  const now = markFixes(fixes, starts.map((start) => start.ts)).starts;
  let stands = 0;
  while (stands < starts.length && now[stands].mark === starts[stands].mark) stands += 1;
  if (kept === null || stands === 0) return { fromTs: Number.NEGATIVE_INFINITY, chains: [], starts: [] };
  const fromTs = starts[stands - 1].ts;
  // The start resumed from is found again by the matching.
  return { fromTs, chains: keptBefore(kept.chains, fromTs), starts: starts.slice(0, stands - 1).map((start) => start.ts) };
}

/** What to keep once the rest has been matched from `resume.fromTs`. */
export function mergeExport(version: string, fixes: readonly MatchFix[], resume: Resume, matched: Pick<MatchResult, 'chains' | 'starts'>): KeptExport {
  return {
    version,
    ...markFixes(fixes, [...resume.starts, ...matched.starts]),
    chains: [...resume.chains, ...matched.chains.map(toStored)],
  };
}
