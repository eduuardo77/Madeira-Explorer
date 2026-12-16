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
    shownLabels = -1;
    labelBase = null;
    shownGlow = -1;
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
  // The trip's roads, under the names.
  style.sources.trip = { type: 'geojson', data: roadData };
  const firstLabel = style.layers.findIndex((l) => l.type === 'symbol');
  const at = firstLabel < 0 ? style.layers.length : firstLabel;
  const width = (k) => ['interpolate', ['linear'], ['zoom'], 8, 2.2 * k, 10, 3.2 * k, 12, 4.6 * k];
  const on = ['boolean', ['feature-state', 'on'], false];
  style.layers.splice(at, 0,
    { id: 'trip-glow', type: 'line', source: 'trip', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': rgb(LIT), 'line-width': width(3.4), 'line-blur': 4, 'line-opacity': 0 } },
    { id: 'trip-casing', type: 'line', source: 'trip', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#ffffff', 'line-width': width(1.9), 'line-opacity': ['case', on, 0.85, 0] } },
    { id: 'trip', type: 'line', source: 'trip', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': coreColor(0), 'line-width': width(1), 'line-opacity': ['case', on, 1, 0] } },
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

let shownGlow = -1;
function glowAt(g) {
  const q = Math.round(g * 50) / 50;
  if (q === shownGlow) return;
  shownGlow = q;
  map.setPaintProperty('trip', 'line-color', coreColor(q));
  map.setPaintProperty('trip-glow', 'line-opacity', ['case', ['boolean', ['feature-state', 'on'], false], 0.3 * q, 0]);
}

// --- one frame -----------------------------------------------------------------

function showFrame(i) {
  const f = job.frames[i];
  map.jumpTo({ center: [f[1], f[2]], zoom: f[3], bearing: f[4] || 0, pitch: f[5] || 0, padding: { top: f[6] || 0, bottom: 0, left: 0, right: 0 } });
  roadsAt(f[0]);
  glowAt(job.overlays[i].roadGlow || 0);
  labelsAt(job.overlays[i].mapLabels ?? 1);
}

/** The map's own names faded (T-368): changed only when the step changes, a twentieth at a time. */
let shownLabels = -1;
function labelsAt(v) {
  const q = Math.round(v * 20) / 20;
  if (q === shownLabels) return;
  shownLabels = q;
  // Each layer's own opacity scaled, never replaced: the palette hides some names outright (`videoPalette.ts`).
  if (labelBase === null) {
    labelBase = map.getStyle().layers.filter((l) => l.type === 'symbol').map((l) => ({
      id: l.id, text: (l.paint && l.paint['text-opacity']) ?? 1, icon: (l.paint && l.paint['icon-opacity']) ?? 1,
    }));
  }
  for (const l of labelBase) {
    if (typeof l.text === 'number') map.setPaintProperty(l.id, 'text-opacity', l.text * q);
    if (typeof l.icon === 'number') map.setPaintProperty(l.id, 'icon-opacity', l.icon * q);
  }
}
let labelBase = null;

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
// The sketch's measures, in points; the caller has scaled the context. The
// cinematic pass (T-368): white type straight on the map, darkened at the top
// and the foot as a film's frame is, never a card; a serif for the place's
// name, light figures, small spaced capitals for everything that labels them.

/** The large title's baseline and the closing figures', as `videoOverlay.ts` (TITLE_Y, STATS_Y) keeps them clear. */
const TITLE_Y = 172;
const STATS_Y = 474;
const SERIF = '"Noto Serif", Georgia, serif';
const SHADE = '6,14,24';

function paintOverlay(ctx, o) {
  if (o.shade > 0.005) { ctx.fillStyle = `rgba(${SHADE},${o.shade})`; ctx.fillRect(0, 0, W, H); }
  vignette(ctx, o);
  visited(ctx, o.visited);
  if (o.place) place(ctx, o.place);
  head(ctx, o.head);
  if (o.title) title(ctx, o.title);
  if (o.header) header(ctx, o.header);
  if (o.day) day(ctx, o.day);
  if (o.live) live(ctx, o.live);
  if (o.summary) summary(ctx, o.summary);
  watermark(ctx, o.watermark);
  if (o.endCard) endCard(ctx, o.endCard);
  // A line each, the last at the foot (the satellite's maker has its own, T-367).
  o.credit.split('\n').reverse().forEach((line, k) => text(ctx, line, 12, H - 7 - k * 11, 8, 'rgba(255,255,255,0.62)', 400));
}

/** The frame's top and foot, darkened as a film's are: the type reads on sea, cloud or town. */
function vignette(ctx, o) {
  const top = ctx.createLinearGradient(0, 0, 0, 150);
  top.addColorStop(0, `rgba(${SHADE},0.5)`);
  top.addColorStop(1, `rgba(${SHADE},0)`);
  ctx.fillStyle = top; ctx.fillRect(0, 0, W, 150);
  const strength = 0.4 + 0.25 * (o.summary ? o.summary.opacity : 0);
  const foot = ctx.createLinearGradient(0, H - 260, 0, H);
  foot.addColorStop(0, `rgba(${SHADE},0)`);
  foot.addColorStop(1, `rgba(${SHADE},${strength})`);
  ctx.fillStyle = foot; ctx.fillRect(0, H - 260, W, 260);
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
    g.addColorStop(0, 'rgba(255,196,140,0)');
    g.addColorStop(1, `rgba(255,214,170,${0.8 * o})`);
    ctx.save();
    ctx.strokeStyle = g; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.restore();
  }
  const [x, y] = project(h.lon, h.lat);
  const halo = ctx.createRadialGradient(x, y, 0, x, y, 16 * h.scale);
  halo.addColorStop(0, `rgba(255,226,190,${0.7 * o})`);
  halo.addColorStop(1, 'rgba(255,226,190,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(x, y, 16 * h.scale, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${o})`;
  ctx.beginPath(); ctx.arc(x, y, 3.4 * (0.6 + 0.4 * h.scale), 0, Math.PI * 2); ctx.fill();
}

/** Every place passed so far: a small white dot on the map, ringed dark so it holds on any ground. */
function visited(ctx, count) {
  for (let k = 0; k < count && k < job.places.length; k += 1) {
    const [x, y] = project(job.places[k][0], job.places[k][1]);
    ctx.fillStyle = `rgba(${SHADE},0.45)`;
    ctx.beginPath(); ctx.arc(x, y, 3.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
  }
}

/** The stamp just passed: two rings spreading from where the pen passed it, its name beside it. */
function place(ctx, p) {
  const o = p.opacity;
  if (o <= 0.01) return;
  const [x, y] = project(p.lon, p.lat);
  ctx.save();
  for (const lag of [0, 0.28]) {
    const u = Math.max(0, Math.min(1, (p.pulse - lag) / (1 - lag)));
    if (u <= 0 || u >= 1) continue;
    ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - u) * o})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y, 5 + 26 * easeOutJs(u), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  // The name: beside the point, on whichever side has room, never off the frame.
  const size = 16;
  const nameW = measureWith(ctx, p.name, size, 400, SERIF, 'italic');
  const moreW = p.more ? measureSpaced(ctx, p.more.toUpperCase(), 8.5, 600, 0.16) : 0;
  const boxW = Math.max(nameW, moreW);
  const right = x + 14 + boxW <= W - 14;
  const lx = right ? x + 14 : Math.max(14, x - 14 - boxW);
  const ly = Math.max(140, Math.min(H - 120, y - 2));
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 1;
  ctx.font = `italic 400 ${size}px ${SERIF}`;
  ctx.letterSpacing = '0px'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = `rgba(255,255,255,${o})`;
  ctx.fillText(p.name, lx + (right ? 0 : boxW - nameW), ly + 5);
  if (p.more) spaced(ctx, p.more.toUpperCase(), lx + (right ? 0 : boxW - moreW), ly + 19, 8.5, `rgba(255,255,255,${0.8 * o})`, 600, 'left', 0.16);
  ctx.restore();
}

/** The large name: settling in at the opening, back over the island at the close. */
function title(ctx, t) {
  const o = t.opacity;
  if (o <= 0.01) return;
  const y = TITLE_Y + t.offsetY;
  let size = 46;
  while (size > 24 && measureSpaced(ctx, t.text, size, 400, t.spread, SERIF) > W - 48) size -= 1;
  ctx.save();
  ctx.shadowColor = `rgba(0,0,0,${0.4 * o})`; ctx.shadowBlur = 14; ctx.shadowOffsetY = 2;
  spaced(ctx, t.text, W / 2, y, size, `rgba(255,255,255,${o})`, 400, 'center', t.spread, SERIF);
  ctx.restore();
  const half = 22 * t.rule;
  if (half > 0.5) { ctx.fillStyle = `rgba(255,255,255,${0.75 * o})`; ctx.fillRect(W / 2 - half, y + 17, half * 2, 1); }
  // A long range ("24 de setembro a 11 de dezembro de 2026") spaces less, then shrinks, to stay inside the frame.
  const dates = t.dates.toUpperCase();
  let em = 0.22;
  let dateSize = 10.5;
  while (em > 0.08 && measureSpaced(ctx, dates, dateSize, 600, em) > W - 40) em -= 0.02;
  while (dateSize > 8 && measureSpaced(ctx, dates, dateSize, 600, em) > W - 40) dateSize -= 0.25;
  ctx.save();
  ctx.shadowColor = `rgba(0,0,0,${0.4 * o})`; ctx.shadowBlur = 8;
  spaced(ctx, dates, W / 2, y + 38, dateSize, `rgba(255,255,255,${0.88 * o * t.rule})`, 600, 'center', em);
  ctx.restore();
}

function header(ctx, h) {
  const o = h.opacity;
  if (o <= 0.01) return;
  spaced(ctx, h.text.toUpperCase(), 20, 40, 12, `rgba(255,255,255,${o})`, 700, 'left', 0.3);
  text(ctx, h.dates, 20, 56, 10.5, `rgba(255,255,255,${0.78 * o})`, 400);
}

function day(ctx, d) {
  if (d.opacity <= 0.01) return;
  spaced(ctx, d.text.toUpperCase(), W - 20, 40, 10.5, `rgba(255,255,255,${d.opacity})`, 700, 'right', 0.2);
  text(ctx, d.date, W - 20, 56, 10.5, `rgba(255,255,255,${0.78 * d.opacity})`, 400, 'right');
}

/** The road lit so far, large and light, the stamps beside it in small capitals. */
function live(ctx, l) {
  const o = l.opacity;
  if (o <= 0.01) return;
  const y = 98;
  ctx.save();
  ctx.shadowColor = `rgba(0,0,0,${0.35 * o})`; ctx.shadowBlur = 8;
  text(ctx, l.km, 18, y, 32, `rgba(255,255,255,${o})`, 300);
  const kmW = measure(ctx, l.km, 32, 300);
  text(ctx, l.unit, 18 + kmW + 4, y, 13, `rgba(255,255,255,${0.85 * o})`, 400);
  const unitW = measure(ctx, l.unit, 13, 400);
  ctx.fillStyle = `rgba(255,255,255,${0.45 * o})`;
  const sx = 18 + kmW + 4 + unitW + 12;
  ctx.fillRect(sx, y - 11, 1, 12);
  spaced(ctx, l.stamps.toUpperCase(), sx + 12, y - 1, 9.5, `rgba(255,255,255,${0.85 * o})`, 600, 'left', 0.16);
  ctx.restore();
  if (l.progress !== null) {
    ctx.fillStyle = `rgba(255,255,255,${0.22 * o})`; ctx.fillRect(20, y + 12, 120, 1);
    ctx.fillStyle = `rgba(255,255,255,${0.9 * o})`; ctx.fillRect(20, y + 12, 120 * l.progress, 1);
  }
}

/** The trip's figures, side by side under the island: a light figure over a spaced label, hairlines between. */
function summary(ctx, s) {
  const n = s.stats.length;
  if (n === 0 || s.opacity <= 0.01) return;
  const colW = Math.min(112, (W - 32) / n);
  const left = W / 2 - (colW * n) / 2;
  for (let k = 0; k < n; k += 1) {
    const st = s.stats[k];
    const cx = left + colW * (k + 0.5);
    const y = STATS_Y + st.offsetY;
    let size = 42;
    while (size > 24 && measure(ctx, st.value, size, 300) > colW - 10) size -= 1;
    ctx.save();
    ctx.shadowColor = `rgba(0,0,0,${0.35 * st.opacity})`; ctx.shadowBlur = 10;
    text(ctx, st.value, cx, y, size, `rgba(255,255,255,${st.opacity})`, 300, 'center');
    ctx.restore();
    // A label too wide for its column goes on two lines, split at the space nearest its middle.
    const caps = st.label.toUpperCase();
    const fits = (line) => measureSpaced(ctx, line, 8.5, 600, 0.16) <= colW - 8;
    let lines = [caps];
    if (!fits(caps) && caps.includes(' ')) {
      const spaces = [...caps].flatMap((c, i) => (c === ' ' ? [i] : []));
      const cut = spaces.reduce((best, i) => (Math.abs(i - caps.length / 2) < Math.abs(best - caps.length / 2) ? i : best));
      lines = [caps.slice(0, cut), caps.slice(cut + 1)];
    }
    let label = 8.5;
    while (label > 6.5 && !lines.every((line) => measureSpaced(ctx, line, label, 600, 0.16) <= colW - 8)) label -= 0.25;
    lines.forEach((line, j) => spaced(ctx, line, cx, y + 20 + j * 12, label, `rgba(255,255,255,${0.8 * st.opacity})`, 600, 'center', 0.16));
    if (k > 0) {
      ctx.fillStyle = `rgba(255,255,255,${0.28 * Math.min(st.opacity, s.stats[k - 1].opacity)})`;
      ctx.fillRect(left + colW * k, STATS_Y - 30, 1, 56);
    }
  }
}

/**
 * The white signature: the island, a hairline, the name. Free: large, in its
 * own band low in the frame (`w.centreY`, T-338); paid: small, in a corner.
 */
function watermark(ctx, w) {
  const o = w.opacity;
  if (o <= 0.01) return;
  const free = w.tier === 'free';
  const size = free ? 24 : 10;
  const glyphW = free ? 50 : 17;
  const gap = free ? 14 : 5;
  const label = job.appName.toUpperCase();
  const strength = (free ? 0.92 : 0.85) * o;
  const spacing = free ? 0.34 : 0.08;
  ctx.save();
  const nameW = measureSpaced(ctx, label, size, free ? 600 : 700, spacing) - spacing * size;
  const glyphH = glyphW * (job.glyph.height / job.glyph.width);
  const total = glyphW + gap * 2 + 1 + nameW;
  const left = free ? (W - total) / 2 : W - 12 - total;
  const cy = free ? w.centreY : H - 11;
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = free ? 4 : 1.5; ctx.shadowOffsetY = 1;
  ctx.fillStyle = `rgba(255,255,255,${strength})`;
  const k = glyphW / job.glyph.width;
  ctx.beginPath();
  for (const ring of job.glyph.rings) {
    ring.forEach(([x, y], j) => (j ? ctx.lineTo(left + x * k, cy - glyphH / 2 + y * k) : ctx.moveTo(left + x * k, cy - glyphH / 2 + y * k)));
    ctx.closePath();
  }
  ctx.fill();
  if (free) ctx.fillRect(left + glyphW + gap, cy - 11, 1, 22);
  spaced(ctx, label, left + glyphW + (free ? gap * 2 + 1 : gap), cy + size * 0.36, size, `rgba(255,255,255,${strength})`, free ? 600 : 700, 'left', spacing);
  ctx.restore();
}

function endCard(ctx, e) {
  const o = e.opacity;
  if (o <= 0.01) return;
  ctx.fillStyle = `rgba(${SHADE},${0.9 * o})`;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(e.scale, e.scale); ctx.translate(-W / 2, -H / 2);
  const cy = H / 2;
  if (icon) {
    const s = 64;
    ctx.save();
    ctx.globalAlpha = o;
    roundRect(ctx, W / 2 - s / 2, cy - 104, s, s, 16); ctx.clip();
    ctx.drawImage(icon, W / 2 - s / 2, cy - 104, s, s);
    ctx.restore();
  }
  spaced(ctx, job.appName, W / 2, cy + 8, 40, `rgba(255,255,255,${o})`, 400, 'center', 0.04, SERIF);
  ctx.fillStyle = `rgba(255,255,255,${0.6 * o})`; ctx.fillRect(W / 2 - 18, cy + 26, 36, 1);
  spaced(ctx, e.text.toUpperCase(), W / 2, cy + 48, 9.5, `rgba(255,255,255,${0.8 * o})`, 600, 'center', 0.2);
  ctx.restore();
}

// --- drawing helpers -------------------------------------------------------------

/**
 * Text with its letters spaced `em` apart. Canvas adds the spacing after the
 * last letter too, which pushes centred and right-aligned text off its mark:
 * drawn from the left, from the measured width without that last gap.
 */
function spaced(ctx, s, x, y, size, color, weight, align = 'left', em = 0, family = FONT) {
  const w = measureSpaced(ctx, s, size, weight, em, family) - em * size;
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.letterSpacing = `${em * size}px`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(s, left, y);
  ctx.letterSpacing = '0px';
}

function measureSpaced(ctx, s, size, weight, em, family = FONT) {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.letterSpacing = `${em * size}px`;
  const w = ctx.measureText(s).width;
  ctx.letterSpacing = '0px';
  return w;
}

function measureWith(ctx, s, size, weight, family, style = '') {
  ctx.font = `${style} ${weight} ${size}px ${family}`;
  ctx.letterSpacing = '0px';
  return ctx.measureText(s).width;
}

function easeOutJs(u) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3); }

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

function rgb(c) { return `rgb(${c[0]},${c[1]},${c[2]})`; }
function mix(a, b, u) { return a.map((v, i) => Math.round(v + (b[i] - v) * u)); }

window.bruma = { load, play, exportVideo, cancel };
fit();
