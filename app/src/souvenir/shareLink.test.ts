/**
 * Tests for the caption a shared trip carries (T-359).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { APP_NAME } from '../brand.ts';
import { LANGUAGES } from '../i18n/languages.ts';
import { SITE_URL, shareMessage } from './shareLink.ts';

test('the link is the plain site, no tags (the lead, 9 Dec)', () => {
  assert.equal(SITE_URL, 'https://bruma.lol');
});

test('every language names the app and ends with the link, and no placeholder is left', () => {
  for (const language of LANGUAGES) {
    const message = shareMessage(language);
    assert.ok(message.includes(APP_NAME), `${language}: ${message}`);
    assert.ok(message.endsWith(SITE_URL), `${language}: ${message}`);
    assert.ok(!/[{}]/.test(message), `${language}: ${message}`);
    assert.ok(!/[–—]/.test(message), `${language}: a dash in ${message}`);
  }
  assert.equal(shareMessage('pt'), `Feito com o ${APP_NAME}: https://bruma.lol`);
  assert.equal(shareMessage('en'), `Made with ${APP_NAME}: https://bruma.lol`);
  assert.equal(shareMessage('de'), `Erstellt mit ${APP_NAME}: https://bruma.lol`);
});
