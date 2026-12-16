import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { applyTripLook, applyVideoPalette, applyVideoSatellite, awayFromIsland, TRIP_COLOURS, VIDEO_FILTERS, VIDEO_PALETTE } from './videoPalette.ts';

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

test('on satellite ground: the photo under the shading, land fills and map lines hidden, the sea over it (T-367)', () => {
  const style = {
    sources: { base: {} },
    layers: [
      { id: 'earth' }, { id: 'landcover' }, { id: 'terrain_hillshade', paint: { 'hillshade-exaggeration': 0.9 } },
      { id: 'water' }, { id: 'roads_major', type: 'line' }, { id: 'places_locality', type: 'symbol' },
    ],
  };
  const out = applyVideoSatellite(style, 'pmtiles://file:///x/madeira-satellite.pmtiles');
  const ids = out.layers.map((l) => l.id);
  assert.ok(ids.indexOf('satellite') < ids.indexOf('terrain_hillshade') && ids.indexOf('terrain_hillshade') < ids.indexOf('water'));
  assert.equal((out.sources as Record<string, { url?: string }>).satellite.url, 'pmtiles://file:///x/madeira-satellite.pmtiles');
  const byId = (id: string) => out.layers.find((l) => l.id === id) as { layout?: Record<string, unknown>; paint?: Record<string, unknown> };
  assert.equal(byId('landcover').layout?.visibility, 'none');
  assert.equal(byId('roads_major').layout?.visibility, 'none');
  assert.equal(byId('places_locality').layout, undefined);
  assert.equal(byId('terrain_hillshade').paint?.['hillshade-exaggeration'], 0.3);
});

test('the trip look: a dark sea, the photo kept, no names, the other islands painted out (T-369)', () => {
  const trip = applyTripLook(applyVideoSatellite(applyVideoPalette({ ...style, sources: {} }), 'pmtiles://x'));
  const layer = (id: string) => trip.layers.find((l) => l.id === id) as { paint?: Record<string, unknown>; layout?: Record<string, unknown> };
  assert.equal(layer('background').paint?.['background-color'], TRIP_COLOURS.sea);
  assert.equal(layer('water').paint?.['fill-color'], TRIP_COLOURS.sea);
  assert.ok(layer('satellite'));
  assert.ok(trip.layers.filter((l) => (l as { type?: string }).type === 'symbol').every((l) => (l as { layout?: Record<string, unknown> }).layout?.visibility === 'none'));
  const away = awayFromIsland({ west: 1, south: 2, east: 3, north: 4 });
  assert.equal(away.coordinates.length, 2);
  assert.deepEqual(away.coordinates[1][0], [1, 2]);
});
