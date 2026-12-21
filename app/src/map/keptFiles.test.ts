import assert from 'node:assert/strict';
import test from 'node:test';
import { keptWhileIntact, type KeptFile } from './keptFiles.ts';

/** A cache directory the system may empty, and a `make` that fills it. */
function fakeCache() {
  const sizes = new Map<string, number>();
  let made = 0;
  const file = (name: string): KeptFile => ({ sizeNow: () => sizes.get(name) ?? null });
  const get = keptWhileIntact(async () => {
    made += 1;
    sizes.set('tiles', 800);
    sizes.set('relief', 6600);
    return { value: 'uris', files: [file('tiles'), file('relief')] };
  });
  return { sizes, get, made: () => made };
}

test('made once while the files stay', async () => {
  const cache = fakeCache();
  assert.equal(await cache.get(), 'uris');
  assert.equal(await cache.get(), 'uris');
  assert.equal(cache.made(), 1);
});

test('made again when the system emptied the cache under a running app', async () => {
  // The P30, 21 Dec 2026: four days in one process, the cache emptied, and the
  // trip video waited for ever on map files that were no longer there.
  const cache = fakeCache();
  await cache.get();
  cache.sizes.clear();
  await cache.get();
  assert.equal(cache.made(), 2);
  assert.equal(cache.sizes.get('relief'), 6600);
});

test('made again when one file is gone or cut short', async () => {
  const cache = fakeCache();
  await cache.get();
  cache.sizes.delete('relief');
  await cache.get();
  assert.equal(cache.made(), 2);
  cache.sizes.set('tiles', 12);
  await cache.get();
  assert.equal(cache.made(), 3);
});

test('two calls at once share one copy, and a failure is not kept', async () => {
  const cache = fakeCache();
  await Promise.all([cache.get(), cache.get()]);
  assert.equal(cache.made(), 1);

  let calls = 0;
  const flaky = keptWhileIntact(async () => {
    calls += 1;
    if (calls === 1) throw new Error('disk full');
    return { value: 'uris', files: [] };
  });
  await assert.rejects(flaky(), /disk full/);
  assert.equal(await flaky(), 'uris');
});
