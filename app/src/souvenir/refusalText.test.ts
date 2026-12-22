/**
 * Tests for which sentence a refusal is told in (T-275, T-373).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { STRINGS } from '../i18n/strings.ts';
import { REFUSAL_KEYS, refusalKey } from './refusalText.ts';

test('a day hidden whole is told about the day, a trip about the trip', () => {
  assert.equal(refusalKey('ends', true), 'share.refusal.ends.day');
  assert.equal(refusalKey('ends', false), 'share.refusal.ends');
  assert.match(STRINGS['share.refusal.ends.day'].pt, /este dia/);
  assert.match(STRINGS['share.refusal.ends.day'].en, /this day/);
  assert.match(STRINGS['share.refusal.ends.day'].de, /dieser Tag/);
});

test('every other refusal reads the same for a day and a trip', () => {
  for (const refusal of ['nothing', 'withheld', 'hidden', 'unavailable', 'failed'] as const) {
    assert.equal(refusalKey(refusal, true), REFUSAL_KEYS[refusal]);
    assert.equal(refusalKey(refusal, false), REFUSAL_KEYS[refusal]);
  }
});
