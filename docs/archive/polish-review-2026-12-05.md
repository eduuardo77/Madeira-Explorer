# Bruma: what can be polished, 2026-12-05

A read-only pass, asked for by the lead: "do an overall research on what can be polished. DO NOT
MAKE CHANGES TO THE APP". Nothing in `app/` or `content/` changed, nothing was installed, the
phone's data was not touched (no walk started, no video saved, no language changed).

## Method

**P30:** `com.proa.madeira` 0.1.0, versionCode 16, the R8 field build installed 4 Dec 15:48,
`pt-PT`, on USB at 100%. Screens read with `uiautomator dump`, a handful of screenshots.
Walked: map, passport (all of it), its island, the trip viewer, a free stamp's card, a locked
stamp's sheet, the unlock sheet (closed with *Agora não*), a medal sheet, Settings.
**Desk:** 1,374 tests pass in 6.3 s, `tsc` clean, content valid (93 places, 6 warnings).
Logcat had no JS error or crash during the walk.

**Not looked at** (each writes to the phone or needs a fresh install): starting a walk, the
video, the first run and tutorial, English and German, Porto Santo's passport, *Terminar viagem*.

## 1. Small defects (worth fixing first)

**Items 1 to 3 fixed the same day (T-336), desk only, not yet built or seen on a phone.** Item 4
waits for the next store build.

1. **A locked stamp shows in full colour on another stamp's card.** Câmara de Lobos (free) opens
   its trophy card; its medal row draws Cabo Girão in colour, while the passport frosts it with a
   padlock and says *Desbloqueia o teu passaporte para veres este carimbo*. It gives away the art
   the passport sells and contradicts the passport. `app/src/ui/TrophyCard.tsx:186` passes only
   `collected` to `StampArt`, never the lock.
2. **"a 3,5 km daqui" is not from here.** The trophy card's *Próximo carimbo* measures from the
   stamp's own place (`app/src/places/trophy.ts:88`, `here = self.geofences[0]`), but *daqui* reads
   as "from where you are". Either say *a 3,5 km de Câmara de Lobos* (all three languages: *away*,
   *entfernt* have the same problem) or measure from the phone.
3. **Two date styles for the same fact.** The trophy card says *4 de outubro de 2026*, the locked
   sheet *Visitaste a 16 de outubro* (no year). Pick one.
4. **The version reads as a beta.** Settings shows *Versão 0.1.0 (16)*, and Play shows 0.1.0 too,
   on an app in production since 23 Nov. `app.json` `version` to 1.0.x at the next store build.

## 2. Consistency

5. **Three kinds of back.** Passport: blue text *< Mapa* (an iPhone idiom). Settings: an arrow
   with the title. Trip viewer: a round arrow button. One style throughout.
6. **One action, two looks.** *Ver no mapa* is a big gold button on a free stamp's card and a
   blue one on a locked stamp's sheet. Across the app the accents are blue (links, *Viagem*, *Ver
   no mapa*), gold (*Ver*, unlock), green (*Começar passeio*) and purple (paywall). Choosing one
   primary colour, with gold kept for buying, would tidy most screens at once. (The light map,
   dark passport, purple paywall note of the 30 Oct review still stands.)
7. **Medals sit unevenly.** *Completa. Desbloqueia para a veres* wraps to three lines under Santa
   Cruz while the others take one, so the cards are ragged. A shorter line (*Completa*) with the
   padlock saying the rest would do.

## 3. The map, the first screen

8. **Two bars that look alike say different things.** *A registar automaticamente* sits right
   above a full-width green *Começar passeio*. With automatic recording on, the big button invites
   an action the user does not need, and a newcomer may think nothing records until they press
   it. Worth trying the status and the button as one row, or the button as a secondary one while
   automatic recording is on.
9. **The badge reads as notifications.** A yellow *27* on the passport button looks like 27
   unread items. For anyone who does not buy, it never goes away. Show it only for stamps new
   since the passport was last opened, or make it quieter.
10. **The island is small on a tall phone.** It fills about a third of the height, with sea above
    and below; Porto Santo is not in view. The *Centrar* pill floats between the passport and the
    right edge, aligned to neither.

## 4. Passport and trip viewer

11. **The five-piece bar under the numbers has no label.** It is not obvious what the five pieces
    are (categories, it seems); a word or the chip colours would explain it.
12. **The island toggle is a 20 px chevron** on a thumbnail; easy to miss, though what it opens is
    one of the best things in the app.
13. **The medal sheet's grid hugs the left.** Three columns end at 902 of 1032 px, leaving an empty
    gutter on the right. Its *Ver menos* is a collapse link inside what looks like a pop-up; a
    close button would read better. Visited and unvisited places are mixed in one order.
14. **The trip viewer leads with *0 CARIMBOS*** on most days. A zero in first place reads as
    failure; lead with the roads, show stamps only when there are some. The 23 day marks under
    the stats will crowd as days grow.

## 5. Settings

15. **The battery row has no state.** *Deixar o Bruma continuar* looks the same whether the
    exemption is on or off (the P30 is not exempt, per HANDOFF). A *Feito* / *Por fazer* tag would
    tell the user whether to bother. The Huawei step below it is prose only.
16. **No price beside *Desbloquear o passaporte*.** The sheet shows it; Settings could too.

## 6. Performance

17. **Memory: 487 to 555 MB PSS** after walking the screens above (no share, no video), against
    326 MB at rest on 30 Oct. T-197 recorded 510 MB only *after sharing*; plain browsing now gets
    there. One reading, after every screen had been opened, so it may be caches; worth one
    `meminfo` per screen to find which one holds it. The recorder shares this process.

## 7. Content

18. **No place has a photo** (0 of 93) and 23 of 93 *why go* lines are plain. A photo per stamp
    card is the single biggest step up for a tourist deciding where to go next.
19. **A validator warning that is not a problem:** Levada do Risco and Levada do Alecrim share
    their start (Rabaçal), but a levada needs start and end, so one arrival cannot award both.
    Teaching `validate-content.mjs` that would leave the real warnings visible.

## Already known, not repeated here

T-331 (11 stamp short names), T-328 (privacy policy and sharing), T-322 (overlapping stamps),
T-188 (icon), T-197 (memory, see 17), T-229 (indoor drift spikes).

## What was good

The unlock sheet is clear and honest (one price, *Pagamento único*, *Agora não*), the trophy card
is handsome, the passport island is the best screen in the app, every control has a spoken label,
and nothing crashed or logged an error.
