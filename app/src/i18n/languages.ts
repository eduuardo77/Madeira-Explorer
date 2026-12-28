/**
 * Which languages the app speaks, and why these three (T-160, D-073).
 *
 * WHY LOCALISE AT ALL — IT IS THE MARKETING PLAN'S BIGGEST FREE LEVER
 * -------------------------------------------------------------------
 * Madeira's visitors are **Portuguese 20.3%, British 14.9%, German 14.8%** of
 * overnight stays. Google Play localises a store listing per language for
 * nothing and runs five localised experiments at once — but `marketing/archive/marketing-plan.md`
 * §6 found the lever blocked: **a German listing pointing at an English-only app
 * is the mismatch that causes an uninstall**, which is Play's most heavily
 * weighted negative ranking signal. So the app comes first, the listing second.
 *
 * ⚠ **Portuguese is not optional here.** An app made in Madeira that cannot speak
 * Portuguese is a strange thing to hand a Portuguese visitor, and they are the
 * largest single group.
 *
 * WHY NOT MORE
 * ------------
 * French, Dutch and the Nordics are each a few percent. Every language added is a
 * permanent maintenance obligation on a solo project — every new string must be
 * written three, then six, then nine times — and an unmaintained translation
 * rots into something worse than English. Three is what the visitor numbers
 * actually justify.
 *
 * ⚠ **The plural rules below only hold for these three.** English, Portuguese and
 * German all use a simple one/other split. Adding Russian, Polish or Arabic means
 * replacing `plural()`, not extending this list.
 */

/** The languages the app ships. `en` is the base and the fallback. */
export const LANGUAGES = ['en', 'pt', 'de'] as const;

export type Language = (typeof LANGUAGES)[number];

/** The language used when the device asks for one we do not have. */
export const FALLBACK_LANGUAGE: Language = 'en';

/**
 * Which of our languages a device locale maps to.
 *
 * ⚠ **Matched on the language subtag only, never the full tag.** `pt-BR`,
 * `pt-PT` and plain `pt` all get Portuguese; `de-AT`, `de-CH` and `de` all get
 * German. Regional variants are a distinction this app has no content for, and
 * refusing `pt-BR` because the strings were written in European Portuguese would
 * hand a Brazilian visitor English instead — which is worse in every way.
 */
export function languageFor(
  deviceTags: readonly string[],
  available: readonly Language[] = LANGUAGES
): Language {
  for (const tag of deviceTags) {
    if (typeof tag !== 'string') {
      continue;
    }
    const subtag = tag.toLowerCase().split(/[-_]/)[0];
    const hit = available.find((language) => language === subtag);
    if (hit !== undefined) {
      return hit;
    }
  }
  return FALLBACK_LANGUAGE;
}

/**
 * Each language's name **in that language** (T-202). Never translated: a
 * German visitor stuck in a Portuguese interface is looking for "Deutsch", not
 * for "Alemão". The one place in the app where these words may not come from
 * `strings.ts`.
 */
/**
 * The locale a date is written in, per app language (2026-09-25).
 *
 * ⚠ Not the phone's locale: a user who chose Português in Settings on an
 * English phone must not get "20 September" beside Portuguese words. European
 * variants, because the app is used in Madeira by Europeans.
 */
export const DATE_LOCALES: Record<Language, string> = {
  en: 'en-GB',
  pt: 'pt-PT',
  de: 'de-DE',
};

export const LANGUAGE_NAMES: Record<Language, string> = {
  en: 'English',
  pt: 'Português',
  de: 'Deutsch',
};

/**
 * The stored choice: a language, or null for "follow the phone" (T-202).
 * Anything unreadable is null, so a broken row can only ever fall back to the
 * phone's language, never lock the user into one they did not pick.
 */
export function parseLanguageChoice(raw: string | null): Language | null {
  const value = (raw ?? '').trim().toLowerCase();
  return (LANGUAGES as readonly string[]).includes(value) ? (value as Language) : null;
}
