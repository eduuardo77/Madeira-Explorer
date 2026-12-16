/**
 * The exported video's map colours (T-329, D-112), laid over the August
 * MapLibre light style (`assets/map/light.json`). Until T-367 they copied the
 * Google map the app shows; now a landscape of their own (below).
 *
 * August's colours were muted on purpose, to keep the trace first on a map in
 * use (D-026); a video is looked at, not used. Chosen in the sketch
 * (`tools/lib/video-natural-page.html`), which reads this file too.
 *
 * Pure: a style document in, a recoloured copy out.
 */

/** Minor roads: hidden. At the video's distance they laid a white web over the island. */
const MINOR_ROADS = [
  'roads_other', 'roads_minor_service', 'roads_minor', 'roads_minor_service_casing', 'roads_minor_casing',
  'roads_link', 'roads_link_casing', 'roads_pier', 'roads_bridges_other', 'roads_bridges_minor',
  'roads_bridges_other_casing', 'roads_bridges_minor_casing', 'roads_bridges_link', 'roads_bridges_link_casing',
];
/** Main roads: kept faint, so the lit road is the one that reads. */
const MAIN_ROADS = [
  'roads_major', 'roads_major_casing_early', 'roads_major_casing_late', 'roads_highway', 'roads_highway_casing_early',
  'roads_highway_casing_late', 'roads_bridges_major', 'roads_bridges_major_casing', 'roads_bridges_highway',
  'roads_bridges_highway_casing',
];

/**
 * `layer id|paint property` to its value.
 *
 * ⚠ **Redrawn 15 Dec 2026 (T-367; the lead: "it looks really bland... it
 * should be something appealing to the eye").** The near-Google colours (pale
 * cyan sea, near-white land, hillshade 0.42) read as a washed-out copy of the
 * app's map. Now a landscape: a deep Atlantic blue, lush greens, the relief
 * shaded at 0.9 with dark green shadows lit from the north-west, and the road
 * web gone but for faint main roads. Chosen live on the P30's renderer against
 * three other looks (`tools/out/t367/`).
 */
export const VIDEO_PALETTE: Readonly<Record<string, unknown>> = {
  'background|background-color': '#2687C2',
  'water|fill-color': '#2687C2',
  'earth|fill-color': '#D3E0B8',
  'landcover|fill-color': [
    'match', ['get', 'kind'],
    'grassland', '#AED08A', 'barren', '#D6C9A2', 'urban_area', '#E4DECB', 'farmland', '#B6D88A',
    'glacier', '#F7F7F5', 'scrub', '#8CC170', '#62A853',
  ],
  'landuse_park|fill-color': ['case', ['==', ['get', 'kind'], 'wood'], '#579E4B', '#7FBC69'],
  'landuse_urban_green|fill-color': '#7FBC69',
  'landuse_beach|fill-color': '#F4DE9E',
  'terrain_hillshade|hillshade-exaggeration': 0.9,
  'terrain_hillshade|hillshade-shadow-color': '#183020',
  'terrain_hillshade|hillshade-accent-color': '#24402C',
  'terrain_hillshade|hillshade-highlight-color': '#F1F5D8',
  'terrain_hillshade|hillshade-illumination-direction': 315,
  // The island's own name, italic across its middle: odd over the island it names (T-367).
  'earth_label_islands|text-opacity': 0,
  'places_locality|text-color': '#404040',
  'places_locality|text-halo-color': '#FFFFFF',
  // The names stand over the trip's roads, which the 3D map drapes under them.
  'places_locality|text-halo-width': 1.6,
  ...Object.fromEntries(MINOR_ROADS.map((id) => [`${id}|line-opacity`, 0])),
  ...Object.fromEntries(MAIN_ROADS.map((id) => [`${id}|line-opacity`, 0.38])),
};

/**
 * Layer filters for the video. Place names: towns only (shown from zoom 8, or
 * ranked 5 and up by population). The villages crowded the frame and, near
 * its sides, were cut mid-word ("rral das Freiras"); the trip's roads and the
 * towns are what the frame is for (T-367).
 */
export const VIDEO_FILTERS: Readonly<Record<string, unknown>> = {
  places_locality: [
    'all',
    ['==', ['get', 'kind'], 'locality'],
    ['any', ['<=', ['get', 'min_zoom'], 8], ['>=', ['get', 'population_rank'], 5]],
  ],
};

type Layer = { id: string; paint?: Record<string, unknown>; filter?: unknown };

