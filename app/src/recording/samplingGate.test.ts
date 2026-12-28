/**
 * `samplingGate` is names over the one recorder (E3): each must reach its own
 * method with its arguments in order. `raiseProfile` and `lowerProfile` swapped
 * would put a moving phone to sleep. What they decide: `recorderCore.test.ts`.
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { phone, resetPhone } from './fakePhone.ts';

const gate = await import('./samplingGate.ts');

test('each name reaches its own method on the recorder, arguments in order', async () => {
  resetPhone({ profile: 'driving', launchProfile: 'walking' });
  await gate.applySamplingGate(1000, 2000);
  await gate.raiseProfile('driving', 'in a car');
  await gate.lowerProfile('still');
  assert.equal(await gate.settleLaunchProfile(3000), 'walking');
  assert.equal(await gate.getCurrentSamplingProfile(), 'driving');
  assert.deepEqual(phone.calls, [
    'applySamplingGate 1000 2000',
    'raiseProfile driving in a car',
    'lowerProfile still',
    'settleLaunchProfile number',
  ]);
});

test('the wall clock is now when the caller gives only the batch\'s time', async () => {
  resetPhone();
  const before = Date.now();
  await gate.applySamplingGate(1000);
  const [, batch, wall] = phone.calls[0].split(' ').map(Number);
  assert.equal(batch, 1000);
  assert.ok(wall >= before && wall <= Date.now());
});
