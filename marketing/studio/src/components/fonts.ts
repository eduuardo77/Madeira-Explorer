// Bruma's one typeface (BRAND.md §7): Inter, 800 for hooks, 600 for subtitles over footage.
import {loadFont} from '@remotion/google-fonts/Inter';

const inter = loadFont('normal', {weights: ['600', '700', '800'], subsets: ['latin', 'latin-ext']});

export const FONTS = {
  display: {family: inter.fontFamily, weight: 800, ready: inter.waitUntilDone},
  sans: {family: inter.fontFamily, weight: 600, ready: inter.waitUntilDone},
} as const;
