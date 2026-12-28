# Bruma: what a user takes away, and what can be polished, 2026-12-05

Asked for by the lead: "the video creation within the app plus the screenshots of the daily
trips... the content the user can take from our app, find what can be polished there. DO NOT
MAKE CHANGES". Nothing in `app/` changed. On the P30 no video was saved (the gallery still holds
the same two files); the preview's choices were tried and set back to *Discreta*, *Normal*.

## What a user can take away today

Since T-327 the app shares nothing directly. What leaves it:

1. **The video** (T-329): the film's *Fazer o vídeo*, a preview with *Informação* (Completa,
   Discreta, Nenhuma) and *Câmara* (Normal, Mais perto), *Guardar na Galeria* to
   `Movies/Bruma/`, then *Partilhar*. Free: a large BRUMA mark and an end card.
2. **Screenshots the user takes themselves**: the trip viewer's day, the film's last frame, the
   passport and its island.
3. Not content: *Guardar uma cópia da viagem* (a backup) and *Enviar um registo*.

## Method

P30, version 16 (R8 field build, 5 Dec 12:36). Both videos in `Movies/Bruma/` pulled and cut
into frames with ffmpeg: the whole trip (4 Dec, 20.4 s) and a day (24 Nov, 13.4 s, made at 19:46,
one minute before `c8ba394`, so older than the current code). Live on the phone: the trip viewer
for 5 Dec (28 km, 1 stamp), the day film, the video preview for the day and for the whole trip,
eight frames a second apart for each.

## 1. Defects

1. **A day video draws no road while it plays.** In the preview of 5 Dec the pen moves (2, 10,
   17, 24 km on the counter) but leaves only a short comet tail; the day's road appears all at
   once at the close. The whole-trip preview of the same trip leaves its road behind as it
   should. **The single most important item here**: the road is the product.
   **Cause found the same day (T-337), see the last section.** It is not the day: every video
   has it, a day just shows it most.
2. **The mark covers the day's road.** The free BRUMA mark sits at a fixed height, about 60% down
   the frame. On the whole island it lands on the sea; on a day around Caniço it lands on the
   road itself (Discreta and Mais perto both). The mark should keep clear of what was drawn.
3. **"1 de 84 lugares" for a day.** A day video, and the film's last frame (*1 / 84*), count that
   day's stamps against all 84 places. The passport says 33 of 84, so it reads as progress lost.
   A day should say *1 carimbo neste dia*, or show the trip's 33 / 84 (`videoJob.ts:154` takes the
   range's awards).
4. **"Guardar na Galeria" touches the bottom edge.** On the P30 the button runs into the screen's
   foot with no margin, its rounded bottom cut; the screen does not scroll. A bottom inset is
   missing (`VideoScreen.tsx`).

## 2. The frame, the biggest visual gain

5. **The island fills a thin band of a tall frame.** In the whole-trip video Madeira takes about
   a sixth of the height: a header on top, the island, then 55% of empty sea with the mark in it.
   At 1080 × 1920 for Reels and TikTok, a frame that the island fills (closer, more tilt, or the
   island turned up the frame as *Inclinada* did) would read on a phone at a glance.
6. **The west end is cut off** through most of the whole-trip video (*orto Moniz*, *eta*), while
   the east has room to spare. The frame centres on the drawn roads, not on the island.
7. **The header repeats the full dates every frame** in small grey under the title. The dates
   matter once; the moving numbers (km, stamps, the day) are what a viewer watches and they are
   the smallest text on screen.
8. **The count at the close starts from 0.** With *Discreta* the line goes from *373 km · 32
   carimbos* to *0 de 84 lugares* and climbs back to 32 in about a second. On a big card (Completa)
   a rising number is a flourish; on a small line it looks like a reset. Start from the stamps
   already shown, or do not count on the line.
9. **The end card says Bruma twice**: *Bruma*, then *Feito com Bruma, no Google Play*. *Na Google
   Play* plus the icon would do; a bruma.lol address there would also help someone who wants it.

## 3. Pace and length

10. **The whole trip goes by in about 15 s of drawing for 73 days.** Days with stamps flash past
    (*Santana e mais 2* is on screen for under a second). The paid tier could offer a longer cut.
11. **No sound.** The file has no audio track. Instagram and TikTok add music, so that is fine,
    but WhatsApp and the gallery play it silent; a short quiet sound, or nothing, is a choice to
    make on purpose.

## 4. The day screenshot (trip viewer)

