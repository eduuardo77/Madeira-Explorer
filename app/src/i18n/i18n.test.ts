/**
 * The tests that stop translations rotting (T-160).
 *
 *     cd app && npm test
 *
 * ⚠ **The parity tests are the whole point of this file.** Translations do not
 * fail loudly — they fail by a Portuguese user quietly seeing English, months
 * after somebody added a string in a hurry. Nothing in a code review catches
 * that, and no manual test catches it either unless the reviewer speaks all three
 * languages. So it is a build rule instead.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { LANGUAGES, LANGUAGE_NAMES, FALLBACK_LANGUAGE, languageFor, parseLanguageChoice } from './languages.ts';
import { PLURALS, STRINGS } from './strings.ts';
import { interpolate, plural, translate } from './translate.ts';

const placeholders = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

test('⚠ every string exists in every language, and none is empty', () => {
  const missing: string[] = [];
  for (const [key, phrase] of Object.entries(STRINGS)) {
    for (const language of LANGUAGES) {
      const text = (phrase as Record<string, string>)[language];
      if (typeof text !== 'string' || text.trim() === '') {
        missing.push(`${key} [${language}]`);
      }
    }
  }
  assert.deepEqual(missing, [], `untranslated strings:\n  ${missing.join('\n  ')}`);
});

test('⚠ every plural exists in both forms in every language', () => {
  const missing: string[] = [];
  for (const [key, forms] of Object.entries(PLURALS)) {
    for (const form of ['one', 'other'] as const) {
      for (const language of LANGUAGES) {
        const text = (forms[form] as Record<string, string>)[language];
        if (typeof text !== 'string' || text.trim() === '') {
          missing.push(`${key}.${form} [${language}]`);
        }
      }
    }
  }
  assert.deepEqual(missing, [], `untranslated plurals:\n  ${missing.join('\n  ')}`);
});

test('⚠⚠ a translation may not drop or invent a placeholder', () => {
  // The failure this catches is specific and nasty: a translator writes natural
  // prose and quietly loses `{app}`, so the German notification reads "merkt
  // sich, wo Sie gewesen sind" with no subject — or invents `{name}`, which
  // renders literally as "{name}" on a stranger's phone.
  const wrong: string[] = [];
  for (const [key, phrase] of Object.entries(STRINGS)) {
    const expected = placeholders((phrase as Record<string, string>)[FALLBACK_LANGUAGE]);
    for (const language of LANGUAGES) {
      const got = placeholders((phrase as Record<string, string>)[language]);
      if (got.join(',') !== expected.join(',')) {
        wrong.push(`${key} [${language}]: expected {${expected.join('} {')}}, got {${got.join('} {')}}`);
      }
    }
  }
  assert.deepEqual(wrong, [], `placeholder mismatch:\n  ${wrong.join('\n  ')}`);
});

test('the device locale maps to a language we actually have', () => {
  assert.equal(languageFor(['pt-PT']), 'pt');
  assert.equal(languageFor(['de-AT']), 'de');
  assert.equal(languageFor(['en-GB']), 'en');
});

test('⚠ a regional variant we did not write for still gets its language', () => {
  // Refusing pt-BR because the strings are European Portuguese would hand a
  // Brazilian visitor English, which is worse in every direction.
  assert.equal(languageFor(['pt-BR']), 'pt');
  assert.equal(languageFor(['de-CH']), 'de');
});

test('an unknown language falls back to English rather than failing', () => {
  assert.equal(languageFor(['fi-FI']), 'en');
  assert.equal(languageFor([]), 'en');
  assert.equal(languageFor(['nonsense', '', 'pt']), 'pt');
});

test('the phone’s preference order is respected', () => {
  // Somebody with German first and Portuguese second gets German.
  assert.equal(languageFor(['de-DE', 'pt-PT']), 'de');
  assert.equal(languageFor(['fr-FR', 'pt-PT']), 'pt');
});

test('placeholders are filled, and an unknown one is left visible', () => {
  // ⚠ A made-up value on purpose: using the real app name here trips
  // `brand.test.ts`, which is the guard working correctly. Interpolation does not
  // care what the value is.
  assert.equal(interpolate('Look for {app}', { app: 'Somewhere' }), 'Look for Somewhere');
  // Left alone rather than blanked: a visible {oops} is a bug report, a silent
  // gap is a mystery.
  assert.equal(interpolate('Look for {oops}', {}), 'Look for {oops}');
});

test('translate returns the asked-for language', () => {
  assert.equal(translate(STRINGS['passport.title'], 'pt'), 'Passaporte');
  assert.equal(translate(STRINGS['passport.title'], 'de'), 'Reisepass');
});

test('⚠ zero takes the plural form, in all three languages', () => {
  for (const language of LANGUAGES) {
    const zero = plural(PLURALS['passport.collected'], 0, language);
    const many = plural(PLURALS['passport.collected'], 7, language);
    assert.equal(zero, many, `${language}: zero should read like any other count`);
  }
});

test('exactly one takes the singular', () => {
  assert.equal(plural(PLURALS['passport.collected'], 1, 'en'), 'place collected');
  assert.equal(plural(PLURALS['passport.collected'], 2, 'en'), 'places collected');
  assert.equal(plural(PLURALS['passport.collected'], 1, 'pt'), 'lugar visitado');
  assert.equal(plural(PLURALS['passport.collected'], 3, 'pt'), 'lugares visitados');
});

test('a counted phrase can use the count it was given', () => {
  const text = plural(PLURALS['passport.a11y.openWithCount'], 3, 'en', {
    collected: 3,
    total: 60,
  });
  assert.equal(text, 'Open your passport, 3 of 60 places collected');
});

/**
 * Promises the app cannot keep, in any language (D-073, teardown §1, T-193).
 * `/never uploaded/` joined 2026-09-23: the iOS permission texts said it.
 */
