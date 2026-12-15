import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { applyVideoPalette, VIDEO_FILTERS, VIDEO_PALETTE } from './videoPalette.ts';

const style = JSON.parse(readFileSync(new URL('../../assets/map/light.json', import.meta.url), 'utf8')) as { layers: { id: string; paint?: Record<string, unknown>; filter?: unknown }[] };

test('every layer the video palette and filters name is in the light style', () => {
  const ids = new Set(style.layers.map((layer) => layer.id));
  for (const key of Object.keys(VIDEO_PALETTE)) assert.ok(ids.has(key.split('|')[0]), key);
  for (const id of Object.keys(VIDEO_FILTERS)) assert.ok(ids.has(id), id);
});

test('the video keeps towns and drops villages (T-367)', () => {
  const video = applyVideoPalette(style);
  const places = video.layers.find((layer) => layer.id === 'places_locality')!;
  assert.deepEqual(places.filter, VIDEO_FILTERS.places_locality);
  assert.equal(video.layers.find((layer) => layer.id === 'earth_label_islands')!.paint!['text-opacity'], 0);
  // Untouched layers keep their own filter.
  const water = style.layers.find((layer) => layer.id === 'water')!;
  assert.deepEqual(video.layers.find((layer) => layer.id === 'water')!.filter, water.filter);
});
