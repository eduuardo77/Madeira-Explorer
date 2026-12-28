/**
 * Tests for the unpacked road network (T-384).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { decodeRoadGraph, type RoadFile } from './roadGraph.ts';
import { packGraph, UNPACKED_FORMAT, unpackGraph } from './unpackedRoads.ts';

const content = (name: string) => JSON.parse(readFileSync(new URL(`../../../content/${name}`, import.meta.url), 'utf8'));
const file = content('roads.json') as RoadFile;
const graph = decodeRoadGraph(file);
const packed = packGraph(graph);

test('content/roads.version.json is the version of content/roads.json', () => {
  assert.equal(content('roads.version.json').version, file.version, 'run tools/build-roads.mjs, which writes both');
});

test('the shipped network comes back exactly, to the last bit', () => {
  const back = unpackGraph(packed, file.version);
  assert.ok(back !== null);
  assert.deepStrictEqual(Object.keys(back).sort(), Object.keys(graph).sort());
  assert.deepStrictEqual(Object.keys(back.grid).sort(), Object.keys(graph.grid).sort());
  assert.deepStrictEqual(back, graph);
});

test('bytes that do not start on a multiple of 8 are read too', () => {
  const shifted = new Uint8Array(packed.byteLength + 3);
  shifted.set(packed, 3);
  assert.deepStrictEqual(unpackGraph(shifted.subarray(3), file.version)?.along, graph.along);
});

test('refused: another version, a file cut short, a page of zeros, not a network at all', () => {
  assert.equal(unpackGraph(packed, 'another'), null);
  assert.equal(unpackGraph(packed.subarray(0, packed.length - 8), file.version), null);
  assert.equal(unpackGraph(packed.subarray(0, 4096), file.version), null);
  assert.equal(unpackGraph(new Uint8Array(0), file.version), null);
  assert.equal(unpackGraph(new Uint8Array(4096), file.version), null);
  for (const page of [1, 700, 1500, 2600]) {
    const damaged = packed.slice();
    damaged.fill(0, page * 4096, (page + 1) * 4096);
    // A page that was all zeros already is no damage.
    if (Buffer.compare(damaged, packed) !== 0) assert.equal(unpackGraph(damaged, file.version), null, `page ${page}`);
  }
});

test('⚠ the numbers changed: raise UNPACKED_FORMAT, then record the new ones here', () => {
  // The network's own version covers new roads; this covers a changed decoder.
  const small: RoadFile = {
    version: 'x', precision: 1e5, nodeCount: 3, edgeCount: 2, edgeNodes: [0, 1, 1, 2],
    edgeKind: 'rF', edgeOneway: '0f', edgeGeometry: ['_seK~lxfB_@_@', '_teK~kxfBa@?'],
  };
  const digest = createHash('sha256').update(packGraph(decodeRoadGraph(small))).digest('hex').slice(0, 16);
  assert.deepEqual({ format: UNPACKED_FORMAT, digest }, { format: 1, digest: '96855510efb6d8e2' });
});
