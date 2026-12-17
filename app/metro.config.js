// Metro bundler configuration.
//
// It exists for exactly one reason: `content/` lives outside `app/`, and a
// bundler will not look outside its own project root unless it is told to.
// That layout is deliberate — README's `content/` rule and D-017 keep every
// piece of Madeira knowledge out of the application source, so that a second
// island would be a content pack rather than a rewrite.
//
// `app/src/content/poiCatalogue.ts` imports `../../../content/pois.json`. The
// watchFolders entry below is what makes that import resolve, and what makes
// Metro notice when the file changes during development.

const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const repositoryRoot = path.resolve(projectRoot, '..');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(projectRoot);

config.watchFolders = [path.resolve(repositoryRoot, 'content')];

// The map ships as files, not code (T-056): two PMTiles packs and the glyph
// PBFs under assets/map/. Metro only treats listed extensions as assets —
// without these lines the `require('../assets/map/madeira.pmtiles')` in
// mapAssets.ts would be a resolution error.
config.resolver.assetExts.push('pmtiles', 'pbf');
// The trip video's baked mist (T-369) is PNG named `.texture`: a `.png` would
// be packed as an Android drawable, which expo-asset gives back as a resource
// name rather than a file, so it could not be copied for the video's page.
config.resolver.assetExts.push('texture');

// Each module runs when it is first used, not all at launch (2026-10-18): the
// passport, the trip viewer, the film and the billing code wait until opened.
// React Native's own advice for start-up time; Expo leaves it off. Safe here
// because the code that must run at launch is reached that way: the background
// tasks are a bare import in index.ts, which is never deferred, and
// setPoiCatalogue and registerRootComponent are called at the top of it.
const expoTransformOptions = config.transformer.getTransformOptions;
config.transformer.getTransformOptions = async (...args) => {
  const options = await expoTransformOptions(...args);
  return { ...options, transform: { ...options.transform, inlineRequires: true } };
};

module.exports = config;
