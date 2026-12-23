// Montage: real footage cut on action, kinetic text beats, the clips' own sound with J-cuts, an
// optional ambient bed and effects, then the end card. Everything comes from the edit list.
import React from 'react';
import {AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {FPS} from '../lib/frame.ts';
import type {EditT, ShotT} from '../lib/edit.ts';
import {place, shotsEnd, type Placed} from '../lib/timeline.ts';
import {KineticText} from '../components/KineticText.tsx';
import {EndCard} from '../components/EndCard.tsx';

const dbToGain = (db: number) => Math.pow(10, db / 20);
const FADE = 4; // frames of audio fade at every edge, so no clicks

const ShotPicture: React.FC<{shot: ShotT; p: Placed}> = ({shot, p}) => {
  const frame = useCurrentFrame();
  const opacity = p.overlapIn ? interpolate(frame, [0, p.overlapIn], [0, 1], {extrapolateRight: 'clamp'}) : 1;
  const scale = shot.move
    ? interpolate(frame, [0, p.frames], [shot.move.from, shot.move.to], {extrapolateRight: 'clamp'})
    : 1;
  return (
    <AbsoluteFill style={{opacity}}>
      <OffthreadVideo
        src={staticFile(shot.src!)}
        muted
        startFrom={Math.round(shot.in * FPS)}
        playbackRate={shot.speed}
        style={{
          width: '100%', height: '100%', objectFit: 'cover',
          objectPosition: `${shot.focusX * 100}% ${shot.focusY * 100}%`,
          transform: `scale(${scale})`,
        }}
      />
    </AbsoluteFill>
  );
};

// A shot's own sound starts `jcut` seconds before its picture (and before the cut), fading in.
const ShotSound: React.FC<{shot: ShotT; p: Placed; first: boolean}> = ({shot, p, first}) => {
  if (shot.gainDb <= -60) return null;
  const lead = first ? 0 : Math.min(Math.round(shot.jcut * FPS), Math.round(shot.in * FPS));
  const from = p.start - lead;
  const frames = p.frames + lead;
  const g = dbToGain(shot.gainDb);
  return (
    <Sequence from={from} durationInFrames={frames} layout="none">
      <Audio
        src={staticFile(shot.src!)}
        startFrom={Math.round(shot.in * FPS) - lead}
        playbackRate={shot.speed}
        volume={(f) => g * interpolate(f, [0, Math.max(FADE, lead), frames - FADE, frames], [0, 1, 1, 0], {
          extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}
      />
    </Sequence>
  );
};

export const Montage: React.FC<EditT> = (edit) => {
  const placed = place(edit.shots);
  const end = shotsEnd(placed);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {edit.shots.map((shot, i) => {
        const p = placed[i];
        const next = placed[i + 1];
        // Keep a shot on screen under the next one's dissolve.
        const tail = next?.overlapIn ?? 0;
        return (
          <Sequence key={`v${i}`} from={p.start} durationInFrames={p.frames + tail} premountFor={30}>
            <ShotPicture shot={shot} p={p} />
          </Sequence>
        );
      })}
      {edit.shots.map((shot, i) => (
        <ShotSound key={`a${i}`} shot={shot} p={placed[i]} first={i === 0} />
      ))}
      {edit.text.map((t, i) => {
        const frames = Math.round(t.dur * FPS);
        return (
          <Sequence key={`t${i}`} from={Math.round(t.at * FPS)} durationInFrames={frames} layout="none">
            <KineticText text={t.text} slot={t.slot} style={t.style} colour={t.colour} durationInFrames={frames}
              opening={t.at === 0} shade={t.shade} />
          </Sequence>
        );
      })}
      {edit.beds.map((b, i) => (
        <Audio key={`b${i}`} src={staticFile(b.src)} startFrom={Math.round(b.from * FPS)} loop
          volume={(f) => dbToGain(b.gainDb) * interpolate(f, [0, 15], [0, 1], {extrapolateRight: 'clamp'})} />
      ))}
      {edit.sfx.map((s, i) => (
        <Sequence key={`s${i}`} from={Math.round(s.at * FPS)} layout="none">
          <Audio src={staticFile(s.src)} volume={dbToGain(s.gainDb)} />
        </Sequence>
      ))}
      {edit.endCard.show && (
        <Sequence from={end}>
          <EndCard cta={edit.endCard.cta} language={edit.language} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};
