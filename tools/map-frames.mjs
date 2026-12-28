// Summarises SurfaceFlinger `--latency` readings taken by `measure-map-frames.sh`.
//
//     node tools/map-frames.mjs <raw.txt>
//
// Each reading is the refresh period in ns, then one line per frame:
// desired present, actual present, frame ready. Readings overlap, so frames are
// merged by their actual present time. Gaps longer than IDLE_MS are the map at
// rest between gestures and are not counted as motion.
//
// ⚠ N10, 2026-10-23: a gap under IDLE_MS is not always a stall. Every gap over
// 100 ms in 25 runs on the P30 was one of two things the eye does not see:
// - a **wait**: the map had stopped, and the next gesture began inside the gap
//   (atrace: no touch in it, the map's GL thread idle in waitForFrame, and the
//   map answering the touch within 30 ms). `measure-map-frames.sh` logs a
//   marker (`MARK <s>`) just before each gesture to find these.
// - a **settle**: at the end of a glide, one last frame 100 to 250 ms after the
//   others and then stillness until the next gesture.
// The fps and interval lines count everything, as before; the stall line
// leaves both out, and every gap over 50 ms is listed with its kind.
// ⚠ T-384, 2026-12-28: a STALL can be the test's own finger pausing, and a
// start gap in gesture 2 is a still map redrawing for pins and tiles. Before
// blaming the app, log the touches with `tools/zoom-finger.sh`.
import { readFileSync } from 'node:fs';

const IDLE_MS = 250;
const PENDING = '9223372036854775807';
// From the marker to the gesture's first touch: the `input` command starts a
// Java VM first: 306 to 326 ms on the P30 (11 gestures under atrace, 2026-10-23).
const TOUCH_LAG_S = 0.45;
// ⚠ A4, 2026-10-31, the zoom probe only (`--zoom`): Google's one-finger zoom
// starts with a double tap, a 90 ms pause, then the hold and drag. The map
// draws a frame or two for the tap and then has nothing to move until the drag
// is under way, so every stroke opens with a gap of 100 to 180 ms. Whether the
// marker rule called it a wait depended on monkey's start-up (333 to 641 ms on
// the P30), which is luck, and a cut-off in ms split the same thing both ways
// (30 Oct: 182 ms a stall in one run, a start in the other). So, by structure:
// a stroke's *start* lasts from the map leaving rest until it draws STEADY
// frames in a row at screen rate; gaps before that are starts, not stutters,
// and each stroke's time to steady motion is printed, so a slow start still
// shows. Not for the pan probe, where a pan from rest has no such pause.
const ZOOM = process.argv.includes('--zoom');
const STEADY = 3;
const STEADY_GAP_MS = 20;

const text = readFileSync(process.argv.filter((arg) => arg !== '--zoom')[2], 'utf8');
// The refresh period opens each reading; one reading on the P30 said 8.4 ms
// in the middle of a 60 Hz run, so the most common value is the one used.
const periods = new Map();
const presents = new Set();
const marks = [];
for (const line of text.split(/\r?\n/)) {
  const parts = line.trim().split(/\s+/);
  if (parts[0] === 'MARK' && parts.length === 2) {
    marks.push(Number(parts[1]));
  } else if (parts.length === 1 && /^\d+$/.test(parts[0])) {
    periods.set(parts[0], (periods.get(parts[0]) ?? 0) + 1);
  } else if (parts.length === 3 && parts[1] !== '0' && parts[1] !== PENDING) {
    presents.add(parts[1]);
  }
}

const periodNs = Number([...periods].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0);
const times = [...presents].map((value) => Number(BigInt(value) / 1000n) / 1000).sort((a, b) => a - b);
// logcat keeps markers from earlier runs; only this run's are used (A4, 2026-10-31),
// so gestures are numbered from 1. A marker comes before its frames, by up to
// the command's start-up, so a few seconds before the first frame still count.
if (times.length > 0) {
  const first = times[0] / 1000 - 5;
  const last = times[times.length - 1] / 1000;
  const kept = marks.filter((mark) => mark >= first && mark <= last).sort((a, b) => a - b);
  marks.length = 0;
  marks.push(...kept);
}
/** Which gesture a moment in ms falls in: the number of markers before it, 0 if none. */
const gestureAt = (ms) => marks.filter((mark) => mark <= ms / 1000).length;
const periodMs = periodNs / 1e6;
const intervals = [];
const long50 = [];
let motionMs = 0;
/**
 * For each frame index, the time steady motion began in its burst (the map out
 * of rest), or Infinity if it never did; and each burst's time to get there.
 */
