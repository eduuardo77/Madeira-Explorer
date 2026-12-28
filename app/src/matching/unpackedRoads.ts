/**
 * The decoded road network as one block of bytes, and back (T-384).
 *
 * Decoding `content/roads.json` cost about 1.2 s of the P30's JavaScript thread
 * at every launch, spread over 2.7 s. The result is flat arrays of numbers, so
 * it can be written to a file as it stands and read back with nothing to work
 * out: each array is a view into the file's bytes.
 *
 * WHY THE PHONE WRITES IT AND THE APP DOES NOT SHIP IT
 * ----------------------------------------------------
 * Ready-made arrays are about 15 MB, 8 MB compressed, against 1.5 MB for the
 * JSON: some 7 MB more to download for every user. The phone decodes once
 * after an install or an update and keeps the result in its cache.
 *
 * ⚠ **Refused on any doubt**, and then the JSON is decoded as before: another
 * version or layout, a file cut short, a page of zeros. A wrong network would
 * light wrong roads, which is far worse than a slow launch.
 *
 * Pure. Tested in `unpackedRoads.test.ts`; the file is `unpackedRoadsFile.ts`.
 */

import type { RoadGraph } from './roadGraph.ts';

/**
 * ⚠ Raise it whenever `decodeRoadGraph` or this layout gives different numbers
 * for the same file, or phones keep the old ones. The test fails when they
 * change without it.
 */
export const UNPACKED_FORMAT = 1;

const MAGIC = 0x4252554d; // "BRUM"
/** One word in this many is summed: at least two in every 4 KB page of the file. */
const CHECK_STRIDE = 499;

const ARRAYS = {
  edgeFrom: Int32Array,
  edgeTo: Int32Array,
  edgeLength: Float64Array,
  kindIndex: Uint8Array,
  pointStart: Int32Array,
  lat: Float64Array,
  lon: Float64Array,
  along: Float64Array,
  adjStart: Int32Array,
  adjEdge: Int32Array,
  cellStart: Int32Array,
  cellSegment: Int32Array,
  pointEdge: Int32Array,
  kindCodes: Uint8Array,
  oneway: Uint8Array,
} as const;
type Name = keyof typeof ARRAYS;
const NAMES = Object.keys(ARRAYS) as Name[];

type Header = {
  format: number;
  version: string;
  nodeCount: number;
  edgeCount: number;
  south: number;
  west: number;
  cellDeg: number;
  rows: number;
  cols: number;
  lengths: Record<Name, number>;
};

const aligned = (bytes: number) => Math.ceil(bytes / 8) * 8;

function codesOf(text: string): Uint8Array {
  const codes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i += 1) codes[i] = text.charCodeAt(i);
  return codes;
}

function textOf(codes: Uint8Array): string {
  let text = '';
  for (let i = 0; i < codes.length; i += 4096) {
    text += String.fromCharCode.apply(null, codes.subarray(i, i + 4096) as unknown as number[]);
  }
  return text;
}

/** The last word: what the file's sampled words add up to. */
function checkOf(words: Int32Array): number {
  let sum = 17;
  for (let i = 0; i < words.length - 1; i += CHECK_STRIDE) sum = (Math.imul(sum, 31) + words[i]) | 0;
  return sum;
}

