// Phone: the app shown as an app. The brand's colour field, the hook on it, and a phone playing the
// app's own trip video from the first frame. At `open` the camera goes into the screen until the video
// fills the frame; at `close` it comes back out, for the last line. Optionally real footage behind the
// phone, which then rises over it at `enter`. Everything comes from the edit list.
import React from 'react';
import {AbsoluteFill, Audio, Easing, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {FPS, H, PHONE, W} from '../lib/frame.ts';
import type {EditT} from '../lib/edit.ts';
import {place, shotsEnd} from '../lib/timeline.ts';
import {KineticText} from '../components/KineticText.tsx';
import {FONTS} from '../components/fonts.ts';
import {EndCard} from '../components/EndCard.tsx';

const dbToGain = (db: number) => Math.pow(10, db / 20);
const MOVE = 16; // frames of the way in and of the way out
const FIELDS = {green: '#1F6F4A', teal: '#12807A', blue: '#1B5F8C', purple: '#5B3F9E'} as const;
const SEA = '#0a375c'; // the trip video's own sea, under it on a taller screen

export const Phone: React.FC<EditT> = (edit) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const p = edit.phone!;
  const backdrops = p.backdrops ?? (p.backdrop ? [p.backdrop] : []);
  const placed = place(edit.shots);
  const end = shotsEnd(placed);
  const at = (s: number) => Math.round(s * FPS);
  const move = (from: number, a: number, b: number) => interpolate(frame, [from, from + MOVE], [a, b], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  // 0: in the phone. 1: the screen is the frame.
  const k = move(at(p.open), 0, 1) - (p.close === undefined ? 0 : move(at(p.close), 0, 1));
  const rise = p.enter > 0 ? 1 - spring({frame: frame - at(p.enter), fps, config: {damping: 18, mass: 0.7}}) : 0;
  const mix = (a: number, b: number) => a + (b - a) * k;
  const x = mix(PHONE.x, 0);
  const y = mix(PHONE.y, 0) + rise * (H - PHONE.y + 60);
  const w = mix(PHONE.w, W);
  const bezel = mix(PHONE.bezel, 0);
  const radius = mix(PHONE.radius, 0);
  return (
    <AbsoluteFill style={{background: FIELDS[p.field]}}>
      {backdrops.map((b, i) => {
        const from = backdrops.slice(0, i).reduce((sum, q) => sum + at(q.out - q.in), 0);
        const last = i === backdrops.length - 1;
        return (
          <Sequence key={`b${i}`} from={from} durationInFrames={last ? at(p.open) + MOVE - from : at(b.out - b.in)}>
            <OffthreadVideo src={staticFile(b.src!)} muted startFrom={at(b.in)}
              style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          </Sequence>
        );
      })}
      <div style={{position: 'absolute', left: x - bezel, top: y - bezel, width: w + 2 * bezel, height: w * 2.17 + 2 * bezel,
        background: '#13202b', borderRadius: radius + bezel, boxShadow: `0 60px 140px -30px rgba(0,0,0,${0.5 * (1 - k)})`}}>
        <div style={{position: 'absolute', left: bezel, top: bezel, width: w, height: w * 2.17, borderRadius: radius,
          overflow: 'hidden', background: SEA}}>
          {edit.shots.map((shot, i) => (
            <Sequence key={i} from={placed[i].start} durationInFrames={placed[i].frames} layout="none">
              <OffthreadVideo src={staticFile(shot.src!)} muted startFrom={at(shot.in)} playbackRate={shot.speed}
                style={{position: 'absolute', left: 0, top: 0, width: '100%', aspectRatio: '9 / 16', objectFit: 'cover'}} />
            </Sequence>
          ))}
          {p.demoNote && frame < at(p.close ?? end / FPS) + MOVE && (
            // On the screen itself, left of the island under the figures: it is there as soon as the phone is.
            <div style={{position: 'absolute', left: w * 0.08, top: w * 0.545, fontFamily: FONTS.sans.family, fontWeight: 600,
              fontSize: w * 0.034, lineHeight: 1.2, color: '#fff', textShadow: '0 1px 8px #0a375c, 0 0 3px #0a375c'}}>{p.demoNote}</div>
          )}
        </div>
      </div>
      {edit.text.map((t, i) => {
        const frames = at(t.dur);
        return (
          <Sequence key={`t${i}`} from={at(t.at)} durationInFrames={frames} layout="none">
            <KineticText text={t.text} slot={t.slot} style={t.style} colour={t.colour} durationInFrames={frames}
              opening={t.at === 0} shade={t.shade} />
          </Sequence>
        );
      })}
      {edit.beds.map((b, i) => (
        <Audio key={`b${i}`} src={staticFile(b.src)} startFrom={at(b.from)} loop
          volume={(f) => dbToGain(b.gainDb) * interpolate(f, [0, 15, durationInFrames - 24, durationInFrames - 1], [0, 1, 1, 0], {extrapolateRight: 'clamp'})} />
      ))}
      {edit.endCard.show && (
        <Sequence from={end}><EndCard cta={edit.endCard.cta} language={edit.language} /></Sequence>
      )}
    </AbsoluteFill>
  );
};
