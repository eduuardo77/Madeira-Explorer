/**
 * What the export asks the phone's H.264 encoder for, best first (T-375).
 *
 * Android obliges no phone to encode 1080 x 1920 at 60, and Chrome refuses
 * outright what the hardware will not take: asked for 60 alone, such a phone
 * could never save a video. The video is planned at 60 frames a second, so 30
 * is every second frame of it (`step`), the same 15 seconds.
 *
 * Pure, and a plain script like the rest of the page: tested in
 * `app/src/souvenir/videoEncoder.test.ts`.
 */

/** Every config to try, in order. `ratio` is output pixels per point of the frame. */
function encoderTries(widthPt, heightPt, ratio, fps) {
  const half = fps / 2;
  // High, main, then constrained baseline, at the lowest level that holds the
  // size and rate: 4.2 for 1080p at 60, 4.0 at 30, 3.1 for 720p at 30.
  const rungs = [
    { ratio, framerate: fps, step: 1, bitrate: 14_000_000, codecs: ['avc1.64002a', 'avc1.4d002a', 'avc1.42002a'] },
    { ratio, framerate: half, step: 2, bitrate: 9_000_000, codecs: ['avc1.640028', 'avc1.4d0028', 'avc1.420028'] },
    { ratio: (ratio * 2) / 3, framerate: half, step: 2, bitrate: 5_000_000, codecs: ['avc1.64001f', 'avc1.4d001f', 'avc1.42001f'] },
  ];
  return rungs.flatMap((rung) => rung.codecs.map((codec) => ({
    ratio: rung.ratio,
    step: rung.step,
    config: {
      codec,
      width: Math.round(widthPt * rung.ratio),
      height: Math.round(heightPt * rung.ratio),
      framerate: rung.framerate,
      bitrate: rung.bitrate,
      avc: { format: 'avc' },
      hardwareAcceleration: 'prefer-hardware',
    },
  })));
}

/**
 * The first try the encoder says it supports and then proves by encoding a
 * frame (`proves` answers null when nothing came out), or null.
 */
async function firstThatWorks(tries, supports, proves) {
  for (const one of tries) {
    let proof = null;
    try {
      if (await supports(one.config)) proof = await proves(one.config);
    } catch { /* an older WebView throws on a config it does not know: not supported */ }
    if (proof !== null) return { ...one, proof };
  }
  return null;
}
