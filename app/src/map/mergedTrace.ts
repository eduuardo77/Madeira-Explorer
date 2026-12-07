/**
 * The lit roads in as few polylines as their round ends allow (T-278).
 *
 * WHY
 * ---
 * Google's map pays for each polyline on every frame it draws, whatever its
 * length. Measured on the P30 (release build, the lead's 636 pieces, 4,603
 * points): 160 polylines or fewer kept a pan at 60 fps, 320 gave 53, 450 gave
 * 38, all 636 gave 30. Drawing them thin changed nothing in a pan, so the cost
 * is the number of objects. In a zoom, about 300 polylines held it near 40 fps.
 *
 * HOW
 * ---
 * Pieces are joined end to end into one polyline. Where the next piece starts
 * (or ends) where the last one stopped, it simply continues, the way a road
 * does at a junction. Otherwise the segment between them is a **gap**: the
 * native side (`expo-maps` patch, `gaps`) draws it in a transparent style
 * span, so nothing shows between pieces.
 *
 * ⚠ ROUND ENDS LIMIT THE PACKING. Google draws round caps only at a polyline's
 * two ends; beside a gap a piece stops square, with a small notch (seen on the
 * P30, a dead end above Funchal). Doubling back along the end segment to force
 * a round joint changed no pixel, at 2 m or at half the segment: Google drops
 * collinear points when it draws. A square end shows only where the road stops
 * in the open, since another lit road covers any end that meets it. So each
 * **free end** (one no other piece touches) must be an end of a polyline: a
 * polyline carries two, and the covered pieces ride in between (`packTrace`).
 * On the lead's map, 10 pieces free at both ends and 77 at one: 49 polylines.
 * Pure; tested in `mergedTrace.test.ts`.
 */

export type LatLng = { latitude: number; longitude: number };

export type MergedTrace = {
  coordinates: LatLng[];
  /** Index i means the segment from point i to point i + 1 is not drawn. Ascending. */
  gaps: number[];
};

const same = (a: LatLng, b: LatLng): boolean =>
  a.latitude === b.latitude && a.longitude === b.longitude;

/**
 * The pieces, in order, as one line: continued where they meet, a gap where they do not.
 * A piece marked in `hidden` is laid in like any other, so the line's shape and
 * ends are unchanged, but its own segments become gaps too (T-351: a tunnel is
 * left to the dashed line drawn over it).
 */
export function mergeTrace(
  lines: readonly (readonly LatLng[])[],
  hidden?: readonly boolean[]
): MergedTrace {
  const coordinates: LatLng[] = [];
  const gaps: number[] = [];
  lines.forEach((line, index) => {
    // A single point draws nothing as a line, and would only add a gap.
    if (line.length < 2) return;
    const last = coordinates[coordinates.length - 1];
    let firstSegment: number;
    if (last === undefined) {
      firstSegment = 0;
      coordinates.push(...line);
    } else if (same(line[0], last)) {
      firstSegment = coordinates.length - 1;
      for (let i = 1; i < line.length; i += 1) coordinates.push(line[i]);
    } else if (same(line[line.length - 1], last)) {
      firstSegment = coordinates.length - 1;
      for (let i = line.length - 2; i >= 0; i -= 1) coordinates.push(line[i]);
    } else {
      gaps.push(coordinates.length - 1);
      firstSegment = coordinates.length;
      coordinates.push(...line);
    }
    if (hidden?.[index] === true) {
      for (let i = 0; i < line.length - 1; i += 1) gaps.push(firstSegment + i);
    }
  });
  return { coordinates, gaps };
}

const key = (point: LatLng): string => `${point.latitude},${point.longitude}`;

/**
 * The pieces packed into polylines with every free end at a polyline's end: a
 * piece free at both ends alone; pieces free at one end two to a polyline, the
 * first turned so its free end leads and the second so its free end trails;
 * the covered pieces between the first pair, or on their own if there is none.
 * `hidden` marks pieces to lay in as gaps (`mergeTrace`); a polyline left with
 * nothing to draw is dropped.
 */
