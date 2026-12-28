# Tasks done

The finished tasks moved out of `TASKS.md` on 2026-12-15, each under the section heading it
sat under there, with its notes whole. IDs are unchanged: `grep -n "T-145" docs/tasks-done.md`.
Sections whose every task was done also carry their intro text here. Post-mortems are in
`docs/task-notes.md`; the open tasks stay in `TASKS.md`.

---

## ⚠⚠ CURRENT PRIORITY: the execution plan to exceed WalkNYC (2026-10-06)

- [x] **T-395** **A motion permission given after the wake was armed is used at once.** Done 2026-12-28, on
      `main` and the P30, not in Play. A first install arms the wake on the way back from the
      *always* screen and asks for motion next; the consumer asked Google for labels only in `didRegister`,
      and Expo calls `setOptions` for a task already there. So no *still* label came, and a stop on driving
      could not sleep, until the process restarted. Now `ensureMotionWake` arms again once the permission is
      there (on the dialog's yes, or at the next return when given in Android's settings), and `setOptions`
      asks Google. Both halves are needed. **Seen on the emulator** (Android 14), a first install each time,
      in `dumpsys activity intents`: before, no `madeira-motion-wake` request after the yes, and one after a
      restart; fixed, it is there at once in the same process, and a *still* label began a still check 1 s
      later. Four tests. **On the P30, 17:38 the same day**
      (field build of `a51b58f`, database backed up first, nothing lost): permission taken away, app opened,
      permission given back, app reopened in the same process, and the diary has *motion wake armed* a second
      time, 12 s after the first. ⚠ The pending-request list proves nothing there: Play services kept the
      request from before. The smoke test opened every screen. **Not measured:** the battery it cost, or a
      first install on a real phone.

- [x] **T-394** **A diary that cannot be written no longer costs the motion permission's answer.** Done
      2026-12-28, on `main` and the P30, not in Play. `ensureActivityUpdates` and `ensureMotionWake` wrote their line unguarded;
      a locked database read a yes as a refusal and could end *Começar passeio* in an error. Test turned on.
      With T-395: 41 breaks in a scratch copy, all caught.

- [x] **T-393** **Tests for the motion sensors' wrapper.** Done 2026-12-28; no app code changed. 15 tests on
      `activityRecognition.ts`: an iPhone, a build without the module and a native side that breaks all answer
      no; when the permission is asked; registering again every two minutes; the wake armed once; alarms; the
      queue. The native module is a stand-in, the diary is real. 32 breaks in a scratch copy, all caught.
      **Found: T-394 and T-395**, fixed the same day. **It cannot
      show** what the Kotlin half or Play services do.

- [x] **T-392** **Tests for how the recorder is joined to the phone.** Done 2026-12-28; no app code changed. 15
      tests on `recorder.ts`: a batch is stored before anything else looks at it, the profile and a still
      check survive the app being killed, wake looks by alarm or timer, a GPS that never answers, a refused
      change, D-008. Real tables, sink and settings; the GPS, alarms, provider, places and stamp
      announcer are stand-ins. 36 breaks in a scratch copy, all caught. No fault found. **It cannot show**
      that Android runs the alarm or wakes the app: only a phone can.

- [x] **T-391** **Recording starts even when the outing's note cannot be stored.** Done 2026-12-28, on `main`
      and the P30, not in Play. `buildOptions` awaited `setOutingAwakeApplied` before asking Android,
      so a locked database stopped the start and every profile change. Now noted in the diary and passed
      over. Guarded there and not in `trackingSettings`, so the failure is still written down. Lost, the note
      can leave an outing sampling as walking for longer. Two tests, seen failing first. **Left as it is:**
      with no write possible at all, the diary line after the start still throws (`HANDOFF.md`).

- [x] **T-390** **Tests for what is asked of the phone's location.** Done 2026-12-28; no app code changed. 21
      tests on `ExpoLocationProvider`: each profile's figures as Android and an iPhone receive them, a running
      recorder replaced and never stopped, every permission path, regions and their limit. `expo-location`
      and `react-native` are stand-ins, the settings and tables are real; `installFakes` can now be added to.
      30 breaks in a scratch copy, all caught (one after adding a case). **Found: T-391**, fixed the
      same day. **It cannot show** what a phone does with the options: only a phone can.

- [x] **T-389** **A stop that a late fix could undo.** Done 2026-12-28, on `main` and the P30, not
      in Play. `noteRecordedPosition` still asks outside the queue, so a batch never waits for nothing, and
      asks again inside it before rebuilding (`backstopReason`). Moving the whole question inside was
      rejected: every batch would wait for any rebuild under way. Three tests, seen failing first. Two
      batches at once now rebuild once, not twice. The fault as found:
      **28 Dec 2026, found by T-388.** `noteRecordedPosition` decides outside the queue on purpose (every batch
      asks, and must not wait for a rebuild). If `stopGeofences` is under way, it still reads the old anchor, and
      its rebuild queues behind the stop. It needs a batch in flight as recording stops (the switch turned off, or
      an outing ended with automatic off), the user past 75% of the anchor's radius, and a minute since the last
      rebuild. **What it costs:** the places stay watched with recording off; an arrival would open a trip and could
      award a stamp for a walk the user chose not to record (D-010). A launch does not clear it: with nothing
      allowed and no task registered, `recordingAction` is `none`. From reading the code; not seen on a phone.

- [x] **T-388** **Tests for which places are watched.** Done 2026-12-28; no app code changed. 21 tests on
      `geofenceManager`, on `fakeDatabase.ts` with the OS's region list added; a relaunch is a fresh copy
      of the module on the same database. Held: a failure never empties what is watched, stopped stays
      stopped across launches, a missed anchor exit is repaired, the later of two rebuilds wins. 26 breaks
      in a scratch copy: 25 caught, one changes nothing (`shouldRebuild` repeats the null anchor check).
      **Found: T-389**, fixed the same day.

- [x] **T-387** **The diary counts a retried batch once.** Done 2026-12-28, on `main` and the P30,
      not in Play. After a released handle `insertFixes` runs its transaction again, and the count kept
      the undone try (*4 fixes* for 3). Reset inside the transaction; the T-142 test failed first. Stored
      fixes were always right. `insertSamples` has the same shape, left alone: nothing calls it in v1
      (D-050) and its count is not read.

- [x] **T-386** **Tests for how positions are saved.** Done 2026-12-28; no app code changed. 21 tests on
      `recordingSink`: nothing lost, stored twice or filed in the wrong trip, through bursts, an erase, a
      full disk and a released handle. `recording/fakeDatabase.ts` runs the shipped migrations, DAOs and
      queue on Node's SQLite, because table fakes would have hidden the SQL, where much of the rule lives;
      every statement yields, so overlap is real. The lapsed trip path is off as shipped (D-088), so it is
      tested with the old three days switched on. 28 breaks in a scratch copy, all caught.
      **Found:** the diary overcounted a retried batch (`insertFixes`), fixed in T-387. **It cannot show**
      `expo-sqlite`'s own faults on a phone. ⚠ A batch that fails to write is dropped with a diary
      line and not tried again, as designed; the tests hold that it is all or nothing.

- [x] **T-385** **Tests for the recorder's glue.** Done 2026-12-28; no app code changed. 54 tests on
      `samplingGate`, `tripRecording`, `backgroundTasks`, `walkSession` and `recorderHealth`, which own
      the order of calls, where T-145, T-173 and T-174 hid. `recording/fakePhone.ts` replaces only the
      provider, the tables and the OS, each fake typed against its module, and logs every call; the
      five files and the pure modules are the real ones. Chosen over passing the phone in as an
      argument (as `recorderCore` does), which would have meant editing the recorder. Checked by
      breaking the code 37 ways in a scratch copy: every break failed a test. No bug found.
      **It cannot show** that Android or the P30 behaves as the fake does, and
      `ExpoLocationProvider`, `recordingSink`, `recorder.ts` and `geofenceManager` still have none.

- [x] **T-331** **Short stamp names for the 11 cut on the band (draft for the lead, 1 Dec).** From
      the polish walk on the P30 (`tools/out/polish-walk-2026-12-01-*.png`, item 7). Two viewpoints
      fixed in code (`bandLabel` drops *Miradouro da* only when the name would be cut, tested).
      The other 11 need a chosen name: drafted in `docs/archive/stamp-band-names-draft.md`, each checked with
      `labelFitsBand`; awaits the lead's veto, then a `bandName` content field.
      **9 Dec, the lead: "All as drafted".** `bandName` on the 11 in `content/pois.json`, parsed
      as decoration by `contentPack`, carried by `designFor`'s fourth argument into the design and
      printed by `stampElements` before `bandLabel`. The app reaches it through `ui/placeDesign.ts`
      (`getBandName` in `poiCatalogue`), so `designFor` stays content free (D-017); the paywall's
      samples count these names as whole. `validate-content.mjs` warns when one is still cut or not
      needed (both seen firing on a scratch copy). 1,408 tests. `tools/preview-band-names.mjs`
      draws the 11 before and after by what ships: all print whole (*PORTO MONIZ*, *SÃO VICENTE*
      take the band's smaller second line). **On the P30 9 Dec 15:26** as a field build of c175703
      (backup `p30-2026-12-09-before-t331`, integrity ok): the Tornos trophy's Funchal medal reads
      *MONTE PALACE* and *JARDIM BOTÂNICO*, both cut that morning
      (`tools/out/t331-band-names-trophy-p30.png`). Not in Play. **Left:** a store build.
      **Closed 28 Dec 2026:** live in version 21 (1.0.4), 23 Dec.
- [x] **T-358** **Trip totals in one tap (8 Dec, the lead: "Yes, go ahead"; D-116).** Asked over the
      map once per ended trip; one POST of totals to `server/stats-inbox/` (Cloudflare Worker + D1),
      with a stats page for the lead. Pure payload `souvenir/tripTotals.ts`, sender
      `souvenir/sendTotals.ts`, card `ui/TotalsAsk.tsx`. Privacy policy rewritten. Worker deployed 8 Dec at
      `bruma-stats-inbox.slimiedu.workers.dev` (password in `server/stats-inbox/.stats-key`,
      not in git), tested: report 204, extra key 400, page 401 without password. Data safety
      updated 8 Dec (App activity, Other actions: collected, optional, analytics, not shared),
      sent for review on its own. **Seen 9 Dec on the emulator** (field build of 13ba0ac, its test
      trip ended an hour back with `sqlite3`): the card over the map reads *Estradas acesas: 155 km.
      Carimbos: 37. Dias: 6.*, the test data's figures; *Agora não* closed it, stored
      `askedTripIds: [2]`, and a cold start did not ask again (`tools/out/t358-totals-card-emulator.png`).
      *Partilhar* not tapped there, so the emulator's test totals stay out of the real inbox.
      **On the P30 9 Dec 10:32** as a field build of 13ba0ac (backup `p30-2026-12-09-before-t358`,
      integrity ok), smoke passes. ⚠ **The P30 will not show it:** its trip 31 has been open since
      November (the lead lives here), and the card asks only about an ended trip. The first real
      ask comes from a visitor's phone. **Left:** a store build.
      **Closed 28 Dec 2026:** live since version 21 at the latest; the first real report came on 26 Dec (T-381).
- [x] **T-369** **TripVideo: the island turns under the mist (16 Dec, the lead approved the look).** Spec,
      prompts and prototype in `docs/tripvideo/` (reference frames kept out of git). Supersedes T-368;
      decision D-119 (**Provisional**). Phase 1 done 16 Dec: spec checked against the code, plan below.
      Plan: (2) look in the browser: sea, ground, mist, glowing route, orbit camera, timing in pure
      modules, contact sheet beside the approved frames; (3) words in three languages, Inter, stamps,
      safe area, no dates, credits, privacy tests (line and mist), every trip type; (4) P30 field build,
      export time and APK size measured. Spec errors found: see D-119. All four spec decisions answered 16 Dec (D-119).
      **Phase 2 done 16 Dec, browser only, no APK:** timing in `tripTimeline.ts`, the turn in
      `videoCamera.orbitBearings` (one way or a 30 degree swing, 55 deg/s cap, north up by 14.2 s) and
      `zoomToHoldPoints` (holds turned), mist in `videoMist.ts`, baked per island by `tools/bake-mist.mjs`
      into `content/mist/`, the dark sea in `videoPalette.applyTripLook`, the renderer drapes and clears it.
      Contact sheets beside the approved frames: `node tools/preview-trip-video.mjs [--shape south]`.
      Old words off but the credit; the save screen's choices still there (phase 3). Not wired on the phone:
      the app does not pass the mist textures yet. Open: the close holds the trip, not the whole island
      (a south trip's close crops the west); the ridge rule is not checked; mist PNG 1 MB.
      **Phase 3 done 16 and 17 Dec, browser only:** overlay (`videoOverlay.ts`, Inter in the renderer,
      words in three languages, EN/DE drafts), stamps as SVG from `stampSvg.ts`, no dates (file name
      `videoFileName.ts`), credits on the last card only (the lead, 17 Dec), road share
      `carRoadShare.ts`, privacy tests incl. the mist (`videoPrivacy.test.ts`, found a 0.9 m leak).
      Camera holds the whole island, swings gently, never stalls (D-119). Renderer: short trips' roads
      vanished at island scale, overlapping loads made two maps; both fixed. Checks: all 7 trip types
      in one page, `node tools/preview-trip-video.mjs` (safe area and a road in every shot, in
      report.json); motion, `node tools/video-motion-check.mjs --jobs tools/out/trip-video` or `--db`.
      **Phase 4, 17 Dec: on the P30** as field build `bruma-field-t369-7235c41.apk` (backup
      `p30-2026-12-17-before-t369`, integrity ok; video sheet `tools/out/trip-video/p30/`). The app
      passes the mist (`mistFiles.generated.ts`, written by `bake-mist.mjs`). Found on the phone
      over DevTools: ⚠ a `.png` asset ships as a drawable, which expo-asset gives as a name, not a
      file, and the copy failed silently, so the textures are `.texture` (PNG inside) and
      `ensureCopied` throws now; the road source's `tolerance: 0` kept all 52,853 of the whole trip's
      segments and its preview fell to 19 fps; pieces are now joined to outlast the default
      simplification (`renderer.buildRoads`). Measured against T-367j, same phone, both field builds:
      preview, whole trip 29.2/29.1 fps to 52.9/53.6 (stalls over 100 ms 26 to 2 in 20 s), the 8 Dec
      day 56.2/55.3 to 56.2/55.3, none over 100 ms; export, whole trip 1,093 frames in 56.1 s to
      900 in 38.6 s, the day 657 in 32.1 s to 900 in 19.7 s; APK 43.64 to 44.30 MB (mist 0.63 MB after
      zeroing colour under transparent pixels). Checked on the lead's trips (all 24 days with road and
      the whole trip): pieces too short for MapLibre are dropped (0 to 42 a day, 253 on the trip) but
      every one lies within 150 m (a pixel) of kept road, and side by side with no simplification no
      road breaks. **The lead's yes 21 Dec; in version 21 (T-371).** D-118 no
      longer blocks a store build (the lead, 16 Dec).
      **Closed 28 Dec 2026:** live in version 21 (1.0.4), 23 Dec. Refined by T-373 to T-379.
- [x] **T-368** **The trip video recomposed: reverted (16 Dec). Superseded by T-369.** Two passes, a "travel film" (pushed, made on
      the P30) and a feed layout (contact sheets only), both rejected by the lead; every commit reverted, the
      video back to T-367 (b2beeca). The lead's reactions, not decisions: the island must be the biggest
      thing in every frame (about 90% of the width, measured on the island's body, not São Lourenço's spit);
      no cards over the map; no "of" counts; the orange route must lead. The frame is 9:16 and the island
      about 2:1, so at 90% width it still fills only a band: the lead's call on what gives (crop, turn, or
      follow the pen) is open. Work again only on the lead's word, contact sheet first.
      **Closed 28 Dec 2026:** superseded by T-369.
- [x] **T-367** **The trip video: a map with life in it, and motion that eases (15 Dec, the lead: "the map looks
      really bland... it should be something appealing to the eye"; "the video movement is still a bit choppy, you
      can easily tell it's AI").**
      Field build on the P30 (`bruma-field-t367j.apk`), not in Play. Look in `map/videoPalette.ts`
      (**Provisional**), satellite ground (Sentinel-2 cloudless, EOX), map revision 4. Traps found:
      a missing tile inside a raster pack hangs the WebView; stale same-revision copies; Gradle kept
      the old pack. **For the lead:** watch the three videos and judge the look.
      History: `docs/task-history.md`.
      **Closed 28 Dec 2026:** superseded by T-369, which is live.
- [x] **T-362** **The app's name on the trophy picture (9 Dec, the lead).** A small *BRUMA*
      closes the captured view in `TrophyCard.tsx`, from `APP_NAME`, set like the video's mark
      (capitals, spaced 3, 14 px, muted text at 70%), so a repost without the caption still says
      where it came from. ⚠ It shows on screen too, under the medal: view-shot photographs what is
      drawn, and showing it only while capturing would flash; **the lead kept it on screen, 9 Dec.**
      ⚠ The 70% is in the colour, not
      `opacity`, which the entrance animation owns. 1,406 tests, tsc clean. **On the P30 9 Dec
      11:52** as a field build of dc9e4e5 (backup `p30-2026-12-09-before-t362`, integrity ok): the
      PNG that Partilhar sends, pulled from the cache, ends in BRUMA under the medal
      (`tools/out/t362-trophy-picture-shared-p30.png`). Not in Play. **Left:** a store build.
      **Closed 28 Dec 2026:** live in version 21 (1.0.4), 23 Dec.
- [x] **T-363** **Polish: the stamp celebration and the opening splash (11 Dec, the lead).**
      `StampNewsCard.tsx`: the stamp presses into the page as it lands (scale to 0.93 and back);
      the postmark lands softer (back 1.6 from 1.8x, was back 3 from 2.4x) with its own light
      12 ms tap; the set's bar grows from where the set stood before this stamp (was always from
      75%); the beats no longer overlap (the rank arrived while the counter turned over); title
      grows from 0.6, not 0; name, rank and buttons ease in with a little rise; confetti in three
      sizes and turning over as it falls. ⚠ **The buttons were pressable while invisible**: a tap
      during the drop could open the unlock sheet unseen; they now take touches only once shown
      (2.9 s, at once with remove animations on). `AnimatedSplash.tsx`: the name follows the road
      over its second half, rising 6 dp, instead of fading from the first frame; the waiting
      breath dims to 0.55, not 0.35, which read as a flicker. tsc clean, 1,414 tests. **Not yet
      seen on a phone**: timing is judged by eye. **On the P30 11 Dec 08:54** as a field build of
      3c454ab (backup `p30-2026-12-11-before-t363`, integrity ok; APK kept as
      `Madeira-fieldwork/apks/bruma-field-3c454ab-t363.apk`): launches, no crash, data kept. The
      lead to look at the splash and the next stamp. Not in Play.
      **Closed 28 Dec 2026:** live in version 21 (1.0.4), 23 Dec.
- [x] **T-373** **Three faults of the trip video, from the review of 22 Dec (B1, B2, B3).** Fixed in 6164a39,
      field build `bruma-field-6164a39-t373.apk` on the P30 since 22 Dec 10:15 (backup
      `backups/p30-2026-12-22-before-t373`, integrity ok). (B1) the days are the viewer's own count, a required
      field of the job: the whole trip's preview says 26 dias at the opening and on the last card, as the viewer
      and the passport do; a day's file says 1 dia. (B2) a day whose road the masks took whole says so
      (`share.refusal.ends.day`), seen on 1 Dec; nothing recorded keeps its message, by test only. (B3)
      `keepScreenOn` follows the export: on the P30 the flag is set while saving and gone after a save, a cancel
      and leaving the screen midway; the failure path shares the same line and was not provoked. A locked
      screen during an export is still untested. 1,472 tests. **Left:** a store build (version 22), the lead's word.
      **Closed 28 Dec 2026:** live in version 22 (1.0.5), 24 Dec.
- [x] **T-378** **The first replay after a start: 21 to 26 s, now 2.3 s (P30, 23 Dec, the lead: "Build the fix").**
      `exportRoadSegments` matched the whole masked trip again in every process, and the passport and the
      replay each ran a copy at once. Now one at a time, and the chains are kept in `export_match`
      (migration 6). ⚠ The map's resume rule is not enough: the masked trace also loses fixes behind it (a new
      day's end near an old road), so each resume point carries a mark of the fixes before it
      (`exportStore.ts`), and today's masks still cut last. The lead's trip matched evening by evening, 68
      days, gives the same roads as from scratch (centimetre rounding), 1 to 6% of the fixes matched again on
      a typical day. P30: nothing kept yet 9.8 s, then 2.3 s; the passport's slow half 26 to about 5 s.
      1,502 tests. ⚠ Installing by script: wait for the install to settle before `am start`, or EMUI
      closes the app and its recording. `bruma-field-t378.apk`, backup `p30-2026-12-23-before-t378`.
      **Closed 28 Dec 2026:** live in version 22 (1.0.5), 24 Dec.
- [x] **T-380** **Version 22 (1.0.5) for the Play Store (24 Dec, the lead: "Build version 22").** Version 21 plus
      T-373 to T-379. **`bruma-1.0.5-vc22.aab`** (`Madeira-fieldwork/apks/`) from 6ae4b76, SHA-256
      `6223ad93b5384f1478e8ddab72726af7e9dcec91fcebe1cd8d8d1426c61d1e2e`, 70.2 MB, upload key
      `87:5F:7F…47:61`, four ABIs, R8 on (DEX 11.9 MB), both keep rules hold, not debuggable, permissions as 21;
      mapping `bruma-1.0.5-vc22-mapping.txt`. Built with three uncommitted files of another session in
      `app/src`: comments only, their code compared with the commit's and the same. Notes
      `store/release-notes/vc22.txt`, seven languages, 341 to 383 characters. 1,503 tests. **Smoke passed
      24 Dec** on the P30 (backup `backups/p30-2026-12-24-before-vc22`, integrity ok): every screen, the trip video ready. `bruma-field-vc22.apk` (same JS bundle, SHA-256 `72e10d74…`) differs from the build
      the P30 has run since 23 Dec (T-379) only in the manifest and `app.config`, the version.
      **Uploaded by the lead 24 Dec.** **Left:** live on Play
      (not seen yet), then the walk button on the lead's Xiaomi (T-376).
      **Closed 28 Dec 2026:** live on Play since 24 Dec. The Xiaomi check is in T-376.
- [x] **T-379** **The island twitched in the video's last seconds (23 Dec, the lead: "it looks like it is
      reloading").** Found in their saved video, 17 Oct: MapLibre picks its tiles by the zoom alone, and the
      ending pulls back past a level and comes in again, so the whole ground went soft at 12.2 s and sharp at
      14.0 s, in one frame each. `renderer.js` `planDetail`/`holdDetail`: the ground's pictures and the relief
      keep the level the nearest frame needs, at most one finer than the last card's. Under it, a second
      one: the camera stands on the ground under the frame's middle, so it rode over every ridge (up to 220 m
      in one frame) and the whole picture stepped aside. `glideCamera` reads those heights once and
      smooths them (now under 40 m a frame). Holding the height's level alone was tried first: it moved the
      bump to other days. Measured frame against frame on three real days and two made-up trips: only the
      planned cut at 2 s and the mist's own steps are left. 1,503 tests, six made-up
      trips scanned frame by frame. On the P30 (`bruma-field-t379.apk`, backup `backups/p30-2026-12-23-before-t379`):
      17 Oct's preview, two whole loops, 4.8 and 5.8% janky, 99th percentile 26 and 23 ms; the first play after
      the install was rougher (11.6%, 125 ms). Not saved with it, so no saved file has been measured. The lead, 23 Dec: "Looks right". **Left:** version 22.
      **Closed 28 Dec 2026:** live in version 22 (1.0.5), 24 Dec.
- [x] **T-377** **A day's road higher and closer, seen from the side that shows it; a calmer last card (23 Dec,
      the lead, from stills: "C for the road and A for the last card").** D-119 amended. (1) `closerToTheDay`:
      the road fills the width (at most 2.5 levels nearer) and rests above the Reels caption; the frame's top
      fades into the sea behind the words (`shade`). Every day's video, never a whole trip's. (2) **The levada
      behind the mountains (the lead):** the camera knew where a road was, not the ground round it. The
      Levada do Furado is on a north face, south of the island's middle, so it was seen from the south, 49%
      of it in sight. `videoRelief.ts` walks the sight lines over a 150 m grid of heights
      (`content/mist/*-heights.json`, `bake-mist.mjs`); under 60% in sight, the camera makes one turn past
      the clearest side. Now 92%; six of the 18 levadas gain the turn, none stays under 67% (on the finest relief). A
      200 m grid missed the Furado. Applies to whole trips too. (3) "Por onde andei" on one line, the island
      clear of *Feito com Bruma*. 1,491 tests; every frame of six made-up trips scanned: no black, no stamp
      cut or over the words. **On the P30 23 Dec** (`bruma-field-t377.apk`, with T-376; backup
      `backups/p30-2026-12-23-before-t377`): 15 Dec's preview, 2 km, 361 frames in about 6 s, 4.7% janky, 99th
      percentile 21 ms (field build). The lead on the motion, 23 Dec: "looks right"; **not on where the stamp pops up**:
      stills of three other places (`tools/preview-stamp-choices.mjs`, `stamp-choices.jpg`); chosen: A, 88 pt (was 151), just above its
      ring. Seen on the P30 on a real day (5 Dec), which the made-up trips had hidden: the Levada dos Tornos
      landed on its first geofence, 5.4 km from where it was earned, half off the frame. `videoStampSpot.ts`:
      a stamp lands on the geofence it was earned at, else on the drawn road at that moment (of the lead's 32
      stamps, 3 change geofence, 1 goes to the road); with no room above, it slides round the ring to the side
      with less road. 1,498 tests, every frame scanned again, 5 Dec seen right (`bruma-field-t377-stamp.apk`).
      The first replay's 26 s wait: T-378. **A turning day saved on the P30
      (17 Oct, 124 km, 10 stamps in the database, 9 counted):** 900 frames, 1080 x 1920 at 60, in 22.6 s, no
      frame dropped, black or frozen. Seen in it, not changed: 3 of the 9 stamps land (a stamp waits for the
      one before). **Changed after it, the lead from stills ("Build B"):** the road may rise to just under the
      words (`DAY_ROAD_TOP` 205, was 262), so an island seen end on is up to about 40% bigger; and a name goes
      under its place where a landing stamp's ring would be written over (`labelBelow`). Of the lead's 23 days
      with a road, 4 change (10, 17 and 18 Oct, 21 Nov); the zoom moves at most 0.82 levels a second on
      them, was 0.72. 1,503 tests, six made-up trips scanned frame by frame, 17 Oct's preview seen on the P30
      (`bruma-field-t377b.apk`, backup `backups/p30-2026-12-23-before-t377-closer`); not saved again with it.
      The lead on the motion: "Looks right". **Left:** version 22. ⚠ Found, not touched: Porto Santo's opening has land up at the title.
      **Closed 28 Dec 2026:** live in version 22 (1.0.5), 24 Dec.
- [x] **T-374** **A closer camera for a day's video (22 Dec, the lead, shown the sheet: "Build it").** D-119
      amended. `videoJob.closerToTheDay`, on when the video is one day of a trip (`oneDay`, from `videoSource`).
      The lead's 24 days, `node tools/day-camera-check.mjs <db copy> 31`: road's share of the frame median 28 to
      49%, 5 unchanged. Layout scan of the four day types: no black, no stamp cut or over the words. Sheets
      `tools/out/trip-video/closer-*.jpg` (`preview-trip-video.mjs --compare`, then `/?compare=1`). ⚠ The Browser
      pane draws nothing while another session is on screen: open the page in headless Chrome. 1,477 tests.
      **On the P30 22 Dec** as `bruma-field-b5395b2-t374.apk` (backup `backups/p30-2026-12-22-before-t374`): 23 Nov's
      preview at 55 fps (field build, `gfxinfo`, as day videos ran before), 15 Dec exported in 20.4 s (18.6 before).
      Fixed after a first look there: the day camera came up to 9 points late into the last card. ⚠ Not fixed, and
      older than this (version 21 has it): as that card comes in, the island is still settling and its south coast
      touches the credits for about 0.3 s. **The lead
      on the motion, 22 Dec: "Looks right".** **Left:** a store build (version 22).
      **Closed 28 Dec 2026:** live in version 22 (1.0.5), 24 Dec.
