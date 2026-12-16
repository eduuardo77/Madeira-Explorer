/**
 * The trip video's mist (T-369, D-119): white over what the trip has not
 * reached, cleared by the road as the pen draws it.
 *
 * Three textures are baked at build time, per island, from content
 * (`tools/bake-mist.mjs`), so the phone makes no noise of its own:
 *
 *   - **mist**: the cloud, thick inland, thinning to the coast; the peaks stand
 *     above it from `PEAK_FROM_M`, fading in over `PEAK_FADE_M`;
 *   - **coast**: the shallow sea's light along the shore;
 *   - **land**: the island's shape, which the renderer darkens until a road reaches it.
 *
 * The renderer drapes them over the terrain as canvas sources and erases the
 * mist and the dark along each piece of road once the pen has drawn it.
 *
 * Findings from the prototype that cost time (`docs/tripvideo/SPEC.md`):
 *   - MapLibre 4.7.1 drapes an image or canvas source on ONE map tile. A box that
 *     crosses a tile edge is cut in a straight line there, so the box is split at
 *     the edges (`drapePieces`); derived from the bounds, never a coordinate here (D-017).
 *   - A canvas is mapped linearly in Web Mercator between its corners: y is
 *     Mercator, not latitude (`toCanvas`).
 *
 * Pure: numbers in, numbers out. No Madeira knowledge.
 */

export type Box = { west: number; south: number; east: number; north: number };

/** Peaks stand above the mist from here, metres, fading in over `PEAK_FADE_M`. */
export const PEAK_FROM_M = 1_080;
export const PEAK_FADE_M = 420;
/** Metres a pixel of the baked textures: Madeira's main island comes out about 1,400 wide. */
export const MIST_M_PER_PX = 56;
/** Around the island, degrees, so the coast's light and the mist's edge are not cut. */
export const MIST_MARGIN_DEG = 0.035;

/**
 * What the road clears, metres: each pass a width and a blur (a CSS blur's
 * radius, the standard deviation). Two for the mist, soft-edged; one wider for
 * the dark on the land, so the lit ground shows round the road.
 */
export const MIST_CLEAR: ReadonlyArray<{ widthM: number; blurM: number }> = [
  { widthM: 4_400, blurM: 950 },
  { widthM: 2_900, blurM: 670 },
];
export const DIM_CLEAR = { widthM: 5_400, blurM: 1_100 };
/** The land not yet reached, over the satellite ground. */
export const DIM_COLOUR = 'rgba(30,42,56,0.42)';

const MERC = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));

/** The canvas size for a box at `MIST_M_PER_PX`, pixels. */
export function canvasSize(box: Box, mPerPx = MIST_M_PER_PX): { width: number; height: number } {
  const midLat = (box.south + box.north) / 2;
  const mPerDegLon = 111_320 * Math.cos((midLat * Math.PI) / 180);
  const width = Math.max(2, Math.round(((box.east - box.west) * mPerDegLon) / mPerPx));
  // Mercator y spans the same pixels per radian as x: height from the Mercator span.
  const xPerRad = width / (((box.east - box.west) * Math.PI) / 180);
  const height = Math.max(2, Math.round((MERC(box.north) - MERC(box.south)) * xPerRad));
  return { width, height };
}

/** [lon, lat] to the canvas's pixel, x right, y down. */
export function toCanvas(box: Box, size: { width: number; height: number }, lon: number, lat: number): [number, number] {
  const x = ((lon - box.west) / (box.east - box.west)) * size.width;
  const y = ((MERC(box.north) - MERC(lat)) / (MERC(box.north) - MERC(box.south))) * size.height;
  return [x, y];
}

/** The latitude of canvas row `y` (the inverse of `toCanvas`'s y). */
export function latOfRow(box: Box, size: { width: number; height: number }, y: number): number {
  const m = MERC(box.north) - (MERC(box.north) - MERC(box.south)) * (y / size.height);
  return (Math.atan(Math.sinh(m)) * 180) / Math.PI;
}

/** Metres to canvas pixels at the box's middle. */
export function metresToPx(box: Box, size: { width: number }, metres: number): number {
  const midLat = (box.south + box.north) / 2;
  const mPerDegLon = 111_320 * Math.cos((midLat * Math.PI) / 180);
  return (metres / mPerDegLon) * (size.width / (box.east - box.west));
}

