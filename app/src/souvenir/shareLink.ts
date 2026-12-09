/**
 * The words and link that travel with a shared trip (T-359).
 *
 * A trip a user sends is the most believable advert the app has, and until
 * T-359 it carried no way to get the app. The message goes into the share
 * intent beside the file, so WhatsApp and the like show it as the caption.
 *
 * The link is the site's front page, plain. A tagged `bruma.lol/get?p=share`
 * was tried first and dropped the same day (9 Dec, the lead): long in a
 * caption, and it opened a near blank page that needed a second tap to reach
 * Play. So shares are not counted apart in Play Console. The address is the
 * app's own site, not Madeira knowledge (D-017).
 *
 * Pure: takes the language, like every module a Node test reaches.
 */

import { STRINGS } from '../i18n/strings.ts';
import { translate } from '../i18n/translate.ts';
import type { Language } from '../i18n/languages.ts';
import { APP_NAME } from '../brand.ts';

/** The app's site, where a friend who saw the trip can get it. */
export const SITE_URL = 'https://bruma.lol';

/** The caption beside the shared file: Feito com o {app}, then the link. */
export function shareMessage(language: Language): string {
  return translate(STRINGS['share.message'], language, { app: APP_NAME, url: SITE_URL });
}
