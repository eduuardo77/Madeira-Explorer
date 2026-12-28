// Text that arrives word by word on a spring and leaves with a short fade. Its size is fitted to
// its slot at render time with the real font, so it can never spill outside the safe zone, and
// its lines are balanced (no single word left alone on the last line).
import React, {useEffect, useState} from 'react';
import {continueRender, delayRender, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {fitTextOnNLines} from '@remotion/layout-utils';
import {COLOURS, SLOTS, TYPE, type SlotName} from '../lib/frame.ts';
import {FONTS} from './fonts.ts';

type Props = {
  text: string; slot: SlotName; style: 'hook' | 'caption' | 'note' | 'credit'; colour?: 'white' | 'ink';
  durationInFrames: number;
  // The video's first frame: the words are already there, so it never opens on an empty shade.
  opening?: boolean;
  shade?: 'none' | 'soft' | 'strong';
};

const STAGGER = 3;
const EXIT = 8;

export const KineticText: React.FC<Props> = ({text, slot, style, colour = 'white', durationInFrames, opening = false, shade = 'soft'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const box = SLOTS[slot];
  const type = TYPE[style];
  const font = FONTS[type.family];
  const [layout, setLayout] = useState<{size: number; lines: string[]} | null>(null);
  const [handle] = useState(() => delayRender(`fit text: ${text}`));

  useEffect(() => {
    font.ready().then(() => {
      // A line break written in the edit list is kept: each written line stays one line, and the size
      // gives way (two written lines used to become three on screen).
      const written = text.split('\n');
      let size: number = type.maxSize;
      const lines: string[] = [];
      for (const line of written) {
        const fit = fitTextOnNLines({
          text: line, maxLines: written.length > 1 ? 1 : type.maxLines, maxBoxWidth: box.w, fontFamily: font.family,
          fontWeight: font.weight, maxFontSize: type.maxSize,
        });
        size = Math.min(size, fit.fontSize);
        lines.push(...fit.lines);
      }
      if (size < type.minSize) {
        throw new Error(`"${text}" does not fit the ${slot} slot at ${type.minSize} px; shorten it`);
      }
      setLayout({size: Math.floor(size), lines});
      continueRender(handle);
    });
  }, [text]);

  if (!layout) return null;

  const fadeOut = interpolate(frame, [durationInFrames - EXIT, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  let wordIndex = 0;
  const onField = slot === 'field' || slot === 'demo';
  // The shade comes in with the first word, never before it.
  const shadeIn = opening ? 1 : interpolate(frame, [0, 5], [0, 1], {extrapolateRight: 'clamp'});
  const k = shade === 'strong' ? 1.7 : 1;
  const align = slot === 'hook' ? 'flex-start' : slot === 'center' ? 'center' : 'flex-end';

  return (
    <div style={{
      position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h,
      display: 'flex', flexDirection: 'column', justifyContent: align, alignItems: onField ? 'flex-start' : 'center',
      opacity: fadeOut,
    }}>
      <div style={{position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center',
        width: '100%'}}>
      {shade !== 'none' && colour === 'white' && slot !== 'sea' && slot !== 'credit' && !onField && (
        // A soft shade behind white text, so it reads over cloud and sea without a visible box.
        <div style={{position: 'absolute', inset: '-60px -40px', opacity: shadeIn,
          background: `radial-gradient(ellipse closest-side, rgba(0,0,0,${0.34 * k}), rgba(0,0,0,${0.18 * k}) 55%, rgba(0,0,0,0) 100%)`}} />
      )}
      {text.split('\n').map((line, li) => (
        <div key={li} style={{
          fontFamily: font.family, fontWeight: font.weight, fontSize: layout.size,
          lineHeight: style === 'hook' ? 1.08 : 1.2, textAlign: onField ? 'left' : 'center', position: 'relative',
          color: colour === 'ink' ? COLOURS.ink : onField && li > 0 ? 'rgba(255,255,255,0.72)' : COLOURS.white,
          opacity: style === 'note' ? 0.85 : style === 'credit' ? 0.72 : 1,
          letterSpacing: style === 'hook' ? '-0.026em' : '0',
          textShadow: colour === 'ink' || onField ? 'none' : '0 2px 18px rgba(0,0,0,0.45), 0 1px 3px rgba(0,0,0,0.35)',
          width: '100%', textWrap: 'balance',
        }}>
          {line.split(' ').map((word, wi) => {
            const i = wordIndex++;
            const s = opening ? 1 : spring({frame: frame - i * STAGGER, fps, config: {damping: 16, mass: 0.6}});
            return (
              <React.Fragment key={wi}>
                {wi > 0 ? ' ' : null}
                <span style={{
                  display: 'inline-block', opacity: s,
                  transform: `translateY(${(1 - s) * 0.35 * layout.size}px)`,
                }}>{word}</span>
              </React.Fragment>
            );
          })}
        </div>
      ))}
      </div>
    </div>
  );
};