function tileX(lon: number, z: number): number {
  return ((lon + 180) / 360) * 2 ** z;
}
function tileY(lat: number, z: number): number {
  return ((1 - MERC(lat) / Math.PI) / 2) * 2 ** z;
}
function lonOfX(x: number, z: number): number {
  return (x / 2 ** z) * 360 - 180;
}
function latOfY(y: number, z: number): number {
  return (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** z))) * 180) / Math.PI;
}

/**
 * The box cut so each piece lies inside one map tile: at the first zoom where
 * the box crosses a tile edge, cut at every edge of that zoom. Each piece then
 * fits a tile of that zoom, and MapLibre drapes it whole.
 *
 * Each piece carries the pixel columns and rows of the whole canvas it takes.
 */
export function drapePieces(box: Box, size: { width: number; height: number }): Array<Box & { x0: number; x1: number; y0: number; y1: number }> {
  let z = 0;
  for (; z < 22; z += 1) {
    const crossesX = Math.floor(tileX(box.west, z)) !== Math.floor(tileX(box.east, z) - 1e-12);
    const crossesY = Math.floor(tileY(box.north, z)) !== Math.floor(tileY(box.south, z) - 1e-12);
    if (crossesX || crossesY) break;
  }
  const xs = [box.west];
  for (let x = Math.floor(tileX(box.west, z)) + 1; x < tileX(box.east, z); x += 1) xs.push(lonOfX(x, z));
  xs.push(box.east);
  const ys = [box.north];
  for (let y = Math.floor(tileY(box.north, z)) + 1; y < tileY(box.south, z); y += 1) ys.push(latOfY(y, z));
  ys.push(box.south);
  // Whole pixels, so neighbouring pieces meet without a seam. The corners stay
  // exactly on the tile edge (snapped to the pixel, a piece crossed it by metres
  // and lost its tile): the texture is stretched by under a pixel instead.
  const col = xs.map((lon) => Math.round(toCanvas(box, size, lon, box.north)[0]));
  const row = ys.map((lat) => Math.round(toCanvas(box, size, box.west, lat)[1]));
  const pieces: Array<Box & { x0: number; x1: number; y0: number; y1: number }> = [];
  for (let i = 0; i + 1 < xs.length; i += 1) {
    for (let j = 0; j + 1 < ys.length; j += 1) {
      if (col[i + 1] <= col[i] || row[j + 1] <= row[j]) continue;
      pieces.push({
        west: xs[i],
        east: xs[i + 1],
        north: ys[j],
        south: ys[j + 1],
        x0: col[i], x1: col[i + 1], y0: row[j], y1: row[j + 1],
      });
    }
  }
  return pieces;
}

/** The job's strokes: points in 1e-5 degrees and when the pen reaches each. */
export type JobStroke = { c: ReadonlyArray<readonly [number, number]>; t: ReadonlyArray<number> };

/**
 * The road the pen draws after `afterMs` up to `upToMs`, as lines of [lon, lat]:
 * what the mist loses between two frames. A piece belongs to the frame its far
 * end is reached in, as the renderer switches the road on (`roadsAt`), so the
 * mist never clears ahead of the road. A clock running backwards is the cut:
 * the caller starts over from the whole mist and asks again from -Infinity.
 */
export function clearedBetween(strokes: ReadonlyArray<JobStroke>, afterMs: number, upToMs: number): [number, number][][] {
  const out: [number, number][][] = [];
  for (const stroke of strokes) {
    let run: [number, number][] = [];
    for (let k = 1; k < stroke.c.length; k += 1) {
      const t = stroke.t[k];
      if (t > afterMs && t <= upToMs) {
        if (run.length === 0) run.push([stroke.c[k - 1][0] / 1e5, stroke.c[k - 1][1] / 1e5]);
        run.push([stroke.c[k][0] / 1e5, stroke.c[k][1] / 1e5]);
      } else if (run.length > 0) {
        out.push(run);
        run = [];
      }
    }
    if (run.length > 0) out.push(run);
  }
  return out;
}

/** The box round an island's outlines, with `MIST_MARGIN_DEG` to spare. */
export function islandBox(outlines: ReadonlyArray<ReadonlyArray<readonly [number, number]>>, margin = MIST_MARGIN_DEG): Box {
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const ring of outlines) {
    for (const [lon, lat] of ring) {
      west = Math.min(west, lon);
      east = Math.max(east, lon);
      south = Math.min(south, lat);
      north = Math.max(north, lat);
    }
  }
  return { west: west - margin, south: south - margin, east: east + margin, north: north + margin };
}