export function packTrace(
  lines: readonly (readonly LatLng[])[],
  hidden?: readonly boolean[]
): MergedTrace[] {
  type Piece = { line: readonly LatLng[]; hidden: boolean };
  const drawn: Piece[] = [];
  lines.forEach((line, index) => {
    if (line.length >= 2) drawn.push({ line, hidden: hidden?.[index] === true });
  });
  // How many pieces pass through or end at each point.
  const pieces = new Map<string, number>();
  for (const { line } of drawn) {
    for (const point of new Set(line.map(key))) pieces.set(point, (pieces.get(point) ?? 0) + 1);
  }
  const free = (point: LatLng) => pieces.get(key(point)) === 1;

  const bothFree: Piece[] = [];
  /** Turned so the free end is the first point. */
  const oneFree: Piece[] = [];
  const covered: Piece[] = [];
  for (const piece of drawn) {
    const { line } = piece;
    const head = free(line[0]);
    const tail = free(line[line.length - 1]);
    if (head && tail) bothFree.push(piece);
    else if (head) oneFree.push(piece);
    else if (tail) oneFree.push({ line: [...line].reverse(), hidden: piece.hidden });
    else covered.push(piece);
  }

  const merge = (group: readonly Piece[]) =>
    mergeTrace(
      group.map((piece) => piece.line),
      group.map((piece) => piece.hidden)
    );
  const packed = bothFree.map((piece) => merge([piece]));
  let middle: readonly Piece[] = covered;
  for (let i = 0; i < oneFree.length; i += 2) {
    const next = oneFree[i + 1];
    const trailing = next === undefined ? [] : [{ line: [...next.line].reverse(), hidden: next.hidden }];
    packed.push(merge([oneFree[i], ...middle, ...trailing]));
    middle = [];
  }
  if (middle.length > 0) packed.push(merge(middle));
  return packed.filter(drawsSomething);
}

/** Whether any segment of the line is drawn. */
function drawsSomething({ coordinates, gaps }: MergedTrace): boolean {
  return new Set(gaps).size < coordinates.length - 1;
}

/**
 * The lit roads as the home map draws them (T-351): every piece packed as
 * before, so the round ends land where they did, with the tunnels and cable
 * cars left as gaps; and the tunnels again as **one** line of their own, drawn
 * dashed by the map. Dashed tunnels were the project lead's choice on 8 Oct
 * (`679447e`), lost when T-278 packed every piece together: since then a
 * tunnel was drawn as a solid road, and OpenStreetMap and Google place
 * tunnels up to ~50 m apart (Calheta, 7 Dec), so it read as a road drawn
 * beside the real one. 19% of the lead's lit roads are underground.
 * Packing tunnels and surface apart instead gave 343 polylines against 89.
 */
/**
 * The lit roads as two lines (T-355, drawn as map tiles): the surface with
 * tunnels and cable cars laid in as gaps, so its shape is the whole network's,
 * and the underground pieces alone, drawn dashed under it. On tiles the
 * number of lines costs nothing, so nothing is packed.
 */
export function litRoadLines(
  lines: readonly { points: readonly LatLng[]; underground: boolean }[]
): { surface: MergedTrace | null; underground: MergedTrace | null } {
  const surface = mergeTrace(
    lines.map((line) => line.points),
    lines.map((line) => line.underground)
  );
  const tunnels = mergeTrace(lines.filter((line) => line.underground).map((line) => line.points));
  const drawn = (trace: MergedTrace): MergedTrace | null =>
    trace.coordinates.length >= 2 && trace.gaps.length < trace.coordinates.length - 1 ? trace : null;
  return { surface: drawn(surface), underground: drawn(tunnels) };
}

export function packLitRoads(
  lines: readonly { points: readonly LatLng[]; underground: boolean }[]
): { surface: MergedTrace[]; underground: MergedTrace | null } {
  const surface = packTrace(
    lines.map((line) => line.points),
    lines.map((line) => line.underground)
  );
  const tunnels = mergeTrace(lines.filter((line) => line.underground).map((line) => line.points));
  return { surface, underground: tunnels.coordinates.length >= 2 ? tunnels : null };
}
