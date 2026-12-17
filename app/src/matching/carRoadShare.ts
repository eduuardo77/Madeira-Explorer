/**
 * How much of an island's roads for cars a trip lit (T-369, D-119; the lead,
 * 16 Dec 2026: "Car roads, as you say").
 *
 * The distinct length of roads for cars (kinds m, p and r, their tunnels
 * included) the trip lit, each stretch once, over the same length on the
 * trip's island alone. Tracks, footpaths and levadas count in neither half:
 * walkers would otherwise read like drivers. An edge belongs to the island
 * whose box holds its middle point; the box comes from content (D-017).
 *
 * Pure: the graph, what was visited and a box in; a share from 0 to 1 out.
 */

import { edgeKind, type RoadGraph } from './roadGraph.ts';
import type { Visited } from './visitedRoads.ts';

export type Box = { west: number; south: number; east: number; north: number };

const CAR_KINDS = new Set(['m', 'p', 'r']);

export function isCarRoad(graph: RoadGraph, edge: number): boolean {
  return CAR_KINDS.has(edgeKind(graph, edge));
}

function inBox(graph: RoadGraph, edge: number, box: Box): boolean {
  const mid = Math.floor((graph.pointStart[edge] + graph.pointStart[edge + 1] - 1) / 2);
  const lat = graph.lat[mid];
  const lon = graph.lon[mid];
  return lon >= box.west && lon <= box.east && lat >= box.south && lat <= box.north;
}

/** The island's roads for cars, metres. */
export function carNetworkM(graph: RoadGraph, box: Box): number {
  let metres = 0;
  for (let e = 0; e < graph.edgeCount; e += 1) if (isCarRoad(graph, e) && inBox(graph, e, box)) metres += graph.edgeLength[e];
  return metres;
}

/** The trip's lit roads for cars on the island, each stretch once, metres. */
export function litCarM(graph: RoadGraph, visited: Visited, box: Box): number {
  let metres = 0;
  for (const [edge, intervals] of visited) {
    if (!isCarRoad(graph, edge) || !inBox(graph, edge, box)) continue;
    for (const [low, high] of intervals) metres += high - low;
  }
  return metres;
}

/** The share, 0 to 1; 0 for an island with no roads for cars. */
export function carRoadShare(graph: RoadGraph, visited: Visited, box: Box, networkM = carNetworkM(graph, box)): number {
  return networkM > 0 ? Math.min(1, litCarM(graph, visited, box) / networkM) : 0;
}

/** Below this the percentage scene is left out and the full km held instead (D-119; 10% since the lead, 17 Dec 2026, was 5%). */
export const SHARE_SHOWN_FROM = 0.1;

/** The share as a whole percentage, always rounded down (D-119: "never round up"); null when too small to show. */
export function sharePercent(share: number | null): number | null {
  if (share === null || !(share >= SHARE_SHOWN_FROM)) return null;
  return Math.floor(share * 100 + 1e-9);
}
