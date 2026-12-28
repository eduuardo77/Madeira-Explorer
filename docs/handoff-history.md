# Handoff history, 2026-08 to 2026-12-11

**Archived 2026-12-15.** This was `HANDOFF.md` until it reached 99 KB, which every new session
was told to read in full. The short current state is `HANDOFF.md` again; this is the dated log
behind it. **Grep it, never read it whole:** `grep -n "T-312" docs/handoff-history.md`.
Sections are newest first within the top block, then older blocks below.

---

# Session Handoff

**For:** a session picking this project up cold. **Updated:** 2026-10-18 (after the second
carried day; the section just below is the latest state).
Older sections further down are dated and partly superseded; trust the newest one.
**Mode: EXECUTION.** Don't open research threads or propose decisions unless something is
genuinely blocked. Grep the reference docs; do not read them whole.

## ⚠⚠⚠ 2026-10-18: START HERE, after the second carried day

- **9 Dec: T-361, the trophy's Partilhar is back** (the lead), with the T-359 caption. Seen on the
  P30 as a field build of 8768a9b: picture and caption reach Gmail. **T-362:** the picture now ends in
  BRUMA (field build of dc9e4e5 on the P30). Neither is in version 19; next store build.
- **9 Dec: T-359, a shared video carries a link to get the app** (*Feito com o Bruma:
  https://bruma.lol*, plain at the lead's request since ed8303b; through our own native share
  since expo-sharing sends no text). In version 19 (rebuilt from 19c64b0), uploaded by the lead 9 Dec, awaiting review. Caption seen in the P30's share sheet (11:07, an APK mixed by two sessions building in
  `app/android` at once: never do that).
  The picture share is wired too but hidden since T-327. Not in Play.
- **9 Dec: version 19 (1.0.2) built** (T-360) from 19c64b0, `bruma-1.0.2-vc19.aab`, SHA-256
  `d63fc0c2…3c5981af`, R8, upload key; carries T-354 to T-356, T-358, T-359 (plain bruma.lol
  caption), the rating ask from the second stamp. Notes `store/release-notes/vc19.txt`. Smoke
  passes on the P30 (field build). **Live on Google Play 9 Dec** (approved, the lead).
- **11 Dec: version 20 (1.0.3) AAB built** (T-365) from 2eab596, `bruma-1.0.3-vc20.aab`,
  SHA-256 `7c1faff7…e004549e7`; carries the list below plus T-363/T-364 (stamp animation,
  splash, stamp page, frost). Smoke passes on the P30 (rerun on the lead's restored data after
  a clash with a reel recording on demo data). Awaits the lead's upload. Notes `store/release-notes/vc20.txt`.
- **(Was:) Next: version 20, after the lead's next drive** (the lead, 9 Dec: "Yes, after the drive").
  Carries T-313 (minor roads dearer by car), T-314/D-117, T-322 (fort cut), T-328, T-331, T-361,
  T-362. Before building: compare that drive's P30 against the iPhone (`compare-sensorlogger.mjs`).
- **8 Dec: T-358, trip totals in one tap (D-116).** Over the map once per ended trip: km lit,
  stamps by kind, days, month, app version, never the route. Inbox `server/stats-inbox/` (Cloudflare
  Worker + D1). Deployed 8 Dec and switched on in `app/src/statsInbox.ts`; Data safety updated and sent 8 Dec; left:
  a store build. Privacy policy rewritten (no more "no server"). **9 Dec: card seen on the
  emulator** (asks, declines, never asks again); on the P30 as a field build of 13ba0ac, but the
  P30 never shows it: its trip 31 is still open and the card asks only about ended trips.
- **8 Dec morning: T-356 on the P30 as a field build** (the matcher's hops drawn as short links;
  lit pieces touching nothing 19 to 5, iPhone days unchanged; a walking join was tried and
  rejected for lighting the street beside the one walked). Not in Play.
- **7 Dec night: T-355 on the P30 as a field build** (lit roads painted into map tiles on the
  phone, with a white edge and dashed tunnels; zoom 52 to 56 fps, about one stall in three runs,
  against T-354's ~49 with 2 per run). Not in Play. Second build the same night after the lead's
  three flaws: faster tiles, thinner zoomed out; lone pieces traced to the matcher (T-355 notes).
- **7 Dec evening: T-354 on the P30 as a field build** (lit roads as one polyline, zoom 45.6 to
  about 48.6 fps, fewer stalls; T-353 found the map's cost is the number of polylines). T-351 is
  unwired. Not in Play.
- **7 Dec, 16:44: T-351 on the P30 as a field build** (tunnels dashed again, a white edge under
  the lit roads; backup `p30-2026-12-07-before-t351`). Looks right, but the island view pans at
  19 fps against 57 (TASKS T-351 has every variant measured). Not for Play until a zoom floor
  keeps the dashes and edge off the island view. Research: `docs/archive/lit-roads-look-research-2026-12-07.md`.
- **7 Dec: version 18 (1.0.1) built** (T-350) from afc6c3f, `bruma-1.0.1-vc18.aab`, SHA-256
  `6e0ed133…4bef40`, R8, upload key; carries T-337 to T-349. Smoke passes on the P30 (field build,
  backup `p30-2026-12-07-before-vc18`). Notes `store/release-notes/vc18.txt`. **Uploaded by the lead 7 Dec.**
- **6 Dec, 17:05: T-349 on the P30 too** (padlock on the map's count, names under the passport
  line, the trip viewer's day track, a shorter locked medal line). Version 18 should carry
  T-343 to T-349; the lead chose polish first, the build later.
- **6 Dec, 16:50: T-348 on the P30 as a field build**, not in Play:
  Google's place pins off on every map (D-102 amended by the lead, `'none'`), and a locked stamp's
  card leads with the gold unlock button. Check-up the same day: smoke passes, 1,392 tests, no
  crash; the remaining polish list is in the session's reply and `docs/archive/polish-review-2026-12-05.md`.
- **5 Dec: version 17 (1.0.0) LIVE on Play, built with R8 for good** (T-333): R8 now lives in `app.json`, so a prebuild
  keeps it. `bruma-1.0.0-vc17.aab` (version name 1.0.0 from now), SHA-256 `81bfadfa…a7af9a`, from ae10050,
  smoke passes on the P30.
  On internal testing Play reads it *Alta*, obfuscation 90%: the February warning is answered. Left:
  production, then a week of crash reports. The
  prebuild also put the A2 icon back; `android/` had held a stray one, shipped in 16.
- **4 Dec: R8 under test for Play's February deadline** (T-333, *Requer atenção* in the Console:
  obfuscation 1%). The P30 runs an **R8 field build** of version 16 plus the video name fix, for
  the lead's trips from 5 Dec (field log, *Next test*). Since 5 Dec 12:36 also T-335 (expo-location
  no longer turns availability messages into fixes). R8 is switched on by `-P` flags on the
  command line, **not in `app.json`**, so a rebuild of 16 stays as it was; its two keep rules sit
  in the generated `app/android/app/proguard-rules.pro`, and **a prebuild drops them**: move both
  into `expo-build-properties` before any R8 build after a prebuild. ⚠ The P30's last real trip
  was 24 Nov, so the next one is also version 16's first outing: if it fails, install a field
  build without the flags before blaming R8.
- **4 Dec: version 16 built** (T-334) from e5edce8, `bruma-0.1.0-vc16.aab`, SHA-256
  `f0de8f0e…2bb3a6`, upload key, permissions unchanged from 15. Carries the video (T-329), the
  tutorial, the rating ask, the five beaches. Notes `store/release-notes/vc16.txt`. Smoke test
  passes on the P30 (field build, same JavaScript, backup `p30-2026-12-04-before-vc16`). Left: the
  lead uploads it.
- **2 Dec: the marketing push began**, nine days after Play launch (0 installs in November).
  Instagram @bruma.madeira is live with posts and Highlights; the record, rules (no counts,
  D-114) and open items are in `marketing/README.md`, the current plan in `marketing/archive/plan-30-dias-2026-12-11.md` (the old calendar is archived in `marketing/archive/feed-plan.md`).
  Reel 5 records the app on the emulator (`tools/record-demo-reel.sh`), never the P30.
  TikTok @bruma.madeira has its first video, photo and bio. Eight trend videos from the lead's
  own photos are in `marketing/trends/`; a scheduled task on the lead's PC (Sundays 18:00,
  `marketing/trends/weekly.md`) readies three a week from `trends/queue.md` and never posts.
  New photos and clips go in `marketing/photos/` (kept out of git: they carry GPS).
- **1 Dec, a day of polish, all field builds on the P30, none in Play:** video colours fixed (T-329,
  range probe); the buy button's hanging dot (T-307); a first-run tutorial (T-320, D-113), seen on
  a fresh emulator install and on the P30; the battery card's broken badge; the walk's items 1 to 8
  (T-332). Open for the lead: 11 stamp short names (T-331, `docs/archive/stamp-band-names-draft.md`), the
  *Ver tudo* order (kept, D-058). The P30 is **not battery-exempt**; automatic recording was turned
  on at 09:46 while the app sat on its prompt, and the lead keeps it on.
- **24 Nov, evening out, the first trip of T-315 and T-321** (field log): **94.1% of the route
  within 10 m**, by car 97.4%, on foot 63.1%; every stop slept, false *in vehicle* labels indoors
  raised nothing, no departure dropped to walking; a quiet night. No new fault. Backup
  `p30-2026-11-25-after-trip`.
- **25 Nov, 10:55: T-329, the video you keep, built into Bruma** (D-112), on the P30 as a field
  build (e05d943, backup `p30-2026-11-25-before-t329-video`): the film's *Fazer o vídeo* opens a
  preview with *Informação* and *Câmara*, *Guardar na Galeria* makes it (trip 31: 79 s, 21 MB),
  a second save of the same trip replaces the first, *Partilhar* works. New native module
  `modules/video-export` (MapLibre): **the APK grew 43.8 to 76.9 MB**. Not in the Play build;
  T-328 (privacy policy) has to change with it. The spike app was removed from the P30.
  **17:10: tiles cut to zoom 11** (a671071, on the P30): APK 76.9 to 63.4 MB, the video unchanged
  (52.5 dB PSNR against the full-tiles one).
  **17:26: polish** (0270d4d, on the P30): the day's road no longer cropped, opening and close move,
  fresh road glows, all roads light up at the close. Awaits the lead's eye.
  **19:36: faster** (7f728f7, on the P30): preview 50 to 60 fps, screen opens in ~2.4 s, saving 41 s (was 90).
  **19:50: a day's video too** (c8ba394, on the P30), and the video ready 0.5 s after the tap once the film has stopped.
  **20:10: names over the roads, opening on the whole island** (d779d29, on the P30).
  **20:55: *Inclinada*, a tilted camera** (2434cec, on the P30), a third choice to compare.
  **21:20: *Viagem* opens in ~0.7 s** (970724a, on the P30; was 1.0 to 1.4 s): last view remembered, read ahead
  from the passport, matched again only when needed. 3D terrain: not in MapLibre Android; needs a GL JS renderer.
  **21:35: the video on a 3D map** (lead: "rebuild for 3d", "oriented North"): MapLibre GL JS in a WebView
  (`modules/video-export/.../assets/video3d/`), relief x1.8, north up, pitch 50/60, encoded by WebCodecs; MapLibre
  Android removed, APK 63.4 to 50.1 MB, saving 28 s. On the P30. Colours fixed 1 Dec (a range probe squeezes
  the frames when the encoder stretches them; sea 144,215,233 vs the map's 145,216,238), on the P30. Close camera's
  lowered centre (LOWER) built, not yet seen.
- **24 Nov, 11:30: T-329, the film as a video, sketched.** Google's terms forbid map images
  leaving the app (`snapshot()` docs, Maps Platform 3.2.3 a), so an exported video is drawn on
  Bruma's own OSM island. Three looks on the real trip in `tools/out/video-options.html`
  (`tools/preview-video-options.mjs`); awaits the lead's pick. Nothing in `app/` changed.
- **23 Nov, late: T-326, a rare ask for a Play rating** (D-111, Provisional). Google's own in-app
  review sheet as a free stamp's celebration closes, from the third stamp, 3 days after install,
  120 days apart, 3 times ever; a *Rate Bruma* row in Settings. New native dependency
  (`expo-store-review`), so it needs a store build: **not in version 15**. Licences regenerated.
  Unseen: the sheet shows only on a copy installed from Play.
- **24 Nov, 09:45: T-327, the trip viewer's Partilhar removed** (the lead's call, D-099 amended):
  *Horas* in its place, top right, seen on the P30 (field build from cac4f3d, `install -r`, backup
  `p30-2026-11-24-before-t327`). **10:00: the passport's Partilhar removed too** (2d6401e, on the
  P30, backup `p30-2026-11-24-before-t327b`); the trophy share hidden too
  (`SHOW_SHARE`, 539c969,
  on the P30 10:14, backup `p30-2026-11-24-before-t327c`), so the app shows no share. ⚠ The privacy policy
  still describes a map picture; held by the lead, **T-328**. Not in the Play build.
