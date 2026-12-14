// One composition per template. A video is rendered by passing its edit list as props
// (scripts/render.mjs does this); the defaults below are only for opening the studio.
import React from 'react';
import {Composition} from 'remotion';
import {FPS, H, W} from './lib/frame.ts';
import {Edit, type EditT} from './lib/edit.ts';
import {totalFrames} from './lib/timeline.ts';
import {Montage} from './templates/Montage.tsx';

const sample: EditT = Edit.parse({
  slug: 'sample', template: 'Montage', language: 'pt',
  shots: [{clip: 'sample', src: 'clips/sample.mp4', in: 0, out: 3}],
  text: [{at: 0.2, dur: 2.5, text: 'Bruma', slot: 'hook', style: 'hook'}],
  endCard: {cta: 'Mapa grátis no Google Play, para Android. Link na bio.'},
});

export const Root: React.FC = () => (
  <Composition
    id="Montage"
    component={Montage}
    width={W}
    height={H}
    fps={FPS}
    durationInFrames={totalFrames(sample.shots, true)}
    defaultProps={sample}
    calculateMetadata={({props}) => {
      const edit = Edit.parse(props);
      return {durationInFrames: totalFrames(edit.shots, edit.endCard.show), props: edit};
    }}
  />
);
