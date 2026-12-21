/**
 * Getting the map's files where the renderer can read them (T-056, T-057).
 *
 * THE PROBLEM THIS SOLVES
 * -----------------------
 * The map is three kinds of file: two PMTiles packs (basemap, terrain) and a
 * directory of font glyphs. They ship inside the app binary (T-057: bundled,
 * not downloaded — at 19 MB the pack is small enough, which D-030 noted
 * reopened that question). But MapLibre Native cannot read them from where
 * they land:
 *
 *   - PMTiles is read by byte range, and Android's bundled-asset reader does
 *     not support range reads. The packs must live on the ordinary
 *     filesystem.
 *   - Glyphs are fetched through a URL template (`.../{fontstack}/{range}`),
 *     which needs a real directory layout to point at.
 *
 * So on first launch this module copies everything once from the bundle into
 * the app's document directory, and hands back `file://` URIs. Subsequent
 * launches verify by size and skip the copy.
 *
 * WHY THE COPY IS VERSION-KEYED
 * -----------------------------
 * An app update can carry a new tile pack. The files are copied into a
 * directory named after the content revision below, so an update with a new
 * revision starts clean, and stale revisions are deleted. Bump the revision
 * whenever any bundled map file changes.
 *
 * WHY THE CACHE DIRECTORY AND NOT THE DOCUMENT DIRECTORY
 * -----------------------------------------------------
 * Because of backups (ARCHITECTURE §4a). 19 MB of regenerable tiles must never
 * compete with the user's trip history for backup space — Android's auto-backup
 * cap can be blown by the pack alone, and exceeding it can fail the *entire*
 * backup, losing the one thing that cannot be recovered (D-010).
 *
 * The document directory would need two different platform-specific exclusions
 * to achieve that (an iCloud "do not back up" attribute on iOS, an XML rule on
 * Android) which must then be kept in step with this file forever. The cache
 * directory is excluded from backup by both platforms *by construction*.
 *
 * The trade is that either OS may purge these files, and a user may clear them
 * from system settings. That is harmless here and self-healing: the source is
 * the app binary, which is always present, so the next call simply copies them
 * again — no network, works up a levada in airplane mode. Regenerable data in
 * the regenerable place.
 */

import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import { keptWhileIntact, type KeptFile } from './keptFiles';

/** Bump when any bundled map asset changes. Keep in step with an app release. */
// 2 (T-329, 25 Nov 2026): the tiles cut to zoom 11 for the video, 19.1 MB to 5.6 MB
// (`tools/cut-video-tiles.mjs`); a phone holding revision 1's copies drops them.
// 3 (T-367, 15 Dec 2026): the relief rebuilt from the regional 5 m terrain model, to zoom 12
// (about 32 m a point; `tiles/pipeline/build-terrain-regional.py`), 4.8 MB to 6.7 MB.
// 4 (T-367, 15 Dec 2026): the video's satellite ground, Sentinel-2 cloudless 2016 by EOX, z7 to 13,
// 2.5 MB (`tiles/pipeline/build-satellite.py`).
export const MAP_CONTENT_REVISION = 4;

/**
 * Every bundled map file, spelled out one `require` at a time.
 *
 * Metro resolves `require` calls statically at build time, so this cannot be
 * a loop over a directory listing — there is no directory to list at runtime,
 * only assets the bundler was told about individually.
 */
const PACK_MODULES: { name: string; module: number }[] = [
  { name: 'madeira.pmtiles', module: require('../../assets/map/madeira.pmtiles') },
  {
    name: 'madeira-terrain.pmtiles',
    module: require('../../assets/map/madeira-terrain.pmtiles'),
  },
  // The video's ground only; the app's own map stays drawn.
  {
    name: 'madeira-satellite.pmtiles',
    module: require('../../assets/map/madeira-satellite.pmtiles'),
  },
];

const GLYPH_MODULES: { stack: string; range: string; module: number }[] = [
  // prettier-ignore
  { stack: 'Noto Sans Regular', range: '0-255', module: require('../../assets/map/fonts/Noto Sans Regular/0-255.pbf') },
  // prettier-ignore
  { stack: 'Noto Sans Regular', range: '256-511', module: require('../../assets/map/fonts/Noto Sans Regular/256-511.pbf') },
  // prettier-ignore
  { stack: 'Noto Sans Medium', range: '0-255', module: require('../../assets/map/fonts/Noto Sans Medium/0-255.pbf') },
  // prettier-ignore
  { stack: 'Noto Sans Medium', range: '256-511', module: require('../../assets/map/fonts/Noto Sans Medium/256-511.pbf') },
  // prettier-ignore
  { stack: 'Noto Sans Italic', range: '0-255', module: require('../../assets/map/fonts/Noto Sans Italic/0-255.pbf') },
  // prettier-ignore
  { stack: 'Noto Sans Italic', range: '256-511', module: require('../../assets/map/fonts/Noto Sans Italic/256-511.pbf') },
];

