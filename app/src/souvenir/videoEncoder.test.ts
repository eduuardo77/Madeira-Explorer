/**
 * What the export asks the phone's encoder for, and what it falls back to
 * (T-375). The file is a plain script of the WebView's page, so it is run here
 * as one rather than imported.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

type Config = { codec: string; width: number; height: number; framerate: number; bitrate: number };
type Try = { config: Config; step: number; ratio: number };
type Page = {
  encoderTries(widthPt: number, heightPt: number, ratio: number, fps: number): Try[];
  firstThatWorks(tries: Try[], supports: (c: Config) => Promise<boolean>, proves: (c: Config) => Promise<unknown>): Promise<(Try & { proof: unknown }) | null>;
};

const file = new URL('../../modules/video-export/android/src/main/assets/video3d/encoderLadder.js', import.meta.url);
const page = vm.runInNewContext(`${readFileSync(file, 'utf8')}; ({ encoderTries, firstThatWorks })`) as Page;
const tries = page.encoderTries(360, 640, 3, 60);
const label = (t: Try | null) => (t === null ? null : `${t.config.width}x${t.config.height}@${t.config.framerate}`);
const yes = async () => ({ range: null });

test('the best first: full size at 60, then at 30, then 720p at 30', () => {
  assert.deepEqual([...new Set(tries.map(label))], ['1080x1920@60', '1080x1920@30', '720x1280@30']);
  // Half the frames is every second planned frame, so the video lasts as long.
  for (const t of tries) assert.equal(t.config.framerate * t.step, 60);
  for (const t of tries) assert.equal(t.config.width, 360 * t.ratio);
});

test('a phone that encodes 60 gets 60; one that stops at 30 still saves', async () => {
  assert.equal(label(await page.firstThatWorks(tries, async () => true, yes)), '1080x1920@60');
  assert.equal(label(await page.firstThatWorks(tries, async (c) => c.framerate <= 30, yes)), '1080x1920@30');
  assert.equal(label(await page.firstThatWorks(tries, async (c) => c.framerate <= 30 && c.width <= 720, yes)), '720x1280@30');
});

test('an encoder that says yes and then makes nothing is passed over', async () => {
  const got = await page.firstThatWorks(tries, async () => true, async (c) => (c.framerate === 60 ? null : { range: null }));
  assert.equal(label(got), '1080x1920@30');
});

test('a phone that takes none, or throws when asked, gets null', async () => {
  assert.equal(await page.firstThatWorks(tries, async () => false, yes), null);
  assert.equal(await page.firstThatWorks(tries, async () => { throw new TypeError('bad config'); }, yes), null);
});
