/**
 * Who made the terrain under the map and the video, for their credits (T-367).
 *
 * Read from the shipped map style's metadata, as `archipelagoBounds` reads the
 * bounds: naming the maker here would put the destination in `app/` (D-017).
 * The style's generator (`tiles/style/generate.mjs`) writes it beside the pack
 * `tiles/pipeline/build-terrain-regional.py` builds.
 */
import lightTemplate from '../../assets/map/light.json';

const fromStyle = (lightTemplate.metadata as Record<string, unknown>)['madeira:relief'];

/** The terrain's maker, or null if the style names none (the credit then names the old pack's source). */
export const RELIEF_CREDIT: string | null = typeof fromStyle === 'string' && fromStyle.length > 0 ? fromStyle : null;
