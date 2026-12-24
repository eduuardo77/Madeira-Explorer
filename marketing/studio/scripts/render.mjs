// Render one video from its edit list, master its sound, then check it.
//
//   npm run render -- <slug>            full quality, to out/<slug>.mp4, then qc.py
//   npm run render -- <slug> --draft    half size, fast, for the rough-cut gate
//
// Steps: resolve each shot's clip id to its file in the catalogue (marketing/media/catalog.json),
// render with Remotion, master the mix to -14 LUFS / -1 dBTP with two-pass loudnorm, run
// tools/media/qc.py. A failed check exits non-zero: the video is not ready.
import {execFileSync, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(STUDIO, '..', '..');
const MEDIA = path.join(ROOT, 'marketing', 'media');
const OUT = path.join(STUDIO, 'out');

const [slug, ...flags] = process.argv.slice(2);
if (!slug) {
  console.error('usage: npm run render -- <slug> [--draft]');
  process.exit(2);
}
const draft = flags.includes('--draft');

const ffmpeg = (() => {
  const which = spawnSync('where', ['ffmpeg'], {encoding: 'utf8'});
  if (which.status === 0) return which.stdout.split(/\r?\n/)[0].trim();
  return path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Packages',
    'Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe', 'ffmpeg-9.1-full_build', 'bin', 'ffmpeg.exe');
})();

const edit = JSON.parse(fs.readFileSync(path.join(STUDIO, 'edits', `${slug}.json`), 'utf8'));
const catalog = JSON.parse(fs.readFileSync(path.join(MEDIA, 'catalog.json'), 'utf8'));
const byId = new Map(catalog.clips.map((c) => [c.id, c]));

// An app screen recording (app:v18/film.mp4) is copied into the media folder Remotion serves.
const ffprobe = path.join(path.dirname(ffmpeg), 'ffprobe.exe');
const backdrop = edit.phone?.backdrops ?? (edit.phone?.backdrop ? [edit.phone.backdrop] : []);
for (const shot of [...edit.shots, ...backdrop]) {
  if (shot.clip.startsWith('app:')) {
    const rel = shot.clip.slice(4);
    const from = path.join(ROOT, 'marketing', 'app-screens', rel);
    const to = path.join(MEDIA, 'clips', 'app-' + rel.replace(/[\\/]/g, '-'));
    if (!fs.existsSync(to) || fs.statSync(to).mtimeMs < fs.statSync(from).mtimeMs) fs.copyFileSync(from, to);
    const dur = Number(execFileSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', to], {encoding: 'utf8'}));
    if (shot.out > dur + 0.01) throw new Error(`${shot.clip}: out ${shot.out} s is past its end (${dur} s)`);
    shot.src = path.relative(MEDIA, to).split(path.sep).join('/');
    continue;
  }
  // Map footage drawn by the app's renderer (trip:casa): tools/render-trip-reel.mjs makes the file.
  if (shot.clip.startsWith('trip:')) {
    shot.src = `clips/trip-${shot.clip.slice(5)}.mp4`;
    const file = path.join(MEDIA, shot.src);
    const dur = Number(execFileSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], {encoding: 'utf8'}));
    if (shot.out > dur + 0.01) throw new Error(`${shot.clip}: out ${shot.out} s is past its end (${dur} s)`);
    continue;
  }
  const clip = byId.get(shot.clip);
  if (!clip) throw new Error(`clip ${shot.clip} is not in the catalogue`);
  if (shot.out > clip.durationS + 0.01) throw new Error(`${shot.clip}: out ${shot.out} s is past its end (${clip.durationS} s)`);
  shot.src = path.relative(MEDIA, path.join(ROOT, clip.mezzanine)).split(path.sep).join('/');
}

fs.mkdirSync(OUT, {recursive: true});

// Remotion copies its whole public folder into the bundle: with every clip in it (1.2 GB) that took longer than the
// render. So each video gets a folder of its own with only the files it uses, hard linked, not copied.
const PUBLIC = path.join(OUT, `${slug}.public`);
fs.rmSync(PUBLIC, {recursive: true, force: true});
for (const src of new Set(['brand/icon.png', ...[...edit.shots, ...backdrop, ...(edit.beds ?? []), ...(edit.sfx ?? [])].map((x) => x.src)])) {
  fs.mkdirSync(path.dirname(path.join(PUBLIC, src)), {recursive: true});
  fs.linkSync(path.join(MEDIA, src), path.join(PUBLIC, src));
}
const props = path.join(OUT, `${slug}.props.json`);
fs.writeFileSync(props, JSON.stringify(edit, null, 2));
const raw = path.join(OUT, `${slug}.raw.mp4`);
const final = path.join(OUT, draft ? `${slug}.draft.mp4` : `${slug}.mp4`);

const t0 = Date.now();
const remotion = spawnSync('npx', ['remotion', 'render', 'src/index.ts', edit.template, raw, `--props=${props}`, `--public-dir=${PUBLIC}`,
  ...(draft ? ['--scale=0.5', '--crf=23'] : [])], {cwd: STUDIO, stdio: 'inherit', shell: true});
if (remotion.status !== 0) process.exit(remotion.status ?? 1);
console.log(`rendered in ${((Date.now() - t0) / 1000).toFixed(0)} s`);

// Two-pass loudness: measure, then correct linearly to -14 LUFS integrated, -1 dBTP.
const target = 'I=-14:TP=-1.5:LRA=11';
const probe = spawnSync(ffmpeg, ['-hide_banner', '-nostats', '-i', raw, '-af', `loudnorm=${target}:print_format=json`,
  '-f', 'null', '-'], {encoding: 'utf8'});
const jsonAt = probe.stderr.lastIndexOf('{');
const m = jsonAt < 0 ? {} : JSON.parse(probe.stderr.slice(jsonAt, probe.stderr.lastIndexOf('}') + 1));
if (!Number.isFinite(Number(m.input_i))) {
  console.warn('no measurable sound: copying without loudness correction');
  fs.copyFileSync(raw, final);
} else {
  const second = `loudnorm=${target}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}` +
    `:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', raw, '-c:v', 'copy', '-af', second,
    '-ar', '48000', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', final]);
  console.log(`sound: ${m.input_i} LUFS measured, mastered to -14`);
}

if (draft) {
  console.log(`draft: ${final}`);
  process.exit(0);
}
const qc = spawnSync('python', [path.join(ROOT, 'tools', 'media', 'qc.py'), final,
  '--edit', path.join(STUDIO, 'edits', `${slug}.json`)], {stdio: 'inherit'});
process.exit(qc.status ?? 1);
