# Bruma: the timelapse and the trip video, reviewed 2026-12-22

**Verdict: 6 / 10 overall.** The saved video of a whole trip is very good. The video of one day,
which most of the lead's days would get, is weak. The timelapse people meet first, inside the app,
is the weakest part.

| Part | Score | In one line |
|---|---|---|
| Whole trip, saved video | 8.5 | Distinctive, smooth, worth posting |
| One day, saved video | 4 | The road is a small mark on a cloudy island |
| In-app timelapse (▶) | 3.5 | A flat map, mostly empty sea |
| Engineering | 8 | Fast, stable, private; a few gaps |

The scores are one reviewer's judgement, not a measurement. Everything under "Measured" was measured.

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