- [x] **T-365** **SUPERSEDED by T-371, do not upload (21 Dec: it has T-370's stuck video).** **Version 20 (1.0.3) for the Play Store (11 Dec, the lead: "Build the version 20 AAB
      with all of this").** Carries T-313, T-314/D-117, T-322, T-328, T-331, T-361 to T-364.
      (HANDOFF had it after the lead's next drive and a SensorLogger comparison; the lead asked
      for it now.) **`bruma-1.0.3-vc20.aab`** (`Madeira-fieldwork/apks/`) from 2eab596, SHA-256
      `7c1faff7…e004549e7`, 64.8 MB, upload key `87:5F:7F…47:61`, four ABIs, R8 on (DEX 12 MB),
      both keep rules hold; mapping `bruma-1.0.3-vc20-mapping.txt`; permissions identical to 19's
      (17 read the same way). Notes `store/release-notes/vc20.txt` (409, 365, 394 characters).
      1,414 tests. Field build of the same JS bundle (SHA-256 `ce45d647…`) on the P30 09:57.
      ⚠ **Smoke not passed yet:** it ran while another session was filming a reel on the P30 with
      **demo data in the database**; the two uiautomators clashed and the stamp step failed
      (uiautomator's own crash, not Bruma's). The backup taken at 09:56 is demo data, renamed
      `p30-2026-12-11-before-vc20-DEMO-DATA-not-the-leads`; the lead's real copy is
      `Madeira-fieldwork/p30-2026-12-11-before-demo-recording` (the reel session's).
      **Smoke passed 11 Dec ~10:05** on the lead's restored data (31 trips, integrity ok, location
      on; backup `p30-2026-12-11-before-vc20-smoke`): every screen, the stamp page and the trophy
      included, no crash. **Left: the lead uploads.**
      **Closed 28 Dec 2026:** superseded by version 21 (T-371), never uploaded.
- [x] **T-361** **The trophy's Partilhar back on (9 Dec, the lead: "turn the picture share back
      on").** `SHOW_SHARE = true` in `TrophyCard.tsx`; T-327 had hidden it 24 Nov, code kept. Since
      T-359 the picture goes with *Feito com o Bruma: https://bruma.lol*. 1,406 tests, tsc clean.
      **On the P30 9 Dec 11:30** as a field build of 8768a9b (backup `p30-2026-12-09-before-t361`,
      integrity ok): the Levada dos Tornos trophy shows Partilhar, the share sheet holds the picture
      and the caption (`tools/out/t361-trophy-share-caption-p30.png`), and Gmail's compose received
      `Bruma-2026-12-09.png` (489 KB) with the caption as its body (draft discarded, nothing sent).
      ⚠ The picture itself names no app (the caption is the only branding), and the privacy
      policy's *When you share your trip* still speaks of a map picture: both untouched. ⚠ The
      install cut the T-360 session's memory measurement (T-197); tell that session before the
      next P30 install. Not in Play: version 19 was uploaded without it. **Left:** a store build.
      **Closed 28 Dec 2026:** live in version 21 (1.0.4), 23 Dec.
- [x] **T-356** **Lit pieces touching nothing: the matcher's hops drawn (8 Dec, the lead: "Yes,
      go ahead").** From T-355's finding: 19 of 1,110 lit lines touched no other (2.7 km). Re-matching
      trip 31 off the device (it reproduces the app's 19) showed two causes. **(a) Hops:** 11 of the
      15 left after (b) end at a hop (`HOP_MAX_M`), a chain stepping 25 to 50 m between roads the
      network does not join, nearly always a footway or path (a square, steps). Drawn as roads only,
      the piece beyond touched nothing. Now `hopLines` (`visitedRoads.ts`) draws each hop as a
      short straight link, ends snapped like `visitedLines`'s; `roadLinesFor` adds them to the
      drawn lines only, lengths unchanged; no matcher change, nothing rematched. Lone lines 19 to
      **5** (0.89 km). On all 21 iPhone days precision and recall at 30 m are **identical**
      (`tools/compare-sensorlogger.mjs` now draws the links too). **(b) Rejected: joining a slow
      walk's breaks** (5 to 15 min, road at most 400 m, every fix in a corridor). Recall rose on
      three days (22 Nov 96.0 to 96.7%) but precision fell on four, 24 Nov 99.3 to 98.5%: about
      480 m lit on the street beside the one walked. A tighter corridor did not help: at 60 m the
      wrong join stays, at 40 m nothing joins. The fixes cannot tell neighbouring streets apart, so
      the 5 left (e.g. 478 m on the Avenida do Mar, 31 Oct, next stretch 6.6 min and 291 m on) stay
      as recorded. Tests: a link drawn between unjoined roads, meeting both lines exactly; none
      along joined roads. 1,397 tests. **On the P30 8 Dec** as a field build (backup
      `p30-2026-12-08-before-t356`, integrity ok, recording on, no crash). ⚠ Not in Play. To see:
      the old town by hand.
      **Closed 28 Dec 2026:** live in version 21 (1.0.4), 23 Dec.
- [x] **T-355** **Lit roads as map tiles painted on the phone (7 Dec, the lead: "continue
      researching other ways to draw the roads", then "build it").**
      Lit roads painted as tiles on the phone (`LitTiles` in the expo-maps patch): 55 to 56 fps on
      zoom runs, no stall. Lone pieces come from the matcher (gaps past `MAX_BRIDGE_S`), not the
      tiles. Not in Play.
      History: `docs/task-history.md`.
      **Closed 28 Dec 2026:** live in version 21 (1.0.4), 23 Dec.
- [x] **T-319** **A more visual unlock sheet (23 Nov, sketches).** The lead: today's sheet has
      too much text and too little picture. Six directions drawn with the real art in
      `tools/out/paywall-options.html` (`tools/preview-paywall-options.mjs`): A the reveal, B
      before and after, C the collection grid, D your island, E founder, F the sets. Awaits the
      lead's choice; the chosen one is built in `UnlockSheetView` and seen on the P30.
      — **Round 2, same day:** the lead liked A, B, D, E and F (not today's, not C), so one
      swipeable sheet: a fixed bottom (dots, launch price, button, *Agora não*) under four pages,
      one picture and one line each: your stamps (B when opened from a tapped stamp, A otherwise),
      your island, the sets, founder (only while its window is open).
      `tools/out/paywall-carousel.html`.
      — ✅ **Built 23 Nov, on the P30 13:25** (D-097 amended): `UnlockSheetView` rewritten, pages
      from `unlockSheetModel().pages`, the island from `passport/islandMapArt.ts` (5 tests), the
      tapped stamp passed as `focusId` from the passport card and the new-stamp pop-up. Seen on the
      P30: reveal, island (30 of 81, *E Porto Santo também*), medals, founder; the tapped-stamp
      page seen in the workbench only (the place card on the map has no unlock to reach it).
      Found on the phone: the orbit stamps needed blur 7, not 3.4, at their size; the sketch's
      category medals do not exist in content. 1,304 tests.
      **Closed 28 Dec 2026:** live in version 21 (1.0.4), 23 Dec.
- [x] **T-310** **Version 13 for the testers.** **Built 2026-11-02** from the commit that sets
      versionCode 13 (`Madeira-fieldwork/apks/bruma-0.1.0-vc13.aab`, SHA-256 `2b31e89c…87b6`):
      store build (not beta), upload key (SHA-1 `87:5F:7F:…:47:61`), `debuggable` false, four ABIs,
      T-309 in the bundle. Its JavaScript is byte-identical to the x86_64 APK's and the P30's field
      build's. `smoke-release.mjs --internal` **passes on the P30** (field build vc13, `install -r`,
      backup `p30-2026-11-02-before-vc13-smoke`; recorder stationary after). Not on the emulator:
      another session's probe held it. Replaces 12, which was never uploaded (or is superseded).
      **Open:** the lead uploads it to the closed track (`docs/archive/closed-testing.md` §3).
      **Closed 28 Dec 2026:** superseded: the app is public since 23 Nov.
- [x] **T-298** **Version 12 for the testers, A1 of the fix plan.** **Built 2026-10-31** from
      `b84d14e` (`Madeira-fieldwork/apks/bruma-0.1.0-vc12.aab`, SHA-256 `c33f1f8f…a800`): store build
      (not beta), upload key (SHA-1 `87:5F:7F:…:47:61`), versionCode 12, `debuggable` false on the
      matching x86_64 APK, whose JavaScript is byte-identical to the AAB's. 1,244 tests.
      `smoke-release.mjs --internal` **passes on the emulator** (not on the P30: its data and field
      build stay as they are). The first run of it **failed** at *Privacy, and back*, with no crash:
      the emulator's 64 dp status bar (hole-punch camera) covered the top half of `BackBar`'s arrow,
      fixed 32 dp from the top, so a tap at its centre went to Android. Fixed in the same commit the
      passport's way (`StatusBar.currentHeight`); version 11 has the fault. The all-refused first
      run seen (T-297). **Open:** the lead uploads it to the closed track (B4); then close this.
      **Closed 28 Dec 2026:** superseded: the app is public since 23 Nov.
- [x] **T-317** **Store screenshots from a modelled month (22 Nov, started).**
      Store screenshots from a modelled month (`tools/make-demo-db.mjs`) are upload-ready in
      `store/screenshots/{en,pt,de}/`; listing text rewritten in `store/listing/*.txt` (9 Dec).
      **21 Dec: screens retaken on the P30** (version 1.0.3, demo week), green button in panel 1,
      cream passport, no place totals. `store-shots-prepare.py`, then `render-store-shots.py`.
      **22 Dec: all 15 images sent to Google for review** (en, de, pt; es, fr, nl and pl show the
      English ones), AI declaration answered "do not label" by the lead. They go live by themselves
      once approved. Upload one file at a time, or Play shuffles the order.
      Published the same day. Version 21 live 23 Dec.
      **23 Dec: the texts without place counts sent for review** in en, pt and de; the other four
      already matched `store/listing/`. **Live 23 Dec**: all seven
      languages on the public page match the files character for character.
      History: `docs/task-history.md`.
- [x] **T-372** **The privacy policy says day ends are hidden (22 Dec, the lead: "Add it and rebuild").**
      300 m round each day's start and end, in the video and in a recording sent to us; English and
      Portuguese (German shows the English). In version 21, dated 2026-12-22. **Published on
      bruma.lol 23 Dec**, once version 21 was live: 19 did not hide day ends.
- [x] **T-371** **Version 21 (1.0.4) for the Play Store (21 Dec, the lead: "Yes, prepare the build").**
      Version 20 plus T-367, T-369, T-370 and T-372 (**rebuilt 22 Dec** for T-372; the 21 Dec file
      `c23155c1…` is renamed `…OLD-policy-do-not-upload`). **`bruma-1.0.4-vc21.aab`** (`Madeira-fieldwork/apks/`) from
      7efda59, SHA-256 `25b1ee9fa7dac7d932e2ca5fc5050abf765905452f8dfd4eae39ddce2e2ad32c`, 69.6 MB, upload
      key `87:5F:7F…47:61`, four ABIs, R8 on (DEX 11.9 MB), both keep rules hold, not debuggable, the 17
      permissions of 20; mapping `bruma-1.0.4-vc21-mapping.txt`. Notes `store/release-notes/vc21.txt`
      (348, 337, 371 characters). 1,466 tests. **Smoke passed 22 Dec** on the P30, field build of the
      same JS bundle (SHA-256 `99a4215d…`; backup `backups/p30-2026-12-22-before-vc21`, integrity ok).
      The gate was repaired: the stamp step taps one not collected, and the trip video must get ready.
      **Uploaded by the lead 22 Dec, live on Play 23 Dec.**
- [x] **T-370** **The trip video stuck on *A preparar o teu vídeo* (21 Dec, seen on the P30).** The app
      had run four days in one process, the system had emptied its cache, and `prepareMapAssets`
      remembered "copied" for the life of the process, so the page read missing map packs, failed, and
      told nobody. Now `keptFiles.keptWhileIntact` checks the files are there, whole, at every call, and
      a page that cannot load says so (`onFailed`, *Algo correu mal*) and is made afresh on the next
      opening. The memory dates from August, so versions 19 and 20 carry it. On the P30 since 21 Dec
      21:06 (`bruma-field-t370.apk`, backup `backups/p30-2026-12-21-before-t370`): the video opens, and
      with the cache emptied by hand the message shows. **Closed 21 Dec 21:12
      on the lead's own trip:** same process, cache emptied, the message, and the next opening copied the
      files back and played the whole trip (389 km, 32 stamps, 14%). Not in version 20.
- [x] **T-253b** The trip viewer, WalkNYC's way (lead's choice B, a page per day; **D-099**).
      Built and seen on the P30 2026-10-06: day pages with arrows, that day's roads bright and the
      trip pale, stamp time tags, card with stamps, km that day and km on the trip. Share: masked
      roads, Google's snapshot (`takeSnapshot`, added in the expo-maps patch) under the card, one
      PNG to the share sheet; produced on the P30, but the first image lacked the card and had not
      moved to the whole trip. Both fixed, and the next image was transparent around a faint map
      (captured during Android's 300 ms image fade-in): fixed with `fadeDuration={0}` and an opaque
      frame. **Seen right on the P30 2026-10-07.** The film is reached again by ▶ in the viewer
      (screen `timelapse`), always on the dark map. ⚠ **Keep the animated film**
      (lead, 2026-10-07): WalkNYC on iOS has a separate *Replay*, "a timelapse of every block you've
      walked", dark map, blocks in green (the lead's iPhone screenshot); the Android walk viewer
      studied here has none, which is why it was wrongly marked for removal. The film is now
      unreachable until ▶ (done). L3 for T-265: controller "Eduardo 7", as Play shows the developer
      (the lead, 2026-10-07, for now), contact slimiedu@gmail.com.

- [x] **T-253** The replay starts on the trip and ends framed on it (review D2). **Done:** the map is
      born on the establish shot (`openingCamera`, the native default was 0°, 0° at zoom 10, which is
      Côte d'Ivoire); a cover hides it until `onMapLoaded` (3 s fallback when offline) and only then
      does the film start; the finale is fitted with `align: 'bottom'` so the trip rests on the
      caption (was 301 pt of sea between them in the test fixture). Seen on the P30 2026-10-06 21:53:
      Madeira in every capture, end card on the trip. **Open:** the lead asked (same day) for the
      replay to follow **WalkNYC's** closely. Its viewer is a full map, a round back button and one
      bottom card; its replay itself could not be seen, as WalkNYC on the P30 has no walk recorded.
      The establish shot also still sits high over sea.

- [x] **T-261** A list of trips. **Done 2026-10-07:** a *Viagens* section in the passport (shown
      from two trips), newest first, each with its dates, days and stamps; a tap opens it in the trip
      viewer. Listed: a trip with a stamp or at least 100 positions (`tripList.ts`, tested); on the P30
      that is 3 of 31, the other 28 being restarts from the first test days. Seen on the P30: the
      August trip opened in 6 s, its roads matched for the first time, and the home map still drew
      today's trip afterwards. A past trip offers no ▶ or *Partilhar*: both still read the trip on
      show through the export path; making them follow the chosen trip is the next step if wanted.

- [x] **T-260** The home shows where you stand among the 80. ⚠ **Built 2026-10-07, see the end.** Three options drawn on a real P30
      capture (`tools/preview-home-options.mjs`, the capture passed in, never committed): A WalkNYC's
      bar ("3 de 80 lugares", %, a thin bar) in the status panel; B a ring on the passport button;
      C the nearest uncollected place as a chip (place and distance an example). Round two (lead:
      A's line adds nothing, B too much, C not liked; "as it is, or a more discreet B"): as it is,
      against a small muted "3/80" at the passport button's corner. **The lead chose the quiet count,
      at the bottom right and a bit louder:** bold, on a small pill in the status line's grey, hidden
      from screen readers (the button's label says it). Seen on the P30.

- [x] **T-257** The icon. ⚠ **Built 2026-10-07, A2; see the end of this entry.** Three options drawn (`tools/preview-icon-options.mjs`, art in
      `tools/lib/icon-art.mjs`): A the island with a lit road, B a tilted postage stamp, C a postmark
      with a B; each at 48, 72, 192 and 512 px, two masks, the Android 13 themed version, and a
      launcher on light and dark wallpapers. Round two (2026-10-07: the lead liked A, B not bad, and
      asked for Madeira cues): A2 island on the flag's bands, A3 island with a Santana house, A4 the
      Santana house alone, B2 the stamp with a house and a flag band; C dropped. Round three (lead: A2
      and B2 "need a bit of work"): A2 gains the Cross of the Order of Christ and its green island,
      B2 the lit road, a truer thatch and a stamp clear of the mask; the dropped options' code
      removed. Round four (lead: "really like A2, but it has a lot of information"): A2a the island in
      the flag's bands, A2b A2 without the cross, A2c a gold island on the flag's blue; the stamp
      (B2) code removed. **The lead chose A2.** Built by `tools/build-icon.mjs` (rasterised with
      `@resvg/resvg-js`, a tools-only dependency in `tools/package.json`) into `app/assets/`: icon,
      adaptive layers, themed monochrome, and a white island as the notification icon, wired with the
      expo-notifications plugin (`notification_icon`, which expo-location's recorder notification uses
      too). Prebuild changed only the expected manifest lines. Seen on the P30 launcher next to
      WalkNYC; the recorder's notification confirmed on `drawable/notification_icon` (EMUI shows the
      colour icon in the status bar regardless). Template icon checksum gone. **Splash (2026-10-07,
      the lead: yes, animated if worth it):** `expo-splash-screen` added; Android's still splash shows
      the icon without its road on slate, then `ui/AnimatedSplash.tsx` lights the road west to east,
      shows the name and fades into the map (shapes generated into `ui/splashArt.ts` by
      `build-icon.mjs`; skipped to a fade with "remove animations"). Measured on the P30 from the tap:
      road drawing at 2.1 s, map at 4.1 s; the finished picture holds about a second longer than
      planned because the fade's timer fires late while the map loads. Also found: gaps between
      municipalities showed the white edge as inner lines at splash size; closed with a 2.4 green
      edge over a 4 white one (0.8 still shows at the coast). Found drawing it: Santa
      Cruz's largest ring is the Desertas, so "largest ring per municipality" drew the islets and
      dropped part of the island. Then: launcher, adaptive layers, monochrome, splash, notification
      icon, rasterised through the browser (no SVG library is installed).

- [x] **Gate P1** (Phase 1 done). **Measured 2026-10-07**, store build, the review's workload:
      janky 0.00% on every run, p99 10 to 12 ms (T-254); memory 274 to 280 MB after the workload,
      266 to 270 settled (target 280); map with roads at 4.4 to 4.9 s from the tap (T-272). The
      replay, the place card and the icon were seen on the P30 by the lead as each was built.
      **Launch to first frame, 2026-10-08, store build:** `am start -W`, three runs checked COLD (no
      process before, `LaunchState: COLD`): 467, 471, 471 ms, **median 471 ms** (aim under 800,
      WalkNYC 760 to 813). ⚠ Runs where the process was already back within 4 s of `force-stop`
      read WARM (170 to 758 ms) and were discarded; what brings it back that fast is not known.
      The field build's 2.47 s earlier was a single debuggable run. The T-254 changes were checked
      on the real trip first: smoke test 12 of 12, roads 47,176 m in 86 lines and the same three
      stamps as before the install.

- [x] **T-262** Stats that mean something. **Done 2026-10-07, the lead's option A** (of three drawn
      by `tools/preview-stats-options.mjs --db <copy>`: a line, a row of four, a card): under
      "lugares visitados", *"47 km de estradas acesas em 2 dias"*, and *"N km em todas as viagens"* in
      grey when it reads differently (today it does not, so it is hidden). Distances through
      `formatDistance`, as the map's status line: whole km above 10. `roadNetwork.storedRoadsFor` reads what matching stored, without matching
      again: each trip's timed runs, km of road lit per trip and for all trips together, each stretch
      once. Checked on the P30 copy: 47.2 km this trip, which is the map's own diary figure (47,176 m);
      2 days, the viewer's "Dia 2 de 2"; 3 places; 2 collections started. The all-trips total is also
      47.2 km, because the old trip's one lit stretch lies on this trip's roads.
      **The list now says the viewer's days** (the lead's B, 2026-10-07): `tripDayCount`, tested
      equal to `tripDays`' page count, over the stored runs and the stamps; it was days with any fix
      ("14 dias" for a trip whose viewer said "Dia 2 de 2"). `day_count` removed from the summary.

- [x] **T-275** ▶ and *Partilhar* for any trip in the passport's list. **Done 2026-10-07.** One
      optional `tripId` through the masked export (`exportTrace.exportedTrip`, `getExportableTrace`,
      `getSouvenirComposition`, `buildShareScene`), so D-040 still has one door. The viewer passes
      the trip it shows to the timelapse, which fixes a latent mismatch: the film read the open or
      latest trip while the viewer read the trip on show. Found on the P30: trip 30 (Aug 28 to
      Sep 24) is entirely within 300 m of where the lead stays, so masking hides all 6,509 positions;
      the share said *"could not work out where you spent the night"*, which was false. New refusal
      `hidden` with its own sentence, which the timelapse now shows too instead of *"go out with
      the app"*. A trip with positions but no lit road (the August day, 128 fixes) says so
      (`trip.nothingLit`). ⚠ **For the lead:** the list counts days with any recording ("14 dias"),
      the viewer pages days with lit roads ("Dia 2 de 2") on the same trip.

- [x] **T-283** *Sabias?* only over a line worth it. **Done 2026-10-25.** The lead vetoed a drafted
      list: 25 *why* lines that are only a route or a description (13 levadas, Chão dos Terreiros,
      Ponta do Sol, Ribeira Brava, Santa Cruz, Praia dos Reis Magos, Cais do Sardinha, Baía D'Abra,
      Balcões, Pico dos Barcelos, Parque Temático, Chão da Ribeira, Paul do Mar) carry
      `"whyPlain": true` in `content/pois.json` and show without the label; five borderline ones
      (Teatro, Fortaleza do Pico, Bica da Cana, Pico Grande, Praia do Porto do Seixal) keep it. Parsed
      like `why` (a bad value is reported and dropped, the place kept), `PlaceCard.whyLabelled`; the
      validator counts them and warns on a flag with no line. Seen on the P30: Furado plain, 25 Fontes
      labelled. 1,169 tests, smoke test passes. ⚠ `build-levadas.mjs` not rerun: Overpass at
      capacity; it draws courses, which this does not touch.

- [x] **T-287** **N23 (P0): refusing location crashed the app on every launch.** **Fixed 2026-10-27**
      (review `docs/archive/bruma-score-and-plan-2026-10-27.md`). Google's blue dot is on only when location
      is granted (`map/myLocation.ts`, `showsMyLocation`, tested), read with the recorder's state
      every 10 s and again when the app comes back to the front. Emulator, clean install, every
      permission refused: no crash on three launches, *Allow location* shown; location granted in
      Android's app page, back to Bruma in the same process: the blue dot. ⚠ Testers on version 11
      still have the crash until a new build reaches them.

- [x] **T-289** **N16 and N26: large text.** **Done 2026-10-27, emulator (360 dp), EN, PT, DE at 130% and
      160%.** The unlock card puts *Ver* under its words from 115% text (`ui/textScale.ts`, tested);
      the map's status line shrinks to fit (`adjustsFontSizeToFit`); the passport's row headers wrap
      the count and *Ver tudo* to a second line. **N26's line through the payment note not
      reproduced:** English and German at 160%, cold launch and a live size change, both clean;
      not changed blind. ⚠ Huawei's font may still move a word on the P30.

- [x] **T-290** **N25: the film's closing frame.** **Done 2026-10-27, seen on the P30** (field build,
      `install -r`, the lead's real trip): the closing frame already fitted the drawn lines over the
      card, but with the following camera's 24 dp side margin the westmost road sat at the edge and
      *Porto Moniz* was cut. Now 40 dp (`CLOSING_SIDE_MARGIN`), eased in during the pull-back; a test
      on a whole-island trip keeps every point 40 dp in (fails at 24). Before and after:
      `tools/out/n25-film-closing-before-after.png`. ⚠ **The lead's call:** the top half is still sea,
      since a wide trip at full width leaves that height somewhere; resting it on the card is T-253's
      choice. The island's own west tip is outside the trip and the app holds no outline (D-017).

- [x] **T-309** ✅ **Closed 9 Dec on the P30's data.** **Indoor Wi-Fi positions 110 m apart wake the stationary profile at home** (field
      log, 2 Nov). 1 Nov 21:15 to 23:25, the phone still on the desk: the fused provider swung
      between home (19 to 22 m) and a point 110 m south (31 to 40 m), every fix labelled *still*,
      speed 0, no transition. `decideProfile` read *moved 110 m* (over `MOVING_THRESHOLD_M`, 100)
      and raised walking; three still checks stayed on the same 110 m; only a check whose window
      held no southern fix slept it. 2 h 10 on walking, 147 fixes. The same jitter as T-308's
      19:49 note, now costly. **Built 2 Nov (`3588f5b`), the lead's yes:** a displacement counts
      only when what is left after both fixes' accuracies is over 100 m (`movedBeyondNoise`:
      110 − 20 − 31 = 59 m), in the gate's window check, its first-fix rule out of stationary and
      the still check. In the P30's history every wake of 109 to 119 m since 12 Oct was this
      jitter (four on 1 Nov, one holding walking 3 h); the two smallest real walks, 161 m and
      225 m, still clear. On the P30 since 12:33 (field build, `install -r`, backup
      `p30-2026-11-02-before-t309`), stationary, no background GPS. Open: a night at home with
      no wake, and a walk from home that starts on time.
      **Checked 9 Dec** (backup `p30-2026-12-09-after-vc19-install`): 46 raises out of stationary
      since 2 Nov 12:33, 40 of them real departures. **Departures from home on time:** raised
      113 to 259 m out (23 Nov, 24 Nov, 5 Dec, 8 Dec). **Quiet nights:** 5 to 8 Dec, automatic on,
      at home, 0 or 1 fix and no wake each night; the two busy nights (22 Nov, 4 Dec) were
      T-335's bursts. The false wakes at home: three 113 to 151 m Wi-Fi jumps on 1 and 4 Dec, all
      inside T-335's six second bursts (5 to 8 min each), none since its fix (5 Dec 12:36); two
      single wild fixes, 446 m (22 Nov 00:37, 29 min on walking) and 1,214 m at 110 to 133 m
      accuracy (21 Nov 17:43, 10 min on driving); two the motion sensors' honest *walking* in
      the house (24 Nov). Left as is: a lone wild fix twice in five weeks, 10 to 29 min of GPS.

- [x] **T-308** **A still check at home stays on driving by seconds** (field log, 1 Nov). **Seen
      working 2 Nov:** after the ride, checks at 11:41:59 and 11:52:11 both reached stationary
      with positions (*within 15 m*, *within 30 m*), and the P30 stayed stationary at home. The
      alarm is booked before the first look, and `decideStillCheck` wanted the two positions a full
      5 min apart; on 1 Nov they were 4 min 53 s, so it stayed, and nothing retries: fine GPS every
      15 s at home. **Built 1 Nov (`f87a19b`):** the span runs from the wake, not the first
      position; on the P30 since 19:53 (field build, `install -r`, backup
      `p30-2026-11-01-before-t308`), stationary at home after the launch. Open: a real stop that
      ends in a check with two positions. Also seen at 19:49, before the install: a check at home
      stayed on *moved 111 m*, indoor jitter just over the 100 m threshold; the gate slept it
      at 19:53 (*within 88 m*). Not changed.

- [x] **T-307** **Visual consistency: "light map, dark passport, purple paywall"** (30 Oct review,
      Visual 12). Not in the fix plan; the lead asked for options on 31 Oct, open to changing D-080
      and D-097 if an option looks better. `tools/preview-consistency-options.mjs` draws today and
      four directions with the real stamps and copy, the map unchanged in all: **A** one night (the
      paywall in the passport's black, no violet or green; blue navigates, gold is what you earn or
      buy), **B** passport cover (deep burgundy, gold type), **C** laurel (deep forest green, tied
      to the green start button), **D** all light with each stamp on a dark mount. Measured there:
      every option clears 4.5:1 for text and 3:1 for stamp paper and the unvisited outline; on any
      light page 0 of 30 papers clear 3:1, hence D's mounts. Mid-dark burgundy, laurel and
      Atlantic blue drop the unvisited outline under 3:1, so the deep shades are used. **Round 2**
      (`--round=2`, same day): the lead still preferred today, so four smaller steps that keep
      today's colours: **E** gold for whatever you buy (button, ticks), **F** a violet cast in the
      passport's black (`#1E1A26`, unvisited outline 3.08:1), **G** the paywall in the passport's
      black with violet only as a glow behind the stamps, **H** the map's status pill and 26/81
      count in the passport's black. All pass. **The lead picked E** (31 Oct, D-097 amended). In the
      app it is two styles in `UnlockSheetView.tsx` (the sketch's blue *Ver* was wrong: the passport's
      reminder already has a gold button). **Built by T-319 without saying so** (23 Nov, 34bff1a): the
      rewritten sheet's buy button is `reward.goldButton` and the green ticks are gone with the list.
      1 Dec: the missing contrast test added (gold button on both panel ends), sheet seen on the P30.
      The label wrapped as *Desbloquear o passaporte ·* / *2,99 €*, the dot hanging at the line's
      end: fixed the same day (the lead). The model carries a `stacked` form, title and price; the
      button draws the one-line label and, when `onTextLayout` says it took two lines, the title
      over the price without the dot. Seen on the P30.

- [x] **T-306** ✅ **Closed 9 Dec: the lead chose to leave PR28 blank (31 Oct); nothing left.** **A10 of the fix plan: levada length and difficulty were already on the card.** Found
      2026-10-31, nothing built: 11 of 18 levadas carry `walk` (route, km, return km, minutes,
      difficulty, desk E of 19 Oct) and both the map's card and the passport's draw it, e.g.
      *PR6 · 4.3 km (8.6 km return) · 3 h · Moderate*, seen on the emulator
      (`tools/out/a10-levada-card-emulator.png`). The 7 without are not PR routes, so no signed
      figures exist (left missing, as `levada-routes.mjs` requires). The 30 Oct review's *no
      length, difficulty* was wrong for levadas; corrected there. **Open, content (the lead's):**
      Levada da Rocha Vermelha (PR28) has no difficulty in `pois.json`, so its line ends at the
      time. Checked 31 Oct: visitmadeira.com gives no grade for PR28 (10.8 km, 4 h); Calheta's
      municipal page grades it *Experienced* (18.8 km there and back, 5 to 6 h). The schema allows
      only `easy` and `moderate`, so *Experienced* needs a third level. **The lead: leave it blank** (31 Oct);
      the card ends at the time.

- [x] **T-305** ✅ **Closed 9 Dec: kept by the lead and seen on the P30 (31 Oct), live since.** **A9 of the fix plan: a locked stamp looks locked, not unvisited** (D-075 amended,
      Provisional). `PassportView` draws it in colour under frost (`blur` 3.4) with the drawn
      padlock in its middle at the pop-up's proportion (56 on 196), as the new-stamp pop-up,
      the medals and the unlock sheet already did; the 12 dp corner badge is gone. The *See all*
      grid uses the same cell. Before and after on the emulator, the same rows:
      `tools/out/a9-locked-before-after.png`. `preview-stamps.mjs` draws only the artwork module,
      so the emulator is the renderer here. The frost hides the stamp's name; **the lead kept
      it, 31 Oct.** **On the P30 31 Oct:** `tools/out/a9-locked-p30.png`, three clear states (open,
      frosted and padlocked, grey).

- [x] **T-304** ✅ **Closed 9 Dec: seen on the P30 31 Oct, live since.** **A11 of the fix plan: the map opens on the whole island, centred above the
      controls.** The 30 Oct review on the P30: *the island opens in the bottom quarter, west end
      cut, 60% empty sea*. Cause: on a phone with a trip the opening view is the T-272 snapshot,
      which framed the trip's roads alone, aligned to the bottom; Ponta do Pargo and Paul do Mar
      lay outside the roads. Now `openingBounds` (`cameraFit.ts`, 4 tests) frames the island and
      the roads together, centred in the area the controls leave, for the snapshot and for the
      first frame. The return to new roads keeps its bottom framing (the lead's pick, 4 Oct).
      **Not yet seen where it matters:** the emulator matched no roads, so it opened on the
      island alone, which was centred before this change too. A phone keeps its old snapshot
      until its roads are next matched afresh, so the first cold start after an install may
      still open the old way. **On the P30 31 Oct:** the snapshot rewritten at 15:38 (centre
      -16.965, zoom 9.44; was -16.938, 9.89), and the cold start at 15:45 opened on the whole
      island, Ponta do Pargo to the eastern tip, between the controls:
      `tools/out/a11-opening-p30-before-after.png` (14:12 before, 15:45 after).

- [x] **T-303** ✅ **Closed 9 Dec: zoom 13 kept by the lead (31 Oct), live since. TalkBack on the pins stays unverified.** **A6 of the fix plan: a faint pin for every place, once zoomed in to a town** (the
      lead's Q1 c, D-070 amended). `map/placePins.ts` decides (shown from zoom 13, hidden below
      12.5 so a pinch at the edge does not flicker; one pin per place the passport shows, at the
      point its card frames; none under the gold pin); `faintPinSvg` in `placePin.ts`, its PNG
      from `tools/build-place-pin.mjs` beside the gold one (unchanged) with a fingerprint test.
      `NativeMapScreen` memoises the markers (T-254) and rebuilds them only when the pins cross
      their zoom; `showCallout: false` makes the native side consume a tap, which opens the
      place's card with its collected and locked state, as *Ver no mapa* does. 6 tests.
      **Seen on the emulator** (`tools/out/a6-pins-emulator.png`): no pins on the island view nor
      at about zoom 12.6; pins at about 13.6; a tap on one opened *Jardim Botânico da Madeira*
      with the gold pin and the card; 11 pins named in the accessibility tree; Back closed it.
      **On the P30 31 Oct:** pins at about zoom 13.5 around Funchal (`tools/out/a6-pins-p30.png`);
      a tap opened *Fortaleza do Pico*; pan probe 59.6 and 59.2 fps with pins on screen, no stall
      over 50 ms, against 59.0 at the island view without them. ⚠ The P30's map (Google's latest
      renderer) exposes no pin to `uiautomator`, where the emulator's legacy one names each: whether
      TalkBack reaches the pins there, the gold one included, is unverified. **Zoom 13 kept by the lead, 31 Oct.**
      Google's own place icons show beside the pins on the P30 too (Monte Palace, Museu CR7), as
      the 30 Oct review saw; not from this change. **Open:** the zoom of 13 is the lead's to judge.

- [x] **T-301** **A7 of the fix plan: the gold badge is drawn, and a tap on it opens the passport**
      (the lead's Q3 b, D-097 amended). `WaitingBadge` takes no touches and is hidden from screen
      readers; the passport button says the count (`passportButtonLabel`, tested in three
      languages). **Seen on the emulator** (8 probe stamps added to its test data with `sqlite3`,
      reason *probe: emulator check of the badge (A7)*; they are still there): the button reads
      *Open your passport, 9 of 81 places collected, 4 stamps waiting*, the badge is not a
      clickable node, and a tap on the badge at (210, 1104) opened the passport with its banner.
      `tools/out/a7-badge-emulator.png`. **On the P30 31 Oct:** the button reads *Abrir o teu
      passaporte, 26 de 81 lugares visitados, 21 carimbos à espera*; a tap on the badge at
      (310, 1655) opened the passport.

- [x] **T-300** **E3, A3 of the fix plan: the recorder's profile switching is tested, on the P30's
      own batches.** Done 2026-10-31. The logic of `samplingGate.ts` and the location and motion
      tasks in `backgroundTasks.ts` moved, unchanged, to `recording/recorderCore.ts`, which takes
      its storage, provider, clock, alarms and diary as `deps`; `recorder.ts` passes the real ones
      and the two files keep every export and task. `recorderReplay.ts` replays batches, the
      sensors' labels (through a copy of the native consumer's 4 and 10 min gaps), launches and
      foregrounds with a fake clock and alarms; `timersRunInBackground: false` is T-295's finding.
      **Fixtures** (`recording/fixtures/`, cut by `tools/extract-recorder-fixture.mjs` from copies
      of the backups, read only): every position 2° west, longitude only, which keeps haversine
      distances exact; times kept (the lead's Q4 b). Cut to the minutes each case needs, and
      checked against the phone's night positions: the closest fix is 11.3 km from home on 26 Oct,
      2.65 km on 30 Oct. The 30 Oct drive home at 19:25 is left out (its last fixes end at home);
      16:15 tests the same rule. 27 Oct needs no positions at all.
      **Cases:** 26 Oct 17:49, a stop that began on driving sleeps at 17:54:15 by the alarm and
      wakes when the drive resumes; 27 Oct 12:11, the launch starts on stationary and a profile
      read begun before its write cannot undo it; 30 Oct 16:15, the drive's last fix 7 min late
      does not raise a stationary phone; and six rules on invented positions (a refused change
      taken back and retried, not recording, an outing's awake window, the wake's looks, two
      in-vehicle labels, a still check the gate beat). 13 tests, 1,257 in all.
      **Each fix reverted, each caught:** T-286's still check (4 tests fail), N15's no position
      counts as still (6), T-295's alarms (5), N15's launch profile (3), N15's late read (1, only
      the race test), T-294's leftover rule (2), T-294's wall clock passed by the glue (1, only the
      30 Oct replay; no pure test could see it). The replay is faithful: on 26 Oct it raises
      walking to driving at 17:52:12 with the phone's own words, and with T-294 reverted it says
      *moved 7352 m at up to 86 km/h* at 16:15:55, as the phone did. The 30 Oct trimmed history
      gives the same result as the full one, with and without T-294.
      **On the emulator** (Android 14, x86_64 field build, 14:51 to 15:00): all three paths through
      the new wiring. Recording started automatically and stored batches; a still label from the
      emulator's sensors started a still check (14:51:07); the gate raised walking to driving on a
      replayed route; the check's alarm came back through the motion task at 14:59:53 and gave
      *stay after 9 min, moved 116 m*. No crash.
      **On the P30 since 15:38 31 Oct** (field build from `19da54b`, `install -r`, backup
      `Madeira-fieldwork/backups/p30-2026-10-31-before-phase1`): re-asserted on launch, motion wake
      armed, profile kept *stationary*, Bruma's request the stationary one (5 min, balanced, 100 m),
      no GPS in the background, no error, the same after one cold start at 15:45. ⚠ The phone has
      not moved since, so no batch has gone through the new code on it yet: the next trip is its
      first real run (diary: *batch*, *profile ... ->*, no *sampling gate* error).
      ⚠ That alarm came 8 min 46 s after the wake, not 5: on Android 12+ without the exact-alarm
      permission it is inexact (`FollowUpAlarm.kt`, as its comment says), here a 3 min 45 s
      window. Under `STILL_CHECK_LATE_MS` (10 min), so the check still decides; but every tester
      on Android 12+ gets it, and none has been measured (E4).
      ⚠ A fixed offset hides where the fixes are, not their shape; that is why the cuts are short.
      ⚠ Found while doing it: reading a backup with SQLite rewrites its `-shm` index even read
      only; `p30-2026-10-27-before-n15`'s was (no data changed). Extract from copies.

- [x] **T-299** **E2 re-measured, A4 of the fix plan: the zoom does not stall; the 182 ms was the
      probe.** Done 2026-10-31 on the P30 (the lead's OK, field build, nothing installed).
      `measure-map-zoom.sh` now runs its six strokes as six monkey scripts with a marker before each
      (`make-zoom-gesture.py --strokes`, the same events byte for byte), and `map-frames.mjs --zoom`
      calls a gap a *start* when it comes before the drag is under way (three frames in a row at
      screen rate): one-finger zoom opens with a double tap and a 90 ms pause in which the map has
      nothing to move. It prints each stroke's time to steady motion, so a slow start still shows.
      Pan analysis unchanged on all 222 runs on disk; the 19 Oct freezes before the width fix still
      read as 10 stalls over 100 ms per run, so the rule hides no real freeze.
      **Result, 4 marked runs plus 1 single script:** no stall over 100 ms in motion, worst 82.8 to
      99.2 ms, 41.4 to 48.9 fps. The single script read by the old analyser: 3 gaps over 100 ms,
      worst 132.5, on the same phone the same minute. Re-read, both 30 Oct runs have no stall over
      100 ms (worst 66 ms); their 182 ms was the first stroke's start (447 and 248 ms to steady
      motion; today 0 to 199 ms). **A5, the bisect, is not needed.** To watch: today's zoom fps
      (41.4 to 48.9) sit a little under 27 Oct's (45.7 to 53.0), from different start views.
      ⚠ Method: the six strokes zoom out more than in (about 1.5 levels a run), and the map stays
      mounted, so a relaunch does not reset the camera and force-stop would stop recording. Runs 3
      to 5 start from the zoom floor (out strokes until the screen stops changing), which repeats
      within a mean pixel difference of 2.6 to 5.9 (a 170 px shift reads 16.2). Run 1 started from
      the island view, run 2 from Funchal at the anchor. Monkey takes 333 to 641 ms from marker to
      first frame, not the 0.45 s measured for `input`.
 `docs/archive/fix-plan-2026-10-30.md`: with no location at all, the map's
      notice asks for location while using the app, not *Permitir sempre*.** Built 2026-10-31: a
      new notice kind `needs-location` for `denied` and `undetermined` (dismissible, like
      `needs-always`); its lines come from `permissionNoticeLines(permission, language)`, tested per
      permission state in all three languages; its tap asks for while in use, as the main button
      does. The line names no Android button: Android 10 and 11+ word it differently.
      Found on the way: `requestWhileUsingPermission` showed nothing on a phone that no longer asks
      (two refusals, or *don't ask again*), so both the main button and this tap did nothing there;
      it now opens the app's settings page, as `requestAlwaysPermission` has since D-095. 1,244
      tests. **Seen 2026-10-31 on the Android 14 emulator, version 12 (T-298):** first run with
      location, activity and notifications all refused, then the map: no crash on the way in or on
      a cold relaunch, the banner reads *Nothing is being recorded / Tap to allow location while you
      use the app*; its tap opened Android's while-using question; refused a second time, the tap
      opened the app's settings page. `tools/out/vc12-refused-map.png`. Not seen on the P30, which
      has location granted.

- [x] **T-324** ✅ **Closed 9 Dec: superseded, version 19 is live and carries it.** **Version 15 for the Play Store, the first update after going live.** (Commit
      8f1987a, which set versionCode 15, says T-322 by mistake: the number was already the
      stamps review's.) **Built 2026-11-23** from 8d10129:
      `Madeira-fieldwork/apks/bruma-0.1.0-vc15.aab` (SHA-256 `7da323ac…07ab7`), store build, upload
      key, four ABIs, versionCode 15. Since 14: T-312 to T-316 (stops, still checks, trips no
      longer ended by silence, the GPS bad patch, LEGACY roads), T-318 and T-319 (launch price,
      the swiped unlock sheet), T-321 (stale still at a departure), T-323 (German buttons),
      T-325 (the passport's new top and island). 1,319 tests. ⚠ A first AAB, built while other
      sessions edited the working tree, carried uncommitted work: renamed
      `bruma-0.1.0-vc15-DIRTY-do-not-upload.aab`, never upload it. This one was checked: no app
      or content file changed during the build. `smoke-release.mjs` **passes without
      `--internal`** on the P30, field build with JavaScript byte-identical to the AAB's
      (backup `p30-2026-11-23-before-vc15`), recorder running after. **Open:** the lead uploads
      it to production. Release notes in `store/release-notes/vc15.txt`, three languages, each under 500 characters, in Play's pasting format.
      **Rebuilt 19:07 from d096712** (the lead: include the footnote fix, ebdc340, the only app
      change since 8d10129): `bruma-0.1.0-vc15.aab` is now SHA-256 `797a6e76…e812f9`, upload key
      `75:E4:B7…`, four ABIs, versionCode 15, the old footnote absent from its bundle; tree clean
      before and after; `smoke-release.mjs` passes on the P30 (field build of the same JavaScript,
      backup `p30-2026-11-23-before-footnote`). The 8d10129 bundle renamed
      `…-vc15-OLD-footnote-do-not-upload.aab`. The notes' fixes line names the footnote.

- [x] **T-334** ✅ **Closed 9 Dec: superseded, version 19 is live and carries it.** **Version 16 for the Play Store (4 Dec, the lead: "prepare me version 16").**
      Built from e5edce8 (versionCode 16; 730d398 landed during the build but touched only
      `TASKS.md`, and no app, content or `android/` source file changed while Gradle ran):
      `Madeira-fieldwork/apks/bruma-0.1.0-vc16.aab`, SHA-256 `f0de8f0e…2bb3a6`, 71.2 MB (vc15
      64.8, the video's map and GL JS assets), upload key `87:5F:7F…47:61`, four ABIs, store
      flavour (no beta variable). Manifest permissions **identical to vc15**, so the Data safety
      form needs nothing new. Since 15: T-322 beaches (84 places), T-326 rating ask, T-327 shares
      removed, T-329 the video you keep, T-320 tutorial, T-307 and T-332 polish, viewer opens
      faster. 1,374 tests, typecheck clean. Notes `store/release-notes/vc16.txt`, three
      languages, each under 500 characters. `smoke-release.mjs` **passes without `--internal`** on
      the P30 (field build, JavaScript byte-identical to the AAB's, backup
      `p30-2026-12-04-before-vc16`), recorder's foreground service running after. **Open:** the
      lead uploads it. ⚠ T-328: the privacy policy still says the app makes a
      *picture* of your map; the video follows the same rule (where you slept is cut, refused
      when it cannot be found), so only the word is out of date. R8 (T-333) is not in it.

- [x] **T-330** **The map's bottom edge, sketched (1 Dec, the lead: "tidy the map's bottom edge").**
      The foot of the map stacks the stamp row, the status or progress strip and *Começar passeio*:
      239 of 780 dp on the P30. Each piece is already the size agreed (D-090, D-095), so the
      options only move them: `tools/preview-map-bottom-options.mjs` over a P30 shot
      (`tools/out/map-bottom-options.png`). **A** the strip into the stamp row, *Centrar* a round
      button (209 dp); **B** the stamp beside a narrower button (190 dp, 106 dp freed over the left
      two thirds, but the walk button gains a neighbour 16 dp away); **C** the status up beside the
      settings button (201 dp at the foot, a pill added at the top). A and B need shorter words
      beside the stamp (*Registo automático*, the lead's call). Nothing in `app/` changed.
      **Closed 1 Dec: the lead keeps it as it is.** The gain was 30 to 49 dp at best; don't reopen
      it without a new reason.

- [x] **T-332** **Polish from the walk of 1 Dec, items 1 to 8 (the lead: "I want everything done").**
      858c709 and the commit after it. (1) a locked stamp's card frosted with the padlock, its link
      gold on both tones (`colors.buyInk`, 5.05:1); (2) Settings' unlock row gold, a `buy` row tone;
      (3) the version shows the build number, *0.1.0 (15)*; (4) the trip viewer's date on one line;
      (5) the passport reminder stacks its button when the words would wrap; (6) *Último carimbo:
      22 de novembro de 2026* in place of *Mais recente: 22/11/2026*; (7) see T-331; (8) after the
      tutorial, the welcome card says what comes next instead of repeating it. **Not done on
      purpose:** the *Ver tudo* grid keeps pack order (D-058's reasoning in `PassportView`), the
      lead's to overrule. **Seen** on the P30 (field build, backup
      `p30-2026-12-01-before-polish-walk`): 1 to 6 (`tools/out/polish-after-2026-12-01.png`); 8 on
      the emulator from a fresh install, the disclosure card still next. 7's two viewpoints are
      locked on the P30 and not in `preview-stamps.mjs`'s sample, so seen by test only.

- [x] **T-350** ✅ **Closed 9 Dec: superseded, version 19 is live and carries it; the rating sheet from a Play install stays under T-326.** **Version 18 (1.0.1) for the Play Store (7 Dec, the lead: "build 18").** Carries
      T-337 to T-349 and D-115; the rating ask (T-326) unchanged. **`bruma-1.0.1-vc18.aab`**
      (`Madeira-fieldwork/apks/`) from afc6c3f, SHA-256 `6e0ed133…4bef40`, 64.7 MB, upload key
      `87:5F:7F…47:61`, four ABIs, R8 on (DEX 11.3 MiB in 2 files), `MotionWakeTaskConsumer` and
      `RNHeadlessAppLoader` map to themselves, Play's map inside; mapping
      `bruma-1.0.1-vc18-mapping.txt`. Notes `store/release-notes/vc18.txt` (all three under 500).
      Field build of afc6c3f on the P30 (backup `p30-2026-12-07-before-vc18`, integrity ok):
      `smoke-release.mjs` passes, `dumpsys` reads 1.0.1 (18). ⚠ **Found while building:** main had one
      failing test since T-349 (a literal `fontSize: 12` in `PassportView`), now `fontSize.small - 2`,
      same size. ⚠ The first smoke run "failed" on a sleeping screen; wake the phone first.
      **Uploaded by the lead 7 Dec.** Left: Google's rating sheet is still unseen from a Play install.

- [x] **T-360** ✅ **Live 9 Dec.** **Version 19 (1.0.2) for the Play Store (9 Dec, the lead: "yes, build 19").** Carries
      T-354 to T-356 (lit roads as painted tiles with a white edge and dashed tunnels; the hops),
      T-358 (trip totals), T-359 (a link in shared trips), the rating ask from the second stamp
      (T-326); T-351 stays unwired. The share caption is the plain `https://bruma.lol` (ed8303b). **`bruma-1.0.2-vc19.aab`** (`Madeira-fieldwork/apks/`) from
      19c64b0, SHA-256 `d63fc0c2…3c5981af`, 64.2 MB, upload key `87:5F:7F…47:61`, four ABIs, R8 on
      (DEX 11.3 MiB), both keep rules hold; mapping `bruma-1.0.2-vc19-mapping.txt`; permissions as
      18 (17). Notes `store/release-notes/vc19.txt` (331, 274, 303 characters). 1,407 tests.
      ⚠ **Found while building:** `gradlew clean` fails in the native clean (react-native-view-shot's
      codegen folder is deleted before CMake reads it) and leaves the JS bundle task wrongly
      up to date; build without `clean`, or rerun `:app:createBundleReleaseJsAndAssets --rerun`.
      An idle Gradle daemon from an earlier build held `classes.dex` locked; `gradlew --stop` freed it.
      ⚠ **Rebuilt once:** the first AAB (labelled 7afb166) overlapped a T-359 build in the same
      `app/android`, and that session's P30 install came out non-debuggable. Its JS bundle turned
      out to be ed8303b's already (the plain link), byte for byte the rebuild's, but the AAB was
      rebuilt from 19c64b0 so its label is true; the first is in `apks/superseded/`. One Gradle
      run at a time in this tree.
      **On the P30 9 Dec 11:11** as a field build with the same JS bundle (SHA-256 `1b402ecb…`);
      the plain build before it blocked `run-as`, so the backup is `p30-2026-12-09-after-vc19-install`
      (integrity ok, trip 31 and 33 stamps intact; the last one before is `…-before-t359`, 10:46).
      `smoke-release.mjs`: first run timed out on the trip viewer just after the install (no
      crash in the log), the second passed every screen.
      **Uploaded by the lead 9 Dec; approved and live on Play 9 Dec (the lead).**

- [x] **T-366** ✅ **Seen on the P30 15 Dec, version 20 from Play.** **See the *Mais perto* video's lowered centre on the P30 (15 Dec, split from T-329).** `videoJob.ts` `LOWER.close` (150) shifts the close camera's centre down so the pen sits below the title; built 25 Nov, never looked at. Make a *Mais perto* video of a long trip and a day, check the pen stays in the clear area. The whole trip and the day framing were seen in T-340.
      **Made 15 Dec** (the lead: "make a Mais perto video"), *Discreta*: the whole trip (24 Sep to 15 Dec, 18.2 s, 17.0 MB) and its day of 8 Dec (11.0 s, 11.9 MB), both replacing the trip's earlier files (copies in `Madeira-fieldwork/videos-backup-2026-12-15`). Contact sheets, 16 frames each: `tools/out/t366/`. In every sampled frame the pen sits at about 60 to 70% of the height, clear of the title, the stamp label and the BRUMA mark. Seen, not changed: on the whole trip the island fills only the middle third and the lower third is empty sea, and road already drawn runs off the sides while the camera is close (expected, as T-340 said). Sampled, not every frame.

- [x] **T-357** **Tunnels drawn straight where Google curves them (8 Dec, the lead: "Yes, try
      option 1"). Tried and not built.** The lead's screenshot: the ER113 tunnel at Câmara de Lobos
      (OSM way 244998025) is dashed nearly straight, Google draws it sagging up to ~60 m south. Our
      line is OSM's shape exactly (live OSM checked, same); OSM tunnels are often drawn straight
      between portals, and Google's shape may not be copied (its terms, and OSM's). **Tried:**
      redraw each tunnel as a Bezier leaving and entering in its portal directions (the approach
      roads' heading bent too far; the tunnel's own first and last 40 m was better). Checked by
      overlaying on Google at 5 lit tunnels: it fits ER113, but above Jardim da Serra Google
      agrees with OSM and the curve pulls it ~40 m off, and Google draws the VR1/VE1 tunnels at
      Cabo Girão, Santo da Serra and Ribeira Brava straight like OSM, where end hooks would bend
      them. A hook at a portal is the road curving into it, not the tunnel's shape. The lead's trips
      touch 166 tunnel edges (75.9 km whole). **Closed 8 Dec, the lead: "Leave as they are"**:
      tunnels stay on OSM's shape.

- [x] **T-353** ✅ **What the lit roads cost the map's speed (7 Dec, the lead: "continue researching
      solutions", performance first).** Plain builds on the P30, three zoom runs each; table and
      reading in `docs/archive/lit-roads-look-research-2026-12-07.md` §8. Without lit roads the zoom is 56
      fps, today 45.6, all of them as **one polyline 51**; points and width make no difference;
      thousands of gaps or Google's dash pattern halve it. ⚠ **Found on the way:** a probe script
      of mine first ran 16 readings on the installed field build because adb could not read a
      `/c/...` path and the error was filtered out; they were kept only as the noise measurement
      (zoom 32.6 to 50.0 on one build). Install now checked before each run. P30 back on the field
      build of f6514dd (backup `p30-2026-12-07-before-t351-revert-b`; the folder without `-b` holds
      a failed pull and can be deleted). No app change.

- [x] **T-349** ✅ **The rest of the 6 Dec check-up's polish (the lead: "only the polish").** (1) The
      map's gold *27* carries a dark padlock, so it reads as stamps waiting, not notifications.
      (2) The passport's five-piece line names each piece under it (12 sp; *Monumentos* still
      shrinks a little on the P30's 411 dp). (3) The trip viewer's dot per day is one track with a
      sliding marker (min 14 dp), which holds for any trip length; the count is already in *Dia N
      de M*. (4) The locked medal line is *Completa, por desbloquear* (two lines, was three).
      **Not changed:** the map's opening view (T-304's item). The island already spans the phone's
      width; the sea above and below is a wide island on a tall phone, and closer would cut an
      end. **Seen on the P30** (field build, `install -r`), smoke passes. Not in Play.

- [x] **T-348** ✅ **Two items of the 6 Dec check-up (the lead: "fix 1 and 2").** (1) Google's place
      pins and names off on every map (D-102 amended, `GOOGLE_POIS = 'none'`): the kept attractions
      read as Bruma places in the trip viewer. (2) A locked stamp's card leads with a gold
      *Desbloquear para ver este carimbo* button and *Ver no mapa* steps down to blue text; the label
      wraps in PT, so it is centred. Free cards unchanged (same code path, not re-seen). **Seen on the
      P30** (field build, `install -r`, data kept): trip viewer without Google's pins, Porto Moniz's
      card, its button opening the unlock sheet. Not in Play.

- [x] **T-347** ✅ **Seen on the emulator 6 Dec, in Portuguese** (fresh install, and from Settings);
      **not yet on the P30, so its smoothness there is unmeasured.** **The tutorial as one moving
      scene** (the lead: the three pages were "a box with an image and that's all", the dark
      stamp pictures did not help, "more interactive"; chosen from `tools/out/tutorial-mock.html`).
      No frames: the island (the regions' outlines) on the page itself; page 1 its roads draw
      themselves; page 2 the camera closes in and three stamps land one after another; page 3
      the island rises and fades and the stamps fly into a cream passport page, four waiting in
      grey. Camera, flight and passport follow the finger as it swipes (native driver); each
      page's own moment plays when it settles, again on a tap; reduced motion shows the ends.
      Geometry pure in `tourScene.ts` (tested on the real content), drawn by `TourSceneView.tsx`.
      The route and the places are `content/tour.json` (D-017), built from the demo month by
      `tools/build-tour.mjs`. The T-346 pictures stay as the fallback if that file will not
      parse. `tools/out/t347-scene-pages-2-3.png`.

- [x] **T-346** ✅ **Seen on the emulator 6 Dec, in Portuguese** (fresh install). **The three tutorial
      pages, better** (the lead: "could be better", then "fix all three"). (1) The roads picture
      was a crop of a Google map screen that cut *Porto Moniz* and *Ponta do Sol* and drew thin
      red lines; it is now the video's own renderer (demo month, whole trip, top down, overlay
      cleared), every name whole, with "© OpenStreetMap" as the video carries it. (2) The
      passport picture cut its right-hand column; it is now three by three whole stamps from
      *Ver tudo*, two still to collect among them. (3) The words lead with what you get: *O teu
      mapa desenha-se sozinho*, *84 lugares que valem a viagem*, *Um passaporte para encher*;
      the free-five line kept, word for word in substance. Stamp page unchanged.
      `tools/out/t346-tutorial-pages.png`. ⚠ An image replaced in place did not reach the APK:
      Gradle kept `app/build/generated/res/react` and called the bundle up to date; deleting
      that folder fixed it (`docs/dev-build.md`).

- [x] **T-345** ✅ **Seen on the emulator 6 Dec, in Portuguese** (fresh install). **The first run
      reordered** (the lead, from `tools/out/founder-placement-options.png`): *Boas-vindas* first,
      then the three tutorial pages, the Android questions, *Pronto*, and the founder page last,
      whose button opens the map. Before, the founder page was the tutorial's fourth, ahead of any
      setup. The welcome now says what follows (a quick look, then Android's questions); *Pronto*
      says *Continuar* when the founder page follows. The founder page carries one date: the
      launch price line is gone from it (review item 3), and stays on the unlock sheet. Settings
      still shows all four pages. Order seen: `tools/out/t345-first-run-order.png`. The lead
      also said the three tutorial pages "could be better": open.

- [x] **T-344** ✅ **Seen on the emulator 6 Dec, in Portuguese** (first run, fresh install). **The first
      location card, lighter** (the lead: "quite crowded... an user seeing that for the first time
      can become quite overstimulated", and the *Precise* / *Approximate* pair "caught me off
      guard"). The disclosure is shorter with Play's three facts kept (`i18n.test.ts`), the
      no-account note dropped, so the card's drawing has room again. The pair T-343 had added
      to the copy of Android's dialog is gone: on the emulator Android's own dialog opens with
      *Precise* already chosen (`checked=true`), so only somebody who switches gets
      approximate, and T-343's card catches that. Before and after:
      `tools/out/t344-location-card.png`.

- [x] **T-343** ✅ **Seen 5 Dec, 20:40, on the emulator (Android 14) and the P30 (Android 10, no
      change).** **Approximate location went unnoticed** (`docs/archive/first-run-review-2026-12-05.md`,
      item 1; the lead: "fix it"). Android 12+ lets the user grant *Approximate* only, good to a
      few kilometres; the first run ended on *Ready to go* and the map said *Recording
      automatically*. Now: (1) the location card's copy of the dialog shows *Precise* picked
      (`systemAsk.ts`, API 31+); (2) granted approximate, a card says so once and asks for
      precise (`precise` step): Android 12+ offers its own *Change to precise location* dialog,
      or where it will not ask the app's page opens (`requestPreciseLocation`); (3) the ready
      card says the map cannot fill in yet; (4) the map's notice *Your location is only
      approximate*, first of the notices, with automatic recording off too, closable for the
      session, and *Recording automatically* withheld (`recorderNotice`, `recordingStatus`).
      **Walked on the emulator:** Approximate, the card, *Keep approximate*, the ready card, the
      notice, its tap, Android's dialog, *Change to precise*: granted fine, the notice gone
      (`tools/out/t343-approximate-emu.png`). **P30:** no notice, *A registar automaticamente*
      as before. Not yet: Portuguese and German words for Android's *Precise* / *Approximate*
      off a phone (*Precisa*, *Aproximada*, *Genau*, *Ungefähr*, unchecked); the ready card keeps
      its green tick while saying the map cannot fill in.

- [x] **T-342** ✅ **Seen on the P30 5 Dec, 20:10** (field build, R8). **The trip viewer's day names
      its stamps** (content review item 12; the lead: "take it on"). A screenshot of a day said
      *1 CARIMBO* and never which. Under the numbers, one line: the first stamp earned that day,
      and *e mais 4* for the rest (`dayStampsLine`, `trip.stamps.more`). Not on the map: the lead
      took the stamps' marks off it on 19 Oct 2026. A day without a stamp keeps the line empty so
      the card keeps its height from day to day. Seen: 5 Dec *Levada dos Tornos*, 22 Nov *Praia
      do Garajau e mais 4* (`tools/out/t342-day-card-p30.png`). Thought at first that 22 Nov's
      road reached the map's left edge at Paul do Mar; measured, it ends 31 dp in (the 24 dp
      margin and the line's width). Only Google's own label *Paúl do Mar* and the coast beyond
      meet the edge. Nothing to fix.

- [x] **T-341** ✅ **Seen on the P30 5 Dec, 20:05** (field build, R8). **Two small video fixes**
      (content review items 8 and 9; the lead: "Yes, fix them"). (1) With *Discreta* the closing
      line counted from 0 (*32 carimbos*, then *0 de 84 lugares*, climbing back): it now rises
      from the stamps it was showing, so on the lead's trip it goes from *33 carimbos* straight
      to *33 de 84 lugares*. *Completa*'s big card still counts up from 0. (2) The end card said
      Bruma twice (the name, then *Feito com Bruma, no Google Play*): now the name once and
      *Disponível no Google Play* (*Get it on Google Play*, *Jetzt bei Google Play*).
      `tools/out/t341-end-card-p30.png`. No web address added: the app has none to point at.

- [x] **T-340** ✅ **Seen on the P30 5 Dec, 19:55** (field build, R8). **The whole trip video's
      frame, option C** (content review items 5 and 6; four framings tried live in the phone's
      renderer, `tools/out/whole-trip-frame-options.png`; the lead: "Go with C"). At 50° Madeira
      was a thin band high in a frame of sea. The whole trip with *Câmara normal* is now tilted
      35° (the island stands taller, the relief still reads), closer on each day (`zoomInMax`
      1.0, from 0.5) and set lower (top padding 120: between the title and the mark). A day
      video keeps 50°; *Mais perto* is unchanged (`cameraSetup`). `zoomToHold` takes the
      lowering. **Measured** against MapLibre on the P30: the sides within 2 points, heights
      within 6 (the relief, left out of the fit). Earlier days leave the frame while the camera
      is close on the current one, as option C showed; at the close the whole island is in,
      west end included. North up and the whole island in a 9:16 frame still leave sea above
      and below: only turning the island would fill it. Before and after:
      `tools/out/t340-whole-trip-p30.png`.

- [x] **T-339** ✅ **Seen on the P30 5 Dec, 19:40** (field build, R8). **A day video's road ran out at
      the frame's left edge** (5 Dec, Caniço, *Discreta*; the lead: "fix the road being cut off at
      Caniço too"). Two causes, measured in the preview's WebView over the debugger: (1) the
      cameras fitted the road as if seen from straight above, and the video is tilted 50°, so the
      near half (the bottom, the south coast) is magnified; `zoomToHold` now takes the pitch and
      uses MapLibre's own perspective (fov 36.87°), held to MapLibre within 0.2 points (asked
      for 12 from the edge, MapLibre drew it at 12.2). The day camera's keep and the whole trip
      close both use it; the close also allows for its drift in (`DRIFT_ZOOM`). (2) The side
      margin was 12 points and the road's glow is 16 wide at zoom 12, so a day that ends near
      the side (where the mask cuts it near home) looked cut by the frame: now 28. **Measured**
      over a whole loop of 5 Dec's preview: the drawn road between x 28.2 and 315.9 of 360
      (`tools/out/t339-side-p30.png`). The trip's west end in the whole trip video (review
      item 6) is not this: there the frame centres on the drawn roads, untouched.

- [x] **T-338** ✅ **Seen on the P30 5 Dec, 19:30** (field build, R8, over T-337's). **Three day video defects from the content review** (`docs/archive/content-polish-review-2026-12-05.md`,
      items 2 to 4; the lead: "Yes, fix them"). (1) The free BRUMA mark sat at two thirds of the
      height, on the day's road around Caniço; it now has a band of its own low in the frame
      (`FREE_MARK_Y`: 576 with *Discreta* and *Nenhuma*, 462 with *Completa*, between the road and
      the closing card), and the day camera keeps the road above that band (`keepPadding`, free
      only; paid keeps the old frame). *Mais perto* follows the pen and keeps nothing, so there
      the mark is only less likely on the road. (2) A day counted its stamps against every place
      (*1 de 84 lugares*, the film's *1 / 84*) beside the passport's 33: a part of a trip now has
      no total (`totalPlaces: null`), and says *1 carimbo* (video line, *Completa*'s card, the
      film's last frame). The whole trip keeps *32 de 84*. (3) *Guardar na Galeria* was cut at the
      screen's foot: the column ran 45 dp past the P30's window (button 84 of 144 px shown). The
      preview now takes the room the rest leaves, held while saving so the view does not resize
      under an export. **Seen:** the button whole with its margin; the mark in the sea at the
      foot (*Discreta*) and between the road and the card (*Completa*), the road above it
      throughout (`tools/out/t338-*-p30.png`); the film's last frame and both closes say *1
      carimbo*. Not in a store build yet.

- [x] **T-337** ✅ **The video draws no road behind the pen on the 3D map (found 5 Dec). Fixed 5 Dec,
      on the P30 since 19:08 (field build of version 17 with R8, backup
      `p30-2026-12-05-before-t337`); a saved video seen the same evening.** A day video's road appeared only
      at the close, the whole trip's in jumps. MapLibre GL JS 4.7.1 caches line layers per terrain
      tile and a feature state change does not clear it; `renderer.js` lights roads by feature
      state. Measured in a browser with the shipped build: switched on 0 road pixels, after
      clearing the cache 3,378 (control 3,378). **Fix:** `redrapeRoads` clears only the terrain
      tiles under the pieces that changed (`freeRtt(tileID)`), at most every 100 ms in the
      preview and every frame when saving. **Seen on the P30:** the day's road follows the pen;
      the preview's second loop starts empty. **Measured** (whole trip preview, three 10 s
      `gfxinfo` readings each, no screenshots running, which were found to cause jank
      themselves): without the fix 7 / 12 / 30% janky frames; clearing every tile every frame
      28 / 30 / 30% (rejected); the shipped version 13 / 8 / 12%. Day preview 3.1 to 3.7%.
      **Saved on the P30, 19:10** (the lead: "save it"): 5 Dec's day, *Discreta*, *Normal*, 400
      frames in 18.9 s, 10.0 MB, 13.3 s long, `Movies/Bruma/Bruma Madeira 5 de dezembro de
      2026.mp4`. One frame a second shows the road behind the pen at 1, 5, 9, 14, 18, 22 and 26
      km, then the close and the end card. No earlier save time for a day this length to compare
      with (25 Nov's 28 s was the whole trip). **Not in version 17's bundle:** it ships in the next
      store build.

- [x] **T-336** ✅ **Seen on the P30 5 Dec** (field build of version 17, a934024, with R8). **Three small fixes from the 5 Dec polish review** (`docs/archive/polish-review-2026-12-05.md`,
      items 1 to 3; the lead: "can you still do the fix?"). Desk only: **not built, not on the P30**,
      which carries the R8 build for its trips. (1) A free stamp's trophy card drew the locked
      stamps of its medal row in full colour (Cabo Girão on Câmara de Lobos's card), giving away
      what the passport sells; they are now frosted under the padlock, as in the passport
      (`TrophyCard`, the lock passed from `PassportScreen`). (2) *Próximo carimbo* said *a 3,5 km
      daqui*, but the distance runs from the stamp's own place (`places/trophy.ts`); now *deste
      lugar* / *from this place* / *von diesem Ort*. Naming the place was rejected: Portuguese
      contracts *de* with it (*do Funchal*, *da Calheta*). (3) A locked stamp's sheet dated the
      visit without the year; every other visit date carries it. Item 4 (version 0.1.0 to 1.0.x)
      waits for the next store build. **To see:** the trophy of a free stamp whose medal row holds
      a locked one, on the next field build. **The lead, 5 Dec: build it after the R8 trips** (T-333),
      as a field build with the R8 flags, so the phone keeps testing what version 17 would ship.
      **Seen on the P30, 5 Dec evening:** Câmara de Lobos's trophy draws Cabo Girão frosted under
      the padlock; *Próximo carimbo* reads *a 3,5 km deste lugar, em linha reta*; Cabo Girão's
      locked sheet says *Visitaste a 16 de outubro de 2026*. Item 4 came with version 17 (1.0.0,
      ae10050). One small cost: the longer distance line now wraps on the P30, *reta* alone on
      the second line.

- [x] **T-335** **A still phone stores a fix every 6.6 s whenever another app runs the GPS (found 5 Dec).**
      The burst of 05:50 (field log, 5 Dec) and ten in October (7, 8, 18, 19, 23 Oct): at home,
      still, fixes every 6.6 s for 3 to 11 minutes against a stationary request of 5 min and 100 m;
      in the background each one also costs a fresh JavaScript start (Expo drops the headless app
      2 s after a task, `TaskService.java:226`), which is what `transitions registered` counted.
      **Cause, from expo-location's code:** `LocationTaskConsumer.didReceiveBroadcast` (line 81)
      takes an intent with no `LocationResult` (Play services' *availability changed* message) and
      answers it with `lastLocation`, reported as a new fix. That path ignores the request's
      interval, and while another app keeps the GPS busy `lastLocation` is new every few seconds.
      **Reproduced 5 Dec 12:22 on the P30:** Bruma in the background, Google Maps open for 100 s,
      phone on the desk: 21 fixes stored, 6 to 7 s apart, speeds 1.2 to 2.7 m/s from indoor drift.
      Ten of the eleven bursts began as the app was opened (Google's map in Bruma runs the GPS);
      05:50 had no app event, so another app. Not R8: the October bursts predate it.
      **Cost:** wakes, database writes and JavaScript starts while still, and drift with walking
      speeds fed to `decideProfile` (none raised a profile so far). **Fix, not started:** drop the
      `lastLocation` fallback in the expo-location patch (`app/patches/`), so an availability
      message is not a fix. Native, so a field build and a trip; the lead decides when, given T-333's
      trips are under way. **Fixed 5 Dec** (the lead: "fix it now"): the fallback is gone from
      `app/patches/expo-location+57.0.9.patch` (regenerated with `android/build` moved out and
      `core.autocrlf=false`, as for expo-maps; `git apply --check` passes on a clean
      expo-location 57.0.9); the compiled class has no `getLastLocation`. **Seen on the P30**
      (R8 field build, 12:36, backup `p30-2026-12-05-before-t335`): the same Google Maps test,
      18 wakes from Play services, **0 fixes stored** (21 before); smoke passes. Still to see on a
      trip: real fixes, which take the untouched `LocationResult` branch.

- [x] **T-329** ✅ **Closed 15 Dec: shipped. On Play since version 16 (4 Dec), in every store build since;** polish after the entry below is T-337 to T-340 (5 Dec) and T-359 (the share caption). The one thing never seen, the close camera's lowered centre, moved to T-366. **The film as a video to keep: sketched on Bruma's own map, awaits the lead (24 Nov).**
      ⚠ **The exported video cannot be Google's map.** The Maps SDK's `GoogleMap.snapshot()` docs:
      images of the map "must not be transmitted to your servers, or otherwise used outside of the
      application"; Maps Platform Terms 3.2.3(a) *No Scraping*: no exporting or resharing Google Maps
      Content outside the Services. Read 24 Nov on developers.google.com and cloud.google.com. So
      D-076 holds for the in-app film only, and the old share PNGs (T-253, T-105d) were outside
      these terms too. A video that leaves the phone draws only what Bruma ships: OSM municipalities
      and roads (ODbL, *© OpenStreetMap* in every frame). Three looks drawn on the real trip 31,
      masked as an export (`node tools/preview-video-options.mjs --db <copy of madeira.db>` →
      `tools/out/video-options.html`, plays, free and paid marks): **A** the passport's night gold,
      **B** the app's day colours, both on the film's own camera; **C** the whole island still, big
      counters, stamps landing. Not decided: the look, and whether the in-app film moves onto the
      same drawing so what you watch is what you keep. Not built: encoding (Android `MediaCodec`
      from a Canvas surface, save to `Movies/` through MediaStore, share), unmeasured on the P30.
      The sketch's km counter is approximate (345 against the app's 369). Supersedes the Google
      basemap assumption in T-105b-v2 and T-106 (*Google's attribution clear of both*).
      **Later 24 Nov: the lead picked B, "natural, in terms of the map".** B is now drawn on the
      project's own MapLibre map from August (`app/assets/map/`: OSM tiles, SRTM relief, the light
      style) with a greener palette (blue sea, green forest, stronger relief; August's muted colours
      one click away), the app's own film camera (`cameraPath`, Google zoom minus 1), the trace in
      `traceStyle.light`, stamps landing, and the closing card under the island. Sketch:
      `tools/out/video-natural.html`, written by the same command; it needs `tools/out/map/` (a copy
      of `app/assets/map/`) and the `options` server. *Câmara mais perto* tries one level closer
      while drawing; it crops the far end of a long day. ⚠ **For the phone:** MapLibre Native left
      the app with D-057, so drawing this map on the device means bringing a renderer back (or
      MapLibre's offscreen snapshotter), a native dependency and a store build. Unmeasured.
      **Polished the same day (the lead: "remove the yellow dots or add a toggle"):** stamp dots
      off by default behind *Pontos dos carimbos* (the stamp's name still shows); the counters on a
      frosted card like the trip viewer's, with the film's progress; the line thinner as the camera
      pulls back; a pulsing pen; the real app icon in the marks; the end card over a veiled map;
      Roboto, the phone's own face.
      **Round three (the lead: smoother, a real watermark, less info, "can't we use Google Maps?"):**
      Google stays out of the exported video (its `snapshot()` rule); the natural palette now follows
      the app's Google map (its pale cyan sea, near-white land). The badge is a watermark: icon and
      name, no box, see-through, in the sea under the island (free) or a corner (paid). *Informação:*
      **Discreta** by default (one line under the date, the map gets the frame), *Completa* (the
      card), *Nenhuma* (the title leaves at 2.2 s). Without the card the camera uses the frame and
      the close centres the trip. Timing: the title rises in, the pen grows and shrinks away, stamp
      names queue at 1.1 s each ("e mais 2" when several land together), numbers ease rather than
      tick, the total counts up at the close, the end card fades and settles. The drawn road is
      split into a part flushed four times a second and a live tail, so a frame re-tiles only a
      short line: under 6.2 ms of work per frame on the PC (552 frames rendered). Not watched
      playing (the pane was hidden), and an exported video is rendered frame by frame, so on the
      phone only the time to make it varies, not its smoothness.
      **Watermark redone the same day (the lead: "looks a bit unprofessional"):** no app icon, no
      colour. A white signature: the main island's silhouette (built from `content/regions.json`),
      a hairline, BRUMA in spaced capitals, a soft dark halo so it holds on pale land as well as
      sea. Free: centred near the foot; paid: small, bottom right.
      Made more prominent in the free version the same day (30 px bold, stronger halo).
      **The pen's speed, measured (not changed; the lead asked for ideas first):** trip 31 is 61
      days drawn in 14 s, the cap (`MAX_DRAW_MS`). Frame by frame at 30 fps, the pen jumps more than
      1.5 km in one frame in 159 of 419 frames; 59% of those jumps are on road already drawn
      (`REPEAT_PACE` makes it 4 times faster there). New road runs at a median 30 km/s. Ideas put
      to the lead: skip or fade the pen over road already drawn, pace by day with the date shown,
      a longer cap for long trips, constant speed on screen rather than on the ground, a pause as
      each stamp lands, and a comet tail instead of a dot.
      **The three combined, built in the sketch to compare (the lead: "not definitive, I need to see
      it first"):** *Ritmo: Novo, por dia* beside *Atual*. Road already drawn is not drawn again
      (40 m grid, a neighbour cell counts, only once the pen is 300 m past it); known road under
      500 m between two new pieces is run through; new pieces under 250 m and the rest of each day
      appear as that day closes, so the finished map is the whole trip. Each day with new road
      (18 of 62) gets a share of the same 14 s by the square root of its new km, at least 350 ms;
      the camera frames the day; *Dia 17 de 62, 10 de outubro* top right; the head is a comet that
      fades in only after a move over 1.5 km. Measured on trip 31 at 30 fps, current against new:
      leaps over 1.5 km inside a stroke 26 to 0; pen speed median 28 to 12 km/s, 99th percentile
      119 to 34 km/s; the head moves to a new place 249 to 133 times. The km count is scaled to end
      on the same total. Only in the sketch; `penPath.ts` and the app's film are unchanged.
      **The camera calmed (the lead: "the zoom-ins and zoom-outs are quite aggressive"):** each
      day's framing is now a target, not a cut: at most 0.7 levels closer than the whole trip,
      smoothed over time (a Gaussian 700 ms wide, both ways) and held to 0.45 zoom levels a
      second. Measured, before and after: zoom speed at most 8.2 and 0.4 levels/s; zoom travel
      over the drawing 7.1 and 1.6 levels; pan at most 113 and 7 km/s; the app's own camera is
      1.5 levels/s and 2.2 levels. The pen leaves the clear area (below the header, above the
      watermark) in 2.6% of frames, by 13 px at most.
      **24 Nov, later (the lead: "overall I'm happy with the film thing"; D-112 Provisional):**
      *Câmara mais perto* had been switched off under the new pacing; it now follows the comet 1.3
      levels in, smoothed 350 ms, pan held to 26 km/s (the pen leaves the clear area in 6% of
      frames, on long hops). The free watermark is larger (42 px) and over the map in the lower
      third. **The save flow, drawn for the lead** (`tools/lib/video-save-flow.html`): *Guardar
      vídeo* and *Partilhar* under the film; a sheet with the remembered choices (info, camera)
      and *Tirar a marca* for free users; a real progress percentage; saved to Movies/Bruma, then
      *Partilhar* or *Ver na Galeria*. Next, for it to exist: MapLibre back as the export's
      renderer, frames to MP4 on Android, and the render time measured on the P30.
      **Redrawn the same day (the lead: "you should be able to see the video before saving it",
      or trying settings leaves several videos in the gallery):** the film has one button, *Fazer
      o vídeo*, which opens a preview: the video playing as it will be saved, the choices under it
      changing it live, nothing written; *Guardar na Galeria* makes the file once. One video per
      trip in the gallery: saving the same trip again replaces the file the app made before (an
      app may change its own MediaStore files without permission on Android 10 and later), and
      says so; if the person deleted or moved it, a new one is saved.
      **Started 24 Nov (the lead: "yes, start it").** The pen and the camera are app modules now
      (`souvenir/pacedFilm.ts`, `souvenir/videoCamera.ts`, 14 tests), and the sketch runs on them.
      **Spike on the P30** (`tools/video-spike/`, a separate throwaway app, removed 25 Nov once its code moved into the app; README in git history): MapLibre
      11.13.5 draws Bruma's map in a MapView frame by frame, the roads are drawn on with a Canvas,
      frames go to the H.264 encoder as YUV with their own timestamps, the MP4 is saved to
      Movies/BrumaSpike. **Trip 31's 18.2 s film was made in 157 s, all 547 frames, 20.3 MB**;
      frames checked with ffmpeg. Next: cut the time (YUV conversion and road projection in plain
      Kotlin are half of it), the overlays (title, info line, watermark, end card), then the native
      module in the app with the preview screen. **25 Nov: 157 s down to 61 s** (the lead: "make it
      faster"; own Mercator for the roads, YUV on four threads, map and encoding overlapped;
      frames checked with ffmpeg). The map's 94 ms a frame is now the whole of the time.
      **25 Nov, the overlays** (the lead: "add the overlays"): what is drawn over the map is now an
      app module, `souvenir/videoOverlay.ts` (9 tests), with its words in `i18n/strings.ts` in three
      languages; the close's camera is `videoCamera.settleCamera`. The spike draws each frame's
      overlay exactly as the module says (`OverlayPainter.kt`): title and dates, the figures line,
      the day and its date, stamp names, the comet head, the closing figures, the white BRUMA
      signature, the end card. On the P30: 20.4 s (film and end card) in 71 s, 613 frames, checked
      with ffmpeg. Fixed after looking: the watermark's island carried the Desertas as specks
      (now each municipality's largest polygon), and the day's date ran into the trip dates (now
      on the figures' row). ⚠ The sketch page still has its own copy of the overlay timing; the
      module is the one that ships.
      **25 Nov, built into Bruma** (the lead: "build it into Bruma"; commits 742549c, e05d943):
      `modules/video-export` (MapLibre 11.13.5; `BrumaVideoView` previews and exports, `Gallery`
      saves), `souvenir/videoJob.ts` (pure, 7 tests), `videoSource.ts` (the masked export, D-040),
      `VideoScreen.tsx`, *Fazer o vídeo* on the film (whole trip, Android only). **Seen on the P30
      (field build e05d943, backup `p30-2026-11-25-before-t329-video`):** preview at 52 fps (field
      builds run slower); trip 31 saved in 79 s, 613 frames, 21 MB, checked with ffmpeg; saved
      again with *Completa*: one file in Movies/Bruma, *Substituiu…* shown; *Partilhar* opens
      Android's sheet with the video. Fixed on the phone: the close said 374 km against the
      viewer's 375 (it glided short; now the figure exactly). ⚠ **The APK grew 43.8 to 76.9 MB**
      (19 MB tiles, 0.6 MB fonts, ~13 MB MapLibre): smaller tiles for the video (it never zooms past
      island level) is the obvious cut, not done. ⚠ Not in the Play build; needs a store build and
      the privacy policy's sharing section (T-328) rewritten for the video. Android 9 and earlier
      can only share it (no storage permission). Not seen: the unlock from *Tirar a marca* (Play
      billing only works from a Play install), Android 7 to 9, any other phone.
      **25 Nov, tiles cut** (the lead: "shrink the tiles"; a671071): map and relief cut to zoom 11
      (`tools/cut-video-tiles.mjs`, own PMTiles reader/writer in `tools/lib/pmtiles.mjs`), 19.1 to
      5.6 MB; **APK 76.9 to 63.4 MB** (43.8 before the video). A video made with the cut tiles on
      the P30 matches the full-tiles one at 52.5 dB average PSNR over 613 frames (worst 43.8), side
      by side the same; MAP_CONTENT_REVISION 2 dropped the old 19 MB cache copy on the phone. What
      is left of the video's cost: MapLibre's library (~13 MB) and the relief (4.8 MB).
      **25 Nov, polish** (the lead: "it can be way better"; 0270d4d, on the P30, 17:26): the by-day
      camera cropped the day's own road in 8% of frames (a third of it at worst); it now keeps the
      day's drawn road in view (`dayDrawnBoundsAt`, `keep`), days framed 0.5 levels in, closing in
      at 0.12 levels/s: 0% cropped, zoom travel 1.9 levels against 1.8. Opens 0.25 levels wide and
      settles in, drifts in 0.12 after the close (it sat frozen 3 s). Roads thinner when wide, the
      new road bright orange settling to red over 0.9 s, all roads light up at the close
      (`roadGlow`). Older days' roads can still leave the frame on a day camera, by design.
      **25 Nov, faster** ("feels a bit laggy and takes time"; 7f728f7, on the P30): preview 58 to 12
      fps by the film's end, now 50 to 60 throughout (settled road painted once into masks, the
      camera one matrix); opening the screen ~4.8 s to ~2.4 s (last film composition kept, pacing
      once per trip), a choice ~1 s to ~0.6 s; saving 90 s to 41 s (two composers, encoder in
      order, snapshot straight after the move). Against the earlier video: 50.2 dB avg, worst 35.8,
      place names fading a frame or two apart.
      **25 Nov, one day and a faster open** (7a943f9, c8ba394, on the P30): a day's timelapse now
      makes its own video (the day cut from the masked trip as its film is; the day's lit km; no
      day chip; kept apart from the trip's video); a close with no stamp reads the km alone. The
      video is made ready (`readyVideo`) once the film has played and stopped: tap to preview 0.5 s
      (2.4 s while the film still plays). A day's save: 401 frames in 29 s.
      **25 Nov, clean look** (d779d29, on the P30): the roads covered the map's town names; the
      names are now drawn over the roads (`MapLabels.kt`: the map places them at text-opacity
      0.01, is asked where after each frame, and they are drawn with a halo, fading). The video
      opens on the whole island centred (`openCamera`). Saving 45 s. Not done: the pen's head can
      sit on a name; the sea under the watermark stays empty (a portrait frame of a wide island).
      The browser sketch shows no names since.
      **25 Nov, tilt** ("Try the tilt"; 2434cec, on the P30): a third camera, *Inclinada*: bearing
      262 to 278, pitch 50, the whole trip in view, ~0.85 levels closer than flat; roads, names and
      pen drawn through a perspective fixed by four projected points a frame. Awaits the lead's
      eye. The free watermark now sits over the island.
      **25 Nov, 3D terrain asked for:** MapLibre Android 11.13.5 has no 3D terrain (no `terrain` in
      its library, hillshade only). MapLibre GL JS has it, and our terrarium relief works with it
      (`tools/out/terrain-try.html`, the lead's trip draped, relief x2). Doing it in the app means
      rendering the video with GL JS in a WebView (frames out of WebGL to the encoder, roads as
      map layers): a rebuild of the renderer, speed unmeasured; it would also drop the 13 MB
      native library. Not started; the lead's call.
      **1 Dec, the video's colours fixed** (built on the 25 Nov evening as the WebView renderer): the
      P30's encoder writes full-range YUV into a stream flagged limited, so players stretched it
      (sea 151,233,255 against the map's 145,216,238). `rangeCorrection` in `renderer.js` encodes two
      greys and decodes them as a player would; if they come back stretched (gain 1.08 to 1.25) every
      frame is squeezed by the inverse before encoding (two canvas fills, multiply then add), so the
      file stays limited range, which every player and app handles. A phone whose encoder is right
      gets its frames untouched. On the P30: probe 48 to 37, 208 to 224, gain 1.169 (theory 1.164);
      sea now 144,215,233; saving 28.1 s, unchanged. The blue is 5 short: one squeeze for all three
      channels is 2% off for colour. Still not seen: the close camera's lowered centre.
      ⚠ MapLibre adds a native library to Bruma's
      download, and the tiles (19 MB) have to ship again; neither weighed yet.

- [x] **T-328** **Done 9 Dec (the lead: "Yes, commit it"):** *When you share your trip* now names
      the two shares, the trip video (where you slept removed, as before) and a stamp's picture (the
      place, the day, how many collected), and the caption line with the link, which the user can
      delete. EN and PT, `POLICY_VERSION` 2026-12-09 (only the dateline changes, no notice),
      `docs/privacy-policy.md` regenerated, `site/privacy.html`. 1,406 tests. Reaches the app with
      version 20; the site at once. **Was:** The privacy policy's sharing section is out of date (held by the lead, 24 Nov:
      "leave it for now").** Since T-327 no picture of the map leaves the phone: the trip viewer's
      and the passport's Partilhar are gone, and the trophy card's share (a stamp, no map) is hidden.
      *When you share your trip* / *Quando partilhas a tua viagem* still says the app can make a
      picture of your map with where you slept removed. Its last paragraph (the walk report sent
      from Settings) is still true. To change, all together: `app/src/legal/privacyPolicy.ts` and
      `privacyPolicy.pt.ts` (and German if it has one), `POLICY_VERSION`, `docs/privacy-policy.md`
      (generated), `site/privacy.html`; `privacyPolicy.test.ts` requires the words *share* and
      *where you slept*, so it needs updating with the text. Check first whether a new
      `POLICY_VERSION` shows users an update notice.

- [x] **T-327** **The trip viewer's Partilhar removed (the lead, 23 Nov).** Its image was roads on
      black when the map had not loaded, and could not be saved to the gallery; a screenshot does it
      better. *Horas* moved into its place. D-099 amended. Typecheck and 1,327 tests pass; seen on
      the P30 24 Nov (field build); reaches Play only with the next store build. **24 Nov: the
      passport's Partilhar removed too** (the lead), with `ShareCardView.tsx` and `buildCardForTrip`.
      **The trophy's share hidden the same day** (`SHOW_SHARE = false` in `TrophyCard.tsx`, code
      kept; the lead: "I don't really see the purpose"), so the app shows no share at all. ⚠ The privacy policy's *When you share your trip* still
      describes a map picture; changing it (and its date) awaits the lead.

- [x] **T-323** **The stamp page's buttons wrapped in German (found 22 Nov, store screenshots).**
      *Auf der Karte zeigen* broke onto two lines that touched the button's edges: the two buttons
      had no side padding and no centred text. Both now have padding, centred text and one line
      that shrinks to 75% at most when a label is long (`TrophyCard.tsx`). Seen on the emulator
      23 Nov: German on one line, slightly smaller; English unchanged at full size.

- [x] **T-316** **Lit roads drawn black where Google's map ignores spans (found 22 Nov, store
      screenshots).** T-278's expo-maps patch moved the line colour into `spans` (so gaps can be
      clear) and dropped upstream's `color = Color(polyline.color)`: maps-compose's spans overload
      of `Polyline` has no colour parameter (tried 22 Nov, does not compile), so the line's own
      colour stays the default black. The emulator (Play services 25.26) asks for the LATEST
      renderer and logs `loadedRenderer: LEGACY`, which draws the spans black: every capture on
      the site since 26 Oct. The P30 (26.34) draws orange. Any phone that falls back to LEGACY
      would show black roads; how many do is unknown. **Fixed 22 Nov (lead's choice, in the app):**
      the view asks `MapsInitializer` which renderer loaded; on LEGACY each line is drawn in the
      colour form, split at its gaps (`splitAtGaps`), so more polylines and a slower pan there;
      LATEST keeps the spans path unchanged (`BrumaPolyline` in the patch). Seen orange on the
      emulator (LEGACY, `tools/out/screenshot-styles/t316-emulator.png`). On the P30 since 23:01
      (field build, backup `p30-2026-11-22-before-t316`): log says LATEST, no crash, screen not
      seen (locked). Pan speed on LEGACY not measured. Also open: new store screenshots, split block style 1
      with five panels (the privacy panel held back by the lead); sketches in
      `tools/out/screenshot-styles/`.

- [x] **T-315** ✅ **Closed 9 Dec, seen on the trips of 24 Nov, 5 and 8 Dec.** **A still check slept the phone as the car left (22 Nov, 14:19, about 1.2 km
      dark).** Its look found no position, so it decided on labels alone, and it counts only
      the motion wake's labels (`lastMovingSignalMs` in `recorderCore.ts`): *walking* at 14:16:51
      and *driving* at 14:19:34 came through the transitions batch and were never seen; the 4
      fixes stored at 14:17:58 were not looked at either. **Fixed 2026-11-22** (the lead: "Yes,
      fix T-315"): before deciding, the check reads what was stored since the wake. (1) The
      newest stored *enter* (`activityEventDao.getLastMovingEnterSince`), if a moving one, counts
      as the sensors saying moving. ⚠ **Only the newest**: the sensors flicker to walking and
      back at a stop; counting any moving enter would have kept 11 of the 22 real sleeps of
      21 and 22 Nov awake, the newest keeps 6, each a real start (Santana on foot, out of lunch
      at 14:40, Funchal at 15:21 then 1.9 km on foot, leaving for the cinema at 19:40, and this
      one). (2) Fixes stored while it waited that moved beyond their error
      (`movedWhileWaiting`) keep it awake. ⚠ **Rejected first: letting stored fixes stand in for
      the check's looks**: an old fix shortened the measured wait ("only 3 min apart") and five
      real-stop replays stopped sleeping. The harness gained a `transitions` event (stored,
      never passed to the recorder), as the phone does; `deliveredEvents` still feeds old cases
      through the motion wake. Fixture `still-departure-2026-11-22` (2° west). The two replays
      fail on the old recorder. 1,291 tests. On the P30 since 19:30 (field build, backup
      `p30-2026-11-22-before-t315`). To see on a trip: a departure from a stop that does not sleep.
      — **24 Nov trip: no departure slept.** Four stops slept, none as the car left; the case
      itself (a check due as a drive starts) did not recur, so seen not regressing, not seen firing.
      **5 and 8 Dec trips: no departure slept either**; 5 Dec 17:36 the still check answered
      *stay after 5 min, moved 152 m while it waited*, this rule keeping a departure awake.

- [x] **T-312** ✅ **Closed 9 Dec, seen on trips; the no position branch kept by the lead.** **Stops woken back to driving (21 Nov sightseeing day, field log).** Not fixed:
      the lead asked for no app changes. (1) Three times (Prainha 11:35:52, Santana 12:36:17,
      home 17:43:53) a still check settled stationary and the same second's batch, every fix
      within 60 m of the stop, raised driving with *moved 1214 to 3845 m*: the distance reaches
      back to the drive in. Fine GPS at home after. Same shape as 1 Nov and 2 Nov 11:07.
      (2) A 53 min stop slept four times and was raised each time by one *in vehicle* label;
      T-296's two-label rule covers walking only. The lead: lunch seated in a restaurant, so
      the labels were false; from stationary one *in vehicle* label should not be enough.
      **21 Nov evening, cinema at Forum Madeira, both again:** (1) home at 00:37:24, *within
      0 m* then *moved 446 m* raised walking, 30 min of GPS at home; (2) 20:30:50 a motion wake
      on *driving* inside the shopping centre, 20 min on driving. The home case of 17:43 lowered
      itself at 17:53 (a later check), so (1) costs 10 to 30 min, not a night.
      **Fixed 2026-11-22** (the lead: "Yes, fix T-312"). (1) `decideProfile`: out of
      stationary, only fixes from after the drop can wake it; with none, *no fix since the
      phone stopped*. (2) A raise from stationary to driving on the label alone (`byLabel`)
      books a **vehicle recheck** on the still check's alarm and row: five minutes on, two
      trusted positions within their error put it back to stationary
      (`decideVehicleRecheck`); no position, a move or a second *in vehicle* keeps driving.
      ⚠ **Rejected first: waiting for a second label before raising.** Replayed on real
      departures it raised 1.5 to 7 min late, 1.8 km of road unrecorded leaving home for the
      cinema and 1 km leaving the centre, since a drive also starts on one label. Replays
      (`recorderCore.test.ts`, fixtures cut from the P30, 2° west): Prainha and Santana stay
      asleep until the lead walks or drives; lunch 46 min of driving down to 10; the centre 19
      down to 10; the five departures of 21 Nov raise when the phone did. The home case is
      not a fixture (it is where the lead lives); it is the same rule as Prainha. Each case
      fails on the old code. 1,285 tests. **On the P30 since 22 Nov 10:14** (field build,
      `install -r`, backup `p30-2026-11-22-before-t312`): relaunched, stationary, no Bruma GPS
      request. To see on a trip: a stop that stays asleep, and a recheck line in the diary.
      **Seen on trips (diary, backup `p30-2026-12-09-after-vc19-install`):** 8 Dec 10:36 a departure raised on the label, the
      recheck kept it (*stay, the motion sensors said driving twice since*), 11.5 km driven.
      24 Nov 20:30, a stop 1 km from home, one *driving* label raised it, the recheck answered
      *stay, no position to compare* (indoors), and driving held 21 min until a still check slept
      it at 20:51; the replay had predicted about 10. That branch is deliberate: letting *no
      position* sleep would also sleep a drive out of an underground car park. **The lead, 9 Dec:
      "Keep as is."** No position keeps driving.

- [x] **T-296** ✅ **Closed 9 Dec, seen on the trips of 24 Nov and 5 Dec.** **One *in vehicle* guess no longer raises a walk** (field log, 31 Oct: at 10:33 the
      lead was on foot on floor -1; the lead: *fix it*). Built 2026-10-31: on *walking*, a
      *driving* label from the motion task raises to driving only when the label before it was
      driving too, within `DRIVING_CONFIRM_WINDOW_MS` (9 min; the native side passes one label per
      4 min), `confirmsDriving`, tested. A lone one logs *motion sensors say driving once, waiting
      for a second*. Real drives still rise at once by speed (25 km/h) and by Google's transitions
      on the fixes; a slow drive in town now rises about 4 min later. 1,228 tests.
      Open until seen on the P30: a drive that starts on walking rises, and a lone label stays.
      **Seen on trips (diary, backup `p30-2026-12-09-after-vc19-install`):** a lone label stayed (24 Nov 11:36 at home,
      *driving once, waiting for a second*, then slept); drives that began on walking rose (24 Nov
      16:31, 17:28, 20:04; 5 Dec 10:29, 11:12, 17:40).

- [x] **T-295** ✅ **Closed 9 Dec, seen on the trips of 24 Nov, 5 and 8 Dec.** **The motion wake's waits on an Android alarm** (field log, 31 Oct; the lead: *build
      it*). React Native runs timers in the background only during a headless JS task, and Expo's
      tasks are not one, so the still check's 5 min wait and the wake's 90 s looks never ran with
      the app closed. Built 2026-10-31: `FollowUpAlarm.kt` books an exact alarm (inexact on
      Android 12+ without the permission, which is not asked for) that runs the motion task again
      with a step, `look:1`, `look:2` or `still` (`parseFollowUp`, tested). The check under way is
      kept in `app_state.still_check_pending`, and one older than `STILL_CHECK_LATE_MS` is
      replaced (`canStartStillCheck`, tested), so a check that never ends no longer blocks the
      next. Each look books the next one before asking for a position. 1,223 tests.
      **On the P30 at 12:01** (field build, `install -r`, backup `p30-2026-10-31-before-t295`): a
      still check started at 12:01:43, `dumpsys alarm` showed the exact `FOLLOW_UP` alarm, and at
      12:06:43, the launcher in front, the alarm ran the task and cleared the stored check (the
      launch had already set stationary, so no verdict line, as designed).
      ⚠ Open until seen on the P30: *still check: stay after 5 min* or a sleep about 5 minutes
      after *started*, and *motion wake: look 2* lines, all with the app closed. Not fixed: one
      *in vehicle* label still raises walking to driving (10:33 on 31 Oct, on foot on floor -1, the lead).
      **Seen on trips (diary, backup `p30-2026-12-09-after-vc19-install`):** with the app closed, still checks answered 5 to
      6 min after they began, over 20 times on 24 Nov, 5 Dec and 8 Dec, and slept stops (e.g.
      5 Dec 12:08 to 12:13), so the Android alarm fires in the background.

- [x] **T-293** **Porto Santo's card at the foot of the passport, and N22's line** (D-109 amended,
      the lead, 2026-10-27). **Done, seen on the P30** (field build, `install -r`, database backed up):
      the card under *Medalhas*, above *Mais recente*; the top goes from the unlock banner straight to
      *Miradouros*. Before buying, its last line in grey from `islandCardLine` (tested): *1 carimbo
      grátis, os outros com o passaporte*, then *Os outros carimbos com o passaporte*; after buying,
      *Incluído no teu passaporte* in link blue. Tapping it still opens Porto Santo's passport.
      Shot: `tools/out/porto-santo-foot-p30.png`.

- [x] **T-292** **N21: ending an outing asks first once it has run 3 minutes** (the lead, 2026-10-27:
      *"we can add a confirmation to end an outing when it exceeds a few minutes"*). **Done the same
      day, emulator.** `endNeedsConfirm` (tested) returns how long the outing ran from
      `OUTING_CONFIRM_AFTER_MS` (3 min) on, else null; an unreadable start time ends at once, since
      the question must say a real duration. Bruma's `ChoiceDialog`, *End outing* or *Keep going*.
      Seen: a 3 s outing ended at once; at 3 min the question; *Keep going* kept recording; a 9 min
      outing ended to its summary.

- [x] **T-291** **The 27 Oct review's small fixes.** Done 2026-10-27, one commit each:
      - the new-stamp pop-up counts the stamp's own island (`celebrationOnIsland`, tested): *1 / 81* for a Madeira stamp, *1 / 9* on Porto Santo, as the passport counts (D-109). Unit tested; not seen on a phone.
      - N19: English Settings' note says *Restore purchase*, as its button does.
      - N27: *Ver tudo* 56 × 49 dp, *Ver a tua viagem* 133 × 49, the Settings switch 52 × 48, measured on the P30 (`ui/touchArea.ts`, padding with an equal negative margin, tested; nothing moved). ⚠ **The gold badge only 31 × 26** (was 19 × 22): Android reports it clipped to the passport stamp it sits on, and 48 dp would give a quarter of the stamp's face to the unlock sheet. **The lead's call.**
      - N28: refusing location skips step 5 and the recent-apps line (`locationGranted`, tested); emulator, clean install, all refused.
      - N20: the paywall picks sample stamps whose names print whole (`labelFitsBand`, tested); three openings on the emulator. ⚠ 12 of 90 names are cut on their own stamps everywhere (Monte Palace, Teatro Baltazar Dias, Jardim Botânico and nine more): a band design question for the lead.
      - N18: the background-location card's replica goes dense when the words overflow (`replicaOverflows`, tested); all four options seen on the emulator at 360 × 780.

- [x] **T-286** ✅ **Closed 9 Dec, seen on the trips of 24 Nov and 5 Dec.** **A stop that begins on *driving* never sleeps.** Found 2026-10-26 (field log):
      a 29 minute sit-down in a shopping centre stayed on *driving*, GPS on high accuracy, because
      the 50 m distance filter lets no fix through while still and `movementPolicy` runs only when
      a fix arrives. **Built 2026-10-26 at the desk (D-106 amended, Provisional):** Google's *still*
      now wakes the motion task (`MotionWakeTaskConsumer`), which checks two GPS positions five
      minutes apart (`decideStillCheck`) and drops to stationary through `lowerProfile`. 1,188
      tests. ⚠ Open until seen on the P30: a stop begun on driving, and *still check* lines in the
      diary; none means Google's still never arrives there.
      **31 Oct, failed on the P30** (field log): Google's still came (09:00:10, *started on driving*),
      but the 5 min `setTimeout` never fired in 2 h 40 with the app closed, and the stuck
      `stillCheckRunning` blocked every later check. The wait cannot be a JavaScript timer.
      **Seen on trips (diary, backup `p30-2026-12-09-after-vc19-install`):** a still check begun on driving slept the stop
      4 times, 24 Nov 17:51 to 17:56 and 20:46 to 20:51, 5 Dec 10:39 to 10:45 and 12:08 to 12:13.

- [x] **T-285** An outing stays awake only at its start (D-108 amended). **Done 2026-10-25 at the
      desk.** `effectiveProfile` forces the moving profile for the first `OUTING_AWAKE_MS`
      (10 min) of an outing, no longer for all of it; an unreadable start time counts as asleep.
      The gate re-applies the options when the window closes (`outingAwakeOver`, the
      `outing_awake_applied` row), and `startOuting` arms the motion wake (with automatic off it
      was never armed). 1,162 tests. **Open, outdoors on the P30:** (1) an outing with automatic
      off, still for over 10 minutes then walking: the diary should show *outing awake window
      over*, then a motion wake, and the walk drawn; **26 Oct, not answered:** the outing lit 95.3% of the route, but the stop began on *driving*, whose 50 m filter held every fix back, so the profile never went stationary and the window row never came (field log, 26 Oct). Needs a stop that begins on foot; (2) the day with stops already asked for
      under T-246.

- [x] **T-284** One way of recording (D-108). **Done 2026-10-25.** Poupança, Equilibrado and
      Preciso removed: `trackingPreference.ts` keeps only the background switch, the Settings
      picker and its strings are gone, the old `tracking_quality` row is never read.
      *Começar passeio* no longer forces Preciso (`effectiveQuality` gone); it keeps
      `effectiveProfile`, never stationary during an outing. The outing's notification and
      screen-reader line no longer promise "more detail". Decided on measurement 3 of
      `docs/archive/recording-modes-proposal-2026-10-25.md`. 1,159 tests (the tier tests went with the
      tiers). On the P30 the same evening: Settings without the picker, recorder running.

- [x] **T-282** The map's place card and pin in Bruma's own design (N12). **Done 2026-10-25,
      the lead's option 2** of five sketched rounds (`tools/preview-map-card-options.mjs`): the
      trophy's violet to black with its gold, and a gold pin for Google's red. The card is its own
      component, `ui/MapPlaceCard.tsx`, shorter at the lead's ask (about 185 dp for Praia Formosa
      against 250 on the P30): no grabber, a drawn cross for *Fechar* (60 dp target), category and
      municipality on one line, the stamp beside the name (muted when not collected or withheld).
      The place's *why* line is unchanged under a *Sabias?* label (`placeCard.didYouKnow`; the lead
      tried questions and dropped them). Walk figures and the trail note kept on a levada.
      The pin: `map/placePin.ts` (pure drawing), rendered by `tools/build-place-pin.mjs` into
      `placePinPng.ts` as base64, because a bundled image in a release build is an Android
      resource the map cannot open by path; the expo-maps patch gained `iconPng`, decoded at 480 dpi
      and scaled to the screen. No expo-image. Seen on the P30 (field build): Praia Formosa, Levada
      do Furado, the cross; smoke test passes; 1,166 tests. **Open for the lead:** which *why*
      lines are only a route or a description and should show without the label (needs a content
      field once vetoed).

- [x] **T-281** The stamp card's *Próximo carimbo* box no longer sits on the buttons (N11).
      **Done 2026-10-23.** P30 pixels before: 24 dp above the box, 0 below. Now 16 dp each side (the
      card's usual gap: the box lost its 8 dp top margin, the buttons gained 16), and the middle
      scrolls rather than run under the buttons on a shorter screen. Seen on the P30, Praia Formosa.
      Not yet checked on a smaller screen width.

- [x] **T-280** The 23 Oct review's pan freezes (N10): **not real; the probe misread still
      moments.** **Done 2026-10-23.** P30, field build, `measure-map-frames.sh` as it was: one gap
      over 100 ms in 2 of 4 runs on a fresh launch (182, 199 ms) and 2 of 4 after opening and
      closing the passport (133, 248 ms), so it does not follow the passport, and the medals row and
      strip window are not involved. Traced with `atrace`: in each gap the map's GL thread sat in
      `waitForFrame` and the app's main thread was idle with no touch arriving. Two shapes, both a
      map already at rest: a **wait** (the next swipe began inside the gap; the `input` command
      boots a Java VM, 306 to 326 ms between its start and its first touch) and a **settle** (one
      lone frame 100 to 250 ms after a glide ends, then stillness). The probe counted any gap under
      250 ms as motion. Now each gesture logs a marker on the phone's clock, and `map-frames.mjs`
      lists every gap over 50 ms as stall, wait or settle; the fps and interval lines are unchanged.
      **After, 18 runs with markers** (8 fresh, 6 fresh with logcat, 3 at 40 s, 1 traced) and the 12
      earlier runs reclassified: **no stall over 100 ms; worst stall mid-motion 83 ms, once**;
      56 to 60 fps in motion. The review's own 199 ms is a settle and its 165 ms a wait.
      A pause of 1.2 s between swipes was tried first and dropped: it left the settles in place.

- [x] **T-278** The map at 60 fps (the lead, 2026-10-19: *"compared to WalkNYC it's a bit more
      laggy"*). **Phase 0 done, the baseline.** `gfxinfo` (T-254's 0.00% janky) cannot see this: the
      map draws on its own GL thread into a TextureView, and a slow thread produces fewer frames,
      not late ones. New probe `tools/measure-map-frames.sh` reads SurfaceFlinger's present times
      for the app's window during the same 9 pans and 2 double taps. P30, release build (no
      debuggable flag), 263 km lit: **Bruma 30.7, 30.9, 34.1 fps in motion, 44 to 50% of vsyncs
      missed, p50 33 ms**; the field build gave the same (the flag is not the cause). **WalkNYC 59.4
      and 59.9 fps, 1.7 and 0.8% missed**, also a Google `MapView`, latest renderer on both, but with
      0 blocks walked, so an empty map. Bruma's passport scrolls at 60.4 fps, 0 missed: no app-wide
      cap, the cost is in the map. **Attribution, 2026-10-19:** a temporary build read switches from a
      file adb writes (not committed), two runs each, release build: **no lit roads 60.4 and 59.9
      fps (0.0 and 0.8% missed)**; no camera events 29.6/29.8; no overlays 29.6/29.7; no blue dot
      30.0/28.9; plain joints and caps, not clickable, 29.6/29.7; all four off 59.4/60.2. **The lit
      roads alone halve the frame rate**; nothing else measured moves it, so the camera, overlay and
      clickable fixes are not worth doing for speed. Switches seen to work (screenshot: no roads, no
      controls, no dot). **What about the roads, 2026-10-19:** drawing only the first N lines:
      0, 80, 160 lines 60 fps; 320, 53; 450, 38; all 636, 30; all of them 2 px wide, 30. The points
      are 4,603 in all and the dashes went on 17 Oct, so **the cost is the number of polylines**.
      Joining pieces at shared ends would leave about 370 (~48 fps) and grow with every trip.
      ✅ **Fixed** (`map/mergedTrace.ts`, tested; `expo-maps` patch: `gaps`, drawn as transparent
      style spans): every piece whose ends touch another piece goes into **one** polyline, with
      an invisible segment across each gap; a piece with a **free end** (87 of 636) keeps its own
      polyline for its round caps. A merged piece stopped square beside a gap, with a notch;
      doubling back along the end segment to force a round joint changed no pixel (Google drops
      collinear points), and a square end only shows where nothing else covers it. Home map and
      trip viewer; the replay still draws a polyline per run (it grows them frame by frame).
      **After, release build, P30:** 59.7, 59.9, 59.4 fps, 1.1, 0.8, 1.7% missed (WalkNYC on an
      empty map 0.8 to 1.7%); 288 MB after the workload. Seen: dead ends round, no stray lines
      between pieces, the viewer's day drawn. **Not yet felt by the lead.**
      **Pinch, 2026-10-19:** the lead felt it smoother, with stutters left, most in a pinch.
      `tools/measure-map-zoom.sh` (monkey drives Google's one-finger zoom, `make-zoom-gesture.py`:
      `input` has no pinch, /dev/input refuses writes, monkey's `PinchZoom` lands in 59 ms) over
      Funchal, zoom about 12 to 15: **45 fps, 7 to 8 freezes over 100 ms (up to 199)**. Switches:
      fixed width 50 to 52 fps, no freezes; no roads 60; the 87 capped pieces about 3 to 4 fps.
      Applying the width when the camera stops only moved the freeze to the next gesture. ✅ **The
      width steps go to the native map** (`traceWidth.nativeWidthSteps`, `expo-maps` patch
      `widthSteps`, a derived width so the content recomposes only on a crossing): no road is
      resent mid-pinch. **After:** 57.0, 51.0, 55.5 fps, **0 freezes over 100 ms** (max 50 to
      83 ms); pans still 60. Widths seen unchanged at both ends. WalkNYC is no yardstick here:
      it opens at street zoom and the gesture pinned it at maximum zoom on an empty street.
      ⚠ **The first zoom gesture started its zoom-out on *Começar passeio*** and started and
      ended two outings on the lead's phone (10:57, 10:58; diary only, flags back to off, trip
      31 untouched). The gesture now never touches below y = 1,750, asserted. **Left:** zoom at
      51 to 57, not 60: the capped pieces and the merged line's own cost while zooming.
      ✅ **Felt by the lead on the P30, 2026-10-19:** *"Pinching feels smooth now."*
      **Then, the lead: "still a bit of stutter while zooming"; the three leftovers.** Zoom over
      Funchal, switches, release build (none 46 to 55 run to run): no colour spans 50 to 52; no
      capped pieces 49 to 54; no merged line 51 to 56; one tiny line 59; points halved (15 m
      simplification, 4,603 to 2,450) 52 to 54; plain joints 47 to 54; all roads 2 px 56 to 57;
      half the pieces (about 300 lines) 39 to 47. **What is left is Google repainting thick,
      overlapping roads on every zoom frame**, plus the count once it grows. Done: `packTrace`
      (every free end at a polyline's end, two to a line: 49 lines, not 88), which keeps the count
      from climbing with every dead end; no zoom gain today, so not claimed. **Open for the lead:**
      the street-zoom width (4 dp, D-104 Provisional) is the remaining lever, a few fps.
      ⚠ **Measured 2026-10-19, it is not:** widths in dp at street/town/outskirts/island, zoom over
      Funchal, two runs each: A today 4/3/2.5/2 57.2, 49.8; B 3.5/3/2.5/2 47.6, 44.7; C 3/2.5/2.5/2
      45.7, 54.3; D 3/3/2.5/2 51.8, 50.9. They overlap; only 2 px (under 1 dp) was faster. The
      width is a choice about looks: `tools/out/width-options.html` shows the four for the lead.
      The lead kept A. **Tiles prototype (throwaway, not committed):** the trace painted into 256 dp
      tiles (a `TileProvider` in the `expo-maps` view), zoom over Funchal interleaved: **tiles 60.3,
      59.5, 59.7; lines 53.2, 57.3, 50.3**; pans 60. Costs, seen on the P30: Google stretches a level's
      tiles up to 2x before the next, so the width drifts (the prototype drew 1.5 to 1.8x A; centred,
      0.7 to 1.4x), soft mid-zoom, roads painted after the basemap in a new area. Shown to the lead in
      `tools/out/tiles-vs-lines.html`; **their call** whether to build it.
      ⚠ **Then, 19 Oct afternoon, two corrections.** (1) **Every zoom test until then ran over the sea
      south of Funchal**: the pan overshot, the anchor sat at y = 530, the roads only at the top edge.
      Like for like with each other, not with what follows. `measure-map-zoom.sh` now pans to y = 1,100
      and zooms there. Over the roads: lines 46.3, 57.5; tiles at 1, 1.25 and the prototype's width
      59.0 to 59.8, width no factor. (2) **With tiles the roads vanish mid-zoom**: orange pixels in a
      burst of screenshots through one zoom, lines 1,385 to 1,777 in every frame, tiles 1,913, 0, 0,
      1,959 (about half a second gone). So part of the tiles' 60 is no roads to draw. Keeping them on
      screen while zooming is untested. All of it shown to the lead in `tools/out/tiles-vs-lines.html`.
      ✅ **Decided, the lead, 19 Oct: the lines stay** (roads visible at every moment over the last few
      zoom frames). Tiles are not to be built.
      **The replay** (whole trip, `tools/record-frames.sh`): **28 fps, 27 freezes over 100 ms in
      25 s**: every 100 ms it resent every stroke as its own polyline. Now strokes go 8 to a line
      (`replayMap.STROKES_PER_LINE`, gaps across blackouts, a `version` per line) and the screen
      sends only changed lines through a new `setLines`/`removeLines` (`expo-maps` patch): **51
      fps, 2 freezes**. With no lines sent at all the film holds 60, so what remains is the same
      cost as zooming with roads on screen. Tried and dropped, no measured gain: 32 strokes to a
      line, Google's polylines changed directly instead of through Compose state. The replay's
      `properties`/`uiSettings` were new objects at every tick; memoised (no measured gain either).
      `tunnelDashes.ts` deleted: plain since 17 Oct, its last user was the replay.

- [x] **T-276** The lit roads: deep orange, thinner as the camera zooms out (D-104). **Built
      2026-10-10.** `map/traceWidth.ts` (4 dp from zoom 15, 3 from 13.5, 2.5 from 12, 2 below),
      read from `onCameraMove` on the home map only; `traceStyle.ts` `#B33A0A` / `#FF9A3C`, the
      share card's trace with it. Drawn first over the P30's own screenshots with the real lit
      roads re-projected from `matched_chain` (scratch tools, not kept). **Left:** judged outdoors
      on a walk in a town (island, town and street screenshots); step 2, the road at its own width
      above zoom 16 (the lead: one road driven both ways draws as two lines); the icon and splash
      still blue.

- [x] **T-273** The recorder started twice at each launch. **Done 2026-10-07.** Android reports
      "active" while the app is starting, and three listeners took it for a return to the front:
      the map's load (T-272), Play's purchase query, and the recorder's sync, which re-registered
      every geofence (and so a second burst of crossings, T-254). Not "only after a background
      event": a process started in the background and then opened sees none, and T-212 needs that
      start. The rule (`navigation/returnToFront.ts`, tested) is a change into "active" from any other
      state, from the state at subscription; `onReturnToFront` subscribes, used by all three. On
      the P30: one purchase check, one start, one registration at launch; home and back, one each.
      Found along the way: expo-sqlite's released-statement race (T-142) in SDK 57's wording
      ("doesn't contain valid id") reached the diary instead of the retry; `releasedObject.ts` now
      knows both. The repeated exits it left open are T-274.

- [x] **T-274** The repeated exits. **Done 2026-10-07.** Expo registers geofences with Android's
      initial ENTER and EXIT triggers (`GeofencingTaskConsumer.kt:168`), so each registration
      reports an exit for every place the phone is outside of. T-172 kept an exit when the place had
      *ever* been entered this trip, which stays true for good: on the P30 five places had one to
      four real enters followed by 165 to 429 exits (1,194 exits to 12 enters in trip 31).
      Now a crossing is kept only if it changes whether the user is recorded as inside
      (`geofenceEventDao.isInsideInTrip`, `shouldRecordTransition`). `reconstructVisits` already
      ignored both artefacts, so visits and stamps are unchanged; a test runs both through it. On
      the P30: three registrations, nothing stored (was 5 to 11 per launch). **The old ones,
      deleted** on the lead's yes: migration 5 applies the same rule in SQL (`LAG` over each trip
      and place; dwells neither counted nor deleted, as `reconstructVisits` ignores them, which the
      first draft got wrong and `migrations.test.ts` caught). On a copy of the P30's database:
      3,912 crossings to 14, visits identical for all 1,137 trip and place pairs; then on the P30
      itself, the same 14 and the same three stamps. Backup taken before, outside the repo.

- [x] **T-272** ⚠ **It broke a new visitor's first map, found and fixed 2026-10-08** (`085304c`): with
      fixes but no road lit yet, the snapshot's whole-trip frame was null behind an `as Bounds` cast,
      and every launch said *"The map could not start"*. Seen on a fresh emulator install; the P30,
      whose trip always has lit roads, could not show it. **The cold start. Done 2026-10-07**, the lead's ask: *"my phone takes a bit to load,
      I'm tired of seeing a white background with blue lines circling"*. Measured on the P30 with
      timing marks (tap = 0): JavaScript at 2.9 s, the stamp pass 4.2 s (one SQL round trip per
      visit, queued behind a busy JS thread), the trip's fixes 2.6 s, the roads 6.5 s (network decode
      3.6 s of it): the map's roads at about 16 s, and the whole load ran **twice at once**, because
      Android reports "active" as the app starts and that counted as a return. Fixed three ways:
      only a return from the background reloads; the map draws the roads and camera it last showed
      (`map/mapSnapshot.ts`, `app_state.map_snapshot`, ~33 KB) as soon as the cheap reads are in,
      and the stamp pass and the matching run behind them; and the animated splash (T-257) stays
      up, the road breathing, until the map reports its tiles (6 s cap). Result, screen captures
      from the tap: map with roads at 4.4 to 4.9 s, splash until then, no white screen; the first
      launch after an install still takes the slow path once, to write the snapshot. Not done: the
      stamp pass's per-visit queries and the network decode are still slow, now hidden.

- [x] **T-254** The jank. ⚠ **Solved 2026-10-07, see the end of this entry.** Measured with `tools/measure-jank.sh` (the reviews' 9 pans and 2 double
      taps, made repeatable) on a **non-debuggable** build, P30, 2026-10-07. **Most of the review's
      6.3% / p99 32 ms was the debuggable flag:** the same build without it gave 0.81, 2.74 and 2.02%,
      p99 15 to 19 ms. Cold start 196 to 302 ms (the review's 1,436 ms was debuggable too). Then the
      cause found: every camera move sets state, and the home map's `polylines` was a new array on
      each render, so all lit roads were resent to the native map dozens of times a second; memoised
      with `properties` and `uiSettings`. After: 0.27, 0.27, 1.36, 1.90% (first run after launch,
      3.98%, excluded as warm-up), p99 14 to 20 ms. **Roughly halved, target (≤1%, p99 ≤16 every
      run) not reliably met; the spread between runs is as large as the effect.** Memory 300 to 339
      MB, target 280 not met. Then the camera centre became a ref and only *Centrar*'s yes/no is
      state (`offerRecentre` in `mapFence.ts`, tested), so a pan no longer re-renders the screen:
      warm-up excluded, 0.27, 1.09, 2.73, 3.54, 2.19% (mean 2.0), p99 15 to 22 ms, memory 279 to
      302 MB. **No measured gain; kept as less work.** Next hypothesis: expo-maps recomposes its
      Compose map on every camera move (its `LaunchedEffect` on `cameraState.position`), which no
      JS change reaches; test by measuring with the lit roads hidden, and against an empty trip.
      **The probe:** a store build drawing no lit roads gave 0.00% on 5 of 5 runs, so the roads were
      the cause. **The cause:** expo-maps' `updateCameraState()` read `cameraState.position` while
      composing, and a composable that returns a value is no restart scope, so every camera move
      recomposed the whole map content, comparing every polyline's points. **The fix** (in the
      expo-maps patch): the two camera listeners in their own `CameraEvents` composable. **After:**
      0.00% janky on 5 of 5 runs, p99 9 to 10 ms (24 Sep: 0.72%, 15 ms; WalkNYC 0%, 8 ms). *Centrar*
      still appears after a pan and goes after a tap. ~~Memory 286 to 320 MB: the 280 target is
      not met~~ **Memory met 2026-10-07**, store build, three runs: 274 to 280 MB straight after the
      workload, 266 to 270 settled, still 0.00% janky. ⚠ **A single reading 3 s after the workload
      was measuring the garbage collector**: Google Maps' Java heap swings 30 to 270 MB as it decodes
      tiles. Sampled every 10 s for two minutes, the app grew to 350 to 470 MB, and a one-second
      heartbeat plus heap readings written to the diary (logcat drops lines on the P30; release
      Hermes has no profiler) found why: **geofence crossings arrive in bursts, up to ~70 at once
      after a launch, nearly all exits from far-away places, and each ran `checkTripEnd`**, which
      reads every crossing and fix of the trip. The JS heap reached 166 MB live. Fixed: only a
      departure point's crossing runs it (`isDeparturePoint`). Also: the award pass answers speed
      windows from the trip's fixes in memory (`staleSpeed.speedLookup`, tested against the old
      SQL; was two queries per visit, the geofence part 7 ms now), `findArrivals` rejects by a
      lat/lon box before measuring, and the road file's encoded polylines are released once
      decoded. Tried and reverted: 32-bit coordinates (metre-long edges collapse to zero length,
      `roadGraph.test` caught it). **Open:** why the burst (two registrations per launch,
      "recording started" twice; Android's initial exit trigger?), and the pass's two trace scans
      (coverage 0.8 s, arrivals before the box 1.3 s) run once a minute and grow with the trip.
      ✅ **Coverage, 2026-10-07:** the trip was filtered, bounded and gridded again for each of the
      18 levadas, the grid keyed by strings built per lookup and each cell copied into a new list
      per segment. Now prepared once (`indexTrace`), numeric cell keys, cells read in place. On the
      P30's 17,824-fix trip, on the PC: **314 ms to 17 ms**, every levada's figures identical
      (compared against the previous version; a test pins it). ✅ **Arrivals too:** the trip is
      indexed once by grid cell (`indexArrivals`) and each of the 101 geofences reads the cells
      around it, back in the trace's order before the time sort, so twin fixes at one second keep
      their order and a stay's walked distance cannot change. PC, the P30's trips: 242 ms to 6 ms
      (17,824 fixes) and 75 to 2 ms (6,509); identical stays on both, nine of them.
      ✅ **And the read:** the pass read the whole trip from the database every minute.
      `getTraceFixes` now keeps it in memory (`storage/traceCache.ts`): each read asks only for the
      trip's row count and newest id, then for rows added since, merged in `ORDER BY ts, id` order,
      and reloads whole on anything else; erase-all and restore forget it. Replayed on the P30's
      two trips at four cut points each: every cached read identical to a fresh one. **To see on
      the phone tonight** (map roads, the viewer, the pass), with the coverage and arrivals changes.

- [x] **T-266** The battery permission, decided: **kept** (L2), with Google's text quoted in D-045:
      location tracking is not on its list; the case is "core function adversely affected". Play
      declaration drafted there; deleting the module is the fallback if Play refuses.

- [x] **T-265** The privacy policy, complete. **Done 2026-10-07:** who is responsible ("Eduardo 7",
      `DEVELOPER_NAME` in `brand.ts`, as Play names the developer; the lead's L3), the contact, a
      purchases section (Google Play takes the payment; the app keeps the answer and the time), the
      right to complain to the CNPD; EN and PT in *tu*; a test for each. Activity and per-stamp
      notices were already in. **The lead read the Portuguese 2026-10-08: "good"** (also closes T-160b's ask). Hosting is
      T-267.

- [x] **T-255** One Portuguese voice, *tu* (D-098). 79 strings, 35 policy sentences, "selo" made
      "carimbo"; a test fails on the *você* markers (67 hits on the old text). **Read and approved by the lead**
      2026-10-06 (OQ-8), from `tools/out/voice-review.html`. Built into the P30's field
      build 2026-10-06 21:51.

- [x] **T-311** **Play rejected version 13 for production: "Declaração em destaque inadequada".**
      **Fixed 2026-11-21, version 14.** Play's User Data policy wants *every* runtime permission
      request "immediately preceded" by the disclosure; the first-run card before Android's first
      location dialog only said "needs your location", and the T-123 video showed that dialog
      before the disclosure (12 s, then 16 s). Now: the first location card carries the three
      facts (`onboarding.location.body1`/`body2`, `i18n.test.ts`); the map's *Permitir
      localização* button and notice open that card standalone, not Android's dialog; on Android
      the later "all the time" disclosure asks itself, where it used to hand over to the upgrade
      card, a card without Play's words between disclosure and ask, and the downgrade card goes
      through it. Found on the way: **location refused with a trip on the phone, the map did not
      start** (*Não foi possível iniciar o mapa*: `getLastKnownPositionAsync` throws without
      permission; T-287 was tested on a clean install, no trip, so never hit it); it now answers
      null. **Seen 2026-11-21:** P30 (vc14 field build, `install -r`, backup
      `p30-2026-11-21-before-vc14`, location revoked then given back through the new cards: always,
      recording automatically, 26 stamps and 32 trips intact); Android 14 emulator, clean install:
      disclosure, while-using dialog, disclosure, settings page. 1,276 tests.
      **AAB built 2026-11-21:** `Madeira-fieldwork/apks/bruma-0.1.0-vc14.aab` (SHA-256
      `cdcfad71…7435`), store build, upload key, four ABIs, **founder window from 2026-11-21**
      (the lead: "the day it goes live, which will be today"; purchases before it count, so it
      closes 2027-02-21). `smoke-release.mjs` **passes without `--internal`** on the P30 with a
      field build whose JavaScript is byte-identical to the AAB's (backup
      `p30-2026-11-21-before-vc14-smoke`). **Video filmed** (`tools/out/t311/`, see the Play doc). **Uploaded and sent for review by the lead 2026-11-21**: new video in the declaration,
      closed track on 14. **Open:** Google's answer; record it here.
      **Closed 2026-12-16** (the lead), finished by its own notes.

- [x] **T-322** **Review stamps that sit on top of each other (the lead, 23 Nov).** The lead:
      Praia da Baía D'Abra and Cais do Sardinha are basically the same place, which makes little
      sense when Madeira has only 8 beach stamps. Measured from the geofence centres in
      `content/pois.json`: Abra to Cais 1,177 m, both on the PR8, and Cais is 377 m from the
      Ponta de São Lourenço viewpoint, so one walk to the tip awards **three** stamps, two of them
      beaches. Cais do Sardinha is a quay, not a beach. Likely outcome: drop one of the two (or
      move Cais out of *beach*) and spend the beach slot on a beach elsewhere (D-078 allows the
      canvas to grow, but only with places worth going to). Other close pairs to look at while
      there, each a stamp beside its own village or neighbour: Porto Moniz and Forte de São João
      Baptista 128 m, Praia da Calheta and Calheta 165 m, Monte Palace and Monte 252 m, the
      Funchal centre landmarks (Sé, Teatro, CR7, Mercado, all within ~900 m), Fanal and Levada dos
      Cedros 357 m. Levada do Risco and Levada do Alecrim share a start geofence at Rabaçal (0 m),
      probably on purpose, since they are two different walks. Method is D-064: a defended draft,
      the lead vetoes.
      — **The beach half, done 2026-11-23 (the lead chose it).** The test that decided it: would
      anyone go there for its own sake? Closeness is fine when each place is (the Funchal
      landmarks); Abra and Cais are stops on one walk that already has its stamp. **Both cut.
      Five added**, coordinates from OSM's beach ways: Praia de Machico, Praia do Garajau,
      Praia da Alagoa (Porto da Cruz), Complexo Balnear do Lido, Praia da Madalena do Mar.
      Madeira 81 → 84 places, beaches 8 → 11. Machico and Madalena were moved ~75 m inland: OSM
      centres a beach polygon on the waterline and `build-regions` put both in the sea. Garajau is
      271 m from the Ponta do Garajau viewpoint, so its radius is 120 m and the top does not earn
      the beach. **Calhau da Lapa skipped (the lead, 9 Dec):** OSM marks the only path down closed by
      rockfall, guides say shut since 2022, reachable only by summer boat from Ribeira Brava; add
      it if the path reopens (pier at 32.66165, -17.03751, Cais do Calhau da Lapa).
     
      `build-levadas` and `check-names` not re-run, Overpass again (no levada changed). ⚠ A user
      who earned Abra or Cais since launch keeps the row in `stamp_award`: the passport ignores it
      (it walks the pack), and since a17e393 (9 Dec) the trip list's `stamp_count` counts only places still in the pack;
      checked 9 Dec that every other reader of `stamp_award` (trip viewer, totals, film, days,
      medals, announcer) skips them too. Ships
      with the next store build; not on the P30. The close pairs above are not reviewed.
      **9 Dec:** the cut is live in version 19. The trip list now counts only stamps of places in
      the pack (`getTripSummaries(placeIds)`); the query run on the P30's backup gives trip 31 its
      33, as before (it never earned Abra or Cais). 1,408 tests. Not in a build yet.
      **9 Dec: the close pairs, a draft for the lead to veto (D-064).** Every pair of geofence
      centres under 600 m, measured from `content/pois.json`. The test is the beach half's: is each
      worth going to for its own sake? Closeness alone is fine (the Funchal landmarks).
      - **Cut Forte de São João Baptista** (128 m from Porto Moniz, 511 m from the pools). Porto
        Moniz's 600 m circle holds both, so one stop there gives three stamps. People go for the
        pools; the fort is the aquarium's building. ⚠ Unsure: kept, it could be renamed for the
        aquarium, which some do visit.
      - **Keep Calheta and Praia da Calheta** (165 m). One visit gives both, but the beach is a
        destination and the town has the marina and the cane mill. ⚠ Unsure: the town's own line
        leans on the beach.
      - **Keep Santana and the Parque Temático** (505 m). ⚠ Unsure: the park is the weakest
        landmark of the 16; a family day out, little else.
      - **Keep, each earns its stamp:** Monte and Monte Palace (252 m; the garden is a trip of
        its own), Porto da Cruz and Praia da Alagoa (273 m), Seixal and its beach (537 m).
      - **Keep, no double stamp:** the levadas sharing a start (Risco, Alecrim and 25 Fontes at
        Rabaçal; Nova da Calheta and Rocha Vermelha, 259 m; Fanal and Cedros, 357 m) each need
        their own end. Garajau already done (radius 120 m).
      **The lead, 9 Dec: "Cut the fort".** Done: Forte de São João Baptista out of
      `content/pois.json` (Madeira 84 → 83, landmarks 16 → 15), and out of the demo month's route.
      `validate-content` and `build-regions --assign` clean (no region changed), 1,408 tests. Its
      `stamp_award` rows stay and are ignored like Abra's. The rest kept as drafted. Not in a build
      yet; the next store notes should not quote a count (D-114).
      **Closed 2026-12-16** (the lead), finished by its own notes.

- [x] **T-325** **The passport's front page, and an island you can use (the lead, 23 Nov).** The
      lead found the top of the passport too plain and too tall for what it says. Three rounds of
      sketches (`tools/preview-passport-cover-options.mjs`, rounds 1 to 3; round 2 rejected as
      worse), then one finished design the lead chose (`tools/preview-passport-cover-final.mjs`):
      one left edge, the count and the trip side by side, a round play button, a five-piece
      progress bar, the island's outline beside the title. The lead then asked for the island to
      be usable: sketched over five rounds (`preview-island-interaction.mjs`, `-inline.mjs`,
      `-bubble.mjs`), the lead chose **inside the page, not over it** and **a bubble, not a card**.
      Built: `passport/islandView.ts` (pure: dot states, tap test with the *squarely on one dot*
      rule, bubble placement, zoom fit, what is new since last opened), `passport/islandRoads.ts`
      (every trip's lit roads in the island's box), `ui/PassportIsland.tsx`, the header in
      `PassportView`, the data in `PassportScreen` (app state `passport_island_seen_ts`). Gold
      dot, gold ring (locked), grey (not visited); the bubble does what tapping the stamp in its
      row does (trophy, card with unlock, place card), so no new route. Close places list (at
      most four) with *Zoom in*; double tap zooms; *Whole island* returns; the five chips filter;
      the places earned since the last opening light last with a burst and a label. Every trip's
      road is drawn unmasked: it is the owner's own page, like the trip viewer. All trips' total
      moved from under the number to the trips list. ⚠ Captions are 14, not the sketch's 10 to
      13: the app's floor (`accessibility.test.ts`); the bubble is 280 wide for it. ⚠ Not built
      from the sketch: the roads drawing themselves in, the pulse, a gliding zoom, two-finger
      pinch. Reduce motion: no fade, no lighting sequence. 1,319 tests.
      **Closed 2026-12-16** (the lead), finished by its own notes.

- [x] **T-354** **The home map's lit roads as one polyline (7 Dec, the lead: "build it").** From
      T-353: the zoom over Funchal 45.6 fps with T-278's 89 packed polylines, 51 with one, 56 with
      none; points and width no factor. `NativeMapScreen` draws `mergeTrace` of every lit piece as
      one polyline with gaps. Price: loose ends stop square, seen only magnified on the P30.
      Tunnels unchanged (solid). Trip viewer still packs (`TripViewerScreen`), not measured.
      **Measured** (plain build of 18c731d, P30, three zoom runs): pan 58.7, zoom 48.5, 47.9, 49.3
      with 1 to 2 stalls over 50 ms, against today's 44.9, 42.3, 49.7 with 2 to 5. Smaller than
      the T-353 prototype's 51, steadier. **On the P30 7 Dec** as a field build of 18c731d (backup
      `p30-2026-12-07-before-t354`, integrity ok): island view whole, no stray line across a gap,
      recording on, no crash. ⚠ Not in Play. To judge: the zoom by hand, and loose ends outdoors.
      **The lead, by hand, 7 Dec:** *"slightly smoother but some lag spikes can occur. But that's a
      good improvement."* Kept. Open: the remaining spikes (1 to 2 stalls per zoom run; none
      without lit roads). Untested guess: each width step crossed (`widthSteps`, four of them)
      makes Google rebuild the whole 393 km line at once.
      **Tested 7 Dec, the lead: "test it"** (plain builds, five zoom runs each, alternated): with
      the four steps 49.3 fps average, 9 stalls, worst 82.8 ms in four runs of five; one fixed width
      50.0, 7 stalls, worst 66.2 ms in every run. So the steps cost **one extra ~83 ms hitch** per
      zoom, not the other stalls: 1 to 2 hitches of ~66 ms remain with a fixed width too, i.e. the
      line itself. Not worth a fixed width (too heavy at island view); no app change. P30 back on
      the field build of 18c731d (DEBUGGABLE, recording on, no crash, integrity ok).
      **Closed 2026-12-16** (the lead), finished by its own notes.

## Release readiness — the plan from the 2026-09-22 review (order superseded 2026-10-06)

### Decisions only the project lead can make (tier 3)

- [x] **T-182** ✅ **Decided 2026-09-23: A — D-084.** **Decide what the paywall does at launch** — P0-3. Three options: billing in
      public v1, or a v1 with no lock (then say how early users are grandfathered, since D-075
      never takes a visible stamp away), or dropping the lock idea. *Recommended: run the beta
      unlocked, and ship public v1 with T-156.*
      — ✅ **Applied 2026-09-24: the beta half was never built.** Every build locked stamp 11
      onward, testers' included. Now `EXPO_PUBLIC_PROA_BETA=1` at build time unlocks
      (`entitlement/betaBuild.ts`, read only in `entitlementStore.isUnlocked`), and Settings says
      *0.1.0 (beta)*. Verified in the bundles: beta and store differ by one opcode.
      `docs/dev-build.md` has the command and the re-bundle trap.

- [x] **T-183** ✅ **Decided 2026-09-23 — D-087, after WalkNYC's recorder: pause yes, a short summary when a walk stops.** **Decide what "recording" means** — P1-2. Today the home button says *Começar a
      registar* while background recording is already on. *Recommended: background recording is
      the product. The home control shows the real state, and "Start" appears only when
      background permission was refused (D-008).*

- [x] **T-184** ✅ **Decided 2026-09-23: A — D-085.** **Decide whether the home map shows places not yet collected** — P1-1. This
      revisits D-070 (Provisional). *Recommended: faint marks for all 80, with the nearest one to
      three called out.*

- [x] **T-185** ✅ **Decided 2026-09-24: both, D-088** (the button plus the three-day silence). ~~Still open 2026-09-23.~~ Fix T-195 first; it may shrink the question. **Decide how a trip ends when nobody flies home** — P1-7: residents, long stays,
      and a phone that is off on the flight. *Recommended: fix T-195 first, then add a manual
      "finish this trip".*

- [x] **T-186** ✅ **Decided 2026-09-23: B, in-house from the stamp art — D-086.** **Decide who draws the icon and brand mark** — P0-1. *Recommended: a paid
      designer. The project has nobody to judge artwork.*

- [x] **T-213** ✅ **Finished 2026-09-25: D-089 Accepted.** The project lead settled it in
      conversation: the map free and unlimited, **5 stamps + the first levada** free, **€5.99 once**
      for all of Madeira, **set medals** and a **founder stamp** (buyers in the first 3 months, by
      Google's purchase time) paid only, **tilt and shine** on every stamp, the video's limit in v1.1
      (medium mark + 2 s end card on free). Storyboard review (Q3) dropped. ✅ The app has the new
      allowance since T-232 (2026-09-26).
      → **The build: `docs/archive/monetization-execution-plan.md` (2026-09-25).** Tasks **T-232 to T-239**
      and **T-156a to T-156e**, reserved there; each is added here when it starts. Its nine
      questions (OQ-1 to OQ-9) were **all answered 2026-09-25**: every recommendation accepted.
      *As opened:* **The monetisation study — D-089 (Provisional)** ⇠ nothing; ⚠ must finish before
      D-084's public release. Plan: `docs/archive/monetization-study-plan.md`. The project lead's
      hypothesis, 2026-09-24: very few free stamps, the video free with a huge watermark, the map
      unlimited. Desk work first (Q1 itinerary model, Q4 watermark mock-ups, Q6 price, Q8 library
      check). The lead decides N, video path A/B and the price. **No `app/` change until D-089 is
      Accepted.**
      ⚠ **Desk half done 2026-09-24:** Q1's model (`tools/stamp-days.mjs`), Q4's mock-ups
      (`preview-film.mjs --watermarks`), Q6's price check and Q8's four checks are written into the
      plan. Waiting on the project lead: N (Q2), A/B (Q5), the price (Q6), people for Q3/Q4.

- [x] **T-240** **Rename Proa to Bruma in code and copy (D-092)**. ✅ **Code 2026-09-25:**
      `APP_NAME` is Bruma; `app.json`'s name and the six permission strings; the generated
      `android/.../strings.xml` `app_name` edited to match (the next prebuild writes the same);
      `docs/privacy-policy.md` regenerated; `brand.test.ts` now sweeps for *Proa* as well as
      *Madeira Explorer*, in `src/` and `app.json`. 796 tests pass, typecheck clean.
      **The package stays `com.proa.madeira`** (project lead): no Maps key change, no prebuild
      `--clean`, the P30's beta data kept. So do the slug, the scheme and every internal "proa"
      (`EXPO_PUBLIC_PROA_BETA`, `PROA_UPLOAD_*`, `proaFieldBuild`, the logcat tag): no user reads them.
      ⚠ **Not yet seen on the phone:** the name under the icon needs a new build.
      ✅ **Store copy 2026-09-26:** title, short description (chosen) and full description (approved
      as is "for now") in `marketing/archive/marketing-plan.md` §4. Portuguese (Portugal) listing ✅ approved 2026-09-26; German translated, Provisional (unreviewed:
      nobody on the project speaks it).

- [x] **T-187** **The project lead's own actions:** ✅ **domain bought 2026-09-25: `bruma.lol`**, for a
      WalkNYC-style page (walknyc.app) and to host the privacy policy (T-206); a domain to host the privacy policy, and
      `CONTACT_EMAIL` (D-044); the TMview/INPI search on ~~"Proa" (D-074)~~ **"Bruma" (D-092,
      2026-09-25)**, ⚠ **done 2026-09-25 and it failed**: a live app *Bruma: Fog of War City Map*
      and EUTM 006378988 BRUMA (details in D-092); Proa screened cleanest of the fallbacks. ✅ **Bruma kept anyway** (the app looks abandoned). **Left:** an
      attorney's view on EUTM 006378988 (recommended, not required). **Not registering Bruma** for now
      (project lead, 2026-09-25; revisit after launch, D-092); the upload key (T-117e). **Start them on day one**: each is small, but they
      take the longest to come back.
      ✅ **Satisfied 2026-09-25: the search is done and Bruma is kept (D-092).** It had to precede
      creating the app in Play Console, which fixed the package name (`com.proa.madeira`, kept).
      Monetisation plan, Phase 0 step 0.0.
      ✅ **App created in Play Console 2026-10-04** (project lead): *Bruma: Madeira Walk Tracker*,
      free, `com.proa.madeira`. Play Console asked for the package name at creation, not at the
      first upload as the docs had assumed, so it is permanent from that date.
      ✅ **First AAB uploaded to internal testing and `passport_madeira` active, 2026-10-04**
      (monetisation plan steps 0.3, 0.4). ⚠ **Open:** Google's app signing SHA-1 is not yet on the
      Maps key, so a build installed from Play shows a grey map until it is (T-207).
      ✅ **Fixed the same day:** the Maps key now carries three SHA-1s for `com.proa.madeira`:
      debug, Google's app signing and the upload key (project lead). Not yet seen: no Play install
      or upload-key build has drawn the map.
      **Closed 2026-12-16** (the lead), finished by its own notes.

### ⚠⚠ Found 2026-09-26: the recorder stalled and said nothing (T-242 and T-243 fixed)

- [x] **T-242** ✅ **Fixed 2026-09-26, seen on the P30.** **The recorder stopped after a cold start
      with deliveries waiting, and said nothing.** Found when the project lead drove to Praia dos
      Reis Magos with *Começar passeio* on and nothing was recorded; the last fix before that was
      2026-09-25 14:31, minutes after the beta install. **Not mobile data, not T-232's build.**
      Cause: expo-task-manager 57 (57.0.20 too) deletes the task manager's registration two
      seconds after a startup backlog drains, while the JS stays alive; every later delivery
      waits for a registration that never returns. **Fix:** expo-task-manager 58.0.8's own two
      lines, backported with `patch-package` (`app/patches/`), and the module **built from source**
      (`package.json` → `expo.autolinking.android.buildFromSource`), because it ships a prebuilt
      AAR and a source patch alone changes nothing. `taskServicePatch.test.ts` (4 tests; two
      watched failing on the unpatched source, one on the missing setting). **P30:** a cold start
      with a backlog, which died within 20 s before, saved fixes for 2.5 min on screen; a batch of
      10 arrived at 19:17:59 with the app in the background during an outing. **801 tests.**
      Post-mortem: `docs/task-notes.md`.

- [x] **T-243** ✅ **Fixed 2026-09-26, in Node only.** **A trip that lapsed inside a batch would
      have deadlocked the recorder.** `closeLapsedTrip` ran inside `recordingQueue`, and closing a
      trip folds the WAL through `recordingQueue`: the queue waited for itself. Now the lapse is
      decided inside the queue and the fold runs after it lets go (`recording/queuedBatch.ts`,
      pure; `checkTripEnd(now, { foldWal: false })`). `queuedBatch.test.ts` runs the real serial
      queue with a fold that queues like `truncateWal`: the two stall tests **timed out on the old
      order** and pass on the new, a probe proves the timeout detects a stall, and a source check
      fails if the sink folds inside the queue again (watched failing). **806 tests.**
      ⚠ **Not induced on the P30:** it needs a trip silent past the lapse rule. No `trip_end`
      row has ever come from this path on the phone.

- [x] **T-244** ✅ *(superseded by T-245, D-093)* **The map draws lines where nobody went** (the project lead, again, 2026-09-26).
      Measured on the P30's real fixes (`docs/field-notes.md`, 2026-09-26): **(1)** a phone
      lying still for days drew 0.8 km and 0.3 km of lines out of GPS drift that wanders 20 to
      110 m smoothly over minutes at ±5 m, which no position-only rule can tell from slow walking;
      **(2)** holes the recorder did not admit to were bridged by straight strokes of 4.0 and
      3.2 km. ✅ **(2) fixed:** `MAX_DRAWN_STEP_M = 500` in `traceGeoJson.ts` (the driving
      profile's honest step is about 420 m). Two tests fail without it; four fixtures that used
      kilometre steps for convenience now move like a walk or a drive. ⚠ **A trade-off, pinned by
      a test:** a drive the recorder starved (points kilometres apart) is now a gap, not two
      straight chords; a normally sampled drive is still one line. **809 tests.**
      ⚠ A first attempt at (1), absorbing lone strays into a stop, passed its own tests and
      changed nothing on the real data (the strays are not lone): reverted, not committed.
      **Open, the project lead's call:** (1) and *"only the real streets"* are both answered by
      snapping to roads, which D-032 defers and D-082 (Provisional) declines.
      **(3) not measurable yet:** no real outing on Madeira is recorded; the next one is.

### ⚠⚠ 2026-09-27: the map lights roads, not GPS positions (D-093)

- [x] **T-245** ✅ **The map draws the roads and paths travelled, matched on the phone** (D-093,
      the project lead's choice 2026-09-27, after WalkNYC). `content/roads.json` (59,216 edges,
      6,539 km, 2.7 MB) from `tools/build-roads.mjs` over the local Portugal extract;
      `app/src/matching/`: graph and grid, bounded Dijkstra, a motion gate from the receiver's
      speed, a hidden Markov matcher, spur trimming and stitching, timed paths and the mask clip.
      The map, the share card and the film all draw roads; exports are cut at the mask circle.
      expo-maps patched for round joints and caps and built from source. OSM credited in
      Licences. **860 tests.** Measured: `node tools/eval-matching.mjs` (numbers in D-093); the
      desk's drift lights 11 m and 0 m where the old line drew 0.8 km and 0.3 km.
      ✅ **Seen on the P30** with a probe database (four synthetic trips over real streets, then
      the real database restored byte for byte): lines on Google's streets at street zoom;
      **tunnels now drawn faded** after they read as random lines; network and matching run in
      12 ms slices; chains kept in `matched_chain` + `match_progress` (migration 3), so a second
      cold open rematched 1 chain in 67 ms. `smoke-release.mjs`: every screen, replay included.
      ⚠ **Found along the way:** Android writes speed **exactly 0** for "no speed" (243 network
      fixes), which a naive gate would read as standing still; the old export drew a **chord across
      the mask circle** whenever a gap was short; the first decode blocked the P30's JavaScript
      thread for **1,241 ms** (now sliced, see D-093).

- [x] **T-247** ✅ **The motion sensors as a second witness, and the cable cars** (D-094, 2026-09-27).
      Local module `app/modules/activity-transitions` (Activity Transition API, receiver, file
      queue), `activity_event` (migration 4), fixes labelled on insert and again at match time; the
      motion gate, mode costs in routing (bounded by real metres), and the driving rate from *in a
      vehicle*. Aerial lifts in `content/roads.json`, drawn faded ("tunnel" became "faded"). The
      onboarding ask after location, and once for those past onboarding. Privacy policy updated
      (and an untrue step-count sentence removed). **878 tests.** Numbers in D-094.
      ⚠ **Found along the way:** the first mode cost made a dear road impossible (a wrong *walking*
      label lit 0% of a VR1 drive); the release manifest generated by `withoutUnusedPermissions.js`
      still stripped the permission until regenerated (`writeReleaseManifest`), caught with
      `aapt dump permissions` before install.
      ⚠ **Waiting on the project lead:** the permission on the P30 (the ask is on screen), then a
      check that transitions arrive in the background on EMUI.

- [x] **T-244** ✅ **Superseded by T-245.** The map no longer draws fixes, so neither the drift nor
      the chords can reach it. `MAX_DRAWN_STEP_M` stays for the film's fallback path.

### The monetisation build (`docs/archive/monetization-execution-plan.md`, D-089, D-091)

- [x] **T-232** ✅ **Seen on the P30 2026-09-26.** **Free allowance 10 → 5, plus the first levada** (D-089 rules 2, 3; OQ-1).
      ✅ **Code 2026-09-26:** `FREE_STAMP_ALLOWANCE = 5`, at most 6 shown. Comments that stated ten,
      eleven or €4.99 corrected in `freeTier.ts`, `passportButton.ts`, `PassportView.tsx` and the
      workbench; the price now appears nowhere in `app/` (a Play Console setting). **OQ-1:** rank
      thresholds kept at 1/10/25/all; `stampTier.ts`'s silver reason rewritten (the rank counts what
      was collected, locked included, so it has no link to the allowance).
      **Tests (797):** 7 in `freeTier.test.ts` fail against 10 (checked before the change): the
      fifth shows and the sixth locks, a levada earned third leaves the sixth locked, never more than
      six, ties at the 5/6 boundary, the constant. *"A levada earned sixth is shown"* passes under
      both and is a spec, not a guard. `stampTier.test.ts` fails if silver and the allowance
      coincide (it did at 10). `tripProgress.ts` joins the modules forbidden to import
      `entitlement/`, because the rank reads its count and must keep counting locked stamps.
      **Workbench:** "23 stamps, free tier" shows 6 of 24 earned, 18 locked (was 11).
      **P30:** a store field build (no beta flag) reads *Bruma · Versão 0.1.0*, no "(beta)";
      `smoke-release.mjs` passes every screen. The phone had no awards, so with the project lead's
      consent its database was backed up (SHA-256), given 8 synthetic awards (7 viewpoints, then a
      levada) and read through `uiautomator`, swiping each row sideways: **6 shown** (the first 5
      viewpoints and the levada), **2 locked** (the 6th and 7th, labelled *já lá esteve*), and the
      passport button reads *8 de 80*. The original was restored and its checksums matched.
      Post-mortem: `docs/task-notes.md`.

- [x] **T-156a** ✅ **Tested 2026-10-04.** **Purchase rules, pure** (plan §5 Phase 2, D-091).
      `entitlement/purchaseRules.ts`: `decidePurchases(purchases, productId)` returns unlocked,
      pending, the purchases to acknowledge and the earliest purchase time. **Not the obvious
      shape:** it is generic over the adapter's own purchase type, so `toAcknowledge` hands back the
      adapter's objects, token included, without this module ever seeing a token (§1.1: never log
      one). Two rules the plan did not spell out: `pending` is reported only while nothing has
      unlocked, and a purchase time that is missing, zero or not finite unlocks but is **not
      kept** (zero would make that buyer a founder, T-233). **12 tests**, including one that fails
      on any runtime import. Nothing a user sees, so no P30 evidence is owed. The product ID is
      still to be chosen with the project lead (§4.2, permanent), before T-156b.

- [x] **T-156c** ✅ **Seen on the P30 2026-10-04.** **Billing sync and the lifecycle.**
      `billingSync.ts`, started once from `App.tsx`: connects, asks Google what the account owns at
      launch and on every return to the front, listens while open, and offers `buyPassport`,
      `restorePurchases`, `passportPrice` and `subscribe` to T-156d/e. Does nothing in a beta build
      or for a pack with no `productId`. **The order (save, then acknowledge) is a pure module,
      `purchaseFlow.ts`**, with injected store and database, so a Node test holds it: saved before
      acknowledged, nothing acknowledged if the save fails, a failed acknowledgement retried by the
      next query. `mergeEntitlement` (pure) is the never-relock rule and keeps the earliest purchase
      time; `entitlementStore.recordStoreAnswer` applies it and stores `purchase_record` (time only).
      `setUnlocked` is gone: nothing called it, and it bypassed the rule. Answers are serialised, and
      a failed call drops the connection so the next one reconnects. **OQ-7 was already true:**
      erase-all clears the whole `app_state` table. **Tests (943).**
      **P30:** `billing` diary lines (a new kind: counts only, never a token) read `owned 0, unlocked
      false, pending false` 3 s after launch and again after each return to the front; the Play
      Store logged the connection. **Found:** a resume query never left a trace, so "did it check?"
      was unanswerable until the diary line existed. Launch produces two queries (mount, and
      `AppState` turning active), harmless because they are serialised. **To move the P30 to the
      upload key** it was uninstalled after a pull; the database went back through `run-as` before
      first launch (checksum matched) and the recorder restarted on its own.

- [x] **T-156e** ✅ **Seen on the P30 2026-10-04.** **The passport in Settings.** A *Passaporte* group
      above Data: *Desbloquear o passaporte* while locked, *Recuperar compra* always (a purchase
      from another phone, or after erase-all, OQ-7); none in a beta build. The rule is
      `entitlement/settingsPassport.ts` (pure, 3 tests). Both rows open the unlock sheet; *Recuperar
      compra* opens it already asking Google (`startWithRestore`). The counts come from
      `stampAnnouncer.earnedStamps`, now exported rather than copied. Two new glyphs, an open
      padlock and a circle coming round. The footnotes avoid a pronoun, so neither register (the
      sheet's "tu", Settings' formal) clashes. **Also the way into the sheet with no locked stamp**,
      which a Play-installed build needs: its database cannot be probed. **P30:** the group and its
      footnote read as written; *Recuperar compra* answered *O Google Play não encontrou nenhuma
      compra nesta conta* with the price on Buy. **Version code 2** (`app.json` and the generated
      `build.gradle`), for the AAB that carries this, the sheet and the trip backup to Play.

- [x] **T-250** **First run, after WalkNYC** ⇠ the project lead's pick (section 4 of the same page).
      One card per ask, same layout, a step count, and a replica of Android's dialog with the right
      answer marked; *Permitir sempre* asked in first run as WalkNYC does, which reopens D-008's
      twelve-hour delay. ⚠ **Bug first, reported 2026-10-05:** after the Play install, one
      permission ask *"popped off randomly"* before the project lead could accept it. Suspect two
      prompts racing at launch (onboarding, the downgrade notice, the stamp pop-up); find it on the
      P30 before redrawing anything.
      ✅ **First run approved 2026-10-05** as drawn (O1 to O3), *Permitir sempre* in first run included.
      **Bug hunt, 2026-10-05.** The P30's log no longer reached the install (it starts at 09:13), and
      by then the project lead had granted *Permitir sempre*, so the vanished ask could not be
      repeated there. On the emulator (Android 14, the only image here; the P30 is Android 10) a
      fresh first run opened exactly two system dialogs, both answered normally, and a double tap
      on *Allow location* did not close the dialog. **Not reproduced.** Guarded anyway: the first-run
      buttons ignore a second tap while their request runs (`OnboardingFlow`'s `working`), since on
      older Androids a second request closes the first dialog. Likeliest cause, not a proven one.
      ⚠ **Found instead, and fixed: Android 13+ never asked for notifications.** It reports a
      never-asked permission as *denied*, onboarding read that as answered and skipped the step,
      so the app could post nothing on those phones (the recorder's notification, D-096's
      stamps). `notificationAnswer` (pure, 3 tests) treats "not granted, can ask, never asked" as
      unanswered; `notifications_asked_ts` stops a second ask. Seen on the emulator: the screen
      and Android's dialog now appear, and the permission reads granted. The P30 (Android 10) has
      no such permission and was never affected.
      ⚠ **Found, not fixed: the notifications screen now says something false.** *"Two messages.
      That is all... Nothing else, ever. No offers, no reminders."* has been untrue since D-096
      announced every stamp; the privacy policy was updated then, this screen was not. Rewrite it
      with the first-run redesign (the copy is the project lead's to approve).
      🔨 **Built 2026-10-05, not yet on any phone.** One card per ask (`OnboardingView`, `OnboardingArt`):
      step bars, a drawing, a title, a line, and a replica of Android's dialog with the answer marked
      (`systemAsk.ts`; labels read out of the P30's and the Android 14 image's own PermissionController
      and Settings, not by ear: the sketch's *"Durante a utilização da app"* is wrong on 14). Welcome
      fans three real stamps; *Permitir sempre* asked in first run on Android (`firstRunPlan`, Play's
      disclosure on the card, tested for its three facts); the battery card uses Android's one-tap
      dialog through a new local module `modules/battery-exemption` (adds
      `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`, Play-reviewed, D-045's fallback) and is skipped when
      already exempt; a last *Tudo pronto* card. Notifications copy rewritten (no more *"nothing
      else, ever"*). D-008 and D-045 amended.
      ✅ **Seen on the P30 2026-10-05, the whole first run, twice** (database backed up to
      `Madeira-fieldwork/p30-2026-10-05-t250/`, app uninstalled, then restored by checksum: 31 trips,
      2 stamps, integrity ok, permissions as before, battery exemption declined so as not to change
      the phone). Every real dialog matched its replica word for word (EMUI writes them in capitals).
      **Found by looking, fixed:** the replica fell below the buttons (drawing 168 → 112, spacing,
      badge above the label); Android 10's Always dialog has a third button, *Manter e não perguntar
      novamente*; Settings' battery dialog puts *Recusar* left and *Permitir* right, side by side;
      reopened halfway, the count restarted at *1 de 3* (the plan is now stored,
      `first_run_plan`). On the Always card Play's text leaves no room, so the drawing shrinks to the
      space left and steps aside below 64 dp. 995 tests.
      ✅ **Copy approved 2026-10-05: version B** (shorter, warmer, of two drafted), in all three
      languages. Card 4 rewritten after the lead found it ambiguous: it now names Android's own
      *atividade física* and says it counts no steps and keeps no health data. The badge is
      *Recomendado*, not *Escolhe este* (*"forcing too much"*). Seen on the P30 again (backup
      `p30-2026-10-05-t250b`, restored by checksum). **Found by looking:** the drawing vanished from
      a card with room, because shrinking by the scroll content's overflow compounded when the step
      bar appeared; it is now sized from the words' height alone. ⚠ **Left:** Android 11+ (the
      settings page for Always, the notifications card) not seen on a phone.

- [x] **T-252** **Speeds the phone copied, not measured** (2026-10-06, after the motorbike ride).
      The P30 put the last riding speed, exactly 8.589351654052734 m/s, on every fix at home, and
      the map drew lines there; the stamp check would have refused a stop after a ride as a
      drive-by. `recording/staleSpeed.ts`: a non-zero speed equal to one an earlier fix reported is
      a copy. Used by `motionGate` and `rawFixDao.getSpeedBetween`. Field-notes, 2026-10-06.
      ⚠ Not yet in a build on the P30. **Found, left as it was:** the stamp speed average still
      counts Android's exact 0 ("no speed", per `motionGate`) as standing still, so a drive past
      on network fixes reads slower than it was.

- [x] **T-233** **The founder stamp** (D-089 rule 6, plan Phase 3) ⇠ OQ-2, OQ-5, OQ-9. **Built 2026-10-06.**
      `entitlement/founder.ts`: Google's purchase time before `start` plus `months` calendar months
      (UTC), purchases before `start` included (OQ-5); a start late in the month ends on the target
      month's last day. `founderWindow` sits at the top of `pois.json` beside `productId` (the plan
      said *in `destination`*, which is a plain string), `start: null` until the public release.
      `tools/smoke-release.mjs` now **fails at once while `start` is null** unless `--internal` says
      it is a testing build; `validate-content.mjs` warns. The passport shows it in a new **Medalhas**
      section under the places, outside the count (OQ-2); the unlock sheet offers it only while the
      window is open. Art: `passport/medalArt.ts`. ✅ **OQ-9 answered 2026-10-06: the gold
      postmark (F3)**, picked from three after references (CS2's service medal, real wax seals and
      passport stamps, Strava's badges, US park cancellations, Discord's Early Supporter); the seal
      and the medal were deleted. `tools/preview-founder.mjs` → `tools/out/founder.html`.
      Stamps and medals now share one element renderer on each side (`ui/ArtElement.tsx`,
      `elementsBody` in `svg-render.mjs`; the stamps page is byte-identical). **Seen on the P30**
      with a probe (window opened 1 Oct in a field build, a purchase of 5 Oct written into a copy of
      the database): *Carimbo de fundador, Comprado a 5 de outubro de 2026, quando o Bruma era novo*,
      count still 2 of 80; then the clean build and the real data back by checksum (backup
      `Madeira-fieldwork/p30-2026-10-06-t233/`), smoke test passing. 1012 tests.
      ⚠ **Left:** nobody can see it before the public release sets `start`. The plan's P30 evidence after a real test
      purchase and a reinstall waits on V2/V10. ⚠ **Found, not touched:** `build-levadas.mjs` now
      fetches a slightly different course for Levada do Barreiro than the committed one (OSM moved);
      the file was put back, the change is the lead's to accept.

- [x] **T-234** **Set medals: content and logic** (plan Phase 4) ⇠ OQ-3. **Done 2026-10-06.**
      `content/medals.json` (nine municipalities with 3+ places, all 18 levadas), `content/medalPack.ts`
      (parse, never throws; `medalContentProblems` for the validator), `progress/medals.ts` (members,
      collected, `completedTs`, state progress/complete/locked; removed places count for nothing, a
      locked region D-024 leaves a set only when the whole set is in it). A test pins that completing a
      medal does not move the passport count (OQ-2). The plan put the loader in `contentPack.ts`; it is
      `medalPack.ts` + `medalCatalogue.ts`, as the regions are. **Found:** the trophy card (T-251) had
      its own "3 or more places" rule; it now reads the same definitions.

- [x] **T-235** **Set medals: art and UI** ⇠ T-234, OQ-2, OQ-9. **Done 2026-10-06, seen on the P30.**
      Art in `passport/medalArt.ts`, the gold postmark's family: each municipality carries **its own
      outline from `regions.json`** (the region parser now keeps the largest polygon's ring), the
      levadas medal the stamps' levada emblem; silver with a gold arc while under way, gold when
      complete, frosted under the padlock when complete on a free passport (a tap opens the unlock
      sheet, which now lists the medals). `tools/preview-medals.mjs` → `tools/out/medals.html`. The
      passport's **Medalhas** shelf, three to a row, finished sets first, under the founder card. **Seen
      on the P30** with the real data (Funchal 1 de 14, Câmara de Lobos 1 de 4) and a probe completing
      Câmara de Lobos, locked then unlocked (*Completa a 4 de outubro de 2026*); real data restored by
      checksum (`Madeira-fieldwork/p30-2026-10-06-t235/`), smoke test passing. 1031 tests.
      ✅ **Same day, the lead's asks:** a stamp that completes a set now says so in its *Novo carimbo!*
      pop-up, as one quiet card under the numbers (the medal, its title, *Conjunto completo!*; frosted
      under the padlock with *Desbloqueia para a veres* on a free passport), from
      `medalsCompletedBy` (pure, tested). Medal titles are content (`medals.json`, `title` per
      language: *Medalha do Funchal*, *da Calheta*), for the lead to correct by hand; the trophy
      card uses them too, and the validator warns on a missing language. Seen on the P30 with a
      probe (locked look); the unlocked pop-up was not captured (the probe's pop-ups did not
      reappear), it is the same component as the gold shelf.
      **Found by looking:** *CÂMARA DE LOBOS* ran off the band on the phone though the preview fitted
      (Android draws the bold wider and ignores `textLength` there): long names are now set smaller
      before any squeeze. ⚠ **Left:** a stamp that completes a set gets the plain *Novo carimbo!*
      pop-up, nothing about the medal (done the same day, below).

- [x] **T-236** **Shine on the trophy's stamp** (plan Phase 5, D-089 rule 7 amended). **Done 2026-10-06.**
      The project lead chose **shine only, kept simple** over tilt (*"we've got more important things
      to use our time"*). One still, faint band of white across the diagonal (`passport/stampSheen.ts`,
      40% at the peak), clipped to the stamp's cut outline, drawn on its own layer over the trophy's
      stamp (`ui/StampSheen.tsx`); the preview renderer draws the same stops
      (`tools/preview-sheen.mjs` → `tools/out/sheen.html`). The passport grid has none: at 84 dp it
      could not be seen. Seen on the P30. No sensor runs.

- [x] **T-241** **bruma.lol, a WalkNYC-style page** (project lead, 2026-09-26). ✅ `site/`: `index.html`
      (name, promise, Play button marked *coming soon*, five screen slots, highlights, FAQ, about) and
      `privacy.html`, **generated** by `node tools/build-site.mjs` from `privacyPolicy.ts`, like
      `docs/privacy-policy.md`, so web and app cannot disagree. The script also fails on any dash in
      a page (probe checked). Preview: the `site` entry in `.claude/launch.json`. Claims checked
      against the policy: no battery number (D-041), no offline map claim (D-073).
      **Left:** real screenshots (the slots are placeholders; the P30's trace is the project lead's
      real movements, so ask before using it); a contact once `CONTACT_EMAIL` exists (T-206); the
      real icon (T-188); hosting and DNS for `bruma.lol`.
      **2026-10-07:** the real icon (`build-icon.mjs` writes `site/icon.png`), the policy regenerated
      (version 2026-10-07), `site/vercel.json` (`cleanUrls`, so `/privacy` works). Hosting: Vercel, the
      lead's steps are in HANDOFF; T-267 closes when `https://bruma.lol/privacy` loads.
      ✅ **Live 2026-10-07 (T-267):** the lead set up Vercel and Namecheap's DNS; `https://bruma.lol/privacy`
      redirects to `www.bruma.lol/privacy` and serves policy 2026-10-07 with the contact, as the app
      shows. Left for T-267: `privacy@bruma.lol` forwarding (Namecheap Email Forwarding), later.
      ✅ **Live on Play 2026-11-23:** the *coming soon* button is now a link to the listing
      (`id=com.proa.madeira`), as are the iPhone answer and the footer; Open Graph tags added so a
      shared link shows the name and icon. Battery answer unchanged: still no number (D-041).
      ✅ **Screenshots 2026-10-26:** the five slots hold emulator captures (`site/screenshots/*.jpg`,
      540 x 1170) of the fort stop, then the demo drive from it (nobody's movements, D-016): the live
      map, the day viewer, the passport (1 / 81, the Porto Santo card), the fort's stamp page and the
      share picture. Text brought up to date: 81 places, Porto Santo's own passport and free stamp,
      and the battery answer no longer offers a recording choice (D-108 removed it). Not used: the
      new-stamp pop-up (it still says *1 / 90*, T-067a) and the film, which does not play on the
      emulator. ⚠ `replay-route.sh` crawled here (about 10 s a point with the P30 also attached);
      a Python loop calling `adb -s emulator-5554 emu geo fix` every 2 s kept time.
      **Closed 2026-12-16** (the lead), finished by its own notes.

### The second review's findings, as tasks (`docs/archive/app-review-2026-09-24.md`, 6.7/20)

- [x] **T-215** **Accessibility from source (N4), and the rules that hold it.** The language rows
      were 32 dp against D-015's 60, not Android's 48 as the review had it; both radio groups
      reported `selected`, so TalkBack never said which was chosen. **Label in name failed in
      seven more places**, found by the new rule: every *Concluído* was spoken as *Voltar ao
      mapa* or *Voltar às definições*, *Ver a sua viagem* as *Reproduzir*, English *Re-center* as
      *Center the map*. The spoken name is now the visible word and the explanation is the hint.
      The notice banner's pressable body only reached its text height. **Found beside it:**
      `describePermission` returned the English *'Off'* on every phone (`settings.permission.denied`).
      *Apagar tudo* loses its ⚠ emoji (N7): the words and the red carry it.
      `accessibility.test.ts` gains three rules (checked, tap target from styles, label in name),
      each proved against the shape it was written for.

- [x] **T-220** **One control language on the map (N7)** ⇠ judged by eye. Design first.
      ✅ **Closed 2026-10-07 on the 2026-09-25 decision (A, today's controls, the progress line
      quieter).** The plan asked to show it again once T-260 was in; T-260 was built in the same
      quiet register (a small grey count on the passport button, the lead's pick), so there is
      nothing left to build. Reopen if the lead wants the question asked again.
      2026-09-25: three options drawn for the project lead in `tools/out/screen-options.html`
      (`node tools/preview-screen-options.mjs`): today, all in the brand green, or one white
      panel at the bottom. The same page asks about the place card and the passport's top, which
      the project lead also found wanting on the P30.
      ✅ **Decided 2026-09-25: A, today's controls.** The progress line stays between the stamp row
      and *Começar passeio* (my mock drew it above; the app already had it there), and is made
      quieter like WalkNYC's: flat `#EEEFF2` panel sampled from WalkNYC, no shadow, grey fill
      (D-090 amended). The passport's top: **A, unchanged**; the project lead liked B's category
      counts but not its *Ver a sua viagem* button. Card: B (T-218).

- [x] **T-231** **The pause removed; one tier explained at a time; a tidier tier control** (2026-09-25,
      the project lead). The pause went everywhere it lived (Settings, the map notice, the sink's
      filter, `trackingSettings`, its tests): the switch already stops recording (D-087 §6
      reversed). Under the tiers, only the chosen one's line, changing as another is tapped. The
      control is now a grey track with the chosen tier as a raised white chip, 54 dp drawn and 60 dp
      to tap. Found on the way: the P30's tier read *Poupança* at 14:27 though it was *Preciso* at
      11:36, cause unproven; the test scripts' swipes passed over those buttons, so they now run
      down the page margin, and the tier was left for the project lead to set. The recorder's
      diary said "tier changed" on a language change; it now says what happened.

- [x] **T-230** **Each recording tier explained; the passport's invitation removed** (2026-09-25,
      the project lead). Under *Registo automático*: what it is for, then one line per tier with
      its name in bold, as WalkNYC names its tiers (*"if not you don't know the difference"*);
      *Equilibrado*'s line now says what it does. The invitation (*"Estes são os lugares..."*) is
      gone: the project lead could not find it and, found, saw no purpose in it.

- [x] **T-229** ✅ **Closed 9 Dec, nothing to build.** **Still indoors, GPS drift is drawn as short spikes** (found 2026-09-25 from the
      P30's own data, `docs/field-notes.md`). Trip #30 drew 3 lines whose points reached 109 m from a
      phone that never moved: the project lead's *"random blue lines, not on the street"*. They drift
      out slowly, so `rejectSpikes`' 2.5 m/s test passes them. Candidate: while stationary (the
      collapse's own test), drop an excursion that leaves and returns within minutes without
      crossing a walking pace. ⚠ Test it on a synthetic fixture shaped like these, never on the
      real data (D-016), and check it does not eat a real short walk. Affects drawing, not stamps.
      **Checked 9 Dec on the P30's data** (backup `p30-2026-12-09-after-vc19-install`, trip 31,
      current matching). Since 2 Nov the chains made at home all come from one cause: on 1 Dec,
      12:51 to 15:55, Wi-Fi positions flipping between two spots ~100 m apart every 6 s drew back
      and forth over **~280 m of streets within 120 m of home** (chain 1738: 20.8 km of pieces,
      283 m of distinct road). **Only 2 m of it was not already lit by real drives**, so nothing
      stray shows, and *km lit* counts each road once (`visitedEdges`, `litOnce`), so no total
      grew. The 6 s fixes were **T-335** (an availability message stored as a fix while Google's
      map in Bruma ran the GPS): 229 bursts of 10+ fixes under 10 s apart at home from 1 Oct to
      4 Dec, **none since the fix** (5 Dec 12:36; 212 home fixes since, all at the slow pace).
      Matching to roads (since September) took the lines onto streets; T-335 took away the fixes.

- [x] **T-228** **Settings after WalkNYC, looked at on the P30; privacy summary first; Centrar lower**
      (2026-09-25). The project lead: T-227's list of modes was *"too simple, only text; bring back
      the toggle"*, and look at WalkNYC on the phone. Looked (screenshots only): its *Passive
      Capture* is a toggle with a blue pin and a three-way control under it, one explanation below;
      each row starts with a small coloured glyph; actions are blue words; headings are in sentence
      case; a line at the foot names the maker. Settings now does that (`SettingsIcon`,
      `ListRow` tones link/action/danger, `ToggleRow`, outlined `Segmented`), keeping the language
      list at the top and location access shown only when it needs fixing. The policy screen opens
      on five summary points, each a promise the policy makes, then the full text as sections that
      open on a tap; `BackBar` (*‹ Definições*) replaces the *Concluído* bars. *Centrar* sits lower
      in the stamp's row. Found on the way: i18n.test's banned claims stopped a summary line saying
      the trip "leaves your phone only when you share it" (the backup is another way); a long value
      squeezed "Idioma" to a letter a line; the smoke test tapped off-screen rows at [0,0]. All
      fixed; smoke test passing on the P30.

- [x] **T-227** **Automatic recording as one list of modes, after WalkNYC; the progress line names a
      municipality; a quieter Centrar** (2026-09-25, the project lead's picks from
      `tools/out/screen-options-2.html` and their note that location settings still confused).
      Settings: a location row, a switch and a three-way control that appeared under it became one
      row, *Registo automático · Preciso ›*, opening *Desligado · Poupança · Equilibrado · Preciso*,
      each in one line (WalkNYC's *Passive Capture* is one list too). Location access shows only when
      it needs fixing, in the page and at the top of the list; the tiers are disabled, not hidden,
      until then. `LanguageSheet` became `ChoiceSheet`, used by both. Progress line **B**:
      `homeProgress` counts the municipality started and closest to finished (`suggestNextRegion`,
      D-027's never-shown "where next"), falls back to the island with no stamp or no name.
      Centrar **B, blue words**: flat in the line's grey, 32 dp seen, 60 dp to tap, contrast held.
      Seen on the P30; smoke test passing.

- [x] **T-226** **Settings, compact, and no jump when choosing a language** (2026-09-25, the project
      lead on the P30: *"whenever you click language the page goes up and down"*, *"the settings take
      too much space"*). Measured first: after a tap on a language the IDIOMA heading left the screen
      for over a second, because every paragraph above it re-wrote itself in the new language. Now
      language is the first row and opens a list (`LanguageSheet`); measured again, the row stays at
      y=436 throughout. Every control is a plain `ListRow`; location status and its button are one
      row (*Acesso à localização · Sempre*); the battery row joined the group, titled *Registo
      automático* per D-087 §1; the Done bar became *‹ Mapa* at the top, as on the passport; one
      short note per group. The first screenful holds six controls, where it held two. 16 unused
      strings removed. Seen on the P30, smoke test passing. ⚠ **Rows stay 60 dp (D-015)**: the
      project lead finds them tall, and that is their call on D-015, asked, not taken.

- [x] **T-225** **The place card shows a distance only when it is near** (≤ 2 km, `placeCard.ts`
      rule 3). The project lead on the P30: *"A 39 km em linha reta" is a bit useless, Madeira is
      full of turns.* The 2 km is a judgement, not a measurement, and rule 2's qualifier stays.

- [x] **T-224** **N12:** *"Vá a um e ele preenche-se sozinho"* read as the place filling itself.
      Now *"Vá a um deles e o carimbo aparece sozinho"*, and the stamp in EN and DE too.

- [x] **T-223** **The home map cannot be lost in the ocean (N8).** ⚠ **`expo-maps` cannot fence
      the camera**: `latLngBoundsForCameraTarget` is commented out in its `Records.kt`, and its
      minimum zoom defaults to 3, half the planet. ✅ Code (`map/mapFence.ts`, 4 tests): a zoom
      floor at the archipelago plus half a level, and *Centrar* offered whenever the map's centre
      leaves the archipelago, going to the islands when the user is not on them. Nothing snaps
      back on its own. ⚠ The review's other half, the island in 40% of the screen, is geometry:
      the island is 0.63° wide and 0.29° tall, and `fitBounds` already fills the width.
**✅ Seen on the P30, 2026-09-25 10:12 to 10:40** (beta release from `27d6a43` plus the fix below,
installed over the old one, data kept; recorder back in the foreground after the update):
`node tools/smoke-release.mjs` passes every step: map, Settings, Privacy, Licences, passport, a
stamp's card, back. From `uiautomator`: language rows and quality options **180 px = 60 dp**, both
report `checked` (T-215); passport cells **84 dp**, the fourth showing **36 dp of 84** at the edge
(T-219); the invitation reads *"Vá a um deles e o carimbo aparece sozinho"* (T-224); the card reads
*MIRADOURO / Pico do Areeiro / Ainda por visitar / Santana* with no distance (T-218, T-225); the
progress line sits between the stamp and *Começar passeio* (D-090).
⚠ **Found there, fixed the same hour (T-217):** *Ver a sua viagem* was offered at 0 stamps and
opened *"Ainda não há nada para ver"*. The offer counted fixes; the project lead's trip is mostly
at home, and D-040 masks where you sleep, so nothing drawable was left. The passport now asks
`getSouvenirComposition({ quiet: true })` after the page shows; on the P30 it is correctly not
offered (checked again after 6 s, so not a race). Not yet seen: a film actually moving (OD-12).
⚠ The smoke test's first two runs failed on the test, not the app (it counted the quality
options as language rows; it did not search plural labels). Fixed in the script.
      **Closed 2026-12-16** (the lead), finished by its own notes.

### Stage 1 — Release hygiene (desk work, small items, done in parallel)

- [x] **T-188** ✅ **Closed 28 Dec 2026:** done as T-257: icon, adaptive and themed layers, splash and notification icon built from the stamp art, the launcher and the notification icon seen on the P30, template icon gone. *The task as it stood:* **A real launcher icon, adaptive icon, splash and notification icon** ⇠ T-186, T-187 (trademark search first) — D-086. A pure module plus a second renderer, like the stamps —
      P0-1. Replaces Expo's template. Verified by eye on the P30's home screen and status bar;
      one screenshot is justified here.

- [x] **T-189** ✅ **Seen on the P30 2026-09-23** (field build from `2ea386f`): Settings → *Sobre* shows
      only *Privacidade*. **`__DEV__` only, and the field build loses the screen too.** ⚠ **This reverses the note below, which I wrote the same day.** A
      flag inlined into the JS bundle is not a Gradle or Metro input, so a bundle built under one
      setting can be reused under the other. That is T-180's stale-bundle shape, and here it would
      put the debug route into a *store* build. Field work reads the phone through `dumpsys` and
      `sqlite3` anyway. Guarded by `ui/releaseSurface.test.ts` (checked by removing the guard). The
      i18n gate now also reads `App.tsx`, and `DebugScreen`'s exemption, which *said* it was never
      shipped, is now true. *"Enviar um registo"* is D-069 and stays.
      — *Original note:* **Only dev and field builds can reach the debug screen** — P0-2. `DebugScreen`
      (with its hard-coded "Phase 1 debug view" and its recording buttons) and the *Detalhes
      técnicos* link must not exist in a store build. ⚠ **Not `__DEV__` alone**: that would also
      strip it from the field build (`-PproaFieldBuild`, `docs/dev-build.md`), which is how the
      P30 gets inspected. Gate it on a build flag, and add a test that finds any ungated route.

- [x] **T-191** ✅ **Seen on the P30 2026-09-23:** *0 / 80 lugares visitados*, *Ver as 18 levadas*, *Ver os
      19 miradouros*, and the new footnote. ⚠ **The device found one more of the same kind:**
      *"Levada do Furado, ainda não visitado"*. `{name}` can be either gender, and so can the card's
      *"{category} · Visitado"*, which I had written that morning (*Aldeia · Visitado*). All five now
      say *já lá esteve* / *ainda por visitar*, which agree with nothing, and `i18n.test.ts` fails
      on an agreeing word after `{name}`/`{category}` (checked by planting the old phrase). One "see all" sentence per category,
      *Boas-vindas*, and the caption under the number is `passport.collected` at zero too (*0 / 80
      lugares visitados*). The quality footnote no longer tells users measuring needs a real phone;
      it says what the setting trades, still without a number (D-041). ⚠ German is still unreviewed
      (T-160a). **Portuguese copy** — P2-1, P2-2, P2-3, P1-6:
      - one "Ver todos…" string per category (*os 19 Aldeias* is a gender error; check German's
        genders too)
      - *Boas-vindas* instead of *Bem-vindo*
      - a "0 / 80" caption that names what the number counts
      - remove the Settings sentence saying the app has not been tested on a real phone
        (`strings.ts` ~519)

- [x] **T-193** ✅ **Done 2026-09-23.** All five permission texts in `app.json` now say what the in-app
      copy says: *never sent to us, no account*. A new test reads every string in `app.json`
      against the banned list. ⚠ **Widening the list found one more, in the worst place:** Play's
      prominent disclosure (`onboarding.background.body2`) said *"never uploaded, never shared"*.
      *Never shared* is untrue as soon as a user shares their souvenir. It now says *never sent to
      us, never sold, never for advertising*. ⚠ Nothing on iOS is built, so the iOS texts are
      checked by test only. **No absolute privacy claims anywhere** — P0-7. Rewrite the iOS purpose strings
      in `app.json` (*"never uploaded"*, *"Nothing is uploaded"*) to the in-app wording, and
      extend `brand.test.ts` to reject the phrases D-073 forbids in `app.json` and `strings.ts`.

### Stage 3 — Product clarity (after the decisions it depends on)

- [x] **T-200** ✅ **Done 2026-09-23, seen in the workbench:** *"Welcome to Proa / Madeira has 80
      places waiting for a stamp in your passport. Go to one, and its stamp appears by itself."*
      The name comes from `brand.ts` and the destination and count from the content pack.
      - `t()` and `n()` now fill `{app}` themselves, so no call site can forget it.
      - Every *"this app"* / *"esta aplicação"* / *"diese App"* became the name (14 strings), Play's
        background-location disclosure included.
      - Tests fail on *Madeira* anywhere in `strings.ts` (D-017), on *"this app"*, and on a welcome
        screen without passport, stamp, `{app}`, `{destination}` or `{count}`. The placeholder
        test caught a Portuguese line that had never named the app.
      ⚠ Not seen on the P30: that means wiping its data, and that phone holds the only field
      data. **Onboarding sells the passport** ⇠ T-183 — P1-3. ⚠ **Also found 2026-09-23:** `onboarding.welcome.body1`
      names *Madeira* in `strings.ts`, which breaks D-017; read the name from the content pack's
      `destination`, as the reveal does. It names the stamps, the 80
      places, and *Proa* (read from `brand.ts`, never typed out). ⚠ Onboarding has never been seen
      on a device: view it on the emulator, not on the P30, whose data must not be wiped.

- [x] **T-263** A visual pass with the lead's eye. **Closed 2026-10-08 by the lead:** "good enough",
      no marks; they will tweak with time. **Prepared 2026-10-08:** `tools/capture-visual-pass.mjs`
      walks the installed app by label (as the smoke test does, pressing nothing that changes
      anything) and writes `tools/out/visual-pass.html`: 17 numbered captures from the P30 (map,
      Settings in three, privacy, unlock sheet, licences, passport in four, trophy, place card, two
      viewer days, timelapse playing and ended), WalkNYC's viewer beside Bruma's. The page shows the
      lead's real trace, so it stays in `tools/out/` (D-016). **First run and the empty states,
      2026-10-08**, from a fresh install on the emulator (`tools/out/visual-pass-first-run.html`,
      12 captures). **Found and fixed:** the first-run step bars were drawn under the status bar's
      clock, and the passport's `‹ Mapa` and *Partilhar* had no bar behind them, so stamps scrolled
      through them and under the status bar (on the P30 too). Both now measure
      `StatusBar.currentHeight`; seen fixed on the emulator and the P30. **Found by the smoke test
      while checking that build: a crash in the timelapse**, Google's `animateCamera` refusing a
      zero duration (`replayMap.SNAP_MS` says when it happens); 1 run in 4 crashed, 3 of 3 clean
      after the fix, and a test now fails on any `duration: 0` in a camera move.

- [x] **T-202** ✅ **Seen on the P30 (pt-PT) 2026-09-24, release from `885965a`:** *Versão 0.1.0*,
      no *Contactar-nos* (no `CONTACT_EMAIL` yet), and licences opening with *"O Proa é feito com
      119 pacotes…"*, rows expanding. *English* changed the screen at once, and the recorder's
      notification with it (*Recording your trip*); *Automático (Português)* brought both back.
      The phone is left on Automático. ⚠ The first try crashed the app: see T-209.
      **Code done 2026-09-23 in three parts:**
      1. Copy about half the length. The button reads *Alterar acesso à localização*, and the
         footnote names *"Permitir sempre"*. About shows the version. *Contactar-nos* stays
         hidden until `CONTACT_EMAIL` exists (T-187).
      2. A language choice (*Automático (…)* / English / Português / Deutsch), applied before the
         first screen and in both background tasks.
      3. An open-source licences screen from `tools/build-licences.mjs` (119 npm packages).
         `licences.test.ts` fails if a direct dependency is missing. ⚠ Native Android libraries
         are named with Google's terms, not listed: that needs Google's oss-licenses plugin.
      ⚠ **Found along the way:** two more English strings on every phone, *"last changed"* (privacy
      screen) and *"Most recent:"* (passport). Both were JSX text beside `{}` expressions, which no
      check read. The i18n gate now does, and it found the second one itself.
      Restore purchase waits for T-156. **Settings for a store app** — P1-6. Half the copy, and explain the *Abrir
      definições do telemóvel* button. Add version, language choice, support contact and
      open-source licences; add restore purchase with T-156.

- [x] **T-204** **Trips that end without a flight home** ⇠ T-185, T-195. ✅ **Code 2026-09-24 (D-088):**
      *Terminar viagem* at the bottom of the passport, behind a confirmation.
      `recording/finishTrip.ts` switches automatic recording off **first** and then closes the
      trip (`endTripByUser`: award pass, `manual`, no reveal). A test guards that order. **Found
      and fixed with it:** after any end the passport and the map showed 0 / 80, because they
      read only the open trip; now `tripDao.getTripOnShow`. ✅ **Seen on the P30 2026-09-24** (beta
      build). The confirmation reads *"Terminar esta viagem? O seu passaporte fica como está. O registo
      automático desliga-se, e a próxima viagem começa quando voltar a registar."* Confirming closed
      the trip (the button went), stopped the location requests and removed the recording
      notification, and Settings' switch read off. Switching it back on restarted the recorder.
      ⚠ expo-location leaves its service *bound* (not foreground) after the stop; there is no
      notification and no location request, so it is effectively off.

- [x] **T-203** **A design pass on the passport and the empty state** — P2-5, P2-6, P2-7, P2-8.
      The grey uncollected stamps that look alike, dark panels on a light page, the placeholder
      blob, and zero-width tap areas on stamps past the right edge.
      — **P2-7 needs no change (checked 2026-09-24).** Each category row is a horizontal
      `ScrollView` (`PassportView.tsx`). uiautomator reports a child scrolled off-screen with its
      bounds clipped to the screen edge, so *Bica da Cana* at `[1032,1184][1032,1472]` is the
      next stamp in a carousel, reached by swiping. It is not a broken tap area.
      — **P2-8 is the project lead's call, not a fix:** the grey *"Passport"* placeholder is
      D-083's own choice from three drawn options. The review reads it as a dark blob. That is a
      judgement by eye on the P30, so it is asked, not changed.
      — **P2-5 / P2-6: four options drawn and measured, for the project lead to pick (2026-09-24).**
        `node tools/preview-passport-options.mjs` → `tools/out/passport-options.html`, using real
        places and the shipped drawing. **A** today · **B** unvisited stamps keep their place's hue
        (at the grey's own lightness) · **C** the whole passport is the dark album · **D** B+C. All four
        measure an unvisited edge 3.36:1, a name 8.28:1, and an emblem ≥ 5.57:1. Two first tries failed
        and were fixed before showing: a tinted border (2.30:1) and tinted ink (1.27:1).
      — ✅ **The project lead chose D; built 2026-09-24.** `stampArt.uncollectedFor(colourway)` gives each
        unvisited stamp its place's hue at 35% saturation, at each grey's own lightness. The border,
        the name band and the emblem ink stay grey. The passport screen is one dark album
        (`theme.album`: page and panels `#1C1C1E` with a hairline, text `#F2F2F7`, muted `#AEAEB2`,
        link `#5AA9FF`, and a light-blue button with dark ink), with a light status bar.
        `contrast.test.ts` measures every colourway's unvisited palette and every album pairing,
        and fails if unvisited stamps collapse back to one colour. ⚠ The map's passport-button
        placeholder (D-083) takes the levada hue now, too. ✅ **Seen on the P30 (one screenshot):**
        one dark album with hairline panels and a light status bar. Unvisited viewpoints are warm
        browns and levadas teal and olive, still muted, with grey bands.
      **Closed 2026-12-16** (the lead), finished by its own notes.

### Stage 5 — Store and compliance

- [x] **T-206** ✅ **Closed 28 Dec 2026:** `https://bruma.lol/privacy` answers today, shows the app's current version of the policy (22 Dec 2026) and a contact address, and the store page links to it. The contact is a Gmail address, not one on the domain. *The task as it stood:* **Host the privacy policy and set `CONTACT_EMAIL`** ⇠ T-187. Unblocks T-123 and
      the Play listing. **The domain exists: `bruma.lol`** (2026-09-25). Still needed: hosting, and an
      address on it for `CONTACT_EMAIL`; test that mail from it reaches Gmail before relying on it.

### Gates

- [x] **T-209** ⚠ **Found on the P30 2026-09-24: Settings crashed the app, and took the recorder
      with it.** Tapping *Licenças de código aberto* closed the app. Logcat: *"Rendered fewer
      hooks than expected"* in `SettingsScreen`. `donateWalk` (a `useCallback`) had sat below
      the early-return screens since D-069 (2026-08-16), so **Privacidade, Apagar tudo and
      Licenças each crashed every release build for five weeks**. It went unseen because a dev
      build shows a red box, no test renders a component, and there is no ESLint. ✅ Fixed:
      the hook is moved up, and `hooksOrder.test.ts` guards every component (its fixture test
      proves it flags the old file at the crash line). ✅ **Seen on the P30 (`885965a`):**
      Licenças, Privacidade and the erase confirmation (left with *Manter a minha viagem*) all
      open and close in one process, and the crash buffer stays empty.

- [x] **T-211** ⚠ **Android's Back button left the app from every screen** — found on the P30
      2026-09-24, while probing T-177: Back in Settings went to the launcher. There was no
      `BackHandler` anywhere, so Back from Settings, the passport, the replay, the licences,
      the privacy text or an open place card all exited. ✅ **Code 2026-09-24:**
      `navigation/backNavigation.ts` (pure: settings/passport/debug → map, replay → passport,
      map → the OS) and `ui/useBackHandler.ts`. Inner things (a card, licences, privacy, the
      erase confirmation) register only while open, so the newest, innermost handler runs first.
      ✅ **Seen on the P30 2026-09-24 (release `675ae50`):** Settings → Back → map; Licences →
      Back → Settings → Back → map. Back on the map sends the app to the background, and the recorder
      keeps running (checked at 60 s).

- [x] **T-210** ⚠ **An app update stopped the recorder, and nothing restarted it for 22 h** —
      found on the P30 2026-09-24. The release was installed over the field build at 20:23. The
      next morning the home map said *Nada registado há 22 h 14 min*, and the foreground service
      came back only when the app was opened. `expo-task-manager` declares a receiver for
      `MY_PACKAGE_REPLACED` and `BOOT_COMPLETED`, so either EMUI blocked the broadcast (its
      app-launch manager) or that receiver does not restart a location task. **Unknown which.**
      A Play auto-update mid-holiday would do the same, silently. **To measure:** `install -r`
      the same APK with the app closed and check `dumpsys activity services` a minute later,
      then repeat with EMUI's launch manager set to manual. Needs a Play Protect tap each time.
      ✅ **First half measured 2026-09-24:** with the recorder running and the app in the
      background, `install -r` at 15:25:49; at 15:27:11 there was no process, no service and no
      location request. Android sent `MY_PACKAGE_REPLACED` (it is in the log, and other apps'
      receivers ran), the receiver is in the release manifest (`aapt2`), and **the app's process
      was never started**. When that receiver does run, Expo restores the task (`TaskService`'s
      constructor calls `restoreTasks()`). So **EMUI withheld the broadcast.** Stock Android
      would probably not, but that is not measured. **Next:** the project lead sets *Iniciar
      aplicações → Proa* to manual (all three on) and I repeat the install. If it recovers,
      *Deixar o Proa continuar* has to point Huawei users at that screen, not only at the
      battery one.
      — ✅ **Second half measured 2026-09-24**, after the project lead set *Iniciar aplicações →
      Proa* to manual with all three switches on. Recorder running, app in the background,
      `install -r` at 19:13:37.
      - **The broadcast now arrives.** `Start proc … for broadcast {…TaskBroadcastReceiver}`,
        `TaskService: Handling intent with action 'android.intent.action.MY_PACKAGE_REPLACED'`,
        and a headless task ran our JavaScript.
      - **The recorder still did not come back.** At +15/30/60/90 s there was no foreground
        service and no location request. Opening the app restored it at once.
      - **So there are two blockers, not one.** EMUI's launch manager was the first, and the
        setting removes it. The second is starting the recorder from the background: T-173
        measured EMUI refusing a background foreground-service start on this phone. The exact
        failing step inside Expo is not in the log.
      - **What the app can do: ⚠ a decision for the project lead.** The headless run after an
        update can see *"should be recording, is not"* but cannot fix it from the background.
        Proposed: post one notification, *"Proa was updated — open it to keep recording"*, whose
        tap restarts the recorder. D-087 allows a notice when something is wrong, and this is
        the one case that is wrong silently.
      — ✅ **Accepted by the project lead (no dash in the copy); built 2026-09-24.** A native
        receiver, `UpdateNoticeReceiver`, is generated by `plugins/withUpdateNotice.js` and
        listens for `MY_PACKAGE_REPLACED`. After an update the app's JavaScript runs only if events
        are queued, so the receiver does not rely on it. It reads `files/update-notice.json`, which
        the app writes (`notify/updateNoticeFile.ts`) at launch, on the recording switch, on a
        language change and on *End trip*: whether automatic recording is on, and the text in the
        user's language. Recording off means no message. It uses the trip channel
        (`notify/tripChannel.ts`, now the channel's one home). ✅ **Seen on the P30 2026-09-24:**
        installing over a running recorder, `Start proc … for broadcast {…UpdateNoticeReceiver}`,
        then `update notice posted` within 0.2 s: *"Abra o Proa para continuar a registar / O Proa foi
        atualizado. Abra-o uma vez e a sua viagem continua a ser registada."* The app clears it when it
        comes to the front (`dismissUpdateNotice`; not yet on the phone).

- [x] **T-212** ⚠ **Opening the app did not restart a deferred recorder** — found on the P30
      2026-09-24, while testing T-210. App.tsx synced the recorder once, at mount, with the
      `AppState` of that moment. T-173's comment said a deferred start is *"retried on the next
      resume"*, but nothing did it. When an update (or EMUI) had started the process in the
      background, `AppState` read background at mount, the start deferred, and the recorder's
      foreground service stayed off through two relaunches, until the Settings switch was flipped.
      ✅ **Fixed and seen:** App.tsx re-syncs on every transition to `active`
      (`resumeSync.test.ts` guards the wiring). On the P30, off before opening, and at +10 s the
      foreground service and *A registar a sua viagem* were back. Each resume re-applies the options,
      which restarts location updates for a moment. That was accepted, because a recorder that
      stays off is the unrecoverable loss.

## Phase P — Planning and definition

- [x] **T-001** Define product concept, audience and core loop

- [x] **T-002** Critique the concept; identify the slow-fill / dark-map retention risk

- [x] **T-003** Survey prior art (Wandrer, CityStrides, Fog of World, Polarsteps, AllTrails,
      Wikiloc) and confirm technical feasibility

- [x] **T-004** Decide the canvas model — curated places over island-wide road coverage
      ⇠ T-002

- [x] **T-005** Decide the reward metaphor — passport stamps over stars ⇠ T-004

- [x] **T-006** Settle the battery strategy (batching, activity gating, geofences, burst
      matching)

- [x] **T-007** Settle the mobile-data strategy (bundle the island offline)

- [x] **T-008** Settle the privacy architecture (no backend, zero networked dependencies)
      ⇠ T-007

- [x] **T-009** Design the "ghost app" resilience model (OS-survival, day-1 health check, two
      notifications)

- [x] **T-010** Design the low-signal matching strategy (tunnels, levada corridors, barometer,
      pedometer, generosity rule) ⇠ T-006

- [x] **T-011** Decide the distribution strategy — organic sharing of the souvenir video

- [x] **T-012** Write project documentation (README, PROJECT_PLAN, ARCHITECTURE, TASKS,
      DECISIONS, CONTEXT) ⇠ T-001…T-011

### Still open in this phase

- [x] **T-013** Decide framework (OD-1) — **resolved 2026-08-06: React Native** with
      `@maplibre/maplibre-react-native` v11 and Expo tooling (D-023). **Phase 1 unblocked.**
      ⇠ T-013a

- [x] **T-013a** Research MapLibre and geolocation plugin maturity in RN vs Flutter —
      **done 2026-08-06.** Surfaced the `setFeatureState` finding (D-004 revision, D-022),
      which mattered more than the framework question itself.

- [x] **T-014** Decide whether Porto Santo is in scope (OD-2) — **resolved 2026-08-06:
      included structurally, deliberately deprioritised editorially** (D-021)

- [x] **T-015** Confirm the hero number (OD-3) — **resolved 2026-08-06: places/stamps**
      (D-002 Accepted)

- [x] **T-016** Decide raw-trace retention policy (OD-6) — **resolved 2026-08-06: retain**
      (D-010 Accepted)

- [x] **T-016b** Confirm whether Phase 0 fieldwork is locally available — **resolved
      2026-08-06: project lead lives in Madeira.** Sequencing unchanged; see CONTEXT.md §5a

- [x] **T-016a** Confirm D-022 (overlay rendering rather than feature state) — **confirmed by
      the project lead 2026-08-08. D-022 is Accepted.**

- [x] **T-016d** Settle the visual direction and primary-screen structure — **resolved
      2026-08-08:** two styles, light for use and dark for the souvenir (D-026); passport by
      category (D-027); three-control layout. Written up in `docs/design-brief.md`.
      **All three decisions are Provisional** until validated against real tiles (T-025).

- [x] **T-016c** Decide on the Transistor Soft licence — **resolved 2026-08-06: not purchased.**
      Start free on `expo-location`; buy only if T-051–T-054 fail (D-025)

---

## Phase 0 — Validation

### Tile pipeline spike

- [x] **T-022** Obtain an OSM extract of Madeira **and Porto Santo** (D-021)
      — Notes: `docs/task-notes.md` (T-022)

- [x] **T-023** Build a reproducible tile generation script producing PMTiles or MBTiles ⇠ T-022
      — Notes: `docs/task-notes.md` (T-023)

- [x] **T-026a** Verify the tile schema actually carries Madeira's defining features
      — Notes: `docs/task-notes.md` (T-026a)

### Content feasibility

- [x] **T-028** Assess OSM levada coverage and quality; decide whether official PR-route data
      must be reconciled in, and confirm licensing (OD-7)
      — Notes: `docs/task-notes.md` (T-028)

## Phase 1 — The recorder

### Foundations

- [x] **T-029b** Stand up the portable Android emulator so the app can be *seen*
      — Notes: `docs/task-notes.md` (T-029b)

- [x] **T-030** Implement the SQLite schema (raw_fix, sensor_sample, geofence_event, trip)
      with WAL mode ⇠ T-029, T-016
      — Notes: `docs/task-notes.md` (T-030)

- [x] **T-030a** Define a `LocationProvider` interface so the recording backend can be swapped
      without touching matching, storage or presentation (D-025) ⇠ T-029

- [x] **T-031** Integrate **`expo-location`** (free) behind `LocationProvider` (D-025)
      ⇠ T-030a — code complete, never yet run on hardware.

- [x] **T-032** Set iOS Data Protection class to `CompleteUntilFirstUserAuthentication` and
      configure Android app-private storage ⇠ T-030

### Capture

- [x] **T-034** Implement **stationary-vs-moving** sampling gating (D-028) ⇠ T-031
      — Notes: `docs/task-notes.md` (T-034)

- [x] **T-035** Capture barometer / relative altitude alongside GPS ⇠ T-030
      — Notes: `docs/task-notes.md` (T-035)

- [x] **T-037** Immediate incremental flush on every batch — never hold a day in memory
      ⇠ T-030, T-033
      — Notes: `docs/task-notes.md` (T-037)

### Geofence backbone

- [x] **T-039** Implement the dynamic geofence manager — nearest ~18 registered plus one large
      "left this area" trigger that reshuffles the set (iOS 20-region cap) ⇠ T-031
      — Notes: `docs/task-notes.md` (T-039)

- [x] **T-040** Load geofence definitions from the content pack, not from code ⇠ T-039, T-014
      — Notes: `docs/task-notes.md` (T-040)

- [x] **T-041** Persist geofence enter/exit/dwell events ⇠ T-039, T-030
      — Notes: `docs/task-notes.md` (T-041)

### Permissions and survival

- [x] **T-045** ✅ **Closed 28 Dec 2026:** on the P30 today the recorder's service (`LocationTaskService`) runs in the foreground, and the release manifest gives it `foregroundServiceType="location"` with the permission. *The task as it stood:* Android foreground service with the `FOREGROUND_SERVICE_LOCATION` type
      ⇠ T-031

- [x] **T-042** Permission flow: While-Using first and **fully functional**, with explicit
      start/end recording mode ⇠ T-031
      — Notes: `docs/task-notes.md` (T-042)

- [x] **T-043** Deferred "Always" upgrade request, timed for ~day 2 ⇠ T-042
      — Notes: `docs/task-notes.md` (T-043)

- [x] **T-044** Detect iOS Always → While-Using downgrade and prompt gently for recovery
      ⇠ T-043
      — Notes: `docs/task-notes.md` (T-044)

- [x] **T-046** Android battery-optimisation exemption request ⇠ T-045
      — Notes: `docs/task-notes.md` (T-046)

- [x] **T-049** Day-1 self-check (12–24h after install) verifying recording actually happened
      ⇠ T-048
      — Notes: `docs/task-notes.md` (T-049)

- [x] **T-072a** Per-category progress computation (D-027) — the passport's primary axis
      ⇠ T-066, T-071
      — Notes: `docs/task-notes.md` (T-072a)

- [x] **T-073** Per-region progress computation ⇠ T-067, T-071
      — Notes: `docs/task-notes.md` (T-073)

- [x] **T-050** Debug screen: raw fix count, last fix time, gaps, permission state, service
      health ⇠ T-048
      — Notes: `docs/task-notes.md` (T-050)

### Verification

- [x] **T-052a** ✅ **RESOLVED 2026-08-12 — the recorder records. It was never broken (D-047).**
      — Notes: `docs/task-notes.md` (T-052a)

- [x] **T-052c** ✅ **RESOLVED 2026-08-12 — and it was not what it looked like (D-048).**
      — Notes: `docs/task-notes.md` (T-052c)

- [x] **T-142** ✅ **FIXED 2026-08-14 — `Cannot use shared object that was already released`.**
      One retry, for one error signature, applied once at the handle rather than at thirty call
      sites. The rejection happens *before the statement executes*, which is the whole of the
      safety argument and is why the predicate matching it is deliberately narrow.
      — Notes: `docs/task-notes.md` (T-142)

- [x] **T-148** Housekeeping, 2026-08-15. 2.9 GB of regenerable Gradle output removed, screenshots
      pruned to the six that show current state, a stray `metro.log` untracked. **The checkout is
      ~12 GB and none of it is the app** — the breakdown, what is safe to delete and what only
      looks safe are in `docs/dev-build.md`. Two unused test seams deleted.

### Settings, polished — 2026-08-15

- [x] **T-147** **Google's own dark map, where the device can draw it.** The project lead asked to
      keep it OEM; the app was drawing an authored style on every device instead.
      — ⚠ **`colorScheme: DARK` needs the latest Maps renderer**, and nothing in `expo-maps` ever
      asks Play services for it — the log said `preferredRenderer: null`.
      `plugins/withLatestMapsRenderer.js` now asks in `Application.onCreate`, which is the
      documented way and has to happen before any map exists.
      — ⚠ **Asking is not getting.** This emulator asks for LATEST and is handed **LEGACY**: Play
      services there does not have the new renderer. So the app records what it actually got and
      chooses from that (`map/mapsRenderer.ts` → `map/darkMode.ts`) — Google's dark map where it
      works, the authored one where it cannot. Nobody gets a white map after choosing dark.
      — The renderer reaches JavaScript as **one word in a file**, written by the SDK's own
      callback. A native module for that would be a bridge, a registration and a package to keep
      alive across Expo upgrades, to carry a string that changes once per launch.
      — ⚠ Needed `play-services-maps` declared in the app module: `expo-maps` keeps it as an
      `implementation` dependency, so `MapsInitializer` is not on the consuming classpath.
      — Notes: `docs/task-notes.md` (T-147)

- [x] **T-146** Background tracking, its three tiers, *Start walk*, a drawn settings icon, and a
      dark map that is actually dark. The project lead's list of 2026-08-15.
      — **Tiers are named, not priced** (D-060). Asked for as *~3% / medium / ~15–20%*; they ship
      as Battery saver / Balanced / Best detail because no battery figure here has ever been
      measured and D-041 exists for that reason.
      — ⚠ **Dark mode needed two implementations.** `colorScheme: DARK` is a *latest-renderer*
      feature and Play services loads the **legacy** renderer on plenty of devices, this emulator
      included, where it is ignored in silence. An authored night style
      (`map/googleNightStyle.ts`) works on both.
      — ⚠ **And it took the settings button with it**: the chrome measured 1.13:1 on the night
      map against 15.36:1 on the light one. A hairline border on the dark map only, with the
      number pinned by a test.
      — **A third missing seam, same family as T-145**: nothing had ever started recording for a
      user who granted Always, and those users are shown no start button by design. Fixed in
      `syncRecordingWithPreferences`.
      — Notes: `docs/task-notes.md` (T-146). Decision: **D-060**.

### ⚠⚠ Found 2026-08-14 — no stamp could ever have been awarded

- [x] **T-145** ✅ **Nothing in the app ever started geofence monitoring.** `refreshGeofences`
      had exactly one caller: the debug screen. On a user's phone the sequence was install →
      grant permission → press record → walk to a miradouro → **collect nothing, for ever**,
      with a diary full of healthy-looking location batches and no error anywhere.
      — **Why nothing caught it.** Every part works and is tested: `geofenceManager`,
      `geofenceSelection`, the stamp rules, the content pack, and `index.ts` really does register
      the catalogue (T-040). The *seam* between "recording started" and "monitor these places"
      was never joined, and a seam is exactly what unit tests cannot see.
      — **Why the emulator never showed it either.** Every session that ever saw a geofence fire
      had started monitoring by hand from the debug screen — which registers the **synthetic
      fixture**, so the events carried `dev-near-*` ids. The dev tool was standing in for the
      missing wiring and hiding it at the same time.
      — **How it was found.** By trying to earn a stamp: a replayed route that arrives at Forte
      de São Tiago and stands there for four minutes awarded nothing, and the diary had no
      `geofence` line at all since the database was erased.
      — **The fix** is `recording/tripRecording.ts`: `startTrip`/`stopTrip` pair the two halves so
      they cannot be started separately again, and `ensureGeofencesIfRecording` re-registers on
      launch — ⚠ **Android drops every geofence when the phone reboots**, which would have been
      the same silent failure arriving a second way.
      — Notes: `docs/task-notes.md` (T-145)

### ⚠ Found 2026-08-14 — the trace was drawn across water it could not have crossed

- [x] **T-143** ✅ **The highlighted line was wrong, twice over, and the second one was ours.**
      The map joined two fixes 900 km apart into one straight stroke (now D-059), *and* the test
      route was 245 m out to sea. Both are fixed and both are pinned by tests.
      — Notes: `docs/task-notes.md` (T-143)

- [x] **T-144** ✅ **Passport categories swipe; "See all" expands one into the grid.**
      The project lead's instruction of 2026-08-14. Five wrapped grids of 80 places was one very
      long page; five strips is one and a half screens with the hero still on it.
      — Notes: `docs/task-notes.md` (T-144)

## Phase 2 — Offline map rendering

- [x] **T-056** Integrate MapLibre GL Native ⇠ T-029, T-025
      — Notes: `docs/task-notes.md` (T-056)

- [x] **T-057** Bundle or WiFi-gated first-run download of the tile pack ⇠ T-026, T-056
      — Notes: `docs/task-notes.md` (T-057)

- [x] **T-058** Author the **light** base style — the everyday in-app map (D-026). Start from an
      existing permissively-licensed style (Protomaps basemap theme, or CARTO Positron over an
      OpenMapTiles-schema build) and **subtract**: strip labels, mute roads, quiet the water and
      landcover so the trace can dominate. **Do not author from a blank file.** Verify the
      starting style's licence. Minimal labels — city names and major cultural landmarks only.
      ⇠ T-056
      — Notes: `docs/task-notes.md` (T-058)

- [x] **T-058a** Add **shaded terrain** as the figure-ground element instead of building
      footprints (D-026). Madeira's relief is the island's defining feature and OSM building
      coverage is patchy outside Funchal. Record the tile-size cost against T-026. ⇠ T-058, T-023
      — Notes: `docs/task-notes.md` (T-058a)

- [x] **T-059** **v1: draw the recorded raw trace** as a line layer from `raw_fix` (D-032) —
      not matched segments. Simplify for rendering; keep the stored fixes untouched (D-010).
      ⇠ T-058, T-030
      — Notes: `docs/task-notes.md` (T-059)

- [x] **T-060** Accessibility styling pass **in both styles** (D-015, D-026) ⇠ T-059, T-139
      — Notes: `docs/task-notes.md` (T-060)

- [x] **T-061** Respect system font scaling for all map labels ⇠ T-058
      — Notes: `docs/task-notes.md` (T-061)

- [x] **T-062** Camera defaults and sensible pan/zoom bounds ⇠ T-056
      — Notes: `docs/task-notes.md` (T-062)

- [x] ~~**T-063a** original framing~~ — kept below because the reasoning is what stopped the
      expensive reflex:
      — Notes: `docs/task-notes.md` (T-063a)

- [x] **T-139** Author the **dark** style variant for the souvenir renderer (D-026) — the
      fog-of-war look: dark ground, unvisited legible mid-grey, visited bright and heavy. Shares
      the same tile pack as T-058. Also offered as a user preference (T-140). ⇠ T-058
      — Notes: `docs/task-notes.md` (T-139)

- [x] **T-140** Light/dark preference in settings (D-026). Defaults to light for in-app use;
      the souvenir always renders dark regardless of this setting. ⇠ T-139, T-141
      — Notes: `docs/task-notes.md` (T-140)

## Phase 3 — Stamps, geofences and regions

### Content curation

- [x] **T-099a** Departure points defined in `content/pois.json` (D-012) — Madeira Airport,
      Porto Santo Airport, Funchal ferry terminal, coordinates from OSM. The validator had been
      warning that **no trip could ever end at an airport**, which is the primary trigger for the
      one moment D-012 calls the best in the product.
      ⚠ **2026-10-18: the ferry terminal removed.** Its 500 m reached Funchal's marina and ended
      the lead's 24-day trip at lunch. Its only ferry goes to Porto Santo, inside the trip (D-021).
      `validate-content` now refuses a departure circle that reaches a stamp place.
      — Notes: `docs/task-notes.md` (T-099)

- [x] **T-067** ✅ **Region boundaries, 2026-08-16 — and a third of the pack was in the wrong
      one.** `tools/build-regions.mjs` fetches Madeira's eleven municipalities from OSM
      (`admin_level=7`) into `content/regions.json`, and `--assign` derives each place's
      `regionId` from the polygon it stands in. Decision: **D-061**.
      — ⚠ **`.json`, not the `.geojson` this task asked for.** The contents are GeoJSON; the
      extension is what Metro and TypeScript resolve without a bundler config, which is the same
      reason `levadas.json` has it.
      — **46 of 80 places were misfiled, and nothing could see it**: 27 sat in a region called
      `madeira` — the island had ranked as a settlement in `poi-candidates.mjs`'s nearest-anchor
      heuristic — and 19 more were in a neighbouring municipality. `byRegion` has been computed
      since T-073 and displayed nowhere, so the numbers were never looked at.
      — The card names the municipality on a line under the place's name. That is the whole of
      the UI: a region strip over the map is a T-112 question, not this task's.
      — ⚠ **It went on the status line first, and the workbench said no.** "LEVADA WALK · CÂMARA
      DE LOBOS · COLLECTED" needs 347 px of the 324 the card has at 390 px wide, so the worst
      realistic case wrapped into two lines of tracked capitals above the name — invisible until
      a levada in the longest-named municipality is collected. Measured, not eyeballed (D-038).
      — ⚠ **Two stamps could never have been earned, and both are fixed.** The validator checks
      each place against the boundaries and found Cabo Girão **525 m out to sea** and the Rocha
      do Navio reserve **1.4 km** out. The project lead asked for the coordinates to be corrected
      (2026-08-16), so they were, from OSM: the Cabo Girão skywalk and the Rocha do Navio
      clifftop viewpoint. ⚠ The reserve's old coordinate was its **own centre** — a marine
      reserve has none on land — which leaves its *name* describing the reserve and its stamp
      describing the viewpoint. Curation question, deliberately not answered here.
      — **The generator was fixed too, so the defect cannot come back.**
      `poi-candidates.mjs` derived its region from the nearest settlement; it now asks the
      boundaries, and leaves the field **empty** rather than guessing when nothing contains the
      candidate. Re-run: exactly six of 200 come out empty, and **all six are marine protected
      areas** whose OSM point is the water — the class of feature both bad coordinates came from.
      The tool now prints them as a warning.
      — **`tools/check-names.mjs` (new) checks every curated name against OSM**, which HANDOFF
      lists as one of the two traps that cost a session. Result on the starter set: **63 exact,
      0 fragments** of the 65 non-levada places — the villages, beaches and landmarks turned out
      to be OSM's own names, so the fragment problem really was confined to the viewpoints that
      were rebuilt on 2026-08-14. Levadas are skipped for a reason written into the tool: a way's
      *centre* is kilometres from its trailhead, and `build-levadas.mjs` already checks their
      names exactly.
      — ⚠ **What it found instead was a duplicate: `Cabo Girão` and `Monumento Natural do Cabo
      Girão`, 745 m apart** — the cliff and its protected-area designation, curated as two
      landmarks, the second sitting at an administrative centroid with nothing named within
      400 m. The validator now warns on it (same category · one name inside the other · under
      1 km). **Resolved the same day: the project lead kept the skywalk and deleted the
      designation**, so the pack is 79 places — 21 viewpoints, 15 levadas, 16 villages, 11
      beaches, 16 landmarks.
      — **Verified on the emulator 2026-08-16**, not only in tests: the Android bundle resolves
      `content/regions.json` (1044 modules), carries every region name, and the card on the device
      reads **VIEWPOINT · Pico do Areeiro · Santana**. Which is also the assignment being right —
      the old guess said Estreito de Câmara de Lobos, and the peak is in Santana.
      — Notes: `docs/task-notes.md` (T-067)

- [x] **T-066a** ✅ **The curation draft, applied 2026-08-16 (D-064).** The project lead took it
      as drafted with one correction — *Praia da Prainha* is not a name anybody uses, so the place
      is **Prainha** — and said plainly of the rest: *"I don't have any idea to be fair."* Which is
      an answer: where there is no local knowledge to overrule the evidence, the evidence stands.
      — **79 → 60 places**: 16 viewpoints · 11 levadas · 16 villages · 7 beaches · 10 landmarks.
      Twenty-two cut, three renamed or corrected, and ten added — including **Pico Ruivo**, the
      island's highest point, which had never been in the pack.
      — ⚠ **Every check passes**: names verified against OSM (48 exact, 0 fragments), every place
      inside the region it claims, nothing offshore, no duplicates, 11 of 11 levadas with a drawn
      course.
      — ⚠ **The riskiest entries are the two kept on no evidence at all** — *Achada do Marques*
      and *Chão da Ribeira* — and one cut for the same reason, *Parque Ecológico do Funchal*,
      which I believe burned. Those three are where this pack is most likely to be wrong.
      — Notes: `docs/archive/curation-draft.md` is the sheet as proposed. ⇠ T-066, D-064

- [x] **T-066b** ✅ **Seven more levadas, 2026-09-22 (D-078) — 11 → 18, 67 places.** Drafted on
      the official PR network and applied as drafted: *Risco* (PR 6.1), *Alecrim* (PR 6.2),
      *Moinho* (PR 7), *Fajã do Rodrigues* (PR 16), *Barreiro* (PR 4), *Tornos* and *Caniçal*.
      Sheet: `docs/archive/curation-draft-levadas.md`.
      — **Courses come from the route relation, not the name** (`COURSE_FROM_ROUTE` in
      `build-levadas.mjs`): *Levada do Moinho* names two levadas 20 km apart, and Risco and
      Barreiro carry 1 km and 0.1 km of named path on 3 km and 5 km routes. The eleven older
      courses were left on name matching and rebuilt **byte-identical**.
      — **A levada may have more than one `start`** — `judgeLevada` has always taken a set. The
      project lead said PR 6.2's start is ambiguous, so Alecrim starts at the ER 105 car park *or*
      where the route meets the road down to Casa do Rabaçal, and Risco at the car park *or* Casa
      do Rabaçal (the shuttle stop). The validator's *"0 m apart"* warning on the shared car park
      is expected: two walks, one car park.
      — ⚠ **Found on the way:** I had PR 16's ends backwards; the region check caught it (the far
      end is across the ridge in Porto Moniz). **PR 23 Levada da Azenha is `access=no` in OSM** —
      closed, so not added. Fajã do Rodrigues is believed to close often for rockfall — check
      before a release.

- [x] **T-181** ✅ **The passport button is a stamp, 2026-09-22 (D-083).** Your latest *visible*
      stamp with a metal-and-hairline rank rim, no count. `passport/passportButton.ts` chooses
      the stamp through `visibleStamps`, so a locked stamp never reaches the map screen;
      `passport/stampRim.ts` draws the rim in both renderers. `StampMark.tsx` deleted — nothing
      in the app draws the seal any more.
      — **Seen in the workbench, not on a phone.** 84 dp box, the tilted stamp 81 dp inside it,
      rim strokes in the DOM in the right order. `react-native-svg` on Android is unverified for
      `strokeLinejoin` and a padded viewBox.
      — ✅ The grey placeholder's edge measured 2.63:1 on the night map; on the project lead's yes it
      now gets a thin light edge there (`mapChrome.dark.border`, 4.10:1), and a test holds it.

- [x] **T-066c** ✅ **Fourteen more places and one cut, 2026-09-22 (D-078) — 67 → 80.** Applied
      as drafted: Eira do Serrado, Boca da Encumeada, Véu da Noiva, Ilhéus da Ribeira da Janela ·
      Porto da Cruz, Jardim do Mar, Paul do Mar · Fajã dos Padres · Jardim Botânico, Sé do
      Funchal, Mercado dos Lavradores, Farol da Ponta do Pargo, Museu CR7, Teleférico das Achadas
      da Cruz. Sheet: `docs/archive/curation-draft-others.md`.
      — **Why the list could grow at all:** August's candidates came from the tile pack's labels,
      which never held the Botanical Garden, the Sé or the market. This one queried OSM directly
      and dropped anything inside an existing stamp's circle.
      — **Encumeada Baixa cut** by the project lead. August kept it as *"the pass where the two
      coasts meet"* — that is Boca da Encumeada, 8.7 km away; the reason was mine and wrong.
      — **The two lifts are stamped at the bottom station** at 100 m, 330–470 m from the top, so
      standing in the car park does not earn them. The Sé, the market, CR7 and the Teatro are
      330–420 m apart, so all four are 120 m (the Teatro was 200).
      — ⚠ **Still open: Pico Guindaste** may be 470 m from the miradouro people visit — OSM has two
      *Guindaste* viewpoints east of it. Unanswered. `check-names` flags *Jardim Botânico da
      Madeira* as short for OSM's full name; kept, because it is what is signed.

- [x] **T-068a** **Coverage crediting and the second detector, 2026-08-16 (D-065).** A levada is
      credited by how much of its drawn course was walked — **60% of it, or 3 km, whichever comes
      first** — and every other place gains a **second, independent detector** that reads the raw
      trace when the OS geofence never fired. `levadaCoverage.ts` and `arrivalFromTrace.ts`, both
      pure, 23 tests, wired into `runAwardPass` so all four of its callers get them.
      — **Why it matters more than it sounds:** the entire reward rested on the OS delivering a
      geofence callback — which battery saver, Doze, OEM killers and laurel canopy all interfere
      with, and which T-145 proved can be absent altogether without a single test noticing.
      — **What it fixes for the walker:** out-and-back walks (which is how most levadas are done,
      and which could never earn a stamp before), skipped sections, and a lost crossing.
      — ⚠ **Every threshold is a guess and marked NOT TUNED.** The corridor — 60 m, widened by
      whatever accuracy a fix admits to — is the one most likely to be wrong.
      — `tools/levada-ends.mjs` (new) proposes endpoints from signed guideposts, roads and bus
      stops near each path end.
      — ⚠ **AND THE ENDPOINT HUNT IS CLOSED, 2026-08-16.** The project lead answered the review
      sheet by rejecting its premise: *"where you park the car is not part of the levada… those
      parks are full and people leave in the middle of the road, illegally parked."* A mapped car
      park is evidence that somebody expected walkers, not evidence of where they begin — so the
      tool's strongest signal was its weakest, and it is re-weighted towards guideposts.
      **The endpoints stay as they are.** All eleven pairs span 31–56% of their course, so none is
      the dangerous shape — two points close together on a long walk, a stamp earned by parking
      and turning round. Coverage does the work now, which is what D-065 was for.

- [x] **T-151** ✅ **The accuracy filter and the break rule, 2026-08-16 (D-067).**
      — **The 120 m cut was a veto and is now a preference.** Under canopy every fix can be worse
      than 120 m, and the flat rule drew **nothing at all** for the stretch — a levada walk
      appearing as a hole in the trace, which is the opposite of what D-009 asks for. A poor fix is
      now dropped only when a better one covers the same two minutes; past 500 m nothing is drawn,
      because a fix that vague is not evidence of a position.
      — ⚠ **A break rule was written and then removed, and the removal is the finding.** Twenty
      quiet minutes covering 20 km are drawn as a straight stroke over mountains nobody crossed —
      but two existing tests state on purpose that such a bridge *should* be drawn, because both
      its ends are observed and only its shape is unknown. Overturning that is the project lead's
      call, not a threshold change. **The open option: draw long sparse bridges dashed** — honest
      about the shape without deleting the journey. Written into `traceGeoJson.ts` where the rule
      would have gone. ⇠ T-150, D-059

- [x] **T-150** ✅ **The drawn trace, cleaned — 2026-08-16 (D-066).** The project lead asked for
      the accuracy and reliability of *"the highlighted path of where you've been"*. Three things
      got through every existing filter and were what made it look wrong: **spikes** the accuracy
      gate cannot see (a fix 150 m off reporting ±12 m), **scribble** where somebody stood still,
      and **jitter** that made a straight walk measurably longer than it was.
      — **Measured on a modelled walk**: drawn length 4.49 km → 2.55 km for a 2.23 km route, worst
      excursion **151 m → 20 m**, mean 13.9 m → 6.3 m. Noise roughly doubles the apparent distance
      walked, and this gives most of it back.
      — **The rule: cleaning only ever removes.** Every surviving point is a position the device
      reported — no averaging, no snapping, no interpolation. A wobbly line is approximate and
      visibly so; a smoothed one is confidently wrong, which is worse.
      — ⚠ **Two bugs, both caught by tests, both written into the module**: bad fixes arrive in
      **bursts** and vouch for each other (the rule is now a median vote of the four fixes either
      side); and a fix's neighbourhood **must not cross a silence**, or the last fix before dinner
      is judged against fixes 15 km away.
      — **`tools/preview-trace.mjs` and `tools/lib/png.mjs` (new).** There was no way to look at
      geometry without a device — no image library, no displayed browser — so the project now
      writes its own PNG. Same argument as the stamps' second renderer.
      — ⚠ **Every threshold is a guess against modelled noise.** `tools/fixtures/` is empty until
      T-018. The simplification tolerance (16 m) is the first to revisit: the sweep says accuracy
      barely moves between 8 m and 40 m, and it **cannot see** the thing that would be lost — a
      real switchback, which this island's paths are made of. ⇠ T-059, D-059

- [x] **T-152** ✅ **Google's POI pins off the light map, 2026-08-17 (T-112, D-032).**
      The light map shipped with **no style at all**, so Google's whole POI layer drew — six
      saturated pins on one screen of Funchal. ⚠ **One of them was Forte de São Tiago, a place the
      user had collected**, drawn identically to five they had not: the app's achievement was
      indistinguishable from basemap clutter. `mapClutter.ts`, visibility rules only, and a test
      fails the build on any `color` styler — a recoloured basemap is the cartography obligation
      D-057 exists to avoid. Parks keep their geometry, road names stay, road icons go.
      — ⚠ **The night style had done this months earlier**, which is why nobody reviewing the dark
      map ever saw it.

- [x] **T-153** ✅ **The map now shows what you have earned, 2026-08-17 (T-112, D-058).**
      The hero said `1 / 60` and nothing on the map marked that one place. `collectedMarks.ts`
      draws **only collected** places, tappable into the same card the passport opens (D-052).
      — ⚠ **Not the layer D-052 deleted.** That was all ~80 places competing with the trace; this
      is 1–20 earned ones, and it is the reward rather than a directory.
      — The paint is `placeStyle.ts`'s existing measured `collected` state, written for MapLibre's
      point-sized circles and never wired to anything. The work was the unit bridge: `expo-maps`
      circles take **ground metres**, so the radius is recomputed from the live zoom via
      `onCameraMove`. Nothing below z10, where the dots read as speckle.
      — **Circles, not markers**: `icon` needs `SharedRefType<'image'>` and therefore `expo-image`,
      a dependency this app does not carry and would have to audit (D-043). Without an icon a
      marker is Google's default red pin — louder than the trace and somebody else's app.

- [x] **T-155** ✅ **The free tier, 2026-08-18.** ⇠ T-071, T-074 → T-156 owns the *unlock*
      — `entitlement/freeTier.ts` is the arithmetic (pure, 12 tests): first ten earned, plus the
      first levada whenever it arrives, at most eleven. ⚠ **D-089 (2026-09-25) moves the allowance to
      five**: at most six, still with the first levada. `entitlement/entitlementStore.ts` is the
      one flag it reads, and **nothing sets it yet** — T-156 puts Play Billing behind it. The
      passport applies the result in exactly one place, after the award pass has already run.
      — **"The user's own choice of which ten" resolved as: the first ten they earn.** The other
      reading — the app asks them to nominate ten out of their own holiday — is a worse screen
      than any paywall, and the app picking ten favoured *places* would be worse still.
      — ⚠ **The gate is a display and the build now enforces it.** `freeTier.test.ts` fails if
      `geofenceSelection`, `geofenceManager`, `stampAwards`, `stampRules` or `stampConfirmation`
      so much as imports `entitlement/`. That is the cheapest defence against the T-145 shape the
      task warned about: gating the award side would break D-072's "buy later, get everything"
      promise with no crash and no failing assertion.
      — **D-075 (Provisional) is the judgement call this raised**: a locked stamp keeps the muted
      drawing but carries a padlock and says *"collected — unlock to see this stamp"*, rather than
      rendering as never-visited. The hero and the row counts still count what was **earned**.
      One boolean overrules it; the arithmetic does not change either way.
      — ⚠ **Nobody has looked at the padlock.** Geometry and colours are measured; appearance is
      not. Workbench scenario **"23 stamps — free tier (T-155)"**.
      — **The rules, and they are exact.** Recording, the trace and the souvenir still are free
      forever. **Ten stamps free**, the user's own choice of which. **The first levada stamp is
      always awarded and shown in addition to the ten**, whenever it happens, even at 10/10 — so the
      free tier is at most **eleven visible stamps, one guaranteed to be a levada**. €4.99
      unlocks the rest.
      — **Why the levada is guaranteed:** 16 of the 60 places are viewpoints, many roadside, so a
      visitor could collect ten in one driving day and hit the paywall **having never walked a
      levada**. They would be paying on pressure rather than delight, judging a hiking app they
      never hiked with.
      — ⚠⚠ **DO NOT GATE THE GEOFENCE SET OR THE AWARD PASS. GATE ONLY THE DISPLAY.** D-072 promises
      that a user who buys later receives everything earned in the meantime, which is only true if
      the app keeps monitoring **all sixty** places and keeps **writing** awards while unpaid. The
      obvious optimisation — "why monitor 60 geofences for a user who can see 11?" — **breaks that
      promise silently**: no crash, no failing test, no error, and the user simply gets less than
      they paid for. **This is the T-145 shape.** Read T-145 before touching `geofenceSelection`,
      `stampAwards` or `runAwardPass` for performance.
      — **Pure/impure split as everywhere else:** the entitlement rule (how many are visible, and
      whether the levada exemption applies) is arithmetic and belongs in its own tested module. The
      billing wrapper sits beside it.
      — ⚠ **Numbers are guesses.** Ten and €4.99 are the same class as D-068's 45 minutes: set by
      argument, tunable against real trips (T-134), never to be defended as measured.

- [x] **T-158-orig** *(superseded by the above)* Deferred by the project lead ⇠ T-155
      — All the revenue now rests on the passport being desirable. Their words: *"we'll need then to
      make the stamps appealing enough to bring more revenue. But lets leave that for the future."*
      — ⚠ **This is in tension with D-071**, which recorded that the map is the product and the stamp
      system is not top priority. Monetising the passport promotes it whether or not the priority
      list says so. **Revisit D-071 when this starts.**

- [x] **T-159** ✅ **DECIDED 2026-08-17: the timelapse video is FREE** ⇠ T-105b-v2, D-072
      — ⚠ **Superseded 2026-09-25 by D-089 rule 8**, before any video shipped, so nothing is taken
      away: the exported video stays free, with a **medium mark in the lower third and a 2 second
      "Made with Bruma" end card** (the name from `brand.ts`, D-092); paid gets the small mark and no end card. The in-app replay is
      never marked. Arrives with T-105b-v2, not in v1.
      — The project lead: *"The timelapse video is free, but in the future I might impose some
      limitation on it to make people buy."*
      — **This keeps D-013 intact.** The souvenir is the distribution strategy; charging for it
      would have throttled the growth engine to sell fuel, which is why Part 1 of the monetisation
      research rejected it.
      — ⚠⚠ **IF A LIMITATION IS ADDED LATER IT MUST BE ADDITIVE, NEVER SUBTRACTIVE.** Taking away
      something people already had is the rug pull D-072 is built to avoid, and it earns the worst
      reviews there are. Acceptable shapes: the free video keeps everything it has today and the
      paid tier adds something new — longer, higher resolution, no watermark, more styles.
      **Unacceptable:** shortening, watermarking or degrading the video people were already given.
      — ⚠ And whichever way it goes, **existing users keep what they had**. Grandfathering is not a
      courtesy here, it is the difference between a new product and a broken promise.

- [x] **T-105e** ✅ **The replay — and it is the map, played back (D-076).** ⇠ T-105a, OD-12
      — ⚠⚠ **REBUILT THE SAME DAY, on the project lead's instruction.** The first version drew the
      trace as white lines on a black rectangle; they looked at it and said *"it is supposed to
      have a map behind it to know where you've been… as if someone was screen-recording while you
      were walking."* They were right: a line with no coastline under it is any walk anywhere, and
      Madeira is the whole subject. **D-076** holds the reasoning.
      — **What survived the rewrite: everything except the drawing.** `composition.ts` plans,
      `frame.ts` says what is on screen at time *t*, `playback.ts` says what *t* is. `ReplayView`
      (SVG) was **deleted**; `replayMap.ts` (pure, 10 tests) turns the same frame into a camera,
      polylines and circles for `GoogleMaps.View`. That is the payoff for having made `frame.ts`
      about the film rather than about the picture.
      — **It composes the map's own modules** — `cameraFit`, `traceStyle`, `collectedMarks`,
      `darkMode`, the style preference — so the replay's trace is the same blue at the same width
      as the everyday map's, and follows it if either changes. A test fails if it stops being.
      — ✅ **THE CAMERA THRESHOLD IS GONE, not tuned — the project lead asked for it solved.**
      The first version interpolated the camera every frame, found that reassigning a native map
      camera 30 times a second restarts its animation and stutters, and then throttled its own
      interpolation with a constant nobody could judge without hardware. **Interpolating was the
      mistake.** `expo-maps` exposes `setCameraPosition({ …, duration })` — the map eases itself —
      and `composition.ts` has emitted camera **keyframes** since T-105a, described in its own
      words as *"a camera target; the renderer eases from one to the next"*. So the renderer stops
      easing: `cameraPlan` hands each keyframe over with the gap to the next as its duration.
      **Seven instructions for a ten-second film instead of 309, and not one tunable number left.**
      — **Two bugs the rewrite exposed, neither visible to any test that existed:**
      **(1) A flinch on the last second.** The draw's final keyframe lands at the exact instant the
      finale starts, so the camera snapped to a close-up and then eased out to the whole trip.
      Same-instant instructions are now collapsed to the last one.
      **(2) ⚠⚠ THE CAMERA NEVER MOVED AT ALL.** Measured, not guessed: **zero metres** across every
      keyframe on both fixture routes. The window was counted in *fixes*, and the trace reaching
      `composition.ts` is the **cleaned** one (D-066) — a straight 2.2 km seafront walk arrives as
      **five vertices** with its full 2226 m intact, so *"15% of the fixes, at least 8"* covered the
      whole walk six times over and the film was a static shot. **A vertex count is a property of
      the drawing, not of the walk.** The window is now a fraction of **ground length**
      (`CAMERA_WINDOW_FRACTION`, `MIN_CAMERA_WINDOW_M`). Same route now: **3.2 km of camera
      travel**; the VR1 route 17.6 km; a 300-fix walk 41 km, with the zoom pulling wide for the
      establish and finale shots and pushing in to follow. A test asserts the camera travels more
      than 500 m on a five-vertex trace, because this failure was completely silent.
      — **Map gestures are all off during the replay.** For those ten seconds the film owns the
      camera; a stray thumb would leave the walk drawing itself off screen.
      — ⚠ **The 9:16 framing problem is gone with the black ground.** There is no empty frame to
      fill any more, so the three options that were waiting on a decision are moot.
      — ⚠⚠ **NOBODY HAS SEEN IT MOVE, AND NOW NOBODY CAN WITHOUT A DEVICE.** The workbench has no
      Google map, so the replay stage was deleted rather than left showing a picture the app does
      not draw. `tools/preview-film.mjs` remains as a **geometry** check and now says so in words,
      on a slate ground rather than black.
      — Reached from the passport, **under the hero**, where the app already puts its one
      invitation — mutually exclusive with it by construction, verified both ways.
      — ⚠ **Never called "video" in any string.** The video does not exist; a button promising one
      is the store-copy mismatch `marketing/archive/marketing-plan.md` §2 says produces an uninstall.

- [x] **T-165** ✅ **The visual reference, 2026-08-18 — `tools/preview-tour.mjs`.**
      — **The project lead, and it was the most useful thing said all day:** *"It's hard to imagine
      it without a visual reference of what is becoming."* Everything in this repository that can be
      *seen* was scattered across three preview tools, a workbench needing a dev server, and 33
      emulator screenshots with no index. `node tools/preview-tour.mjs` → `tools/out/tour.html`.
      — **Every artefact is the real output, never a mock-up:** stamps through `stampArt.ts`, the
      souvenir through `renderShareCardSvg`, the film through `composeSouvenir` → `frameAt` →
      `projector`, and the screenshots unretouched. **Each exhibit is labelled built / built but
      unverified / not built**, and the last section is *What is not built* — a tour of the good
      half would be exactly what this project's honesty rules exist to prevent.
      — ⚠ **It wears the app's own palette** (`ui/theme.ts`), not a scheme invented for the page.
      — **Refactor it forced, and the codebase is better for it:** `preview-stamps.mjs` and
      `preview-film.mjs` each held their own SVG drawing, and the tour needed both. Copying would
      have made a **third** renderer free to disagree with the two already approved by eye — the
      exact failure the one-renderer rule exists to prevent. Both now share
      `tools/lib/svg-render.mjs`. Output verified unchanged.
      — ⚠ **The screenshots are honestly captioned as stale where they are**: the passport shot
      predates the 60-place curation and the share shot still carries the old app name.

- [x] **T-166** ✅ **The screen reader learns Portuguese and German, 2026-08-18.** ⇠ T-160
      — ⚠⚠ **T-160 LOOKED FINISHED AND WAS NOT.** The app was translated, every screen checked, the
      work written up as done. A sweep found **ten accessibility labels still in hardcoded
      English** — so the screens spoke three languages and the *screen reader* spoke one, and a
      blind Portuguese user got an English app. That is the one class of user who cannot work
      around it.
      — **And three visible strings were never switched over**: the passport's own heading, its
      back control, its hero label and invitation, the place card's *Show on map* and *Close*, the
      privacy policy's title, and both map failure messages. ⚠ **`SettingsView` wrote *"Use the
      light map"* out longhand next to `settings.a11y.useLightMap`, `useDarkMap` and `backToMap` —
      three keys that had existed since T-160 and were simply never called.** Same shape as the
      five hardcoded copies of the app's name: **a catalogue most callers ignore is not a
      catalogue, it is a suggestion.**
      — **`i18nCoverage.test.ts` is the rule the build now enforces**, as `brand.test.ts` is for
      the name. It fails on any `accessibilityLabel` string or template carrying prose, and on any
      `<Text>` with literal words in it. **Verified by reintroducing a defect and watching it
      fail** — a guard nobody has seen fail is a guard nobody should trust.
      — One exemption, `DebugScreen.tsx`, with its reason recorded and a test that fails if the
      file it names ever stops existing.
      — ⚠ **Its blind spot is stated rather than hidden**: text inside a `{}` expression is not
      parsed. That is how the hero label — *"places collected"*, the biggest words on the passport
      — hid in plain sight; it was found by reading, not by the test, and now uses
      `n('passport.collected')` with **zero as its own string**, because before you have been
      anywhere the number is a target and afterwards it is a record.
      — ⚠ **The German is still unreviewed (T-160a).** There is now more of it.

- [x] **T-167** ✅ **The map draws the cleaned trace — found and fixed 2026-09-22.** ⇠ T-150
      — **The project lead, looking at the running app:** *"sometimes the app makes lines in random
      places which looks a bit odd."* They are looking at a real bug, not at D-032.
      — **`NativeMapScreen.tsx:326` calls `splitIntoSegments` — raw.** The cleaned entry point is
      `drawableSegments`. `traceCleanup.ts` is called by the souvenir card and by every preview
      tool, and **not by the map**.
      — **How it got that way:** `10fa42a` (Aug 14) wrote the Google screen against
      `splitIntoSegments`; `98796d8` (Aug 16) added the cleanup and wired it into `buildTrace` —
      whose only caller was the MapLibre screen, now in `app/attic/`, where it still is today.
      — ⚠ **This is the T-145 shape.** Nothing tests `NativeMapScreen`, so 619 passing tests cannot
      see it. **Ship the guard test with the fix**, in the shape of `freeTier.test.ts`.
      — **What it costs today**, on `funchal-seafront` (⚠ modelled noise, not measured): the phone
      draws **4.49 km for a 2.23 km walk, worst error 151 m, 211 vertices**; cleaned it is 2.55 km,
      20 m and 35 vertices. Identical signatures — one import and one call site.
      — ✅ **Fixed:** `drawableSegments` at `NativeMapScreen.tsx:337`, and
      **`map/traceDrawn.test.ts`** is the guard — six tests, in `freeTier.test.ts`'s shape.
      — ⚠ **The guard was checked by breaking it**, per CLAUDE.md's rule about probes that do not
      move: putting `splitIntoSegments` back fails **one** test with the sentence that names the
      cause, and the other five keep passing. A source check that cannot fail is decoration.
      — ⚠ **`splitIntoSegments` is deliberately NOT forbidden generally.**
      `souvenir/composition.ts` needs it — it paces the film by the fixes' own timestamps, and
      cleaning first once moved a stamp cue to the start of the draw. The test asserts that
      exception too, so a later tidy-up cannot quietly "fix" it.
      — **644 tests, `tsc` strict clean.** ⚠ Causes B, C and D from
      `docs/archive/trace-fidelity.md` are untouched: T-168, T-169, T-170.

- [x] **T-168** ✅ *(2026-09-27, T-245: expo-maps patched to round joints and caps; the miter question is gone rather than measured)* **Settle what the renderer will actually draw — one emulator session** ⇠ T-167
      — ⚠ **`expo-maps@57.0.1` passes only `points`, `color`, `geodesic`, `width` to the polyline**
      (`GoogleMapsView.kt:158`). No `pattern`, no `jointType`, no caps, no `zIndex`. **So the
      dashed bridge recorded in `traceGeoJson.ts:112` is not buildable**, and joints take the Maps
      Compose default, which is **miter**.
      — **Why miter matters:** spike length is `width / (2·sin(θ/2))`. On the raw trace **27 corners
      are under 30° and the sharpest is 1.3°**, which mitres to ~480 px on an 11 px line — from a
      vertex a few metres off the path. Cleaned, that is 2 corners and 9.7°. ⚠ **Hypothesis, not a
      measurement** — whether Google applies a miter limit is undocumented. **Test: one screenshot
      of a deliberately zigzagged fixture.**
      — ⚠ **Re-test the two-polyline binding bug** recorded at `NativeMapScreen.tsx:156` (casing
      rendered wrong; suspected binding **by array position rather than by `id`**). That note is
      from 14 August. **If it is fixed, the casing, a translucent band and faint bridges all open
      up at once** — highest value-per-minute test in this area.
      — ✅ **Alpha is available**: `CircleRecord`'s default colour is `0x7F0000FF`, so translucent
      strokes need no new capability.

- [x] **T-169** *(superseded by D-093: the line is road geometry now, so it claims no GPS precision)* **Judge the trace's weight — band or hairline** ⇠ T-168, D-082 ⚠ **the project lead's eye**
      — **The argument:** a 4 pt hairline is a *claim of precision*. GPS gives ±5–20 m open-sky and
      worse under canopy, so every metre of ordinary error is drawn as a visible mistake. A wider,
      softer, translucent band says *you were along here* and the same error falls inside the mark
      — without faking anything, which is `traceCleanup.ts`'s own instinct.
      — ⚠ **Pulls against `traceStyle.ts`** (*"the one saturated, heavy thing on the map"*) and
      design-brief §2.3. Those are about **weight and contrast, not sharpness**, and a 12 pt band at
      40% alpha can be heavier than a 4 pt hairline — but this is judged by eye, so it goes to the
      workbench, not into `app/`.

- [x] **T-170** *(superseded by D-093: levada paths and channels are in the matched network)* ⚠ **Snap the trace to the levada courses we already ship** ⇠ T-018, T-021, D-082
      — ⭐ **The Proa-shaped answer to *"only highlight the real roads"*.** D-002 curated the canvas;
      this curates the **graph**. `content/levadas.json` already holds eleven real OSM courses on
      the device — so **no import, no R-tree, no new storage**, against T-082's ~51,000 ways.
      — **The ambiguity that makes general matching hard is absent**: a levada runs a contour on
      steep ground with no parallel candidate, where T-084's hard case is two roads stacked. And it
      fixes the worst-looking case — canopy, where GPS is poorest and the signature walks are.
      — ⚠ **It breaks `traceCleanup.ts`'s one rule** (never move a point). **Own module, draw time
      only, raw rows untouched (D-010).** The defence — that a polyline already interpolates between
      fixes — is an argument, not a licence.
      — ⚠⚠ **DO NOT BUILD THIS WITHOUT A FIXTURE.** `tools/fixtures/` is empty; a corridor width
      chosen today is the class of guess this project has already paid for. **One Sensor Logger
      walk on one levada unblocks it** — the same fixture T-018/T-019/T-020/T-021 all wait on.
      — **Costing and rejected alternatives:** `docs/archive/trace-fidelity.md`, D-082.

- [x] ✅ **T-171** **Leaving the archipelago put the recorder in a trip-creation loop — fixed 2026-09-22.**
      ⇠ T-100 ⚠ **measured on real hardware 2026-09-22** — `docs/field-notes.md`
      — **30 trips in six days, 18 under 60 s, several 0 s.** `tripEnd.ts:186` ends a trip on the
      first fix outside the archipelago — correct — but **nothing stops a new trip opening while
      still outside**, so the next fix kills that one too, forever.
      — ⚠⚠ **The user-visible cost is a notification storm.** D-011's cap is **per trip**, so
      each new trip gets a fresh allowance: the log shows `reveal: 1 of 2` **25 times**, then
      `reveal already sent` 41 times. **26 "your trip has ended" notifications.** The cap worked
      exactly as specified and the churn underneath defeated it.
      — **Who this hits:** a visitor flying home with the app still installed — i.e. **every
      user, at the end of every trip.** It is the last thing the app does before they decide
      whether to keep it.
      — **The fix is not in `detectTripEnd`**, which is right. It is that the recorder must not
      open a trip outside the bounds — and the cap probably wants to be per *departure*, not per
      trip row.
      — ✅ **`recording/recordingAdmission.ts`** is the new pure module: **an out-of-bounds fix may
      EXTEND a trip and may not OPEN one.** It is still stored whenever a trip is open, because it
      is the evidence `tripEnd` needs — refusing to store it would trade a loop for a holiday that
      never ends. `recordingSink` calls `getActiveTrip` instead of `getOrCreateActiveTrip` when
      nothing in the batch qualifies.
      — ✅ **The notification re-arm is guarded** in `tripDao`: `NOTIFICATION_REARM_AFTER_MS`
      (12 h, ⚠ not tuned — churn is *under a second*, a repeat visit is *months*, so it sits in
      an empty middle). A wild fix cannot suppress a trip either: anything worse than 200 m
      abstains, mirroring the rule `tripEndDetection` already applies in the other direction.
      — ✅ **The archipelago bounds moved to `content/archipelagoBounds.ts`** so the rule that
      ENDS a trip and the rule that STARTS one cannot drift apart. That drift is the bug.
      — ⚠⚠ **VERIFIED BY REPLAYING THE PHONE'S OWN 831 FIXES** through the new rules:
      **226 trip creations → 1, and 226 notification re-arms → 1.**

- [x] ✅ **T-172** **Geofence registration fired an EXIT for every region at once — fixed 2026-09-22.** ⇠ T-145
      — **2,699 geofence events on the P30, every one an `exit`, none an `enter`**, arriving in
      simultaneous bursts: **83 sharing one timestamp**, then 81, then 74.
      — `backgroundTasks.ts:135` maps the transition correctly, so this is the **initial trigger**
      at registration, not the handler. ⚠ Not a correctness bug for stamps — an enter is what
      awards — but it is ~2,700 junk rows a week and a burst of work on every rebuild.
      — ✅ **The rule is memory, not a ban on exits.** Refusing exits outright would break dwell,
      which `reconstructVisits` and `stampRules` both need. **You cannot leave somewhere you were
      never recorded entering**, so an exit with no matching enter in the same trip is dropped —
      `geofenceEventDao.hasEnterInTrip`, an `EXISTS` probe because this runs on the OS's delivery
      path where a cold start brings 99 crossings in 100 ms.
      — ⚠⚠ **Replayed over the phone's real events: 2,706 → 0.** Every single one was an
      unpaired exit, which settles the diagnosis — not one was a real crossing.

- [x] ✅ **T-173** **Two runtime errors seen on real hardware — both fixed 2026-09-22.**
      — `ExpoLocation.startLocationUpdatesAsync` **rejected** at recording launch sync. If this is
      reproducible it means **the recorder did not start**, which is the one failure the project
      cannot tolerate (CONTEXT §2.4).
      — `NativeStatement.finalizeAsync` **rejected** inside `onLocations` — a batch of fixes lost.
      — Both from `recording_event` on 2026-08-28. Neither has ever appeared on the emulator.
      — ✅ **Foreground service:** `syncRecordingWithPreferences` now takes the app's visibility
      and refuses to start unless it is `active`. ⚠ `inactive` is refused *with* `background` —
      it is the app switcher, a call, a permission dialog, and Android does not care that it looks
      transient. `App.tsx` passes `AppState.currentState` rather than assuming.
      — ✅ **FOREIGN KEY failure — root cause found.** `deleteAllUserData` deletes every `trip`
      row and ran **outside the sink's serial queue**: a batch holding a trip id inserted against
      it the moment the delete committed. A transaction stops a half-delete; it does not stop
      that. The queue is now shared — `storage/recordingQueue.ts` — and erase-all takes it.
      ⚠ **Anything that deletes or rewrites `trip` and its children belongs in that queue.**

- [x] ⚠⚠ **T-174** ✅ **The recorder was DEAD and the app said it was recording — found and fixed
      2026-09-22.** ⇠ T-173 ⚠ **found while setting up the T-051 soak, which it was blocking**
      — **The state on the phone, all four at once:** the settings switch **on**; the screen
      saying *"A registar a sua viagem"*; `dumpsys activity services` with **no foreground
      service**; `dumpsys location` with **no request** from the package; and the database
      **unwritten for minutes** while backgrounded. Last real fix: **2026-08-28** — the same day
      as T-173's foreground-service refusal.
      — **Mechanism.** `isRecording()` is `Location.hasStartedLocationUpdatesAsync`, which reports
      that the **task is registered**, not that anything is running. That flag outlives the
      service. `syncRecordingWithPreferences` asked it first and returned early, so once the
      service died — an OEM kill, or T-173 firing *after* the task was registered — **the
      recorder was never restarted for the life of the install.**
      — ⚠⚠ **The app reported itself healthy while recording nothing**, which is worse than
      failing loudly. Only a manual off-and-on in Settings recovered it, which no user would think
      to do. **Proved on the device:** before the toggle, no service; after it,
      `LocationTaskService isForeground=true` and a live `ACCURACY_FINE gps requested=+10s0ms`
      request from `com.proa.madeira`.
      — ✅ **The fix is to stop asking.** `recordingAction()` never takes `taskRegistered` as a
      reason not to act — it decides from the preference, the permission and T-173's visibility
      gate, and `startLocationUpdatesAsync` replaces options in place without dropping fixes
      (`setSamplingProfile` already documented that). `taskRegistered` now only picks the wording
      of the log line.
      — ⚠ **`defer` still re-registers geofences**, which the first version of the fix got
      wrong: geofencing needs no foreground service, and skipping it would stop a rebooted phone
      collecting stamps. `assert` does **not**, because `startTrip` already does it.
      — ⚠ **And it re-asserts the profile the GATE chose, not `'walking'`.** Caught by looking
      at what the change did: once the start stopped being conditional, hardcoding a profile meant
      **every launch discarded the sampling gate's downshift**. Now `getCurrentSamplingProfile()`.

- [x] **T-176** **The privacy copy stopped contradicting the backup, and a field build exists**
      ⇠ `docs/reference-app-teardown.md` §1 and §12 — 2026-09-22
      — **Copy.** Six UI strings × three languages said nothing leaves the phone / there is no
      backup — false, because `withAndroidBackupRules.js` puts the database in the phone's own
      backup, and banned by D-073 anyway. Worst was `erase.confirm.body2`, telling the user this
      was the only copy **while they decide to erase it**. Two policy sentences contradicted the
      policy's own backup section. `i18n.test.ts` now fails on the phrases (checked against the
      old strings). ⚠ The Portuguese policy wording still wants the project lead's eye (T-160b).
      — **Field build.** `-PproaFieldBuild=true` makes a release APK whose **manifest** is
      debuggable, so `run-as` can still pull the database after a real walk — `adb backup` gives
      an empty file on the P30. Not `debuggable true` on the build type: that flips
      `BuildConfig.DEBUG` and the app looks for Metro. `docs/dev-build.md` has the recipe and why
      smoothness must never be measured on it.

- [x] ✅ **T-178** **The WAL was 27 MB — over the auto-backup cap — fixed 2026-09-22, and verified
      on the P30** (field build, first launch: WAL 27,027,232 → 78,312 bytes, `integrity_check` ok,
      no row lost). ⇠ T-142, T-174 — `docs/field-notes.md` (evening entry) has the measurements.
      — **Two causes, two fixes.** The file keeps its high-water size because nothing truncates
      it → `journal_size_limit` + `TRUNCATE` at open, trip end and erase-all (`storage/walPolicy.ts`,
      `truncateWal` in `database.ts`). And a leaked statement pinned the WAL for six days in
      August → **not fixable from here**; a refused checkpoint now writes a `wal_checkpoint`
      diary line.
      — ⚠ The open-time checkpoint runs **directly, not through `recordingQueue`**: a batch
      already queued and waiting on `getDatabase()` would deadlock against it.
      — ⚠ **Erase-all left the deleted history in the WAL's dead frames.** Fixed by the same
      truncate.

- [x] ✅ **T-179** **The statement that pinned the WAL — found, and every statement now held until
      finalized, 2026-09-22.** ⇠ T-142, T-178 ⚠ **the fix is from source and upstream; the race
      did not reproduce on the P30**
      — **Cause: expo/expo#49799** (open, triage-verified; fix PR #49807 closed unmerged). An Expo
      `AsyncFunction` converts its arguments on the modules queue after the JS call returns, and
      nothing keeps a shared object's JS peer alive in between. expo-sqlite's `getFirstAsync` ends
      `await statement.finalizeAsync()` and never reads the statement again.
      — **Why a pin and not just a failed call** (expo-sqlite 57.0.1 source): the release runs
      `resetNative()` with **no `sqlite3_finalize`**, and a `SELECT` has stepped one row by then —
      so it stays active, holds the read transaction, and blocks every checkpoint.
      — **Fix:** `storage/keepAlive.ts` + `withStatement` in `database.ts`; everything goes through
      it, and a scan test fails if anything else calls `prepareAsync`.
      — ⚠ **Found along the way: T-142's retry could write twice.** A release at `finalizeAsync`
      comes after the statement ran. `releasedObject.ts` said the opposite; corrected.
      — ⚠ **Not reproduced on the device.** `statementStress.ts` (debug screen) ran #48995's loop,
      library vs held, at concurrency 8/64/256 with 70 SIGUSR1-forced ART GCs: **0 releases in
      ~45,000 bare statements.** The probe is inert here, not proof the bug is absent — August had
      two in six days. A `db_retry` or `wal_checkpoint` diary line is now the field signal.
      — ✅ **Decided 2026-09-22: the WAL stays in the backup** (project lead, on the assistant's
      recommendation). Excluding it bounds a pinned week, but costs everything not yet
      checkpointed — the P30 wrote ~950 frames a day, so up to about **a day of the trip**, which
      is what *"my phone died on day 5"* needs. With the leak fixed and the WAL truncated at open
      and trip end, a normal WAL is ~4 MB beside a <1 MB database.

- [x] ✅ **T-180** **A content-only change shipped the old places — the JS bundle was stale, fixed
      2026-09-22.** ⚠ found because the P30 showed **0 / 67** with `content/pois.json` at 80
      — The APK carried a bundle from before T-066c (*Encumeada Baixa* still in, none of its
      fourteen places). Gradle: `:app:createBundleReleaseJsAndAssets UP-TO-DATE`. The RN Gradle
      plugin's bundle inputs are the files under `app/`; the JS imports `../content/*.json`, which
      is **outside `app/`**, so a content-only edit never re-bundled — and the build still passed.
      — Fixed with `plugins/withContentBundleInputs.js`: declares `content/` as an input of every
      `createBundle*JsAndAssets` task. Verified: reran with the input added; `UP-TO-DATE` when
      nothing changed; reran when a file appeared in `content/` and again when it went. On the
      P30: **0 / 80**.
      — ⚠ **The main checkout's `android/` has the block applied by the plugin's own function**,
      not by `prebuild --clean`, which would change the Maps SHA-1 (`docs/dev-build.md`). Any
      other `android/` needs `npx expo prebuild` or the same one-liner.

- [x] **T-149** ✅ **The app asks, 2026-08-16.** A levada it nearly credited raises one question
      on the passport, under the hero and above the rows: *"Did you walk the Long Canal Trail?
      Walked 2.1 km of 5.0 km (42%) — enough to ask, not enough for the app to be sure."*
      `stampConfirmation.ts` (pure, 7 tests) decides what to ask; `PassportView` renders it;
      `PassportScreen` awards or remembers the refusal.
      — **The four rules it is built on**: a confirmation and never a claim — there is no
      unconditional "mark as collected" anywhere in the app, and the question can only be raised
      by evidence the recorder gathered; **ask once**, because being asked twice about a walk you
      did not do is the app politely calling you a liar; **the evidence is in the question**, so
      the answer is a memory check rather than a guess at what the app wants; and **never more
      than one at a time**, because three stacked questions is a form and this screen is a reward.
      — **The evidence travels with the id** from `runAwardPass`, so the screen never recomputes
      D-065's arithmetic — a second implementation would be free to disagree with the first.
      — A confirmed stamp stores `confidence 0.9` and keeps the machine's own words in its
      reason. **Not 1.0**: the app cannot tell a careful memory from a generous one, and a stored
      1.0 would later read as *measured*. Every confirmed row is also a data point for T-131
      saying the bar was too high here.
      — Measured in the workbench: both controls 320 × 60, no overlap, nothing clipped. ⇠ D-065

- [x] **T-070** Commission or produce stamp artwork ⇠ T-066
      — Notes: `docs/task-notes.md` (T-070)

### Mechanics

- [x] **T-071** Stamp award rules: dwell time **and** plausible speed gates (D-009) ⇠ T-041,
      T-066
      — Notes: `docs/task-notes.md` (T-071)

- [x] **T-072** Store a confidence value on every stamp award ⇠ T-071
      — Notes: `docs/task-notes.md` (T-072)

      — **Consumed by the map screen, not the passport** (D-027). It does the "where should I go
      next" job that D-002 needs it for. Denominator counts **unlocked regions only** (D-024).

- [x] **T-074** Passport (stamp collection) screen ⇠ T-070, T-071, T-072a
      — Notes: `docs/task-notes.md` (T-074)
      — **Extended 2026-08-14 (D-058):** it lists **every** curated place, not only the collected
      ones. Uncollected are drawn muted, are tappable, and *Show on map* works for them — so the
      passport is now the discovery surface as well as the reward surface. This is what closes the
      hole D-052 left when the map's place markers were deleted.

- [x] **T-075** Primary screen: map, plus **three controls only** ⇠ T-015, T-073, T-074
      — Notes: `docs/task-notes.md` (T-075)

### Verification

- [x] **T-081** Verify the passport screen is legible with 3 stamps and with 200 ⇠ T-074
      — Notes: `docs/task-notes.md` (T-081)

## Phase 5 — The souvenir

- [x] **T-099** Trip-end detection via airport geofence, plus Porto Santo airport and the
      Funchal cruise terminal ⇠ T-039, T-014
      — Notes: `docs/task-notes.md` (T-099)

- [x] **T-100** Fallback trip-end detection — left island bounding box, or 24h+ no data.
      **Must treat Madeira and Porto Santo as a single region (D-021)**, otherwise a day trip
      to Porto Santo falsely ends the trip. ⇠ T-099
      — Notes: `docs/task-notes.md` (T-100)

- [x] **T-101** Finalisation pass — run any pending matching before the reveal ⇠ T-092, T-099
      — Notes: `docs/task-notes.md` (T-101)

- [x] **T-102** Reveal notification at the departure-lounge moment ⇠ T-099
      — Notes: `docs/task-notes.md` (T-102)

- [x] **T-103** Accommodation detection — identify the most frequent overnight location
      ⇠ T-030
      — Notes: `docs/task-notes.md` (T-103)

- [x] **T-104** Accommodation masking applied by default to all exports (D-016) ⇠ T-103
      — Notes: `docs/task-notes.md` (T-104)

- [x] **T-105a** The **composition** — what appears when, in what order, and where the camera
      is pointing ⇠ T-059, T-104
      — Notes: `docs/task-notes.md` (T-105a)

- [x] **T-105c** ✅ **Answered 2026-08-18 — `docs/archive/video-encoder-research.md`.** ⇠ D-051, D-063
      — **Recommendation: a small Expo local module over Android's own `MediaCodec` + `MediaMuxer`,
      adding no third party.** The D-043 network audit it owes is the shortest this project will
      write: system APIs only, no package added, **nothing to audit and T-117's verdict unchanged**.
      — **`ffmpeg-kit` is confirmed dead**, as suspected: retired January 2025, **binaries removed
      from Maven Central, CocoaPods and npm on 1 April 2025**, repository archived. Forks exist
      (`FFmpegKitNext` and others) and none is a successor — rejected as the largest dependency the
      app would carry, with a network-capable protocol layer compiled in, and no owner to make the
      audit ever end.
      — ⚠ **The blocker is not the encoder, it is the frames.** `composition.ts` says what the film
      is; nothing turns time *t* into a bitmap. Three options are costed in the doc. Recommended:
      sample in JS and photograph the existing view with `captureRef` — one renderer, reuses
      T-105d — **gated on measuring capture time on the first real device**, because 150 readbacks
      of a 1080 × 1920 view against T-109's ~30 s budget is unmeasured and could fail on its own.
      — ⚠ **Three pitfalls recorded before the device finds them:** the configured frame rate is
      ignored (`presentationTimeUs` is the real clock); the output must be drained or the encoder
      hangs rather than errors; **1080 × 1920 is not guaranteed** — `VideoCapabilities` must be
      asked, and a cheap Android is exactly where T-105b will be tested.
      — ⚠ **The premise was checked and does not hold: WalkNYC has no video** — see
      `docs/competitors.md`. It replays a walk in-app and shares a *link*. The video is a bet this
      project is making and the reference app is not.

- [x] **T-107** Still-image export ⇠ T-105b
      — Done 2026-08-16 as part of T-105d, and **verified on the emulator**: the card is drawn
      by `react-native-svg` and photographed by `react-native-view-shot` into a PNG. Checkbox
      corrected 2026-08-17; the work shipped in `53a67e1`.

- [x] **T-108** Share sheet integration ⇠ T-105b, T-107
      — Done 2026-08-16 as part of T-105d. `expo-sharing` hands the PNG to the OS share sheet;
      the Android sheet opened with the real card in its preview. Checkbox corrected 2026-08-17.

## Phase 6 — Simplicity, accessibility and compliance

### UX reduction

- [x] **T-113** Tap targets 60dp minimum, high contrast, large type throughout ⇠ T-112
      — Notes: `docs/task-notes.md` (T-113)

- [x] **T-114** Minimal plain-English onboarding, no jargon ⇠ T-042
      — Notes: `docs/task-notes.md` (T-114)

- [x] **T-115** Landmark tap → minimal card (name, photo, distance, one Directions button
      handing off to Apple/Google Maps). No in-app navigation. (D-018) ⇠ T-066
      — Notes: `docs/task-notes.md` (T-115). Decision: **D-052**.
      — ⚠ **No photo, and no distance in the common case.** The content pack has no photo field;
      the distance is withheld unless the recorder has a fix under 30 minutes old.
      — ⚠ **Revised the same day by the project lead:** the map no longer draws every place. The
      route to a place is **passport → tap a stamp → card → Show on map** (D-052 revised).
      — **Emulator-checked, with screenshots**, against a temporary fixture pack: the stamp opens
      its card, *Show on map* flies the camera to the trailhead and marks it, and Directions
      launched Google Maps. The `geo:` fallback and iOS are still unverified.

- [x] **T-116** Cap notifications at two per trip (D-011) ⇠ T-049, T-102
      — Notes: `docs/task-notes.md` (T-116)

- [x] **T-116a** Move the island's name out of the reveal notification (D-017) ⇠ T-102
      — Notes: `docs/task-notes.md` (T-116a)

### Privacy and compliance

- [x] **T-123** ✅ **Closed 28 Dec 2026:** the video was done by 26 Oct (the lead), and Google approved the production release on 23 Nov with `ACCESS_BACKGROUND_LOCATION` in it. The declaration's own submission date and answer were never written down. *The task as it stood:* Google Play background-location review submission with demonstration video and
      written justification ⇠ T-121, T-122
      ✅ **Pack drafted 2026-10-07: `docs/play-background-location.md`.** The description to paste
      (one feature, why foreground-only cannot do it), each of Google's disclosure requirements
      mapped to the app's text (all met, and `i18n.test.ts` keeps them), and a three-shot video
      script of about 30 s. **Left:** the video (shots 1 and 2 on the emulator, which I can film;
      shot 3 on the P30 after an outing), then the lead submits and records the answer here.
      ✅ **Shots 1 and 2 filmed 2026-10-07** on the emulator in English; the cut points are in the doc.

- [x] **T-117** **Dependency network audit** — confirm zero SDKs transmit anything. This is
      where these apps actually leak. ⇠ T-029
      — Notes: `docs/task-notes.md` (T-117)

- [x] **T-117a** ✅ **ANSWERED 2026-08-18 by building the first release APK this project has ever
      produced — and it was half good news.** ⇠ T-029
      — ✅ **The scaffolding's code is gone.** No `expo-dev-launcher`, no dev menu, and **no ML Kit
      barcode library** — the 5.9 MB `libbarhopper_v3.so` measured in the debug APK is absent.
      — ⚠⚠ **THREE OF ITS PERMISSIONS WERE NOT, and they were ours.** `SYSTEM_ALERT_WINDOW`,
      `READ_EXTERNAL_STORAGE` and `WRITE_EXTERNAL_STORAGE` sat in the app's **own**
      `AndroidManifest.xml` (lines 12, 10, 15), not in a library's — which is why every static
      check missed them and why they were trivially removable once seen.
      **`SYSTEM_ALERT_WINDOW` is the one that matters**: it is what screen-overlay malware needs,
      Play treats it as sensitive, and a user reading the permissions of a privacy-first walking
      app would have found *"display over other apps"* next to *"background location"*. The whole
      positioning is that this app asks for what it needs and nothing else (D-044, CONTEXT §4.8).
      — **Fixed by `plugins/withoutDevPermissions.js`**, which writes a release-only manifest with
      `tools:node="remove"`. Debug keeps the dev menu; release ships without them. ⚠ A config
      plugin rather than a hand edit, because `android/` is generated and `npx expo prebuild` would
      silently put the permission back. **Verified by rebuilding and dumping the APK: all three
      gone.**
- [x] **T-117a** (the original question, left unticked in TASKS.md after it was answered above; moved here 2026-12-15) **Confirm the development scaffolding is inert in a release build.** Distinct
      from T-117, which is about network behaviour and would not look at this. Two things to
      check: the `expo-dev-client` permissions (`SYSTEM_ALERT_WINDOW`,
      `READ/WRITE_EXTERNAL_STORAGE`, `NSAllowsArbitraryLoads`) are absent, and the synthetic POI
      fixture cannot run — `app/index.ts` only wraps the catalogue in
      `withDevFixtureFallback` when `__DEV__`, and shipping a ring of invented geofences around
      the user would be absurd. ⇠ T-029
      — **A third thing to check, measured in the debug APK 2026-08-12:** `expo-dev-launcher`
      contributes **ML Kit barcode scanning** — `lib/*/libbarhopper_v3.so` at 5.9 MB plus
      `assets/mlkit_barcode_models/*.tflite` at 0.78 MB. It is there for the dev server's QR
      scanner. Expected to vanish in release along with the rest of the dev client, but it is a
      *camera-adjacent, model-carrying* dependency on an app whose entire pitch is that nothing
      leaves the device, so confirm its absence explicitly rather than by assumption — this is
      exactly the class T-117 was written to catch (CONTEXT §4.8).


- [x] **T-117e** **Release signing — the wiring is done, the key is the project lead's to make.**
      ✅ **Key made 2026-10-04** by the project lead: `C:/Users/eduar/keys/bruma-upload.jks`, alias
      `bruma-upload`, RSA 4096, valid to 2054, backed up by them; the four properties are in
      `~/.gradle/gradle.properties`. **Verified:** `bundleRelease` printed *upload key*, and
      `keytool -printcert -jarfile` on the AAB shows that certificate, upload SHA-1
      `87:5F:7F:68:94:C1:7D:87:A8:B4:FF:9B:82:BA:D4:19:6C:CC:47:61`. ⚠ The comment below and the
      plugin's say a lost password means never updating; under Play App Signing a lost upload key
      can be reset through Play support, so it costs days, not the app.
      — ⚠⚠ **The template signed release with the PUBLIC Android debug key**, its own *"Caution!"*
      comment still attached. **That key is not weak, it is public**: `CN=Android Debug`, alias
      `androiddebugkey`, password `android`, issued 2013, identical on every machine with an
      Android SDK. A release signed with it means **anybody can sign an update Android accepts as
      ours**.
      — ⚠ **CORRECTION to what was written this morning:** `debug.keystore` is **not** committed —
      `android/` is gitignored. Nothing was exposed. The danger was never the file, it is what it
      signs, and that is worse rather than better.
      — ✅ **`plugins/withUploadSigning.js`**: release uses an upload keystore when one is
      configured, falls back to debug when not, and **prints which key signed it on every release
      build**. ⚠ The fallback is deliberate — Firebase Test Lab (D-077) installs debug-signed
      release APKs happily, and making the build fail would cost the only route to real hardware
      for no gain, because Play rejects the debug key outright anyway.
      — ⚠ **What is left is not code.** The project lead generates the key, chooses the password,
      and puts four properties in `~/.gradle/gradle.properties` — **their home directory, never
      this repository**. The `keytool` command and the exact property names are in the plugin's
      header. ⚠⚠ **Losing that password means never being able to update the app.**
      — ⚠⚠ **AND THEN THE MAPS KEY.** Google re-signs uploads, so the SHA-1 a released build
      presents is **Google's**, not ours. It has to be added as a second entry on the Maps API key
      restriction or **the map is grey for every real user** while working perfectly in our builds.
      Play Console shows it under *Setup → App integrity → App signing key certificate*.
      — ✅ **Verified by regenerating `android/` from scratch** (`expo prebuild --clean`): both this
      plugin and `withoutDevPermissions` reapplied, the build succeeded, the warning fired, and the
      APK still measures 35.9 MB with no MapLibre and no dev permissions.

- [x] **T-117c** ✅ **Settled by T-194, checked 9 Dec.** ⚠⚠ **The release APK carries FCM and the Play install referrer, and neither is
      ours** — found the same day, and this is the sharper half of what T-117a went looking for.
      — `com.google.android.c2dm.permission.RECEIVE` comes from
      **`com.google.firebase:firebase-messaging:25.0.1`**, pulled in by **`expo-notifications`** —
      which this app uses for **local notifications only** (D-011, two per trip).
      `BIND_GET_INSTALL_REFERRER_SERVICE` comes from `com.android.installreferrer:2.2`.
      — ⚠ **A permission is not a network call**, and `docs/dependency-audit.md` still stands: no
      code path in this app registers for push. But the audit was **static and never looked at a
      release manifest**, because none existed until today. **What ships now requests the right to
      receive push messages**, and that is what a reviewer and a careful user actually see.
      — **What to decide:** whether local notifications are worth carrying FCM for, or whether they
      should move to a smaller library. ⚠ Feeds T-117b, T-127, and the Data Safety answers.
      **9 Dec, checked on the field build of 5285da1:** the headline is out of date. T-194
      (`plugins/withoutUnusedPermissions.js`) strips `c2dm RECEIVE` and the install referrer
      permission: `aapt2 dump permissions` lists neither. The FCM service and receiver are still
      declared but cannot start: no `google-services.json`, no `FirebaseInitProvider`, and the
      only Firebase lines in the P30's log come from the Google app (googlequicksearchbox), not Bruma.
      Left: what a packet capture would prove (T-117b). Moving off `expo-notifications` would
      only save size; not worth it.

- [x] **T-117d** ✅ **The release APK is 36 MB. Was 128.**
      — ⚠ **CORRECTION, same day.** The first note here called *"128 MB"* the problem. **It is not,
      or not mostly.** That was a **universal** APK carrying four ABIs, two of them (`x86`,
      `x86_64`) emulator-only. Play never ships a universal APK — an AAB sends each device only
      its own. **Rebuilt with `-PreactNativeArchitectures=arm64-v8a`: 48 MB.** So a real user was
      always going to download ~48 MB, and the 128 MB matters only for artefacts installed
      directly, like the one going to Test Lab.
      — **Measured:** native libraries are **108 MB of the 128** — arm64 28.6, x86 30.0, x86_64
      29.4, armeabi-v7a 20.2.
      — ✅ **Done: the Test Lab artefact is the arm64 build**, `proa-arm64-release.apk`. Real
      phones are arm64; the emulator slices are dead weight in a file being uploaded.
      — ⚠⚠ **WHAT IS LEFT IS REAL AND NEEDS THE PROJECT LEAD.** `libmaplibre.so` is **10 MB of the
      48 MB a real user downloads — 21% of the app — for a map the app never opens.** D-057
      replaced MapLibre with the platform's map, and `MapLibreScreen.tsx` is imported by nothing:
      `App.tsx` mentions it only in a comment.
      — ✅ **RESOLVED 2026-08-18 — the project lead took option (a).** `MapLibreScreen.tsx` moved to
      **`app/attic/`**, tracked in git and excluded from `tsconfig`; `@maplibre/maplibre-react-native`
      removed from `package.json` **and from `app.json`'s plugin list**. ⚠ **Nothing was deleted**,
      which was the whole of the original instruction.
      — **48 MB → 35.9 MB.** Better than the 10 MB predicted, because dropping the package also
      took its Java classes out of the dex, not just `libmaplibre.so`.
      — ⚠ **`tiles/` did not move and should not.** It is build tooling — 11 tracked files, the
      generated output is gitignored — and it has never been inside the APK. Neither did
      `assets/map/light.json`, which the **Google** path still reads for the clutter rules and the
      dark fallback, nor anything in `src/map/`, which is shared with the shipping map and the
      souvenir film. **The cartography was never MapLibre's to take with it.**
      — ⚠ **The attic is not type-checked and will rot**, accepted knowingly: the file has no
      tests, is never rendered, and *"still compiles"* was always a weak guarantee that it still
      works. `app/attic/README.md` says what would be needed to revive it.
      — ✅ **The AAB builds too, first time: 74.6 MB**, carrying all four ABIs — which is correct,
      because an AAB is a *container* Play generates per-device APKs from. **An arm64 user
      downloads the arm64 slice, ~48 MB or less** once density and language splits are applied. So
      the store number was never 128 MB.
      — ⚠⚠ **BUT IT CANNOT BE UPLOADED.** `build.gradle`'s release block still signs with the
      **debug keystore** — the template default, with its *"Caution! In production, you need to
      generate your own keystore"* comment intact, and `debug.keystore` is **committed to this
      repository**. A real upload key has to be generated and kept out of the repo before anything
      reaches Play. ⚠ And when it is: **Google re-signs uploads**, so a second SHA-1 must be added
      to the Maps API key or the map is grey for every real user while working perfectly here.

- [x] **T-118** iOS `PrivacyInfo.xcprivacy` manifest, including third-party SDK declarations
      ⇠ T-117
      — Notes: `docs/task-notes.md` (T-118)

- [x] **T-120** iOS Privacy Nutrition Label ⇠ T-117
      — Notes: `docs/task-notes.md` (T-120)

- [x] **T-121** Android prominent-disclosure screen before requesting background location
      ⇠ T-043
      — Notes: `docs/task-notes.md` (T-121)

- [x] **T-124** Privacy policy (short, because there is genuinely nothing to disclose) ⇠ T-117
      — Notes: `docs/task-notes.md` (T-124)

- [x] **T-125** "Delete all my data" control ⇠ T-030, T-141
      — Notes: `docs/task-notes.md` (T-125)

- [x] **T-141** Settings screen (`docs/design-brief.md` §5) ⇠ T-042
      — Notes: `docs/task-notes.md` (T-141)

## Phase 7 — Beta and launch

- [x] **T-138** ✅ **Closed 28 Dec 2026:** live on Google Play since 23 Nov 2026, the store page answers today. Android only; an iPhone version stays in T-137. *The task as it stood:* Launch ⇠ T-137

- [x] **T-129** ✅ **Closed 28 Dec 2026:** the lead found the 12 testers and the closed test was on day 3 of 14 on 26 Oct; production access, which needs that test, was granted (live 23 Nov). Not shown: that testers took real Madeira trips; T-132 to T-135 stay open for that. *The task as it stood:* Recruit closed beta testers taking real Madeira trips ⇠ M6
      ⚠ **Now a hard gate (Play Console, read 2026-10-09):** production access needs a closed test
      with **12 or more testers opted in for 14 days or more**, then Google's questions about it.
      Testers need not be in Madeira to count; Google counts opt-ins. Version 4 is on internal
      testing (active, not reviewed, since 2026-10-08 15:31); no pre-launch report has run there.
      **The lead sources the 12 testers themselves** (2026-10-09, outsourced); not ours to recruit.
      **Builds:** version 7 uploaded 2026-10-12; **version 9** (motion wake, 2026-10-13) is the one
      to have on the closed track; 5, 6, 7 and 8 must not go to testers (field log, D-106).
      **2026-10-21: version 11** (`bruma-0.1.0-vc11.aab`, from `09a6591`) replaces 9 and 10 for the
      closed track. The console steps, and the two declarations that gate review (background
      location, T-123; foreground service, new), are in `docs/archive/closed-testing.md`.

- [x] **T-130** Voluntary trace export mechanism — explicit user action only, never automatic
      upload ⇠ T-125
      — Done 2026-08-16 as **D-069**, Settings → *Send a walk*: the masked trace, every stamp
      decision with the numbers that drove it, and the thresholds in force, handed to the same
      share sheet the souvenir uses. **No endpoint, no account, no identifier** — a test asserts
      the payload's exact key list, so a helpful new field fails the suite rather than a promise.
      Checkbox corrected 2026-08-17; the work shipped in `3257592`.
      — ⚠ It answers this task and OD-11, but it is **not** the beta-tuning input T-131 assumes:
      that wants traces from testers who do not yet exist, and the walks arrive unlinkable, so
      ten walks from one walker cannot be told from ten walkers.

---

## The old TASKS.md preamble (moved here 2026-12-15)

The stacked "Last updated / Previously" notes that used to open `TASKS.md`, kept as written.


Ordered implementation checklist with explicit dependencies.

**Document date:** 2026-08-06
**Last updated:** 2026-09-23 — **a release-readiness plan from the 2026-09-22 review (7/20) now
leads this file** (T-182–T-208), and T-122 is reopened.
**Previously 2026-08-17** — **the app is Proa (D-074)** and the UI speaks EN/PT/DE (T-160, T-160b). Also — **marketing planned (D-073): ASO on one free listing** (T-160–T-163), and ⚠ **D-071 partly reversed — stamps are a priority again** now D-072 makes them the revenue. Also — **OD-4 resolved (D-072): free on Play, 10 stamps + your first levada free, €4.99 unlocks the rest** (T-155–T-159). Also — the **Sensor Logger importer** (T-021), so a real walk becomes a
fixture and the app's own `cleanTrace` can be run against it; plus three checkboxes that were
stale — **T-107**, **T-108** and **T-130** all shipped on 2026-08-16 and were still unticked.
**Previously 2026-08-16** — a long session. **Content curated** (T-066a, 79 → 60 places, D-064);
**regions made real** (T-067, D-061/D-062) which found 46 places filed wrongly; **crediting
rewritten** — two detectors per stamp, coverage and time for levadas (T-068a, T-149, D-065/D-068),
the last from the first field walk (`docs/field-notes.md`); **the drawn trace cleaned** (T-150/T-151,
D-066/D-067); **the souvenir still shipped and verified on a device** (T-105d/T-107/T-108, D-063);
and **walk donation built** (D-069, answering OD-11). 500 tests.
**Last updated:** 2026-08-11 — T-105 split into **T-105a** (the souvenir *composition*, done,
D-042) and **T-105b** (the encoder, which needs a device); **T-117** the dependency network
audit done statically (`docs/dependency-audit.md`, D-043), adding **T-117b** for the on-device
half; **T-124** the privacy policy (D-044); **T-046** the battery exemption (D-045); **T-070**
the stamp artwork (D-046); **T-113**'s contrast half, which found three shipped failures;
**T-118** the Apple privacy manifest; **T-116**/**T-116a** the notification budget and the
island's name out of `app/`; **T-120**/**T-122** the store privacy answers; **T-113** closed by measuring every screen;
**T-139** the dark style tuned by contrast, and **T-140** wired to the map.
Previously 2026-08-10 — **v1 is
feature-complete in code.** That day closed T-034,
T-039/T-040 (D-033/D-034), T-049, T-056–T-059 (D-035/D-036), T-071–T-075, T-081, T-099–T-104
(D-039/D-040), T-114/T-121 and T-125/T-140/T-141, and added a web design workbench (D-038).
It also found that **erase-all had been silently broken since migration 2**.
Previously 2026-08-08 — v1 scope cut (D-032); tile schema (D-030); visual direction and
passport structure (D-026, D-027); activity gating (D-028); D-022 confirmed.

> **v1 = record → stamps by geofence → draw the trace → passport → souvenir.**
> Phases 1, 2, 3, 5, 6, 7. **Phase 4 is v2.** See D-032.
**Overall progress:** the whole v1 chain is written and **nothing has run on real hardware.**
What remains: T-105b (the souvenir *encoder* — its composition is now written), a short tail of
small items, verification that needs a device, and the curated content. See `HANDOFF.md`.

⚠ **Everything marked done below is verified by typecheck, bundle, 270 unit tests over the
pure logic, and — for the screens — measurement in a browser (D-038).** No fix has ever been
recorded, no permission dialog seen, no battery figure measured, and no map rendered on a GPU.
Real-device testing is mandatory for anything touching recording (CONTEXT §6.6) and is what
T-051–T-055 exist for.

Task IDs are stable — reference them in commits and never renumber. Dependencies are listed
as `⇠ T-xxx`. A task must not start until all its dependencies are done.

This list is kept current as work happens and as decisions change the plan — see the
maintenance protocol in [CONTEXT.md §9](../CONTEXT.md). A decision that changes the architecture
almost always changes tasks and dependencies here too.

Legend: `[x]` done · `[ ]` not started · `[~]` in progress · `[!]` blocked

---
