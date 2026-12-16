// The end card, 1.2 s, the same on every video (BRAND.md §7, since 16 Dec 2026): the green field,
// the app icon, Bruma, the line and where to get it. The same card as tools/lib/cards.mjs and
// `EndCard` in the Bruma design system. The words arrive in a third of a second: there is no time
// for more.
import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, useCurrentFrame} from 'remotion';
import icon from '../../../../app/assets/icon.png';
import {COLOURS} from '../lib/frame.ts';
import {FONTS} from './fonts.ts';

const LINE = {pt: 'Cada caminho que fazes, no teu mapa.', en: 'Every road you take, on your map.'} as const;

export const EndCard: React.FC<{cta: string; language: 'pt' | 'en'}> = ({cta, language}) => {
  const frame = useCurrentFrame();
  const show = interpolate(frame, [0, 8], [0, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const font = FONTS.sans.family;
  return (
    <AbsoluteFill style={{background: COLOURS.field, color: COLOURS.white, fontFamily: font,
      alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 110px'}}>
      <div style={{opacity: show, transform: `translateY(${(1 - show) * 24}px)`,
        display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <Img src={icon} style={{width: 260, height: 260, borderRadius: 60}} />
        <div style={{marginTop: 46, fontWeight: 800, fontSize: 110, lineHeight: 1.1, letterSpacing: -3}}>Bruma</div>
        <div style={{marginTop: 26, fontWeight: 700, fontSize: 48, lineHeight: 1.25, textWrap: 'balance'}}>{LINE[language]}</div>
        <div style={{marginTop: 60, fontWeight: 600, fontSize: 34, lineHeight: 1.4, color: COLOURS.where,
          textWrap: 'balance'}}>{cta}</div>
      </div>
    </AbsoluteFill>
  );
};