const BANNED_PRIVACY_CLAIMS = [
    /leaves (this|your|the) phone/i, /nothing is uploaded/i, /never uploaded/i, /\bno backup\b/i, /only copy/i,
    /sai d[oe]s?t?e? telemóvel/i, /nada é enviado/i, /não há cópia de segurança/i, /única cópia/i,
    /verlässt (dieses|Ihr) Telefon/i, /nichts wird hochgeladen/i, /keine Sicherung/i, /einzige Kopie/i,
    /works offline/i,
    // T-193: the absolute forms of "uploaded" and "shared" in all three.
    /nunca é enviad[oa]/i, /nie hochgeladen/i,
    /never shared/i, /nunca é partilhad[oa]/i, /nie weitergegeben/i,
    // 23 Nov: the save-a-copy footnote said "lives only on this phone" from 4 Oct
    // to 23 Nov, false while the phone's own backup holds the database.
    /only on (this|your) phone/i, /só (neste|no teu) telemóvel/i, /nur auf (diesem|Ihrem) Telefon/i,
];

test('⚠ no string claims the trip never leaves the phone, or that there is no backup', () => {
  // D-073 bans "nothing leaves your phone" (Google's basemap, D-057), and it is
  // false a second way: plugins/withAndroidBackupRules.js puts the database in
  // the phone's own Google/iCloud backup on purpose (ARCHITECTURE §4a). Six
  // strings said otherwise until 2026-09-22 — one of them inside the erase
  // confirmation, at the moment the user decides (reference-app-teardown §1).
  const banned = BANNED_PRIVACY_CLAIMS;
  const found: string[] = [];
  for (const [key, phrase] of Object.entries(STRINGS)) {
    for (const [language, text] of Object.entries(phrase as Record<string, string>)) {
      if (banned.some((re) => re.test(text))) found.push(`${key} [${language}]`);
    }
  }
  assert.deepEqual(found, [], `strings that promise more than the app keeps:\n  ${found.join('\n  ')}`);
});


test('⚠ T-193 — the permission texts in app.json make no promise the app cannot keep', () => {
  // The review (P0-7) found "Your location stays on this phone and is never
  // uploaded" in the iOS purpose strings: the absolute claim D-073 forbids, in
  // the text a reviewer, a journalist or a data-protection authority reads
  // first. The in-app copy already said the true thing: never sent *to us*.
  const appJson = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'app.json');
  const texts: string[] = [];
  const walk = (node: unknown): void => {
    if (typeof node === 'string') texts.push(node);
    else if (Array.isArray(node)) node.forEach(walk);
    else if (node !== null && typeof node === 'object') Object.values(node).forEach(walk);
  };
  walk(JSON.parse(readFileSync(appJson, 'utf8')));
  const found = texts.filter((text) => BANNED_PRIVACY_CLAIMS.some((re) => re.test(text)));
  assert.deepEqual(found, []);
  // And the probe is real: the permission texts are in what it read.
  assert.ok(texts.some((text) => /never sent to us/.test(text)));
});

