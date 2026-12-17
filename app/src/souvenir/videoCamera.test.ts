/**
 * Tests for the exported video's camera (T-329).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { fitBounds } from '../map/cameraFit.ts';
import { CLOSE_CAMERA, DAY_CAMERA, DRIFT_ZOOM, OPEN_ZOOM, cameraBreath, easePath, openCamera, settleCamera, videoCameraAt, videoCameraPath, zoomToHold, zoomToHoldPoints, orbitBearings, wrap180, ORBIT_MAX_DEG_PER_S, SWING_MAX_DEG_PER_S, type CameraDay } from './videoCamera.ts';

const viewport = { width: 360, height: 640, padding: { top: 100, bottom: 130, left: 20, right: 20 } };
const whole: [number, number, number, number] = [-17.25, 32.63, -16.65, 32.87];
// Days that jump about: small boxes far apart, some very short. The case that pumped.
const days: CameraDay[] = [
  { startMs: 1200, bounds: [-16.95, 32.63, -16.85, 32.68] },
  { startMs: 1600, bounds: [-17.2, 32.8, -17.1, 32.86] },
  { startMs: 1950, bounds: [-16.8, 32.7, -16.7, 32.75] },
  { startMs: 5000, bounds: [-17.25, 32.63, -16.65, 32.87] },
  { startMs: 9000, bounds: [-16.93, 32.64, -16.9, 32.66] },
];
const STEP = 1000 / 30;
const path = (options = DAY_CAMERA, follow?: (t: number) => { lon: number; lat: number } | null) =>
  videoCameraPath({ whole, days, viewport, durationMs: 15_000, stepMs: STEP, options, follow });

test('the zoom never moves faster than its limit', () => {
  for (const p of [path(), path(CLOSE_CAMERA, (t) => ({ lon: -17.2 + t / 30_000, lat: 32.7 }))]) {
    for (let i = 1; i < p.length; i += 1) {
      const rate = Math.abs(p[i].zoom - p[i - 1].zoom) / (STEP / 1000);
      assert.ok(rate <= DAY_CAMERA.zoomRateMax + 1e-9, `zoom ${rate.toFixed(3)} levels/s at ${p[i].atMs}`);
    }
  }
});

test('a day is framed at most zoomInMax closer than the whole trip, never further out', () => {
  const p = path();
  const wholeZoom = fitBounds(whole, viewport)!.zoom;
  for (const sample of p) {
    assert.ok(sample.zoom >= wholeZoom - 1e-6);
    assert.ok(sample.zoom <= wholeZoom + DAY_CAMERA.zoomInMax + 1e-6);
  }
});

test('the camera starts easing toward a day before the day begins (smoothed both ways)', () => {
  const p = path();
  const before = videoCameraAt(p, days[3].startMs - 300)!;
  const long = videoCameraAt(p, days[3].startMs - 2500)!;
  assert.notEqual(before.zoom.toFixed(4), long.zoom.toFixed(4));
});

test('the close camera holds its pan, and stays nearer the pen than the day camera', () => {
  const pen = (t: number) => ({ lon: -17.2 + (0.5 * t) / 15_000, lat: 32.66 + (0.15 * t) / 15_000 });
  const close = path(CLOSE_CAMERA, pen);
  for (let i = 1; i < close.length; i += 1) {
    const k = Math.cos((close[i].lat * Math.PI) / 180);
    const km = Math.hypot((close[i].lon - close[i - 1].lon) * k, close[i].lat - close[i - 1].lat) * 111.32;
    assert.ok(km / (STEP / 1000) <= CLOSE_CAMERA.panMaxKmPerS + 1e-6);
  }
  const dist = (c: { lon: number; lat: number }, t: number) => Math.hypot(c.lon - pen(t).lon, c.lat - pen(t).lat);
  const t = 8000;
  assert.ok(dist(videoCameraAt(close, t)!, t) < dist(videoCameraAt(path(), t)!, t));
});

test('the same input gives the same path (a video is made frame by frame)', () => {
  assert.deepEqual(path(), path());
});

test('between samples the camera is interpolated, and out of range it holds', () => {
  const p = path();
  const mid = videoCameraAt(p, (p[10].atMs + p[11].atMs) / 2)!;
  assert.ok(Math.abs(mid.zoom - (p[10].zoom + p[11].zoom) / 2) < 1e-9);
  assert.deepEqual(videoCameraAt(p, -100), { lon: p[0].lon, lat: p[0].lat, zoom: p[0].zoom });
  assert.equal(videoCameraAt([], 0), null);
});

test('the close eases onto its target and rests there, leaving what came before alone', () => {
  const p = path();
  const target = { lon: -16.95, lat: 32.75, zoom: 9 };
  const settled = settleCamera(p, target, 12_000, 1500);
  assert.deepEqual(settled[0], p[0]);
  const before = settled.find((s) => s.atMs >= 11_900)!;
  assert.deepEqual(before, p[p.indexOf(p.find((s) => s.atMs >= 11_900)!)]);
  const last = settled[settled.length - 1];
  assert.ok(Math.abs(last.lon - target.lon) < 1e-9 && Math.abs(last.zoom - target.zoom) < 1e-9);
});

test('with keep, what must stay in view never leaves the frame, and closing in is slow', () => {
  // The pen's road so far: a box that grows west to east across the island.
  const boundsAt = (t: number): [number, number, number, number] | null =>
    t < 1200 ? null : [-17.2, 32.65, -17.2 + Math.min(0.5, (t - 1200) / 20_000), 32.8];
  const padding = { top: 112, bottom: 28, left: 12, right: 12 };
  const p = videoCameraPath({ whole, days, viewport, durationMs: 15_000, stepMs: STEP, options: DAY_CAMERA, keep: { boundsAt, padding } });
  for (const sample of p) {
    assert.ok(sample.zoom <= zoomToHold(sample, boundsAt(sample.atMs), viewport, padding) + 1e-9, `cropped at ${sample.atMs}`);
  }
  for (let i = 1; i < p.length; i += 1) {
    assert.ok((p[i].zoom - p[i - 1].zoom) / (STEP / 1000) <= DAY_CAMERA.zoomInRateMax + 1e-9, `closing in too fast at ${p[i].atMs}`);
  }
});

test('zoomToHold: a box fits at the zoom it gives, and not much closer', () => {
  const camera = { lon: -16.95, lat: 32.75, zoom: 0 };
  const box: [number, number, number, number] = [-17.1, 32.7, -16.9, 32.8];
  const z = zoomToHold(camera, box, viewport, { top: 0, bottom: 0, left: 0, right: 0 });
  // West edge is 0.15 deg from the centre, half the frame is 180 points.
  const world = 256 * 2 ** z;
  assert.ok(Math.abs((0.15 / 360) * world - 180) < 0.5);
  assert.equal(zoomToHold(camera, null, viewport, {}), Infinity);
});

test('zoomToHold tilted (T-339): the near half needs more room, the far half less, flat is flat', () => {
  const camera = { lon: -16.95, lat: 32.75, zoom: 0 };
  const none = { top: 0, bottom: 0, left: 0, right: 0 };
  const box = (south: number, north: number): [number, number, number, number] => [-17.1, south, -16.8, north];
  // Barely tilted: the same answer as from straight above.
  const flat = zoomToHold(camera, box(32.7, 32.8), viewport, none);
  assert.ok(Math.abs(zoomToHold(camera, box(32.7, 32.8), viewport, none, 1e-6) - flat) < 1e-6);
  // A day below the centre (Caniço, the south coast): magnified, so held further out.
  const near = box(32.6, 32.74);
  assert.ok(zoomToHold(camera, near, viewport, none, 50) < zoomToHold(camera, near, viewport, none) - 0.1);
  // A day above it: shrunk by the distance, so it may come closer.
  const far = box(32.76, 32.8);
  assert.ok(zoomToHold(camera, far, viewport, none, 50) > zoomToHold(camera, far, viewport, none));
});

test('cameraBreath: opens wide, settles, and drifts in only after the close', () => {
  const at = { openMs: 1600, driftFromMs: 16_000, endMs: 20_000 };
  assert.equal(cameraBreath(0, at), -OPEN_ZOOM);
  assert.equal(cameraBreath(1600, at), 0);
  assert.equal(cameraBreath(10_000, at), 0);
  assert.ok(Math.abs(cameraBreath(20_000, at) - DRIFT_ZOOM) < 1e-9);
  for (let t = 0; t < 20_000; t += 33) assert.ok(Math.abs(cameraBreath(t + 33, at) - cameraBreath(t, at)) / 0.033 < 0.3, `breath too quick at ${t}`);
});

test('openCamera: held on the target, then the path itself', () => {
  const p = path();
  const target = { lon: -16.95, lat: 32.75, zoom: 9 };
  const opened = openCamera(p, target, 3000, 1200);
  const at = (t: number) => opened[Math.round(t / STEP)];
  assert.deepEqual([at(0).lon, at(0).lat, at(0).zoom], [target.lon, target.lat, target.zoom]);
  assert.deepEqual(at(5000), p[Math.round(5000 / STEP)]);
});


test('easePath: never slides faster than asked, never closer than it was, and eases (T-367)', () => {
  // A camera that jumps 20 km east in one step, holding zoom 13, then holds.
  const path = Array.from({ length: 360 }, (_, i) => ({ atMs: i * 33.3, lon: i < 180 ? -16.9 : -16.7, lat: 32.65, zoom: 13 }));
  const eased = easePath(path, { smoothMs: 450, panMaxPtPerS: 150 });
  const mx = (lon: number) => (lon + 180) / 360;
  let worst = 0;
  for (let i = 1; i < eased.length; i += 1) {
    const world = 256 * 2 ** ((eased[i].zoom + eased[i - 1].zoom) / 2);
    worst = Math.max(worst, (Math.abs(mx(eased[i].lon) - mx(eased[i - 1].lon)) * world * 1000) / 33.3);
    assert.ok(eased[i].zoom <= path[i].zoom + 1e-9);
  }
  assert.ok(worst <= 150 * 1.15, `slid at ${worst.toFixed(0)} pt/s`);
  // Pulled back mid-move, and back in by the end.
  assert.ok(eased[180].zoom < 12);
  assert.ok(eased[0].zoom > 12.9 && eased[359].zoom > 12.9);
});

// --- the turn (T-369) ---------------------------------------------------------

const ORBIT = { durationMs: 15_000, stepMs: 1000 / 60, drawFromMs: 2_000, drawToMs: 12_000, northUpMs: 14_200 };
const ring = (fromDeg: number, toDeg: number) => (t: number) => {
  if (t < ORBIT.drawFromMs) return null;
  const u = Math.min(1, (t - ORBIT.drawFromMs) / (ORBIT.drawToMs - ORBIT.drawFromMs));
  // Degrees round the centre, clockwise from north, as seen on a map.
  const a = ((fromDeg + (toDeg - fromDeg) * u) * Math.PI) / 180;
  return { lon: -17 + 0.3 * Math.sin(a) / Math.cos((32.75 * Math.PI) / 180), lat: 32.75 + 0.3 * Math.cos(a) };
};
const orbit = (penAt: (t: number) => { lon: number; lat: number } | null) =>
  orbitBearings({ centre: { lon: -17, lat: 32.75 }, radiusDeg: 0.3, penAt, ...ORBIT });
const stepsOf = (b: number[]) => b.slice(1).map((v, i) => v - b[i]);

test('orbitBearings: a trip round the island turns once, one way, never past 55 degrees a second, and ends north up', () => {
  // From the south coast, round by the west, north and east.
  const b = orbit(ring(180, 180 + 360));
  const steps = stepsOf(b);
  assert.ok(steps.every((d) => d >= -1e-9) || steps.every((d) => d <= 1e-9));
  assert.ok(Math.max(...steps.map(Math.abs)) * 60 <= ORBIT_MAX_DEG_PER_S + 1e-6);
  assert.ok(Math.abs(b[b.length - 1] - b[0]) > 270, `turned ${b[b.length - 1] - b[0]}`);
  const last = b[b.length - 1];
  assert.ok(Math.abs(last / 360 - Math.round(last / 360)) < 1e-6);
});

test('orbitBearings: the road being drawn is on the near side, seen from the sea', () => {
  const pen = ring(180, 180 + 360);
  const b = orbit(pen);
  let near = 0;
  let all = 0;
  for (let i = 0; i < b.length; i += 1) {
    const t = i * ORBIT.stepMs;
    if (t < 3_000 || t > 11_000) continue;
    const p = pen(t)!;
    // The camera faces from the pen toward the centre.
    const facing = (Math.atan2((-17 - p.lon) * Math.cos((32.75 * Math.PI) / 180), 32.75 - p.lat) * 180) / Math.PI;
    all += 1;
    if (Math.abs(wrap180(b[i] - facing)) < 60) near += 1;
  }
  assert.ok(near / all > 0.8, `${near} of ${all}`);
});

test('orbitBearings: a trip that stayed in the south swings gently, never round to the north', () => {
  // Along the south coast, west to east.
  const b = orbit(ring(225, 135));
  assert.ok(Math.max(...b.map(Math.abs)) < 70, `reached ${Math.max(...b.map(Math.abs))}`);
});

test('orbitBearings: a trip on the north coast is seen from the north while it draws', () => {
  const b = orbit(ring(-20, 20));
  const mid = b[Math.round(7_000 / ORBIT.stepMs)];
  assert.ok(Math.abs(wrap180(mid - 180)) < 45, `mid ${mid}`);
  const last = b[b.length - 1];
  assert.ok(Math.abs(last / 360 - Math.round(last / 360)) < 1e-6);
});

test('orbitBearings: a trip told not to turn only swings, even where the pen asks to be seen from the north', () => {
  const b = orbitBearings({ centre: { lon: -17, lat: 32.75 }, radiusDeg: 0.3, penAt: ring(-20, 20), ...ORBIT, turns: false });
  assert.ok(Math.max(...b.map(Math.abs)) <= 30 + 1e-9, `reached ${Math.max(...b.map(Math.abs))}`);
  assert.ok(Math.abs(b[b.length - 1]) < 1e-9);
});

// The pen through these bearings round the centre, in turn, while it draws.
const through = (degs: number[]) => (t: number) => {
  if (t < ORBIT.drawFromMs) return null;
  const u = Math.min(1, (t - ORBIT.drawFromMs) / (ORBIT.drawToMs - ORBIT.drawFromMs)) * (degs.length - 1);
  const k = Math.min(degs.length - 2, Math.floor(u));
  return ring(degs[k], degs[k + 1])(ORBIT.drawFromMs + (u - k) * (ORBIT.drawToMs - ORBIT.drawFromMs));
};

test('orbitBearings: a turn never stops and starts again where the pen doubles back', () => {
  for (const degs of [[180, 300, 240, 540], [180, 330, 250, 400, 350, 540]]) {
    const b = orbit(through(degs));
    const speed = stepsOf(b).map((d) => Math.abs(d) * 60);
    assert.ok(Math.abs(b[b.length - 1] - b[0]) > 355, 'a whole turn');
    // Between its first and last frame over 20 degrees a second, never under 5.
    const first = speed.findIndex((v) => v > 20);
    const last = speed.length - 1 - [...speed].reverse().findIndex((v) => v > 20);
    const slowest = Math.min(...speed.slice(first, last + 1));
    assert.ok(slowest > 5, `${JSON.stringify(degs)}: slowed to ${slowest.toFixed(1)} deg/s`);
    assert.ok(Math.max(...speed) <= ORBIT_MAX_DEG_PER_S + 1e-6);
  }
});

test('orbitBearings: a swing is gentle, never faster than SWING_MAX_DEG_PER_S', () => {
  const b = orbit(ring(225, 135));
  assert.ok(Math.abs(b[b.length - 1]) < 1e-9, 'a swing, not a turn');
  const fastest = Math.max(...stepsOf(b).map((d) => Math.abs(d) * 60));
  assert.ok(fastest <= SWING_MAX_DEG_PER_S + 1e-6, `${fastest.toFixed(1)} deg/s`);
});

test('orbitBearings: no road, no turn; the same input gives the same turn', () => {
  assert.ok(orbit(() => null).every((v) => v === 0));
  assert.deepEqual(orbit(ring(180, 540)), orbit(ring(180, 540)));
});

test('zoomToHoldPoints: turned, a long island fits closer upright than across a tall frame', () => {
  const viewport = { width: 360, height: 640 };
  const camera = { lon: 0, lat: 0, zoom: 0 };
  // A long east-west island: across, the width limits it; turned a quarter, the height does.
  const island: [number, number][] = [[-0.3, 0], [0.3, 0], [0, 0.08], [0, -0.08]];
  const across = zoomToHoldPoints(camera, island, viewport, {}, 0, 0, 0);
  const upright = zoomToHoldPoints(camera, island, viewport, {}, 0, 0, 90);
  assert.ok(upright > across + 0.5, `${upright} vs ${across}`);
  // Unturned and flat it agrees with zoomToHold on the box.
  const box: [number, number, number, number] = [-0.3, -0.08, 0.3, 0.08];
  assert.ok(Math.abs(zoomToHold(camera, box, viewport, {}) - zoomToHoldPoints(camera, [[-0.3, -0.08], [0.3, 0.08]], viewport, {})) < 1e-3);
});
