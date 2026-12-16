/**
 * The trip video's file name carries no dates (T-369, D-119).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { APP_NAME } from '../brand.ts';
import { videoFileName } from './videoFileName.ts';

test('the app and the destination, nothing that says when', () => {
  assert.equal(videoFileName('Madeira'), `${APP_NAME} Madeira.mp4`);
  assert.equal(videoFileName(''), `${APP_NAME}.mp4`);
  assert.doesNotMatch(videoFileName('Madeira').replace(/\.mp4$/, ''), /\d/);
  assert.equal(videoFileName('A/B: C'), `${APP_NAME} AB C.mp4`);
});
