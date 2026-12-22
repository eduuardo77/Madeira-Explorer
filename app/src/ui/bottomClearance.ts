/**
 * How far from the foot of the screen a control sits (T-376).
 *
 * The app draws edge to edge, so the phone's own bar lies over its last strip:
 * about 24 dp for the gesture line, 48 dp for the three buttons. A fixed
 * distance cleared the first and not the second, and the buttons covered the
 * walk button on a Xiaomi (22 Dec 2026).
 *
 * ⚠ The larger of the two, not the sum: a phone with the gesture line keeps
 * the layout the lead approved, to the pixel, wherever it already cleared it.
 */
const GAP_ABOVE_BAR = 8;

export function bottomClearance(designed: number, systemBar: number): number {
  return systemBar > 0 ? Math.max(designed, systemBar + GAP_ABOVE_BAR) : designed;
}
