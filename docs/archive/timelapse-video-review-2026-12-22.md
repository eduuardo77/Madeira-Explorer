# Bruma: the timelapse and the trip video, reviewed 2026-12-22

**Verdict after the second run: 7 / 10 overall, up from 6 the same morning.** The three bugs chosen for
fixing are fixed, and a day's video is now worth making for most days. The timelapse people meet first
has not changed and is still the weakest part. **None of this is in a user's hands:** version 21, in
review at Google, has the old behaviour. The fixes need a version 22.

| Part | First run | Second run | In one line |
|---|---|---|---|
| Whole trip, saved video | 8.5 | 9 | Now tells the truth about the days; the ending is still crowded |
| One day, saved video | 4 | 6.5 | The road is a subject now; very short days are still a dot |
| In-app timelapse (▶) | 3.5 | 3.5 | Unchanged: a flat map, mostly empty sea |
| Engineering | 8 | 8 | Survives a dark screen, but has no fallback for phones without 60 fps (R1) |

**What is still worth improving, in order:** [trip-video-improvements.md](../trip-video-improvements.md) (23 December).

The scores are one reviewer's judgement, not a measurement. Everything under "Measured" was measured.

## 0. Second run, 22 December, after T-373 and T-374

On the same P30 with the field build of b5395b2, checked separately from the notes of the session that
made the fixes. The full suite passes (1,477 tests) and so does the type check.

| Check | Result |
|---|---|
| B1, days figure | **Fixed.** The whole trip says "26 dias", as the viewer does |
| B2, 1 December | **Fixed.** It now says the day lies inside the hidden 300 m |
| B3, screen on while saving | **Fixed.** The flag is set during the export and gone after it |
| Screen turned off by hand during an export | **Survived.** 9 s dark; 900 frames in 30.1 s, no black frames, the picture the same as the earlier export of that day (SSIM 0.99999). This phone has no PIN |
| Whole-trip preview ready, tapping while the timelapse plays | about 10 to 11 s |
| One day's preview, the same | 6 to 8 s |
| Either, opened a second time | about 1 to 2 s for a day, under about 5 s for the trip |

⚠ **Correction to the first run:** "ready under 5 s" was a preview already made. The app makes it when the
timelapse stops, so whoever taps *Fazer o vídeo* early waits.

**How big the road is now**, share of the frame over the same 24 days:

| Method | Before | After |
|---|---|---|
| Flat, as in the first run | median 30% | median 59% |
| With the camera's tilt (`tools/day-camera-check.mjs`) | median 28% | median 49% |

By the first method, days under 20% went from 8 to 4, and days at or under 35% from 17 to 8. The shortest day
went from 2% to 3%: its pin still covers its road.

**What is still wrong, or new:**

- **N1. Closing a day's film loses your place (medium, new here).** Press ▶ on any day, close it, and the
  viewer is on the last day of the trip. Seen on 23 November and 8 December. `TripViewerScreen` is
  mounted again and `openingDay` picks the day; it should be given back the day it left.
- **N2. The wait of 6 to 11 s (medium).** Say nothing is wrong and people may still cancel. Preparing when
  the screen opens would compete with the film's own frames, which is why it was put after it.
- **N3. The last card (P3) is still crowded.** For about 0.3 s the credits lie over the road, then sit
  against the south coast. ⚠ An earlier version of this line called it cheap to fix, because the bottom
  third is empty. That was wrong: the third is left empty on purpose, as Instagram covers it (section 0b).
  The room has to come from a smaller title or a smaller island.
- **N4. A day's video does not say which day or where.** "1 dia. 27 km. Uma ilha." fits every day alike.
  No dates is D-119's rule, for privacy; a place name would not be a date. The lead's decision.
- **N5. "It replaced the video of this trip"** is also said of one day's video (low, wording).
- **Still open from below:** B4, P2, P4, P5.

The order of work is at the end of section 0b.

## 0b. Deeper research, 22 December

