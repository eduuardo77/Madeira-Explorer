/**
 * T-197: open and close one screen many times and print the app's memory
 * after each round, to tell a leak (a straight climb) from a cache (a plateau).
 *
 *     node tools/probe-memory-loop.mjs --serial XPH… unlock 10
 *     node tools/probe-memory-loop.mjs --serial XPH… passport 10
 *
 * Reads only: never the buy button, never a walk. Starts and ends on the map.
 */
import { device, pause } from './lib/device.mjs';
import { labels, phoneLanguage } from './lib/labels.mjs';

const PKG = 'com.proa.madeira';
const args = process.argv.slice(2);
const serialAt = args.indexOf('--serial');
const serial = serialAt === -1 ? null : args[serialAt + 1];
const rest = args.filter((_, i) => i !== serialAt && i !== serialAt + 1);
const [what = 'unlock', roundsText = '10'] = rest;
const rounds = Number(roundsText);

const { shell, reach, tap } = device(serial);
const { label, pattern, patternWithOptional } = labels(phoneLanguage(shell));
const MAP = label('map.a11y.settings');

function memory() {
  const text = shell(`dumpsys meminfo ${PKG}`);
  const mb = (name) => {
    const match = new RegExp(String.raw`^\s*${name}:\s+(\d+)`, 'm').exec(text);
    return match === null ? NaN : Math.round(Number(match[1]) / 1024);
  };
  return { total: mb('TOTAL'), java: mb('Java Heap'), native: mb('Native Heap') };
}

const ROUNDS = {
  // Settings, the unlock sheet, Back, and back to the map.
  unlock: async () => {
    await tap(MAP);
    const unlock = label('settings.passport.unlock');
    await reach(unlock, { scroll: true });
    await tap(unlock);
    await pause(2500);
    shell('input keyevent 4');
    await reach(unlock, { timeoutMs: 15_000 });
    await tap(label('settings.a11y.backToMap'));
    await reach(MAP);
  },
  // Settings and back, with no sheet: the control for `unlock`.
  settings: async () => {
    await tap(MAP);
    await reach(label('settings.title'));
    await tap(label('settings.a11y.backToMap'));
    await reach(MAP);
  },
  passport: async () => {
    await tap(patternWithOptional(['passport.a11y.openWithCount', 'map.a11y.openPassport'], 'passport.a11y.waitingSuffix'));
    await reach(label('passport.title'), { scroll: 'up' });
    await tap(label('passport.a11y.backToMap'));
    await reach(MAP);
  },
};

if (!(what in ROUNDS)) throw new Error(`unknown screen ${what}: ${Object.keys(ROUNDS).join(', ')}`);
await reach(MAP);
const start = memory();
console.log(`${what}, ${rounds} rounds. start: PSS ${start.total}, native ${start.native}, Java ${start.java}`);
for (let round = 1; round <= rounds; round += 1) {
  await ROUNDS[what]();
  await pause(1500);
  const now = memory();
  console.log(`  ${String(round).padStart(2)}: PSS ${now.total}, native ${now.native}, Java ${now.java}`);
}
