/**
 * Tests for content pack parsing (T-040).
 *
 *     cd app && npm test
 *
 * The point of these is not that JSON parsing works. It is that a hand-edited
 * file of 200 rows fails in the *right way*: one bad row costs one place, and
 * only a structurally broken file stops the app. Curation is weeks of manual
 * work by one person (T-066), so being wrong somewhere in it is the expected
 * state, not the exceptional one.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  countByCategory,
  MAX_GEOFENCE_RADIUS_M,
  MIN_GEOFENCE_RADIUS_M,
  parseContentPack,
  toGeofencePlaces,
} from './contentPack.ts';

/** A minimal valid place. Coordinates are synthetic; no content lives here. */
function placeRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'a-place',
    name: 'A Place',
    category: 'viewpoint',
    regionId: 'a-region',
    geofences: [{ id: 'a-place', lat: 32.65, lon: -16.9, radiusM: 200 }],
    ...overrides,
  };
}

function pack(places: unknown[]): unknown {
  return { formatVersion: 1, places };
}

function departurePoint(overrides: Record<string, unknown> = {}) {
  return {
    id: 'an-airport',
    name: 'An Airport',
    lat: 32.69,
    lon: -16.77,
    radiusM: 1200,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// structural failures throw
// ---------------------------------------------------------------------------

test('a pack that is not an object throws', () => {
  assert.throws(() => parseContentPack(null));
  assert.throws(() => parseContentPack([]));
  assert.throws(() => parseContentPack('places'));
});

test('an unsupported formatVersion throws rather than guessing', () => {
  assert.throws(() => parseContentPack({ formatVersion: 2, places: [] }));
  assert.throws(() => parseContentPack({ places: [] }));
});

test('a missing places array throws', () => {
  assert.throws(() => parseContentPack({ formatVersion: 1 }));
});

test('an empty pack is valid — it is the state T-066 starts from', () => {
  const result = parseContentPack(pack([]));
  assert.equal(result.pack.places.length, 0);
  assert.equal(result.problems.length, 0);
});

// ---------------------------------------------------------------------------
// bad rows are dropped, not fatal
// ---------------------------------------------------------------------------

test('one bad row costs one place and nothing else', () => {
  const result = parseContentPack(
    pack([
      placeRow({ id: 'good-one', geofences: [{ id: 'g1', lat: 32.6, lon: -16.9, radiusM: 200 }] }),
      placeRow({ id: 'bad-one', category: 'restaurant' }),
      placeRow({ id: 'good-two', geofences: [{ id: 'g2', lat: 32.7, lon: -17.0, radiusM: 200 }] }),
    ])
  );

  assert.deepEqual(
    result.pack.places.map((place) => place.id),
    ['good-one', 'good-two']
  );
  assert.equal(result.problems.length, 1);
  assert.match(result.problems[0].problem, /restaurant/);
});

test('the reserved `__` prefix is rejected on places and on geofences', () => {
  const places = parseContentPack(pack([placeRow({ id: '__anchor__' })]));
  assert.equal(places.pack.places.length, 0);

  const geofences = parseContentPack(
    pack([placeRow({ geofences: [{ id: '__anchor__', lat: 32.6, lon: -16.9, radiusM: 200 }] })])
  );
  assert.equal(geofences.pack.places.length, 0);
});

test('duplicate ids are rejected — the second one loses', () => {
  const result = parseContentPack(
    pack([
      placeRow({ id: 'twice', geofences: [{ id: 'g1', lat: 32.6, lon: -16.9, radiusM: 200 }] }),
      placeRow({ id: 'twice', geofences: [{ id: 'g2', lat: 32.7, lon: -17.0, radiusM: 200 }] }),
    ])
  );

  assert.equal(result.pack.places.length, 1);
  assert.match(result.problems[0].problem, /duplicate place id/);
});

test('a geofence id duplicated across two places is rejected', () => {
  // This one matters more than it looks: the id is all the OS hands back, so a
  // collision would credit a stamp to the wrong place, silently.
  const result = parseContentPack(
    pack([
      placeRow({ id: 'first', geofences: [{ id: 'shared', lat: 32.6, lon: -16.9, radiusM: 200 }] }),
      placeRow({ id: 'second', geofences: [{ id: 'shared', lat: 32.7, lon: -17.0, radiusM: 200 }] }),
    ])
  );

  assert.deepEqual(
    result.pack.places.map((place) => place.id),
    ['first']
  );
  assert.match(result.problems[0].problem, /duplicate geofence id/);
});

test('radii outside the usable band are rejected at both ends', () => {
  const tooSmall = parseContentPack(
    pack([
      placeRow({
        geofences: [
          { id: 'g', lat: 32.6, lon: -16.9, radiusM: MIN_GEOFENCE_RADIUS_M - 1 },
        ],
      }),
    ])
  );
  assert.equal(tooSmall.pack.places.length, 0);

  const tooBig = parseContentPack(
    pack([
      placeRow({
        geofences: [
          { id: 'g', lat: 32.6, lon: -16.9, radiusM: MAX_GEOFENCE_RADIUS_M + 1 },
        ],
      }),
    ])
  );
  assert.equal(tooBig.pack.places.length, 0);
});

test('an unusable coordinate is rejected', () => {
  const result = parseContentPack(
    pack([placeRow({ geofences: [{ id: 'g', lat: 'north', lon: -16.9, radiusM: 200 }] })])
  );
  assert.equal(result.pack.places.length, 0);
});

test('a place is all or nothing — one bad geofence drops the whole place', () => {
  // Half a levada would credit a walk the user did not finish.
  const result = parseContentPack(
    pack([
      placeRow({
        id: 'levada-x',
        category: 'levada',
        geofences: [
          { id: 'levada-x/start', role: 'start', lat: 32.6, lon: -16.9, radiusM: 400 },
          { id: 'levada-x/end', role: 'end', lat: 32.7, lon: -17.0, radiusM: -5 },
        ],
      }),
    ])
  );

  assert.equal(result.pack.places.length, 0);
});

test('a place with no geofences is rejected', () => {
  assert.equal(parseContentPack(pack([placeRow({ geofences: [] })])).pack.places.length, 0);
});

// ---------------------------------------------------------------------------
// shapes the rest of the app depends on
// ---------------------------------------------------------------------------

test('role defaults to main and levadas can carry start and end', () => {
  const result = parseContentPack(
    pack([
      placeRow({ id: 'ordinary', geofences: [{ id: 'g1', lat: 32.6, lon: -16.9, radiusM: 200 }] }),
      placeRow({
        id: 'levada-x',
        category: 'levada',
        geofences: [
          { id: 'levada-x/start', role: 'start', lat: 32.6, lon: -16.9, radiusM: 400 },
          { id: 'levada-x/end', role: 'end', lat: 32.7, lon: -17.0, radiusM: 400 },
        ],
      }),
    ])
  );

  assert.equal(result.problems.length, 0);
  assert.equal(result.pack.places[0].geofences[0].role, 'main');
  assert.deepEqual(
    result.pack.places[1].geofences.map((geofence) => geofence.role),
    ['start', 'end']
  );
});

test('a levada flattens to two independently monitored regions', () => {
  const result = parseContentPack(
    pack([
      placeRow({
        id: 'levada-x',
        category: 'levada',
        geofences: [
          { id: 'levada-x/start', role: 'start', lat: 32.6, lon: -16.9, radiusM: 400 },
          { id: 'levada-x/end', role: 'end', lat: 32.7, lon: -17.0, radiusM: 400 },
        ],
      }),
    ])
  );

  const monitored = toGeofencePlaces(result.pack);
  assert.deepEqual(
    monitored.map((place) => place.poiId),
    ['levada-x/start', 'levada-x/end']
  );
  assert.equal(monitored[0].radiusM, 400);
});

test('category counts cover all five rows, including the empty ones', () => {
  const result = parseContentPack(
    pack([
      placeRow({ id: 'v1', geofences: [{ id: 'v1', lat: 32.6, lon: -16.9, radiusM: 200 }] }),
      placeRow({
        id: 'v2',
        geofences: [{ id: 'v2', lat: 32.61, lon: -16.91, radiusM: 200 }],
      }),
      placeRow({
        id: 'b1',
        category: 'beach',
        geofences: [{ id: 'b1', lat: 32.62, lon: -16.92, radiusM: 200 }],
      }),
    ])
  );

  const counts = countByCategory(result.pack);
  assert.equal(counts.viewpoint, 2);
  assert.equal(counts.beach, 1);
  assert.equal(counts.levada, 0, 'the passport has five rows even when one is empty');
});

// ---------------------------------------------------------------------------
// departure points (T-099) — monitored, never stampable
// ---------------------------------------------------------------------------

test('a pack with no departurePoints is valid', () => {
  const result = parseContentPack(pack([placeRow()]));
  assert.deepEqual(result.pack.departurePoints, []);
});

test('departure points parse and are monitored alongside places', () => {
  const result = parseContentPack({
    formatVersion: 1,
    places: [placeRow({ id: 'p', geofences: [{ id: 'p', lat: 32.6, lon: -16.9, radiusM: 200 }] })],
    departurePoints: [departurePoint()],
  });

  assert.equal(result.problems.length, 0);
  assert.equal(result.pack.departurePoints[0].name, 'An Airport');
  assert.deepEqual(
    toGeofencePlaces(result.pack).map((g) => g.poiId),
    ['p', 'an-airport']
  );
});

test('a departure point is NOT a place, so it can never earn a stamp', () => {
  const result = parseContentPack({
    formatVersion: 1,
    places: [],
    departurePoints: [departurePoint()],
  });

  assert.equal(result.pack.places.length, 0);
  assert.equal(result.pack.departurePoints.length, 1);
});

test('a departure point sharing a geofence id with a place is rejected', () => {
  // One namespace: the OS hands back one string, and a collision would make
  // an airport crossing indistinguishable from arriving somewhere.
  const result = parseContentPack({
    formatVersion: 1,
    places: [placeRow({ id: 'shared', geofences: [{ id: 'shared', lat: 32.6, lon: -16.9, radiusM: 200 }] })],
    departurePoints: [departurePoint({ id: 'shared' })],
  });

  assert.equal(result.pack.departurePoints.length, 0);
  assert.match(result.problems[0].problem, /duplicate geofence id/);
});

test('a departurePoints value that is not an array throws', () => {
  assert.throws(() =>
    parseContentPack({ formatVersion: 1, places: [], departurePoints: 'lisbon' })
  );
});

// ---------------------------------------------------------------------------
// The pack names the place it covers (T-116a, D-017)
// ---------------------------------------------------------------------------

test('the pack can name the place it covers', () => {
  // ⚠ This field is why D-017 can stay absolute. The reveal notification wants
  // to say "Your Madeira map is ready", and hardcoding that in `app/` meant
  // shipping for anywhere else required editing code rather than swapping a
  // `content/` directory.
  const { pack } = parseContentPack({
    formatVersion: 1,
    destination: 'Madeira',
    places: [],
  });

  assert.equal(pack.destination, 'Madeira');
});

test('a pack that does not name itself is still valid', () => {
  // Absent is legal — the app falls back to generic copy rather than refusing
  // to start over a cosmetic field.
  assert.equal(parseContentPack({ formatVersion: 1, places: [] }).pack.destination, null);
  assert.equal(
    parseContentPack({ formatVersion: 1, destination: null, places: [] }).pack.destination,
    null
  );
});

test('a destination that is present but wrong is reported, not silently dropped', () => {
  // Absent means nobody tried. Present-and-wrong means somebody did, and the
  // app is about to ignore them — which is worth a line in the validator.
  for (const bad of [123, '', '   ', {}, []]) {
    const result = parseContentPack({
      formatVersion: 1,
      destination: bad,
      places: [],
    });
    assert.equal(result.pack.destination, null, `${JSON.stringify(bad)} leaked through`);
    assert.ok(
      result.problems.some((problem) => problem.where === 'destination'),
      `${JSON.stringify(bad)} was dropped without a word`
    );
  }
});

test('a destination is trimmed, so stray whitespace never reaches the copy', () => {
  const { pack } = parseContentPack({
    formatVersion: 1,
    destination: '  Madeira  ',
    places: [],
  });
  assert.equal(pack.destination, 'Madeira');
});

test('T-156b: the pack names the product that unlocks it', () => {
  // D-017: the app must not know which store product unlocks which region.
  const { pack, problems } = parseContentPack({
    formatVersion: 1,
    productId: 'passport_madeira',
    places: [],
  });
  assert.equal(pack.productId, 'passport_madeira');
  assert.deepEqual(problems, []);
});

test('T-156b: a pack with no product is valid and simply sells nothing', () => {
  assert.equal(parseContentPack({ formatVersion: 1, places: [] }).pack.productId, null);
});

test('T-156b: a product ID Google would refuse is reported, not passed to the store', () => {
  // Play's rule: start with a lowercase letter or digit, then only lowercase
  // letters, digits, underscores and full stops.
  for (const bad of [42, '', 'Passport_Madeira', '_passport', 'passport-madeira', 'passport madeira']) {
    const result = parseContentPack({ formatVersion: 1, productId: bad, places: [] });
    assert.equal(result.pack.productId, null, `${JSON.stringify(bad)} leaked through`);
    assert.ok(
      result.problems.some((problem) => problem.where === 'productId'),
      `${JSON.stringify(bad)} was dropped without a word`
    );
  }
});

test('T-201: a "why go" line is read per language and trimmed', () => {
  const { pack: parsed, problems } = parseContentPack(
    pack([placeRow({ why: { en: '  The view.  ', pt: 'A vista.' } })])
  );
  assert.deepEqual(problems, []);
  assert.deepEqual(parsed.places[0].why, { en: 'The view.', pt: 'A vista.' });
});

test('T-201: no "why" is no field, not an empty one', () => {
  const { pack: parsed } = parseContentPack(pack([placeRow()]));
  assert.equal('why' in parsed.places[0], false);
});

test('⚠ T-201: a malformed "why" is reported and dropped — the place and its stamp stay', () => {
  for (const why of ['The view.', ['The view.'], null, { fr: 'La vue.' }, { en: '   ' }, { en: 3 }]) {
    const { pack: parsed, problems } = parseContentPack(pack([placeRow({ why })]));
    assert.equal(parsed.places.length, 1, JSON.stringify(why));
    assert.equal(parsed.places[0].why, undefined, JSON.stringify(why));
    assert.equal(problems.length, 1, JSON.stringify(why));
  }
});

test('T-283: whyPlain true is kept; false or absent is no field', () => {
  const { pack: plain, problems } = parseContentPack(pack([placeRow({ why: { en: 'PR10.' }, whyPlain: true })]));
  assert.deepEqual(problems, []);
  assert.equal(plain.places[0].whyPlain, true);
  for (const whyPlain of [false, undefined]) {
    const { pack: parsed } = parseContentPack(pack([placeRow({ why: { en: 'The view.' }, whyPlain })]));
    assert.equal('whyPlain' in parsed.places[0], false, String(whyPlain));
  }
});

test('T-283: a malformed whyPlain is reported, read as absent, and the place stays', () => {
  for (const whyPlain of ['true', 1, null, {}]) {
    const { pack: parsed, problems } = parseContentPack(pack([placeRow({ why: { en: 'The view.' }, whyPlain })]));
    assert.equal(parsed.places.length, 1, JSON.stringify(whyPlain));
    assert.equal('whyPlain' in parsed.places[0], false, JSON.stringify(whyPlain));
    assert.equal(problems.length, 1, JSON.stringify(whyPlain));
  }
});

test('T-201: one bad language keeps the good ones', () => {
  const { pack: parsed, problems } = parseContentPack(
    pack([placeRow({ why: { en: 'The view.', xx: 'Nope.' } })])
  );
  assert.deepEqual(parsed.places[0].why, { en: 'The view.' });
  assert.equal(problems.length, 1);
});

test('T-233: the founder window is read, with a null start until the public release', () => {
  const unset = parseContentPack({ formatVersion: 1, founderWindow: { start: null, months: 3 }, places: [] });
  assert.deepEqual(unset.pack.founderWindow, { start: null, months: 3 });
  assert.deepEqual(unset.problems, []);
  const set = parseContentPack({ formatVersion: 1, founderWindow: { start: '2026-11-15', months: 3 }, places: [] });
  assert.deepEqual(set.pack.founderWindow, { start: '2026-11-15', months: 3 });
  assert.equal(parseContentPack({ formatVersion: 1, places: [] }).pack.founderWindow, null, 'absent: no founder stamp');
});

test('T-233: a founder window with a typo is reported and dropped, never half read', () => {
  for (const bad of [
    'soon',
    { start: '2026-02-30', months: 3 },
    { start: '15/11/2026', months: 3 },
    { start: null, months: 0 },
    { start: null, months: 2.5 },
    { start: null },
  ]) {
    const result = parseContentPack({ formatVersion: 1, founderWindow: bad, places: [] });
    assert.equal(result.pack.founderWindow, null, JSON.stringify(bad));
    assert.ok(result.problems.some((problem) => problem.where === 'founderWindow'), JSON.stringify(bad));
  }
});

test('T-067a: hiddenIslands lists island ids; absent hides nothing; nonsense is reported and dropped', () => {
  assert.deepEqual(parseContentPack({ formatVersion: 1, places: [] }).pack.hiddenIslands, []);
  const set = parseContentPack({ formatVersion: 1, hiddenIslands: ['porto-santo', 'porto-santo'], places: [] });
  assert.deepEqual(set.pack.hiddenIslands, ['porto-santo']);
  assert.deepEqual(set.problems, []);
  const bad = parseContentPack({ formatVersion: 1, hiddenIslands: ['ok', '', 7], places: [] });
  assert.deepEqual(bad.pack.hiddenIslands, ['ok']);
  assert.equal(bad.problems.filter((problem) => problem.where.startsWith('hiddenIslands')).length, 2);
  assert.deepEqual(parseContentPack({ formatVersion: 1, hiddenIslands: 'porto-santo', places: [] }).pack.hiddenIslands, []);
  const own = parseContentPack({ formatVersion: 1, islandPassports: ['porto-santo'], places: [] });
  assert.deepEqual(own.pack.islandPassports, ['porto-santo']);
  assert.deepEqual(own.pack.hiddenIslands, [], 'its own passport does not hide it');
});

test('review H: an official walk is read as published', () => {
  const walk = { route: 'PR6', km: 4.3, returnKm: 8.6, minutes: 180, difficulty: 'moderate' };
  const { pack: parsed, problems } = parseContentPack(pack([placeRow({ walk })]));
  assert.deepEqual(problems, []);
  assert.deepEqual(parsed.places[0].walk, walk);
});

test('⚠ review H: a malformed walk is reported and dropped; the place stays', () => {
  for (const walk of ['PR6', { km: 4 }, { route: 'PR6', km: -1, minutes: 60 }, { route: 'PR6', km: 4, minutes: 60, difficulty: 'hard' }]) {
    const { pack: parsed, problems } = parseContentPack(pack([placeRow({ walk })]));
    assert.equal(parsed.places.length, 1, JSON.stringify(walk));
    assert.equal(parsed.places[0].walk, undefined, JSON.stringify(walk));
    assert.equal(problems.length, 1, JSON.stringify(walk));
  }
});

test('D-110: launchPriceUntil is a real date or nothing, and a typo is reported', () => {
  assert.equal(parseContentPack({ formatVersion: 1, launchPriceUntil: '2027-02-28', places: [] }).pack.launchPriceUntil, '2027-02-28');
  assert.equal(parseContentPack({ formatVersion: 1, places: [] }).pack.launchPriceUntil, null);
  const typo = parseContentPack({ formatVersion: 1, launchPriceUntil: '2027-02-30', places: [] });
  assert.equal(typo.pack.launchPriceUntil, null);
  assert.ok(typo.problems.some((p) => p.where === 'launchPriceUntil'));
});

test('a band name is kept trimmed, and a bad one is reported and dropped with its place kept (T-331)', () => {
  const good = parseContentPack(pack([placeRow({ bandName: '  Short  ' })]));
  assert.equal(good.pack.places[0].bandName, 'Short');

  const absent = parseContentPack(pack([placeRow()]));
  assert.equal('bandName' in absent.pack.places[0], false);

  for (const bad of ['', '   ', 7]) {
    const result = parseContentPack(pack([placeRow({ bandName: bad })]));
    assert.equal(result.pack.places.length, 1);
    assert.equal(result.pack.places[0].bandName, undefined);
    assert.ok(result.problems.some((p) => p.problem.startsWith('`bandName`')));
  }
});
