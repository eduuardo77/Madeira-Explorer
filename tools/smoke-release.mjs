#!/usr/bin/env node
/**
 * Open every screen of an installed release build, on a real phone, before
 * anyone else does (T-222, review N11).
 *
 *     node tools/smoke-release.mjs                 # the one attached phone
 *     node tools/smoke-release.mjs --serial XPH…   # a chosen one
 *     node tools/smoke-release.mjs --internal      # a testing build (see below)
 *
 * ⚠ THE FOUNDER WINDOW (T-233)
 * ----------------------------
 * Before touching the phone it refuses a release whose
 * `founderWindow.start` is still null in `content/pois.json`: that is the
 * state every testing build ships in, so it is the one that gets forgotten,
 * and a public release with it would make nobody a founder, for good. A
 * build for internal or closed testing passes `--internal` to say so.
 *
 * WHY THIS EXISTS
 * ---------------
 * T-209: Settings crashed the app on *Privacidade*, *Apagar tudo* and
 * *Licenças* **for five weeks**, in every build, and 774 tests passed
 * throughout, because no test opens a screen. The second review (N11) put it
 * plainly: nothing taps every screen of a release build before it goes on a
 * phone. This does, in about a minute, and fails if the app crashes, restarts,
 * or a screen it expects never appears.
 *
 * WHAT IT PRESSES, AND WHAT IT NEVER PRESSES
 * ------------------------------------------
 * Only the controls in `STEPS` below: the screens, their *Done* and *Close*,
 * one stamp and its card, a collected stamp's trophy, the unlock sheet, and the
 * trip viewer with its timelapse and video preview if they are offered. **Never** Erase, End trip,
 * Pause, the recording switch, *Send a recording*, a language row, the unlock
 * sheet's buy button or anything that opens another app.
 *
 * ⚠ SCREENS THAT NEVER STOP MOVING (T-270)
 * ----------------------------------------
 * `uiautomator` cannot read a screen while anything on it animates, and the
 * trophy's shine, the unlock sheet and the map's stamp pop-up animate for as
 * long as they are open. So those are opened by a tap on a control read from
 * the screen behind them, checked by a hash of the screen (it must change),
 * and closed with the Back key, as a person would. Everything it touches is a door, so a run
 * leaves the phone's data exactly as it found it. It reads the language rows,
 * to check that exactly one says it is checked (T-215).
 *
 * The labels are the app's own, from `app/src/i18n/strings.ts`, in the phone's
 * language: the script finds a control the way a screen reader does, which is
 * also the check that its label is still what the catalogue says.
 *
 * ⚠ It does not force-stop the app (the P30's EMUI starts killing an app that
 * is force-stopped in a loop; HANDOFF), and it never uses `am start -W`, which
 * hangs forever if the app does not come to the front.
 *
 * ⚠ Onboarding is not covered: finishing it needs permission dialogs, and on a
 * phone with a trip on it, onboarding means the data was wiped. The script
 * stops and says so if it lands there.
 */

import { device, pause } from './lib/device.mjs';
import { crashLines, findNode } from './lib/uiTree.mjs';
import { labels, phoneLanguage } from './lib/labels.mjs';
import { LANGUAGE_NAMES } from '../app/src/i18n/languages.ts';
import { readFileSync } from 'node:fs';
import { parseContentPack } from '../app/src/content/contentPack.ts';
import { founderStartMissing } from '../app/src/entitlement/founder.ts';

const PKG = 'com.proa.madeira';

const internal = process.argv.includes('--internal');
const founderWindow = parseContentPack(
  JSON.parse(readFileSync(new URL('../content/pois.json', import.meta.url), 'utf8'))
).pack.founderWindow;
if (founderStartMissing(founderWindow) && !internal) {
  console.log(
    '✖ Not a public release: founderWindow.start is null in content/pois.json. Set it to the ' +
      'public release date (YYYY-MM-DD), or pass --internal for a testing build.'
  );
  process.exit(1);
}
/** `--meminfo`: print the app's memory after each screen (T-197), read from `dumpsys meminfo`. */
const meminfo = process.argv.includes('--meminfo');
const serialAt = process.argv.indexOf('--serial');
const serial = serialAt === -1 ? null : process.argv[serialAt + 1];
const { adb, shell, screen, reach, tap, fingerprint, readable } = device(serial);

const language = phoneLanguage(shell);
const { label, pattern, patternWithOptional } = labels(language);

// ---------------------------------------------------------------------------
// The run
// ---------------------------------------------------------------------------

