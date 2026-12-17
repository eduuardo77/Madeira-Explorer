// Written by tools/bake-mist.mjs from content/mist/: do not edit.
/* eslint-disable @typescript-eslint/no-require-imports */
export const MIST_FILES: Record<string, { meta: { box: { west: number; south: number; east: number; north: number }; width: number; height: number }; mist: number; coast: number; land: number }> = {
  'ilha-da-madeira': {
    meta: require('../../../content/mist/ilha-da-madeira.json'),
    mist: require('../../../content/mist/ilha-da-madeira-mist.png'),
    coast: require('../../../content/mist/ilha-da-madeira-coast.png'),
    land: require('../../../content/mist/ilha-da-madeira-land.png'),
  },
  'porto-santo': {
    meta: require('../../../content/mist/porto-santo.json'),
    mist: require('../../../content/mist/porto-santo-mist.png'),
    coast: require('../../../content/mist/porto-santo-coast.png'),
    land: require('../../../content/mist/porto-santo-land.png'),
  },
};
