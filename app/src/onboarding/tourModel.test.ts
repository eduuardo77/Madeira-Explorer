/**
 * The first-run tutorial's pages (T-320, D-113).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { APP_NAME } from '../brand.ts';
import { tourModel, type TourInput } from './tourModel.ts';

const DAY = 86_400_000;
// The founder window ends at midnight UTC on 22 Feb, the launch price on 1 Mar.
const FOUNDER_END = Date.UTC(2027, 1, 22);
const LAUNCH_END = Date.UTC(2027, 2, 1);

function input(overrides: Partial<TourInput> = {}): TourInput {
  return {
    language: 'pt',
    placeCount: 84,
    freeCount: 5,
    founderOpen: true,
    founderEndMs: FOUNDER_END,
    launchPriceEndMs: LAUNCH_END,
    nowMs: Date.UTC(2026, 11, 1),
    ...overrides,
  };
}

test('D-113: three pages always, the counts from what comes in, not from the words', () => {
  const model = tourModel(input({ founderOpen: false }));
  assert.deepEqual(
    model.pages.map((page) => page.kind),
    ['roads', 'stamp', 'passport']
  );
  assert.equal(model.pages[1].line, 'Chega a um dos 84 sítios e o carimbo aparece sozinho.');
  assert.equal(
    model.pages[2].line,
    'Os primeiros 5 carimbos são teus de graça. Os outros ficam à tua espera, já ganhos, até os desbloqueares.'
  );
  assert.equal(tourModel(input({ placeCount: 90, founderOpen: false })).pages[1].line.includes('90'), true);
});

test('D-113: the founder page while its window is open, in the unlock sheet\'s own words, with no price', () => {
  const founder = tourModel(input()).pages[3];
  assert.equal(founder.kind, 'founder');
  assert.equal(founder.title, 'Carimbo de fundador, só até 21 de fevereiro');
  assert.equal(founder.line, 'Para quem desbloqueia nos primeiros três meses. Depois, nunca mais.');
  assert.equal(founder.note, 'Preço de lançamento até 28 de fevereiro. Depois, o dobro.');
  for (const page of tourModel(input()).pages) {
    assert.ok(!/€|\$|£/.test(`${page.title} ${page.line} ${page.note ?? ''}`), `no price on ${page.kind}`);
  }
});

test('D-113: what has ended is not shown', () => {
  // Between the two ends: the founder page is gone, the tutorial is three pages.
  assert.equal(tourModel(input({ nowMs: FOUNDER_END + DAY })).pages.length, 3);
  // The founder window open, the launch price over (dates set apart by content).
  const late = tourModel(input({ launchPriceEndMs: Date.UTC(2026, 10, 1) })).pages[3];
  assert.equal(late.note, null);
  // No window set (a testing build): never promised.
  assert.equal(tourModel(input({ founderOpen: false })).pages.length, 3);
  assert.equal(tourModel(input({ founderEndMs: null })).pages.length, 3);
});

test('D-113: every page in three languages, the position said for the screen reader', () => {
  for (const language of ['en', 'pt', 'de'] as const) {
    const model = tourModel(input({ language }));
    assert.equal(model.pages.length, 4);
    for (const page of model.pages) {
      assert.ok(page.title.length > 0 && page.line.length > 0, `${language} ${page.kind}`);
      assert.ok(!page.line.includes('{'), `${language} ${page.kind}: a value left unfilled`);
    }
    assert.ok(model.skip && model.next && model.done);
  }
  assert.equal(tourModel(input({ language: 'en' })).position(2), 'Page 2 of 4');
  assert.equal(tourModel(input({ language: 'en' })).pages[0].line, `Walk or drive wherever you like. ${APP_NAME} draws where you have been.`);
});