const MAP = label('map.a11y.settings');
/** How long the first step waits on the map for a stamp pop-up to arrive. */
const POP_UP_SETTLE_MS = 8_000;
/** Any stamp in the passport: on screen at whatever point the page is scrolled to. */
const STAMP = pattern('passport.a11y.stampCollected', 'passport.a11y.stampUncollected', 'passport.locked.a11y');

/**
 * Tap `control`, check the screen changed, close what opened with Back, and
 * wait for `behind` again (T-270): for screens that animate as long as they
 * are open, which `uiautomator` cannot read.
 */
async function opensAnimated(control, behind) {
  const before = fingerprint();
  await tap(control);
  await pause(1500);
  if (fingerprint() === before) {
    throw new Error(`nothing opened: the screen did not change after ${control}`);
  }
  shell('input keyevent 4');
  await reach(behind, { timeoutMs: 15_000 });
}

const STEPS = [
  ['the map', async () => {
    // A launch, not a restart: an app already open comes to the front on
    // whatever screen it was, so Back is pressed until the map shows. Never
    // more than three times, because Back on the map leaves the app (T-211).
    shell(`am start -n ${PKG}/.MainActivity`);
    await pause(1500);
    // A stamp pop-up over the map (D-096) animates, so nothing can be read
    // until it is closed; Back closes it (T-270). Pressed only while the
    // screen cannot be read: on the map itself Back leaves the app.
    let popUps = 0;
    while (!readable() && popUps < 3) {
      shell('input keyevent 4');
      popUps += 1;
      await pause(1200);
    }
    for (let backs = 0; backs < 3; backs += 1) {
      const nodes = await screen();
      if (findNode(nodes, MAP) !== null) return;
      if (findNode(nodes, pattern('onboarding.welcome.title')) !== null) {
        throw new Error('the app is on onboarding: this phone has no trip to protect, or was wiped');
      }
      await pause(1500);
      if (findNode(await screen(), MAP) === null) shell('input keyevent 4');
    }
    await reach(MAP);
    // The pop-up comes after the award pass, seconds after the map: on the P30
    // (11 Oct, the Monte stamp) it opened over Settings and the next step could
    // read nothing. So wait it out here, closing only what cannot be read.
    for (let waited = 0; waited < POP_UP_SETTLE_MS && popUps < 3; waited += 1000) {
      await pause(1000);
      if (!readable()) {
        shell('input keyevent 4');
        popUps += 1;
        await pause(1200);
      }
    }
    await reach(MAP);
    return popUps === 0 ? '' : `closed ${popUps} pop-up${popUps === 1 ? '' : 's'} with Back`;
  }],
  ['Settings', async () => {
    await tap(MAP);
    await reach(label('settings.title'));
  }],
  ['the language list says which one is chosen (T-215)', async () => {
    // One row that opens a list (2026-09-25); the list is closed with Cancel,
    // so nothing is chosen.
    await tap(new RegExp(`^${label('settings.section.language')}, `));
    await reach(label('common.cancel'));
    // ⚠ Only the rows named after a language: the first run counted the
    // recording switch and the quality options too ("8 rows, 3 checked").
    const names = new Set(Object.values(LANGUAGE_NAMES));
    const automatic = pattern('settings.language.auto');
    const rows = (await screen()).filter(
      (node) => node.checkable && (names.has(node.desc) || automatic.test(node.desc))
    );
    const checked = rows.filter((node) => node.checked);
    if (rows.length === 0 || checked.length !== 1) {
      throw new Error(`${rows.length} checkable rows, ${checked.length} checked`);
    }
    await tap(label('common.cancel'));
    return `${rows.length} radio rows, checked: ${checked[0].desc || checked[0].text}`;
  }],
  ['Privacy, and back', async () => {
    await tap(label('settings.about.privacy'), { scroll: true });
    await tap(label('privacy.a11y.back'));
    await reach(label('settings.title'));
  }],
  ['the unlock sheet, and Back (T-270)', async () => {
    // Never its buy button: opening the sheet only asks Play for the price.
    const unlock = label('settings.passport.unlock');
    try {
      await reach(unlock, { scroll: true });
    } catch {
      return 'not offered: a beta build, or the passport already unlocked';
    }
    // Back to the row itself: scrolled to it, the page's title is out of sight.
    await opensAnimated(unlock, unlock);
    return 'opened, changed the screen, closed';
  }],
  ['Licences, and back', async () => {
    await tap(label('settings.about.licences'), { scroll: true });
    await tap(label('licences.a11y.back'));
    await reach(label('settings.title'));
  }],
  ['back to the map', () => tap(label('settings.a11y.backToMap')).then(() => reach(MAP))],
  ['the passport', () =>
    tap(patternWithOptional(['passport.a11y.openWithCount', 'map.a11y.openPassport'], 'passport.a11y.waitingSuffix')).then(() =>
      reach(label('passport.title'), { scroll: 'up' })
    )],
  ['a stamp, its card, and Close', async () => {
    // Only one not collected: a collected or locked stamp opens the trophy,
    // whose shine `uiautomator` cannot read (it has its own step below).
    await tap(pattern('passport.a11y.stampUncollected'), { scroll: true });
    await reach(label('placeCard.showOnMap'));
    await tap(label('common.close'));
    await reach(label('passport.title'), { scroll: 'up' });
  }],
  ['the trip viewer and its timelapse, if offered (T-217, D-099)', async () => {
    const watch = findNode(await screen(), label('replay.watch'));
    if (watch === null) return 'not offered: nothing drawable in the trip on show';
    await tap(label('replay.watch'));
    await reach(label('trip.a11y.back'), { timeoutMs: 20_000 });
    await tap(label('trip.a11y.replay'));
    // Since 17 Oct the button asks: this day or the whole trip. The whole
    // trip is the heavier film, so that is the one played.
    await tap(label('trip.replay.trip'));
    await reach(label('replay.close'), { timeoutMs: 25_000 });
    // The video's own screen, up to its preview playing: *Save* is enabled only
    // then (T-370, stuck on "preparing" for ever). Never saved: that writes
    // over the video the person kept.
    await tap(label('video.make'));
    const until = Date.now() + 40_000;
    // By its label, which is the button's: the words inside it always read as enabled.
    while (!(await screen()).some((node) => node.desc === label('video.save') && node.enabled)) {
      if (Date.now() > until) throw new Error('the video never got ready');
      await pause(500);
    }
    await tap(label('video.a11y.back'));
    await reach(label('replay.close'), { timeoutMs: 25_000 });
    await tap(label('replay.close'));
    await tap(label('trip.a11y.back'), { timeoutMs: 20_000 });
    await reach(label('passport.title'), { scroll: 'up' });
    return 'the viewer, its timelapse, its video ready, and back';
  }],
  ['a collected stamp’s trophy, and Back (T-270)', async () => {
    const collected = pattern('passport.a11y.stampCollected');
    try {
      await reach(collected, { scroll: true });
    } catch {
      return 'no stamp collected on this phone';
    }
    await opensAnimated(collected, STAMP);
    return 'opened, changed the screen, closed';
  }],
  ['back to the map', () => tap(label('passport.a11y.backToMap')).then(() => reach(MAP))],
];

