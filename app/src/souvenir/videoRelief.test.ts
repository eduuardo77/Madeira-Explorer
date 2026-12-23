/**
 * Tests for the sight lines that choose the trip video's side (T-377).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { clearestSide, decodeRelief, EXAGGERATION, heightAt, shareSeen, sharesRound, shareToward, type ReliefFile } from './videoRelief.ts';

const root = new URL('../../../', import.meta.url);
const read = (p: string) => readFileSync(new URL(p, root), 'utf8');
const shipped = (id: string) => decodeRelief(JSON.parse(read(`content/mist/${id}-heights.json`)) as ReliefFile);

test('the shipped heights decode, one per grid point, and reach the island\'s top', () => {
  assert.ok(shipped('ilha-da-madeira').highestM > 1700 && shipped('ilha-da-madeira').highestM < 1900);
  assert.ok(shipped('porto-santo').highestM > 400 && shipped('porto-santo').highestM < 560);
  assert.throws(() => decodeRelief({ west: 0, south: 0, east: 1, north: 1, width: 3, height: 3, stepM: 8, heights: 'AAAA' }));
});

test('the relief is raised as the renderer raises it', () => {
  const said = /const EXAGGERATION = ([\d.]+);/.exec(read('app/modules/video-export/android/src/main/assets/video3d/renderer.js'));
  assert.equal(Number(said![1]), EXAGGERATION);
});

test('a wall hides the road from its own side only; off the grid is sea', () => {
  // Flat, with a 1,600 m wall along the row just north of the middle.
  const [width, height] = [61, 61];
  const heights = new Uint8Array(width * height);
  for (let i = 0; i < width; i += 1) heights[33 * width + i] = 200;
  const relief = { west: 0, south: 0, east: 0.1, north: 0.1, width, height, stepM: 8, heights, highestM: 1600 };
  const road: [number, number][] = [[0.045, 0.05], [0.05, 0.05], [0.055, 0.05]];
  // Facing south, the camera stands north, behind the wall.
  assert.equal(shareSeen(relief, road, 180, 56), 0);
  assert.equal(shareSeen(relief, road, 0, 56), 1);
  const shares = sharesRound(relief, road, 56);
  assert.ok(Math.cos((clearestSide(shares) * Math.PI) / 180) > 0.5);
  assert.equal(shareToward(shares, -360), shares[0]);
  assert.equal(heightAt(relief, 5, 5), 0);
});

test('the Levada do Furado, on a north face, is seen from the north and mostly hidden from the south (the lead, 23 Dec)', () => {
  const levadas = JSON.parse(read('content/levadas.json')) as { features: { properties: { placeId: string }; geometry: { type: string; coordinates: [number, number][][] } }[] };
  const furado = levadas.features.find((f) => f.properties.placeId === 'levada-do-furado')!;
  const shares = sharesRound(shipped('ilha-da-madeira'), furado.geometry.coordinates.flat(), 56);
  assert.ok(shareToward(shares, 180) > 0.9, `from the north ${shareToward(shares, 180)}`);
  assert.ok(shareToward(shares, 0) < 0.6, `from the south ${shareToward(shares, 0)}`);
});