12. **A screenshot of a day says nothing about Bruma**, nor which stamp was earned: *1 CARIMBO*
    with no name, no mark on the map. The day's stamp drawn on the map, or its name under the
    number, would make the most-shared picture carry the point of the app.
13. **Google's own places crowd the day** (Quinta Splendida, Cristo Rei in purple), and the
    *Google* logo sits in the corner of every screenshot.
14. **The film's last frame** ends with *Concluído* and *Fazer o vídeo* as blue words on the map,
    with no backdrop, and the day's road off-centre and cut at the left (Caniço). As a
    screenshot it is the nicest moment of the film, and the controls sit on it.

## 5. What works

The 3D relief is handsome, the colours now match the map (1 Dec), the stamp pills (*Fanal e mais
5*) are clear, the file name carries the place and dates, a second save replaces the first so the
gallery does not fill, and the preview lets choices be tried before anything is written.

**Items 2 to 4 fixed the same evening (T-338), seen on the P30; the day video's road at the side too (T-339); 5 and 6 by option C (T-340); 8 and 9 (T-341); 12 (T-342), the name in the card, not on the map.**

## Order, if any of it is done

1, 2, 3 (defects that show in every day video), then 5 and 6 (the frame), then 12 (the day
screenshot). 4, 7, 8, 9 are small.

## Why the day video draws no road (T-337, investigated 5 Dec)

**Not the pacing.** Today's drive (backup `p30-2026-12-05-after-trip`, a copy) through the app's
own `planPacedFilm`: two pen strokes, 27.3 km, timed across the whole drawing (1.0 to 9.0 s of a
9 s test), plus the day's 31.1 km again as *quiet* strokes at the close. As intended.

**The renderer meets a MapLibre cache.** `renderer.js` switches each road piece on with
`setFeatureState` (`roadsAt`). With 3D terrain, MapLibre GL JS 4.7.1 draws line layers into a
texture per terrain tile and keeps it (`rtt`). It clears that texture only when the style changes,
when the set of tiles under it changes, or when the relief data changes (`freeRtt`, read in the
shipped `lib/maplibre-gl.js`). A feature state change is none of these, so the page keeps showing
the roads as they were when the texture was made: off.

**Measured**, in a desktop browser with the shipped MapLibre build, the app's relief tiles and
today's 497 road pieces (road coloured pixels, 360 x 640 frame):

| | road pixels |
|---|---:|
| no terrain, pieces switched on | 5,188 |
| terrain, road always visible (control: the road is in view) | 3,378 |
| **terrain, pieces switched on** | **0** |
| then the terrain cache cleared, nothing else | 3,378 |
| then a real paint change (what the close does) | 3,378 |
| then the pieces switched off again | 3,378 (still shown) |

**What this explains:**
- A day video: the camera stays over the same tiles, so nothing appears until the close, whose
  glow is a paint change (`glowAt`, `setPaintProperty`), which clears the cache: the whole road at
  once.
- The whole trip video: roads appear in jumps, whenever the camera's move brings in new tiles,
  not as the pen passes. It looked right because it moves a lot.
- The preview's second loop: switching off does not hide either, so after the first close the
  preview may start with roads already drawn (inferred from the last row; not seen on the phone).
- The 24 Nov day video drew its road: it was made at 19:46, before the move to the 3D map
  (`f9181d2`, 21:34).

**Fixed the same evening (T-337, on the P30 since 19:08)**, in a cheaper form than below: only
the terrain tiles under the changed pieces are cleared, at most every 100 ms in the preview.
Clearing every tile every frame made the whole trip's preview janky (28 to 30% of frames against
7 to 30% without the fix); the shipped form measured 8 to 13%. Details in TASKS T-337.

**The fix as first proposed** (the lead had said: no changes): after `roadsAt` switches anything on or off, or a
fresh piece ages, clear the terrain cache: `map.terrain.sourceCache.freeRtt()`. Measured above: 0
to 3,378. It is MapLibre's internal call, safe here because the library is vendored at 4.7.1, and
it should carry a comment saying so. The public way is a paint change each frame (the time as a
literal in the line's expression, with the piece's end time as a property instead of feature
state); more change, same effect. Either way the cost is a terrain redraw on each frame the pen
moves, so preview frame rate and save time should be measured on the P30 after.
**To see after the fix:** a day preview drawing its road behind the pen; the whole trip drawing
smoothly; the preview's second loop starting empty.
