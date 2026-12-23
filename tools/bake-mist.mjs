/**
 * The trip video's mist, baked per island (T-369, D-119).
 *
 *     node tools/bake-mist.mjs
 *     → content/mist/<islandId>.json, -mist, -coast, -land .texture (PNG inside)
 *     → content/mist/<islandId>-heights.json, the island's heights about 150 m apart, for the
 *       camera to look from a side that shows the road (`videoRelief.ts`, T-377)
 *
 * The spec: "Bake the mist texture at build time rather than making noise on
 * the phone." The textures are drawn by `app/src/souvenir/videoMist.ts`
 * (`bakeMist`), from each island's municipalities (`content/regions.json`) and
 * the relief the app ships (`app/assets/map/madeira-terrain.pmtiles`, zoom 10,
 * terrarium PNGs), so the peaks that stand above the mist are the real ones.
 * The JSON keeps the box and size the textures were drawn to; the video's job
 * drapes them by it.
 *
 * Re-run after the regions or the relief change. Same input, same files.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { readTiles } from './lib/pmtiles.mjs';

process.removeAllListeners('warning');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'app', 'package.json'));
const { PNG } = require('pngjs');
const { bakeMist, canvasSize, islandBox, latOfRow, mainBody, rasterize } = await import(pathToFileURL(path.join(root, 'app/src/souvenir/videoMist.ts')).href);

const RELIEF_ZOOM = 10;
/** The heights the sight lines are walked over come from the finest relief: at zoom 10 the ridges that hide a road are gone. */
const HEIGHTS_ZOOM = 12;

/** A tile's id in a PMTiles archive (spec v3: zoom by zoom, a Hilbert curve inside each). */
function tileId(z, x, y) {
  let acc = 0;
  for (let t = 0; t < z; t += 1) acc += 4 ** t;
  const xy = [x, y];
  let d = 0;
  for (let s = 2 ** z / 2; s > 0; s /= 2) {
    const rx = (xy[0] & s) > 0 ? 1 : 0;
    const ry = (xy[1] & s) > 0 ? 1 : 0;
    d += s * s * ((3 * rx) ^ ry);
    if (ry === 0) {
      if (rx === 1) {
        xy[0] = s - 1 - xy[0];
        xy[1] = s - 1 - xy[1];
      }
      [xy[0], xy[1]] = [xy[1], xy[0]];
    }
  }
  return acc + d;
}

const relief = readTiles(readFileSync(path.join(root, 'app/assets/map/madeira-terrain.pmtiles')));
const byId = new Map(relief.tiles.map((t) => [t.tileId, t.bytes]));
const decoded = new Map();
function reliefTile(x, y, z) {
  const key = `${z}/${x}/${y}`;
  if (!decoded.has(key)) {
    const bytes = byId.get(tileId(z, x, y));
    decoded.set(key, bytes ? PNG.sync.read(Buffer.from(bytes)) : null);
  }
  return decoded.get(key);
}
/** Metres above the sea at (lon, lat), from the relief; 0 where it has no tile. */
function elevationAt(lon, lat, z = RELIEF_ZOOM) {
  const n = 2 ** z;
  const fx = ((lon + 180) / 360) * n;
  const m = Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  const fy = ((1 - m / Math.PI) / 2) * n;
  const tile = reliefTile(Math.floor(fx), Math.floor(fy), z);
  if (!tile) return 0;
  const px = Math.min(tile.width - 1, Math.floor((fx - Math.floor(fx)) * tile.width));
  const py = Math.min(tile.height - 1, Math.floor((fy - Math.floor(fy)) * tile.height));
  const i = (py * tile.width + px) * 4;
  return Math.max(0, tile.data[i] * 256 + tile.data[i + 1] + tile.data[i + 2] / 256 - 32768);
}

const regions = JSON.parse(readFileSync(path.join(root, 'content/regions.json'), 'utf8'));
const islands = new Map();
for (const f of regions.features) {
  const id = f.properties.islandId;
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  islands.set(id, [...(islands.get(id) ?? []), ...polys]);
}

const out = path.join(root, 'content', 'mist');
mkdirSync(out, { recursive: true });
const png = (rgba, width, height) => {
  const p = new PNG({ width, height });
  p.data = Buffer.from(rgba.buffer, rgba.byteOffset, rgba.byteLength);
  // No colour under a transparent pixel: it never draws (a canvas works in
  // premultiplied alpha) and the noise cost the mist PNG 0.6 MB (17 Dec).
  for (let i = 0; i < p.data.length; i += 4) if (p.data[i + 3] === 0) p.data[i] = p.data[i + 1] = p.data[i + 2] = 0;
  return PNG.sync.write(p, { colorType: 6 });
};

