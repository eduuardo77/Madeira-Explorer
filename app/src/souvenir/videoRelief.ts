/**
 * Which side the trip video must look from to see the road (T-377).
 *
 * The camera knew where the road was and not how high the ground stood round
 * it: a levada on the north face of the mountains, seen from the south, was
 * more than half behind them (the lead, 23 Dec 2026: "the line was behind some
 * mountains"). The island's heights travel with the app as a coarse grid
 * (`tools/bake-mist.mjs`, `content/mist/<island>-heights.json`), and from each
 * road point the line of sight to the camera is walked over it.
 *
 * About 150 m apart: 130 KB for Madeira, and within 10 points in 100 of the
 * finest relief on its 18 levadas. At 200 m the ridges in front of the Levada
 * do Furado were gone. Rays are taken as parallel; the camera is far.
 *
 * Pure: a grid and points in, shares out.
 */

/** Heights over the island, rows from the south, a byte each, `stepM` metres to one, in base64. */
export type ReliefFile = { west: number; south: number; east: number; north: number; width: number; height: number; stepM: number; heights: string };
export type Relief = Omit<ReliefFile, 'heights'> & { heights: Uint8Array; highestM: number };

/** How far the renderer raises the relief (`renderer.js` EXAGGERATION; a test holds them equal). */
export const EXAGGERATION = 1.8;
/** A road point counts as seen from this far over the ground, metres: the grid is coarser than a road's cutting. */
const EYE_M = 10;
const M_PER_DEG = 111_320;

export function decodeRelief(file: ReliefFile): Relief {
  const heights = bytesOf(file.heights);
  if (heights.length !== file.width * file.height) throw new Error(`relief: ${heights.length} heights for ${file.width} x ${file.height}`);
  return { ...file, heights, highestM: heights.reduce((a, b) => Math.max(a, b), 0) * file.stepM };
}

/** Metres over the sea, between the grid's points; 0 off the grid. */
export function heightAt(relief: Relief, lon: number, lat: number): number {
  const x = ((lon - relief.west) / (relief.east - relief.west)) * (relief.width - 1);
  const y = ((lat - relief.south) / (relief.north - relief.south)) * (relief.height - 1);
  const i = Math.floor(x);
  const j = Math.floor(y);
  if (i < 0 || j < 0 || i >= relief.width - 1 || j >= relief.height - 1) return 0;
  const u = x - i;
  const v = y - j;
  const at = j * relief.width + i;
  const h = relief.heights;
  return relief.stepM * ((h[at] * (1 - u) + h[at + 1] * u) * (1 - v) + (h[at + relief.width] * (1 - u) + h[at + relief.width + 1] * u) * v);
}

/** The share of the points, 0 to 1, no ground hides from a camera facing `bearingDeg`, tilted `pitchDeg`. */
export function shareSeen(relief: Relief, points: ReadonlyArray<readonly [number, number]>, bearingDeg: number, pitchDeg: number): number {
  if (points.length === 0) return 1;
  // Back along the way the camera faces, up toward it.
  const back = ((bearingDeg + 180) * Math.PI) / 180;
  const rise = Math.tan(((90 - pitchDeg) * Math.PI) / 180) / EXAGGERATION;
  const stepM = ((relief.north - relief.south) / (relief.height - 1)) * M_PER_DEG * 0.75;
  let seen = 0;
  for (const [lon, lat] of points) {
    const dLon = (Math.sin(back) * stepM) / (M_PER_DEG * Math.cos((lat * Math.PI) / 180));
    const dLat = (Math.cos(back) * stepM) / M_PER_DEG;
    const eye = heightAt(relief, lon, lat) + EYE_M;
    let clear = true;
    for (let k = 1; clear; k += 1) {
      const sight = eye + k * stepM * rise;
      if (sight > relief.highestM) break;
      clear = heightAt(relief, lon + k * dLon, lat + k * dLat) <= sight;
    }
    if (clear) seen += 1;
  }
  return seen / points.length;
}

/** `shareSeen` all the way round, every `SIDE_STEP_DEG`, from facing north. */
export function sharesRound(relief: Relief, points: ReadonlyArray<readonly [number, number]>, pitchDeg: number): number[] {
  return Array.from({ length: 360 / SIDE_STEP_DEG }, (_, i) => shareSeen(relief, points, i * SIDE_STEP_DEG, pitchDeg));
}
export const SIDE_STEP_DEG = 15;

/** The share seen facing `bearingDeg` (any turn of it), between the directions tried. */
export function shareToward(shares: readonly number[], bearingDeg: number): number {
  const x = ((((bearingDeg % 360) + 360) % 360) / 360) * shares.length;
  const i = Math.floor(x);
  return shares[i % shares.length] * (1 - (x - i)) + shares[(i + 1) % shares.length] * (x - i);
}

/** The direction to face that shows most, averaged over 60 degrees: the camera never stays on one. */
export function clearestSide(shares: readonly number[]): number {
  const n = shares.length;
  const wide = shares.map((_, i) => [-2, -1, 0, 1, 2].reduce((sum, d) => sum + shares[(i + d + n) % n], 0));
  return wide.indexOf(Math.max(...wide)) * (360 / n);
}

/** Base64 to bytes; Hermes' own `atob` is not on every version the app may run. */
function bytesOf(text: string): Uint8Array {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = text.replace(/=+$/, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let bits = 0;
  let held = 0;
  let at = 0;
  for (let i = 0; i < clean.length; i += 1) {
    held = ((held << 6) | letters.indexOf(clean[i])) & 0xffff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[at] = (held >> bits) & 0xff;
      at += 1;
    }
  }
  return out;
}
