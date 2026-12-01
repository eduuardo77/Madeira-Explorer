/**
 * What the unlock sheet says and offers in each state (T-156d).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { showcase, stateAfterFailure, unlockSheetModel, type UnlockSheetInput } from './unlockSheet.ts';

function input(overrides: Partial<UnlockSheetInput> = {}): UnlockSheetInput {
  return {
    state: { kind: 'offer' },
    price: '5,99 €',
    waiting: 8,
    offers: { medals: false, founder: false },
    language: 'en',
    ...overrides,
  };
}

const first = (model: ReturnType<typeof unlockSheetModel>) => {
  const page = model.pages[0];
  assert.equal(page.kind, 'stamps');
  return page as Extract<typeof page, { kind: 'stamps' }>;
};
const kinds = (model: ReturnType<typeof unlockSheetModel>) => model.pages.map((page) => page.kind);
const FOUNDER_END = Date.UTC(2027, 1, 21);

test('D-097, sheet A, now page 1: the headline counts what is waiting, and the button says what it buys', () => {
  const model = unlockSheetModel(input());
  assert.equal(model.eyebrow, 'YOUR PASSPORT');
  assert.equal(first(model).art, 'reveal');
  assert.equal(first(model).line, 'You have 8 stamps waiting for you');
  assert.equal(first(model).sub, "You've been there. All that's left is to see them.");
  assert.equal(model.buy?.label, 'Unlock the passport · 5,99 €');
  assert.equal(first(unlockSheetModel(input({ waiting: 1 }))).line, 'You have 1 stamp waiting for you');
});

test('D-097, sheet A, in Portuguese as the project lead chose it', () => {
  const model = unlockSheetModel(input({ language: 'pt' }));
  assert.equal(model.eyebrow, 'O TEU PASSAPORTE');
  assert.equal(first(model).line, 'Tens 8 carimbos à tua espera');
  assert.equal(first(model).sub, 'Já lá estiveste. Só falta vê-los.');
  assert.equal(model.buy?.label, 'Desbloquear o passaporte · 5,99 €');
  assert.equal(first(unlockSheetModel(input({ language: 'pt', waiting: 1 }))).line, 'Tens 1 carimbo à tua espera');
  // One stamp is "it" (P30, 2026-10-10: the sheet said "vê-los" for one).
  assert.equal(first(unlockSheetModel(input({ language: 'pt', waiting: 1 }))).sub, 'Já lá estiveste. Só falta vê-lo.');
});

test('T-319: opened from a tapped stamp, page 1 names it and counts the others', () => {
  const model = unlockSheetModel(input({ language: 'pt', focusName: 'Cabo Girão', waiting: 25 }));
  assert.equal(first(model).art, 'focus');
  assert.equal(first(model).line, 'Cabo Girão, a cores');
  assert.equal(first(model).sub, 'E mais 24 à tua espera');
  const only = unlockSheetModel(input({ language: 'pt', focusName: 'Cabo Girão', waiting: 1 }));
  assert.equal(first(only).sub, 'Já lá estiveste. Só falta vê-lo.');
  assert.equal(first(unlockSheetModel(input({ language: 'de', focusName: 'Fanal', waiting: 2 }))).sub, 'Und 1 weiterer wartet auf Sie');
});

test('with nothing waiting (from Settings), page 1 shows places and the plain offer names the price Google gave', () => {
  const model = unlockSheetModel(input({ waiting: 0, focusName: 'Fanal' }));
  assert.equal(first(model).art, 'showcase');
  assert.equal(first(model).line, 'Unlock your passport');
  assert.match(first(model).sub, /Every stamp you collect/);
  assert.equal(model.buy?.label, 'Unlock the passport · 5,99 €');
  assert.equal(model.buy?.enabled, true);
  assert.equal(model.close, 'Not now');
  assert.equal(model.notice, null);
});

test('⚠ no price from Google means no price at all, never a remembered one', () => {
  assert.equal(unlockSheetModel(input({ price: null })).buy?.label, 'Unlock the passport');
  const model = unlockSheetModel(input({ price: null, waiting: 0 }));
  assert.equal(model.buy?.label, 'Unlock the passport');
  assert.doesNotMatch(JSON.stringify(model), /\d[.,]\d\d/);
});

test('⚠ it never offers what the app does not have yet: a page only for what exists', () => {
  assert.deepEqual(kinds(unlockSheetModel(input())), ['stamps']);
  // Founder needs both the open window and its date.
  assert.deepEqual(kinds(unlockSheetModel(input({ offers: { medals: false, founder: true } }))), ['stamps']);
  const full = unlockSheetModel(
    input({
      offers: { medals: true, founder: true },
      places: { visited: 30, total: 81 },
      founderEndMs: FOUNDER_END,
    })
  );
  assert.deepEqual(kinds(full), ['stamps', 'island', 'sets', 'founder']);
});

test('T-319: the island page counts the places, and names an island passport when given', () => {
  const page = unlockSheetModel(input({ language: 'pt', places: { visited: 30, total: 81 } })).pages[1];
  assert.deepEqual(page, {
    kind: 'island',
    line: 'Cada lugar onde estiveste vale um carimbo',
    count: '30 de 81 lugares',
    sub: 'Todos os carimbos, nesta e nas próximas visitas',
  });
  const islands = unlockSheetModel(
    input({ places: { visited: 1, total: 81 }, offers: { medals: false, founder: false, islands: ['Porto Santo'] } })
  ).pages[1];
  assert.equal(islands.kind === 'island' && islands.sub, 'And Porto Santo too');
});

test('T-319: the founder page dates its last day, the day before the window closes', () => {
  const model = unlockSheetModel(input({ language: 'pt', offers: { medals: false, founder: true }, founderEndMs: FOUNDER_END }));
  assert.deepEqual(model.pages[1], {
    kind: 'founder',
    line: 'Carimbo de fundador, só até 20 de fevereiro',
    sub: 'Para quem desbloqueia nos primeiros três meses. Depois, nunca mais.',
  });
});

test('page 1 always says it is one payment and no subscription', () => {
  for (const extra of [{}, { waiting: 0 }, { focusName: 'Fanal' }]) {
    assert.equal(first(unlockSheetModel(input(extra))).once, 'One payment. No subscription.');
  }
});

test('while Google is working, Buy waits and says so', () => {
  const model = unlockSheetModel(input({ state: { kind: 'working' } }));
  assert.equal(model.buy?.enabled, false);
  assert.equal(model.buy?.label, 'Waiting for Google Play');
});

test('pending: told why it is closed, and nothing to buy twice', () => {
  const model = unlockSheetModel(input({ state: { kind: 'pending' } }));
  assert.match(model.notice ?? '', /Payment pending/);
  assert.equal(model.buy, null);
});

test('offline is never an error, and Buy stays to try again', () => {
  const model = unlockSheetModel(input({ state: { kind: 'offline' } }));
  assert.match(model.notice ?? '', /later, when you have a connection/);
  assert.equal(model.buy?.enabled, true);
});

test('Q2: offline, the button says a connection is needed, price or none, in three languages', () => {
  const want = { en: 'You need a connection to buy', pt: 'É preciso internet para comprar', de: 'Kaufen braucht eine Verbindung' };
  for (const language of ['en', 'pt', 'de'] as const) {
    for (const price of ['5,99 €', null]) {
      for (const waiting of [8, 0]) {
        const model = unlockSheetModel(input({ state: { kind: 'offline' }, price, waiting, language }));
        assert.equal(model.buy?.label, want[language], `${language} ${price} ${waiting}`);
        assert.equal(model.buy?.enabled, true);
      }
    }
  }
});

test('Q2 b: online, the button says what it buys and the price, in three languages', () => {
  const want = {
    en: ['Unlock the passport · 5,99 €', 'Unlock the passport'],
    pt: ['Desbloquear o passaporte · 5,99 €', 'Desbloquear o passaporte'],
    de: ['Reisepass freischalten · 5,99 €', 'Reisepass freischalten'],
  };
  for (const language of ['en', 'pt', 'de'] as const) {
    for (const waiting of [8, 0]) {
      assert.equal(unlockSheetModel(input({ language, waiting })).buy?.label, want[language][0]);
      assert.equal(unlockSheetModel(input({ language, waiting, price: null })).buy?.label, want[language][1]);
    }
  }
});

test('⚠ unavailable does not claim the phone has no Google Play', () => {
  // billing-unavailable can also be an old Play Store or an unsupported country.
  const model = unlockSheetModel(input({ state: { kind: 'unavailable' } }));
  assert.doesNotMatch(model.notice ?? '', /does not have|no Google Play/i);
  assert.equal(model.buy, null);
});

test('failed: an honest line and a retry, and no promise about charges', () => {
  // The app cannot know whether anything was charged, so it does not say.
  const model = unlockSheetModel(input({ state: { kind: 'failed' } }));
  assert.match(model.notice ?? '', /did not go through/);
  assert.doesNotMatch(model.notice ?? '', /charg/i);
  assert.equal(model.buy?.enabled, true);
});

test('unlocked: one way out, to the stamps', () => {
  const model = unlockSheetModel(input({ state: { kind: 'unlocked' } }));
  assert.match(model.notice ?? '', /unlocked/);
  assert.equal(model.buy, null);
  assert.equal(model.close, 'See my stamps');
});

test('a restore that finds nothing says so, and the offer stays', () => {
  const model = unlockSheetModel(input({ state: { kind: 'nothingToRestore' } }));
  assert.match(model.notice ?? '', /found no purchase/);
  assert.equal(model.buy?.enabled, true);
});

test('what each failure from the store becomes', () => {
  // ⚠ Closing Google's sheet arrives while the sheet says "waiting": it must go
  // back to the offer, quietly, and never stay waiting.
  assert.deepEqual(stateAfterFailure('cancelled'), { kind: 'offer' });
  assert.deepEqual(stateAfterFailure('pending'), { kind: 'pending' });
  assert.deepEqual(stateAfterFailure('offline'), { kind: 'offline' });
  assert.deepEqual(stateAfterFailure('unavailable'), { kind: 'unavailable' });
  assert.deepEqual(stateAfterFailure('failed'), { kind: 'failed' });
  // Already owned: the screen runs a restore, which unlocks.
  assert.deepEqual(stateAfterFailure('alreadyOwned'), { kind: 'working' });
});

test("⚠ a failure keeps Google's price on the button (seen on the P30)", () => {
  // The first version kept the price in the offer state only, and after a
  // failed purchase the button fell back to a bare "Unlock".
  // Offline is left out: there the button says a connection is needed (Q2).
  for (const kind of ['failed', 'nothingToRestore', 'offer'] as const) {
    assert.equal(unlockSheetModel(input({ state: { kind } })).buy?.label, 'Unlock the passport · 5,99 €', kind);
    assert.equal(unlockSheetModel(input({ state: { kind }, waiting: 0 })).buy?.label, 'Unlock the passport · 5,99 €', kind);
  }
});

test('no text a user reads has a dash, in any language or state', () => {
  const states: UnlockSheetInput['state'][] = [
    { kind: 'offer' },
    { kind: 'working' },
    { kind: 'pending' },
    { kind: 'offline' },
    { kind: 'unavailable' },
    { kind: 'failed' },
    { kind: 'unlocked' },
    { kind: 'nothingToRestore' },
  ];
  for (const language of ['en', 'pt', 'de'] as const) {
    for (const state of states) {
      for (const [waiting, price] of [[0, null], [1, '5,99 €'], [8, null]] as const) {
        const text = JSON.stringify(
          unlockSheetModel(input({ state, language, waiting, price, offers: { medals: true, founder: true, islands: ['Porto Santo'] }, places: { visited: 3, total: 81 }, founderEndMs: FOUNDER_END, focusName: waiting === 1 ? 'Fanal' : null }))
        );
        assert.doesNotMatch(text, /[–—]/, `${language} ${state.kind}`);
      }
    }
  }
});

test('pure: no runtime import except the strings, the translator and the date locales', () => {
  const source = readFileSync(
    path.join(path.dirname(fileURLToPath(import.meta.url)), 'unlockSheet.ts'),
    'utf8'
  );
  for (const line of source.match(/^import .*$/gm) ?? []) {
    assert.match(line, /^import type |from '\.\.\/i18n\/(strings|translate|languages)\.ts'/, line);
  }
});

test('with nothing waiting, the sheet shows three different places, chosen by the random source', () => {
  const places = ['a', 'b', 'c', 'd', 'e'];
  assert.deepEqual(showcase(places, 3, () => 0), ['a', 'b', 'c']);
  assert.deepEqual(showcase(places, 3, () => 0.99), ['e', 'd', 'c']);
  const picked = showcase(places, 3, Math.random);
  assert.equal(new Set(picked).size, 3);
  assert.deepEqual(showcase(['a', 'b'], 3, Math.random).sort(), ['a', 'b']);
  assert.deepEqual(places, ['a', 'b', 'c', 'd', 'e'], 'the catalogue is not reordered');
});

// D-110: the launch price's last day is 28 Feb 2027, so it ends at midnight
// UTC on 1 March.
const LAUNCH_END = Date.UTC(2027, 2, 1);

test('D-110: before the end, the launch price says its last day, in three languages', () => {
  const want = {
    en: 'Launch price until 28 February. Then it doubles.',
    pt: 'Preço de lançamento até 28 de fevereiro. Depois, o dobro.',
    de: 'Einführungspreis bis 28. Februar. Danach das Doppelte.',
  } as const;
  for (const language of ['en', 'pt', 'de'] as const) {
    const model = unlockSheetModel(input({ language, launchPriceEndMs: LAUNCH_END, nowMs: Date.UTC(2026, 10, 23) }));
    assert.equal(model.launchPrice, want[language], language);
  }
});

test('D-110: from the end on, or with no window, there is no launch price', () => {
  assert.equal(unlockSheetModel(input({ launchPriceEndMs: LAUNCH_END, nowMs: LAUNCH_END })).launchPrice, null);
  assert.equal(unlockSheetModel(input({ launchPriceEndMs: LAUNCH_END, nowMs: LAUNCH_END - 1 })).launchPrice !== null, true);
  assert.equal(unlockSheetModel(input({ launchPriceEndMs: null, nowMs: 0 })).launchPrice, null);
  assert.equal(unlockSheetModel(input()).launchPrice, null);
});

test('D-110: the launch price stands only where there is something to buy', () => {
  const at = { launchPriceEndMs: LAUNCH_END, nowMs: Date.UTC(2026, 10, 23) };
  for (const kind of ['offer', 'working', 'offline', 'failed', 'nothingToRestore'] as const) {
    assert.notEqual(unlockSheetModel(input({ ...at, state: { kind } })).launchPrice, null, kind);
  }
  for (const kind of ['pending', 'unavailable', 'unlocked'] as const) {
    assert.equal(unlockSheetModel(input({ ...at, state: { kind } })).launchPrice, null, kind);
  }
});

test('D-110: the line names no price and no discount, so Google stays the only price', () => {
  const line = unlockSheetModel(input({ launchPriceEndMs: LAUNCH_END, nowMs: 0 })).launchPrice ?? '';
  assert.doesNotMatch(line, /\d+[.,]\d\d|€|%|off/i);
});

test('no Restore on the sheet (the lead, 23 Nov): it lives in Settings', () => {
  for (const kind of ['offer', 'pending', 'failed', 'nothingToRestore'] as const) {
    assert.equal('restore' in unlockSheetModel(input({ state: { kind } })), false, kind);
  }
});

test('the X in the corner is said as Close, in three languages, in every state', () => {
  const want = { en: 'Close', pt: 'Fechar', de: 'Schließen' } as const;
  for (const language of ['en', 'pt', 'de'] as const) {
    for (const kind of ['offer', 'pending', 'unavailable', 'unlocked'] as const) {
      assert.equal(unlockSheetModel(input({ language, state: { kind } })).closeIcon, want[language], `${language} ${kind}`);
    }
  }
});

test('1 Dec: when the price wraps, the button is the title over the price, with no dot left hanging', () => {
  const want = { en: 'Unlock the passport', pt: 'Desbloquear o passaporte', de: 'Reisepass freischalten' };
  for (const language of ['en', 'pt', 'de'] as const) {
    const buy = unlockSheetModel(input({ language })).buy;
    assert.deepEqual(buy?.stacked, { title: want[language], price: '5,99 €' });
    assert.ok(!buy?.stacked?.title.includes('·'));
  }
  // Nothing to stack without a price, offline, or while Google is answering.
  assert.equal(unlockSheetModel(input({ price: null })).buy?.stacked, undefined);
  assert.equal(unlockSheetModel(input({ state: { kind: 'offline' } })).buy?.stacked, undefined);
  assert.equal(unlockSheetModel(input({ state: { kind: 'working' } })).buy?.stacked, undefined);
});
