/**
 * The trips the viewer's sheet offers, and the one *Viagem* opens (T-382).
 *
 * The passport used to list the trips at its foot; the list is now a sheet in
 * the trip viewer, so **the passport's *Viagem* is the only way to an older
 * trip**. It must therefore open something whenever anything can be opened, not
 * only when the trip on show can be watched.
 *
 * Pure. Tested in `tripChoices.test.ts`; `tripChoicesData.ts` reads the phone.
 */

export type TripChoice = {
  id: number;
  startedTs: number;
  /** Its end, or null while it is open. */
  endedTs: number | null;
  /** The viewer's days, so the row agrees with *Dia X de Y*. */
  days: number;
  stamps: number;
};

/**
 * The trip *Viagem* opens, or null for no button.
 *
 * The trip on show when its film can play. Otherwise the newest with something
 * on its pages, which may still be the trip on show: the film is masked near
 * where the user sleeps (D-040) and the viewer is not, so a day spent close to
 * home has a page and no film.
 */
export function tripToWatch(onShowId: number | null, canWatch: boolean, choices: readonly TripChoice[]): number | null {
  if (canWatch && onShowId !== null) return onShowId;
  return newestFirst(choices).find((choice) => choice.days > 0)?.id ?? null;
}

/**
 * The sheet's rows, newest first. The trip on screen is always one of them,
 * with the figures its own pages have, so the tick never goes missing: a first
 * outing is too short for the list (`MIN_FIXES_TO_LIST`) and can be on screen.
 */
export function sheetChoices(choices: readonly TripChoice[], shown: TripChoice): TripChoice[] {
  const listed = choices.find((choice) => choice.id === shown.id);
  // Whether it has ended is the list's to say: the view was made before.
  const own = { ...shown, endedTs: listed === undefined ? shown.endedTs : listed.endedTs };
  return newestFirst([own, ...choices.filter((choice) => choice.id !== shown.id)]);
}

function newestFirst(choices: readonly TripChoice[]): TripChoice[] {
  return [...choices].sort((a, b) => b.startedTs - a.startedTs);
}
