/**
 * Tests for the caption a shared trip carries (T-359).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { APP_NAME } from '../brand.ts';
import { LANGUAGES } from '../i18n/languages.ts';
import { shareLink, shareMessage } from './shareLink.ts';

test('the picture and the video are counted apart, both from the app', () => {
  assert.equal(shareLink('share'), 'https://bruma.lol/get?p=share&m=app');
  assert.equal(shareLink('share-video'), 'https://bruma.lol/get?p=share-video&m=app');
});

test('the tags survive the get page clean() (lower case, letters, digits, dashes)', () => {
  for (const source of ['share', 'share-video'] as const) {
    const p = new URL(shareLink(source)).searchParams.get('p') ?? '';
    assert.match(p, /^[a-z0-9-]{1,40}$/);
  }
});

test('every language names the app and carries the link, and no placeholder is left', () => {
  for (const language of LANGUAGES) {
    for (const source of ['share', 'share-video'] as const) {
      const message = shareMessage(source, language);
      assert.ok(message.includes(APP_NAME), `${language}: ${message}`);
      assert.ok(message.endsWith(shareLink(source)), `${language}: ${message}`);
      assert.ok(!/[{}]/.test(message), `${language}: ${message}`);
      assert.ok(!/[–—]/.test(message), `${language}: a dash in ${message}`);
    }
  }
  assert.equal(shareMessage('share', 'pt'), `Feito com o ${APP_NAME}: https://bruma.lol/get?p=share&m=app`);
});