/**
 * An island's polygons without the islands far off it: the largest, and every
 * polygon within `gapDeg` of those already kept. A municipality can own an
 * island of its own out at sea (one owns three), which would otherwise be
 * baked into the mist and the box. Polygons are [outer ring, holes...].
 */
export function mainBody<P extends ReadonlyArray<ReadonlyArray<readonly [number, number]>>>(polygons: readonly P[], gapDeg = 0.01): P[] {
  if (polygons.length === 0) return [];
  const boxes = polygons.map((rings) => islandBox([rings[0]], 0));
  const area = (b: Box) => (b.east - b.west) * (b.north - b.south);
  let first = 0;
  boxes.forEach((b, i) => { if (area(b) > area(boxes[first])) first = i; });
  const kept = new Set([first]);
  const near = (a: Box, b: Box) => a.west - gapDeg <= b.east && b.west - gapDeg <= a.east && a.south - gapDeg <= b.north && b.south - gapDeg <= a.north;
  for (let grew = true; grew; ) {
    grew = false;
    boxes.forEach((b, i) => {
      if (kept.has(i)) return;
      for (const k of kept) {
        if (near(b, boxes[k])) {
          kept.add(i);
          grew = true;
          return;
        }
      }
    });
  }
  return polygons.filter((_, i) => kept.has(i));
}

// --- baking (build time) ------------------------------------------------------------

/** Rings of [lon, lat] filled even-odd into a mask of 0 and 255, a pixel in when its centre is. */
export function rasterize(
  polygons: ReadonlyArray<ReadonlyArray<ReadonlyArray<readonly [number, number]>>>,
  box: Box,
  size: { width: number; height: number },
): Uint8Array {
  const { width, height } = size;
  const mask = new Uint8Array(width * height);
  for (const rings of polygons) {
    const edges: [number, number, number, number][] = [];
    for (const ring of rings) {
      const pts = ring.map(([lon, lat]) => toCanvas(box, size, lon, lat));
      for (let i = 0; i < pts.length; i += 1) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        if (a[1] !== b[1]) edges.push([a[0], a[1], b[0], b[1]]);
      }
    }
    const row = new Uint8Array(width);
    for (let y = 0; y < height; y += 1) {
      const cy = y + 0.5;
      const xs: number[] = [];
      for (const [x0, y0, x1, y1] of edges) {
        if ((y0 <= cy && y1 > cy) || (y1 <= cy && y0 > cy)) xs.push(x0 + ((cy - y0) / (y1 - y0)) * (x1 - x0));
      }
      xs.sort((p, q) => p - q);
      row.fill(0);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const from = Math.max(0, Math.ceil(xs[i] - 0.5));
        const to = Math.min(width - 1, Math.floor(xs[i + 1] - 0.5));
        for (let x = from; x <= to; x += 1) row[x] = 1;
      }
      // Polygons of one island (its municipalities) meet: the union, each filled even-odd.
      for (let x = 0; x < width; x += 1) if (row[x]) mask[y * width + x] = 255;
    }
  }
  return mask;
}

/** A Gaussian blur of standard deviation `sigma` px, as three box blurs, values 0 to 1 out. */
export function blur(values: ArrayLike<number>, width: number, height: number, sigma: number): Float32Array {
  const a = Float32Array.from(values as ArrayLike<number>);
  if (sigma <= 0) return a;
  const r = Math.max(1, Math.round((Math.sqrt(1 + 4 * sigma * sigma) - 1) / 2));
  const b = new Float32Array(a.length);
  for (let pass = 0; pass < 3; pass += 1) {
    boxPass(a, b, width, height, r, true);
    boxPass(b, a, width, height, r, false);
  }
  return a;
  function boxPass(src: Float32Array, dst: Float32Array, w: number, h: number, rad: number, horizontal: boolean) {
    const lines = horizontal ? h : w;
    const len = horizontal ? w : h;
    const at = (line: number, i: number) => (horizontal ? line * w + i : i * w + line);
    const span = 2 * rad + 1;
    for (let line = 0; line < lines; line += 1) {
      let sum = 0;
      // Outside the canvas counts as empty.
      for (let i = -rad; i <= rad; i += 1) if (i >= 0 && i < len) sum += src[at(line, i)];
      for (let i = 0; i < len; i += 1) {
        dst[at(line, i)] = sum / span;
        const out = i - rad;
        const inn = i + rad + 1;
        if (out >= 0) sum -= src[at(line, out)];
        if (inn < len) sum += src[at(line, inn)];
      }
    }
  }
}