### R1. Phones that cannot encode 60 frames a second cannot save a video (high, from the code)
`renderer.js` `encoderConfig` asks for 1080 x 1920 at 60 fps in three H.264 profiles, all by hardware,
and then gives up. There is no 30 fps try. The person sees "Try again", which would never work.

- Android's compatibility rules, as read, oblige no phone to encode 1080p at 60. The nearest is 4K at 60
  for phones that declare a high performance class.
- Chrome treats "prefer hardware" as a requirement, by an engineer's talk of 2021: no hardware, no video.
- **How many phones this hits is not known.** No list was found, and only the P30 was tried. This makes
  B4 more serious than the first run said: it is not only about old WebViews.
- Fix: try 60, then 30, then 720p at 30, and say plainly when none works. The frames are planned at
  60 a second, so 30 means drawing every second one.

### R2. Instagram says it shows fewer reels that are silent or carry a logo (medium)
From its own Help Centre, read in full: it aims to show fewer reels that are muted, blurred or low
resolution, or that contain frames, **logos or watermarks**. It recommends reels with music from its
library or original audio. Ours has no sound and carries the Bruma mark throughout.

- This is about reels suggested to strangers. Followers still see them, and nothing here applies to
  WhatsApp or to sending a video to family.
- The sound is easy: the person can add music in Instagram. One line after saving could say so.
- The mark is a real trade: it is how a stranger learns the name. It could stay on the last card only.
  D-119 sets it, so it is the lead's decision. Nobody has measured what it costs or brings.
- It matters most for Bruma's own posts.

### R3. On a Reel, the road is drawn where Instagram puts its caption (medium)
The usual safe area leaves 14% clear at the top and 35% at the bottom (advert guidance, read second hand;
an ordinary reel may cover less, and the caption is see-through in part). All our words respect it. The
road does not:

| Share of the drawn road below the 65% line | Lead's 24 days | 9 typical visitor days |
|---|---|---|
| In the opening picture | median 100% | median 100% |
| While it is being drawn | median 98% | median 100% |
| Below the 80% line while drawn | median 0% | 0% |

So the subject is under the caption, not off the screen. The cause is the view from the south with
the island resting low: most days are on the south coast, the nearest edge. It is a known choice of 17
December ("the map may run under the Reels caption"), made for the empty sea below. For a day's video it
is worth reopening: a day could rest higher, now that the camera comes to it. Contact sheet first.

### R4. A visitor's days suit the video better than the lead's (good news)
Nine plausible days from a hotel at the Lido, routed on the app's own roads and run through its camera.
Invented itineraries, not recorded trips.

| Day | Road driven | Share of the frame, before and now |
|---|---|---|
| South-west coast to Paul do Mar | 76 km | 79%, same |
| 25 Fontes and back | 78 km | 72%, same |
| São Lourenço and back | 67 km | 63%, same |
| West loop by Porto Moniz and Fanal | 114 km | 62%, same |
| East by Areeiro and Santana | 106 km | 59%, same |
| Areeiro and back | 42 km | 24%, now 44% |
| Curral das Freiras | 38 km | 15%, now 32% |
| Monte and the Botanical Garden | 18 km | 14%, now 25% |
| Funchal on foot | 7 km | 11%, now 20% |

Days with a hire car fill the frame. **A day in Funchal is the weak case that remains.**
The average stay is 4.70 nights (DREM, 2025), so a whole trip is a handful of such days, not 26.