for (const [id, all] of islands) {
  // The main body only: a municipality may own islands far out at sea.
  const polygons = mainBody(all);
  const box = islandBox(polygons.map((rings) => rings[0]));
  const size = canvasSize(box);
  const land = rasterize(polygons, box, size);
  const elevation = new Float32Array(size.width * size.height);
  let highest = 0;
  for (let y = 0; y < size.height; y += 1) {
    const lat = latOfRow(box, size, y + 0.5);
    for (let x = 0; x < size.width; x += 1) {
      const lon = box.west + ((x + 0.5) / size.width) * (box.east - box.west);
      const e = elevationAt(lon, lat);
      elevation[y * size.width + x] = e;
      highest = Math.max(highest, e);
    }
  }
  const t0 = Date.now();
  const baked = bakeMist({ land, elevation, width: size.width, height: size.height });
  const files = { mist: baked.mist, coast: baked.coast, land: baked.land };
  const sizes = {};
  for (const [name, rgba] of Object.entries(files)) {
    const bytes = png(rgba, size.width, size.height);
    // PNG inside, but not named one: Metro would ship a .png as an Android
    // drawable, which expo-asset hands back as a resource name, not a file the
    // video's page can read (found on the P30, 17 Dec). See metro.config.js.
    writeFileSync(path.join(out, `${id}-${name}.texture`), bytes);
    sizes[name] = Math.round(bytes.length / 1024);
  }
  const round = (v) => Math.round(v * 1e5) / 1e5;
  writeFileSync(
    path.join(out, `${id}.json`),
    `${JSON.stringify({ box: { west: round(box.west), south: round(box.south), east: round(box.east), north: round(box.north) }, width: size.width, height: size.height }, null, 1)}\n`,
  );
  // The heights: 8 m to a byte (2,040 m at most), over the same box. 200 m apart was too
  // coarse: it lost the ridges in front of the Levada do Furado (T-377).
  const HEIGHT_M = 150;
  const rows = Math.ceil(((box.north - box.south) * 111_320) / HEIGHT_M) + 1;
  const columns = Math.ceil(((box.east - box.west) * 111_320 * Math.cos((((box.north + box.south) / 2) * Math.PI) / 180)) / HEIGHT_M) + 1;
  const heights = Buffer.alloc(rows * columns);
  const b = { west: round(box.west), south: round(box.south), east: round(box.east), north: round(box.north) };
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < columns; i += 1) {
      heights[j * columns + i] = Math.min(255, Math.round(elevationAt(b.west + (i / (columns - 1)) * (b.east - b.west), b.south + (j / (rows - 1)) * (b.north - b.south), HEIGHTS_ZOOM) / 8));
    }
  }
  writeFileSync(path.join(out, `${id}-heights.json`), `${JSON.stringify({ ...b, width: columns, height: rows, stepM: 8, heights: heights.toString('base64') })}\n`);
  console.log(`${id}: ${size.width} x ${size.height}, highest ${Math.round(highest)} m, baked in ${Date.now() - t0} ms, KB ${JSON.stringify(sizes)}`);
}

// The app's list of the baked files (T-369 phase 4): Metro bundles only what a
// `require` names, so the island ids are written here from content, never typed
// into app/ by hand (D-017).
const ids = [...islands.keys()].sort();
const entry = (id) => [
  `  '${id}': {`,
  `    meta: require('../../../content/mist/${id}.json'),`,
  `    mist: require('../../../content/mist/${id}-mist.texture'),`,
  `    coast: require('../../../content/mist/${id}-coast.texture'),`,
  `    land: require('../../../content/mist/${id}-land.texture'),`,
  `    heights: require('../../../content/mist/${id}-heights.json'),`,
  '  },',
].join('\n');
writeFileSync(
  path.join(root, 'app/src/souvenir/mistFiles.generated.ts'),
  [
    '// Written by tools/bake-mist.mjs from content/mist/: do not edit.',
    '/* eslint-disable @typescript-eslint/no-require-imports */',
    "import type { ReliefFile } from './videoRelief';",
    'export const MIST_FILES: Record<string, { meta: { box: { west: number; south: number; east: number; north: number }; width: number; height: number }; mist: number; coast: number; land: number; heights: ReliefFile }> = {',
    ...ids.map(entry),
    '};',
    '',
  ].join('\n'),
);