/** A repeatable random stream (Park and Miller), for the same mist on every build. */
function stream(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Value noise in five octaves, warped, as the approved prototype drew it. */
export function mistNoise(width: number, height: number, scalePx: number, seed = 7): Float32Array {
  const rnd = stream(seed);
  const grids = [0, 1, 2, 3, 4].map(() => Float32Array.from({ length: 256 * 256 }, rnd));
  const sm = (t: number) => t * t * (3 - 2 * t);
  const vn = (g: Float32Array, x: number, y: number) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const u = sm(x - i);
    const v = sm(y - j);
    const a = g[(j & 255) * 256 + (i & 255)];
    const b = g[(j & 255) * 256 + ((i + 1) & 255)];
    const c = g[((j + 1) & 255) * 256 + (i & 255)];
    const d = g[((j + 1) & 255) * 256 + ((i + 1) & 255)];
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  };
  const fbm = (x0: number, y0: number) => {
    let x = x0;
    let y = y0;
    let s = 0;
    let amp = 0.5;
    let total = 0;
    for (let o = 0; o < 5; o += 1) {
      s += amp * vn(grids[o], x, y);
      total += amp;
      amp *= 0.52;
      x *= 2;
      y *= 2;
    }
    return s / total;
  };
  const out = new Float32Array(width * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const u = x / scalePx;
      const v = y / scalePx;
      out[y * width + x] = fbm(u + 1.6 * fbm(u * 0.7 + 9, v * 0.7), v + 1.6 * fbm(u * 0.7, v * 0.7 + 5));
    }
  }
  return out;
}

const MIST_DARK = [104, 124, 150];
/** `trip-mist` in the design system. */
export const MIST_LIGHT = [0xec, 0xf4, 0xfa];
/** `trip-sea-shallow`. */
export const SHALLOW = [0x22, 0x7e, 0xb0];

/**
 * The three textures, RGBA, from the island's mask and its elevation (metres,
 * per pixel; 0 at sea). Sizes in pixels at `MIST_M_PER_PX`: the prototype's
 * blurs and noise were drawn at about that scale, so they keep their size.
 */
export function bakeMist(input: { land: Uint8Array; elevation: Float32Array; width: number; height: number; seed?: number }): {
  mist: Uint8ClampedArray;
  coast: Uint8ClampedArray;
  land: Uint8ClampedArray;
} {
  const { land, elevation, width, height } = input;
  const n = width * height;
  const land01 = Float32Array.from(land, (v) => v / 255);
  const near = blur(land01, width, height, 10);
  const noise = mistNoise(width, height, 62, input.seed ?? 7);
  const mist = new Uint8ClampedArray(n * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x;
      const nz = noise[i];
      const e = noise[Math.min(height - 1, y + 5) * width + Math.min(width - 1, x + 4)] - noise[Math.max(0, y - 5) * width + Math.max(0, x - 4)];
      const hi = clamp01((elevation[i] - PEAK_FROM_M) / PEAK_FADE_M);
      let f = near[i] * 1.45 + (nz - 0.5) * 3.6 - 0.3 - hi * (1.0 + 0.7 * nz);
      f = clamp01(f);
      f = f * f * (3 - 2 * f) * Math.min(1, near[i] * 5);
      const t = clamp01(0.62 + (nz - 0.5) * 1.5 - e * 2.6);
      mist[i * 4] = MIST_DARK[0] + t * (MIST_LIGHT[0] - MIST_DARK[0]);
      mist[i * 4 + 1] = MIST_DARK[1] + t * (MIST_LIGHT[1] - MIST_DARK[1]);
      mist[i * 4 + 2] = MIST_DARK[2] + t * (MIST_LIGHT[2] - MIST_DARK[2]);
      mist[i * 4 + 3] = 255 * 0.84 * f;
    }
  }
  const wide = blur(land01, width, height, 26);
  const narrow = blur(land01, width, height, 9);
  const edge = blur(land01, width, height, 1);
  const coast = new Uint8ClampedArray(n * 4);
  const shape = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i += 1) {
    const a = (1 - (1 - 0.95 * wide[i]) * (1 - 0.8 * narrow[i])) * (1 - edge[i]);
    coast[i * 4] = SHALLOW[0];
    coast[i * 4 + 1] = SHALLOW[1];
    coast[i * 4 + 2] = SHALLOW[2];
    coast[i * 4 + 3] = 255 * clamp01(a);
    shape[i * 4] = 255;
    shape[i * 4 + 1] = 255;
    shape[i * 4 + 2] = 255;
    shape[i * 4 + 3] = land[i];
  }
  return { mist, coast, land: shape };
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
