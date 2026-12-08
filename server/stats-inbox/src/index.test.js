// node --test server/stats-inbox/src/index.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { validate } from './index.js';

const good = {
  v: 1, app: '1.0.2', month: '2026-12', days: 5, litKm: 142.3, stamps: 3,
  byCategory: { viewpoint: 1, levada: 2, village: 0, beach: 0, landmark: 0 },
};

test('the promised shape is accepted', () => {
  assert.deepEqual(validate(good), good);
});

test('any extra key is refused, at the top or in the categories', () => {
  assert.equal(validate({ ...good, lat: 32.7 }), null);
  assert.equal(validate({ ...good, byCategory: { ...good.byCategory, home: 1 } }), null);
});

test('a finer date, a bad count or a mismatched total is refused', () => {
  assert.equal(validate({ ...good, month: '2026-12-08' }), null);
  assert.equal(validate({ ...good, days: -1 }), null);
  assert.equal(validate({ ...good, stamps: 4 }), null);
  assert.equal(validate({ ...good, app: '<script>' }), null);
});