- **23 Nov, 19:07: version 15 REBUILT from d096712** with the Settings footnote fix (ebdc340, the
  only app change since 8d10129): `bruma-0.1.0-vc15.aab`, SHA-256 `797a6e76…e812f9`, upload key,
  smoke passes on the P30. The 8d10129 bundle is now `…-vc15-OLD-footnote-do-not-upload.aab`.
  Listing text to paste: `store/listing/{en,pt,de}.txt`; notes `store/release-notes/vc15.txt`.
- **23 Nov, evening: version 15 built** (T-324), `bruma-0.1.0-vc15.aab` from 8d10129, smoke
  test passes as a public build; on the P30 as a field build with the same JavaScript (backup
  `p30-2026-11-23-before-vc15`). Left: the lead uploads it. ⚠ Never upload
  `bruma-0.1.0-vc15-DIRTY-do-not-upload.aab`. ⚠ **Other sessions edit this working tree:
  build from a tree with nothing uncommitted under `app/` and `content/`, and check that
  nothing changed during the build.**
- **23 Nov: Bruma is live in production on Google Play** (approved, the lead's word). A recorder
  change is now a store update. **Same afternoon, a short trip** (field log): 95.8% within 10 m
  where the iPhone recorded; ❌ **T-321**, a stale *still* label dropped driving to walking at a
  departure, about 3 km dark. **Fixed the same evening** (narrow rule: only a move made wholly
  under *still* keeps driving; arrivals lower as before), replay fixture, 1,318 tests, on the
  P30 as a field build. Not in the Play build; to see on a trip.
- **23 Nov, evening: the passport's new top and its island (T-325),** the lead's choice after
  sketch rounds in `tools/preview-passport-cover-*.mjs` and `tools/preview-island-*.mjs`. The
  number and the trip side by side, a round play button, a five-piece progress bar; the island
  beside the title opens inside the page over every trip's lit roads, with a bubble per place
  (it does what the stamp in its row does), lists for close places, zoom, category chips, and
  what is new since last opened. On the P30 (field build, versionCode 15, backup
  `p30-2026-11-23-before-t323`), checked there: header, island, bubble, Funchal list, zoom,
  filter, the bubble opening a card. 1,319 tests. Not in the Play build.
- **23 Nov: launch price (D-110, T-318).** €2.99 in Play Console until 28 Feb 2027, raise to €5.99
  on 1 March by hand. The unlock sheet says *Launch price until 28 February. Then it doubles.*
  (content `launchPriceUntil`), never "50% off" (nobody has paid €5.99). Restore left the sheet
  for Settings. **The sheet is now one full screen, swiped (T-319)**: your stamps, your island, your medals, founder; a gold button under them. On the P30 (backup `p30-2026-11-23-before-t318`). 1,298 tests.
- **22 Nov, 23:01: T-316, lit roads were black on Google's LEGACY map renderer** (the emulator,
  so every site screenshot since 26 Oct): T-278's spans carry no colour there. Now drawn in plain
  colour split at the gaps on LEGACY; on the P30 (LATEST, path unchanged), backup
  `p30-2026-11-22-before-t316`. Store screenshots: split block style 1, five panels (privacy
  panel held back), sketches in `tools/out/screenshot-styles/`; recapture still to do.
- **22 Nov, day west** (field log): 89.5% within 10 m, 2.1%/h, T-312 held at every stop. ❌
  **T-315:** a still check slept the phone as the car left Câmara de Lobos (1.2 km dark): it never
  sees labels from the transitions batch. **Fixed the same evening, on the P30 since 19:30**: the
  check reads the newest stored label and the fixes stored while it waited. 1,291 tests.
- **22 Nov, 10:49: silence no longer ends a trip** (T-314 choice B, D-088 amended), on the P30
  (backup `p30-2026-11-22-before-t314`). Still open: C, everything adding up across trips.
- **22 Nov, 10:25: T-313 built and on the P30** (field build, backup
  `p30-2026-11-22-before-t313`). Two chains minutes apart are joined along the road when every
  fix between them stays within 150 m of it; `MATCHER_VERSION` 6. The P30 rematched its trip
  and 21 Nov above Monte is one line, 12:43 to 13:43. 17 iPhone drives unchanged but that one.
  1,287 tests. Not in version 14. Open for the lead: T-314, when a trip ends.
- **22 Nov, 10:14: T-312 fixed and on the P30** (field build, versionCode still 14, backup
  `p30-2026-11-22-before-t312`). A stop is woken only by fixes from after it; a raise to
  driving on one *in vehicle* label is rechecked five minutes on. Waiting for a second label
  was rejected: it lost 1 to 1.8 km at real departures. Replayed on 21 Nov's stops; not yet
  seen on a trip. 1,285 tests. Not in the Play build (version 14 is in review).
- **22 Nov: cinema at Forum Madeira and the night after** (field log): 90.4% there, 91.6% back
  within 10 m; the 3 h film stayed stationary; **a quiet night** (2 fixes, 01:07 to 09:57).
  T-312 twice more (a false *in vehicle* in the centre, home raised to walking for 30 min); the
  home case lowers itself within 10 to 30 min, not a night. Backup `p30-2026-11-22-after-cinema`.
- **21 Nov, evening:** trip 31 had ended by three quiet days (D-088) and the lead thought their
  data lost; **trip 33 folded back into 31 on the P30** (backup `p30-2026-11-21-before-merge`),
  26/81 again. Open for the lead: T-314 (`docs/archive/trip-ending-question.md`) and T-313, a road left
  dark by a GPS bad patch (`docs/archive/research-broken-line-2026-11-21.md`, prototype on branch
  `t313-corridor-prototype`).
