// Bruma's two typefaces (BRAND.md): Instrument Serif for hooks and headlines, Inter 600 for
// subtitles over footage (thin serif subtitles were retired on 14 Dec: unreadable over sky and sea).
import {loadFont as loadSerif} from '@remotion/google-fonts/InstrumentSerif';
import {loadFont as loadSans} from '@remotion/google-fonts/Inter';

const serif = loadSerif('normal', {weights: ['400'], subsets: ['latin', 'latin-ext']});
const sans = loadSans('normal', {weights: ['600'], subsets: ['latin', 'latin-ext']});

export const FONTS = {
  serif: {family: serif.fontFamily, weight: 400, ready: serif.waitUntilDone},
  sans: {family: sans.fontFamily, weight: 600, ready: sans.waitUntilDone},
} as const;
