/**
 * The tutorial's scene (T-347): `content/tour.json`, the route its roads draw
 * and the places its stamps land on.
 *
 *     node tools/build-tour.mjs [--db tools/out/demo-reel/demo.db]
 *
 * The route is the demo month's (`tools/make-demo-db.mjs`, the same month the
 * store screenshots and the video use): every recorded fix, split where it
 * jumps, thinned to what a phone-wide island needs (Douglas-Peucker, 20 m).
 * It is a picture of what the app does, not anybody's trip. In content, not in
 * `app/`, because the app holds no knowledge of the island (D-017).
 *
 * The places: three that land on page 2 (close together, so one close-up holds
 * them), two more that fly into the passport, four waiting there in grey.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i === -1 ? fallback : process.argv[i + 1]; };
const db = new DatabaseSync(arg('db', 'tools/out/demo-reel/demo.db'), { readOnly: true });
const fixes = db.prepare('SELECT lat, lon FROM raw_fix ORDER BY ts').all();

const R = 6371000;
const metres = (a, b) => {
  const k = Math.cos(((a[1] + b[1]) / 2) * Math.PI / 180);
  return Math.hypot((b[0] - a[0]) * k, b[1] - a[1]) * Math.PI / 180 * R;
};
function thin(points, tolerance) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length); keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let far = -1, best = tolerance;
    for (let i = a + 1; i < b; i++) {
      // distance from i to segment a-b, in metres, flat locally
      const A = points[a], B = points[b], P = points[i];
      const ab = metres(A, B), ap = metres(A, P), bp = metres(B, P);
      let d;
      if (ab < 1e-6) d = ap; else { const s = (ab + ap + bp) / 2; d = 2 * Math.sqrt(Math.max(0, s * (s - ab) * (s - ap) * (s - bp))) / ab; }
      if (d > best) { best = d; far = i; }
    }
    if (far >= 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  return points.filter((_, i) => keep[i]);
}

const runs = []; let run = [];
for (const f of fixes) {
  const p = [f.lon, f.lat];
  if (run.length && metres(run[run.length - 1], p) > 1500) { if (run.length > 3) runs.push(run); run = []; }
  run.push(p);
}
if (run.length > 3) runs.push(run);
const route = runs.map((r) => thin(r, 20).map(([lon, lat]) => [+lon.toFixed(5), +lat.toFixed(5)])).filter((r) => r.length > 1);

const pack = JSON.parse(readFileSync('content/pois.json', 'utf8'));
const ids = new Set(pack.places.map((p) => p.id));
const landing = ['camara-de-lobos', 'pico-do-areeiro', 'ponta-do-sol'];
const passport = ['porto-moniz', 'machico'];
const waiting = ['sao-vicente', 'santana', 'calheta', 'cabo-girao'];
for (const id of [...landing, ...passport, ...waiting]) if (!ids.has(id)) throw new Error(`no place ${id}`);

const out = { formatVersion: 1, source: 'tools/build-tour.mjs, the demo month', landing, passport, waiting, route };
writeFileSync('content/tour.json', JSON.stringify(out) + '\n');
console.log(route.length, 'runs', route.reduce((n, r) => n + r.length, 0), 'points', JSON.stringify(out).length, 'bytes');
