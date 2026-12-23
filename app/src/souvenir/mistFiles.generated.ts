// Written by tools/bake-mist.mjs from content/mist/: do not edit.
/* eslint-disable @typescript-eslint/no-require-imports */
import type { ReliefFile } from './videoRelief';
export const MIST_FILES: Record<string, { meta: { box: { west: number; south: number; east: number; north: number }; width: number; height: number }; mist: number; coast: number; land: number; heights: ReliefFile }> = {
  'ilha-da-madeira': {
    meta: require('../../../content/mist/ilha-da-madeira.json'),
    mist: require('../../../content/mist/ilha-da-madeira-mist.texture'),
    coast: require('../../../content/mist/ilha-da-madeira-coast.texture'),
    land: require('../../../content/mist/ilha-da-madeira-land.texture'),
    heights: require('../../../content/mist/ilha-da-madeira-heights.json'),
  },
  'porto-santo': {
    meta: require('../../../content/mist/porto-santo.json'),
    mist: require('../../../content/mist/porto-santo-mist.texture'),
    coast: require('../../../content/mist/porto-santo-coast.texture'),
    land: require('../../../content/mist/porto-santo-land.texture'),
    heights: require('../../../content/mist/porto-santo-heights.json'),
  },
};
