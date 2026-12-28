# Bruma: the first run and the tutorial, 2026-12-05

The lead: "Look at the first run and tutorial". A fresh install needs the app's data gone, so
this ran on the emulator (`madeira`, Android 14, English), not the P30, with an x86_64 field
build of the current code (`65226e5`). Nothing in `app/` changed. Screens:
`tools/out/first-run-tour-emu-2026-12-05.png`, `tools/out/first-run-cards-emu-2026-12-05.png`.

**Not looked at:** Portuguese and German (the phone was English), a phone other than the
emulator, what the map shows on a real phone after the first run (the emulator's map stays
grey), declining each card.

## The path

Eleven screens before the map: four tutorial pages (roads, stamp, passport, founder), a welcome
card, five permission cards (location, all the time, physical activity, notifications, keep
running), *Ready to go*. Each permission card shows a copy of the Android dialog that follows,
with the right answer marked *Recommended*, then the real dialog. Every card but the last has a
decline that moves on.

## 1. A defect

**Fixed the same evening (T-343), walked on the emulator; the P30 unchanged.**

1. **Approximate location goes unnoticed.** Android's location dialog offers *Precise* or
   *Approximate*, and the card's copy of it does not show that choice. Picking *Approximate*
   and *While using the app*: the app had coarse location only (`ACCESS_FINE_LOCATION:
   granted=false`), and the flow went on as if all was well, to *Ready to go: your map fills in
   by itself* and *Recording automatically* on the map. Android documents approximate location
   as good to about three square kilometres, far too coarse to light a road or reach a place.
   Nothing in `app/src` mentions precise or approximate. On card 2 Android's own page has a
   *Use precise location* switch, below the fold, and the card does not mention it either.
   **Not measured** what the map then does on a phone (the emulator has no real fixes). The fix
   would be: the copy of the dialog shows *Precise* marked, and when only coarse is granted a
   card says so and opens the setting.

## 2. The tutorial

2. **"Let's go" twice in a row.** The tutorial's last page ends on *Let's go*, then a welcome
   card says *Welcome to Bruma* and *Let's go* again. The welcome card's art repeats the
   stamps. Its only news is "Android asks a few questions", which could sit on the first card.
3. **The founder page carries two dates.** *Founder stamp, only until 20 February* and *Launch
   price until 28 February. Then it doubles.* A newcomer meets two deadlines and a price change,
   with no price, before they have seen the app. One date would do, or the price page later.
4. **The first picture crops its names.** The map on page 1 cuts *Porto Moniz* to *oniz* and
   *Ponta do Sol* to *nta do Sol* at its edges.
5. **"Skip" stays on the last page**, beside the button that ends the tutorial anyway.

## 3. The permission cards

6. **The same paragraph twice.** Cards 1 and 2 both say *That data is used only to draw your
   map, here on your phone. It never reaches us, is never sold...*, word for word, one screen
   apart. Card 1's title, *Every road lights up*, echoes the tutorial's *Your roads light up*.
7. **The notifications card reads awkwardly in English:** *About your trip, just two: tomorrow,
   to say whether everything is working, and at the end, with your map ready.*
8. **Card 2's decline is unclear.** *I'll start it myself* means "record only when I start an
   outing", which a newcomer cannot know yet.
9. **Card 5 has no decline of its own** (*Continue* only), unlike the four before; Android's
   dialog after it has *Deny*, so it does not block, but it reads as the one card you must take.

## 4. What works

Each card says why before Android asks, the copies of the dialogs match the real ones (checked
for location, all the time, activity, notifications, keep running), the step count (*3 of 5*)
is clear, the privacy lines are plain and honest, and every decline moves on.

## Order, if any of it is done

1 first: it can leave a new user with a map that never fills and no word why. Then 2 and 6 (the
path is long; these two cut a screen and a repeat), then 3.
