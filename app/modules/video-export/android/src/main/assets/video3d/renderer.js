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
 * island (the job's bearing). The words are off until phase 3 but for the credit.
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
const INK = '#14202B';
const SUB = '#4A5560';
const MUTED = '#5A646D';
const RED = '#B33A0A';
const FONT = 'Roboto, "Noto Sans", sans-serif';

let job = null;
let map = null;
let icon = null;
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
async function load(jobData, style, iconUrl, mistUrls) {
  try {
    job = jobData;
    icon = iconUrl ? await image(iconUrl) : null;
    await buildMist(mistUrls);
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
  return m;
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
/** Each segment's two ends, [lon, lat], by id: which terrain tiles to redraw when it changes. */
let segmentEnds = [];

function buildRoads() {
  const features = [];
  segments = [];
  segmentEnds = [];
  let id = 0;
  for (const stroke of job.strokes) {
    for (let k = 1; k < stroke.c.length; k += 1) {
      const a = stroke.c[k - 1];
      const b = stroke.c[k];
      features.push({ type: 'Feature', id, properties: {}, geometry: { type: 'LineString', coordinates: [[a[0] / 1e5, a[1] / 1e5], [b[0] / 1e5, b[1] / 1e5]] } });
      segments.push([stroke.t[k], id]);
      segmentEnds.push([[a[0] / 1e5, a[1] / 1e5], [b[0] / 1e5, b[1] / 1e5]]);
      id += 1;
    }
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
  for (let i = from; i < to; i += 1) pieces.push(segmentEnds[segments[i][1]]);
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

function showFrame(i) {
  const f = job.frames[i];
  map.jumpTo({ center: [f[1], f[2]], zoom: f[3], bearing: f[4] || 0, pitch: f[5] || 0, padding: { top: f[6] || 0, bottom: 0, left: 0, right: 0 } });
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
    paintOverlay(ctx, job.overlays[i]);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// --- saving --------------------------------------------------------------------

async function exportVideo() {
  if (exporting) return;
  const run = { cancelled: false };
  exporting = run;
  const startedMs = performance.now();
  try {
    const ratio = job.pixelRatio;
    const outW = Math.round(W * ratio);
    const outH = Math.round(H * ratio);
    map.setPixelRatio(ratio);
    overlay.getContext('2d').clearRect(0, 0, overlay.width, overlay.height);
    const frame = document.createElement('canvas');
    frame.width = outW;
    frame.height = outH;
    const ctx = frame.getContext('2d');

    const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: outW, height: outH, frameRate: job.fps }, fastStart: 'in-memory' });
    let failure = null;
    let told = false;
    const encoder = new VideoEncoder({
      output: (chunk, meta) => {
        if (!told && meta && meta.decoderConfig) { told = true; app.log(`encoder: ${JSON.stringify({ ...meta.decoderConfig, description: undefined })}`); }
        muxer.addVideoChunk(chunk, meta);
      },
      error: (e) => { failure = e; },
    });
    const config = await encoderConfig(outW, outH, job.fps);
    const range = await rangeCorrection(config);
    encoder.configure(config);

    resetRoads();
    await settled(map, 8000);
    const total = job.frames.length;
    for (let i = 0; i < total; i += 1) {
      if (run.cancelled) throw new Error('cancelled');
      if (failure) throw failure;
      showFrame(i);
      await settled(map, 3000);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(map.getCanvas(), 0, 0, outW, outH);
      ctx.scale(ratio, ratio);
      paintOverlay(ctx, job.overlays[i]);
      if (range) squeezeRange(ctx, outW, outH, range);
      const vf = new VideoFrame(frame, { timestamp: Math.round((i * 1e6) / job.fps), duration: Math.round(1e6 / job.fps) });
      encoder.encode(vf, { keyFrame: i % job.fps === 0 });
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
    app.done(JSON.stringify({ frames: total, ms: Math.round(performance.now() - startedMs) }));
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

/** The best H.264 the phone's encoder takes at this size. */
async function encoderConfig(width, height, framerate) {
  // 1080 x 1920 at 60 needs level 4.2 (2a); 4.0 (28) holds 30 at most.
  const codecs = framerate > 30 ? ['avc1.64002a', 'avc1.4d002a', 'avc1.42002a'] : ['avc1.640028', 'avc1.4d0028', 'avc1.42002a'];
  for (const codec of codecs) {
    const config = { codec, width, height, framerate, bitrate: framerate > 30 ? 14_000_000 : 9_000_000, avc: { format: 'avc' }, hardwareAcceleration: 'prefer-hardware' };
    const { supported } = await VideoEncoder.isConfigSupported(config);
    if (supported) return config;
  }
  throw new Error('no H.264 encoder for this size');
}

/**
 * Whether the phone's encoder writes full-range colour into a stream that says
 * limited range (the P30 does: players stretch it, the sea 150,231,255 against
 * the map's 145,216,238). Found by encoding two greys and decoding them the way
 * a player would; if they come back stretched, each frame is squeezed by the
 * inverse before it is encoded. A phone whose encoder is right gets null and
 * its frames untouched; so does one whose decoder will not say.
 */
async function rangeCorrection(config) {
  const LO = 48;
  const HI = 208;
  try {
    const probe = document.createElement('canvas');
    probe.width = config.width;
    probe.height = config.height;
    const pc = probe.getContext('2d');
    pc.fillStyle = `rgb(${LO},${LO},${LO})`;
    pc.fillRect(0, 0, config.width / 2, config.height);
    pc.fillStyle = `rgb(${HI},${HI},${HI})`;
    pc.fillRect(config.width / 2, 0, config.width / 2, config.height);

    let chunk = null;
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
    if (!chunk || !decoderConfig) return null;

    let decoded = null;
    const dec = new VideoDecoder({ output: (f) => { if (decoded) f.close(); else decoded = f; }, error: () => {} });
    dec.configure(decoderConfig);
    dec.decode(chunk);
    await dec.flush();
    dec.close();
    if (!decoded) return null;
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
    if (gain < 1.08 || gain > 1.25) return null;
    return { mul: Math.round(255 / gain), add: Math.max(0, Math.round(-offset / gain)) };
  } catch (e) {
    app.log(`range probe failed: ${e && e.message || e}`);
    return null;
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
// The sketch's measures, in points; the caller has scaled the context.

function paintOverlay(ctx, o) {
  head(ctx, o.head);
  // T-369 phase 2: the look without words. The old title, day, stamp pill,
  // cards, mark and end card are off (D-119 retires them); the new words come
  // in phase 3. The credit stays, as D-112 asks, until then.
  // White since the deeper sea (T-367): the grey was lost on it.
  // A line each, the last at the foot (the satellite's maker has its own, T-367).
  o.credit.split('\n').reverse().forEach((line, k) => text(ctx, line, 12, H - 7 - k * 11, 8.5, 'rgba(255,255,255,0.78)', 400));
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

function titleBlock(ctx, title, line) {
  const o = title.opacity;
  if (o > 0.01) {
    const g = ctx.createLinearGradient(0, 0, 0, 120);
    g.addColorStop(0, `rgba(255,255,255,${0.9 * o})`);
    g.addColorStop(0.55, `rgba(255,255,255,${0.5 * o})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 120);
    text(ctx, title.text, 20, 48 + title.offsetY, 28, alpha(INK, o), 700);
    text(ctx, title.dates, 20, 66 + title.offsetY, 12.5, alpha(SUB, o), 500);
  }
  if (line && line.opacity > 0.01) text(ctx, line.text, 20, 84, 13, alpha(RED, line.opacity), 700);
}

function day(ctx, d) {
  if (d.opacity <= 0.01) return;
  text(ctx, d.text, W - 16, 46, 15, alpha(INK, d.opacity), 700, 'right');
  text(ctx, d.date, W - 16, 84, 12, alpha(SUB, d.opacity), 500, 'right');
}

function pill(ctx, p, underLine) {
  const o = p.opacity;
  if (o <= 0.01) return;
  const nameW = measure(ctx, p.name, 13, 700);
  const moreW = p.more ? 8 + measure(ctx, p.more, 12, 500) : 0;
  const w = 34 + nameW + moreW + 13;
  const left = 20 + p.offsetX;
  const top = underLine ? 96 : 84;
  const h = 30;
  ctx.save();
  ctx.shadowColor = `rgba(0,0,0,${0.14 * o})`; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1;
  ctx.fillStyle = `rgba(255,255,255,${0.96 * o})`;
  roundRect(ctx, left, top, w, h, h / 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = alpha(RED, o);
  ctx.beginPath(); ctx.arc(left + 16, top + h / 2, 10, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${o})`; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(left + 11.5, top + h / 2); ctx.lineTo(left + 15, top + h / 2 + 3.5); ctx.lineTo(left + 21, top + h / 2 - 3.5); ctx.stroke();
  ctx.restore();
  const baseline = top + h / 2 + 4.5;
  text(ctx, p.name, left + 34, baseline, 13, alpha(INK, o), 700);
  if (p.more) text(ctx, p.more, left + 34 + nameW + 8, baseline, 12, alpha(MUTED, o), 500);
}

function card(ctx, c) {
  const o = c.opacity;
  if (o <= 0.01) return;
  const top = H - 26 - 84 + c.offsetY;
  const r = { left: 14, top, right: W - 14, bottom: top + 84 };
  panel(ctx, r, o);
  const half = (r.right - r.left - 36) / 2;
  const x1 = r.left + 18;
  const x2 = x1 + half + 18;
  text(ctx, c.km, x1, r.top + 42, 30, alpha(RED, o), 700);
  text(ctx, c.kmLabel, x1, r.top + 60, 12, alpha(MUTED, o), 500);
  text(ctx, c.stamps, x2, r.top + 42, 30, alpha(RED, o), 700);
  text(ctx, c.stampsLabel, x2, r.top + 60, 12, alpha(MUTED, o), 500);
  const barW = r.right - 18 - x1;
  ctx.fillStyle = `rgba(236,232,223,${o})`; roundRect(ctx, x1, r.bottom - 15, barW, 3, 2); ctx.fill();
  ctx.fillStyle = alpha(RED, o); roundRect(ctx, x1, r.bottom - 15, barW * c.progress, 3, 2); ctx.fill();
}

function finale(ctx, f) {
  const o = f.opacity;
  if (o <= 0.01) return;
  const top = H - 26 - 130 + f.offsetY;
  const r = { left: 14, top, right: W - 14, bottom: top + 130 };
  panel(ctx, r, o);
  const cx = W / 2;
  const countW = measure(ctx, f.count, 60, 700);
  const totalW = measure(ctx, f.total, 26, 500);
  const x = cx - (countW + totalW) / 2;
  text(ctx, f.count, x, r.top + 66, 60, alpha(INK, o), 700);
  text(ctx, f.total, x + countW, r.top + 66, 26, alpha(MUTED, o), 500);
  text(ctx, f.placesLabel, cx, r.top + 90, 14, alpha(INK, o), 700, 'center');
  text(ctx, f.km, cx, r.top + 110, 13, alpha(MUTED, o), 400, 'center');
}

function panel(ctx, r, o) {
  ctx.save();
  ctx.shadowColor = `rgba(0,0,0,${0.12 * o})`; ctx.shadowBlur = 9; ctx.shadowOffsetY = 2;
  ctx.fillStyle = `rgba(255,255,255,${0.87 * o})`;
  roundRect(ctx, r.left, r.top, r.right - r.left, r.bottom - r.top, 20); ctx.fill();
  ctx.restore();
}

/**
 * The white signature: the island, a hairline, the name. Free: large, in its
 * own band low in the frame (`w.centreY`, T-338: at two thirds it sat on the
 * day's road); paid: small, in a corner.
 */
function watermark(ctx, w) {
  const o = w.opacity;
  if (o <= 0.01) return;
  const free = w.tier === 'free';
  const size = free ? 42 : 10;
  const glyphW = free ? 78 : 17;
  const gap = free ? 18 : 5;
  const label = job.appName.toUpperCase();
  const strength = (free ? 0.93 : 0.85) * o;
  ctx.save();
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.letterSpacing = `${(free ? 0.12 : 0.08) * size}px`;
  const nameW = ctx.measureText(label).width;
  const glyphH = glyphW * (job.glyph.height / job.glyph.width);
  const total = glyphW + gap * 2 + 2 + nameW;
  const left = free ? (W - total) / 2 : W - 12 - total;
  const cy = free ? w.centreY : H - 11;
  ctx.shadowColor = 'rgba(0,0,0,0.47)'; ctx.shadowBlur = free ? 3 : 1.5; ctx.shadowOffsetY = 1;
  ctx.fillStyle = `rgba(255,255,255,${strength})`;
  const k = glyphW / job.glyph.width;
  ctx.beginPath();
  for (const ring of job.glyph.rings) {
    ring.forEach(([x, y], j) => (j ? ctx.lineTo(left + x * k, cy - glyphH / 2 + y * k) : ctx.moveTo(left + x * k, cy - glyphH / 2 + y * k)));
    ctx.closePath();
  }
  ctx.fill();
  if (free) ctx.fillRect(left + glyphW + gap, cy - 15, 2, 30);
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(label, left + glyphW + (free ? gap * 2 + 2 : gap), cy + size * 0.36);
  ctx.restore();
}

function endCard(ctx, e) {
  const o = e.opacity;
  if (o <= 0.01) return;
  ctx.fillStyle = `rgba(250,248,243,${0.86 * o})`;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(e.scale, e.scale); ctx.translate(-W / 2, -H / 2);
  const cy = H / 2;
  if (icon) {
    const s = 72;
    ctx.save();
    ctx.globalAlpha = o;
    roundRect(ctx, W / 2 - s / 2, cy - 110, s, s, 18); ctx.clip();
    ctx.drawImage(icon, W / 2 - s / 2, cy - 110, s, s);
    ctx.restore();
  }
  text(ctx, job.appName, W / 2, cy + 12, 44, alpha(INK, o), 700, 'center');
  text(ctx, e.text, W / 2, cy + 40, 14, alpha(MUTED, o), 400, 'center');
  ctx.restore();
}

// --- drawing helpers -------------------------------------------------------------

function text(ctx, s, x, y, size, color, weight, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.letterSpacing = '0px';
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function measure(ctx, s, size, weight) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.letterSpacing = '0px';
  return ctx.measureText(s).width;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, w), h, Math.min(r, h / 2, Math.max(0, w) / 2));
}

function alpha(hex, o) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, o))})`;
}


window.bruma = { load, play, exportVideo, cancel };
fit();
