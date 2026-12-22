import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { bottomClearance } from './bottomClearance.ts';

test('three-button navigation lifts a control clear of the buttons (T-376)', () => {
  assert.equal(bottomClearance(32, 48), 56);
});

test('the gesture line and no bar leave the 32 dp design as it was', () => {
  assert.equal(bottomClearance(32, 24), 32);
  assert.equal(bottomClearance(32, 0), 32);
});

test('a control designed higher than the bar does not move', () => {
  assert.equal(bottomClearance(64, 48), 64);
});

test('no screen pins its foot to a fixed distance again', () => {
  const src = join(import.meta.dirname, '..');
  const offenders = readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.tsx'))
    .filter((file) => /^\s+bottom: (spacing\.|CARD_BOTTOM)/m.test(readFileSync(join(src, file), 'utf8')));
  assert.deepEqual(offenders, []);
});
