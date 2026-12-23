// Bruma's one typeface (BRAND.md §7): Inter, 800 for hooks and the end card, 600 for the rest.
// Instrument Serif was retired on 16 Dec 2026.
import {loadFont} from '@remotion/google-fonts/Inter';

const inter = loadFont('normal', {weights: ['600', '700', '800'], subsets: ['latin', 'latin-ext']});

export const FONTS = {
  headline: {family: inter.fontFamily, weight: 800, ready: inter.waitUntilDone},
  sans: {family: inter.fontFamily, weight: 600, ready: inter.waitUntilDone},
} as const;
