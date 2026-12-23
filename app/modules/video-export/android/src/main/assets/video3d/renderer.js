/**
 * The video you keep, on a 3D map (T-329, D-112; the lead, 25 Nov 2026: "do the
 * video on a 3d map with orographic/terrain features").
 *
 * MapLibre Android has no 3D terrain; MapLibre GL JS has, so the video is drawn
 * here, in a WebView the app hosts (`BrumaVideoView.kt`), and encoded here too:
 *
 *   - the map: Bruma's own tiles and relief (D-112), the relief raised as
 *     terrain, the trip's roads a layer draped over it, under the place names;
 *   - the overlay (title, figures, stamp names, the pen, the watermark, the end
 *     card) drawn on a canvas over it, as `videoOverlay.ts` plans each frame;
 *   - saving: frame by frame onto one canvas, encoded by the phone's video
 *     encoder (WebCodecs), muxed to MP4, and handed to the app in pieces.
 *
 * What shows and when is all in the job (`app/src/souvenir/videoJob.ts`); this
 * file decides how it looks. Measures are points of the 360 x 640 frame.
 *
 * Since T-369 (D-119, the look the lead approved on 16 Dec 2026): a dark sea,
 * mist over what the trip has not reached, cleared by the road as the pen draws
 * it, the road glowing from its first metre, and the camera turning round the
 * island (the job's bearing). The words (phase 3): Inter, white and 72%, inside
 * the Reels safe area, as the design system's `bruma-trip*` lays them out.
 */
'use strict';

const W = 360;
const H = 640;
/** How far the relief is raised: Madeira's 1,862 m read at the whole island's distance. */
const EXAGGERATION = 1.8;
/** The design system's `trip-*` colours (`map/videoPalette.ts`, TRIP_COLOURS). */
const TRACE = '#ff6216';
const TRACE_CORE = '#ffe8b0';
const TRACE_CASING = '#6e260c';
const SEA = '#0a375c';
/** What the road clears, metres (`souvenir/videoMist.ts`: MIST_CLEAR, DIM_CLEAR, DIM_COLOUR). */
const MIST_CLEAR = [{ widthM: 4400, blurM: 950 }, { widthM: 2900, blurM: 670 }];
const DIM_CLEAR = { widthM: 5400, blurM: 1100 };
const DIM_COLOUR = 'rgba(30,42,56,0.42)';
/** The design system's `on-field` and `on-field-soft`. */
const ON = 'rgba(255,255,255,1)';
const SOFT = 'rgba(255,255,255,0.72)';
const FONT = 'Inter, sans-serif';
/**
 * The Reels safe area, points of the 360 x 640 frame: the design system's
 * `reel-safe-*` (270, 670, 65 and 120 of 1080 x 1920) over 3. Everything
 * readable but the place names and the stamps stays inside it. Text starts at
 * `card-margin`, 86 / 3.
 */
const SAFE = { top: 90, bottom: H - 670 / 3, left: 65 / 3, right: W - 40 };
const MARGIN = 86 / 3;
/** Where this file is served from: the fonts sit beside it. */
const BASE = document.currentScript ? new URL('.', document.currentScript.src).href : location.href;

let job = null;
let map = null;
let icon = null;
/** The job's stamps as images, by place id. */
let stampImages = new Map();
let playing = false;
let exporting = null;
let startedAt = 0;
const overlay = document.getElementById('overlay');
const stage = document.getElementById('stage');

/** Messages to the app (`BrumaVideoView.kt`), or the console in a browser. */
const app = window.BrumaNative ?? {
  ready() {}, progress() {}, chunk() {}, done(r) { console.log('done', r); }, failed(m) { console.error(m); }, log(m) { console.log(m); },
};

window.addEventListener('error', (e) => app.log(`error: ${e.message} at ${e.lineno}:${e.colno}`));
window.addEventListener('unhandledrejection', (e) => app.log(`rejection: ${e.reason && (e.reason.stack || e.reason.message) || e.reason}`));

// --- the page fills the view -------------------------------------------------

function fit() {
  const s = Math.min(window.innerWidth / W, window.innerHeight / H) || 1;
  stage.style.transform = `scale(${s})`;
  return s;
}
// The app lays the view out after the page has loaded, and may again: re-fit on every change of size.
new ResizeObserver(() => { fit(); if (map && !exporting) setPreviewRatio(); }).observe(document.documentElement);

function setPreviewRatio() {
  const r = window.devicePixelRatio * fit();
  map.setPixelRatio(r);
  overlay.width = Math.round(W * r);
  overlay.height = Math.round(H * r);
}

// --- loading -----------------------------------------------------------------

/**
 * Called by the app with the job, the map style, the app's icon (a data URL)
 * and, when the job has a mist, its baked textures' URLs: { mist, coast, land }.
 */
function load(jobData, style, iconUrl, mistUrls) {
  // One load at a time, and only the latest asked for: the view calls this
  // again when the job or the style changes, and two loads at once each made
  // a map, the first left drawing behind the second (found 17 Dec).
  const seq = ++loadSeq;
  loadChain = loadChain.then(() => (seq === loadSeq ? loadNow(jobData, style, iconUrl, mistUrls) : undefined));
  return loadChain;
}
let loadSeq = 0;
let loadChain = Promise.resolve();