test('⚠ T-191 — no Portuguese adjective agrees with a placeholder it cannot see', () => {
  // Seen on the P30: "Levada do Furado, ainda não visitado", "Aldeia · Visitado",
  // "Ver todos os 19 Aldeias". A {name} or {category} can be either gender.
  const agreeing = /\{(name|category)\}[^{]{0,40}\b(visitad[oa]s?|colecionad[oa]s?|todos os|todas as)\b/i;
  const found: string[] = [];
  const all = { ...STRINGS, ...Object.fromEntries(
    Object.entries(PLURALS).flatMap(([k, v]) => [[`${k}.one`, v.one], [`${k}.other`, v.other]])
  ) } as Record<string, { pt: string }>;
  for (const [key, phrase] of Object.entries(all)) {
    if (agreeing.test(phrase.pt)) found.push(`${key}: ${phrase.pt}`);
  }
  assert.deepEqual(found, []);
});

test('⚠ T-255 — the Portuguese speaks to the user as "tu", never "você" (D-098)', () => {
  // The third review found two voices: "tu" in first run and the paywall,
  // "você" in the passport, Settings and the notices ("Ver a sua viagem").
  // These are the "você" voice's markers: the pronoun, the third-person
  // possessive, and the formal imperatives and past tenses the app used.
  // ⚠ Letter lookarounds, not \b: JavaScript's \b does not count "á" or "ê"
  // as a letter, so /\bterá\b/ never matches "terá de".
  const formal =
    /(?<!\p{L})(você|vocês|seu|sua|seus|suas|lhe|esteve|andou|passou|dormiu|visitou|percorreu|abra|tente|guarde|registe|desbloqueie|atualize|ponha|mantenha|quer|terá)(?!\p{L})/iu;
  // "pode" and "toque" are also "it can" and "a tap", so only as a
  // sentence's first word, where they are the formal imperative.
  const formalOpening = /(^|[.:!?]\s+)(Pode|Toque)\s/u;
  // Genuine third-person uses, each read: "chama-lhe" is "calls it", and the
  // licences belong to the packages, not to the reader.
  const genuine = new Set(['onboarding.activity.body1', 'licences.note']);
  const found: string[] = [];
  const all = { ...STRINGS, ...Object.fromEntries(
    Object.entries(PLURALS).flatMap(([k, v]) => [[`${k}.one`, v.one], [`${k}.other`, v.other]])
  ) } as Record<string, { pt: string }>;
  for (const [key, phrase] of Object.entries(all)) {
    if (!genuine.has(key) && (formal.test(phrase.pt) || formalOpening.test(phrase.pt))) found.push(`${key}: ${phrase.pt}`);
  }
  assert.deepEqual(found, []);
  // And the probe is real: it reads the strings the first-run cards use.
  assert.ok(formal.test('Ver a sua viagem'), 'the probe must catch the review\'s own example');
  assert.ok(formalOpening.test('Algo correu mal. Toque para tentar.'));
  assert.ok(Object.values(all).some((phrase) => /(?<!\p{L})tua(?!\p{L})/u.test(phrase.pt)));
});

test('⚠ T-200 — no string names the island (D-017), and none says "this app"', () => {
  // The welcome screen said "around Madeira", against D-017's absolute rule
  // that no Madeira knowledge lives in app/. And the app called itself "this
  // app" throughout — its name never appeared in onboarding (review P1-3).
  // `t()` fills {app} from brand.ts; the pack gives {destination}.
  const banned = [/madeira/i, /\bthis app\b/i, /\besta aplicação\b/i, /\bdiese[rn]? App\b/i];
  const found: string[] = [];
  for (const [key, phrase] of Object.entries(STRINGS)) {
    for (const [language, text] of Object.entries(phrase as Record<string, string>)) {
      if (banned.some((re) => re.test(text))) found.push(`${key} [${language}]`);
    }
  }
  assert.deepEqual(found, []);
});

test('⚠ T-200 — the welcome screen sells the passport, by name, in every language', () => {
  for (const language of ['en', 'pt', 'de'] as const) {
    const title = translate(STRINGS['onboarding.welcome.title'], language);
    const body = translate(STRINGS['onboarding.welcome.body1'], language);
    assert.match(title, /\{app\}/, `${language}: the title does not name the app`);
    assert.match(body, /\{destination\}/, `${language}: the island is not read from the pack`);
    assert.match(body, /\{count\}/, `${language}: the number of places is not shown`);
    assert.match(body, /passport|passaporte|Reisepass/i, `${language}: no passport`);
    assert.match(body, /stamp|carimbo|Stempel/i, `${language}: no stamp`);
  }
});

test('⚠ T-250 — the first-run Always card keeps Play\'s three facts, in every language (T-121)', () => {
  // What is collected, that it happens with the app closed, and what it is for.
  const facts = {
    en: [/location data/i, /closed or not in use/i, /only to draw your map/i],
    pt: [/dados de localização/i, /com a app fechada ou sem estar a ser usada/i, /só para desenhar o teu mapa/i],
    de: [/Standortdaten/i, /geschlossen ist oder nicht verwendet wird/i, /nur dazu, Ihre Karte/i],
  } as const;
  for (const language of ['en', 'pt', 'de'] as const) {
    const text = [
      translate(STRINGS['onboarding.always.body1'], language),
      translate(STRINGS['onboarding.always.note'], language),
    ].join(' ');
    for (const fact of facts[language]) assert.match(text, fact, `${language}: ${fact}`);
  }
});

test('⚠ T-311 — the card before Android\'s first location dialog carries the same three facts', () => {
  // Play rejected version 13: the disclosure must come before every location
  // request, not only the background one.
  const facts = {
    en: [/location data/i, /closed or not in use/i, /only to draw your map/i],
    pt: [/dados de localização/i, /com a app fechada ou sem estar a ser usada/i, /só para desenhar o teu mapa/i],
    de: [/Standortdaten/i, /geschlossen ist oder nicht verwendet wird/i, /nur dazu, Ihre Karte/i],
  } as const;
  for (const language of ['en', 'pt', 'de'] as const) {
    const text = [
      translate(STRINGS['onboarding.location.body1'], language),
      translate(STRINGS['onboarding.location.body2'], language),
    ].join(' ');
    for (const fact of facts[language]) assert.match(text, fact, `${language}: ${fact}`);
  }
});

test('⚠ T-250 — the notifications card no longer promises "nothing else, ever" (D-096 says every stamp)', () => {
  for (const language of ['en', 'pt', 'de'] as const) {
    const text = translate(STRINGS['onboarding.messages.body1'], language) + translate(STRINGS['onboarding.messages.note'], language);
    assert.doesNotMatch(text, /that is all|nothing else|só isso|mais nada|mehr nicht|sonst nichts/i, language);
    assert.match(text, /stamp|carimbo|Stempel/i, `${language}: the stamps are named`);
  }
});

test('T-202 — a stored language choice parses, and anything else follows the phone', () => {
  assert.equal(parseLanguageChoice('pt'), 'pt');
  assert.equal(parseLanguageChoice(' DE '), 'de');
  for (const raw of [null, '', 'auto', 'fr', 'pt-PT']) {
    assert.equal(parseLanguageChoice(raw), null, String(raw));
  }
});

test('T-202 — every language is named in itself, never translated', () => {
  assert.deepEqual(LANGUAGE_NAMES, { en: 'English', pt: 'Português', de: 'Deutsch' });
  assert.deepEqual(Object.keys(LANGUAGE_NAMES).sort(), [...LANGUAGES].sort());
});

test('T-399: no text says there is no server, now that trip totals go to ours (D-116)', () => {
  const offenders: string[] = [];
  for (const [key, value] of Object.entries(STRINGS)) {
    for (const [language, text] of Object.entries(value)) {
      const flat = typeof text === 'string' ? text : JSON.stringify(text);
      if (/\b(no|without an?) server|(nem|sem|há) servidor|(keinen?|ohne) Server/i.test(flat)) {
        offenders.push(`${key} [${language}]`);
      }
    }
  }
  assert.deepEqual(offenders, []);
});

test('T-399: the timelapse date line stays centred when it wraps', () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const source = readFileSync(path.join(here, '../souvenir/ReplayScreen.tsx'), 'utf8');
  const style = /heroCaption: \{([^}]*)\}/.exec(source)?.[1] ?? '';
  assert.match(style, /textAlign: 'center'/);
});

test('no dash in anything a user reads (the project lead, 2026-09-24)', () => {
  // "Be careful with the — dash, which gives AI vibes." A comma, a colon or a
  // full stop reads as written by a person; this keeps it that way in all
  // three languages. Code comments are not strings and are not checked.
  const offenders: string[] = [];
  for (const [key, value] of Object.entries(STRINGS)) {
    for (const [language, text] of Object.entries(value)) {
      const flat = typeof text === 'string' ? text : JSON.stringify(text);
      if (/[\u2014\u2013]/.test(flat)) offenders.push(`${key} [${language}]`);
    }
  }
  assert.deepEqual(offenders, []);
});