export function packGraph(graph: RoadGraph): Uint8Array {
  const { grid } = graph;
  const arrays: Record<Name, Int32Array | Float64Array | Uint8Array> = {
    edgeFrom: graph.edgeFrom,
    edgeTo: graph.edgeTo,
    edgeLength: graph.edgeLength,
    kindIndex: graph.kindIndex,
    pointStart: graph.pointStart,
    lat: graph.lat,
    lon: graph.lon,
    along: graph.along,
    adjStart: graph.adjStart,
    adjEdge: graph.adjEdge,
    cellStart: grid.cellStart,
    cellSegment: grid.cellSegment,
    pointEdge: grid.pointEdge,
    kindCodes: codesOf(graph.edgeKindCodes),
    oneway: codesOf(graph.edgeOneway),
  };
  const lengths = {} as Record<Name, number>;
  for (const name of NAMES) lengths[name] = arrays[name].length;
  const header: Header = {
    format: UNPACKED_FORMAT,
    version: graph.version,
    nodeCount: graph.nodeCount,
    edgeCount: graph.edgeCount,
    south: grid.south,
    west: grid.west,
    cellDeg: grid.cellDeg,
    rows: grid.rows,
    cols: grid.cols,
    lengths,
  };
  const head = codesOf(JSON.stringify(header));
  let at = aligned(8 + head.length);
  let total = at + 8;
  for (const name of NAMES) total += aligned(arrays[name].byteLength);

  const bytes = new Uint8Array(total);
  const words = new Int32Array(bytes.buffer);
  words[0] = MAGIC;
  words[1] = head.length;
  bytes.set(head, 8);
  for (const name of NAMES) {
    const array = arrays[name];
    bytes.set(new Uint8Array(array.buffer, array.byteOffset, array.byteLength), at);
    at += aligned(array.byteLength);
  }
  words[words.length - 2] = MAGIC;
  words[words.length - 1] = checkOf(words);
  return bytes;
}

/** The network in `bytes`, or null when they are not exactly this version's. */
export function unpackGraph(bytes: Uint8Array, version: string): RoadGraph | null {
  if (bytes.byteLength < 24 || bytes.byteLength % 8 !== 0) return null;
  // A view of 8-byte numbers must start on a multiple of 8.
  const whole = bytes.byteOffset % 8 === 0 ? bytes : bytes.slice();
  const words = new Int32Array(whole.buffer, whole.byteOffset, whole.byteLength / 4);
  if (words[0] !== MAGIC || words[words.length - 2] !== MAGIC || words[words.length - 1] !== checkOf(words)) return null;
  if (words[1] <= 0 || words[1] > 4096 || 8 + words[1] > whole.byteLength) return null;

  let header: Header;
  try {
    header = JSON.parse(textOf(whole.subarray(8, 8 + words[1]))) as Header;
  } catch {
    return null;
  }
  if (header.format !== UNPACKED_FORMAT || header.version !== version) return null;

  let at = aligned(8 + words[1]);
  const spans = {} as Record<Name, { at: number; length: number }>;
  for (const name of NAMES) {
    const length = header.lengths[name];
    spans[name] = { at: whole.byteOffset + at, length };
    at += aligned(length * ARRAYS[name].BYTES_PER_ELEMENT);
  }
  if (at + 8 !== whole.byteLength) return null;
  const ints = (name: Name) => new Int32Array(whole.buffer as ArrayBuffer, spans[name].at, spans[name].length);
  const reals = (name: Name) => new Float64Array(whole.buffer as ArrayBuffer, spans[name].at, spans[name].length);
  const codes = (name: Name) => new Uint8Array(whole.buffer as ArrayBuffer, spans[name].at, spans[name].length);

  const lat = reals('lat');
  return {
    version: header.version,
    nodeCount: header.nodeCount,
    edgeCount: header.edgeCount,
    edgeFrom: ints('edgeFrom'),
    edgeTo: ints('edgeTo'),
    edgeLength: reals('edgeLength'),
    edgeKindCodes: textOf(codes('kindCodes')),
    kindIndex: codes('kindIndex'),
    edgeOneway: textOf(codes('oneway')),
    pointStart: ints('pointStart'),
    lat,
    lon: reals('lon'),
    along: reals('along'),
    adjStart: ints('adjStart'),
    adjEdge: ints('adjEdge'),
    grid: {
      south: header.south,
      west: header.west,
      cellDeg: header.cellDeg,
      rows: header.rows,
      cols: header.cols,
      cellStart: ints('cellStart'),
      cellSegment: ints('cellSegment'),
      pointEdge: ints('pointEdge'),
      visited: new Int32Array(lat.length),
      query: 0,
    },
  };
}
