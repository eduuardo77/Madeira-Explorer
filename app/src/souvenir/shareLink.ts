/**
 * The words and link that travel with a shared trip (T-359).
 *
 * A trip a user sends is the most believable advert the app has, and until
 * T-359 it carried no way to get the app. The message goes into the share
 * intent beside the file, so WhatsApp and the like show it as the caption.
 *
 * The link is the site's own `get` page, which forwards an Android visitor to
 * Google Play with `p` and `m` in the install referrer (site/get.html), so Play
 * Console counts installs that came from a share. `p` tells the picture from
 * the video. The address is the app's own site, not Madeira knowledge (D-017).
 *
 * Pure: takes the language, like every module a Node test reaches.
 */

import { STRINGS } from '../i18n/strings.ts';
import { translate } from '../i18n/translate.ts';
import type { Language } from '../i18n/languages.ts';
import { APP_NAME } from '../brand.ts';

/** The site's page that sends a visitor on to the store. */
export const GET_APP_URL = 'https://bruma.lol/get';

/** Which share it was, as Play Console will see it. */
export type ShareSource = 'share' | 'share-video';

/** `https://bruma.lol/get?p=share&m=app`. */
export function shareLink(source: ShareSource): string {
  return `${GET_APP_URL}?p=${source}&m=app`;
}

/** The caption beside the shared file: Feito com o {app}, then the link. */
export function shareMessage(source: ShareSource, language: Language): string {
  return translate(STRINGS['share.message'], language, { app: APP_NAME, url: shareLink(source) });
}
