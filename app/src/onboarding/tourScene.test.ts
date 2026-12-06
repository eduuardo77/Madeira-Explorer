/**
 * The tutorial's scene (T-347).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { parseRegionPack } from '../content/regionPack.ts';
import { LANDING_ROOM, onScreen, parseTourPack, tourScene, type LonLat } from './tourScene.ts';

const read = (name: string) => JSON.parse(readFileSync(new URL(`../../../content/${name}`, import.meta.url), 'utf8'));
const regions = parseRegionPack(read('regions.json')).regions;
const pack = parseTourPack(read('tour.json'));
const content = read('pois.json') as { places: Array<{ id: string; geofences: Array<{ lat: number; lon: number }> }> };
const places = new Map<string, LonLat>(content.places.map((p) => [p.id, [p.geofences[0].lon, p.geofences[0].lat]]));

const W = 360;
const H = 330;
const scene = () => {
  const s = tourScene({ regions, pack: pack!, places, width: W, height: H });
  assert.ok(s !== null);
  return s;
};

test('T-347: tour.json parses, and every place it names is in the pack', () => {
  assert.ok(pack !== null);
  assert.equal(pack.landing.length, 3);
  for (const id of [...pack.landing, ...pack.passport, ...pack.waiting]) assert.ok(places.has(id), id);
  // Collected and waiting fill the passport's nine slots, no more.
  assert.equal(pack.landing.length + pack.passport.length + pack.waiting.length, 9);
});

test('T-347: anything not shaped as tour.json is refused, so the plain pages stay', () => {
  for (const raw of [null, 3, {}, { landing: [], passport: [], waiting: [], route: [] }, { landing: ['a'], passport: [], waiting: [], route: [[[1, 'x']]] }]) {
    assert.equal(parseTourPack(raw), null);
  }
  assert.equal(tourScene({ regions, pack: { ...pack!, landing: ['nowhere'] }, places, width: W, height: H }), null);
  assert.equal(tourScene({ regions: [], pack: pack!, places, width: W, height: H }), null);
});

test('T-347: the roads draw in order, their shares adding to the whole', () => {
  const { runs } = scene();
  assert.ok(runs.length > 5);
  assert.equal(runs[0].from, 0);
  assert.ok(Math.abs(runs[runs.length - 1].to - 1) < 1e-9);
  for (let i = 1; i < runs.length; i++) assert.ok(Math.abs(runs[i].from - runs[i - 1].to) < 1e-12);
  for (const run of runs) assert.ok(run.length > 0 && !run.d.includes('NaN'));
});

test('T-347: page 1 shows the whole island and its places inside the scene', () => {
  const s = scene();
  for (const p of [...s.landing, ...s.passport]) {
    const [x, y] = onScreen(s.cameras[0], W, H, p.x, p.y);
    assert.ok(x > 0 && x < W && y > 0 && y < H, `${p.id} at ${x},${y}`);
  }
});

test('T-347: page 2 is closer, and keeps room above each landing place for its stamp', () => {
  const s = scene();
  assert.ok(s.cameras[1].scale > 1.3, `zoom ${s.cameras[1].scale}`);
  for (const p of s.landing) {
    const [x, y] = onScreen(s.cameras[1], W, H, p.x, p.y);
    assert.ok(x >= LANDING_ROOM.x - 1 && x <= W - LANDING_ROOM.x + 1, `${p.id} x ${x}`);
    assert.ok(y >= LANDING_ROOM.top - 1 && y <= H - LANDING_ROOM.bottom + 1, `${p.id} y ${y}`);
  }
});

test('T-347: page 3 raises the island above the passport page, its nine slots inside it', () => {
  const s = scene();
  const [, islandTop] = onScreen(s.cameras[2], W, H, W / 2, 0);
  assert.ok(s.cameras[2].scale < 0.7);
  assert.ok(s.card.y > 20 && s.card.y + s.card.height <= H);
  assert.equal(s.slots.length, 9);
  for (const slot of s.slots) {
    assert.ok(slot.x - s.slotStamp / 2 >= s.card.x && slot.x + s.slotStamp / 2 <= s.card.x + s.card.width, `slot x ${slot.x}`);
    assert.ok(slot.y - s.slotStamp / 2 >= s.card.y && slot.y + s.slotStamp / 2 <= s.card.y + s.card.height, `slot y ${slot.y}`);
  }
  assert.ok(s.slotStamp >= 56, `stamps ${s.slotStamp} big enough to read`);
  assert.ok(islandTop < s.card.y);
});
