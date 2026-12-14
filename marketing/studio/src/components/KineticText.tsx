// Text that arrives word by word on a spring and leaves with a short fade. Its size is fitted to
// its slot at render time with the real font, so it can never spill outside the safe zone, and
// its lines are balanced (no single word left alone on the last line).
import React, {useEffect, useState} from 'react';
import {continueRender, delayRender, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {fitTextOnNLines} from '@remotion/layout-utils';
import {COLOURS, SLOTS, TYPE, type SlotName} from '../lib/frame.ts';
import {FONTS} from './fonts.ts';

type Props = {text: string; slot: SlotName; style: 'hook' | 'caption'; durationInFrames: number};

const STAGGER = 3;
const EXIT = 8;

export const KineticText: React.FC<Props> = ({text, slot, style, durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const box = SLOTS[slot];
  const type = TYPE[style];
  const font = FONTS[type.family];
  const [layout, setLayout] = useState<{size: number; lines: string[]} | null>(null);
  const [handle] = useState(() => delayRender(`fit text: ${text}`));

  useEffect(() => {
    font.ready().then(() => {
      // A line break written in the edit list is kept; each written line is fitted on its own.
      const written = text.split('\n');
      let size: number = type.maxSize;
      const lines: string[] = [];
      for (const line of written) {
        const fit = fitTextOnNLines({
          text: line, maxLines: type.maxLines, maxBoxWidth: box.w, fontFamily: font.family,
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
  const align = slot === 'hook' ? 'flex-start' : slot === 'caption' ? 'flex-end' : 'center';

  return (
    <div style={{
      position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h,
      display: 'flex', flexDirection: 'column', justifyContent: align, alignItems: 'center',
      opacity: fadeOut,
    }}>
      {text.split('\n').map((line, li) => (
        <div key={li} style={{
          fontFamily: font.family, fontWeight: font.weight, fontSize: layout.size,
          lineHeight: style === 'hook' ? 1.05 : 1.2, color: COLOURS.white, textAlign: 'center',
          letterSpacing: style === 'hook' ? '-0.01em' : '0',
          textShadow: '0 2px 18px rgba(0,0,0,0.45), 0 1px 3px rgba(0,0,0,0.35)',
          width: '100%', textWrap: 'balance',
        }}>
          {line.split(' ').map((word, wi) => {
            const i = wordIndex++;
            const s = spring({frame: frame - i * STAGGER, fps, config: {damping: 16, mass: 0.6}});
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
  );
};
