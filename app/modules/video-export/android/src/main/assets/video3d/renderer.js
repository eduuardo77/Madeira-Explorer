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
 * The map is always north up (the lead, 25 Nov); the job tilts it.
 */
'use strict';

const W = 360;
const H = 640;
/** How far the relief is raised: Madeira's 1,862 m read at the whole island's distance. */
const EXAGGERATION = 1.8;
/** New road stays bright this long, ms, then settles to the deep red. */
const FRESH_MS = 900;
const SETTLED = [0xb3, 0x3a, 0x0a];
const LIT = [0xe8, 0x55, 0x14];
const FRESH = [0xff, 0x7a, 0x33];
/** The close's wave front (T-367): warm and bright as it passes, settling to lit. */
const FLASH = [0xff, 0xf1, 0xb8];
const FRONT_GLOW = [0xff, 0xc0, 0x40];
/** The sea, when the style names none (`map/videoPalette.ts` gives #2687C2). */
const SEA = '#2687C2';
let seaColour = SEA;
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

/** Called by the app with the job, the map style and the app's icon (a data URL). */
async function load(jobData, style, iconUrl) {
  try {
    job = jobData;
    icon = iconUrl ? await image(iconUrl) : null;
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
  // Past the horizon, the sea (T-367): tilted at 60 with the centre set low, the
  // close camera shows the horizon when it pulls back, and MapLibre drew its
  // default sky in stripes over a band it left undrawn, which saved as dark grey
  // (the lead's "grey sky band"). The sky, the fog and what lies under the map
  // are the sea's colour: the sea runs on to the top of the frame.
  const water = style.layers.find((l) => l.type === 'fill' && /water/.test(l.id) && typeof l.paint?.['fill-color'] === 'string');
  seaColour = water ? water.paint['fill-color'] : SEA;
  style.sky = { 'sky-color': seaColour, 'horizon-color': seaColour, 'fog-color': seaColour,
    'sky-horizon-blend': 1, 'horizon-fog-blend': 1, 'fog-ground-blend': 1, 'atmosphere-blend': 0 };
  document.body.style.background = seaColour;
  // The trip's roads, under the names.
  style.sources.trip = { type: 'geojson', data: roadData };
  const firstLabel = style.layers.findIndex((l) => l.type === 'symbol');
  const at = firstLabel < 0 ? style.layers.length : firstLabel;
  // The line, D of four tried at Funchal on the P30 (T-367; the lead, 15 Dec 2026: "D for
  // now"). No white edge: the expressway's two carriageways are two roads on the map, and
  // edged they read as two or three lines with white between them, "a spaghetti mess";
  // unedged they fuse into one road. Thinner around zoom 10, where Funchal's main roads,
  // 100 to 300 m apart, ran together; as before from zoom 12 in. Not thinner below 10:
  // D as first built took it to 1.2 at zoom 8 and the whole trip's line (zoom 8.6) all
  // but vanished on the island. Town streets at half weight (`s`, from the road graph).
  const on = ['boolean', ['feature-state', 'on'], false];
  style.layers.splice(at, 0,
    { id: 'trip-glow', type: 'line', source: 'trip', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': rgb(LIT), 'line-width': width(2.2), 'line-blur': 4, 'line-opacity': 0 } },
    { id: 'trip', type: 'line', source: 'trip', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': coreColor(0), 'line-width': width(0.6), 'line-opacity': ['case', on, 1, 0] } },
  );
  const m = new maplibregl.Map({
    container: 'map', style, interactive: false, attributionControl: false, fadeDuration: 0,
    preserveDrawingBuffer: true, maxPitch: 85, center: [job.frames[0][1], job.frames[0][2]], zoom: job.frames[0][3],
  });
  await new Promise((resolve, reject) => { m.once('load', resolve); m.once('error', (e) => reject(e.error || e)); });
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
/** A town street's line against a main road's, as a share of its width (T-367). */
const STREET_WIDTH = 0.5;
/** [endMs, id] in the order the pen reaches them. */
let segments = [];
/** Each segment's two ends, [lon, lat], by id: which terrain tiles to redraw when it changes. */
let segmentEnds = [];

function buildRoads() {
  const features = [];
  segments = [];
  segmentEnds = [];
  let id = 0;
  // `r`: when the pen drew the piece, 0 to 1 over the trip; the close's wave runs by it.
  const lastMs = Math.max(1, ...job.strokes.map((stroke) => stroke.t[stroke.t.length - 1] || 0));
  for (const stroke of job.strokes) {
    for (let k = 1; k < stroke.c.length; k += 1) {
      const a = stroke.c[k - 1];
      const b = stroke.c[k];
      const properties = { r: Math.round((stroke.t[k] / lastMs) * 1e4) / 1e4 };
      if (stroke.s && stroke.s[k - 1] === 1) properties.s = 1;
      features.push({ type: 'Feature', id, properties, geometry: { type: 'LineString', coordinates: [[a[0] / 1e5, a[1] / 1e5], [b[0] / 1e5, b[1] / 1e5]] } });
      segments.push([stroke.t[k], id]);
      segmentEnds.push([[a[0] / 1e5, a[1] / 1e5], [b[0] / 1e5, b[1] / 1e5]]);
      id += 1;
    }
  }
  segments.sort((p, q) => p[0] - q[0]);
  roadData = { type: 'FeatureCollection', features };
}

let shownTo = 0; // segments[0, shownTo) are on
let fresh = new Map(); // id -> endMs, while fresh
let lastT = -1;

function resetRoads() {
  if (map) map.removeFeatureState({ source: 'trip' });
  shownTo = 0;
  fresh = new Map();
  lastT = -1;
  pendingRedrape = new Set();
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

/** The roads as the pen has them at `t`: new ones switched on, fresh ones fading. */
function roadsAt(t) {
  if (t < lastT) resetRoads();
  lastT = t;
  while (shownTo < segments.length && segments[shownTo][0] <= t) {
    const [end, id] = segments[shownTo];
    fresh.set(id, end);
    shownTo += 1;
  }
  for (const id of fresh.keys()) pendingRedrape.add(id);
  for (const [id, end] of fresh) {
    const age = Math.min(1, (t - end) / FRESH_MS);
    map.setFeatureState({ source: 'trip', id }, { on: true, age });
    if (age >= 1) fresh.delete(id);
  }
  // Saving redraws every frame; the preview at most every REDRAPE_MS, which is
  // what keeps it smooth on the P30. The pen's head is on the overlay, so the
  // road catching up behind it a beat later does not show.
  const now = performance.now();
  if (pendingRedrape.size > 0 && (exporting || now - lastRedrape >= REDRAPE_MS)) {
    redrapeRoads([...pendingRedrape]);
    pendingRedrape.clear();
    lastRedrape = now;
  }
}

/** The road's colour: fresh orange settling to red; at the close, red warming toward lit. */
function coreColor(glow) {
  const settledNow = mix(SETTLED, LIT, glow);
  return ['interpolate', ['linear'], ['coalesce', ['feature-state', 'age'], 1], 0, rgb(FRESH), 1, rgb(settledNow)];
}

/**
 * The line's width by zoom, times `k`; `bump`, an expression, widens it (the wave's front).
 * D of four tried at Funchal (see `makeMap`).
 */
function width(k, bump) {
  const byKind = (w) => {
    const base = ['case', ['==', ['get', 's'], 1], w * STREET_WIDTH, w];
    return bump ? ['*', base, bump] : base;
  };
  return ['interpolate', ['linear'], ['zoom'], 8, byKind(2.6 * k), 10, byKind(2.6 * k), 11, byKind(3.0 * k), 12, byKind(4.6 * k)];
}

/**
 * The close (T-367): a wave runs through the roads in the order they were
 * driven (`roadWave`), a warm bright front, wider and glowing, that leaves
 * them lit behind it. The glow is the front's alone: on every road at once it
 * piled up over a town into one red patch (Funchal, the whole trip, 15 Dec).
 */
let shownGlow = -1;
let shownWave = -1;
function glowAt(g, wave) {
  const q = Math.round(g * 50) / 50;
  const w = Math.round(wave * 240) / 240;
  if (q === shownGlow && w === shownWave) return;
  shownGlow = q;
  shownWave = w;
  const on = ['boolean', ['feature-state', 'on'], false];
  if (w <= 0) {
    map.setPaintProperty('trip', 'line-color', coreColor(q));
    map.setPaintProperty('trip', 'line-width', width(0.6));
    map.setPaintProperty('trip-glow', 'line-opacity', 0);
    return;
  }
  const behind = ['-', w, ['get', 'r']];
  // Bold enough to see from the whole island (a first, gentler front did not show on the P30).
  const front = ['interpolate', ['linear'], behind, -0.02, 0, 0, 1, 0.09, 0];
  map.setPaintProperty('trip', 'line-color', ['case', ['<', behind, 0], coreColor(0),
    ['interpolate', ['linear'], behind, 0, rgb(FLASH), 0.1, rgb(mix(SETTLED, LIT, q))]]);
  map.setPaintProperty('trip', 'line-width', width(0.6, ['+', 1, ['*', 1.6, front]]));
  map.setPaintProperty('trip-glow', 'line-color', rgb(FRONT_GLOW));
  map.setPaintProperty('trip-glow', 'line-width', width(2.2, ['+', 1, ['*', 0.6, front]]));
  map.setPaintProperty('trip-glow', 'line-opacity', ['case', on, ['*', 0.7, front], 0]);
}

// --- one frame -----------------------------------------------------------------

function showFrame(i) {
  const f = job.frames[i];
  map.jumpTo({ center: [f[1], f[2]], zoom: f[3], bearing: f[4] || 0, pitch: f[5] || 0, padding: { top: f[6] || 0, bottom: 0, left: 0, right: 0 } });
  roadsAt(f[0]);
  glowAt(job.overlays[i].roadGlow || 0, job.overlays[i].roadWave || 0);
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
      // Under the map, the sea: what the map leaves undrawn past its far edge (see `makeMap`).
      ctx.fillStyle = seaColour;
      ctx.fillRect(0, 0, outW, outH);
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
  if (o.place) placeTag(ctx, o.place);
  const below = titleCard(ctx, o.title, o.day, o.line);
  if (o.pill) pill(ctx, o.pill, below);
  if (o.card) card(ctx, o.card);
  if (o.finale) finale(ctx, o.finale);
  watermark(ctx, o.watermark);
  if (o.endCard) endCard(ctx, o.endCard);
  // White since the deeper sea (T-367): the grey was lost on it.
  text(ctx, o.credit, 12, H - 7, 8.5, 'rgba(255,255,255,0.78)', 400);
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
    g.addColorStop(0, 'rgba(255,140,80,0)');
    g.addColorStop(1, `rgba(255,140,80,${0.85 * o})`);
    ctx.save();
    ctx.strokeStyle = g; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.restore();
  }
  const [x, y] = project(h.lon, h.lat);
  ctx.fillStyle = `rgba(255,154,92,${0.55 * o})`;
  ctx.beginPath(); ctx.arc(x, y, 11 * h.scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${o})`;
  ctx.beginPath(); ctx.arc(x, y, 3.6 * (0.6 + 0.4 * h.scale), 0, Math.PI * 2); ctx.fill();
}

/**
 * The title's card (T-367; the lead: "an animated kind of video, it must be
 * fun"): a white card that pops in, the destination and the dates, then, as
 * the pen draws, the day on a red badge that pops at each new day, and the
 * line (*Discreta*), each row growing the card as it comes. It replaced a white
 * wash down from the top that read, over the sea, as a grey band of sky.
 * Returns the card's foot, points: the stamp's pill goes under it.
 */
function titleCard(ctx, title, d, line) {
  const o = title.opacity;
  if (o <= 0.01) return 14;
  const left = 14;
  const top = 14 + title.offsetY;
  const pad = 13;
  const dayO = d ? d.opacity : 0;
  const lineO = line ? line.opacity : 0;
  const titleW = measure(ctx, title.text, 24, 700);
  const datesW = measure(ctx, title.dates, 12, 500);
  const badgeW = d ? measure(ctx, d.text, 11.5, 700) + 16 : 0;
  const dayW = d ? badgeW + 7 + measure(ctx, d.date, 12, 500) : 0;
  const lineW = line ? measure(ctx, line.text, 13, 700) : 0;
  const base = Math.max(titleW, datesW);
  const inner = Math.max(base, base + (dayW - base) * dayO, base + (lineW - base) * lineO);
  const w = Math.min(W - 28, inner + pad * 2);
  let y = top + (title.dates ? 54 : 41); // under the dates, or the title alone
  const dayTop = y + 3;
  y += 25 * dayO;
  const lineBase = y + 14;
  y += 19 * lineO;
  const bottom = y + 10;

  ctx.save();
  // The pop: scaled about the card's corner.
  ctx.translate(left, top); ctx.scale(title.scale, title.scale); ctx.translate(-left, -top);
  ctx.save();
  ctx.shadowColor = `rgba(0,0,0,${0.16 * o})`; ctx.shadowBlur = 10; ctx.shadowOffsetY = 2;
  ctx.fillStyle = `rgba(255,255,255,${0.95 * o})`;
  roundRect(ctx, left, top, w, bottom - top, 18); ctx.fill();
  ctx.restore();
  text(ctx, title.text, left + pad, top + 33, 24, alpha(INK, o), 700);
  if (title.dates) text(ctx, title.dates, left + pad, top + 50, 12, alpha(SUB, o), 500);
  if (d && dayO > 0.01) {
    const a = o * dayO;
    const bx = left + pad;
    ctx.save();
    ctx.translate(bx + badgeW / 2, dayTop + 9); ctx.scale(d.scale, d.scale); ctx.translate(-(bx + badgeW / 2), -(dayTop + 9));
    ctx.fillStyle = alpha(RED, a);
    roundRect(ctx, bx, dayTop, badgeW, 18, 9); ctx.fill();
    text(ctx, d.text, bx + badgeW / 2, dayTop + 13, 11.5, `rgba(255,255,255,${a})`, 700, 'center');
    ctx.restore();
    text(ctx, d.date, bx + badgeW + 7, dayTop + 13.5, 12, alpha(SUB, a), 500);
  }
  if (line && lineO > 0.01) text(ctx, line.text, left + pad, lineBase, 13, alpha(RED, o * lineO), 700);
  ctx.restore();
  return top + (bottom - top) * title.scale;
}

/**
 * The municipality the pen stays in (T-367): a white tag on a stem over the
 * spot, popping up out of it and shrinking back. Kept inside the frame.
 */
function placeTag(ctx, p) {
  if (p.opacity <= 0.01 || p.scale <= 0.01) return;
  const [x, y] = project(p.lon, p.lat);
  if (!Number.isFinite(x) || !Number.isFinite(y) || y < 120 || y > H - 40) return;
  const o = p.opacity;
  const h = 26;
  const w = measure(ctx, p.name, 13, 700) + 34;
  const stem = 16;
  const top = y - stem - h;
  const left = Math.max(10, Math.min(W - 10 - w, x - w / 2));
  ctx.save();
  ctx.translate(x, y); ctx.scale(p.scale, p.scale); ctx.translate(-x, -y);
  // The spot: a ring on the ground.
  ctx.strokeStyle = `rgba(255,255,255,${0.95 * o})`; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = `rgba(255,255,255,${0.9 * o})`; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, top + h); ctx.stroke();
  ctx.save();
  ctx.shadowColor = `rgba(0,0,0,${0.2 * o})`; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
  ctx.fillStyle = `rgba(255,255,255,${0.97 * o})`;
  roundRect(ctx, left, top, w, h, h / 2); ctx.fill();
  ctx.restore();
  // A pin: a red disc, white in its middle.
  ctx.fillStyle = alpha(RED, o);
  ctx.beginPath(); ctx.arc(left + 14, top + h / 2, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${o})`;
  ctx.beginPath(); ctx.arc(left + 14, top + h / 2, 2.4, 0, Math.PI * 2); ctx.fill();
  text(ctx, p.name, left + 25, top + h / 2 + 4.5, 13, alpha(INK, o), 700);
  ctx.restore();
}

function pill(ctx, p, below) {
  const o = p.opacity;
  if (o <= 0.01) return;
  const nameW = measure(ctx, p.name, 13, 700);
  const moreW = p.more ? 8 + measure(ctx, p.more, 12, 500) : 0;
  const w = 34 + nameW + moreW + 13;
  const left = 14 + p.offsetX;
  const top = below + 8;
  const h = 30;
  ctx.save();
  ctx.translate(left + 16, top + h / 2); ctx.scale(p.scale, p.scale); ctx.translate(-(left + 16), -(top + h / 2));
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
  ctx.restore();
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

function rgb(c) { return `rgb(${c[0]},${c[1]},${c[2]})`; }
function mix(a, b, u) { return a.map((v, i) => Math.round(v + (b[i] - v) * u)); }

window.bruma = { load, play, exportVideo, cancel };
fit();