### R5. It survives compression
The 23 November file, squeezed to 480 px wide at 700 kbit/s (a guess at a harsh messaging app, not
WhatsApp's real setting), keeps the road, the figures and even the credits readable. Real WhatsApp and
Instagram were not tried.

### R6. What people say about the others
Thin evidence: the review sites refused to be read.

- **Strava Flyover:** the complaints at its launch in 2023 were no way to save the file, and videos of
  over three minutes being dull. Bruma saves a file and lasts 15 seconds. Do not make it longer.
- **Relive:** the commonest complaint in summaries is pressure to subscribe. Being free is worth saying.
- **komoot** has a free route video in the browser, 1280 x 720, with its mark on it.

### Order of work after all this
**1 and 2 were built the same day (T-375)**, tried on the P30 made to act like a weaker phone. 3 is still open.

1. **R1, the 30 fps try, before version 22.** It decides whether some people can save at all.
2. **N1**, the lost day, in the same version.
3. **Try another Android phone**, even a borrowed one: the biggest unknown left.
4. **R3 with N3**, the day's road higher and the last card, one contact sheet.
5. **R2 and P2**, the mark and which film ▶ opens: the lead's decisions.

Sources: [Instagram, what reels you see](https://help.instagram.com/1525585517644948),
[Android video encoding rules](https://android.googlesource.com/platform/compatibility/cdd/+/refs/heads/main/5_multimedia/5_2_video-encoding.md),
[Android performance class](https://source.android.com/docs/compatibility/17/mpc?hl=en),
[Chrome engineer on encoders](https://www.w3.org/2021/03/media-production-workshop/talks/chris-cunningham-webcodecs-videoencoderconfig.html),
[safe areas, third party](https://adkit.so/tools/safe-zones/instagram),
[DREM, 2025 tourism](https://estatistica.madeira.gov.pt/en/drem/cooperacaoestatistica/196-press-release/tourism-press-release/5867-09-07-2026-drem-disponibiliza-os-resultados-definitivos-das-estatisticas-do-turismo-para-2025-e-atualiza-a-respetiva-serie-retrospetiva-1976-2026.html),
[Strava Flyover in 2023](https://dcrainmaker.com/2023/11/launches-activity-flyover.html),
[Relive audit](https://marlvel.ai/api/llm/apps/health-fitness/relive-hike-ride-memories) (summary only),
[komoot](https://www.komoot.com/gpx-video-preview).

*Sections 1 to 9 are the first run, kept as it was written.*

## 1. What the feature is

There are two separate films, one behind the other:

1. **The timelapse.** Passport, *Viagem*, ▶, then *Este dia* or *Toda a viagem*. It plays on Google's
   map and cannot be saved (Google's terms). `ReplayScreen.tsx`.
2. **The video you keep.** *Fazer o vídeo*, in plain text at the top right of the timelapse. A 3D
   island drawn by MapLibre GL JS in a WebView, encoded on the phone, saved to the gallery.
   `VideoScreen.tsx`, `videoJob.ts`, `modules/video-export`. Android only. Design: D-119.

## 2. How it was tested

- The lead's P30 (Android 10, WebView 159), version 1.0.4 (code 21), a field build. Real data: the
  open trip that began on 24 September.
- The whole-trip timelapse and video preview were recorded from the screen. The whole trip was **not
  exported again**, because saving would have overwritten the video kept on 17 December.
- One day (23 November) was exported in full and the file inspected.
- Every day of the trip was run through the app's own matching, masking and camera code on a copy of
  the database, to measure how big its road appears.
- The 224 tests in `app/src/souvenir` pass.
- Other apps: from summaries of their help and store pages returned by web search. The apps were not used.

## 3. Measured

| Check | Result |
|---|---|
| Video preview ready, whole trip | under 5 s after the tap (polled about every 2 to 3 s) |
| Export, one day | 900 frames in 29.0 s, including 8 s with the app in the background |
| File | 1080 x 1920, 60 fps, 15.0 s, 13.6 MB, H.264, no sound |
| Black frames | none |
| Stutter in the file | none found. The small jumps every 0.3 s are the km counter changing |
| Timelapse, whole trip | 893 frames in about 30 s, 9.9% janky, 99th percentile 28 ms (field build, so indicative only) |
| Going to the home screen during an export | the export carried on and finished |

### How big the road is in a day's video

The trip has 26 days with roads in the viewer. The measuring script found 25: 24 that make a video and
one that is refused. The missing day was not traced. For each video, this is the largest share of the frame's width (or
height, if greater) the day's roads reach while they are drawn:

| Share of the frame | Days |
|---|---|
| Under 20% | 8 |
| 20 to 35% | 9 |
| 40 to 50% | 3 |
| Over 90% | 4 |

**The median is 30%, and 17 of 24 days stay at or under 35%.** The shortest day reaches 2%. The method
ignores the camera's tilt; it gave 29% for 23 November and the exported file shows about 28%.

So the video works for days that cross the island, 4 of 24 here. The lead lives in Madeira; a
tourist's days may be longer, and nobody has measured one.

## 4. What is good

- **The look.** Relief, mist opened by the road, and a glowing line. It does not look like a template.
- **The idea is the product.** "Where I have been" is exactly what the picture says.
- **Speed and stability**, as measured above.
- **Privacy.** 300 m is hidden round where each day began and ended and where the trip slept, in the
  road, the mist, the stamps and the names. It is on by default and tested.
- **No fake numbers.** The percentage is distinct road length over the island's roads, rounded down.
- **It is free, with a small mark.** Relive and Strava keep more behind a subscription (section 7).

## 5. Bugs

**B1, B2 and B3 fixed the same day (T-373)**, after version 21 was uploaded. B4 is open.

### B1. The days figure is wrong (high)
The video says "90 dias" in the opening and on the last card. The passport and the viewer say 26.

- Cause: `videoJob.ts:209` counts calendar days from the trip's start to now.
- **This was already fixed and then lost.** Commits 737de69 and 2a844f0 (16 December) used the viewer's
  own count. Reverting T-368 (e30078a) removed them, and T-369 was built on the old code.
- **It is in version 21**, now in review at Google.
- It grows every day a trip stays open, so it is worst for residents and long stays.
- Fix: bring back `dayCount` from the viewer, plus a test that a trip with gaps counts only days out.

### B2. A hidden day gives a false message (medium)
On 1 December the viewer shows 1.9 km of road. ▶ then says *"Ainda não há nada para ver. Quando saíres
com a aplicação, a tua viagem aparece aqui."* The person did go out with the app.

- Real reason: all of that day's road is within 300 m of places the app hides.
- Cause: `getSouvenirComposition` returns no refusal code when masking leaves no road, so
  `ReplayScreen` falls back to "nothing to watch". The video's own code already returns `ends`.
- The correct sentence exists in three languages (`share.refusal.ends`), though it says "this trip"
  and would need a wording for a day.

### B3. Nothing keeps the screen on during an export (medium, not reproduced)
There is no keep-screen-on flag in the app, and none was set while exporting. A whole-trip export took
38.6 s on 17 December (T-369). A phone set to turn off after 30 s could go dark midway. What happens
then was not tested: going to the home screen was survived, but a locked screen is a different case.
Android's own answer is a flag set on the screen while it works.

### B4. An unsupported phone gets "try again" (low, from the code)
The export needs `VideoEncoder`, which arrived in WebView 94. On an older WebView, or where the encoder
refuses this size, the preview would play, and saving would fail with *"Tenta outra vez"*. It would
never work. Check before offering the button, and say what is missing.

## 6. Design problems

### P1. The camera always holds the whole island
This is what makes most days weak. `orbitCamera` picks the zoom that keeps the whole island in frame,
and allows only 0.7 of a level closer (`MAX_CLOSER`). It was a deliberate choice (D-119, 17 December):
framed on the trip alone, the island's middle and its mist rose behind the words. The cure costs every
short day its subject. D-119 itself still lists the levada walk, "a short bright line on a clouded
island", as open for the lead.

**There is room to come closer.** To fill 80% of the width, the typical day needs 1 to 3 more zoom
levels. The camera now peaks near zoom 9.5, the satellite ground goes to 13 and the relief to 12. The
base map stops at 11 and the mist is a coarse texture, so how it looks close up must be judged on a
contact sheet first. The shortest day (4.7 levels) should not be chased all the way.

### P2. The weak film comes first
▶ opens the flat map. In the whole-trip timelapse the island fills a narrow band, the sea fills most of
the screen, and Funchal becomes a solid red area. No stamp, date or place appears until the last card.
The good video is one text link further on, so some people will never see it.

### P3. The ending is crowded
- "Feito com Bruma" and two lines of credits sit right under the island, touching its south coast.
- Two stamps out of 32 stand at the foot. The design asks for two, but nothing says why these.
- The triangular stamp reaches the left edge and its glow is cut.
- In the percentage scene the island is at its smallest and turned nearly upside down, just when the
  number asks to be compared with it.

### P4. One film for everyone
No choice of title, stamps or length, and no sound. 26 days and one short drive both get 15 seconds,
and only a few of 32 stamps land on screen. Removing the old choices was the lead's decision (D-119).
Leaving a stamp out was promised for later there.

### P5. The store text
`store/listing/pt.txt` and `en.txt` (line 29) mention the timelapse but never a video you can save, and
still offer to "share a picture" of a trip, removed on 23 November (T-327). The live Play page was not
checked.

## 7. Beside comparable apps

| | Bruma | Relive | Strava Flyover | Polarsteps Trip Reel |
|---|---|---|---|---|
| Price | Free | One video per activity free; Plus to edit | Subscribers only | No paid tier mentioned in what was read |
| Subject | The whole island | The route, camera following it | The route in 3D | The person's photos and clips |
| Length | 15 s, fixed | About 1 min in the free version | Not found | Up to 60 s automatic, 3 min 15 s edited |
| Photos | No | Yes, more with Plus | Not found | Yes, at least 10 needed |
| Music | No | Plus | Not found | Not found |
| Works offline, no account | Yes | Not checked | Not checked | Not checked |

What this suggests:

- **Bruma is alone in showing a whole island being uncovered.** That is worth protecting.
- **Relive's camera follows the route.** For a single day that is the familiar form, and it supports P1.
- **Photos are the biggest thing the others have.** They bring permissions, privacy and a lot of work.
  Not now, and not without the lead's decision.
- **Fifteen seconds is short beside them**, but fits a Reel. Not a problem to solve first.

## 8. What nobody knows yet

- **Any other phone.** All of this is one P30. Export speed, colours and encoder support vary.
- **iPhone.** The export module is Android only.
- **Whether people want it.** At 0 to 5 installs a week there is no usage to read. A better video will
  not fix that by itself: distribution is still the larger problem (`bruma-score-2026-12-15.md`).
- **How it looks after Instagram or WhatsApp recompresses it.** Not tested.

## 9. Recommended order

1. **B1, the days figure.** Small, already written once, and wrong in public.
2. **B2 and B3**, the false message and the screen. Small.
3. **P1, a closer camera for days.** The change that matters most. Contact sheet first, using a short
   day, a levada, a south-coast day and one that crosses the island. Keep the whole-island camera for
   whole trips and for days that already fill the frame. It amends D-119, so it is the lead's decision.
4. **P2, ▶ opens the good video.** After step 3, or short days get worse, not better. Retiring the
   timelapse reverses a lead's decision (7 October, "keep the animated film"), so ask first.
5. **P3 and P5**, the last card and the store text.
6. **B4**, when a second phone is available to test on.

**Do not** polish the whole-trip video further, add music, or start on photos before steps 1 to 4.

## Sources

- Relive: [Plus features](https://support.relive.com/kb/guide/en/relive-plus-features-UIlU1Mrusl/Steps/315874),
  [App Store page](https://apps.apple.com/app/id1201703657)
- Strava: [Flyover help](https://support.strava.com/en-us/articles/15401641-flyover)
- Polarsteps: [What are Trip Reels](https://support.polarsteps.com/hc/en-us/articles/29738453390866-What-are-Trip-Reels)
- Encoder support: [MDN compatibility data, VideoEncoder](https://github.com/mdn/browser-compat-data/blob/main/api/VideoEncoder.json)
- Screen: [Android, Keep the screen on](https://developer.android.com/develop/background-work/background-tasks/awake/screen-on)
- In this repository: D-099, D-119, T-327, T-368, T-369, T-370