- **21 Nov, afternoon: sightseeing day on version 14, automatic** (field log): **87.9% of the
  route within 10 m**, by car 90.4%, on foot 51.5%; 6 stamps with the app closed; recording
  survived the morning's revoke and regrant. ❌ **T-312:** stops woken back to driving, three
  times by the stop's own fixes (home too: fine GPS every 15 s at 17:51), and a 53 min stop by
  single *in vehicle* labels. Not fixed (no app changes, the lead's word). Backup
  `p30-2026-11-21-after-trip`.
- **21 Nov: Play rejected version 13 for production** (prominent disclosure, T-311): Android's
  first location dialog came before any card naming background collection. Fixed in version 14
  (versionCode bumped), seen on the P30 and the Android 14 emulator; also a map that would not
  start with location refused and a trip stored. Founder window set to 2026-11-21 (launch day,
  the lead's word). AAB `bruma-0.1.0-vc14.aab` built, smoke test passes as a public build. Left:
  a new video (`docs/play-background-location.md`), upload, resubmit. The P30's trip 31 (all 26
  stamps) ended by inactivity at 06:03 the same day, silent since 12 Nov; trip 33 is on show.
- **2 Nov, morning: car through Funchal and back, 34 km, automatic** (field log). **97.5% of the
  route within 10 m**, the best car figure yet. ✅ **T-308 seen working:** the drive home ended
  stationary by a still check with positions. ❌ **T-309:** the night before, Wi-Fi positions
  110 m apart raised walking at home for 2 h 10 with the phone still. **Fixed the same day**
  (`3588f5b`, a move must clear both fixes' accuracy), on the P30 since 12:33, backup
  `p30-2026-11-02-before-t309`; stationary after. To see: a quiet night, a walk from home. 1,274 tests.
- **1 Nov, evening: car to Reis Magos with two stops, the new recorder's first real run**
  (field log). 90.5% of the route within 10 m, by car 94.1%. ✅ T-295's alarm ran both stops'
  still checks and both slept. ❌ **T-308:** the check at home stayed on *driving* because its two
  positions were 4 min 53 s apart, under the 5 min it wants; the P30 was on fine GPS every 15 s
  at 19:43. **Fixed the same evening** (`f87a19b`, the span runs from the wake), on the P30 since
  19:53, backup `p30-2026-11-01-before-t308`; a real stop with it still to see. Minor: a late batch 4 min 40 s old raised a stop to walking; a 600 m hop
  labelled *still* not lit.
- **31 Oct, afternoon: Phase 0 of `docs/archive/fix-plan-2026-10-30.md` (the lead approved the plan and
  answered Q1 to Q4).** **T-297 (A2):** with no location at all the map's banner asks for location
  while in use, not *Permitir sempre*; refused twice, its tap and the main button open the app's
  settings page (D-095 amended). **T-298 (A1): version 12 built** from `b84d14e`,
  `Madeira-fieldwork/apks/bruma-0.1.0-vc12.aab` (upload key, versionCode 12, `debuggable` false);
  smoke test passes on the emulator, and the all-refused first run is clean there, cold relaunch
  included. The smoke test found the back arrow of Settings, Privacy and Licences half under a
  64 dp status bar; fixed in 12, present in 11. **Waiting on the lead: upload 12 (B4,
  `docs/archive/closed-testing.md` §3).** The P30 was not touched. Next: Phase 1 (A4, A3, ...) on the
  lead's word.
- **31 Oct, Phase 1 begun. A4 (T-299): the zoom does not stall; the 30 Oct 182 ms was the
  probe** counting each stroke's start (double tap, pause, drag) as a stall. Marked per-stroke
  probe and `map-frames.mjs --zoom`; four marked runs on the P30, no stall over 100 ms, worst
  82.8 to 99.2 ms. A5 dropped. Zoom fps 41 to 49, a little under 27 Oct's 46 to 53: watch it.
- **31 Oct, A3 (T-300): the recorder's profile switching is tested.** Its logic moved unchanged to
  `recording/recorderCore.ts` (deps passed in), with a replay harness (`recorderReplay.ts`) and
  fixtures from the P30's batches (2° west, `tools/extract-recorder-fixture.mjs`, from copies).
  Seven fixes reverted one at a time, each caught. On the emulator all three paths run through the
  new wiring; the still check's alarm is inexact on Android 12+ (8 min 46 s there). 1,257 tests.
  ⚠ Read backups from copies: SQLite rewrites `-shm` even read only.
- **31 Oct, evening: Phase 1's desk work done** (`docs/archive/fix-plan-2026-10-30.md`). A7 (T-301) the gold
  badge is drawn, a tap opens the passport; A8 (T-302) *Desbloquear o passaporte · 5,99 €*, offline
  *É preciso internet para comprar* (unproven on a phone: which Play code an offline phone gets);
  A6 (T-303) faint pins from zoom 13, a tap opens the card; A11 (T-304) the map opens on the whole
  island, centred; A9 (T-305, Provisional) locked stamps frosted with a padlock, as the pop-up;
  A10 (T-306) was already there. All seen on the emulator, none on the P30. 1,270 tests.
  **Waiting on the lead:** the P30 install of all of it (back up first), then the pan probe with
  the pins on, the opening view, a locked stamp, and A3's recorder on the real phone; B4 (upload 12);
  vetoes on A9's frost hiding names and A6's zoom 13; PR28's difficulty.
- **31 Oct, 15:38: all of it on the P30** (field build from `19da54b`, `install -r`, backup
  `p30-2026-10-31-before-phase1`). Smoke test passes (after teaching it A7's longer passport
  label); A7, A8 (no price on a cable install), A9, A11 (whole island, centred) and A6 (pins at
  town zoom, a tap opens the card, pan 59.6 and 59.2 fps with pins, 59.0 without) seen. Recorder
  re-asserted, stationary, no background GPS, no error. ⚠ The phone has not moved since: the next
  trip is the new recorder code's first real run. ⚠ The P30's map exposes no pin to `uiautomator`.
  **The lead kept A9's frost and A6's zoom 13** (31 Oct). PR28: no official grade on visitmadeira,
  Calheta says *Experienced*; the lead chose to leave it blank (T-306).
  **T-307:** directions for the review's *light map, dark passport, purple paywall* drawn in
  `tools/out/consistency-options.html` and, closer to today, `consistency-options-2.html`. The lead
  picked **E** (D-097 amended: the sheet's buy button and ticks gold); not built yet.
- **31 Oct, car to Funchal and a walk with stops (automatic), iPhone alongside: 86.0% within 10 m,
  on foot 52.8%** (field log). ❌ **The still check's 5 min JavaScript timer never fired** (09:00,
  app not reopened), and `stillCheckRunning` stayed true, so every stop of the morning stayed on
  *driving* and the P30 was on fine GPS at home after. Probably the same freeze lost the motion
  wake's later looks and the first 4.4 km. One *in vehicle* label at 10:33 raised a walk to driving.
  **T-295 built the same day:** the waits are Android alarms (React Native runs no timers in the
  background outside a headless task); on the P30 since 12:01, its alarm seen running the task with
  the app in the background. A real stop on driving is still to see. Not data coverage: no SIM.
  **T-296:** the 10:33 label was wrong (the lead on foot on floor -1); one *in vehicle* guess no
  longer raises a walk, a second within 9 min does.
- **30 Oct evening, an in-depth evaluation: 11.9 / 20** on a new 16-KPI rubric (not comparable
  with 13.3): `docs/archive/bruma-score-and-plan-2026-10-30.md`. New: no place pins on the map for a new
  user (E1), zoom worst gap 182 ms (E2), the recorder's profile-switching glue has no tests (E3),
  the only real phone is Android 10 (E4). Nothing changed on the P30 or the emulator.
- **30 Oct, car to a shopping centre (parking on floor -3) with the iPhone:** 93.5% of the route
  within 10 m (field log). ⚠ Found the P30 on fine GPS at home: a relaunch dropped it to
  stationary (N15's rule) and the drive's last batch, delivered 37 min late, raised it again.
  **T-294 fixes that and a still check that fired 91 min late**; 1,217 tests. On the P30 since 19:34
  (field build, `install -r`, backup `p30-2026-10-30-before-t294`), stationary at home after. Open: seeing a drive home end stationary.
- **27 Oct, afternoon: the review's fixes, app changes allowed for these only.** Done so far:
  **N23 fixed** (T-287): the blue dot only with location granted; emulator refusal path clean.
  **N15 fixed** (T-288), on the P30 since 12:18 (field build, `install -r`, backups in
  `Madeira-fieldwork/backups/p30-2026-10-27-*`): restart on stationary without a fresh fix, no
  position while still counts as still, and a profile cache race fixed. At home now: no fine GPS.
  **N16 fixed** (T-289), large text in three languages on the emulator; N26's struck-out line
  not reproduced. **N25 fixed** (T-290), the film's closing frame clears the edges, on the P30.
  **Small fixes** (T-291): the pop-up's island count (carried), N19, N27, three of four, N28, N20, N18.
  **Later, N21 built (T-292, the lead's rule):** ending an outing that has run 3 minutes asks
  first; a second tap sooner still ends it. Seen on the emulator. Every change of the day is shown
  on one page: `tools/out/review-fixes-2026-10-27/index.html`.
  The P30 has all of it (field build, `install -r`, 13:28). 1,210 tests.
  ⚠ Version 11 on the testers' phones still crashes on refusal until a new build is uploaded.
  **16:10, after a 38 km drive with an outing (92.3% within 10 m, field log):** the P30 has T-292
  too (field build, `install -r`, backup `p30-2026-10-27-before-t292`); switching automatic on and
  the install both kept stationary, so N15's race is seen fixed on the P30. T-285 (1) and T-286's
  sleep are still open: no stop over 90 s.
  **Porto Santo at the foot (T-293, D-109 amended):** the card sits under *Medalhas*; before
  buying it says *1 carimbo grátis, os outros com o passaporte* in grey (N22). On the P30.
  **Open, the lead's:** the night at home of 27 to 28 Oct, read by a scheduled task at 08:30 on
  28 Oct (`bruma-p30-night-check`, read only); the gold badge at 31 × 26 dp; the film's empty top half; 12 of 90 stamp names cut
  on their bands.
- **27 Oct, extended testing and rechecks, revised to 13.3 / 20 (13.28):** ⚠ **N23, P0: refuse location in the first
  run and the app crashes on every launch** (`isMyLocationEnabled: true` unconditionally,
  `NativeMapScreen.tsx:1023`, since 28 Aug; Google's map throws `SecurityException`). Very likely
  in the testers' version 11. N24 (a silent stamp) and N17 (zoom gaps) **withdrawn on recheck**: the
  pop-up opens in its own window, which the text dumps cannot see. Also the
  film's last frame cuts the island (N25), a divider through *no subscription* at 160% (N26).
  §5 of the review. Not fixed.
- **Review, 27 Oct:** `docs/archive/bruma-score-and-plan-2026-10-27.md`, morning pass **13.6 / 20** (13.63,
  was 13.33). Up for closed testing running, the first run seen again (emulator, clean), German
  read, N12 and Porto Santo. ⚠ **N15, P1:** the P30 has asked for GPS every 5 s at home since the
  26 Oct 20:37 install: recording restarted on the stored *driving* profile, and T-286's still
  check ended *"stay, no position"* twice indoors (airplane mode), so nothing lowered it. Not
  fixed (no app changes); the lead decides. Also N16, German breaks at 130% text.
- **26 Oct, evening: an outing with automatic off** (T-285 check 1), car and 1 h 40 on foot in a
  shopping centre: 95.3% of the route within 10 m; on foot 51.9%, all indoors, where the iPhone is
  no reference. Never stationary, so check 1 is still open. ⚠ 17:49 to 18:18 still by the sensors
  on the *driving* profile, whose 50 m filter lets no fix through, so `movementPolicy` never ran:
  a real hole: the lead confirmed they sat down then (T-286). Not fixed (no app changes). Field log, 26 Oct.
- **26 Oct, the lead: the T-123 background-location video is done and closed testing is running,
  day 3 of 14 on 26 Oct.** The 21 Oct line below that says the video gates the review is out of
  date. Which version code testers have was not said; ask before assuming 11. ⚠ The lead: **no app
  changes** for now (26 Oct); docs only unless they say otherwise. **No trip to Porto Santo is
  planned**, so T-067a's real-trip check is not coming; the emulator with a replayed route is the
  most it can get for now. **Emulator pass done the same day** (T-067a in TASKS): the gate,
  the free stamp, the padlock and both passports work; ⚠ the new stamp pop-up counts both islands
  (*1 / 90*, *Bronze passport!* for a Porto Santo stamp), not fixed while the lead wants no app
  changes. ⚠ `app/android/.../apk/release/app-release.apk` is now an **x86_64** build for the
  emulator; rebuild for arm64 before installing anything on the P30.
- **26 Oct, later: D-109, option B, built.** Porto Santo has its own passport: a card in
  Madeira's passport from day one, its own count apart from the 81, one free stamp, named on the
  paywall. The hiding is switched off by content (`hiddenIslands` empty). Invisible in the app
  until Porto Santo has places. **Places added the same day:** 9 on Porto Santo (draft and veto,
  `docs/archive/curation-draft-porto-santo.md`) and its medal, so the card now shows.
- **26 Oct, the Porto Santo gate (T-067a, D-107 answered):** built and unit tested, not run on a
  phone. The island opens on arrival for everyone (a recorded fix inside its outline), stamps
  padlocked until paid and never in the free five; the paywall names it only after arrival.
  Which island hides is `hiddenIslands` in `pois.json`. Open: the zoom floor still fits both
  islands; emulator pass and a real trip on the P30 (T-067a in TASKS).
- **25 Oct, later (T-285, D-108 amended):** an outing stays awake for its first 10 minutes only,
  then sleeps at stops like automatic recording; the motion wake is now armed by an outing too.
  Unit tested only. **Needs the lead outdoors:** an outing with automatic off, a stop over
  10 minutes, then walking on (T-285 in TASKS).
- **25 Oct, one way of recording (D-108, T-284):** the lead's rule, *two modes if both can be
  worth it, otherwise one*; Preciso's points lit the same route within 0 to 2 points as
  Equilibrado's (measurement 3 in `docs/archive/recording-modes-proposal-2026-10-25.md`), so the three
  tiers are gone and *Começar passeio* records the same way (it only never sleeps at stops).
  Also measured from the desk: Bruma about 1 to 1.3% an hour on the P30; `tools/replay-stops.mjs`
  finds about 20 GPS minutes a day at stops, not worth building. **On the P30 since
  20:55 (field build, `install -r`, data kept):** Settings shows only *Registar com a aplicação
  fechada* (on), the outing button's spoken line is the new one, the recorder service runs, and in
  the background Bruma asks for no GPS at home. An outing's notification not yet seen.
- **Review, 23 Oct:** `docs/archive/bruma-score-and-plan-2026-10-23.md`, strict **13.3 / 20** (13.33,
  was 13.25). Every 19 Oct desk item verified on the P30 (probe 79 of 79 drawn, memory 358 MB was
  420, cold start 0.9 to 1.2 s); the score is held by no upload and no field day since 18 Oct.
  New: two pan freezes over 100 ms in four runs (N10); *Próximo carimbo* box touching the buttons
  (N11); the map's place card light on a dark app (N12).
- **25 Oct, N12 built (T-282), the lead's option 2:** the map's place card is the trophy's violet
  and gold (`ui/MapPlaceCard.tsx`), shorter, with the place's line under *Sabias?*, and a gold pin
  (`map/placePin.ts`, PNG via `tools/build-place-pin.mjs`, expo-maps patch `iconPng`). On the P30
  (field build, `install -r`), smoke test passes. Then **T-283**: 25 plain lines vetoed by the lead
  carry `whyPlain` in `pois.json` and show without the label (seen on the P30).
- **23 Oct, N11 fixed (T-281):** 16 dp above and below the *Próximo carimbo* box, the middle
  scrolls on short screens; seen on the P30, field build installed with `install -r`. **N12 open:**
  three options shown to the lead on 25 Oct (`tools/preview-map-card-options.mjs` over a P30 shot,
  `tools/out/map-card-options.png`): A passport card + blue ring pin, B the stamp as the pin, C gold
  as the trophy. **25 Oct, round 2** (the lead: cards too big, add a *Did you know?*, keep the
  blue and the gold pins): `tools/out/map-card-options-2.png`, three compact cards, 195 dp or one
  80 dp row against 250 today. **Round 3, same day** (the lead: keep the existing *why* lines, as
  *Sabias que…* questions; between 1 and 2): `tools/out/map-card-options-3.png`, cards about 150 dp,
  and 8 sample rewrites by one rule (no new fact, the most surprising part of the line, no category
  or municipality). **Round 4** (the lead: the questions hide information, find a between):
  `tools/out/map-card-options-4.png`, every fact of today's line kept, the surprising part as the
  question and the practical rest (route, where it runs) as a plain sentence after it; a line with
  nothing surprising stays plain, no *Sabias que…*. **Round 5** (the lead: not a question):
  `tools/out/map-card-options-5.png`, today's *why* line unchanged under a label, PT *Sabias?*, EN
  *Did you know?*, DE *Schon gewusst?*; no content edit. A route or plain description shows without
  the label (which ones is still to draft). Waiting on 1 or 2. ⚠ A custom pin needs a marker image: `expo-image` (native)
  or the expo-maps patch.
- **23 Oct, N10 closed, not real (T-280):** the pan probe counted still moments as freezes (the
  wait for the next swipe, and a glide's last lone frame); `atrace` showed the map at rest in each.
  The probe now logs a marker per gesture and labels every gap over 50 ms stall, wait or settle.
  18 runs: no stall over 100 ms, worst 83 ms once, 56 to 60 fps. ⚠ Read its *stalls* line, not
  *gaps > 100 ms*, which still counts both.
- **23 Oct, *Ver no mapa* behind the card (fixed):** a single spot was centred on the screen, and
  the place card opened over it. The map now waits for the card to lay out, measures its top edge
  and frames the spot (`centreOn` in `cameraFit.ts`) or the levada's course above it. Checked on
  the P30 (Fanal, Levada do Furado), field build installed over the top.
- **21 Oct, closed testing:** **version 11** built from `09a6591` (`Madeira-fieldwork/apks/
  bruma-0.1.0-vc11.aab`, upload key, `debuggable` false, 1,160 tests), for the closed track in place
  of 7 (still there) and 10 (never uploaded). Not smoke-tested on a phone. The lead has 12 testers;
  the click order and what to paste is `docs/archive/closed-testing.md`. ⚠ The background-location video
  (T-123 shot 3) gates the review, and a foreground-service declaration nobody had drafted is now
  in that file.
- **19 Oct, the map at 60 fps (T-278):** `gfxinfo` could not see the map's lag; the new probe
  `tools/measure-map-frames.sh` reads frames on screen. Bruma's pan was 30 fps, WalkNYC's 60;
  the cause was 636 polylines (one per lit piece). Now one polyline with invisible gaps, plus
  the 87 pieces with a free end on their own for round caps: 59 to 60 fps. On the P30 (field
  build); the lead has not felt it yet. The replay still draws one polyline per run.
  Then the pinch (the lead's stutters): the width steps froze each zoom for 100 to 200 ms; the
  native map now switches the width itself (`widthSteps`): zoom 51 to 57 fps, no freezes.
  ⚠ Measuring with `tools/measure-map-zoom.sh` once started two outings (a tap on *Começar
  passeio*); fixed, but any scripted touch on Bruma must stay above y = 1,750.
  Then the three leftovers: zoom 47 to 55 (Google repainting the thick roads; thinner street
  width is the lead's call, D-104); the replay 28 to 51 fps (lines sent by id, `setLines`);
  roads packed two free ends to a line (`packTrace`).
  Lines kept over tiles (the lead). **R3, R4 re-measured** (store-configuration build, phone cool):
  cold start 650 to 730 ms (800 just after install), memory 303 to 311 MB after the workload and
  309 to 315 settled; neither reproduces 16 Oct's 2.3 s and 356 MB. **Desk C:** every text chevron
  (› ‹ ⌃ ⌄) is a drawn `ui/ChevronMark`, seen on the P30 in all five places. The smoke test passes;
  it now scrolls the passport back to its top (kept mounted, it reopens where it was left).

- **18 Oct, airplane mode:** 91.4% within 10 m, about 1.6 points an hour, and **the trip ended at
  lunch** in Funchal: the ferry terminal was a departure point with a 500 m circle. Removed (D-021
  keeps Porto Santo inside the trip); the P30's trip repaired that evening (32 joined into 31).
- **18 Oct evening, Settings after WalkNYC's** (the lead compared them): current Android switch
  (`ui/Toggle`), arrow and title on one line (`BackBar`), shorter rows, the page drawn once with
  its real values; switched off, the map asks to record in the background (`offerAutomatic`,
  D-087 amended). **Speed:** the map stays mounted under Settings and the passport
  (`keepsMapMounted`), back in 0.6 s with no re-matching; inline requires, ~100 ms off launch.
  The passport is prepared hidden 5 s after launch and kept (`keepsPassportMounted`), memoised,
  stamps before the award pass, its trip line kept (`passportSummary`): no spinner, no shift;
  costs about 24 MB (421 against 397 MB PSS, same sequence).
  Trip viewer: stored roads first, matching behind (map at 1.5 to 2.0 s, was 2.5 to 2.9).
  Unchanged re-reads no longer redraw (`ui/unlessSame`): a stamp tapped just after opening the
  passport opens at once; the idle map draws 28 to 30 frames in 30 s, was 41.
  Fixes stored once (`unstoredFixes`); the ferry terminal no longer a departure point.

- **17 Oct, the west and north coast:** 83.1% of the route within 10 m (two mode-switching faults,
  fixed that evening, not yet field-tested), battery **about 2.1 points an hour** (2 on 16 Oct),
  and **Huawei's warning at 10:41** (it judges a rolling 24 hours, so 16 Oct may be the cause).
- **Built since, from the lead's notes** (all on the P30, `06a5206`, 1,140 tests; 1,159 since T-278): stops end after
  5 still minutes (D-106); 81 places (São Vicente seafront, Fanal forest, *Miradouro da Ribeira da
  Janela*, whose why-lines await the lead); medals open their set (T-235); tunnels plain, lines
  simplified, the map's memory 501 to 315 MB (T-254); the day view decluttered and the film for a
  day or the trip (T-253).
- **Store:** ⚠ **version 10 rebuilt 2026-10-19 15:34** from `be70759` (`Madeira-fieldwork/apks/
  bruma-0.1.0-vc10.aab`: upload key, normal build, versionCode 10 and `debuggable=false` on the
  matching APK, the chevrons and the replay work checked in its bundle); `smoke-release.mjs
  --internal` passes on it. The 12:26 build is kept as `...-vc10-without-chevrons.aab`, not for
  upload. **Neither uploaded**: the lead's Play Console. The P30 runs the version 10 field build.
- **Next tests (the lead):** a day out with stops after a quiet day at home, then an airplane-mode
  day for Bruma's own battery share. Both in `docs/field-test-log.md`, *Next test*.
- **Open for the lead:** the new place's why-lines; whether the app states ~2 points an hour (D-041).
- **Review, 19 Oct evening:** `docs/archive/bruma-score-and-plan-2026-10-19.md`, strict **13.3 / 20** (was
  12.9). First in its plan: version 10 on the closed track (R1, ten days waiting). Found: the
  blank-map probe counts time the map is covered (N1, 104 false *not drawn* since 18 Oct, so
  T-177's count is unreadable until fixed); memory 420 MB on the field build (N2); the passport's
  *‹ Mapa* still a typed character (N4).
- **19 Oct night, the review's desk items:** N1 fixed (the probe times only while the map is the
  screen in front; the smoke test's false *not drawn* is gone, seen on the P30), so the T-177
  count restarts from 21:23 that night. N4 and N9: the passport's chevron and the viewer's back
  and play are drawn; the viewer's stats size by their words; the day keeps 24 dp from the edges.
  N5 corrected. Levada figures (desk E): the 7 without are not PR routes, so no signed distance
  exists; left missing, as `levada-routes.mjs` requires. ⚠ **The P30's build is signed with the
  upload key now**: install the gradle output as is; re-signing with the debug key is refused.
- **N2, memory, one sequence on both builds** (cold launch, map 12 s, passport, trip viewer, back,
  `measure-jank.sh`, 25 s; total PSS): **non-debuggable 285, 344, 387, 380, 377 MB; field build
  342, 402, 416, 428, 423 MB.** So the review's 420 is the field build's overhead (45 to 60 MB of
  code and Java at every step) plus the passport. ⚠ **The passport's first opening adds about
  60 MB, not the 24 MB written for 18 Oct:** native heap +53 MB within 2 s of it showing, while
  the hidden map gives back 23 MB of graphics. The page holds 122 SVG canvases (21 MB of pixels by
  their size) and some 1,800 SVG nodes (897 paths, 150 text runs). **No native leak:** over four
  openings, native allocations on the map return to 151 to 166 MB each time; showing the passport
  adds a transient 25 to 30 MB. The JS heap (*Unknown*) crept 69 to 79 MB over those four, to
  watch. Probably not the roads: the growth comes in the 2 s after the page shows and nothing in
  the 4 s after, though when its trace and road reads finished was not logged.
  Whether to keep the passport mounted at this price is the lead's call.
- **21 Oct, the lead's answer: keep it mounted, draw less (option A).** Each strip draws only the
  stickers at least partly on screen, the peeking one included, and one more each side
  (`passport/stripLayout.ts` `drawnWindow`); every cell keeps its size, tap and label, and the
  *Ver tudo* grid still draws all. Same sequence, field build, the same morning: **before 334,
  395, 414, 423, 417 MB; after 289, 340, 366, 363, 359, and again 305, 330, 360, 360, 350.**
  About 55 to 60 MB less once the passport has opened. Opening: the longest frame in the 3 s after
  the tap was 309 to 392 ms before, 246 to 292 after (three openings each), so not slower. A fast
  swipe captured mid-coast showed no empty slot. Smoke test passes. ⚠ That 250 to 390 ms frame at
  each opening is a visible hitch, there before this change; not yet looked into.
  Same day: the 10 medals are one swipeable row like the strips (`MEDAL_TILE_SIZES`), not a grid
  of four rows; the lead's ask was the space. Seen on the P30.

## ⚠⚠⚠ 2026-10-16: automatic recording works; the motion wake (D-106)

- **Automatic recording with the app closed works on the P30.** It failed on 11 Oct (nothing lit)
  and twice more as fixes were tried; the cause and the three rules are D-106. Now: the phone's
  significant-motion sensor and Google's activity updates wake the recorder
  (`MotionWakeTaskConsumer`, `recording/motionWakePolicy.ts`); the moving profiles use the GPS;
  at home, Wi-Fi and cell only (the GPS every 10 minutes on a phone the wake cannot serve). Results:
  13 Oct 97.7%, 15 Oct 89.6%, 16 Oct 90.1% of the route lit within 10 m, about 97% within 30 m,
  every departure woken by motion. `docs/field-test-log.md` has every trip and the plan.
- **First battery figure (T-054):** 93 to 74% in 9 h 45 of a carried day (16 Oct), about 2 points
  an hour. One day; the lead wants a second before the app states any figure (D-041 stands).
- **Huawei:** its phone manager warns *consumo excessivo* after heavy GPS use (12 Oct at home,
  16 Oct after a full day). The first-run Huawei line now says not to tap *Forçar paragem*.
- **Store:** **version 9** (`Madeira-fieldwork/apks/bruma-0.1.0-vc9.aab`, motion wake) is for the
  closed track, in place of 7. No GPS at home (`bec2c18`) is on the P30 only; version 10 after a
  couple of days without Huawei's warning. The lead sources the 12 testers (T-129).
- **Next test (the lead):** a second carried day on Equilibrado, started below 100%, the app never
  opened, SensorLogger all day. A levada is not possible for now.
- **Review, 16 Oct evening:** `docs/archive/bruma-score-and-plan-2026-10-16.md`, strict **12.9 / 20** (was
  11.9). First in its plan: confirm version 9, not 7, is on the closed track (R1). Re-measure cold
  start (2.3 s) and memory (356 MB) the next morning before believing either (R3, R4).
- **Traps:** the P30 has no mobile data ("Só emergência"); if adb does not see it, `adb kill-server`
  then `start-server`; read `dumpsys batterystats` first; `MSYS_NO_PATHCONV=1` before adb paths.

## ⚠⚠⚠ 2026-10-09: interim review, 11.9 / 20

`docs/archive/bruma-score-and-plan-2026-10-09.md`: strict **11.9** (was 9.1), a shippable beta. Its Part 2
is the order for what remains. **First:** a ride on automatic recording with no outing and the app
never opened (its F1); the 8 Oct successes were both outings, and automatic failed on 6 Oct.
Then the desk items A to H there, and the lead's console steps.

## ⚠⚠⚠ 2026-10-06: START HERE, the execution plan

**Work from `docs/archive/execution-plan-2026-10.md`, in its order.** It came from the third review
(`docs/archive/app-review-2026-10-06.md`, strict **9.1 / 20**, WalkNYC ≈ 14) and aims at ≥ 15. Its §0 says
how to use it, §3 the three decisions to ask the lead first, §7 the working notes and traps. State
at hand-off: all work committed and pushed (`0842c22` and after), 1045 tests, the P30 on a field
build (version code 3) with the lead's real data, the version 3 AAB built for internal testing
(`Madeira-fieldwork/apks/bruma-0.1.0-vc3.aab`, not yet uploaded by the lead).

## ⚠⚠⚠ 2026-10-07: where the plan stands

**Phase 1 done** (T-253 to T-257, T-272 cold start ~4.5 s, T-254 memory 274 to 280 MB after the
workload). Only its gate write-up is left. **Also done today:** T-273 (recorder started twice per
launch), T-274 (geofence repeats; migration 5 deleted 3,898), T-275 (play and share any trip),
T-262 (passport stats, option A), T-258 (EMUI's automatic launch setting stops recording silently
after an update; Huawei guidance in first run and Settings), T-270 (smoke test passes; the pop-up
probe waits for a real stamp). **D-100:** the developer collects no data from users, for now.
**Phase 4 ready for the lead:** Data safety (T-268, decided), background-location pack (T-123,
`docs/play-background-location.md`; the video still to film), listing copy (T-269, PT title
approved). **The lead outdoors next:** a ride with *Começar passeio* and SensorLogger on the
iPhone (T-246). P30: field build, data kept, launch setting on manual.

**⚠ In flight, 2026-10-08:** the lead rides this afternoon (T-054 moving run, T-246 with
SensorLogger): **read `dumpsys batterystats` first when the phone comes back.** The overnight run
was stationary and gave no percentage (the P30's mAh counter is broken); see TASKS. **Closed
today:** Gate P1 (cold start median 471 ms, store build), Phase 3 (T-201 80 of 80, T-263 visual
pass accepted by the lead), T-265 (the lead read the Portuguese). **Found today, fixed:** a
timelapse crash (zero camera duration, `replayMap.SNAP_MS`), the passport and first run drawn
under the status bar, and **a new visitor's first map failing to start** (a T-272 regression; see
its entry). The welcome now shows the island under its stamps. **Version 4 on internal testing** (active since 2026-10-08 15:31). ⚠ **Version 9 AAB built 2026-10-13 17:30** (`bruma-0.1.0-vc9.aab`), for the closed track in place of 7 and 8: the motion wake (`b585fc3`, D-106), which passed its first outing at 97.7%, start included, with the GPS every 10 minutes at home kept as a safety net. 7 sees nothing at home with the screen off; 8 (built 11:05) was the stopgap. Version 7 was uploaded 2026-10-12 (built 13:54)
(`Madeira-fieldwork/apks/bruma-0.1.0-vc7.aab`, upload key, normal build per D-084 as amended) for the
**closed track**; neither 5 nor 6 was uploaded and **neither may go to testers**: 5 records nothing
with the app closed (F1), 6 draws Huawei's battery warning at home. 7 has the GPS while moving, the
balanced provider at home and the first-fix rules (`d944717`). Google's gate is 12 opted-in testers
for 14 days, sourced by the lead. The next is 8. **Phase 4 is the lead's Play
Console** (T-268, T-269, T-123's shot 3). **Store screenshots without the lead's trace:**
`tools/make-demo-route.mjs` then `ANDROID_SERIAL=emulator-5554 bash tools/replay-route.sh
tools/routes/demo-drive.txt 2`. Tools: `tools/capture-visual-pass.mjs` captures every screen from
the phone. The P30 has no `screenrecord`; `am start -W` works for launch times.

**bruma.lol on Vercel (T-267, the lead's to set up):** import the GitHub repo, Root Directory `site`,
Framework *Other*, no build command; add `bruma.lol` under Domains and set the DNS records Vercel
shows at the registrar. `site/vercel.json` gives `/privacy`. Rebuild with `node tools/build-site.mjs`.

## ⚠⚠⚠ 2026-10-06 evening: Phase 1 started

L1 *tu* (D-098), L2 keep the battery dialog (D-045 amended), L3 waiting on the lead. **T-253**
replay fix committed and on the P30; the lead then asked for a replay modelled on WalkNYC's (see
T-253 in TASKS). **T-255** (*tu*) done: approved by the lead and committed. The P30 runs a field build of the working tree (version code 3,
installed 21:51), data kept.

## ⚠⚠ 2026-10-05: where the last session ended — read this first

**Monetisation (`docs/archive/monetization-execution-plan.md`).** Phase 0 done (app in Play Console, upload
key, payments, testers, `passport_madeira` active at €5.99 (⚠ €2.99 launch price until 2027-02-28, D-110, T-318), Maps key carries the Play and upload
SHA-1s). Phase 1 done. **Phase 2 done (T-156a to e)**: `expo-iap` 5.8.2 behind `storeBilling.ts`,
`billingSync.ts` (saved, then acknowledged), the unlock sheet, the Settings rows. **The first real
test purchase worked 2026-10-05** (bought, unlocked, acknowledged: order still *Processado* ten
minutes later), then the project lead **refunded it with "Remover titularidade"** so the phone is a
new user again. Plan §6: V2, V3 ✅; V4 to V10 open. Next phase: **3, the founder stamp (T-233)**.

**D-097 (2026-10-05): the paywall asks, and keeps asking.** Supersedes T-157. Built in **T-249**:
sheet A (waiting stamps in colour behind a blur, "Tens 5 carimbos à tua espera"), R1 (a gold card
on the passport), R2 (a gold count on the map's passport button), the new-stamp celebration E2
revised with a rank-up frame, and E3 for a locked stamp. **T-251**: a collected stamp opens as a
trophy (T1 layout A: spotlight, medal set of its municipality, the next stamp). Options pages:
`tools/preview-unlock-options.mjs`, `tools/preview-trophy-options.mjs` (served by the `options`
entry in `.claude/launch.json`). **981 tests.**

**On the P30 now (2026-10-05 13:23): a cable field build, version code 2, signed with the upload
key, debuggable** (`run-as` works), with all of the above. The project lead's real data restored
(18,078 fixes, 31 trips, 2 stamps), all permissions granted, **passport locked** (Google answers
"owned 0" after the refund). With only 2 stamps nothing is locked, so R1, R2, the blurred fan and E3
do not show: **offer the 8-probe method** (TASKS T-156d notes) to show them, and remove the probes
after. Backups: `Madeira-fieldwork/p30-2026-10-05/`. The project lead prefers the phone to the
emulator ("uses a lot of cpu power"): use the emulator only when the phone cannot answer.

**T-250 built and seen on the P30 (2026-10-05 afternoon):** first run is one card per ask with a
replica of Android's dialog, matched word for word on Android 10; the P30's real data was restored
after (backups `Madeira-fieldwork/p30-2026-10-05-t250*/`). Copy approved (version B, badge *Recomendado*).
**Next, in order:** (1) show T-249 on the P30 with probes, if the project lead wants; (2) **T-250**,
first run after WalkNYC (approved as drawn), whose notifications screen now says something false
(*"two messages... nothing else, ever"*, untrue since D-096): rewrite, the lead approves the copy;
(3) ✅ **version 3 AAB built 2026-10-05 15:15** (`Madeira-fieldwork/apks/bruma-0.1.0-vc3.aab`: upload key,
not debuggable, T-249, T-251 and T-250 in it), for the lead to upload; the next one is version 4; (4) Phase 3, T-233.

**2026-10-06: T-233, the founder stamp, built** (rule, content window, release guard, Medalhas
section, the gold postmark chosen by the lead from three designs, `tools/out/founder.html`; seen on
the P30 with a probe, real data restored). ⚠ `node tools/smoke-release.mjs` now needs **`--internal`** for every testing build:
it fails while `founderWindow.start` is null, which is deliberate.

**2026-10-06: Phase 4 done, the set medals (T-234, T-235)**: `content/medals.json`, a Medalhas shelf in
the passport (each municipality's own outline, silver to gold, frosted when complete on a free
passport), seen on the P30 with a probe. Next in the plan: Phase 5, tilt and shine.

⚠ **2026-10-06, the first motorbike ride: the P30 recorded 29 points in 83 minutes** (Poupança,
and Huawei's launch setting probably reset by the 2026-10-05 uninstall). **Every real-world test is
now listed in `docs/field-test-log.md`**, with a checklist before a ride; add to it after each one.
Detail in field-notes, 2026-10-06. The stale-speed bug it found (Huawei copies an old speed onto
new fixes) is fixed in T-252, in tests and on the real database, not yet in a build on the phone.

⚠ **Before swapping the P30's database for a probe, ask whether the lead has been out with it.**
2026-10-06: a restore came minutes after their test trip; the backup happened to be newer than the
trip, so nothing was lost but five still minutes. And close pop-ups with the Back key, never a tap
at the bottom: *Fechar* sits over *Começar passeio*, and a tap that lands after the pop-up has
gone starts an outing.

**2026-10-06: Phase 5 closed simply (T-236):** a still band of light on the trophy's stamp, no tilt
(the lead's choice; T-237 set aside with what a tilt would need). Next: **Phase 6, privacy and store
paperwork** (T-238), which the public release cannot ship without.

**Traps found this session, each cost time:**
- **A test purchase needs the Play install.** A build installed by cable gets `item-unavailable` at
  every attempt (Google sells only to the copy it signs). And **License testing is not the
  internal-testing tester list**: with only the latter, Google's sheet offered the lead's real card.
  Read the sheet before any tap; it must say *Cartão de teste*.
- **A Play install is not debuggable**: no `run-as`. Its only backup is the app's own *Guardar
  uma cópia*. Moving between Play and cable installs needs an uninstall each time.
- **Git Bash rewrites device paths** (`/data/local/tmp`, `/sdcard`) and arguments starting with `/`:
  set `MSYS_NO_PATHCONV=1` for `adb push`/`shell`, but unset it for `node` script paths. The
  scratch scripts take `re:` for a regular expression instead of `/.../`.
- **Two `adb` binaries** (`tools/android-sdk` and `%LOCALAPPDATA%\Android\Sdk`) knock each other's
  server over; use the repo's, and pass `-s` with two devices attached.
- **`uiautomator` cannot read a screen whose animation never stops** (the celebration's rays, the
  sheet's padlock): *could not get idle state*. Tap by position there; `smoke-release.mjs` will need it.
- **react-native-svg on Android**: a fill naming a gradient defined in **another** `<Svg>` draws
  black; a glow drawn behind a view is a grey frame (no blur under views). Blur on an SVG itself works.
- **CSS/RN animations show their first frame before they start**: start confetti and rings hidden.
- **Android 13+ reports a never-asked notification permission as denied**: fixed in onboarding
  (`notificationAnswer`), but any new permission check must not read "denied" as "answered".
- **Bash heredocs with quotes break here**: write Python edit scripts to the scratchpad with the
  file tool and run them.

## State, in one paragraph

The app is **Proa** (`com.proa.madeira`). The whole v1 chain is written and **runs on a real phone**
(the project lead's Huawei P30, Android 10, EMUI): record → stamps → trace on Google Maps → passport
→ place card → trip end → souvenir still image. **774 tests** (counted 2026-09-24, after the rings went), `tsc` strict
clean. The **free tier is in** (T-155, T-232): past the first 5 (plus the first levada), stamps are drawn locked. **A closed-beta build unlocks
everything** (`EXPO_PUBLIC_PROA_BETA=1`, D-084; `docs/dev-build.md`). **Nothing lets a store user
pay yet.** ⚠ **The free tier was settled 2026-09-25: D-089 Accepted** (5 stamps + first levada free,
€5.99 once, set medals, a founder stamp, tilt and shine; the map unlimited). **The app has D-089's
allowance since T-232 (2026-09-26): 5 stamps plus the first levada, at most 6 shown**, tested,
and seen on the P30 with a probe database (6 shown, 2 locked, then the real data restored). `content/pois.json` holds **80 curated places**. The UI speaks
**English, Portuguese and German**, and **no user-facing text may contain a dash** (— or –): the
project lead finds it reads as AI-written, and `i18n.test.ts` plus `privacyPolicy.test.ts` enforce
it. ⚠ **Battery, overnight survival and GPS under canopy are still unmeasured**, and **nobody has
completed a real trip** (T-205).

## ⚠⚠ 2026-09-27: the map lights roads, not GPS positions (D-093, T-245)

The project lead chose WalkNYC's model: **the map draws the roads and paths travelled**, matched on
the phone against OSM's network (`content/roads.json`, `tools/build-roads.mjs`, `app/src/matching/`).
Nothing is drawn where the phone lay still or no road matched; tunnels are drawn faded; exports
(share card, film) are built from the masked trace and clipped at the mask circle. Chains are kept
in `matched_chain` / `match_progress` (migration 3). **860 tests.** Read D-093 before touching any
of it; `node tools/eval-matching.mjs` is the quality check (`--db <copy> --svg <outside repo>` for a
real trip).

⚠ **D-094 (same day): the motion sensors as a second witness, and the cable cars.** Optional
"Physical activity" permission, asked after location; weights, never filters. **The ask is on the
P30's screen, for the project lead to answer.** Then check `activity_event` fills in the background.

⚠ **D-095 (same day): the map says when automatic recording works** (a status line in the progress
line's place), warns in WalkNYC's amber banner when it does not, and its controls and Settings are
drawn at WalkNYC's size with the 60 dp targets kept by hitSlop. The banner's tap is untried on a
phone without "all the time". Type stops at 14 sp (D-015); WalkNYC's is 12, and lowering the floor
is the lead's call.

**(Superseded by the 2026-10-05 section at the top.) On the P30 since 2026-10-04 22:07: a STORE field build SIGNED WITH THE UPLOAD KEY** (debuggable,
`run-as` works), with billing sync (T-156c). ⚠ **The debug-key builds can no longer `install -r` over
it**: build release builds as before (the upload key is configured), or uninstall after pulling the
database. The real database was restored into it (checksums matched; backups in
`Madeira-fieldwork/p30-2026-10-04*`) and the four location and activity permissions re-granted
with `pm grant`. The project lead allows installing on it at any time; pull the database first
whenever an install needs an uninstall. ⚠ **Next is T-246, the project lead's outing** (a town walk
as an outing, one on automatic recording, a drive through a VR1 tunnel), then pull and tune: every
threshold in `mapMatch.ts` and `motionGate.ts` says NOT TUNED. Play Protect asks on each install:
*Não enviar* lets it through (can be tapped over adb).

⚠ **2026-10-04, the project lead's first motorcycle ride (12:06 to 12:55, Caniço):** recorded well
(about 250 moving fixes, 3 to 5 m, up to 68 km/h) but the map lit nothing, because the map screen
matched roads only when mounted and the app had been opened before leaving. Fixed: it reloads on
every return to the front. Field build on the P30 since 13:12; 14 km lit. Still to look at from that
ride: the sampling gate's restart at 12:13 was refused (*foreground service from background*).
The *walking* on every ride fix is a stale label, not a classification: Android delivered no
transition at all during the ride (`files/activity-transitions-stats.json`: 4 deliveries since
2026-09-27, each one the replay on registration). Same as T-247's first walk. Candidate fix:
re-register (or use `requestActivityUpdates`) while moving, since a registration replays the
current state at once. No stamp at Reis Magos was correct: 70 s parked, the rule wants 180 s.
✅ **Built the same day (field build on the P30 since 13:30):** the recorder re-registers every
2 minutes (`ACTIVITY_REFRESH_MS`, removed then added) and stores each replayed event once
(`unseenEvents`); labels are applied at match time, so a late replay still labels its fixes.
**Unproven until the next ride:** whether the replay then says *driving* (or *cycling*) on a
motorbike. And the map's status line now says the road travelled since midnight (*"20 km hoje"*,
a trip meter: a road ridden twice counts twice, so it exceeds the lit 14 km).
✅ **The 12:13 refusal, fixed the same day:** expo-location refused every `startLocationUpdatesAsync`
from the background when a foreground service is configured, even one that only changes a running
task's options, so the sampling gate could never change profile from a batch. Patched to refuse only
a task not yet running (`patches/expo-location+57.0.9.patch`, now built from source,
`docs/dev-build.md`); a refused change now restores the stored profile. ⚠ **And found while
proving it: the gate could never reach the cheap `stationary` profile on a phone.** Coverage was
measured from the oldest fix inside the 10 minute window, always a few seconds short, and the query
took only 40 fixes (under 7 minutes at the P30's 10 s). The tests passed only because their fixes sat
exactly on the minute. Fixed with `STATIONARY_EDGE_MS` and a 400 row limit: the P30 went
*walking -> stationary* at 14:34 after lying still, its foreground service still up. Until then a
still phone took a GPS fix every 10 s indefinitely. ⚠ **Unproven: a change made while backgrounded**
(the 14:34 one happened with the app in front). The next walk with the app closed should log
*stationary -> walking* and no *sampling gate* error.
✅ **Proven the same afternoon (drive to Praia Formosa, promenade walk to Câmara de Lobos and back,
15:30 to 18:08):** three profile changes from the background (*stationary -> driving* 15:34,
*driving -> walking* 16:01, *walking -> driving* 17:50), zero errors; the motion sensors read
driving, walking, still, walking, driving at the right times (76 deliveries); low power while
parked (2 fixes per 10 min); Câmara de Lobos stamped; 44.6 km lit, *"59 km hoje"*. Each replayed
event was stored twice, 1 ms apart (wall clock converted at delivery): fixed with
`REPLAY_JITTER_MS`. ⚠ **For the project lead (content, D-064):** no Praia Formosa stamp. They parked
and walked along the beach but never came within 225 m of its single point (radius 250 m), which
sits at the beach's east end. A second geofence along the beach, or a moved point, is their call.
✅ **Done the same evening on their word:** `praia-formosa-west` added (and it stamped Praia Formosa
from that walk's trace); the matcher hops a short gap where a path stops short of a street
(`HOP_MAX_M`); **D-096**, a new stamp is said when earned (quiet notification while closed, a
pop-up on the map, seen working on the P30 for Praia Formosa). The notification itself has not yet
fired on a phone: the first pass seeds its record, so the next stamp earned with the app closed is
its first proof. ⚠ **Field builds for the P30 must now be re-signed with the debug key**
(`docs/dev-build.md`), since release builds use the upload key. ✅ **Stamp contrast: option E**
of `tools/preview-collected-options.mjs`, the lead's pick (they also liked C's empty dashed slot,
*"but for now E"*): unvisited stamps plain grey and 25% dimmer (the border only 7%, held at 3:1),
collected ones glow in their own colour and carry a postmark with the day earned, placed on the
paper per shape. Less dim than the sketch's 60%, which broke D-015's legibility floors. On the P30.
✅ **The first ground truth (same evening):** the lead carried an iPhone 15 on SensorLogger (1 Hz)
on the promenade walk. `tools/compare-sensorlogger.mjs` measures the app's lit roads against it:
lit within 10 m of the walked track 96%, median 1.8 m; walked within 10 m of a lit line 94.6%,
then **98.6% after keeping parking aisles in the network** (`build-roads.mjs`: the walk from the
car crossed an aisle, so the first and last 100 m lit nothing). The P30's fixes sat a median 3.2 m
(p90 6.4 m) from the iPhone at the same second. The importer (`tools/lib/sensorLogger.mjs`) read
its first real export without a change. The trace stays out of `tools/fixtures/` (it reaches home).
✅ **The map frames what is new, with the user (same evening, the lead's pick of three):** on open
or on return, roads lit since the map was last shown are framed together with the user's position
(`map/returnFraming.ts`, `map_seen_until_ts`); nothing new leaves the camera alone (WalkNYC keeps
it too, teardown item 18). Proven on the P30 by a probe: the marker set back to 15:52 in a copy of
the database, the app opened on the promenade walk and the drive home with the blue dot in Caniço.
Backup of the real database before the probe: the session scratchpad, `backup-1950/`.
✅ **Backup and restore to a file, and a Danger zone (same evening, WalkNYC's Settings):**
*Dados* → *Guardar uma cópia da viagem* (a `VACUUM INTO` snapshot through the share sheet: Drive,
Gmail, Bluetooth on the P30; Expo 57 has no "save as") and *Restaurar a partir de uma cópia*
(system picker, confirm first; the copy is migrated, attached and copied in inside the recorder's
queue and one transaction; `stamps_unlocked` and the geofence set stay). The erase group is now
*Zona de perigo*. **Proven on the P30 with the real trip:** saved (17,075 fixes, integrity ok),
restored from that file, integrity and foreign keys ok, recording and map on. `backupPolicy.ts`
fails the build if a new table is missing from the copy. A byte-exact pull of the P30 is in
`Madeira-fieldwork/p30-2026-10-04/` (with the iPhone export), before the upload-key uninstall.

## Where the release plan stands — `TASKS.md`, top section (T-182 to T-212)

The review (`docs/archive/app-review-2026-09-22.md`, scored 7/20) became the plan. Status on 2026-09-24:

**Decided:** T-182 (D-084: billing in public v1, beta unlocked, now built), T-183 (D-087: the
WalkNYC-style outing, pause and summary; all three of its Provisional choices accepted), T-184
(D-085: faint rings for places to collect; the chip and then **the rings themselves were removed
2026-09-24** on the project lead's word, so the map draws only collected places again), T-185 (D-088: a trip ends at the airport, after 3 days of silence, or by
*End trip*), T-186 (D-086: icon in-house from the stamp art).

**Done and seen on the P30:** T-189 (no debug route in release), T-190/T-191/T-193/T-194
(Portuguese everywhere, honest permission texts, 12 permissions), T-198 (the outing), T-200
(onboarding), T-202 (Settings: version, language, licences), T-204 (*Terminar viagem* in the
passport), T-209 (Settings crashed on Privacy, Erase and Licences since 2026-08-16; fixed), T-210
(after an update a native receiver posts *"Abra o Proa para continuar a registar"*), T-211
(Android Back goes back instead of exiting), T-212 (opening the app now restarts a recorder that
was deferred because the process started in the background), T-203 option D (the passport is one
dark album and unvisited stamps keep a muted hue of their own).

**Fixed, not yet proven on the device:** **T-177, the blank map at startup.** Cause: a maps-compose
6.10.0 bug (googlemaps/android-maps-compose#776) that expo-maps pins; it strikes when the app's
process was pre-started in the background (22 of 22 blank launches). Fixed by forcing 6.12.1
(`plugins/withMapsComposeFix.js`), binary-checked against expo-maps' precompiled AAR. It cannot be
induced on the P30, so the proof is a natural pre-started launch with a map. Look in `adb logcat`
for a launch without a `createClassLoader … com.proa` line.

**Waiting on the project lead:**
1. **T-201:** veto `docs/archive/why-go-draft.md` (80 English "why go" lines, about 20 marked ⚠, 4
   blank). Then translate to pt/de and fill `why` in `content/pois.json`.
2. **T-122:** three calls in `docs/store-privacy-answers.md` (shared or not; deletion "No"; one
   sentence for the privacy policy in three languages).
3. **T-187:** trademark search (blocks the icon, T-188), a domain plus `CONTACT_EMAIL` (blocks
   T-206/T-123), and the Play upload key (blocks T-207 and any real billing test).
4. **T-203 P2-8:** whether the grey "Passport" placeholder button (D-083) should change. Asked,
   not decided.
5. **D-089 study:** N (Q2), the watermark A/B (Q5), the price (Q6), and people for Q3/Q4.

**The second review (`docs/archive/app-review-2026-09-24.md`, 6.7/20) is now tasks T-214 to T-224**, a
section of its own in `TASKS.md` with the project lead's answers. Done in code 2026-09-24/25:
T-215 (accessibility, and 7 more label-in-name failures than the review saw), T-216 (the policy's
seven untrue claims), T-217 (replay without a stamp), T-218 (stamp on its card, album palette),
T-219 (row peek, 84 dp on the P30), T-221 (licences from what ships: 286, Android included),
T-222 (`tools/smoke-release.mjs`), T-223 (zoom floor, *Centrar* from the ocean), T-224.
✅ **All of it is on the P30 since 2026-09-25** (beta release, data kept), with T-225 (card
distance only within 2 km), T-226 (compact Settings; language first, no jump), the project lead's
picks from `tools/out/screen-options.html` (card B, passport top A, map A with a flat WalkNYC-style
progress line) and a fix found on the phone (*Ver a sua viagem* now asks the film planner).
**Before handing any build to anyone:** `node tools/smoke-release.mjs` (every screen, crash check).
Drive the phone with `tools/lib/device.mjs`; the screen must be on (*Manter ativo* is on).
**Waiting on the project lead:** round 2, `tools/out/screen-options-2.html` (what the progress line
says; a quieter *Centrar*), and whether Settings rows may drop below D-015's 60 dp.
Memory (N9) measured: no leak; the gap to WalkNYC is the map view and the React Native baseline.

**Next for the assistant: the monetisation build, T-251 (the collected stamp as a trophy, T1 layout A, picked) and T-250 (first run, after WalkNYC), then Phase 3 (T-233) of
`docs/archive/monetization-execution-plan.md`**; T-249 (sheet A, reminders R1/R2, celebrations E2/E3, D-097) is built and seen on the emulator, not yet on the P30, which now runs the Play install; Phase 0, Phase 1 and T-156a to T-156e are done. ⚠ **The purchase is refused (`item-unavailable`) on a build installed by cable**: Google sells only to the copy it signs. Version code 2 goes to internal testing; the P30 then moves to the Play install, its trip carried by *Guardar cópia* / *Restaurar cópia*. ⚠ The next build on the P30 is signed with the upload key and needs an uninstall: its database is backed up in `Madeira-fieldwork/p30-2026-10-04/`; restore it through `run-as` on a field build. Phase 0 is done up to the first upload (app created, upload key, payments, testers; 2026-10-04). ✅ **The study is finished (2026-09-25): D-089
Accepted**, the outcome at the top of `docs/archive/monetization-study-plan.md`. Billing is **`expo-iap`, D-091** (RevenueCat rejected).
The build (allowance, billing T-156, set medals, founder stamp, tilt and shine) is planned in
**`docs/archive/monetization-execution-plan.md`**: read it whole before starting. Its nine questions are
all answered (2026-09-25). ⚠ **The app is renamed Bruma, titled *Bruma: Madeira Walk Tracker*
(D-092, 2026-09-25); renamed in code the same day (T-240), package kept as `com.proa.madeira`; the name under the icon needs a new build. Domain: `bruma.lol` (T-206).** ✅ The trademark search (T-187) is done and Bruma is kept
(D-092), so nothing about the name blocks the first Play upload. ✅ **The app exists in Play Console (2026-10-04, free), and `com.proa.madeira` is fixed for good:** Play asked for it at creation. Outside monetisation: T-197
(memory after sharing: needs a stamp on the phone) and T-196 (the DB-versus-delivered measure needs a
field build). T-205, one real trip, is the MVP gate, confirms the study's Q1, and needs the project
lead outdoors.

## Traps found in this session (read before touching the P30)

- **Never run force-stop loops on the P30.** After a few hundred, EMUI's iAware began force-stopping
  Proa 2 ms after launch (`iAwareF[CrashClean]`). Keep device loops short and spaced.
- **`TaskStop` does not kill a background bash script here.** Two probe loops once drove the phone at
  the same time. The probe scripts take a pid lock; kill leftovers by pid (`ps -ef | grep loop`).
- **`am start -W` hangs forever** if the app never comes to the front. A hung probe looks like
  silence.
- **EMUI setting, done by the project lead:** *Definições → Bateria → Iniciar aplicações → Proa*
  set to manual with all three switches on. Without it, an update never wakes the app.
  ⚠ **Every uninstall resets it** (and the upload-key switch needed one): ask the lead to set it again.
- **Gradle does not re-bundle when only an environment variable changes** (beta versus store) or
  when only `content/` changes. Delete the bundle outputs first (`docs/dev-build.md`).
- **`run-as` works only on the field build** (debuggable). The P30 now runs a beta *release* build.
- **Shell heredocs collapse backslashes** in regexes and escapes (`\b`, `—`). Write scripts to a
  file with the Write tool.
- **Play Protect prompts on every install**, and only the project lead can tap them.

⚠⚠ **Since 2026-09-26 19:07 the P30 runs a STORE field build with the T-242 fix: not beta, so
stamps past the free allowance lock, and nobody can pay yet.** ⚠ **The recorder recorded nothing
from 2026-09-25 14:31 to 2026-09-26 19:07 (T-242).** Debuggable, so `run-as` works; performance readings
are not valid on it. The beta APK it replaced is not in the repo; rebuild it with the beta recipe in
`docs/dev-build.md`. *Before that:* **the P30 ran a BETA release build (unlocked, D-084), reinstalled 2026-09-24 20:52 with the rings removed and the passport row (stamp 101 dp, *Centrar* centred beside it)**, with option D, End
trip, the update notice, T-212 and maps-compose 6.12.1 (`pkgFlags` has no `DEBUGGABLE`, so
performance readings are valid). Its old trip was closed by the *End trip* test and automatic
recording was switched back on, so a new trip opens at the next fix. The next install also brings
`dismissUpdateNotice` (committed, not yet on the phone). To pull the database, swap in the field
build first. Backups: `Madeira-fieldwork/p30-2026-09-23/` and `p30-2026-09-23b/` (5712 fixes,
integrity ok).

## What was settled 2026-08-17 — read these before touching related code

| | |
|---|---|
| **D-070** | The map shows **only collected places**, tappable, drawn as the app's own ring-and-disc marks. Map chrome inverts with the map style. ⚠ **Amended 2026-08-19: Google's POI pins are back ON** — the project lead settled the question the switch was left open for. Safe now only because T-153 gave the app its own marks; **watch a collected mark against Google's pins at street zoom.** |
| **D-071** | ⚠ **Reversed twice in one day.** The map is the product — but **stamps are a priority again**, because D-072 makes them the revenue. |
| **D-072** | **Free on Play.** Trace and recorder free forever; earned stamps always kept. Break-even is **$25**. ⚠ **One-way: Play forbids free→paid.** ⚠ **Allowance and price superseded by D-089 (2026-09-25): 5 stamps + your first levada free, €5.99 once.** |
| **D-073** | Marketing is **ASO on one free listing**. ⚠ Never claim *"works offline"* or *"nothing leaves your phone"* — both false since D-057. |
| **D-074** | The app is **Proa**, the listing is **Proa - Madeira**, the package is **permanent**. |
| **D-077** | ⚠ **Provisional, 2026-08-18.** Real-device verification is **Play's pre-launch report + Firebase Test Lab**, not owning a phone. Free, real hardware, **nothing added to the app**. The *"buy an Android"* line in this file was never checked. |
| **D-076** | **The souvenir film IS the map, played back** — Google's own basemap, camera following the walk, trace growing behind it. ⚠ Recording it means recording Google's map: allowed for a user's own holiday, attribution must stay visible. |
| **D-075** | ✅ **Accepted 2026-09-25 with D-089.** A stamp you earned but have not paid to see is **locked** — padlock, muted drawing, *"collected — unlock to see this stamp"* — and **never** "not collected". The hero and the row counts keep counting what was earned. One boolean overrules it. |

**Research written today:** [`docs/archive/monetization-options.md`](archive/monetization-options.md) (three
parts, 14 options costed) and [`marketing/archive/marketing-plan.md`](../marketing/archive/marketing-plan.md) (the store listing
is drafted and ready to paste).

## What blocks v1

0. ✅ **THE APP HAS RUN ON REAL HARDWARE — 2026-08-19.** Firebase Test Lab, Robo test, **Pixel 5,
   Android 11: passed, zero crashes**, one device stable. First time in this project's life.
   ⚠⚠ **AND THE MAP RENDERS ON REAL HARDWARE.** The crawl graph shows a state with Google's own
   terrain in colour, a marker, and a place card open on *Achada do Teixeira*. **The single most
   fragile unknown in this product is answered** — it had only ever been seen on a swiftshader
   emulator whose surface was known to break across restarts.
   ⚠ **A useful accident made that test valid:** the release APK is signed with the *debug* key,
   whose SHA-1 is already on the Maps API key restriction. **The moment a real upload key exists
   that stops being true** — and then Google's own re-signing SHA-1 must be added or the map is
   grey for every real user (T-117e).
   ⚠ **The run was `en_US`.** Portuguese and German were never on screen. Test Lab takes a locale,
   so seeing them on real hardware is another free run away.


1. ⚠⚠ **A $25 Play registration — NOT a phone (D-077, 2026-08-18).** This list said *"a physical
   Android, ~€50–100"* for weeks and **nobody had checked.** Uploading to a Play test track makes
   Google run the app **on real devices, free**, returning crashes, screenshots **per language**,
   **accessibility findings including touch targets**, and **frame rates**. Firebase Test Lab adds
   five free physical-device runs a day and **puts nothing in the app** — you upload an APK, there
   is no SDK. Working: `docs/testing-without-a-device.md`.
   ⚠ **Point it first at: does the Google map render on a real GPU?** It has only ever been seen on
   a swiftshader emulator with a surface known to be fragile, and `-gpu host` paints it black here.
   It is the most fragile unknown in the product.
   — Still needs a phone *in a pocket*: battery (T-054), overnight survival and OEM killers
   (T-051/T-053), GPS under canopy (T-076–T-080), one real trip (OD-10). **That is a closed beta
   (T-129), not a purchase** — and a purchase answers them for one handset.
2. **Nobody has completed a single trip with this app.** OD-10 says use it yourself for one real
   trip before launching, and it is also how the store screenshots stop being a replayed route.
3. **The curated 80 are one person's judgement.** *Achada do Marques* and *Chão da Ribeira* are
   flagged as most likely wrong.

## ✅✅ THE PROJECT HAS REAL RECORDED DATA — found 2026-09-22

**A Huawei P30 (ELE-L29, Android 10, Play Services current) was still plugged into the dev
machine**, with the app's database from the August loan intact: **831 real fused fixes**, 30 trips,
2,699 geofence events, 3,627 recording events, 22–28 August. `run-as` works on EMUI, so it came
off cleanly. **Backed up outside the repo** at `Madeira-fieldwork/p30-2026-09-22/` with SHA-256
sums — ⚠ **it must never be committed**: unmasked real movement, which is what D-016/D-040 exist
for, and `tools/fixtures/` is deliberately *not* gitignored.

**Everything measured from it is in `docs/field-notes.md`.** The three that change decisions:

1. ⚠⚠ **The modelled noise is far more pessimistic than the island.** Cleanup cuts **43%** of drawn
   length on `preview-trace.mjs`'s invented error and **2%** on real fixes. Every judgement about
   the trace was made against the model. **Stop quoting the sweep as if it described Madeira.**
2. ✅ **T-171/T-172/T-173 — three bugs it found, all fixed 2026-09-22.** Flying home put the
   recorder in a trip-creation loop and defeated D-011's per-trip notification cap (**26 "your
   trip has ended" notifications**); every geofence registration wrote an EXIT for all 74 regions;
   the foreground service was started from the background and **the recorder did not start**.
   Verified by replaying the phone's own 831 fixes — **226 trip creations → 1, 2,706 geofence
   events → 0** — and then on the phone itself. `recording/recordingAdmission.ts` is the new pure
   module and its header is the story.
   ⚠⚠ **And T-174, found while setting up the soak and blocking it: the recorder was DEAD and
   the app said it was recording.** Switch on, screen saying *"A registar a sua viagem"*, no
   foreground service, no OS location request, no database write since **28 August**.
   `isRecording()` reports that the *task is registered*, not that anything runs — so once the
   service died it was never restarted. **Check `dumpsys activity services` before believing any
   recording state the app reports.**
3. **Reported accuracy: p50 5.2 m, p90 20 m, p99 109 m, max 154 m** — bimodal, with almost nothing
   between 20 m and 90 m. `MAX_DRAWN_ACCURACY_M = 120` rejects 0.6%; `NEVER_DRAWN = 500` never
   fired. ⚠ All open-sky — canopy (T-018) is still unmeasured.

4. ✅ **T-178 — the WAL was 27 MB, over the ~25 MB auto-backup cap.** 615 live frames in a
   27 MB file: SQLite never shrinks it, and one August generation was pinned for six days by
   what looks like a leaked statement. Fixed with `journal_size_limit` plus a `TRUNCATE`
   checkpoint at open, trip end and erase-all — **verified on the P30 (field build): first launch
   took the WAL from 27 MB to 78 KB, nothing lost.** **T-179** found the pin: an expo-sqlite GC race (expo/expo#49799)
   that leaks a stepped statement; every statement is now held until finalized. ⚠ It did not
   reproduce on the P30 under stress — the fix is from source and upstream.

⚠ **Portuguese has now been seen on real hardware** (the map screen, 2026-09-22) — the line below
about it never having been on a device is retired.

⚠ ~~**The P30 runs a plain RELEASE build since 2026-09-22 evening (T-176)**~~ **Superseded 2026-09-23: a field build is installed, see the top of this file.** No Metro needed either way. To
pull its database, swap in the **field build** (release, but `run-as` allowed) with `install -r`
and swap back — tested, data kept both ways. Recipe in `docs/dev-build.md`. Current: built from
`e1b1af1` (T-178/T-179/T-180 in, **80 places**), installed 21:23; last pull before it is `Madeira-fieldwork/p30-2026-09-22d/`.
⚠⚠ **T-177: on that phone the map sometimes never appears** (2 of 9 launches) — blank grey, no
wordmark, recorder unaffected. Not reproducible on demand; the signature is in the task. ⚠ `adb backup` does **not** work on that
phone — it writes an empty file. The phone has **no SIM**: recording needs no internet, the map
does.

## The cheapest thing that would change the most

⚠ **The project lead has an iPhone 15 and can run Sensor Logger.** That answers the *physics* half
— how far GPS wanders under canopy, how often it drops (T-018/T-019/T-020) — **which is what every
threshold in the trace chapter is guessing at.** The importer is built:

```bash
node tools/import-sensor-logger.mjs <unzipped-export-dir> --name levada-do-rei
node tools/preview-trace.mjs --fixes tools/fixtures/levada-do-rei.json --sweep
```

⚠ The parser has **never seen a real export** — columns are matched from plausible names, and a
failure prints the headers it saw. ⚠ `--fixes` prints **no deviation number**: a real walk has no
ground truth.

## Open, and waiting on the project lead

- **T-160a** ⚠⚠ **A German speaker must read `app/src/i18n/strings.ts`** before the German store
  listing. The translations were drafted by the assistant; nobody here speaks German. **English and
  Portuguese can ship first.**
- **T-160b** the Portuguese privacy policy wants the project lead's eye — they are the only person
  here who can judge it.
- **D-074** needs a **TMview / INPI** conflict search on "Proa". The store-and-web screen was done;
  the trademark registers were not.
- **T-159** whether the timelapse video sits behind the paywall.
- **OD-12** ✅ **Decided: build the replay first, keep the video.** **The replay ships (T-105e)**
  — passport → *Watch your trip* — and since **D-076 it is the real Google map**, not a drawing.
  ⚠⚠ **Nobody has seen it move, and now nobody can without a device**: the workbench has no map,
  so its replay stage was deleted rather than left showing a picture the app does not draw.
  **Smoothness, the stamp pop and the 10-second length are all unjudged.** *(The camera is no
  longer among them: there is no threshold any more — the map eases itself between the
  storyboard's keyframes — and the camera used to travel **zero metres**, measured, because its
  window was counted in vertices on an already-simplified trace. Both fixed 2026-08-18.)*
- **T-105b** ⚠ **the exported video got harder, not easier (D-076).** Encoding the film now means
  encoding **Google's map**, which renders on its own surface — `captureRef` over it is unreliable
  and `expo-maps` may not expose `snapshot()` at all. **Treat it as an open spike.** ⚠ And the
  attribution must survive: the wordmark may not be cropped or covered, and **nobody has checked
  whether the replay's hero number collides with it.** *(The old 9:16 empty-frame problem is gone
  — with a map under the trace there is no empty ground to fill.)*
  `node tools/preview-film.mjs` → geometry only, **no basemap** — that is the preview, not the app
- **T-164** the **import** request (Health / Strava / Timeline / GPX). ⚠ Recommended v1 subset is
  **a file the user hands us and nothing else** — Strava is OAuth, an API and a third party.
  ⚠⚠ And the decision that comes first is **whether an imported track may earn a stamp at all**.
- **D-075** ⚠ **Somebody has to look at the padlock.** Its geometry and colours are measured; its
  *appearance* is not, and the question a test cannot answer is whether a **locked** sticker is
  obviously different from one that was **never collected**. If they read the same at arm's
  length, the app is quietly denying visits. Workbench scenario **"23 stamps — free tier
  (T-155)"** — `npm --prefix app run web`.

## ⚠ Mid-flight when the last session ended — read before touching stamps

**T-158, the rank medal, is mid-design.** The rank *logic* is done and shipped
(`passport/stampTier.ts`, 13 tests; the passport button wears it). **The artwork is not**, and
`TIER_METAL`'s five flat fills in that file are the **superseded** answer.

Four rounds of sketches live in `tools/preview-rank.mjs` → `node tools/preview-rank.mjs` →
`tools/out/rank.html`. **Nothing has been promoted into `app/`.**

⚠⚠ **The one insight worth not re-deriving.** The project lead rejected a dense design for looking
like a poker chip, then rejected the sparse replacements for not feeling premium — and named why:
*"não por parecer uma ficha de poker mas por parecer mais exclusiva e detalhada"*. **Density is
what feels premium; only the grammar was the chip.** The two devices that spelled *casino* were
**evenly spaced dots at the rim** and **uniform spokes crossing the whole face**. Both are gone —
replaced by an overlapping twisted cord and a starburst confined to the well with alternating ray
lengths — and the density is kept.

⚠ **Next action is not code: somebody opens `tools/out/rank.html` and says what survives.** Then
promote the chosen seal into a pure module with a second renderer.

⚠ **No SVG filters in whatever gets promoted.** `feGaussianBlur` is unreliable in
`react-native-svg` on Android; shadow is an offset copy, deboss is three passes, sheen is a
gradient.

## Next tasks, in the order that makes sense

⚠⚠ **Superseded 2026-09-23 by *Release readiness* at the top of `TASKS.md`** (T-182–T-208),
the plan from `docs/archive/app-review-2026-09-22.md` (7/20). **The six decisions T-182–T-187 are the
project lead's and gate most of it.** The list below still stands, placed inside that plan:
T-156 waits on T-182, and T-158 is parked until Gate R1.

1. **T-156** — Play Billing. `entitlementStore.setUnlocked` is the seam and nothing calls it, so
   **today no user can pay.** ⚠ It is also the first network call the app makes on its own
   account: T-156's own notes list the privacy copy that has to be reworded before it ships.
2. **T-158** — make the stamps worth buying. All the revenue rests on them now (D-072). ⚠ It is
   *deferred by the project lead* — **do not start it without asking**, whatever this list said
   before.
3. **T-161/T-162** — ship the listing; screenshots from a **real** trip.

## Traps. Each cost a session, and none was visible from the tests

- ⚠⚠ **T-242 — the recorder went silent after a cold start with deliveries waiting.**
  expo-task-manager 57 dropped its own registration; fixed with upstream's 58.0.8 change in
  `app/patches/`. **Expo modules ship prebuilt AARs:** a patch to their source does nothing
  unless the module is in `package.json`'s `expo.autolinking.android.buildFromSource`. Check the
  compiled class (`javap`), not the source. **Before trusting the recorder, count `Handling`
  against `Finished task` in `adb logcat -s TaskService`.**

- ⚠⚠ **The map drew the UNCLEANED trace for a month — T-167, ✅ fixed 2026-09-22.**
  `NativeMapScreen` called `splitIntoSegments` (raw) while `traceCleanup.ts` reached the souvenir
  card and every preview tool — **so everything anybody previewed was clean and the phone never
  was.** The Google screen (Aug 14) predates the cleanup (Aug 16), which was wired into
  `buildTrace`, whose only caller is now `app/attic/`. **Same shape as T-145**: nothing tests a
  screen, so 644 tests could not see it; the project lead found it by looking at the app.
  **`map/traceDrawn.test.ts` is now the guard**, and it was verified by reintroducing the bug.
  ⚠ **The lesson outlives the fix:** when a pure module is replaced by a different renderer,
  check what the *new* screen calls — the old one keeps the correct call and keeps passing.
  ⚠ **Three causes remain and are NOT fixed** — miter joints, the hairline's false precision,
  and no snapping: `docs/archive/trace-fidelity.md`, **D-082 (Provisional)**, T-168/T-169/T-170.
- ⚠ **`expo-maps` polylines take four properties and no more** — `points`, `color`, `geodesic`,
  `width` (`GoogleMapsView.kt:158`). **No dash pattern** (so the dashed-bridge idea in
  `traceGeoJson.ts:112` is not buildable), no joint type (miter, which turns a 1.3° corner into a
  ~480 px spike), no caps, no zIndex. Alpha *does* work. Check this file before designing anything
  that draws a line.
- ⚠⚠ **T-145 — nothing started geofence monitoring, so no stamp could ever be awarded.** 399
  passing tests could not see it. **If you are about to trust a subsystem because its tests pass,
  read this one first.** ⚠ **T-155 was the same shape**, and is now guarded: `freeTier.test.ts`
  fails the build if the recorder or the award pass so much as imports `entitlement/`. **The free
  tier gates a display and nothing else** — the app monitors all sixty geofences and writes every
  award while unpaid, because that is the only thing that makes D-072's "buy later, get
  everything" true.
- ⚠⚠ **A second Android SDK on this machine breaks every Gradle build.** `ANDROID_SDK_ROOT` was set
  **persistently, at the Windows User level**, to `%LOCALAPPDATA%\Android\Sdk` — a real second SDK,
  not a stale path. Gradle sees two different SDK locations, refuses to choose, and **fails during
  configuration** with *"Several environment variables and/or system properties contain different
  paths to the SDK"*. The env block below did not clear it, so the documented commands failed here.
  ⚠ **The message does not name the cause:** it aborts while evaluating the root project, so it
  blames `android/build.gradle` line 24 and `com.facebook.react.rootproject`. Removed from the User
  environment 2026-08-28; `unset ANDROID_SDK_ROOT` added to the env block so a machine that still
  has one set is not blocked.
- ⚠⚠ **`-gpu host` renders the Google map as PURE BLACK.** No error, no wordmark. It reads as a
  broken app. `tools/run-emulator.sh` defaults to swiftshader; `MADEIRA_COLD=1` forces a cold boot.
  ⚠ **If the map is black, cold-boot before debugging the app.**
- ⚠ **Grey map ≠ black map.** Grey grid **with** the Google wordmark = the **API key** (restricted
  by package name **and** SHA-1 — see `docs/dev-build.md`). Pure black = the GPU.
- ⚠ **Before publishing:** Google re-signs uploads, so a second SHA-1 entry is needed on the Maps
  key or **the map is grey for every real user** while working perfectly in your builds.
- ⚠ **T-147 — Google's own dark map needs the *latest* renderer.** The emulator only ever loads
  LEGACY. `adb logcat -s Proa` says which.
- ⚠ **A constant most callers ignore is not a constant.** Renaming the app found **five** hardcoded
  copies of the name, and the first version of `brand.test.ts` missed the **permission dialogs in
  `app.json`** — the most user-visible text in the app. `brand.test.ts` now covers both.
- ⚠ **`app/attic/` is kept, not compiled.** The MapLibre map lives there since 2026-08-18
  (D-057 amended): nothing deleted, excluded from `tsconfig`, dependency gone. It was **a fifth of
  the download for a screen no code path could reach**. ⚠ It is **not type-checked** and will rot —
  `app/attic/README.md` says what reviving it would take.
- ⚠ **A catalogue most callers ignore is not a catalogue.** T-160 was written up as done with
  **ten accessibility labels still in English** and `SettingsView` spelling out *"Use the light
  map"* beside three keys that already existed. `i18nCoverage.test.ts` now fails the build for
  both. ⚠ Its blind spot is text inside `{}` — that is where the passport's hero label hid.
- ⚠ **Pure modules may not import `i18n/index.ts`** — it reaches `expo-localization` and would
  break every Node test. They take a `Language` parameter, like they take `nowMs`.
- ⚠ **The workbench cannot see `hitSlop`.** A measured tap target may be a lie.
- ⚠ **Hermes lacks `Intl.DateTimeFormat.formatRange`**, and stores accented strings as UTF-16 —
  grepping the bundle for a Portuguese name says it is missing when it is not.
- **On the emulator, record on the `driving` profile** (D-047). **`adb root` drops `adb reverse`.**
- **Never state a measured-sounding number that was not measured.** The battery figure is `null` on
  purpose and a test keeps it that way (D-041).
- **Check the measurement ran.** If a result does not move when the input changes, suspect the probe.

## Building and verifying

```bash
cd app && npm test          # 774 tests
cd app && npx tsc --noEmit  # strict

export ANDROID_HOME=$(pwd)/tools/android-sdk
unset ANDROID_SDK_ROOT      # ⚠ see below -- without this, gradle refuses to configure
export JAVA_HOME=$(pwd)/tools/jdk/jdk-21.0.12+8
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"
bash tools/run-emulator.sh          # then, in another shell:
cd app && npm run android           # ~4 min cold; rebuild after any native dep
bash tools/screenshot.sh <name>
bash tools/replay-route.sh tools/routes/funchal-seafront.txt
```

⚠ **A Google Maps API key is needed to see a map at all** — `app/.env.example` → `app/.env`, and
it must be restricted to `com.proa.madeira`. `docs/dev-build.md` has the click path.

⚠ **`expo-localization` is a config plugin**, so the i18n work needs `npx expo prebuild` and a
rebuild before any of it exists on the device. **That build was still running when this session
ended — Portuguese has NOT been seen on a device.** The emulator's locale is already set to
`pt-PT`, so launching the new build should show it.

## Content and preview tools

```bash
node tools/validate-content.mjs        # run after any content edit
node tools/build-regions.mjs --assign  # boundaries → regions.json
node tools/build-levadas.mjs           # levada courses
node tools/levada-routes.mjs           # PR numbers and derived durations
node tools/preview-trace.mjs --sweep   # trace cleanup, drawn to a PNG
node tools/preview-souvenir.mjs        # the share card to an SVG
node tools/preview-film.mjs            # the film, as a contact sheet of frames
node tools/preview-tour.mjs            # ⭐ THE WHOLE PRODUCT ON ONE PAGE — start here
```

## Where things are written down

**The documents are the source of truth, not this file and not chat history.**

| | |
|---|---|
| `CONTEXT.md` | The *why*. §6 conventions, **§9 the doc protocol you must follow** |
| `DECISIONS.md` | Index of 74 decisions. Full text in `docs/decisions-full.md` |
| `TASKS.md` | The checklist. Post-mortems in `docs/task-notes.md` |
| `PROJECT_PLAN.md` | Phases, and the open questions **OD-5/8/9/10/11** (OD-4 is resolved) |
| `docs/field-notes.md` | ⚠ What real walks taught. The only measured facts in the project |
| `docs/design-brief.md` | Read before touching anything that renders. §7 is the name |
| `docs/archive/monetization-options.md` | OD-4's research, three parts |
| `marketing/archive/marketing-plan.md` | ASO, and the drafted store listing |

**Read D-032 before starting anything large** — it cuts map matching from v1.
