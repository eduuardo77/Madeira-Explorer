/**
 * The share of an island's roads for cars a trip lit (T-369, D-119).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { carNetworkM, carRoadShare, litCarM, sharePercent } from './carRoadShare.ts';
import { at, network } from './testNetwork.ts';
import type { Visited } from './visitedRoads.ts';

const net = network(
  { a: [0, 0], b: [1000, 0], c: [2000, 0], d: [2000, 500], far: [50_000, 0], far2: [51_000, 0] },
  [
    { from: 'a', to: 'b', kind: 'p' },
    { from: 'b', to: 'c', kind: 'R' }, // a tunnel of a road for cars
    { from: 'c', to: 'd', kind: 'f' }, // a footpath
    { from: 'far', to: 'far2', kind: 'r' }, // another island's road
  ]
);
const [south, west] = at(-100, -100);
const [north, east] = at(2100, 600);
const box = { west, south, east, north };

test('the network counts roads for cars, tunnels included, on the island alone', () => {
  assert.ok(Math.abs(carNetworkM(net.graph, box) - 2000) < 5);
});

test('lit length counts each stretch once and leaves footpaths and other islands out', () => {
  const visited: Visited = new Map([
    [net.edge('a', 'b'), [[0, 500]]],
    [net.edge('c', 'd'), [[0, 500]]],
    [net.edge('far', 'far2'), [[0, 1000]]],
  ]);
  assert.ok(Math.abs(litCarM(net.graph, visited, box) - 500) < 1);
  assert.ok(Math.abs(carRoadShare(net.graph, visited, box) - 0.25) < 0.01);
});

test('the percentage is rounded down, and left out below 10% (the lead, 17 Dec 2026)', () => {
  assert.equal(sharePercent(0.1399), 13);
  assert.equal(sharePercent(0.13), 13);
  assert.equal(sharePercent(0.0999), null);
  assert.equal(sharePercent(0.05), null);
  assert.equal(sharePercent(0.1), 10);
  assert.equal(sharePercent(null), null);
  assert.equal(sharePercent(1), 100);
});