const started = shell("date +'%m-%d %H:%M:%S.000'");
let pid = null;
let failed = false;

console.log(`Smoke test: ${PKG} on ${serial ?? 'the attached phone'}, labels in "${language}".\n`);

for (const [name, step] of STEPS) {
  let note = '';
  try {
    // A step may return a sentence worth printing; anything else is not a note.
    const result = await step();
    note = typeof result === 'string' ? result : '';
    const now = shell(`pidof ${PKG}`);
    if (pid !== null && now !== pid) {
      throw new Error(`the process changed from ${pid} to ${now || 'none'}: it died and restarted`);
    }
    pid = now;
    const crashes = crashLines(adb('logcat', '-b', 'crash', '-d', '-T', started), PKG);
    if (crashes.length > 0) {
      throw new Error(`crashed: ${crashes.join(' | ')}`);
    }
    console.log(`  ✔ ${name}${note ? `: ${note}` : ''}`);
    if (meminfo) console.log(`      ${memorySummary(shell(`dumpsys meminfo ${PKG}`))}`);
  } catch (error) {
    failed = true;
    console.log(`  ✖ ${name}: ${error.message}`);
    break;
  }
}

console.log(failed ? '\nFAILED. Do not hand this build to anyone.' : '\nEvery screen opened, nothing crashed.');
process.exit(failed ? 1 : 0);

/**
 * The App Summary of `dumpsys meminfo`, in MB of PSS: total, then the parts
 * that moved in T-197's readings. `?` where a line is missing.
 */
function memorySummary(text) {
  const kb = (name) => {
    const match = new RegExp(String.raw`^\s*${name}:\s+(\d+)`, 'm').exec(text);
    return match === null ? '?' : String(Math.round(Number(match[1]) / 1024));
  };
  return `PSS ${kb('TOTAL')} MB (Java ${kb('Java Heap')}, native ${kb('Native Heap')}, graphics ${kb('Graphics')}, code ${kb('Code')})`;
}