export type MapAssetUris = {
  /** `pmtiles://file://...` — ready to substitute into the style template. */
  tilesUrl: string;
  terrainUrl: string;
  /** The video's satellite ground (`videoPalette.applyVideoSatellite`). */
  satelliteUrl: string;
  /** `file://.../fonts` — the glyph template root, no trailing slash. */
  glyphsRoot: string;
};

/**
 * Copy one bundled asset to `destination` unless an identical-size copy is
 * already there. Size is a cheap integrity check, not a strong one — the
 * revision directory is what actually guarantees freshness across updates.
 */
export async function ensureCopied(module: number, destination: File): Promise<void> {
  const asset = Asset.fromModule(module);
  // In a development build the "bundled" asset may actually live on the Metro
  // server; downloadAsync guarantees a local file either way. In a release
  // build it resolves to the file inside the binary without copying.
  await asset.downloadAsync();
  if (asset.localUri === null) {
    throw new Error(`asset ${asset.name} has no local file after download`);
  }

  const source = new File(asset.localUri);
  // A bundled image comes back as an Android drawable's name, not a file, and
  // copying it did nothing without a word (the trip video's mist, 17 Dec).
  if (!source.exists) {
    throw new Error(`asset ${asset.name} is not a readable file (${asset.localUri})`);
  }
  if (destination.exists && destination.size === source.size) {
    return;
  }
  // A stale copy is removed first: copying onto it left the old file in place
  // (the satellite pack rebuilt within revision 4, T-367, 15 Dec 2026).
  if (destination.exists) destination.delete();
  source.copy(destination);
}

/**
 * Make every map file readable by the renderer, and return the URIs.
 *
 * Idempotent and safe to call from anywhere that is about to show a map; the
 * work happens once per content revision, and again whenever a file has gone:
 * the system empties the cache under a running app too (T-370).
 */
export const prepareMapAssets: () => Promise<MapAssetUris> = keptWhileIntact(copyMapAssets);

/**
 * The trip video's baked mist for one island (T-369), copied beside the map
 * files so the video's page can read them; their `file://` URIs, or null when
 * the island has none. The cache directory is the current revision's, so an
 * old revision's copies go with it.
 */
export async function prepareMistAssets(
  files: { mist: number; coast: number; land: number },
  islandId: string
): Promise<{ mist: string; coast: string; land: string }> {
  const dir = new Directory(Paths.cache, 'map', `v${MAP_CONTENT_REVISION}`, 'mist');
  dir.create({ intermediates: true, idempotent: true });
  const uris = { mist: '', coast: '', land: '' };
  for (const name of ['mist', 'coast', 'land'] as const) {
    const file = new File(dir, `${islandId}-${name}.png`);
    await ensureCopied(files[name], file);
    uris[name] = file.uri;
  }
  return uris;
}

async function copyMapAssets(): Promise<{ value: MapAssetUris; files: KeptFile[] }> {
  const files: KeptFile[] = [];
  const copy = async (module: number, file: File) => {
    await ensureCopied(module, file);
    files.push({ sizeNow: () => (file.exists ? file.size : null) });
  };

  const mapRoot = new Directory(Paths.cache, 'map');
  const revisionDir = new Directory(mapRoot, `v${MAP_CONTENT_REVISION}`);

  // A previous revision's files are dead weight the moment this one exists;
  // delete rather than strand 19 MB on the user's phone.
  if (mapRoot.exists) {
    for (const entry of mapRoot.list()) {
      if (entry instanceof Directory && entry.name !== `v${MAP_CONTENT_REVISION}`) {
        entry.delete();
      }
    }
  }
  revisionDir.create({ intermediates: true, idempotent: true });

  for (const pack of PACK_MODULES) {
    await copy(pack.module, new File(revisionDir, pack.name));
  }

  const fontsDir = new Directory(revisionDir, 'fonts');
  for (const glyph of GLYPH_MODULES) {
    const stackDir = new Directory(fontsDir, glyph.stack);
    stackDir.create({ intermediates: true, idempotent: true });
    await copy(
      glyph.module,
      new File(stackDir, `${glyph.range}.pbf`)
    );
  }

  const value = {
    // MapLibre Native wants the inner URL fully specified: pmtiles://file://…
    tilesUrl: `pmtiles://${new File(revisionDir, 'madeira.pmtiles').uri}`,
    terrainUrl: `pmtiles://${new File(revisionDir, 'madeira-terrain.pmtiles').uri}`,
    satelliteUrl: `pmtiles://${new File(revisionDir, 'madeira-satellite.pmtiles').uri}`,
    glyphsRoot: fontsDir.uri,
  };
  return { value, files };
}