/** The style with the video's colours and filters; layers neither names are untouched. */
export function applyVideoPalette<T extends { layers: Layer[] }>(style: T): T {
  const byLayer = new Map<string, Record<string, unknown>>();
  for (const [key, value] of Object.entries(VIDEO_PALETTE)) {
    const [id, property] = key.split('|');
    byLayer.set(id, { ...(byLayer.get(id) ?? {}), [property]: value });
  }
  return {
    ...style,
    layers: style.layers.map((layer) => {
      const paint = byLayer.get(layer.id);
      const filter = VIDEO_FILTERS[layer.id];
      const painted = paint === undefined ? layer : { ...layer, paint: { ...(layer.paint ?? {}), ...paint } };
      return filter === undefined ? painted : { ...painted, filter };
    }),
  };
}

/**
 * The video on satellite ground (T-367; the lead, 15 Dec 2026, chose the frame
 * with it, `tools/out/t367/satellite-try.jpg`): Sentinel-2 cloudless 2016 by
 * EOX, under the relief's shading. As tried on the P30: the land's own fills
 * and every map line hidden (the faint main roads laid a white web over the
 * photo), the shading eased to 0.3 so the photo's own shadows lead, the photo
 * a little warmer and brighter, and the sea kept the video's blue over it.
 *
 * Pure: a style and the pack's `pmtiles://` URL in, a copy out.
 */
export function applyVideoSatellite<T extends { layers: Layer[]; sources: Record<string, unknown> }>(style: T, satelliteUrl: string): T {
  const fills = new Set(['landcover', 'landuse_park', 'landuse_urban_green', 'landuse_beach']);
  const layers: Layer[] = [];
  for (const layer of style.layers) {
    if (layer.id === 'terrain_hillshade') {
      layers.push({
        id: 'satellite', type: 'raster', source: 'satellite',
        paint: { 'raster-saturation': 0.25, 'raster-contrast': 0.12, 'raster-brightness-min': 0.1 },
      } as Layer);
      layers.push({ ...layer, paint: { ...(layer.paint ?? {}), 'hillshade-exaggeration': 0.3 } });
    } else if (fills.has(layer.id) || (layer as { type?: string }).type === 'line') {
      layers.push({ ...layer, layout: { ...((layer as { layout?: Record<string, unknown> }).layout ?? {}), visibility: 'none' } } as Layer);
    } else {
      layers.push(layer);
    }
  }
  return { ...style, sources: { ...style.sources, satellite: { type: 'raster', url: satelliteUrl, tileSize: 256 } }, layers };
}

/** The trip video's colours (T-369, D-119), the design system's `trip-*` tokens. */
export const TRIP_COLOURS = {
  sea: '#0a375c',
  seaShallow: '#227eb0',
  mist: '#ecf4fa',
  trace: '#ff6216',
  traceCore: '#ffe8b0',
  traceCasing: '#6e260c',
} as const;

/**
 * The trip video's ground (T-369; the lead approved the look on 16 Dec 2026):
 * on top of `applyVideoSatellite`, the sea dark (`trip-sea`), the photo a little
 * richer and warmer than the bright T-367 look so it holds against the dark sea,
 * the shading deeper with near-black shadows, and no words: the video's own
 * words come in phase 3, and the map's names would fight them.
 *
 * Pure: a satellite style in, a copy out.
 */
export function applyTripLook<T extends { layers: Layer[] }>(style: T): T {
  return {
    ...style,
    layers: style.layers.map((layer) => {
      const type = (layer as { type?: string }).type;
      if (layer.id === 'background') return { ...layer, paint: { ...(layer.paint ?? {}), 'background-color': TRIP_COLOURS.sea } };
      if (layer.id === 'water') return { ...layer, paint: { 'fill-color': TRIP_COLOURS.sea } };
      if (layer.id === 'satellite') {
        return {
          ...layer,
          paint: { 'raster-saturation': 0.42, 'raster-contrast': 0.18, 'raster-brightness-max': 1, 'raster-brightness-min': 0.12, 'raster-hue-rotate': 14 },
        };
      }
      if (layer.id === 'terrain_hillshade') {
        return { ...layer, paint: { ...(layer.paint ?? {}), 'hillshade-exaggeration': 0.55, 'hillshade-shadow-color': '#06121c' } };
      }
      if (type === 'symbol') return { ...layer, layout: { ...((layer as { layout?: Record<string, unknown> }).layout ?? {}), visibility: 'none' } } as Layer;
      return layer;
    }),
  };
}

/**
 * Everything but the trip's island, as one polygon: painted the sea's colour,
 * so the other islands in view do not compete with it. The world with the
 * island's box cut out, from the box the mist was baked to (D-017: no island here).
 */
export function awayFromIsland(box: { west: number; south: number; east: number; north: number }): {
  type: 'Polygon';
  coordinates: [number, number][][];
} {
  const { west, south, east, north } = box;
  return {
    type: 'Polygon',
    coordinates: [
      [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]],
      [[west, south], [west, north], [east, north], [east, south], [west, south]],
    ],
  };
}
