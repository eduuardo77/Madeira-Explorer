/**
 * A place's stamp design with its content-given band name (T-331).
 *
 * `designFor` is pure and knows no content (D-017); this is the impure seam
 * that looks the band name up in the pack, so every stamp the app draws for a
 * real place prints the short name the content chose. Not for a fake id (the
 * tour's samples): those simply find none.
 */

import { getBandName } from '../content/poiCatalogue';
import type { Category } from '../content/contentPack';
import { designFor, type StampDesign } from '../passport/stampArt';

export function placeDesign(placeId: string, category: Category): StampDesign {
  return designFor(placeId, category, undefined, getBandName(placeId));
}
