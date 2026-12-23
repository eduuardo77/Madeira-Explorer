// The end card, 1.2 s, the same on every video: `EndCard` of the Bruma design system
// (`bruma-end` in its bundle.css). The green field, the icon, the name, the line and where to
// get it. Nothing arrives late: 1.2 s is too short to wait for a word.
import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {COLOURS} from '../lib/frame.ts';
import {FONTS} from './fonts.ts';

const LINE = {pt: 'Cada caminho que fazes, no teu mapa.', en: 'Every road you take, on your map.'};

export const EndCard: React.FC<{cta: string; language: 'pt' | 'en'}> = ({cta, language}) => {
  const frame = useCurrentFrame();
  const rise = interpolate(frame, [0, 7], [0.94, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return (
    <AbsoluteFill style={{background: COLOURS.green, color: COLOURS.white, fontFamily: FONTS.sans.family,
      alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 110px'}}>
      <div style={{transform: `scale(${rise})`, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <Img src={staticFile('brand/icon.png')} style={{width: 260, height: 260, borderRadius: 60}} />
        <div style={{marginTop: 46, fontWeight: 800, fontSize: 110, lineHeight: 1.1, letterSpacing: -3}}>Bruma</div>
        <div style={{marginTop: 26, fontWeight: 700, fontSize: 48, lineHeight: 1.25, textWrap: 'balance'}}>{LINE[language]}</div>
        <div style={{marginTop: 60, fontWeight: 600, fontSize: 34, lineHeight: 1.4, color: COLOURS.gold,
          whiteSpace: 'pre-line'}}>{cta.replace('. ', '.\n')}</div>
      </div>
    </AbsoluteFill>
  );
};
