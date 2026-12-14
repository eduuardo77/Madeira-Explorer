// The end card, 1.2 s, the same on every video: Paper, the island in Ink, the orange trace
// drawing across it, then Bruma and the call to action, large enough to read on a phone.
import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {COLOURS} from '../lib/frame.ts';
import island from '../lib/island.json';
import {FONTS} from './fonts.ts';

export const EndCard: React.FC<{cta: string}> = ({cta}) => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [0, 20], [1, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const words = interpolate(frame, [8, 16], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: COLOURS.paper, alignItems: 'center'}}>
      <svg viewBox={island.viewBox} style={{position: 'absolute', top: 520, width: 900, left: 90}}>
        <path d={island.outlineD} fill="none" stroke={COLOURS.ink} strokeWidth={2} strokeLinejoin="round" />
        <path d={island.traceD} fill="none" stroke={COLOURS.trace} strokeWidth={7} strokeLinecap="round"
          strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={draw} />
      </svg>
      <div style={{position: 'absolute', top: 1000, width: '100%', textAlign: 'center', opacity: words}}>
        <div style={{fontFamily: FONTS.serif.family, fontSize: 132, color: COLOURS.ink, lineHeight: 1}}>Bruma</div>
        <div style={{fontFamily: FONTS.sans.family, fontWeight: 600, fontSize: 40, color: COLOURS.ink,
          marginTop: 28, padding: '0 140px', lineHeight: 1.3}}>{cta}</div>
      </div>
    </AbsoluteFill>
  );
};
