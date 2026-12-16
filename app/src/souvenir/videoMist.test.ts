/**
 * Tests for the trip video's mist (T-369).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { bakeMist, blur, canvasSize, clearedBetween, drapePieces, islandBox, latOfRow, mainBody, metresToPx, rasterize, toCanvas } from './videoMist.ts';

const BOX = { west: -17.36, south: 32.55, east: -16.57, north: 32.95 };

test('the canvas keeps the ground\'s proportions, y in Mercator', () => {
  const size = canvasSize(BOX);
  assert.ok(size.width > 1_200 && size.width < 1_500, `${size.width}`);
  assert.ok(size.height / size.width > 0.55 && size.height / size.width < 0.65);
  assert.deepEqual(toCanvas(BOX, size, BOX.west, BOX.north), [0, 0]);
  const [x, y] = toCanvas(BOX, size, BOX.east, BOX.south);
  assert.ok(Math.abs(x - size.width) < 1e-9 && Math.abs(y - size.height) < 1e-9);
  assert.ok(Math.abs(latOfRow(BOX, size, toCanvas(BOX, size, -17, 32.7)[1]) - 32.7) < 1e-9);
  assert.ok(Math.abs(metresToPx(BOX, size, 56) - 1) < 0.05);
});

test('drapePieces: cut at a tile edge, each piece inside one tile, together the whole canvas', () => {
  const size = canvasSize(BOX);
  const pieces = drapePieces(BOX, size);
  // This box crosses the zoom-6 edge at -16.875, and no edge before it.
  assert.equal(pieces.length, 2);
  assert.ok(Math.abs(pieces[0].east + 16.875) < 0.001);
  assert.equal(pieces.reduce((sum, p) => sum + (p.x1 - p.x0) * (p.y1 - p.y0), 0), size.width * size.height);
  for (const p of pieces) {
    const z = 6;
    const tx = (lon: number) => ((lon + 180) / 360) * 2 ** z;
    assert.equal(Math.floor(tx(p.west)), Math.floor(tx(p.east) - 1e-9));
  }
  // A small box inside one tile at every zoom up to where it crosses: still covered.
  const small = { west: 10.01, south: 40.01, east: 10.02, north: 40.02 };
  const s = canvasSize(small);
  assert.equal(drapePieces(small, s).reduce((sum, p) => sum + (p.x1 - p.x0) * (p.y1 - p.y0), 0), s.width * s.height);
});

test('clearedBetween: the road the pen reached in between, as the renderer switches it on', () => {
  const strokes = [{ c: [[0, 0], [100, 0], [200, 0], [300, 0]] as [number, number][], t: [10, 20, 30, 40] }];
  assert.deepEqual(clearedBetween(strokes, 15, 30), [[[0, 0], [0.001, 0], [0.002, 0]]]);
  assert.deepEqual(clearedBetween(strokes, 40, 50), []);
  assert.deepEqual(clearedBetween(strokes, -Infinity, 40).flat().length, 4);
});

test('rasterize: a square fills its pixels, a hole stays empty', () => {
  const box = { west: 0, south: 0, east: 1, north: 1 };
  const size = { width: 10, height: 10 };
  const mask = rasterize([[[[0.2, 0.2], [0.8, 0.2], [0.8, 0.8], [0.2, 0.8]], [[0.4, 0.4], [0.6, 0.4], [0.6, 0.6], [0.4, 0.6]]]], box, size);
  const at = (lon: number, lat: number) => { const [x, y] = toCanvas(box, size, lon, lat); return mask[Math.floor(y) * 10 + Math.floor(x)]; };
  assert.equal(at(0.3, 0.3), 255);
  assert.equal(at(0.5, 0.5), 0);
  assert.equal(at(0.05, 0.05), 0);
});

test('blur keeps the total, spreads it, and stays inside 0 to 1', () => {
  const v = new Float32Array(41 * 41);
  v[20 * 41 + 20] = 1;
  const b = blur(v, 41, 41, 3);
  const sum = b.reduce((a, x) => a + x, 0);
  assert.ok(Math.abs(sum - 1) < 1e-4);
  assert.ok(b[20 * 41 + 20] < 0.1 && b[20 * 41 + 23] > 0);
});

test('bakeMist: thick inland, none out at sea, the high peaks above it', () => {
  const width = 200;
  const height = 120;
  const box = { west: 0, south: 0, east: 2, north: 1.2 };
  const land = rasterize([[[[0.3, 0.2], [1.7, 0.2], [1.7, 1.0], [0.3, 1.0]]]], box, { width, height });
  const elevation = new Float32Array(width * height);
  // A peak at the middle-right, 1,700 m.
  for (let y = 50; y < 70; y += 1) for (let x = 130; x < 150; x += 1) elevation[y * width + x] = 1_700;
  const { mist, coast, land: shape } = bakeMist({ land, elevation, width, height });
  const a = (img: Uint8ClampedArray, x: number, y: number) => img[(y * width + x) * 4 + 3];
  const sea = a(mist, 3, 3);
  assert.equal(sea, 0);
  // Inland, away from the peak: mostly mist.
  let inland = 0;
  for (let x = 50; x < 90; x += 1) inland += a(mist, x, 60);
  assert.ok(inland / 40 > 100, `inland ${inland / 40}`);
  let peak = 0;
  for (let x = 134; x < 146; x += 1) peak += a(mist, x, 60);
  assert.ok(peak / 12 < inland / 40 / 3, `peak ${peak / 12}`);
  // The coast's light is at sea beside the shore, not on the land.
  assert.ok(a(coast, 28, 60) > a(coast, 100, 60));
  assert.equal(a(shape, 100, 60), 255);
  assert.equal(a(shape, 3, 3), 0);
});

test('islandBox: the outlines with a margin', () => {
  assert.deepEqual(islandBox([[[1, 2], [3, 4]]], 0.5), { west: 0.5, south: 1.5, east: 3.5, north: 4.5 });
});

test('mainBody: the island and what touches it, not an island far out that a municipality owns', () => {
  const square = (x: number, y: number, s: number) => [[[x, y], [x + s, y], [x + s, y + s], [x, y + s]]] as [number, number][][];
  const main = square(0, 0, 1);
  const neighbour = square(1, 0, 0.5);
  const islet = square(1.505, 0.1, 0.01);
  const far = square(3, 3, 0.4);
  assert.deepEqual(mainBody([far, main, neighbour, islet]), [main, neighbour, islet]);
});
