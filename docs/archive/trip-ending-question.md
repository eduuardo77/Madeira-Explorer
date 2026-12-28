# When should a trip end? (open, the lead is not sure)

**2026-12-09: C is decided (D-117)**, the lead: "All as recommended" on the draft below.

**2026-11-22: choice B is in** (the lead: "Yes, do that too"): silence no longer ends a trip,
on the P30 since 10:49 (D-088 amended). The rest of this page (C, the questions) is still open.

**Opened 2026-11-21**, after the lead's own trip ended without them noticing and they read it as
all their data gone. Not a decision yet: this is the question, what happened, and the choices.

## How it works today (D-088)

A trip ends in one of three ways (`app/src/progress/tripEnd.ts`):

1. **At the airport**, on the way out (the departure geofence).
2. **After three days with nothing recorded** (`INACTIVITY_END_MS`). Added for residents, long
   stays and a phone switched off on the flight, who never reach the departure geofence.
3. **By hand**: *Terminar viagem* at the bottom of the passport.

When a trip ends, the next movement starts a new one, and **the map, the passport and the km count
show the current trip only**. The old trip stays in the database, untouched.

## What happened on 21 Nov

- The P30 recorded nothing from 12 Nov to 21 Nov.
- At 06:03 on 21 Nov the first fix closed trip 31 (24 Sep to 12 Nov: 41,849 fixes, all 26 stamps,
  Porto Moniz, Câmara de Lobos and the rest) as `inactivity` and opened trip 33.
- The map showed only that day's 98 km, the passport 6 of 81. Nothing was deleted, but nothing on
  screen said where the rest had gone.
- Fixed by hand the same evening: trip 33 folded into trip 31 and 31 reopened (backup
  `Madeira-fieldwork/backups/p30-2026-11-21-before-merge`). Today's six stamps were all places
  already stamped in 31, so those duplicates were dropped; every fix was kept (49,537 before and
  after). **The rule is unchanged, so three quiet days will end the trip again.**

## Why it is a real problem, not just a one-off

- **A resident has quiet days all the time.** Three days at home is normal, so the rule ends their
  trip every week or two, and each time the map looks wiped.
- **The product is "where you have been"** (the lit roads). Hiding most of it after a quiet weekend
  works against the one thing the app is for.
- **It happens silently.** The only sign is the reveal notification at the moment of ending,
  which reads as good news, not as "your map is about to look empty".
- **A visitor is hit too**: a three day trip to Porto Santo, or a few days ill in the hotel,
  splits one holiday in two.

## The choices

| | What changes | For | Against |
|---|---|---|---|
| **A. Keep it** | Nothing | Already built and tested | Residents see their map emptied regularly |
| **B. No silence ending** | Only the airport and the button end a trip | One line in `tripEnd.ts` | A visitor whose phone skips the airport geofence never gets the film or a fresh passport next year |
| **C. Everything adds up** | The map, the km and the passport show all trips together; a trip becomes a chapter in the trip viewer and the film | Nothing ever looks lost; fits "where you have been"; a returning visitor keeps their stamps | Bigger change: the passport, the map, the summary and the film all read one trip today; what does a visitor's second holiday start from? |
| **D. Ask instead of ending** | After three quiet days, a notification: *Continuar a viagem ou terminar?*; no answer means it continues | The user decides; no surprise | One more notification; a forgotten question leaves a trip open for months, as B does |

**Leaning: C**, perhaps with B's simpler rule underneath while C is built. Not decided: this
needs the lead's word (tier 3, CONTEXT §9).

## Questions for the lead

1. Should a quiet spell ever end a trip on its own?
2. Should your map and stamps always show everything you have ever done, whatever the trips?
3. For a visitor who comes back a year later: their old stamps, or a fresh passport?

## C, drafted for the lead to veto (9 Dec)

**The idea in one line:** the map, the km and the passport show **everything you have ever
done**; a trip stops being a reset and becomes a **chapter** (its own film, its own entry in the
trip list). Ending a trip closes a chapter; it never empties a screen.

**What each screen would show**

| Screen | Today | With C |
|---|---|---|
| Map, lit roads | the trip on show (T-204) | every trip's roads together |
| Km on the map | the trip on show | all trips added up |
| Passport, both islands | stamps of the trip on show | a place is stamped if any trip earned it; the date is the first time |
| Medals, unlock sheet's progress | the trip on show | all trips |
| Trip list, trip viewer, film, sharing, the totals you send (D-116) | per trip | **unchanged**, per trip: these are the chapters |
| *Terminar viagem*, the airport | ends the trip, the map starts over | closes the chapter and offers its film; nothing disappears |

**Nothing in the database changes.** Every stamp and fix already carries its trip
(`stamp_award` is unique per trip and place), so C is a change in what the screens read, not in
what is stored: no migration, and the lead's trips 31 and 33 (folded by hand) need nothing. The
work is one new pure module (the union of all trips: places stamped, first date, roads) and the
readers that today ask for `getTripOnShow`: about ten call sites (map, passport, progress,
announcer, unlock sheet, free tier input). The trip viewer and the film keep asking for one trip.

**The risk to measure first:** the map drawing every trip's roads. Lit roads are performance
first; the tiles painted on the phone (T-355) should not care how many trips there are, but a
second visit drives the same roads again, so overlapping lines must merge, not stack. Measure
island and street zoom on the P30 with all its trips before anything ships.

**Questions, each with a recommendation**

1. **Should the map and passport show everything, always?** Recommended **yes**: that is what
   "where you have been" means, and it is the only answer under which nothing ever looks lost.
2. **A place stamped on an earlier trip, visited again on a new one: celebrate again?**
   Recommended **no celebration**, since the passport already has it; the visit is noted
   quietly in the new trip's chapter, so its film still shows the stop.
3. **A visitor back a year later: old stamps or a fresh passport?** Recommended **old stamps
   kept**, the same answer as 1. A fresh start can come later as a per trip view, if anyone asks.
4. **The free five (D-089): five ever, or five per trip?** Today a new trip shows five new free
   stamps, so per trip is what users have now. ⚠ Five ever would be stricter for a returning
   visitor who never paid, and D-089 rule 9 says the allowance may only go up. Recommended
   **keep per trip**: a returning non-payer sees everything they saw before, plus up to five
   free ones from the new trip. Generous, and rare.
5. **Is the trip still worth ending by hand?** Recommended **keep the button**: it is how a
   resident gets a film of one holiday or one summer, and it now costs nothing.

**Not in C:** a film of everything ever (a different film, a later idea); a switch on the map to
see one trip only (the trip viewer already does that).