const steadyFrom = new Array(times.length).fill(Infinity);
const startsMs = [];
for (let w = 0; w < times.length; ) {
  let end = w + 1;
  while (end < times.length && times[end] - times[end - 1] <= IDLE_MS) end += 1;
  for (let k = w + 1; k + STEADY - 1 < end; k += 1) {
    let steady = true;
    for (let j = 0; j < STEADY; j += 1) {
      if (times[k + j] - times[k + j - 1] > STEADY_GAP_MS) steady = false;
    }
    if (steady) {
      for (let j = w; j < end; j += 1) steadyFrom[j] = times[k - 1];
      startsMs.push(times[k - 1] - times[w]);
      break;
    }
  }
  w = end;
}
for (let i = 1; i < times.length; i += 1) {
  const gap = times[i] - times[i - 1];
  if (gap <= IDLE_MS) {
    intervals.push(gap);
    motionMs += gap;
    if (gap > 50) {
      // Times are in ms; markers in s.
      const from = times[i - 1] / 1000;
      const to = times[i] / 1000;
      const wait = marks.some((mark) => mark >= from - TOUCH_LAG_S && mark <= to);
      const lone = i + 1 >= times.length || times[i + 1] - times[i] > IDLE_MS;
      const start = ZOOM && times[i] <= steadyFrom[i];
      const kind = start ? 'start' : wait ? 'wait' : lone ? 'settle' : 'STALL';
      long50.push({ gap, at: (times[i - 1] - times[0]) / 1000, kind, gesture: gestureAt(times[i - 1]) });
    }
  }
}
if (intervals.length === 0) {
  console.log('No frames in motion: did the map move?');
  process.exit(1);
}

const sorted = [...intervals].sort((a, b) => a - b);
const pct = (p) => sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
const missed = intervals.reduce((sum, gap) => sum + Math.max(0, Math.round(gap / periodMs) - 1), 0);
const expected = Math.round(motionMs / periodMs);
const long = (ms) => intervals.filter((gap) => gap > ms).length;

const f = (n) => n.toFixed(1);
console.log(`refresh ${f(periodMs)} ms, ${times.length} frames on screen, ${f(motionMs / 1000)} s in motion`);
console.log(`fps in motion ${f((intervals.length / motionMs) * 1000)}, vsyncs missed ${missed} of ${expected} (${f((missed / expected) * 100)}%)`);
console.log(`interval p50 ${f(pct(50))}  p90 ${f(pct(90))}  p99 ${f(pct(99))}  max ${f(sorted[sorted.length - 1])} ms`);
console.log(`gaps > 33 ms: ${long(33.4)}, > 50 ms: ${long(50)}, > 100 ms: ${long(100)}`);
if (marks.length === 0) {
  console.log('⚠ no gesture markers in this file: a wait reads as a stall');
}
const stalls = long50.filter((entry) => entry.kind === 'STALL');
const worst = stalls.reduce((max, entry) => Math.max(max, entry.gap), 0);
const count = (kind) => long50.filter((entry) => entry.kind === kind).length;
console.log(
  `stalls in motion > 50 ms: ${stalls.length}, > 100 ms: ${stalls.filter((entry) => entry.gap > 100).length}, ` +
    `worst ${f(worst)} ms (left out: ${count('wait')} waits, ${count('settle')} settles` +
    `${ZOOM ? `, ${count('start')} starts` : ''})`
);
for (const entry of long50) {
  const which = marks.length > 0 ? `, gesture ${entry.gesture}` : '';
  console.log(`  ${f(entry.gap)} ms at +${entry.at.toFixed(2)} s, ${entry.kind}${which}`);
}
// From each marker to the first frame after it: the command's start-up plus the
// map's answer. Printed rather than assumed, since TOUCH_LAG_S was measured for
// `input`, not for monkey (A4, 2026-10-31).
if (ZOOM) {
  console.log(`strokes, first frame to steady motion, ms: ${startsMs.map((ms) => Math.round(ms)).join(', ')}`);
}
if (marks.length > 0) {
  const answers = marks.map((mark) => {
    const next = times.find((time) => time / 1000 > mark);
    return next === undefined ? 'none' : `${Math.round(next - mark * 1000)}`;
  });
  console.log(`marker to first frame, ms: ${answers.join(', ')}`);
}