async function loadNow(jobData, style, iconUrl, mistUrls) {
  try {
    job = jobData;
    planDetail(job.frames);
    icon = iconUrl ? await image(iconUrl) : null;
    // Inter before the first overlay is painted: a canvas draws with whatever is loaded.
    await loadFonts();
    stampImages = new Map();
    await Promise.all((job.stamps || []).map(async (s) => {
      const img = await image(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(s.svg)}`);
      if (img) stampImages.set(s.id, { img, tiltDeg: s.tiltDeg }); else app.log(`stamp ${s.id}: did not load`);
    }));
    // On the phone the job carries its textures' file URIs (T-369 phase 4),
    // served by the page's own origin as the map files are.
    const urls = mistUrls || (job.mist && job.mist.urls && Object.fromEntries(Object.entries(job.mist.urls)
      .map(([k, v]) => [k, String(v).replace(/^file:\/\/.*?\/cache\//, `${location.origin}/cache/`)])));
    await buildMist(urls);
    buildRoads();
    if (map) { map.remove(); map = null; }
    map = await makeMap(style);
    setPreviewRatio();
    resetRoads();
    showFrame(0);
    startedAt = performance.now();
    app.ready();
    if (playing) loop();
  } catch (e) {
    app.failed(`load: ${e && e.message || e}`);
  }
}

let fontsLoaded = null;
function loadFonts() {
  if (fontsLoaded === null) {
    fontsLoaded = Promise.all([['600', 'Inter-SemiBold.woff2'], ['800', 'Inter-ExtraBold.woff2']].map(async ([weight, file]) => {
      const face = new FontFace('Inter', `url(${BASE}fonts/${file})`, { weight });
      await face.load();
      document.fonts.add(face);
    })).then(() => document.fonts.load(`800 20px Inter`)).catch((e) => app.log(`fonts: ${e && e.message || e}`));
  }
  return fontsLoaded;
}

function image(url) {
  return new Promise((resolve) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = () => resolve(null); i.src = url; });
}

/** Archives read whole into memory: the app's server answers whole files, not ranges. */
class WholeFile {
  constructor(url) { this.url = url; this.bytes = fetch(url).then((r) => r.arrayBuffer()); }
  getKey() { return this.url; }
  async getBytes(offset, length) { const b = await this.bytes; return { data: b.slice(offset, offset + length) }; }
}

let protocol = null;

async function makeMap(styleIn) {
  // The app's files, as its server here serves them (`BrumaVideoView.kt`).
  const style = JSON.parse(JSON.stringify(styleIn).replace(/file:\/\/[^"]*?\/cache\//g, `${location.origin}/cache/`));
  if (protocol === null) {
    protocol = new pmtiles.Protocol();
    maplibregl.addProtocol('pmtiles', protocol.tile);
  }
  for (const source of Object.values(style.sources)) {
    if (typeof source.url === 'string' && source.url.startsWith('pmtiles://')) {
      protocol.add(new pmtiles.PMTiles(new WholeFile(source.url.slice('pmtiles://'.length))));
    }
  }
  // The relief raised: its own source, as MapLibre asks, beside the hillshade's.
  const dem = Object.entries(style.sources).find(([, s]) => s.type === 'raster-dem');
  if (dem) {
    style.sources.relief = { ...dem[1] };
    style.terrain = { source: 'relief', exaggeration: EXAGGERATION };
  }
  // The mist, the dark on the land not yet reached, and the coast's light:
  // canvases draped over the relief, one source per tile they cross (`drapePieces`).
  if (mist) {
    for (const layer of ['coast', 'dim', 'mist']) {
      mist.pieces.forEach((piece, k) => {
        const id = `${layer}-${k}`;
        style.sources[id] = {
          type: 'canvas', canvas: piece.canvases[layer], animate: false,
          coordinates: [[piece.west, piece.north], [piece.east, piece.north], [piece.east, piece.south], [piece.west, piece.south]],
        };
        style.layers.push({ id, type: 'raster', source: id, paint: { 'raster-fade-duration': 0, 'raster-opacity': layer === 'coast' ? 0.8 : 1 } });
      });
    }
    // The other islands in view: the sea's colour, so the trip's island stands alone.
    const { west, south, east, north } = job.mist.box;
    style.sources.away = { type: 'geojson', data: { type: 'Polygon', coordinates: [
      [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]],
      [[west, south], [west, north], [east, north], [east, south], [west, south]],
    ] } };
    style.layers.push({ id: 'away', type: 'fill', source: 'away', paint: { 'fill-color': SEA } });
  }
  // The trip's road on top: a glow from its first metre, a dark casing, the orange, a light core.
  // MapLibre's own simplification, on pieces long enough to survive it (`buildRoads`).
  style.sources.trip = { type: 'geojson', data: roadData };
  const width = (k) => ['interpolate', ['linear'], ['zoom'], 8, 2.2 * k, 10, 3.2 * k, 12, 4.6 * k];
  const on = ['boolean', ['feature-state', 'on'], false];
  const line = (id, color, k, opacity, extra = {}) => ({
    id, type: 'line', source: 'trip', layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': color, 'line-width': width(k), 'line-opacity': ['case', on, opacity, 0], ...extra },
  });
  style.layers.push(
    line('trip-glow', TRACE, 4.2, 0.6, { 'line-blur': 7 }),
    line('trip-casing', TRACE_CASING, 1.35, 0.55),
    line('trip', TRACE, 0.85, 1),
    line('trip-core', TRACE_CORE, 0.28, 1),
  );
  const m = new maplibregl.Map({
    container: 'map', style, interactive: false, attributionControl: false, fadeDuration: 0,
    preserveDrawingBuffer: true, maxPitch: 85, center: [job.frames[0][1], job.frames[0][2]], zoom: job.frames[0][3],
  });
  await new Promise((resolve, reject) => { m.once('load', resolve); m.once('error', (e) => reject(e.error || e)); });
  mistSources = mist ? Object.keys(style.sources).filter((id) => /^(coast|dim|mist)-\d+$/.test(id)).map((id) => m.getSource(id)) : [];
  await settled(m, 8000);
  glideCamera(m, job.frames);
  return m;
}

/**
 * The frame's lowering as MapLibre's padding: the centre sits half of it below
 * the middle. MapLibre takes no negative padding, so a raised centre (the last
 * card holds the island higher, above its mark) is padding at the bottom.
 */
function lowered(l) {
  return { top: Math.max(0, l), bottom: Math.max(0, -l), left: 0, right: 0 };
}

/** Waits for the map to draw with its tiles in, `ms` at most. */
function settled(m, ms) {
  return new Promise((resolve) => {
    const done = () => { clearTimeout(timer); resolve(); };
    const timer = setTimeout(done, ms);
    if (m.loaded() && m.areTilesLoaded()) { m.once('render', done); m.triggerRepaint(); } else m.once('idle', done);
  });
}

// --- the roads: one feature per segment, shown by time -------------------------

let roadData = null;
/** [endMs, id] in the order the pen reaches them. */
let segments = [];
/** Each piece's points, [lon, lat], by id: which terrain tiles to redraw when it changes. */
let segmentEnds = [];
/** Each piece's segments, [[lon, lat], [lon, lat]], by id: the mist cleared along them. */
let segmentPairs = [];

/**
 * The shortest piece MapLibre keeps, in Mercator world widths, with a margin:
 * geojson-vt drops a line shorter than its tolerance, 0.375 x 16 / (2^z x 8192)
 * of the world at tile zoom z (about 96 m at zoom 8 here). The tilted camera
 * loads tiles one zoom below its lowest (measured on the P30, 17 Dec: camera
 * 8.7 to 9.5, road tiles 7 to 9).
 */
function shortestKept() {
  const lowest = Math.min(...job.frames.map((f) => f[3]));
  return (1.25 * 6) / (2 ** (Math.floor(lowest) - 1) * 8192);
}

/**
 * The road as pieces in the order the pen reaches them: a stroke's segments
 * joined until each piece outlasts MapLibre's simplification, and shown when the
 * pen reaches its last point.
 *
 * ⚠ Not a feature per segment with no simplification (`tolerance: 0`, 17 Dec):
 * a short trip's 15 to 35 m segments then no longer vanished at island scale,
 * but the whole trip's 52,853 segments kept every vertex at every zoom and its
 * preview fell to 19 fps on the P30 (T-367: 29). Joined, the pieces are long
 * enough to keep, so the simplification can come back (T-369, 17 Dec).
 */
function buildRoads() {
  const features = [];
  segments = [];
  segmentEnds = [];
  segmentPairs = [];
  const minLength = shortestKept();
  const mx = (lon) => lon / 360;
  const my = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI);
  let id = 0;
  for (const stroke of job.strokes) {
    let piece = null;
    const close = () => {
      if (piece === null) return;
      features.push({ type: 'Feature', id, properties: {}, geometry: { type: 'LineString', coordinates: piece.points } });
      segments.push([piece.t, id]);
      segmentEnds.push(piece.points);
      segmentPairs.push(piece.pairs);
      id += 1;
      piece = null;
    };
    for (let k = 1; k < stroke.c.length; k += 1) {
      const a = [stroke.c[k - 1][0] / 1e5, stroke.c[k - 1][1] / 1e5];
      const b = [stroke.c[k][0] / 1e5, stroke.c[k][1] / 1e5];
      if (piece === null) piece = { points: [a], pairs: [], length: 0, t: 0 };
      piece.points.push(b);
      piece.pairs.push([a, b]);
      piece.length += Math.hypot(mx(b[0]) - mx(a[0]), my(b[1]) - my(a[1]));
      piece.t = stroke.t[k];
      // A stroke's short tail joins the piece before it rather than stand alone.
      const left = stroke.c.length - 1 - k;
      if (piece.length >= minLength && left > 0) {
        let rest = 0;
        for (let j = k + 1; j < stroke.c.length && rest < minLength; j += 1) {
          rest += Math.hypot(stroke.c[j][0] / 1e5 / 360 - stroke.c[j - 1][0] / 1e5 / 360, my(stroke.c[j][1] / 1e5) - my(stroke.c[j - 1][1] / 1e5));
        }
        if (rest >= minLength) close();
      }
    }
    close();
  }
  segments.sort((p, q) => p[0] - q[0]);
  roadData = { type: 'FeatureCollection', features };
}

let shownTo = 0; // segments[0, shownTo) are on
let lastT = -1;

function resetRoads() {
  if (map) map.removeFeatureState({ source: 'trip' });
  shownTo = 0;
  lastT = -1;
  pendingRedrape = new Set();
  resetMist();
  redrapeRoads();
}

/**
 * ⚠ T-337 (5 Dec 2026): with terrain on, MapLibre draws the line layers into a
 * texture per terrain tile and keeps it until the style, the tiles under it or
 * the relief change (`freeRtt` in maplibre-gl.js 4.7.1). A feature state change
 * is none of those, so roads switched on by `roadsAt` stayed off on screen: a
 * day's road appeared only when the close's glow changed the paint, the whole
 * trip's only when the camera brought in new tiles. Measured in a browser with
 * this build: switched on 0 road pixels, after this call 3,378.
 *
 * Only the terrain tiles under the pieces that changed are redrawn: clearing
 * every tile each frame cost the whole trip's preview its smoothness on the
 * P30 (janky frames 6% to 33%), when the pen touches one or two.
 *
 * `terrain.sourceCache.freeRtt()` and its `_tiles` are MapLibre's own, not
 * public API: safe because the library is vendored here (`lib/maplibre-gl.js`,
 * 4.7.1). If it is ever upgraded, check both still exist, or roads go dark.
 *
 * `ids`: the segments that changed; absent, every tile (a reset).
 */
function redrapeRoads(ids) {
  if (!map || !map.terrain) return;
  const cache = map.terrain.sourceCache;
  if (ids === undefined) { cache.freeRtt(); return; }
  for (const key in cache._tiles) {
    const tileID = cache._tiles[key].tileID;
    const { x, y, z } = tileID.canonical;
    const n = 2 ** z;
    // A line drawn near a tile's edge spills into its neighbour: a margin.
    const touches = ids.some((id) => segmentEnds[id].some(([lon, lat]) => {
      const tx = ((lon + 180) / 360) * n;
      const rad = (lat * Math.PI) / 180;
      const ty = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n;
      return tx >= x - EDGE_MARGIN && tx <= x + 1 + EDGE_MARGIN && ty >= y - EDGE_MARGIN && ty <= y + 1 + EDGE_MARGIN;
    }));
    if (touches) cache.freeRtt(tileID);
  }
}
/** How far past a tile's edge, as a share of the tile, a changed piece still redraws it. */
const EDGE_MARGIN = 0.05;
/** The preview redraws changed roads at most this often, ms; saving, every frame. */
const REDRAPE_MS = 100;
let pendingRedrape = new Set();
let lastRedrape = 0;

/**
 * The roads as the pen has them at `t`, the road's clock (the job's frames): new
 * ones switched on, and the mist cleared along them. A clock that runs back is
 * the cut to mist: everything starts over.
 */
function roadsAt(t) {
  if (t < lastT) resetRoads();
  lastT = t;
  const from = shownTo;
  while (shownTo < segments.length && segments[shownTo][0] <= t) {
    const id = segments[shownTo][1];
    map.setFeatureState({ source: 'trip', id }, { on: true });
    pendingRedrape.add(id);
    shownTo += 1;
  }
  if (shownTo > from) clearMist(from, shownTo);
  // Saving redraws every frame; the preview at most every REDRAPE_MS, which is
  // what keeps it smooth on the P30. The pen's head is on the overlay, so the
  // road catching up behind it a beat later does not show.
  const now = performance.now();
  if ((pendingRedrape.size > 0 || mistDirty) && (exporting || now - lastRedrape >= REDRAPE_MS)) {
    if (mistDirty) drapeMist();
    else redrapeRoads([...pendingRedrape]);
    pendingRedrape.clear();
    lastRedrape = now;
  }
}

// --- the mist (T-369): baked textures, cleared along the road ---------------------

/** null, or the working canvases, the bases, the whole trip cleared, and one set of canvases per tile piece. */
let mist = null;
let mistSources = [];
let mistDirty = false;

async function buildMist(urls) {
  mist = null;
  if (!job.mist || !urls) return;
  const [mistImg, coastImg, landImg] = await Promise.all([image(urls.mist), image(urls.coast), image(urls.land)]);
  if (!mistImg || !coastImg || !landImg) { app.log('mist: a texture did not load; no mist'); return; }
  const { width, height } = job.mist;
  const canvas = () => { const c = document.createElement('canvas'); c.width = width; c.height = height; return c; };
  const work = { mist: canvas(), dim: canvas(), coast: canvas() };
  work.coast.getContext('2d').drawImage(coastImg, 0, 0, width, height);
  // The land not yet reached: the island's shape in the dark colour.
  const dimBase = canvas();
  const dc = dimBase.getContext('2d');
  dc.drawImage(landImg, 0, 0, width, height);
  dc.globalCompositeOperation = 'source-in';
  dc.fillStyle = DIM_COLOUR;
  dc.fillRect(0, 0, width, height);
  const mistBase = canvas();
  mistBase.getContext('2d').drawImage(mistImg, 0, 0, width, height);
  mist = { width, height, work, mistBase, dimBase, all: null, pieces: [] };
  // One canvas per tile piece: MapLibre drapes one tile per source.
  for (const piece of job.mist.pieces) {
    const canvases = {};
    for (const layer of ['coast', 'dim', 'mist']) {
      const c = document.createElement('canvas');
      c.width = piece.x1 - piece.x0;
      c.height = piece.y1 - piece.y0;
      c.style.display = 'none';
      document.body.append(c);
      canvases[layer] = c;
    }
    mist.pieces.push({ ...piece, canvases });
  }
  // The opening shows the whole trip lit: cleared once here, not on every loop.
  mist.all = { mist: canvas(), dim: canvas() };
  mist.all.mist.getContext('2d').drawImage(mistBase, 0, 0);
  mist.all.dim.getContext('2d').drawImage(dimBase, 0, 0);
  const everything = [];
  for (const stroke of job.strokes) {
    for (let k = 1; k < stroke.c.length; k += 1) {
      everything.push([[stroke.c[k - 1][0] / 1e5, stroke.c[k - 1][1] / 1e5], [stroke.c[k][0] / 1e5, stroke.c[k][1] / 1e5]]);
    }
  }
  erase(mist.all.mist.getContext('2d'), mist.all.dim.getContext('2d'), everything);
  for (const p of mist.pieces) copyPiece(p, 'coast', work.coast);
  resetMist();
}

function resetMist() {
  if (!mist) return;
  for (const layer of ['mist', 'dim']) {
    const ctx = mist.work[layer].getContext('2d');
    ctx.globalCompositeOperation = 'copy';
    ctx.filter = 'none';
    ctx.drawImage(layer === 'mist' ? mist.mistBase : mist.dimBase, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }
  mistDirty = true;
}

/** The mist cleared along segments[from, to). */
function clearMist(from, to) {
  if (!mist) return;
  // The whole trip at once (the opening): the copy made at load.
  if (from === 0 && to === segments.length) {
    for (const layer of ['mist', 'dim']) {
      const ctx = mist.work[layer].getContext('2d');
      ctx.globalCompositeOperation = 'copy';
      ctx.drawImage(mist.all[layer], 0, 0);
      ctx.globalCompositeOperation = 'source-over';
    }
    mistDirty = true;
    return;
  }
  const pieces = [];
  for (let i = from; i < to; i += 1) pieces.push(...segmentPairs[segments[i][1]]);
  erase(mist.work.mist.getContext('2d'), mist.work.dim.getContext('2d'), pieces);
  mistDirty = true;
}

/** Each piece of road, [[lon, lat], [lon, lat]], erased from the mist and the dark, soft-edged. */
function erase(mc, dc, pieces) {
  if (pieces.length === 0) return;
  const { box } = job.mist;
  const { width, height } = mist;
  const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  const top = merc(box.north);
  const span = top - merc(box.south);
  const x = (lon) => ((lon - box.west) / (box.east - box.west)) * width;
  const y = (lat) => ((top - merc(lat)) / span) * height;
  const midLat = (box.south + box.north) / 2;
  const px = (m) => (m / (111320 * Math.cos((midLat * Math.PI) / 180))) * (width / (box.east - box.west));
  const stroke = (ctx, widthM, blurM) => {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.filter = `blur(${px(blurM).toFixed(2)}px)`;
    ctx.lineWidth = px(widthM);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#000';
    ctx.beginPath();
    for (const [a, b] of pieces) { ctx.moveTo(x(a[0]), y(a[1])); ctx.lineTo(x(b[0]), y(b[1])); }
    ctx.stroke();
    ctx.restore();
  };
  for (const pass of MIST_CLEAR) stroke(mc, pass.widthM, pass.blurM);
  stroke(dc, DIM_CLEAR.widthM, DIM_CLEAR.blurM);
}

function copyPiece(p, layer, from) {
  const ctx = p.canvases[layer].getContext('2d');
  ctx.globalCompositeOperation = 'copy';
  ctx.drawImage(from, p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0, 0, 0, p.x1 - p.x0, p.y1 - p.y0);
}

/**
 * The changed mist handed to the map: each piece's canvas refreshed, the
 * sources played for one draw and paused again (with `animate: true` the map is
 * never idle and every saved frame would wait out `settled`), and the terrain's
 * drape redrawn, as `redrapeRoads` must for the roads (T-337).
 */
function drapeMist() {
  if (!mist || !map) { mistDirty = false; return; }
  for (const p of mist.pieces) { copyPiece(p, 'mist', mist.work.mist); copyPiece(p, 'dim', mist.work.dim); }
  for (const s of mistSources) s.play();
  map.once('render', () => { for (const s of mistSources) s.pause(); });
  if (map.terrain) map.terrain.sourceCache.freeRtt();
  map.triggerRepaint();
  mistDirty = false;
}

// --- one frame -----------------------------------------------------------------

/** The coarsest tiles the film may draw: the ground's pictures (satellite, shading) and the relief's shape. */
let detail = null;

/**
 * ⚠ T-379 (23 Dec 2026, the lead: "it looks like it is reloading"): MapLibre
 * picks its tiles by the zoom alone, so a camera that pulls back past a level
 * and comes in again swapped the whole island soft and then sharp, in one frame
 * each. The film keeps the level its nearest frame needs, at most one finer
 * than its last card's: a day of a few streets seen from close would ask the
 * whole island for hundreds of tiles.
 */
function planDetail(frames) {
  const zooms = frames.map((f) => f[3]);
  const [near, last] = [Math.max(...zooms), zooms[zooms.length - 1]];
  const least = (level) => Math.min(level(near), level(last) + 1);
  detail = { picture: least(pictureLevel), shape: least(Math.floor) };
}
/** The level MapLibre gives a source of 256 px pictures at `zoom`. */
const pictureLevel = (zoom) => Math.round(zoom + 1);

/**
 * The level is asked for through the tile size, which is all MapLibre 4.7.1
 * uses it for once a map is built. Aimed at the middle of a level: with relief
 * the zoom MapLibre draws at is a little off the one it was given.
 */
function holdDetail(zoom) {
  if (!detail) return;
  const picture = 512 * 2 ** (zoom - Math.max(detail.picture, pictureLevel(zoom)));
  for (const id of ['satellite', 'terrain']) { const source = map.getSource(id); if (source) source.tileSize = picture; }
  if (!map.terrain) return;
  const cache = map.terrain.sourceCache;
  cache.tileSize = 512 * 2 ** (zoom - Math.max(detail.shape, Math.floor(zoom)) - 0.5);
  cache.sourceCache.tileSize = cache.tileSize * 2 ** cache.deltaZoom;
}

/** How long either side a frame's ground height is averaged over, frames: half a second. */
const GLIDE = 30;

/**
 * The camera's height, gliding (T-379). MapLibre rests the camera on the ground
 * under the frame's middle, so it rode over every ridge the middle passed, up
 * to 200 m from one frame to the next, and jumped where another level put that
 * ground elsewhere: the whole picture stepped aside. Read once, with the whole
 * island in view and its relief in, and smoothed; a place's own height, which
 * `project` asks for, stays the ground's.
 */
function glideCamera(m, frames) {
  if (!m.terrain) return;
  const heightAt = m.terrain.getElevationForLngLatZoom.bind(m.terrain);
  const ground = frames.map((f) => heightAt(new maplibregl.LngLat(f[1], f[2]), detail.shape));
  const glide = ground.map((_, i) => {
    let sum = 0;
    let weight = 0;
    for (let k = Math.max(0, i - GLIDE); k <= Math.min(ground.length - 1, i + GLIDE); k += 1) {
      const w = 1 + Math.cos((Math.PI * (k - i)) / (GLIDE + 1));
      sum += w * ground[k];
      weight += w;
    }
    return sum / weight;
  });
  m.terrain.getElevationForLngLatZoom = (at, z) => {
    const f = frames[shown];
    return Math.abs(at.lng - f[1]) < 1e-7 && Math.abs(at.lat - f[2]) < 1e-7 ? glide[shown] : heightAt(at, z);
  };
}
/** The frame on screen. */
let shown = 0;

function showFrame(i) {
  shown = i;
  const f = job.frames[i];
  map.jumpTo({ center: [f[1], f[2]], zoom: f[3], bearing: f[4] || 0, pitch: f[5] || 0, padding: lowered(f[6] || 0) });
  holdDetail(f[3]);
  roadsAt(f.length > 7 ? f[7] : f[0]);
}

// --- preview -------------------------------------------------------------------

function play(value) {
  playing = value;
  if (value) { startedAt = performance.now() - (pausedAt || 0); loop(); } else pausedAt = performance.now() - startedAt;
}
let pausedAt = 0;
let looping = false;

function loop() {
  if (looping) return;
  looping = true;
  const tick = (now) => {
    if (!playing || exporting || !map) { looping = false; return; }
    // A frame's time can be a little before `startedAt` (it is when the frame began).
    const elapsed = Math.max(0, now - startedAt) % job.durationMs;
    const i = Math.min(job.frames.length - 1, Math.floor((elapsed * job.fps) / 1000));
    showFrame(i);
    const ctx = overlay.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    ctx.scale(overlay.width / W, overlay.height / H);
    paintOverlay(ctx, job.overlays[i], job.frames[i]);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/**
 * One exported frame on `ctx` (`outW` x `outH`, `ratio` pixels a point): sea,
 * the map, the words. Tools check exactly this (`preview-trip-video.mjs ?scan`).
 *
 * ⚠ The sea first (T-369, 17 Dec 2026). The map packs end at their bounds and
 * MapLibre draws nothing past them, so a tilted camera looking out past the
 * packs' edge (Madeira's east, Porto Santo's north) left that corner of the map
 * canvas see-through. The frame canvas is never cleared, so the corner came out
 * black, or held a piece of the frame before. Past the packs there is only
 * open sea, which is what is painted there now; the page's own background
 * (`index.html`) has always been this colour, which is why the preview hid it.
 */
function composeFrame(ctx, i, outW, outH, ratio) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = SEA;
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(map.getCanvas(), 0, 0, outW, outH);
  ctx.scale(ratio, ratio);
  paintOverlay(ctx, job.overlays[i], job.frames[i]);
}

// --- saving --------------------------------------------------------------------

async function exportVideo() {
  if (exporting) return;
  const run = { cancelled: false };
  exporting = run;
  const startedMs = performance.now();
  try {
    const { config, step, ratio, proof: { range } } = await chooseEncoder();
    const outW = Math.round(W * ratio);
    const outH = Math.round(H * ratio);
    map.setPixelRatio(ratio);
    overlay.getContext('2d').clearRect(0, 0, overlay.width, overlay.height);
    const frame = document.createElement('canvas');
    frame.width = outW;
    frame.height = outH;
    const ctx = frame.getContext('2d');

    const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: outW, height: outH, frameRate: config.framerate }, fastStart: 'in-memory' });
    let failure = null;
    let told = false;
    const encoder = new VideoEncoder({
      output: (chunk, meta) => {
        if (!told && meta && meta.decoderConfig) { told = true; app.log(`encoder: ${JSON.stringify({ ...meta.decoderConfig, description: undefined })}`); }
        muxer.addVideoChunk(chunk, meta);
      },
      error: (e) => { failure = e; },
    });
    encoder.configure(config);

    resetRoads();
    await settled(map, 8000);
    // Every `step`th planned frame: all of them at 60 a second, half at 30.
    const total = Math.ceil(job.frames.length / step);
    for (let i = 0; i < total; i += 1) {
      if (run.cancelled) throw new Error('cancelled');
      if (failure) throw failure;
      showFrame(i * step);
      await settled(map, 3000);
      composeFrame(ctx, i * step, outW, outH, ratio);
      if (range) squeezeRange(ctx, outW, outH, range);
      const vf = new VideoFrame(frame, { timestamp: Math.round((i * 1e6) / config.framerate), duration: Math.round(1e6 / config.framerate) });
      encoder.encode(vf, { keyFrame: i % config.framerate === 0 });
      vf.close();
      while (encoder.encodeQueueSize > 3) await new Promise((r) => setTimeout(r, 2));
      if ((i + 1) % 6 === 0 || i + 1 === total) app.progress(i + 1, total);
    }
    await encoder.flush();
    encoder.close();
    muxer.finalize();
    const bytes = new Uint8Array(muxer.target.buffer);
    // Handed over in pieces: the bridge carries text.
    const piece = 384 * 1024;
    for (let at = 0; at < bytes.length; at += piece) app.chunk(base64(bytes.subarray(at, at + piece)));
    app.done(JSON.stringify({ frames: total, size: `${outW} x ${outH} at ${config.framerate}`, ms: Math.round(performance.now() - startedMs) }));
  } catch (e) {
    app.failed(run.cancelled ? 'cancelled' : `export: ${e && e.message || e}`);
  } finally {
    exporting = null;
    setPreviewRatio();
    resetRoads();
    startedAt = performance.now();
    if (playing) loop();
  }
}

function cancel() { if (exporting) exporting.cancelled = true; }

/** The best this phone's encoder takes (`encoderLadder.js`), proved, with its colour correction as `proof.range`. */
async function chooseEncoder() {
  // WebCodecs came with WebView 94; without it no try can work.
  const found = typeof VideoEncoder === 'undefined' ? null : await firstThatWorks(
    encoderTries(W, H, job.pixelRatio, job.fps),
    async (config) => (await VideoEncoder.isConfigSupported(config)).supported === true,
    proveEncoder,
  );
  // The app looks for this word: trying again would never help (`VideoScreen.tsx`).
  if (found === null) throw new Error('unsupported: no H.264 encoder takes this video');
  app.log(`encoder: ${found.config.width} x ${found.config.height} at ${found.config.framerate}, ${found.config.codec}`);
  return found;
}

/**
 * Encodes one frame: null when nothing comes out, whatever the phone said it
 * supports, else `{ range }`, the colour correction it needs.
 *
 * Whether the phone's encoder writes full-range colour into a stream that says
 * limited range (the P30 does: players stretch it, the sea 150,231,255 against
 * the map's 145,216,238). Found by encoding two greys and decoding them the way
 * a player would; if they come back stretched, each frame is squeezed by the
 * inverse before it is encoded. A phone whose encoder is right gets no range and
 * its frames untouched; so does one whose decoder will not say.
 */
async function proveEncoder(config) {
  const LO = 48;
  const HI = 208;
  let chunk = null;
  try {
    const probe = document.createElement('canvas');
    probe.width = config.width;
    probe.height = config.height;
    const pc = probe.getContext('2d');
    pc.fillStyle = `rgb(${LO},${LO},${LO})`;
    pc.fillRect(0, 0, config.width / 2, config.height);
    pc.fillStyle = `rgb(${HI},${HI},${HI})`;
    pc.fillRect(config.width / 2, 0, config.width / 2, config.height);

    let decoderConfig = null;
    const enc = new VideoEncoder({
      output: (c, meta) => { chunk = c; if (meta && meta.decoderConfig) decoderConfig = meta.decoderConfig; },
      error: () => {},
    });
    enc.configure(config);
    const vf = new VideoFrame(probe, { timestamp: 0 });
    enc.encode(vf, { keyFrame: true });
    vf.close();
    await enc.flush();
    enc.close();
    if (!chunk) return null;
    if (!decoderConfig) return { range: null };

    let decoded = null;
    const dec = new VideoDecoder({ output: (f) => { if (decoded) f.close(); else decoded = f; }, error: () => {} });
    dec.configure(decoderConfig);
    dec.decode(chunk);
    await dec.flush();
    dec.close();
    if (!decoded) return { range: null };
    const look = document.createElement('canvas');
    look.width = config.width;
    look.height = config.height;
    const lc = look.getContext('2d', { willReadFrequently: true });
    lc.drawImage(decoded, 0, 0, config.width, config.height);
    decoded.close();
    const at = (x) => lc.getImageData(Math.round(x), Math.round(config.height / 2), 1, 1).data[1];
    const lo = at(config.width / 4);
    const hi = at((config.width * 3) / 4);
    const gain = (hi - lo) / (HI - LO);
    const offset = lo - gain * LO;
    app.log(`range probe: ${LO}->${lo}, ${HI}->${hi}, gain ${gain.toFixed(3)}`);
    // Full range read as limited stretches by 255/219 = 1.164; anything else is left alone.
    if (gain < 1.08 || gain > 1.25) return { range: null };
    return { range: { mul: Math.round(255 / gain), add: Math.max(0, Math.round(-offset / gain)) } };
  } catch (e) {
    app.log(`encoder probe failed: ${e && e.message || e}`);
    return chunk === null ? null : { range: null };
  }
}

/** The inverse of the stretch, on the whole frame: times mul/255, plus add. */
function squeezeRange(ctx, width, height, range) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = `rgb(${range.mul},${range.mul},${range.mul})`;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = `rgb(${range.add},${range.add},${range.add})`;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function base64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

// --- the overlay ---------------------------------------------------------------
// The design system's TripVideo (`bruma-trip*` in its bundle.css), measured on
// 1080 x 1920 and drawn here in points, a third of that. Baselines are where CSS
// puts them for Inter at each line height (ascent 0.969, descent 0.242).

/** Baseline below a line box's top, for Inter at `lineHeight`. */
const baseline = (top, size, lineHeight) => top + ((lineHeight - 1.211) / 2 + 0.969) * size;

function paintOverlay(ctx, o, f) {
  if (o.shade > 0) shade(ctx, o.shade);
  head(ctx, o.head);
  // Where the stamp lands first: a name it would cover is not drawn (T-369).
  const stamp = o.stamp ? stampPlace(o.stamp) : null;
  // Two places close together would print one name over the other: the second waits.
  const taken = stamp ? [stamp.box, { x0: stamp.px - STAMP_RING, x1: stamp.px + STAMP_RING, y0: stamp.py - STAMP_RING, y1: stamp.py + STAMP_RING }] : [];
  for (const l of o.labels) placeLabel(ctx, l, taken);
  if (stamp) landingStamp(ctx, o.stamp, stamp);
  if (o.mark) mark(ctx);
  if (o.compass) compass(ctx, f ? f[4] || 0 : 0);
  if (o.opening) opening(ctx, o.opening);
  if (o.line) fitText(ctx, o.line, MARGIN, baseline(SAFE.top, 52 / 3, 1), 52 / 3, 600, SOFT, 0, SAFE.right - MARGIN);
  if (o.number) bigNumber(ctx, o.number);
  if (o.sub) fitText(ctx, o.sub, MARGIN, baseline(580 / 3, 76 / 3, 1.05), 76 / 3, 800, SOFT, -2 / 3, SAFE.right - MARGIN);
  if (o.keepsake) keepsake(ctx, o.keepsake);
}

/**
 * The frame's top fading into the sea behind the words (T-377): a day seen from
 * close has its mountains and their mist there, white on white with the km.
 * Gone by 270 points; the day's road may reach up into its thin end (`videoJob` DAY_ROAD_TOP).
 */
function shade(ctx, share) {
  const g = ctx.createLinearGradient(0, 0, 0, 270);
  g.addColorStop(0, `rgba(10,55,92,${0.96 * share})`);
  g.addColorStop(0.7, `rgba(10,55,92,${0.86 * share})`);
  g.addColorStop(1, 'rgba(10,55,92,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 270);
}

/** "20 dias. / 354 km. / Uma ilha.": the trip title, the last line soft; shrunk as one if a line is too wide. */
function opening(ctx, lines) {
  const size = fitSize(ctx, lines, 160 / 3, 800, -4.8 / 3, SAFE.right - MARGIN);
  const step = size * 1.08;
  lines.forEach((line, k) => text(ctx, line, MARGIN, baseline(352 / 3, size, 1.08) + k * step, size, k === 2 ? SOFT : ON, 800, 'left', (-4.8 / 3) * (size / (160 / 3))));
}

/** The one number of the scene, `trip-number`, its unit beside it, `trip-unit`. */
function bigNumber(ctx, n) {
  const maxW = SAFE.right - 80 / 3;
  let size = 224 / 3;
  let unitSize = 76 / 3;
  const widthAt = (k) => measure(ctx, n.value, size * k, 800, (-8 / 3) * k) + (n.unit ? 6 * k + measure(ctx, n.unit, unitSize * k, 800, (-2 / 3) * k) : 0);
  const k = Math.min(1, maxW / widthAt(1));
  size *= k;
  unitSize *= k;
  const y = baseline(334 / 3, 224 / 3, 1);
  const w = measure(ctx, n.value, size, 800, (-8 / 3) * k);
  text(ctx, n.value, 80 / 3, y, size, ON, 800, 'left', (-8 / 3) * k);
  if (n.unit) text(ctx, n.unit, 80 / 3 + w + 6 * k, y, unitSize, SOFT, 800, 'left', (-2 / 3) * k);
}

/** The small mark top right, `bruma-trip-mark`, and the OpenStreetMap credit under it. */
function mark(ctx) {
  const size = 40 / 3;
  const iconS = 64 / 3;
  const nameW = measure(ctx, job.appName, size, 800, -0.5 / 3);
  const left = SAFE.right - nameW - (icon ? iconS + 6 : 0);
  const top = SAFE.top;
  if (icon) {
    ctx.save();
    roundRect(ctx, left, top, iconS, iconS, 16 / 3); ctx.clip();
    ctx.drawImage(icon, left, top, iconS, iconS);
    ctx.restore();
  }
  text(ctx, job.appName, SAFE.right, baseline(top + (iconS - size * 1.2) / 2, size, 1.2), size, ON, 800, 'right', -0.5 / 3);
}

/** The compass, `bruma-trip-compass`: north as the camera has it, inside the safe area. */
function compass(ctx, bearing) {
  const s = 160 / 3;
  const cx = SAFE.right - s / 2;
  const cy = 136 + s / 2;
  const u = s / 80;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2 * u;
  ctx.beginPath(); ctx.arc(0, 0, 21 * u, 0, Math.PI * 2); ctx.stroke();
  const a = (-bearing * Math.PI) / 180;
  ctx.save();
  ctx.rotate(a);
  ctx.fillStyle = ON;
  ctx.beginPath(); ctx.moveTo(0, -17 * u); ctx.lineTo(5 * u, 0); ctx.lineTo(-5 * u, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath(); ctx.moveTo(0, 17 * u); ctx.lineTo(5 * u, 0); ctx.lineTo(-5 * u, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
  // The N outside the ring, where the needle points.
  const r = 30 * u;
  ctx.font = `800 ${16 * u}px ${FONT}`;
  ctx.letterSpacing = '0px';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ON;
  ctx.fillText('N', Math.sin(a) * r, -Math.cos(a) * r);
  record('N', cx + Math.sin(a) * r - 6 * u, cy - Math.cos(a) * r - 6 * u, 12 * u, 12 * u, true);
  ctx.restore();
}

/**
 * The lowest any word of the drawing scenes reaches, points: the compass's
 * ring (136 + 160 / 3), below the big number (baseline near 176). A stamp's
 * top stays under it.
 */
const WORDS_BOTTOM = 136 + 160 / 3 + 6;
/**
 * A landing stamp's size, points (the lead, 23 Dec 2026, from stills, T-377): at
 * the last card's 452 px it took 42% of the width, over the road being drawn.
 * The last card keeps its own size.
 */
const STAMP_SIZE = 88;
/** The ring round a landing stamp's place, points, and from the place to the stamp's middle: just clear of the ring. */
const STAMP_RING = 14;
const STAMP_ABOVE = 66;
/** A stamp lands this much larger than its size (`videoOverlay` `scale`). */
const STAMP_LANDING_SCALE = 1.35;
/** How far a stamp is kept off the frame's edges, points. */
const STAMP_EDGE = 6;

/**
 * Where a landing stamp goes, or null when its place is off screen: above its
 * place, moved only as far as needed to stay whole inside the frame and below
 * the words, and round to `side` when that leaves no room above (T-369, 17 Dec 2026: a stamp sat over the headline and another was
 * cut by the frame's edge). Clamped at its largest, landing size and turned by
 * its tilt, so no frame of the landing is cut.
 */
function stampPlace(s) {
  const art = stampImages.get(s.placeId);
  const [px, py] = project(s.lon, s.lat);
  if (!art || !(px > 0 && px < W && py > 0 && py < H)) return null;
  const a = (art.tiltDeg * Math.PI) / 180;
  const reach = (STAMP_SIZE * STAMP_LANDING_SCALE / 2) * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)));
  const cy = Math.min(H - STAMP_EDGE - reach, Math.max(WORDS_BOTTOM + reach, py - STAMP_ABOVE));
  // No room above, under the words: it slides round its place, as far from it as ever, never onto it (T-377).
  const aside = Math.sqrt(Math.max(0, STAMP_ABOVE ** 2 - (py - cy) ** 2)) * (s.side || 1);
  const cx = Math.min(W - STAMP_EDGE - reach, Math.max(STAMP_EDGE + reach, px + aside));
  const now = (STAMP_SIZE * s.scale / 2) * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)));
  return { art, px, py, cx, cy, box: { x0: cx - now, x1: cx + now, y0: cy - now, y1: cy + now } };
}

/** A stamp landing on its place: the ring on the place, the stamp above it, `bruma-trip-stamp` and `-ring`. */
function landingStamp(ctx, s, at) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, s.opacity));
  ctx.strokeStyle = ON; ctx.lineWidth = 8 / 3;
  ctx.beginPath(); ctx.arc(at.px, at.py, STAMP_RING, 0, Math.PI * 2); ctx.stroke();
  drawStamp(ctx, at.art, at.cx, at.cy, STAMP_SIZE * s.scale);
  ctx.restore();
  if (Array.isArray(window.brumaDrawn)) window.brumaDrawn.push({ s: 'stamp:' + s.placeId, ...at.box, free: true, stamp: true });
}

function drawStamp(ctx, art, cx, cy, size) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((art.tiltDeg * Math.PI) / 180);
  ctx.drawImage(art.img, -size / 2, -size / 2, size, size);
  ctx.restore();
}

/**
 * A place's name beside the road, `bruma-trip-label`: centred over it, kept off
 * the words at the top, or under it (`labelBelow`). Not drawn when it would cross the frame's edge or lie
 * under the stamp (T-369): moved off its place, a name named the wrong spot.
 */
function placeLabel(ctx, l, taken) {
  const [px, py] = project(l.lon, l.lat);
  const y = l.below ? py + 26 : py - 12;
  if (!(px > 0 && px < W && y > 240 && y < H - 8) || l.opacity <= 0.01) return;
  const size = 44 / 3;
  const w = measure(ctx, l.text, size, 600, 0);
  if (px - w / 2 < 8 || px + w / 2 > W - 8) return;
  const x = px;
  const box = { x0: x - w / 2 - 4, x1: x + w / 2 + 4, y0: y - size - 2, y1: y + 4 };
  if (taken.some((b) => box.x0 < b.x1 && b.x0 < box.x1 && box.y0 < b.y1 && b.y0 < box.y1)) return;
  taken.push(box);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, l.opacity));
  text(ctx, l.text, x, y, size, ON, 600, 'center', 0, true);
  ctx.restore();
}

/** The last card: "Por onde andei" on one line (T-377: two lines left the island against the credits), the figures, made with, the credits, two stamps below the safe area. */
function keepsake(ctx, k) {
  const titleSize = fitSize(ctx, [k.title], 160 / 3, 800, -4.8 / 3, SAFE.right - MARGIN);
  text(ctx, k.title, MARGIN, baseline(SAFE.top, titleSize, 1), titleSize, ON, 800, 'left', (-4.8 / 3) * (titleSize / (160 / 3)));
  fitText(ctx, k.stats, MARGIN, baseline(SAFE.top + titleSize + 10, 52 / 3, 1), 52 / 3, 600, SOFT, 0, SAFE.right - MARGIN);
  // Made with: the icon and the words, `bruma-trip-mark.is-keepsake`.
  const madeTop = 370;
  const iconS = 56 / 3;
  let x = MARGIN;
  if (icon) {
    ctx.save();
    roundRect(ctx, x, madeTop, iconS, iconS, 14 / 3); ctx.clip();
    ctx.drawImage(icon, x, madeTop, iconS, iconS);
    ctx.restore();
    x += iconS + 16 / 3;
  }
  fitText(ctx, k.made, x, baseline(madeTop + (iconS - (38 / 3) * 1.2) / 2, 38 / 3, 1.2), 38 / 3, 800, ON, -0.5 / 3, SAFE.right - x);
  // The credits, `bruma-trip-credit`: always readable, never below the safe area.
  const creditSize = 28 / 3;
  k.credits.forEach((line, i) => fitText(ctx, line, MARGIN, baseline(madeTop + iconS + 4 + i * creditSize * 1.2, creditSize, 1.2), creditSize, 600, SOFT, 0, SAFE.right - MARGIN, 8));
  // Two stamps earned, under the island, as the approved last frame has them.
  const spots = [[-20 / 3 + 452 / 6, 1440 / 3 + 452 / 6], [560 / 3 + 452 / 6, 1420 / 3 + 452 / 6]];
  k.stamps.forEach((id, i) => {
    const art = stampImages.get(id);
    if (art) drawStamp(ctx, art, spots[i][0], spots[i][1], 452 / 3);
  });
}

/** Screen point of (lon, lat) on the map, the relief included. */
function project(lon, lat) {
  const p = map.project([lon, lat]);
  return [p.x, p.y];
}

function head(ctx, h) {
  if (!h || h.opacity <= 0.01) return;
  const o = h.opacity;
  if (h.tail.length >= 2) {
    const pts = h.tail.map(([lon, lat]) => project(lon, lat));
    const a = pts[0];
    const b = pts[pts.length - 1];
    const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
    g.addColorStop(0, 'rgba(255,98,22,0)');
    g.addColorStop(1, `rgba(255,98,22,${0.85 * o})`);
    ctx.save();
    ctx.strokeStyle = g; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.restore();
  }
  const [x, y] = project(h.lon, h.lat);
  ctx.fillStyle = `rgba(255,232,176,${0.55 * o})`;
  ctx.beginPath(); ctx.arc(x, y, 11 * h.scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${o})`;
  ctx.beginPath(); ctx.arc(x, y, 3.6 * (0.6 + 0.4 * h.scale), 0, Math.PI * 2); ctx.fill();
}

// --- measuring what is drawn (the preview checks the safe area with it) ----------

/** Set `window.brumaDrawn = []` to collect every readable thing's box; `free` marks a place name or the compass's N. */
function record(s, x, y, w, h, free = false) {
  if (Array.isArray(window.brumaDrawn)) window.brumaDrawn.push({ s, x0: x, y0: y, x1: x + w, y1: y + h, free });
}

// --- drawing helpers -------------------------------------------------------------

function text(ctx, s, x, y, size, color, weight, align = 'left', spacing = 0, free = false) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.letterSpacing = `${spacing}px`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  // The design system's shadow for words on the trip map (`.bruma-trip-label`:
  // 0 2px 8px the sea, in its 1080 px frame), so they hold where mist rises behind.
  // Shadows ignore the transform: device pixels, a third of the scale per frame pixel.
  ctx.save();
  wordShadow(ctx);
  ctx.fillText(s, x, y);
  ctx.restore();
  const m = ctx.measureText(s);
  const left = align === 'right' ? x - m.width : align === 'center' ? x - m.width / 2 : x;
  record(s, left, y - m.actualBoundingBoxAscent, m.width, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, free);
}

/** `text-shadow: 0 2px 8px var(--trip-sea)`, at the frame's scale. */
function wordShadow(ctx) {
  const px = ctx.getTransform().a / 3;
  ctx.shadowColor = SEA;
  ctx.shadowBlur = 8 * px;
  ctx.shadowOffsetY = 2 * px;
}

function measure(ctx, s, size, weight, spacing = 0) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.letterSpacing = `${spacing}px`;
  return ctx.measureText(s).width;
}

/** The largest size up to `size` at which every line fits `maxW`. */
function fitSize(ctx, lines, size, weight, spacing, maxW) {
  const widest = Math.max(...lines.map((l) => measure(ctx, l, size, weight, spacing)));
  return widest > maxW ? size * (maxW / widest) : size;
}

/** One line, shrunk to fit `maxW`, never below `minSize`. */
function fitText(ctx, s, x, y, size, weight, color, spacing, maxW, minSize = 0) {
  const fitted = Math.max(minSize, fitSize(ctx, [s], size, weight, spacing, maxW));
  text(ctx, s, x, y, fitted, color, weight, 'left', spacing * (fitted / size));
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, w), h, Math.min(r, h / 2, Math.max(0, w) / 2));
}



window.bruma = { load, play, exportVideo, cancel };
fit();
