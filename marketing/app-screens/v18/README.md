# App screens from version 18 (1.0.1), recorded 7 Dec 2026

The app as it is in the version uploaded to Play on 7 Dec, for marketing that shows the app
(`../../BRAND.md` §8, "What we show"). They replace the stale captures in
`tools/out/demo-db/shots/` (22 Nov: a dark red trace on an old build, a 43/81 badge, Google's
place pins that T-348 removed).

**How they were made.** Built from `f3fa5a2` (version 18's source) as an x86_64 release in a
separate worktree, so T-351's newer lit roads, which are only in a field build, are not in them.
Installed on the `madeira` emulator (Android 14, 1080 x 2340, 480 dpi, Portuguese) with the demo
month from `tools/make-demo-db.mjs` (11 modelled days, nobody's movements, D-016), Android's demo
status bar (9:41, full signal and battery, no notifications). The clips come from
`tools/record-demo-reel.sh`; the timelapse was recorded again at 60 s because the emulator spends
its first 15 s loading.

| File | What | Notes |
| --- | --- | --- |
| `1-map-island.png` | the map, whole island lit | badge shows 47/84 |
| `2-map-close.png` | the map zoomed on Funchal and the centre | |
| `3-passport.png` | the passport | 47 / 84, 200 km, 11 days |
| `4-stamp.png` | a stamp opened: Pico do Areeiro | its medal line shows "4 de 12" |
| `5-viewer.png` | the trip viewer, day 11 of 11 | |
| `map.mp4` | 10 s: the island, two zooms in, a pan | |
| `passport.mp4` | 18 s: the passport opens, a row scrolls, the page scrolls | |
| `stamp.mp4` | 3.4 s: a stamp opens | |
| `film.mp4` | 23 s: the trip timelapse | the useful part is about 2 to 18 s |

**What to know before using them:**

- **Counts show** (47/84, "7 de 20", "4 de 12"). They are the app's own screens and cannot avoid
  it; D-114 keeps counts out of *our* words, not out of a true recording. Crop them out where a
  post does not need them.
- **The lit roads are burnt orange, `#B33A0A`**, on the light map, the only map users can see
  (the dark map is switched off, `mapStylePreference.ts`). The bright `#FF9A3C`
  is the share picture's line and the dark map's, not this one, and is no longer a brand colour
  (BRAND.md §7, 16 Dec).
- **Choppy motion.** The emulator records at a low, variable frame rate (the map clip is about
  6 frames a second). Fine for stills and short cuts; slow, smooth moves of the app need a real
  phone with the demo data, and the P30 holds real trips, so not that one.
- Always label a post that uses them: *Gravação do ecrã com dados de demonstração. / Screen
  recording, demo data.*
- Version 18 has *Fazer o vídeo* on the timelapse screen; it no longer needs painting out.

The APK is kept at `tools/out/demo-v18/bruma-v18-x86_64.apk` (not in git), the demo database at
`tools/out/demo-v18/demo.db`.

## `week/`: the map after each day of a demo week (8 Dec 2026)

`day1.png` to `day7.png`: the app's map, whole island, after the first one to seven days of a
modelled week (`DEMO_WEEK=k node tools/make-demo-db.mjs`, seven days in a row ending 8 Dec, one
running trip, nobody's movements). Each is a screenshot after the app had matched the fixes itself,
captured by `bash tools/capture-demo-week.sh` on the same emulator and build as above, as root
(the emulator's Google APIs image allows it; never the P30). Day 1 is a 3 km drive in Funchal and
barely shows at this zoom, on purpose. The app frames the island up to 36 px differently between
launches and Google moves its labels a little: `render-brand-reels.py` aligns them and fades in
only each day's new road. Badge (40/84) and "km hoje" are cropped out by the Reel.
