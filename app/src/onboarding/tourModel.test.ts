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
// The founder window ends at midnight UTC on 22 Feb.
const FOUNDER_END = Date.UTC(2027, 1, 22);

function input(overrides: Partial<TourInput> = {}): TourInput {
  return {
    language: 'pt',
    placeCount: 84,
    freeCount: 5,
    founderOpen: true,
    founderEndMs: FOUNDER_END,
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
  assert.equal(model.pages[1].title, '84 lugares que valem a viagem');
  assert.equal(
    model.pages[2].line,
    'Enche-o à medida que passeias. Os primeiros 5 carimbos são grátis, os outros ficam à tua espera, já ganhos, até os desbloqueares.'
  );
  assert.equal(tourModel(input({ placeCount: 90, founderOpen: false })).pages[1].title.includes('90'), true);
});

test('D-113: the founder page while its window is open, in the unlock sheet\'s own words, with no price', () => {
  const founder = tourModel(input()).pages[3];
  assert.equal(founder.kind, 'founder');
  assert.equal(founder.title, 'Carimbo de fundador, só até 21 de fevereiro');
  assert.equal(founder.line, 'Para quem desbloqueia nos primeiros três meses. Depois, nunca mais.');
  for (const page of tourModel(input()).pages) {
    const words = `${page.title} ${page.line}`;
    assert.ok(!/€|\$|£/.test(words), `no price on ${page.kind}`);
    // One date: the launch price stays on the unlock sheet (T-345).
    assert.ok(!/lançamento|dobro/.test(words), `no launch price on ${page.kind}`);
  }
});

test('T-345: the first run splits it, the tutorial after the welcome and the founder page after Ready', () => {
  const tutorial = tourModel(input({ part: 'tutorial' }));
  assert.deepEqual(tutorial.pages.map((page) => page.kind), ['roads', 'stamp', 'passport']);
  assert.equal(tutorial.done, 'Continuar');
  const founder = tourModel(input({ part: 'founder' }));
  assert.deepEqual(founder.pages.map((page) => page.kind), ['founder']);
  assert.equal(founder.done, 'Ver o meu mapa');
  // Its window over: nothing to end on.
  assert.equal(tourModel(input({ part: 'founder', nowMs: FOUNDER_END + DAY })).pages.length, 0);
  // Settings still has all four.
  assert.equal(tourModel(input()).pages.length, 4);
});

test('D-113: what has ended is not shown', () => {
  // Between the two ends: the founder page is gone, the tutorial is three pages.
  assert.equal(tourModel(input({ nowMs: FOUNDER_END + DAY })).pages.length, 3);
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
      assert.ok(!`${page.title} ${page.line}`.includes('{'), `${language} ${page.kind}: a value left unfilled`);
    }
    assert.ok(model.skip && model.next && model.done);
  }
  assert.equal(tourModel(input({ language: 'en' })).position(2), 'Page 2 of 4');
  assert.equal(tourModel(input({ language: 'en' })).pages[0].line, `Walk or drive, nothing to press. Every road you travel lights up, and ${APP_NAME} keeps it.`);
});
