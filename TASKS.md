# Tasks

The open work: every task not yet done, under the section it was planned in. Finished tasks
move to [`docs/tasks-done.md`](docs/tasks-done.md), under the same headings; post-mortems on
them are in [`docs/task-notes.md`](docs/task-notes.md). Current state and order of work:
`HANDOFF.md`.

Task IDs are stable: reference them in commits and never renumber. Dependencies are written
`⇠ T-xxx`; a task does not start until they are done. When a task is ticked, move it whole
(its notes included) to the archive under its heading.

**Keep each entry short:** title, current state, what is left, in about ten lines. Working
notes past that go to `docs/task-history.md` under `### T-xxx` (grep only), and the entry
here says *History: `docs/task-history.md`*.

Legend: `[x]` done · `[ ]` not started · `[~]` in progress · `[!]` blocked

---

## ⚠⚠ CURRENT PRIORITY: the execution plan to exceed WalkNYC (2026-10-06)

**`docs/execution-plan-2026-10.md` is the order of work.** Target: strict score ≥ 15 / 20 (today
9.1, `docs/app-review-2026-10-06.md`). It supersedes the order below and the monetisation plan's
phases 6 and 7, without cancelling their tasks. Reserved IDs: **T-253 to T-271**. Phases: 1 fix
what users notice (T-253 replay start, T-254 jank, T-255 one voice, T-256 place card, T-257 icon);
2 prove the core (T-246, T-205, T-054, T-258, T-259); 3 home and depth (T-260, T-220, T-261, T-262,
T-201, T-263); 4 compliance and store (T-264 to T-269, T-123, T-160a); 5 verification (T-270,
T-239, T-207, T-271); 6 launch (T-137). Lead decisions to ask first: L1 voice, L2 battery
permission, L3 privacy contact.
**Decisions (2026-10-06):** L1 **tu** (D-098). L2 **keep the one-tap battery dialog**, as WalkNYC does
(D-045 amended; T-266 still quotes Google's text). L3 open: the lead asked for guidance.

- [~] **T-270** The smoke test passes the animated screens. **Passes on the P30 2026-10-07**, 12
      steps. It had fallen behind the app: since T-253 *Ver a tua viagem* opens the trip viewer, and
      the script still waited for the old film's *Concluído*. Now: the viewer, ▶ its timelapse,
      and back; **a collected stamp's trophy** and **the unlock sheet** (from Settings, never its
      buy button), both of which animate as long as they are open, so `uiautomator` cannot read
      them: opened from a control read behind them, checked by a hash of the screen below the
      status bar (`device.fingerprint`), closed with Back. At launch, a stamp pop-up over the map
      is closed with Back, pressed only while the screen cannot be read (on the map Back leaves the
      app). **Left:** the pop-up probe. The debug screen that could fake one exists only in
      development builds (T-189), and swapping the phone's database would risk the recording, so
      the probe is the next real stamp: run the script when the lead's ride earns one. No locked
      medal exists on the P30 yet (no set complete), so the medal sheet is covered by the same
      unlock sheet it opens.
- [~] **T-268** The Data safety form, redone. **Drafted 2026-10-07** in
      `docs/store-privacy-answers.md` (Play section), every answer with Google's own words quoted,
      read that day. Billing is not declared (Google exempts its own billing system when the app
      never sees the payment); collected: crash logs, diagnostics, device or other IDs, app
      interactions (the Maps SDK, per its disclosure updated 2026-10-05); privacy URL
      `https://bruma.lol/privacy`. Found along the way: **the policy did not say what the map
      sends**; now it names the phone's details, the internet address, crash reports, the anonymous
      counting number and how the map is moved (en, pt; doc and site regenerated), so form and
      policy agree. ✅ **Both calls decided 2026-10-07 (D-100):** shared No, deletion No. **Left:**
      the lead submits in Play Console; the packet capture (T-264) before that.
- [~] **T-258** An update must not stop the recorder. **Measured 2026-10-07 with EMUI's launch
      setting on manual** (as set 2026-09-24): recorder running, app in the background, `install -r`
      at 15:20:58. The process started for `UpdateNoticeReceiver` and Expo's `TaskService` handled
      `MY_PACKAGE_REPLACED`; a minute later there was **no foreground service and no location request**
      (the second blocker, T-173), and the notice was up: *"Abre o Bruma para continuar a registar"*,
      in the new name and *tu*. **Guidance built:** on Huawei and Honor (`launchManager.ts`, by
      `Platform.constants.Manufacturer`), first run's keep-running card and the Settings row name the
      path, read off the P30: *Definições, Aplicações, **Iniciação de aplicações*** (the T-210 note's
      "Iniciar aplicações" was wrong). A button straight to it is not possible: EMUI 12 refuses its
      `HSM_STARTUPAPP_MANAGER` action and both activities to other apps (tried from the shell).
      Seen on the P30: the Settings row. ✅ **On *automatic*** (the lead flipped it, 2026-10-07):
      `install -r` at 15:44:07; Android finished the `MY_PACKAGE_REPLACED` broadcast at 15:44:30
      **without starting the app**: a minute later no process, no recorder and **no notice**. So on
      EMUI's default an update stops recording silently, and the manual setting is what lets the
      notice through: the guidance is the fix, not a nicety. **Left:** the first-run card unseen on
      the phone (onboarding is behind us there); the day-after check (T-049) after an update.
- [ ] **T-288** **N15 (P1): GPS held at home after an install or restart.** **Built 2026-10-27**, three
      changes, pure ones in `motionWakePolicy.ts` and tested: (1) `launchProfile`: a launch keeps a
      moving profile only with a fix in the last 5 min, otherwise starts on stationary
      (`settleLaunchProfile`); (2) `decideStillCheck`: no position after the sensors said still, and
      nothing since said moving, counts as still after 5 min; (3) found on the P30 while checking:
      `readCurrentProfile`'s late database read overwrote a newer write, so the launch's drop was
      undone a second later and the recorder re-asserted on driving. The driving filter is unchanged.
      **On the P30 (read only, `install -r`):** 12:11 *driving to stationary: restart with no recent fix
      (last fix 1037 min ago)*, but driving re-asserted (the race); 12:17 *still by the motion sensors
      for 6 min, no position (indoors)*; after the race fix, at home: only the stationary request
      (5 min, balanced, 100 m). **Seen 27 Oct, 16:10, after a 38 km drive:** switching automatic on
      at home logged *driving -> stationary: restart with no recent fix (last fix 20 min ago)*, and
      the `install -r` of T-292 a minute later kept stationary; in the background no fine GPS for
      Bruma, recorder service in the foreground. ⚠ **Open:** a night at home off the cable.
      **9 Dec, from the data:** nights at home 5 to 8 Dec with automatic on: 0 or 1 fix, no wake,
      and the next morning's departure caught (5 Dec 10:24, 8 Dec 10:36), so the service lived
      through them. Whether the phone was off the cable is not in the database; the battery half
      stays the field log's *one night at home off the cable*.
- [ ] **T-302** **A8 of the fix plan: the buy button says what it buys** (the lead's Q2 b with Q2 c's
      offline line, D-097 amended): *Desbloquear o passaporte · 5,99 €* (was *Ver os meus
      carimbos · 5,99 €*), *Desbloquear o passaporte* before Google answers, *É preciso internet
      para comprar* in the sheet's offline state. Tested in three languages and every state.
      Seen on the emulator without a price (`tools/out/a8-unlock-sheet-emulator.png`): its lookup
      fails with `query-product` (no Play account), which counts as failed, not offline, rightly.
      **Open:** the offline line needs Play to answer with a network code
      (`billingOutcomes.ts`: `service-error` and others), and which code a phone with no network
      gets from the price lookup was never measured. Check on a Play install in airplane mode;
      if it is not one of those codes, the line never shows and needs the phone's own network
      state (a new native dependency, the lead's call). **On the P30 31 Oct** (cable install, online):
      *Desbloquear o passaporte*, no price, the lookup failing with `query-product` as on 19 Oct
      (Google sells only to the copy it signed).
- [ ] **T-331** **Short stamp names for the 11 cut on the band (draft for the lead, 1 Dec).** From
      the polish walk on the P30 (`tools/out/polish-walk-2026-12-01-*.png`, item 7). Two viewpoints
      fixed in code (`bandLabel` drops *Miradouro da* only when the name would be cut, tested).
      The other 11 need a chosen name: drafted in `docs/stamp-band-names-draft.md`, each checked with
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
- [ ] **T-358** **Trip totals in one tap (8 Dec, the lead: "Yes, go ahead"; D-116).** Asked over the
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
- [ ] **T-369** **TripVideo: the island turns under the mist (16 Dec, the lead approved the look).** Spec,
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
- [ ] **T-368** **The trip video recomposed: reverted (16 Dec). Superseded by T-369.** Two passes, a "travel film" (pushed, made on
      the P30) and a feed layout (contact sheets only), both rejected by the lead; every commit reverted, the
      video back to T-367 (b2beeca). The lead's reactions, not decisions: the island must be the biggest
      thing in every frame (about 90% of the width, measured on the island's body, not São Lourenço's spit);
      no cards over the map; no "of" counts; the orange route must lead. The frame is 9:16 and the island
      about 2:1, so at 90% width it still fills only a band: the lead's call on what gives (crop, turn, or
      follow the pen) is open. Work again only on the lead's word, contact sheet first.
- [ ] **T-367** **The trip video: a map with life in it, and motion that eases (15 Dec, the lead: "the map looks
      really bland... it should be something appealing to the eye"; "the video movement is still a bit choppy, you
      can easily tell it's AI").**
      Field build on the P30 (`bruma-field-t367j.apk`), not in Play. Look in `map/videoPalette.ts`
      (**Provisional**), satellite ground (Sentinel-2 cloudless, EOX), map revision 4. Traps found:
      a missing tile inside a raster pack hangs the WebView; stale same-revision copies; Gradle kept
      the old pack. **For the lead:** watch the three videos and judge the look.
      History: `docs/task-history.md`.
- [ ] **T-362** **The app's name on the trophy picture (9 Dec, the lead).** A small *BRUMA*
      closes the captured view in `TrophyCard.tsx`, from `APP_NAME`, set like the video's mark
      (capitals, spaced 3, 14 px, muted text at 70%), so a repost without the caption still says
      where it came from. ⚠ It shows on screen too, under the medal: view-shot photographs what is
      drawn, and showing it only while capturing would flash; **the lead kept it on screen, 9 Dec.**
      ⚠ The 70% is in the colour, not
      `opacity`, which the entrance animation owns. 1,406 tests, tsc clean. **On the P30 9 Dec
      11:52** as a field build of dc9e4e5 (backup `p30-2026-12-09-before-t362`, integrity ok): the
      PNG that Partilhar sends, pulled from the cache, ends in BRUMA under the medal
      (`tools/out/t362-trophy-picture-shared-p30.png`). Not in Play. **Left:** a store build.
- [ ] **T-363** **Polish: the stamp celebration and the opening splash (11 Dec, the lead).**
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
- [~] **T-373** **Three faults of the trip video, from the review of 22 Dec (B1, B2, B3).** Fixed in 6164a39,
      field build `bruma-field-6164a39-t373.apk` on the P30 since 22 Dec 10:15 (backup
      `backups/p30-2026-12-22-before-t373`, integrity ok). (B1) the days are the viewer's own count, a required
      field of the job: the whole trip's preview says 26 dias at the opening and on the last card, as the viewer
      and the passport do; a day's file says 1 dia. (B2) a day whose road the masks took whole says so
      (`share.refusal.ends.day`), seen on 1 Dec; nothing recorded keeps its message, by test only. (B3)
      `keepScreenOn` follows the export: on the P30 the flag is set while saving and gone after a save, a cancel
      and leaving the screen midway; the failure path shares the same line and was not provoked. A locked
      screen during an export is still untested. 1,472 tests. **Left:** a store build (version 22), the lead's word.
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
- [ ] **T-382** **A calmer passport page (28 Dec, the lead: "Write the task"; not built).** Picture:
      `tools/out/passport-declutter-sketch.png`, drawn over P30 captures of 1.0.5; its map and island are
      placeholders. **Passport:** (1) the five-piece bar goes (the rows repeat its counts); (2) *Ver tudo*
      becomes an arrow, the whole row title opens the category, in normal letters; (3) less air in the stamp
      cards, same stamp size, and at the top; (4) the founder stamp is the first medal in the shelf, no card of
      its own, its full sentence on tap; (5) short dates on medals (*22 nov 2026*); (6) *Último carimbo*,
      *Viagens* and *Terminar viagem* leave the page, which ends at Porto Santo. **Trip viewer:** *Dia 26 de 26*
      gets an arrow and opens a sheet: the trips (`listedTrips`, short dates, a tick on the one shown), then
      *Terminar viagem* in `bad` red, only while a trip is open, same confirmation.
      ⚠ **Watch:** the row title keeps 60 dp to tap (D-015); `CategoryRow` is shared with `MedalSetSheet`; the
      open grid still needs its way to close (*Ver menos* today); *Viagem* shows only when the trip on show can
      be watched (`canWatch`), so with nothing to play it must open the last trip that has something, or older
      trips are unreachable; the viewer must cope with its trip ending under it.
      **Reverses:** the bar (T-325) and its labels (6 Dec), the *Viagens* section (T-261), where *Terminar
      viagem* sits (D-088, T-204): record that as a decision when it is built. **Not drawn:** the unlock banner
      and the "did you walk it?" card, both above *Miradouros*; the opened category; the open island.

- [~] **T-381** **An ended trip's roads are finished before anyone reads them (28 Dec, the lead: "Fix both").**
      The first shared totals (26 Dec, 1.0.2) said 19 stamps and 8.9 km. Stored chains stop where the map last
      matched, and two readers took them for the whole trip: the totals question, asked while the map was still
      matching, and `earlierChains`, which left an ended trip's last stretch dark once a new trip began. Both now
      go through `finishTripRoads` (`roadNetwork.ts`): it matches what is missing, once, and marks the trip by a
      resume point past its last fix, so no migration. `endedTripRoads.test.ts` runs the real code with only the
      database stubbed. ⚠ Not proved to be what that user had: a recorder gap would look the same, so leave
      that report out of averages. ⚠ Seen, not changed: the open trip's map resumes with a minute of context, so
      a copied speed first seen earlier (`staleSpeed.ts`) can pass as measured. **Left:** the P30, a store build.
- [~] **T-380** **Version 22 (1.0.5) for the Play Store (24 Dec, the lead: "Build version 22").** Version 21 plus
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
- [~] **T-379** **The island twitched in the video's last seconds (23 Dec, the lead: "it looks like it is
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
- [~] **T-377** **A day's road higher and closer, seen from the side that shows it; a calmer last card (23 Dec,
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
- [~] **T-376** **The phone's three buttons covered the walk button (22 Dec, the lead, on a Xiaomi).** The app
      draws edge to edge and every foot was a fixed 24 to 40 dp, enough for the gesture line, not for a 48 dp
      button bar. `bottomClearance` takes the larger of the design and the bar plus 8 dp, the bar read from
      `react-native-safe-area-context` (new, no network code). Map, trip viewer, video, passport and medal
      cards, settings, unlock sheet and first run; a test refuses a fixed foot. Emulator, Android 14: three
      buttons clear by 8 dp, the gesture line pixel for pixel as before, and it follows the setting live.
      Not opened there: video, unlock, medal and place cards, first run. ⚠ Google's logo is still under the bar, faint.
      **Left:** the Xiaomi itself, and version 22 (needs a prebuild or autolinking: a native module is new).
- [~] **T-375** **The video saves on weaker phones, and a film gives back its day (22 Dec, the lead: "Build
      both").** (1) `encoderLadder.js`: 1080p at 60, 1080p at 30, 720p at 30, each proved by encoding a frame
      before the save; none left says so instead of "try again". It used to ask for 60 only. (2) Closing a
      film opens the viewer on the day it was played from (`openingDay(days, leftOn)`), not the last.
      1,482 tests. **On the P30 22 Dec**, its encoder made to refuse what a weaker phone would (DevTools on
      the field build): 15 Dec at 30 in 11.4 s, at 720p in 9.4 s, at 60 in 18.7 s as before; all 15.0 s long.
      ⚠ **No weaker phone has been tried.** Backup `backups/p30-2026-12-22-before-t375`. **Left:** version 22.
- [~] **T-374** **A closer camera for a day's video (22 Dec, the lead, shown the sheet: "Build it").** D-119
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
- [ ] **T-365** **SUPERSEDED by T-371, do not upload (21 Dec: it has T-370's stuck video).** **Version 20 (1.0.3) for the Play Store (11 Dec, the lead: "Build the version 20 AAB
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
- [ ] **T-364** **Still laggy, and the stamp page must not scroll (11 Dec, the lead).**
      Lag and a stamp page that must not scroll (11 Dec): page fits unscaled, splash and celebration
      on native drivers; next stamp made smaller. Field build on the P30, not in Play. The lag the
      lead feels was not in the frame counts.
      History: `docs/task-history.md`.
- [ ] **T-361** **The trophy's Partilhar back on (9 Dec, the lead: "turn the picture share back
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
- [ ] **T-359** **A shared trip carries a link to get the app (9 Dec, item 12 of
      `marketing/archive/downloads-plan-2026-12-09.md`).**
      Shares carry *Feito com o Bruma: https://bruma.lol*, live in version 19. Only the video share
      is reachable (the picture is hidden, T-327). **Left:** see the caption in WhatsApp on a phone
      that has it.
      History: `docs/task-history.md`.
- [ ] **T-356** **Lit pieces touching nothing: the matcher's hops drawn (8 Dec, the lead: "Yes,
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
- [ ] **T-355** **Lit roads as map tiles painted on the phone (7 Dec, the lead: "continue
      researching other ways to draw the roads", then "build it").**
      Lit roads painted as tiles on the phone (`LitTiles` in the expo-maps patch): 55 to 56 fps on
      zoom runs, no stall. Lone pieces come from the matcher (gaps past `MAX_BRIDGE_S`), not the
      tiles. Not in Play.
      History: `docs/task-history.md`.
- [ ] **T-351** **Lit roads: tunnels dashed again, and a white edge (7 Dec, the lead: "build it").**
      Tunnels dashed and a white edge: built, cost too many fps, **unwired 7 Dec** (the lead: "put
      it back"). Pieces kept and tested. Next attempt must come with its fps; idea: a per-line zoom
      floor in the expo-maps patch.
      History: `docs/task-history.md`.
- [ ] **T-333** **Turn on R8 for release builds. ⚠ Play's deadline: February 2027 (seen 3 Dec).**
      R8 on since vc17 (in `app.json`, two keep rules); Play reads DEX *Alta*, obfuscation 90%. Live
      since 5 Dec. **Left:** a week of clean crash reports (*Falhas e ANRs*), then close.
      History: `docs/task-history.md`.
- [ ] **T-326** **Ask for a Play Store rating, rarely (the lead, 23 Nov: "reviews are important,
      can't be an annoying pop-up").** Built under D-111 (Accepted 23 Nov): Google's own in-app review
      sheet (`expo-store-review`), asked for only as a free stamp's celebration closes, from the
      third stamp, three days after install, 120 days apart, three times in the app's life, never
      in a beta, beside the unlock offer, or with another sheet due. A *Rate Bruma* row in Settings
      opens the store page; after it the app never asks again. Rules in `review/reviewAsk.ts`
      (tested), Play call in `reviewPrompt.ts`. **Not seen working:** the sheet appears only for a
      copy installed from Play (internal testing or production), so it is unseen until a store
      update; a sideloaded build resolves silently. **On the P30 23 Nov** (field build, backup
      `p30-2026-11-23-before-t326`): the row opens Play on Bruma's page and the history row is
      stored. ⚠ `market://` opened Huawei's chooser (AppGallery or Play), so the row uses the
      `https://play.google.com` link, which resolves to Play directly. Left: see the sheet once
      from an internal-test install.
      **7 Dec, the lead: from the second stamp** (`minStamps` 2). At 3 the unlock offer took the
      third stamp, so the first ask fell on the fourth. Not in version 18; ships in 19.
      **9 Dec:** version 19 is live, so `minStamps` 2 is in Play. Open: Google's rating sheet, which
      shows only on a Play-signed install, has never been seen.
- [ ] **T-321** **A slow departure on a stale *still* drops driving to walking (23 Nov trip).**
      A stale *still* label dropped driving to walking on a slow departure. Narrow rule built
      (replay fixture `departure-stale-still-2026-11-23`). **Left:** see the rule fire on a real
      departure; a replay on 9 Dec found none.
      History: `docs/task-history.md`.
- [ ] **T-320** **A first-run tutorial with a selling point (idea, 23 Nov).**
      First-run tour built (D-113, `onboarding/tourModel.ts`) and seen on the P30. **Left for the
      lead:** the welcome card after it repeats stamps and roads.
      History: `docs/task-history.md`.
- [ ] **T-319** **A more visual unlock sheet (23 Nov, sketches).** The lead: today's sheet has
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
- [ ] **T-318** **Launch price €2.99 (D-110, 23 Nov).** The lead sets `passport_madeira` to €2.99
      in Play Console (Monetise, Products, In-app products; base price, then let Play convert the
      other currencies) before launch. **On 2027-03-01** (launch price runs to 28 Feb, a week past the founder
      window), set it back to €5.99. ✅ Console price lowered by the lead, 23 Nov. Listing and site text say *launch price*, never "50% off".
      — ✅ **In-app line built 23 Nov** (D-110 amended): `unlockSheet.ts` `launchPrice`, over the
      buy button while the founder window is open, three languages, 4 tests. Needs the next build;
      not yet seen on a phone (Hermes date formatting included). The line goes live with that
      build whether or not the console price was lowered: lower it first.
      — ✅ **On the P30 23 Nov, 12:13** (field build, `install -r`, backup
      `p30-2026-11-23-before-t318`): *Preço de lançamento até 28 de fevereiro. Depois, o dobro.*
      over *Desbloquear o passaporte · 2,99 €* (the console price, live). Two changes from the same
      look: the card had outgrown the P30 in Portuguese and was clipped at both ends, so the sheet
      now scrolls; and **Restore is off the sheet** (the lead: it is in Settings, which opens the
      sheet with `startWithRestore`). Pending now shows only *Agora não*; Google's confirmation
      still unlocks it.
      — ✅ **A close X, top right (the lead, 23 Nov, 12:20 on the P30):** the same action as
      *Agora não*, 40 dp drawn, 60 dp to the finger, said *Fechar*. Tapped on the P30: back to
      the passport.
- [ ] **T-313** **A driven road left dark by a GPS bad patch (21 Nov, Poiso to above Parque
      Ecológico, 1.8 km).**
      Driven road left dark by a GPS gap: `corridorBetween` joins (MATCHER_VERSION 7), on the P30
      since 9 Dec, all chains rematched. **Left:** see it on a drive. Not in Play.
      History: `docs/task-history.md`.
- [ ] **T-314** **When should a trip end?**
      When a trip ends: silence never ends a trip (B, 22 Nov); C (everything adding up across trips)
      built as recommended and on the P30 since 9 Dec. **Left:** a phone with two real trips.
      History: `docs/task-history.md`.
- [ ] **T-310** **Version 13 for the testers.** **Built 2026-11-02** from the commit that sets
      versionCode 13 (`Madeira-fieldwork/apks/bruma-0.1.0-vc13.aab`, SHA-256 `2b31e89c…87b6`):
      store build (not beta), upload key (SHA-1 `87:5F:7F:…:47:61`), `debuggable` false, four ABIs,
      T-309 in the bundle. Its JavaScript is byte-identical to the x86_64 APK's and the P30's field
      build's. `smoke-release.mjs --internal` **passes on the P30** (field build vc13, `install -r`,
      backup `p30-2026-11-02-before-vc13-smoke`; recorder stationary after). Not on the emulator:
      another session's probe held it. Replaces 12, which was never uploaded (or is superseded).
      **Open:** the lead uploads it to the closed track (`docs/closed-testing.md` §3).
- [ ] **T-298** **Version 12 for the testers, A1 of the fix plan.** **Built 2026-10-31** from
      `b84d14e` (`Madeira-fieldwork/apks/bruma-0.1.0-vc12.aab`, SHA-256 `c33f1f8f…a800`): store build
      (not beta), upload key (SHA-1 `87:5F:7F:…:47:61`), versionCode 12, `debuggable` false on the
      matching x86_64 APK, whose JavaScript is byte-identical to the AAB's. 1,244 tests.
      `smoke-release.mjs --internal` **passes on the emulator** (not on the P30: its data and field
      build stay as they are). The first run of it **failed** at *Privacy, and back*, with no crash:
      the emulator's 64 dp status bar (hole-punch camera) covered the top half of `BackBar`'s arrow,
      fixed 32 dp from the top, so a tap at its centre went to Android. Fixed in the same commit the
      passport's way (`StatusBar.currentHeight`); version 11 has the fault. The all-refused first
      run seen (T-297). **Open:** the lead uploads it to the closed track (B4); then close this.
- [ ] **T-294** **A leftover batch and a frozen still check** (field log, 30 Oct). Built 2026-10-30
      at the desk, 1,217 tests. (1) Out of stationary, `decideProfile` keeps the profile when the
      newest fix is over 5 min old by the wall clock (`LEFTOVER_FIX_MS`): the moving profile's last
      batch, delivered after a relaunch dropped it, had raised the P30 to *driving* at home twice
      (16:15 parked on floor -3, 19:25 at home), and fine GPS stayed on. On Android the stationary
      profile delivers every fix at once, so a fresh move is never that old. (2) `decideStillCheck`
      stays when the verdict comes over 10 min after the wake (`STILL_CHECK_LATE_MS`): a 5 min timer
      frozen with the process ended 91 min later and slept a walk. ⚠ Open until seen on the P30:
      after a drive home, a relaunch stays stationary (diary: *a leftover batch*).
      **31 Oct:** (2) never ran: the frozen timer did not fire at all without a relaunch (T-286).
      **9 Dec:** no *leftover batch* line in the diary since it was built; not seen yet.
      **9 Dec replay** (backup `p30-2026-12-09-before-t362`): 10 stationary batches since 30 Oct had
      a newest fix over 5 min old. Only 31 Oct 19:50 and 21:26 (both right after a relaunch) would
      have raised without the rule, and the phone raised to walking on both a second later anyway,
      by the motion label at launch. The 8 since 21 Nov stay stationary with or without the rule
      (too little history). So still not seen doing its job; (2) is moot since the alarms (T-295).
- [~] **T-279** *Ver a tua viagem*, the photo clean and the film smooth (the lead, 2026-10-19: the
      *Ver a tua viagem*: photo done and seen; film rebuilt (smoothed camera, tunnels joined by
      `joinThroughTunnels`, **Provisional**), P30 54 fps day, 46 whole trip. **Left:** the lead
      watches the film.
      History: `docs/task-history.md`.
- [~] **T-277** The offer from the first day (D-105). **Built 2026-10-10, workbench only.** The
      passport card shows until the passport is bought and counts the free five down over three
      places in colour; the 3rd and 5th stamp pop-ups offer the unlock (`offerWithStamp`); the
      sheet with nothing waiting shows three random places (`showcase`). All three drawn in the
      workbench (the 3rd and 5th pop-ups are screens of their own). **Left:** the same on a phone.
- [~] **T-256** The place card. **Done 2026-10-07:** the municipality sits under the name in the
      stamp's column (review F2: "Santana" alone under the stamp), and is left out when it only
      repeats the name ("Porto Moniz" in "Porto Moniz", seen on the P30); tested. **Not done, on
      purpose:** the plan's Directions button contradicts **D-055** (the lead removed it: "we aren't
      a navigator"); the decision wins until the lead says otherwise. The distance shows only when
      near, by the 2026-09-25 rule. **Colour (2026-10-07):** the lead found the white sheet over the
      dark album "looks off"; it now matches its ground, dark over the passport (`tone="dark"`, album
      colours), white over the map. **Directions:** the lead clarified they meant "show where it is",
      which *Ver no mapa* does, the whole course for a levada (checked on the P30, Levada do Furado).
- [~] **T-264** Inventory. **Done 2026-10-07** at the top of `docs/store-privacy-answers.md`: every
      permission with what adds it (from the APK and the manifest merger report) and why; every
      table on the phone; everything that leaves it, with evidence; the August banner replaced.
      **Left:** the packet capture over a launch, a map pan and the purchase sheet (T-117b).
      **Checked without a capture app, 2026-10-09:** the kernel's socket tables
      (`/proc/net/tcp{,6}`, `udp{,6}`) sampled about every 0.5 s while the smoke test drove every
      screen (launch, map, Settings, unlock sheet, passport, card, viewer, timelapse, trophy), kept
      for Bruma's uid (10242). **One remote address only: 142.251.142.142:443**, owner **Google LLC**
      (ARIN NET-142-250-0-0-1; reverse name `…1e100.net`). ⚠ **What this cannot see:** a connection
      shorter than the sampling gap; anything Play services or the Play Store opens on the app's
      behalf under their own uid (the purchase itself goes through the Play Store); and contents,
      which are encrypted. It agrees with the Data safety answers; a full capture (PCAPdroid on the
      P30) would close those three gaps.

## Release readiness — the plan from the 2026-09-22 review (order superseded 2026-10-06)

**Added 2026-09-23, approved by the project lead.** Source: `docs/app-review-2026-09-22.md` —
**7/20, not an MVP, not publishable.** Finding IDs (P0-1…P2-10) refer to that document. The
review was checked against source before this was written. Three of its claims were corrected:
**P2-4 was already fixed** by `e1d0b8c`, after the build it reviewed. **"Enviar um registo" is not
a debug export**: it is D-069's walk donation (T-130), a deliberate feature, and it is not gated
here. **"22% blank maps" is 2 launches of 9**, which has a 95% interval of about 6–55%. One bug it
missed is **T-195**.

**How every task below is done.** A task counts as done when it has: (a) the change, (b) a test
that fails if the change is reverted, (c) evidence on the P30 (`uiautomator dump`, `dumpsys` or
`sqlite3`) for anything a user can see, and (d) the docs updated in the same commit. The check
that would have caught a problem comes before its fix (T-190).

**Parked until Gate R1** (not cancelled): T-158 artwork (already deferred by the project lead),
T-164 import, T-105b video, T-168–T-170 trace work, and new content.

### Decisions only the project lead can make (tier 3)

Nothing that depends on one of these starts until it is made. Each becomes a D-entry once decided.

- [~] **T-214** **A quiet progress line on the home map (D-090)**, after the second review's N1.
      ✅ **Code 2026-09-24:** `progress/homeProgress.ts` (4 tests), the strip in `PrimaryOverlay`,
      `map.progress` in three languages, `mapChrome.muted`/`track` held by `contrast.test.ts`, and the
      camera padding grown by the strip's exported height. Measured in the workbench: 44 dp, 8 dp
      from the stamp row and from the walk button, and a fill of 5 px of 324 at 3/180.
      ⚠ **Not yet judged by eye on the phone.** Subtle enough? Readable on the light map outdoors?

### ⚠⚠ 2026-09-27: the map lights roads, not GPS positions (D-093)

- [ ] **T-246** ⚠ **The field outing that tunes D-093** ⇠ T-245 ⚠ **the project lead, outdoors**
      The outing that tunes D-093: automatic recording with the app closed passed (motion wake,
      about 90 to 98% within 10 m). **Left:** the street-zoom walk to tune `mapMatch.ts` and
      `motionGate.ts` thresholds (all *NOT TUNED*) and the start latency from the door. The lead,
      outdoors.
      History: `docs/task-history.md`.
- [ ] **T-248** **The step counter for canopy gaps** ⇠ T-246 — same permission (D-094); reading
      Android's cumulative `TYPE_STEP_COUNTER` across suspended batches needs native work. Worth it
      only if the outing shows levada stretches with no fixes.

### The monetisation build (`docs/monetization-execution-plan.md`, D-089, D-091)

Tasks T-232 to T-239 and T-156a to T-156e, added here as each starts. The plan's §1.3 is this
section's definition of done.

- [~] **T-156b** ✅ **Code and tests 2026-10-04; not yet run on a phone.** **The store adapter**
      Store adapter (`expo-iap` 5.8.2, `storeBilling.ts`, product `passport_madeira`). Code and
      tests done; real purchase still open (see T-156d).
      History: `docs/task-history.md`.
- [~] **T-156d** ✅ **Code, tests and workbench 2026-10-04.** ⚠ **Waiting on OQ-8**
      Unlock sheet built (`unlockSheet.ts`, `UnlockSheetView.tsx`), seen on the P30, in *tu*.
      **Left:** a purchase that reaches Google's payment sheet (attempts gave `item-unavailable`:
      sideloaded app, two Google accounts).
      History: `docs/task-history.md`.
- [~] **T-156 verification (plan §6)** **The first real purchase, 2026-10-05 08:30 UTC, on the P30.**
      Version code 2 on internal testing; the P30 moved to the **Play install** (uninstall, install
      through the tester link, trip back with *Restaurar cópia*; passport 2 of 80 after). Opened from
      Settings, *Desbloquear o passaporte*. Google's sheet first asked the EU withdrawal waiver
      (*Reveja e aceite*, accepted by the project lead), then showed **the project lead's real
      Mastercard**: the account was in the internal testing list but **not in License testing**,
      and joining the first is not the second. The project lead stopped it there. After they added
      the Play Store's active account to License testing: *Cartão de teste, aprova sempre* and *"Esta
      é uma encomenda de teste"*; they tapped buy. **V2 ✅:** the sheet read *O teu passaporte está
      desbloqueado*, Settings switched to *O passaporte está desbloqueado* with only *Recuperar
      compra*, and Play Console lists order `GPA.3359-8950-2717-73315`, *Teste: The Madeira
      Passport*, **Processado**. **Not visible:** the app's own diary, because a Play install is not
      debuggable. **V3 ✅ (indirect):** at 08:41 UTC, ten minutes later, the order still reads
      *Processado*, not refunded; license-test purchases left unacknowledged are refunded within
      minutes, so the acknowledgement went through. The app's own diary line was not seen.
      **Open:** the relaunch check (blocked by the downgrade prompt until "Permitir sempre" is granted on this new
      install), and V4 to V10.
- [~] **T-249** **D-097: the paywall, its reminders and the new-stamp pop-up, redesigned**
      Paywall, reminders (R1, R2) and new-stamp pop-up built (D-097), on the P30 field build since 5
      Oct. `uiautomator` cannot read never-ending animations, so taps go by position. **Left:** R1,
      R2 and E3 need probes to be seen on the P30 (nothing is locked at 2 stamps).
      History: `docs/task-history.md`.
- [~] **T-251** **A collected stamp's card should feel like a trophy**
      The collected stamp as a trophy (`ui/TrophyCard.tsx`) built and on the P30. **Left:**
      *Partilhar* not tried on a phone (the share picture is hidden since T-327).
      History: `docs/task-history.md`.
- [ ] **T-237** ⏸ **Tilt, set aside 2026-10-06.** Built and removed the same day. If it returns:
      expo-sensors registers at `SENSOR_DELAY_FASTEST` below Android 12 (seen: 500 Hz on the P30,
      `dumpsys sensorservice` *samplingPeriod=2000us*) and `SENSOR_DELAY_NORMAL` (about 5 Hz) from 12,
      whatever `setUpdateInterval` asks; `SensorSubscription.kt` needs a patch and `expo-sensors` a
      `buildFromSource` entry first.

### The second review's findings, as tasks (`docs/app-review-2026-09-24.md`, 6.7/20)

**Added 2026-09-24, from the plan the project lead approved.** N-numbers are the review's. Their
answers: N1 is T-214; the trip history is the replay (N2), offered without a stamp; the place
card keeps *Show on map* and gets no hand-off (D-055 stands) and no photo; one control language
and a quieter *Terminar viagem*. Checked against source first: **two review claims are wrong.**
*Terminar viagem* was already tinted text, not a filled button (N7); and N4 was not one control
but eight (below). N9 is T-197's; N11 is T-222.

- [~] **T-216** **The privacy policy says only what is true (N6).** ✅ **Text 2026-09-24**, EN and PT,
      version `2026-09-24`, `docs/privacy-policy.md` regenerated. N6's three: "fica tudo" (twice)
      and "absolutamente nada" gone; Google "não vê a sua viagem" is now *the app never sends it*,
      and the policy names the phone's location service as Google's. Plus four stale claims the
      review missed: "two notifications, ever", "sharing is the one time your trip leaves" (the
      D-069 walk report can reach us, and now says so), a map "left out of the backup" that
      D-057 deleted, and a "video" that is not built. Each retired phrase fails
      `privacyPolicy.test.ts`. `marketing/archive/marketing-plan.md` quoted the old wording and follows it.
      ⚠ **Open:** controller and contact wait on T-187; the Portuguese wants the project lead's
      eye (T-160b); the walk report may change the Data Safety answer (T-122's "shared or not").
- [~] **T-217** **The replay without a stamp (N2).** ✅ Code: *Watch* whenever the trip on show has
      a line's worth of fixes (`composition.mayHaveAFilm`, held to `composeSouvenir`); at zero the
      film ends on its dates, not "0 / 80". ⚠ Still nobody has seen the replay move (OD-12).
- [~] **T-218** **The place card shows the stamp (N3): option B, white (2026-09-25).** The project
      lead chose B from `tools/out/screen-options.html`: *"I want the user to look closer to the
      stamp."* White, the stamp beside the name, a status line (*Ainda por visitar* / *Visitou a
      20 de setembro*), the why-go line when T-201 fills it. The dark album card built first was
      removed with its palette prop. Dates follow the app's language (`DATE_LOCALES`).
- [~] **T-219** **A passport row shows part of the next stamp (N10).** On a 360 dp phone the
      fourth sticker began exactly at the card's edge. ✅ `passport/stripLayout.ts`: 96 where the
      cut reads, 84 on the P30, measured from the strip itself. Workbench: 44% of the fourth.
- [~] **T-221** **Licences: what ships, JavaScript and native (N5).** ✅ Code 2026-09-25. Worse than
      the review said in both directions: of 119 listed, **77 never ship** (`@babel/core`,
      `typescript`, `react-dom`), and **15 that ship were missing** (`@babel/runtime`, `scheduler`,
      `promise`). Now `tools/build-licences.mjs` reads the release bundle's source map and, through
      `tools/gradle/licences.init.gradle` (passed on the command line, the app's build unchanged),
      each Android module's own POM: **286 packages, 37 JavaScript, 244 Android, 5 both**, every
      licence named by its POM, none guessed (only 34 of 237 POMs were in the local cache, so a
      rule table was rejected). One shared copy of the Apache text. `licences.test.ts` holds the
      lock-file hash, no build-only package, the Android half present. ⚠ Not yet seen on the phone.
- [~] **T-222** **Every screen of a release build opened before it reaches a phone (N11).**
      ✅ Written 2026-09-25: `node tools/smoke-release.mjs` taps through map, Settings, Privacy,
      Licences, passport, a stamp's card and the replay, with the app's own labels in the phone's
      language, and fails on a crash, a restarted process or a screen that never appears. Never
      presses anything that changes data. Reads the language radios' `checked` (T-215's evidence).
      Pure half `tools/lib/uiTree.mjs`, 4 tests (`node --test tools/lib/uiTree.test.mjs`), one of
      which caught its own first crash reader blaming this app for another's crash.
      ✅ **Run on the P30 2026-09-25: passes** (see the evidence note above Stage 1).

### Stage 1 — Release hygiene (desk work, small items, done in parallel)

- [ ] **T-188** **A real launcher icon, adaptive icon, splash and notification icon** ⇠ T-186, T-187 (trademark search first) — D-086. A pure module plus a second renderer, like the stamps —
      P0-1. Replaces Expo's template. Verified by eye on the P30's home screen and status bar;
      one screenshot is justified here.
- [~] **T-190** ✅ **Code done 2026-09-23. Seen on the P30 (pt-PT) the same day:** the place card reads
      *MIRADOURO · Pico do Areeiro · Santana · A 13 km, em linha reta*; every passport label is
      Portuguese and each stamp is read once (P2-4). ⚠ **Not yet seen, because they need a stamp or
      a trip end:** the share image, the refusal alerts, the confirmation prompt, the reveal. The new gate reads every
      string literal in every `.ts`/`.tsx`, and a second test forbids any screen from rendering a
      diary `reason`. **It found more than the review did:** the stamp confirmation prompt
      (English, *and* it repeated its own last clause), the share sheet's title, every share or
      donate failure alert (it showed the English `reason`), the walk-report description, *"and N
      more"* on the share card, and **the reveal notification's title and body** — D-012's best
      moment, English on every phone. Distances now use a decimal comma in pt/de. ⚠ Single English
      words are the gate's own blind spot (documented in the test). 717 tests.
      — *Original task:* **Close the `{}` blind spot in `i18nCoverage.test.ts`, then fix every English
      leak** — P1-4, P1-5. The leaks: `placeCard.ts` `CATEGORY_LABELS` / `STRAIGHT_LINE_NOTE`,
      `PlaceCardView.tsx` *"· Collected"* / *"away,"*, and `shareCard.ts` *"places collected"*. Pure
      modules take a `Language` parameter. Do the gate first and watch it fail on these leaks.
      Done when a `pt-PT` dump of the place card, share card and passport has no English. That
      dump also confirms P2-4 (fixed in `e1d0b8c`).
- [~] **T-192** ✅ **Code done 2026-09-23. Seen on the P30: Share is disabled at 0 / 80.** ⚠ The file name
      cannot be seen until there is a stamp to share. ⚠ view-shot's `fileName` option
      still appends digits (`File.createTempFile`), so the capture is *moved* to
      `<APP_NAME>-YYYY-MM-DD.png` in the cache; a failed move falls back to the old name, logged.
      Share is disabled at 0 stamps, with a screen-reader hint saying why.
      **Share: a proper file name, and nothing to share at zero** — P1-5.
      `captureRef`'s `fileName` option (view-shot 5.1.0 supports it) → `Proa-<date>.png`. Share
      is disabled until the first stamp.
- [~] **T-194** ✅ **Done 2026-09-23; seen on the P30:** `dumpsys package` lists **12** requested
      permissions: location ×3, foreground service ×2, internet, network state, notifications,
      boot, wake lock, vibrate, and AndroidX's own receiver permission. Push, the install referrer
      and all **20** ShortcutBadger entries (the review counted 17) are gone. Only the
      *permissions* are stripped; the libraries stay, so nothing can fail on a missing class.
      `releasePermissions.test.ts` pins both directions: what must go, and what must never go.
      ⚠ A D-011 notification has not fired on this build yet. Local notifications do not use FCM, so
      none should be affected, but that is reasoning, not observation. **Trim the release manifest** ⇠ T-117c. Settle T-117c (FCM only for local
      notifications), then strip the 17 launcher-badge permissions if the badge is not used.
      Re-read `dumpsys package` on the P30 to confirm.

### Stage 2 — Correctness and stability

- [~] **T-195** ⚠ **A trip cannot end once recording resumes after a silence** — found 2026-09-23
      while checking the review. ✅ **Confirmed in the P30's own database** (`p30-2026-09-22d`): trip 30
      holds a **24.9-day gap** (28 Aug 13:21 → 22 Sep 10:19), and the launch check lost the race:
      `app_launch` and the first batch were logged in the same second, the batch first.
      ✅ **Fixed in code 2026-09-23:** `recordingAdmission.tripHasLapsed` (pure, same threshold and `>=`
      as `detectTripEnd`), called by `recordingSink.closeLapsedTrip` on **both** write paths before a
      trip is chosen. 6 tests; the guard was checked by removing the call. ⚠ **Not yet on the device.**
      ⚠ **Corrected the same day:** installing it will **not** end trip 30. The gap is already
      inside that trip and its latest fix is recent, so the rule has nothing to act on. It prevents
      the next gap, not the last one. Seeing it fire on a phone needs a real ≥3-day silence;
      moving the phone's clock is a system setting and not ours to change. Until then the proof is
      the tests built on trip 30's real shape.
      — *Original note:*
      - `recordingSink` appends to any open trip (`getOrCreateActiveTrip`).
      - `checkTripEnd` measures silence from the trip's latest fix.
      - When T-174 restarted the P30's recorder on 22 Sep, the first new fix cut a 25-day silence
        to zero, so `INACTIVITY_END_MS` could never fire. **This is why trip 30 is open**, and it
        is a bug, separate from T-185.
      - **First, a failing test** replaying trip 30's shape. Then close the stale trip at its last
        fix before the gap, and open a new one.
      - ⚠ Decide whether a trip closed this late still gets its reveal (D-011).
- [~] **T-177** (above, Phase 3) — **the plan for it:**
      1. Run a launch loop on the P30 of 50 or more force-stop / install / reboot starts, logging
         the signature. That gives a real rate.
      2. Read how `expo-maps` mounts its view.
      3. **Accept a fix only after 60 clean launches in a row** (upper bound under about 5%).
      4. If the cause is upstream, a remount watchdog is acceptable, but call it a workaround.
- [~] **T-259** The blank map at startup, proven or reopened (execution plan, Phase 2). **Probe in
      2026-10-08:** the diary had no record of whether the map drew, so nothing could be counted.
      Now every opening of the map screen logs `map: drawn N ms after the screen opened`, or `map:
      not drawn 20000 ms after the screen opened` (`MAP_DRAWN_WAIT_MS`). First reading on the P30:
      drawn in 3034 ms. ⚠ **Fixed 2026-10-09:** it timed from the screen's mount, so an app put
      away before its map drew logged "not drawn" and then "drawn 347028 ms"; now only time in front
      counts (checked: home 3 s after launch, 30 s away, then "drawn 693 ms after the screen came to
      the front", no false line). **Count 2026-10-10:** 38 openings since the fix, all drawn, median
      1.5 s, slowest 4.0 s, none blank; most were smoke runs, not the lead's own use. ⚠ **What it
      cannot see:** a map that blanks on a return to the front. Google's load event fires once per
      mount, and a phone woken with Bruma on top (P30, 10 Oct, same process all night) logs nothing.
      T-177 is about startup, so that limit stays written down rather than probed. ⚠ **Fixed again
      2026-10-19 (review N1):** since the map stays mounted under the passport (18 Oct), a map
      mounted again under it on the way back from the trip viewer was timed while hidden: 104
      false *not drawn* on 18 and 19 Oct. Now only time with the map in front counts (`active`).
      Checked with the smoke test, the sequence that reproduced it: *not drawn 20000* then *drawn
      20648 ms* before, *drawn 229 ms* after. **The count restarts from 2026-10-19 21:23.** **Left:** read the count after several days of the lead's trip; T-177 closes
      on none blank, or reopens with the evidence.
- [ ] **T-196** **The location task fires before React is up** — split out of T-177.
      — **Read from source 2026-09-23 (expo-task-manager 57.0.9, `TaskService.java`), not yet measured.**
      The event is **not dropped**: with no task manager yet it is queued
      (`mTasksAndEventsRepository`) and runs once the app loads. The logged warning comes from a
      different step, `maybeStartHeadlessTask`, which only keeps **JS timers** alive while the
      Activity is paused. ⚠ **So the risk is a stall, not a loss.** If that step fails, promises in
      the handler (every database write) can hang until the app comes to the front. The
      keep-alive is retried only on the *first* event of a new batch, which cannot arrive while
      the current batch hangs. **To measure:** a cold start with the screen off (reboot, or the
      recorder restarted by the OS). Read the diary's `batch` timestamps against logcat's
      `Handling job`/`TaskService` lines; a gap between delivery and write is the stall. The
      `HeadlessJsTaskContext: CatalystInstance not available` warning at cold start may mean the
      first fixes are lost. Measure it on the P30: compare fixes in the database with fixes the
      OS delivered.
      — **One observation, 2026-09-24 (the T-210 update test).** A background cold start with
      events queued: `Start proc … for broadcast` at 19:13:38.991, then `Handling job …
      madeira-location-updates` at 39.659, then `Finished task …` and `Finished headless task 1`.
      The queued batch **was processed, within a second, with no Activity**. That is one run, not
      a rate. The stall this task describes (a keep-alive failing mid-batch) was not seen. The
      measurement that settles it is still a DB-versus-delivered comparison on a field build.
- [ ] **T-197** **Memory doubles after sharing**
      Memory after sharing. Measured on the P30: no leak, PSS follows the screen; 38 MB the profiler
      cannot name; heavy allocation churn while screens are open. **Not answered:** what the 38 MB
      is; next would be a plain build profiled the same way.
      History: `docs/task-history.md`.

### Stage 3 — Product clarity (after the decisions it depends on)

- [~] **T-198** **One recording model, used the same way on home, Settings and onboarding**
      One recording model: pure half (`recorderControls.ts`) and wiring done, both fixes seen on the
      P30. ⚠ The home button does nothing while background recording is on (`manualWalk.ts` returns
      `leave-alone`). **Left:** the notification channels and the pause's lengths (D-087).
      History: `docs/task-history.md`.
- [~] **T-199** **The home map shows what there is to collect** ⇠ T-184. ✅ **Code done 2026-09-23,
      ⚠ the rings not yet judged by eye on the P30.** ⚠ **The chip is gone (2026-09-24):**
      Uncollected places as hollow rings on the home map; the nearest chip was removed (D-085). ⚠ A
      ring has no label and sits beside Google's own pin: needs a design answer from the lead.
      History: `docs/task-history.md`.
- [~] **T-201** ✅ **Content in: 80 of 80 places have a line, in en, pt and de.**
      A why-go line for every place, in en, pt and de, in `pois.json`. **Left:** German read by a
      native speaker (T-160a); practical information (length, time) from IFCN's official figures.
      History: `docs/task-history.md`.

### Stage 4 — Proof on a real phone

- [ ] **T-205** **One real trip, planned and evidenced** (OD-10) ⇠ T-195, T-177 — P0-4. First
      confirm the P30 is still available. Use a release build, a route through at least three of
      the 80 places, and a trip end. Evidence:
      - stamps in the database, pulled via the field build
      - the notification seen
      - the souvenir and the replay (OD-12) seen moving
      - one screenshot of each
      Take T-054 battery readings along the way.

### Stage 5 — Store and compliance

- **T-122 is reopened** (below): its answer, "no data collected", is contradicted by T-117c.
- [ ] **T-206** **Host the privacy policy and set `CONTACT_EMAIL`** ⇠ T-187. Unblocks T-123 and
      the Play listing. **The domain exists: `bruma.lol`** (2026-09-25). Still needed: hosting, and an
      address on it for `CONTACT_EMAIL`; test that mail from it reaches Gmail before relying on it.
- [ ] **T-207** **Internal testing track and pre-launch report** ⇠ T-117e, T-206, T-189 — D-077.
      Add Google's re-signing SHA-1 to the Maps key *before* reading anything, or every screenshot
      is a grey map. Read crashes, accessibility and screenshots per language.
- Then T-123 (background location), T-133 (listing), T-156 (billing ⇠ T-182), T-160a (German).

### Gates

- [ ] **T-208** **Re-run the review at each gate**, using the review's §2 method and weights, and
      record the score. No predicted scores.
      **2026-10-06:** `docs/app-review-2026-10-06.md`. Strict rubric **9.1 / 20** (was 6.7), original
      **9.5 ≈ 10** (was 8). The core now works outdoors; held down by no trip ended, a performance
      regression (6,3% janky frames), the replay opening on West Africa, the template icon and the
      unchanged store paperwork. Its §6 is the ordered list to reach a shippable beta.
- **Gate R1 — MVP:** P0-1 to P0-5 closed (T-188, T-189, T-182 applied, T-177, T-205), and one
  real trip gave a stamp, a trip end and a souvenir.
- **Gate R2 — closed beta (T-129):** R1 met; T-193, T-194, T-122, T-206 and T-207 done; the
  pre-launch report is clean; T-208 re-run.
- **Gate R3 — public (T-137):** R2 met; T-135 shows no false or missed stamps; billing works
  end to end including restore, or T-182 chose otherwise; T-123 approved; T-198–T-202 done.

---

## Phase 0 — Validation

Cheap answers to expensive questions. Nothing here requires the app to exist.

### Field GPS reality check

> **Track A procedure — logger, both runs, ground truth, the sampling-bias warning — is in
> [`docs/field-testing.md`](docs/field-testing.md).** The tasks below track it; that document
> says how to actually do it.

- [ ] **T-017** Obtain a raw sensor logger — **do not build one.** Use **Sensor Logger**
      (Kelvin Choi, iOS + Android): records GPS fix/accuracy/speed/heading/altitude, barometer
      and pedometer in one time-aligned session, exports CSV/JSON/SQLite. Paid tier is needed
      for combined CSV export and the barometric-altitude/pedometer channels. Tooling and
      sample parsing code at github.com/tszheichoi/awesome-sensor-logger.
- [ ] **T-017a** Capture ground truth alongside each run: take a **photo** at each key waypoint
      (trailhead, tunnel portals, exit). EXIF gives timestamp + location for free, which is what
      the recorded trace gets compared against.
- [ ] **T-018** Walk one full levada under Laurissilva canopy with the logger ⇠ T-017
- [ ] **T-019** Drive one tunnel-heavy VR1/VE1 route with the logger ⇠ T-017
- [ ] **T-020** Analyse and document blackout durations, error magnitudes, whether the
      barometer survives tunnels and canopy, whether altitude separates the VR1 from the
      coastal ER101, and whether the pedometer keeps counting through blackouts. Write to
      `docs/field-notes.md`. ⇠ T-018, T-019
- [ ] **T-021** Commit the traces to `tools/fixtures/` as the permanent matching regression
      suite ⇠ T-018, T-019
      — ✅ **The importer is built, 2026-08-17.** `tools/import-sensor-logger.mjs` reads an
      unzipped Sensor Logger export into `tools/fixtures/<name>.json` and prints the T-020
      numbers on the way past — blackout durations, fix interval, accuracy percentiles, and what
      share of fixes the 120 m cut would refuse. `tools/preview-trace.mjs --fixes <file>` then
      runs **the app's own `cleanTrace`** over them. `tools/fixtures/README.md` says what may
      live there; the walk itself is `docs/field-testing.md`.
      — ⚠ **The parser has never seen a real export.** Columns are matched from a list of
      plausible names and the error names the headers it actually saw, so a wrong guess costs a
      one-line edit to `COLUMNS` in `tools/lib/sensorLogger.mjs`. Verified against a synthetic
      Location.csv only — a deliberately injected 90 s dropout and 140 m fixes both came back.
      — ⚠ **`--fixes` prints no deviation figure**, because a real walk has no ground truth: the
      grey "truth" line and the mean/worst columns are only meaningful against a modelled route.
      Claiming them on field data would be exactly the measured-sounding number CLAUDE.md forbids.
- [ ] **T-021a** **Repeat at least one run on a mid-range Android device.** The project lead's
      iPhone 15 has better GNSS than much of what tourists actually carry, so iPhone-only
      fixtures are best-case. Tuning corridor widths and gap thresholds against them risks an
      app that under-credits on cheaper hardware. Sensor Logger is cross-platform, so the same
      procedure applies. ⇠ T-018, T-019

### Tile pipeline spike

- [ ] **T-024** Verify stable OSM way IDs survive into the rendered tiles. **Downgraded from
      "critical" by D-022** — useful as an internal join key, no longer architecturally
      load-bearing. ⇠ T-023
- [ ] **T-025** Prove overlay rendering: a MapLibre demo drawing a highlighted road segment
      from *local* geometry on top of the basemap, and confirm it aligns with the basemap's own
      road rendering (D-022) ⇠ T-023
- [ ] **T-025a** Evaluate suppressing basemap road rendering entirely and drawing all roads —
      visited and unvisited — from the local overlay, which makes alignment a non-issue by
      construction ⇠ T-025
      — ⚠ **Measured 2026-08-08 (T-028): this means rendering ~51,000 highway ways**, before any
      splitting at intersections — not the ~5,000 implied elsewhere. D-022 names this as the
      escape hatch for the alignment risk; it is not the cheap one it reads as. Measure before
      committing.
      — **But it need not be all-or-nothing.** T-026a found the basemap cannot distinguish a
      levada path from any other footpath (names are stripped from `transportation`). Drawing
      **only levada paths** from our own overlay is **~1,386 ways** — ~3% of the full cost, aimed
      at the one feature the product is about. Evaluate this scoped version first.
      — Cheaper still, worth eyeballing before building anything: the *named* `waterway` channel
      runs parallel to the path within a few metres, so rendering it may read as "the levada" at
      most zooms with no overlay at all.
- [~] **T-026** Record tile pack size and judge it acceptable for a hotel-WiFi download ⇠ T-023
      — Notes: `docs/task-notes.md` (T-026)
- [ ] **T-027** ~~Decision gate on T-024~~ **Removed by D-022.** The fog-of-war fallback is no
      longer contingent on the tile pipeline preserving OSM IDs.

### Content feasibility

- [ ] **T-028b** Install WalkMe and look at it — the direct competitor (`docs/competitors.md`).
      Its map is app-only, so cartography, trail rendering and the offline download flow could
      not be inspected from the web. One afternoon, on the island. ⇠ nothing
- [ ] **T-028a** Field-verify the OSM levada data. Counts prove the data exists, not that it is
      accurate. Walk one known levada and compare against OSM: corridor **connectivity** (a gap
      mid-corridor breaks trailhead-to-exit crediting), tunnel **portal-node precision**, and
      whether the PR relations are current. Fold into a Track A run — same afternoon, same
      device. ⇠ T-018

**Milestone M0** — assumptions validated ⇠ T-020, T-025, T-026, T-028

---

## Phase 1 — The recorder

**Blocked until T-013 (framework decision).**

### Foundations

- [~] **T-029** Scaffold an Expo + React Native project **in TypeScript** (CONTEXT.md §6.7);
      set up iOS and Android dev builds. Note background location requires a development build,
      not Expo Go. ⇠ T-013
      — Notes: `docs/task-notes.md` (T-029)
- [ ] **T-031a** *Contingency only:* swap in the Transistor Soft SDK if any of T-051–T-054
      fail. Do not purchase before that evidence exists. ⇠ T-051, T-052, T-053, T-054
- [~] **T-032a** Backup policy (ARCHITECTURE.md §4a): **include** the SQLite database,
      **exclude** the tile pack. iOS `isExcludedFromBackup`; Android manifest backup rules.
      Exceeding Android's auto-backup cap can silently fail the *whole* backup, losing the
      user's trip history. ⇠ T-032, T-057
      — Notes: `docs/task-notes.md` (T-032a)

### Capture

- [~] **T-033** Implement batched location delivery — iOS deferred updates, Android
      `setMaxWaitTime` ⇠ T-031
      — Notes: `docs/task-notes.md` (T-033)
- [ ] **T-034a** *Deferred:* revisit walking-vs-driving gating once T-020 shows whether the
      distinction pays for itself. If it does, the Android answer is a dedicated step-counter or
      activity-recognition dependency — costing a new dependency (§6.4) **and** an
      `ACTIVITY_RECOGNITION` runtime permission. Do not spend either on a guess. ⇠ T-020, T-034
- [~] **T-036** Capture pedometer step counts alongside GPS ⇠ T-030
      — Notes: `docs/task-notes.md` (T-036)
- [ ] **T-038** Sampling policy tuned against Phase 0 field data ⇠ T-020, T-033, T-034

### Permissions and survival

- [ ] **T-045** Android foreground service with the `FOREGROUND_SERVICE_LOCATION` type
      ⇠ T-031
- [ ] **T-047** iOS region monitoring + significant-location-change as the
      termination-survival backbone (survives force-quit) ⇠ T-039
- [~] **T-048** Service health monitor and gap annotation ⇠ T-037
      — Notes: `docs/task-notes.md` (T-048)

### Verification

- [~] **T-052b** Detect a recorder that is running but receiving nothing ⇠ T-052a, T-049
      — Notes: `docs/task-notes.md` (T-052b)

### ⚠ Found 2026-08-14 — the trace was drawn across water it could not have crossed

- [~] **T-051** 72-hour untouched-device soak test producing a continuous trace ⇠ T-047, T-048
      — **Set up 2026-09-22 on the Huawei P30; the clock has NOT started.** Two conditions are
      the project lead's to meet, and both are physical.
      — ⚠⚠ **The phone must be UNPLUGGED.** `dumpsys deviceidle` reports
      `mCharging=true mState=ACTIVE` for as long as the cable is in: **Doze never engages while
      charging**, and Doze is the single biggest threat to a background recorder. A soak on a
      charger tests almost nothing this task is about, and cannot answer T-054 at all.
      — ⚠ **It must be charged first** — it was at 30%, which will not survive 72 hours.
      — ⚠ **And untouched for three days**, which is the cost: it is a personal phone.
      — ✅ **adb over WiFi is enabled** (`adb tcpip 5555`, 192.168.1.136) so the soak can be read
      with the cable out. ⚠ It survives until the phone reboots, and it should be turned off
      afterwards.
      — ✅ **`tools/soak-check.sh`** is the read-only probe. It **never launches the app** —
      waking it resets the very OEM timers being measured — and it asks the **OS**, not the app,
      whether the recorder is alive, because T-174 is exactly the mistake of believing the app.
      — ⚠ **T-174 was blocking this and was invisible.** The recorder had been dead since
      28 August while the app reported it running; the soak would have produced 72 hours of
      nothing. Baseline now reads `recorder ALIVE`, verified against `dumpsys`.
      — ⚠ **T-048 is still `[~]`**, so gap annotation will not be automatic; the raw
      `raw_fix`/`recording_event` rows are the evidence either way.
- [ ] **T-052** iOS force-quit test — recording must resume ⇠ T-047
- [ ] **T-053** Aggressive-OEM Android test (Xiaomi / Samsung / Oppo) ⇠ T-045, T-046
- [ ] **T-054** Measure battery cost over a 12-hour day; target ≤5% ⇠ T-038
      Battery: two carried days on the P30 (16 and 17 Oct), about 2 points an hour while tracking.
      The ≤5% target was for a still day and does not fit. No figure is stated in the app (D-041)
      until more days agree.
      History: `docs/task-history.md`.
- [ ] **T-055** Verify zero network traffic attributable to recording ⇠ T-051
      — **Overlaps T-117b** (added 2026-08-11), which watches the *whole app* including FCM
      (D-043). Run them as one capture; this task is the recording-specific reading of it.

**Milestone M1 — "It remembers"** ⇠ T-051, T-052, T-053, T-054, T-055

---

## Phase 2 — Offline map rendering

> ### ⚠ Superseded as the shipping path, 2026-08-14 (D-057)
> The app draws **Google Maps on Android** now, and Apple Maps on iOS when there is an iOS build.
> Everything below was built, works, and is **kept rather than deleted** at the project lead's
> instruction — `app/src/map/MapLibreScreen.tsx` and the whole `tiles/` pipeline. It is the answer
> if offline, privacy or the dark souvenir style ever outranks looking native.
>
> **What this means for the tasks below:** T-056–T-062 and T-139/T-140 stay done. **T-063b is
> moot** (nothing fetches glyphs). **T-064** (recolour the real graph) and **T-065** (outdoor
> sunlight legibility) no longer gate v1 — they judge a renderer that is not shipping — but T-065's
> *question* survives in a new form: is **Google's** map legible in Funchal at midday?

- [~] **T-063** Verify cold start renders fully in airplane mode ⇠ T-057
      — Notes: `docs/task-notes.md` (T-063)
- [~] **T-063a** Decide what to do about the four unbundled glyph ranges ⇠ T-063
      — Notes: `docs/task-notes.md` (T-063a)
- [ ] **T-063b** One glyph range is still requested, and the pack carries names in nine scripts
      ⇠ T-063a
      — **Still failing:** `65024-65279 for font stack Noto Sans Medium` (U+FE00–FEFF), twice per
      cold start. **No visible label is broken.** Proved data-dependent, not a renderer quirk: with
      `text-field` replaced by a literal string the request disappears entirely. Which name
      triggers it is *not* identified — a full MVT decode of every `places` string value found
      nothing in that range, so the two facts do not yet reconcile. **Do not guess; the literal
      test is the tool that works.**
      — **The better fix, which removes the cause instead of the symptom:** strip the non-Portuguese
      `name:*` and `pgf:name:*` properties in the tile build. The app is English-only (CONTEXT §1)
      and labels are Portuguese, so nine other scripts are bytes and glyph requests bought for
      nothing — against a 19.1 MB budget (D-035/D-036). That is a `tiles/pipeline` change and needs
      a pack rebuild, which is why it is not done here.
      — Re-check with: `adb logcat -d | grep "glyph range"`.
- [ ] **T-064** Performance test: recolour **the real graph**, not a sample ⇠ T-059
      — **Target corrected 2026-08-08 (T-028).** The old "5,000+ segments" figure was an order of
      magnitude low: Madeira has **~51,000 highway ways** before splitting at intersections. Test
      against the actual island. If T-025a is adopted, all of them render every frame.
- [ ] **T-065** Outdoor sunlight legibility test — **in Funchal, at midday, held at arm's
      length.** This is the test that decides whether D-026's light-for-use choice was right.
      Run it against both styles. ⇠ T-060
**Milestone M2 — "It looks like Madeira"** ⇠ T-063, T-064, T-065

---

## Phase 3 — Stamps, geofences and regions

### Content curation

- [~] **T-066** Curate **~80 POIs (target band 60–100, D-049)** on **Madeira only** ⇠ T-015, T-016d
      ~80 POIs on Madeira. The set exists (83 now) and is vetoed by the lead place by place (D-064);
      hand-verification of each place was the original aim. `content/pois.candidates.json` lists OSM
      candidates.
      History: `docs/task-history.md`.
- [ ] **T-067a** Porto Santo lock/unlock gate (D-024): hidden from map, region list and UI ⇠ T-039, T-067, T-073
      Porto Santo's own passport works (D-109). ⚠ **Bug, not fixed:** the new-stamp pop-up counts
      both islands (*1 / 90*, *Bronze passport!*) because `stampAnnouncer.ts` passes all places to
      `celebrationFor`; count within the stamp's own passport. **Still needs:** a real trip there
      (none planned).
      History: `docs/task-history.md`.
- [ ] **T-156** **Play Billing, and the privacy claim it costs** ⇠ T-155, T-117
      Play Billing (D-089, D-091): one non-consumable, `expo-iap`. Costs the claim *this app makes
      no network requests*; privacy copy must say so. Subtasks T-156b, T-156d.
      History: `docs/task-history.md`.
- [ ] **T-157** **Say what is waiting, once** ⇠ T-155
      ⚠ **Superseded 2026-10-05 by D-097:** the project lead no longer holds to "once, quietly"; a
      standing reminder on the passport and the map is wanted. The notes below are history.
      — A free user at the cap may have **earned more than they can see** — 18 collected, 11 shown.
      Saying nothing is honest but wastes the best unlock moment; saying it repeatedly is the nagging
      the project lead explicitly did not want.
      — **Leaning: state it once, quietly, on the passport.** Never a notification — **D-011's cap of
      two per trip is already spent** — and never a repeating banner, which is the failure design
      brief §3 watches for in the reference app. **Not settled.**
      — **⚠ Mostly answered by D-075 (2026-08-18), not by a sentence.** The locked stamps *are*
      the statement: eighteen collected shows as eleven drawings and seven padlocks, continuously,
      with no banner, no notification and no counter. What is left of this task is the small
      question — should a **line of prose** say it as well — and the answer is probably no, since
      the padlocks already say it and prose would be the nagging the project lead ruled out.
- [~] **T-158** **Make the stamps worth buying — the rank is in (D-078), the artwork is next.**
      Rank by count is in (`stampTier.ts`, D-078). **Next:** the lead looks at `tools/out/rank.html`
      and says which seal survives; then promote it to a pure module with a second renderer,
      replacing `TIER_METAL`'s flat fills. No SVG filters. Still to build: per-place assignment
      (D-064), the date on the stamp, 3D later.
      History: `docs/task-history.md`.
- [ ] **T-164** **Import walks the app did not record** ⇠ T-021, T-104, D-040 ⚠ **requested 2026-08-18**
      Import walks the app did not record (GPX, Health, Strava, Timeline). Four features, three cost
      the privacy claim; GPX is the cheap one. Open: whether imported walks earn stamps (none, lower
      confidence, or normal). Imports must pass the same masking as exports (D-040).
      History: `docs/task-history.md`.
- [ ] ⚠⚠ **T-175** **The sampling downshift is driven by the thing it exists to reduce** ⇠ T-034, T-054
      The sampling downshift only runs when fixes arrive, so a phone indoors on *Máximo detalhe*
      never downshifts. Candidate (c): treat absence of fixes as stillness from the health check.
      Wants T-054's numbers first.
      History: `docs/task-history.md`.
- [~] ⚠⚠ **T-177** **On real hardware the map sometimes never appears — blank light-grey screen,
      no Google wordmark**
      Blank grey map on some P30 launches: maps-compose never attaches its `MapView`, only in
      EMUI-prelaunched processes; matches an upstream bug in Maps SDK 6.10.0, now on 6.12.1.
      **Open:** see a prelaunched launch on 6.12.1 (`adb logcat`, a launch with no
      `createClassLoader … com.proa` line).
      History: `docs/task-history.md`.
- [ ] **T-154** **Confirm the native dark map is still dark with the clutter rules applied**
      ⇠ a physical Android
      — ✅ **Applied 2026-08-17**, on the project lead's instruction that *"light and dark mode are
      the same"* — previously the light map hid Google's POIs while the native dark map drew them,
      so one setting changed which product you were looking at. All three paths now compose
      `mapClutter.ts` and `darkMode.test.ts` fails the build if what they hide diverges, with one
      named exception (`road/geometry.stroke`, a casing that only matters on a dark ground).
      — ⚠ **What remains is verification, and only a device can do it.** "Google's own dark map
      *plus* a style JSON" is unreachable on an emulator that only loads LEGACY (T-147). The rules
      change no colour so `colorScheme: DARK` should still decide the palette. **If a real phone
      shows a light map after the user chose dark, that line is the suspect** and
      `HIDE_GOOGLE_POIS` turns it off in one line.
      — ⚠ **And the decision itself is open**: the project lead is *"still considering"* whether
      hiding Google's POIs costs too much of the OEM feel (D-070 amended). One boolean either way.
- [~] **T-068** Define levada corridors with entry/exit nodes ⇠ T-028, T-028a
      — **Half done 2026-08-13 (D-055).** `tools/build-levadas.mjs` extracts the named ways of each
      curated levada from Overpass into `content/levadas.json`, applying the rule below —
      `highway=*` preferred, `waterway=*` as the fallback. Simplified for drawing: Levada do Furado
      is 39 ways, 654 → 181 points, **4 kB**. The app draws it when you ask to see the walk.
      — ⚠ **What is done is the *drawing*, not the corridor.** No entry/exit nodes and no
      connectivity check, so trailhead-to-exit crediting (D-009, T-089) still has nothing to stand
      on. That is the half this task is really about, and it is v2 work after D-032.
      — ⚠ **The name is the weak point, and a mismatch is a curation signal.** The tool matches OSM
      exactly first, then by prefix (for `(PR10)` suffixes), and prints each course's span in km —
      a course "60 km across" is two levadas sharing a word, which is what a loose regex produced
      on the first run. `Levada dos Balcões` matched nothing at all; until T-066 resolves the
      spelling, that card shows a marker and no course.
      — **Select by name (`Levada*`) plus hiking-relation membership, never by a single tag**
      (D-029). A levada is two parallel ways sharing one name: the channel (usually
      `waterway=drain`, 2,357 ways) and the footpath beside it (usually `highway=path`, 922).
      Use the `highway=*` ways for matching — the user walks the path, not the channel — and fall
      back to `waterway=*` geometry where a channel is mapped but no path is.
      — **Verify corridor connectivity.** A gap mid-corridor silently breaks trailhead-to-exit
      crediting, which is the mechanic levadas depend on (D-009).
- [ ] **T-069** Extract tunnel portal pairs from OSM into `content/tunnels.geojson` ⇠ T-022
      — **Must cover walkable tunnels, not just road tunnels.** 108 of the 604 tunnel ways are
      levada tunnels (T-028) — zero GPS, on foot, which is exactly the T-089/T-090 case.

### Verification

- [ ] **T-076** Verify the geofence set reshuffles correctly while crossing the island
      ⇠ T-039, T-066
      — **Does not need T-066 to start.** The debug screen's *Start geofence field test*
      button generates a synthetic catalogue around wherever you are standing, sized so the
      platform's region cap binds and the anchor lands at roughly 850 m — a five-minute walk.
      Walk that far and the diary should show a `geofence` rebuild with a different set.
      — This is what sets the three guessed constants in **D-033**. Note the delivery *lateness*
      of the anchor exit at driving speed, not just that it arrived.
- [~] **T-077** Verify a stamp fires reliably on arrival at a miradouro ⇠ T-071
      — **The emulator half is done 2026-08-14, and it was worth doing**: it is what uncovered
      T-145. First stamp ever awarded — Forte de São Tiago — via a route that arrives and stands
      still (`tools/routes/forte-sao-tiago-dwell.txt`).
      — ⚠ **Confidence 0.60, through the `no speed data` branch, not the two-gate pass.** The
      emulator serves nothing once you stop moving (D-047), so the arrival case cannot be
      verified properly here. **The field half is untouched.**
      — Notes: `docs/task-notes.md` (T-077)
- [ ] **T-078** Verify driving past a levada trailhead does **not** award it ⇠ T-071
- [ ] **T-079** Verify stamps still award with GPS accuracy degraded to 100m ⇠ T-071
- [ ] **T-080** Verify geofencing battery cost is not measurable above baseline ⇠ T-076
**Milestone M3 — "It rewards you"** ⇠ T-077, T-078, T-079, T-080, T-081

---

## Phase 4 — Map matching and road highlighting

> ## ⛔ DEFERRED TO v2 — D-032 (2026-08-08)
>
> **Do not build any of this for v1.** v1 draws the **raw GPS trace** instead of matching it to
> road segments. This is the single largest body of work in the project, in service of something
> D-002 already calls *decoration* — while the actual reward (stamps) comes from geofences, which
> need almost no accuracy.
>
> **Deferring costs nothing permanent.** D-010 retains raw traces immutably, so matching can be
> added in v2 and run **retroactively over every trip already recorded**. That is precisely the
> property D-010 was written to buy.
>
> Everything from T-082 to T-098 below is v2. Left in place, unrenumbered, with dependencies
> intact.

### Graph and core matching

- [ ] **T-082** Import the road/path graph into SQLite with an R-tree spatial index ⇠ T-022,
      T-030
      — Scale, measured 2026-08-08 (T-028): **~51,000 highway ways** before splitting at
      intersections.
      — **Open question to settle here, not in an implementer's head: do footways belong in the
      graph?** There are **16,066**, overwhelmingly Funchal pavements. Including them makes the
      city a mass of pavement fragments, inflates any denominator they touch, and adds matching
      ambiguity exactly where GPS is already multipathed by buildings. Excluding them is probably
      right. Decide explicitly and record it.
- [ ] **T-083** Snap-to-segment matching using heading, speed and **altitude** ⇠ T-082, T-035
- [ ] **T-084** Hysteresis to prevent flicker between vertically stacked roads (VR1 vs ER101)
      ⇠ T-083
- [ ] **T-085** Wide match corridor for paths — 50–75m vs 15–25m for roads ⇠ T-083
- [ ] **T-086** Movement-bout segmentation using activity type and speed ⇠ T-034, T-083

### Generous crediting (D-009)

- [ ] **T-087** Tunnel portal inference — portal A then portal B credits the whole tunnel
      ⇠ T-069, T-083
- [ ] **T-088** Shortest-path gap bridging with plausibility checks (starting thresholds:
      <~30 min, <~15 km). Must **not** attempt to credit a road route across the Porto Santo
      ferry crossing (D-021). ⇠ T-082, T-083
- [ ] **T-089** Levada corridor crediting — trailhead + exit credits the whole walk ⇠ T-068
- [ ] **T-090** Sensor-only fallback — trailhead + step count + elevation profile ⇠ T-036,
      T-035, T-089
- [ ] **T-091** Store `confidence` and `credit_method` on every visited_segment ⇠ T-083

### Execution and verification

- [ ] **T-092** Burst matching scheduler — runs on idle or charge, never per-fix ⇠ T-086
- [ ] **T-093** Re-runnable matching over stored raw traces ⇠ T-092, T-016
- [ ] **T-094** Matching regression harness running against the Phase 0 fixtures ⇠ T-021,
      T-083
- [ ] **T-095** Verify a tunnel drive is credited with zero fixes inside it ⇠ T-087, T-094
- [ ] **T-096** Verify a canopy-blackout levada is credited end to end ⇠ T-089, T-090, T-094
- [ ] **T-097** Verify the VR1 and the coastal road are never confused ⇠ T-084, T-094
- [ ] **T-098** Verify burst matching over a full day has no noticeable battery cost ⇠ T-092

**Milestone M4 — "The map fills in"** ⇠ T-095, T-096, T-097, T-098 — **v2 milestone (D-032)**

---

## Phase 5 — The souvenir

- [ ] **T-105** On-device 9:16 vertical video renderer — animated trace draw-on, stamps
      popping in collection order, camera flyover ⇠ T-059, T-074
      — **Split 2026-08-11 into T-105a and T-105b (D-042).** The composition is arithmetic and
      testable today; the encoder is not verifiable without a device. Same split as
      `stampRules`/`stampAwards`. T-105 stays open as the parent until T-105b closes.
- [~] **T-105b** ~~MOVED TO v2 2026-08-12 (D-051)~~ **BACK IN v1 SCOPE 2026-08-16 (D-063).** ⇠ T-105a, T-105c
      Spike: encode the storyboard to MP4. Sampler `souvenir/frame.ts` landed; a vertical frame
      wastes most of an east-west walk. Three ways out (rotate the camera, use the space, accept
      it), **the lead's eye**.
      History: `docs/task-history.md`.
- [~] **T-105d** ✅ **STARTED 2026-08-16 — the card is composed and can be looked at.**
      The still share card (`souvenir/shareCard.ts`, previewed by `tools/preview-souvenir.mjs`).
      Started 16 Aug; the share picture has since been hidden (T-327, `SHOW_SHARE = false`).
      History: `docs/task-history.md`.
- [ ] **T-105b-v2** Encode the storyboard to an MP4 on the device ⇠ T-105a, T-105c *(v2)*
      — ⚠ **24 Nov: not on Google's map** (its terms forbid it outside the app); see T-329.
      — Needs native video encoding, which is the part that cannot be verified without a
      device. It consumes `Composition` and needs no judgement of its own.
      — Also where the *look* is decided: whether the finale shows a denominator (D-042 carries
      both numbers deliberately), and whether the guessed durations survive being watched.
- [ ] **T-106** Watermark ⇠ T-105b
      — **Specified by D-089 rule 8 (2026-09-25).** Free: a medium mark in the lower third (5.2% of
      the frame in `preview-film.mjs --watermarks`) plus a 2 second *Made with Bruma* end card (the name from `brand.ts`, never a literal).
      Paid: the small mark (0.9%, bottom right), no end card. Google's attribution clear of both.
      Exported file only; the in-app replay is never marked.
- [ ] **T-109** Verify render completes on-device in under ~30 seconds ⇠ T-105b
- [ ] **T-110** Verify the accommodation is not identifiable in a default export ⇠ T-104
- [ ] **T-111** Verify the reveal works when the app has not been opened since install day
      ⇠ T-102

**Milestone M5 — "It hands you a souvenir"** ⇠ T-109, T-110, T-111

---

## Phase 6 — Simplicity, accessibility and compliance

### UX reduction

- [~] **T-112** Ruthless UI reduction pass — one primary screen, one hero number ⇠ T-075
      UI reduction pass. Measured fixes done (hitSlop, toast overlap). **Left:** judgement on what
      to remove, the lead's eye outdoors (T-065). Target: map plus three controls
      (`docs/design-brief.md` §3).
      History: `docs/task-history.md`.

### Privacy and compliance

- [ ] **T-117b** **Confirm zero outbound connections on a real device** — packet capture during
      the T-051 soak, where it costs nothing extra to watch. Specifically: no FCM registration
      (D-043), no `exp.host`, no asset CDN, no tile requests. ⇠ T-117, T-051
- [ ] **T-119** iOS purpose strings for While-Using and Always ⇠ T-042, T-043
- [~] **T-122** Android Data Safety form — no data collected, no data shared ⇠ T-117
      — Notes: `docs/task-notes.md` (T-122)
      — ⚠ **Reopened 2026-09-23.** The release APK carries the Maps SDK, FCM and the install
        referrer (T-117c), and Play counts what third-party SDKs collect. Redo the answers
        against Google's own data disclosures for each SDK in the APK ⇠ T-194.
      — ✅ **Drafted 2026-09-24** in `docs/store-privacy-answers.md`, each row sourced. The
        Maps SDK makes the answer **Yes, collected**: crash logs, diagnostics, a pseudonymous
        device ID, app interactions. Location is **not** declared, because IP is not used to locate.
        Firebase and the install referrer send nothing: Firebase never initializes (seen on the P30),
        and the referrer's permission was removed. ⚠ **Two calls are the project lead's:** *shared
        or not* (the service-provider exception) and *deletion: No* (Google holds the SDK's data).
        Also one sentence to add to the in-app policy in three languages (D-044). Billing (T-156)
        adds purchase history.
- [ ] **T-123** Google Play background-location review submission with demonstration video and
      written justification ⇠ T-121, T-122
      ✅ **Pack drafted 2026-10-07: `docs/play-background-location.md`.** The description to paste
      (one feature, why foreground-only cannot do it), each of Google's disclosure requirements
      mapped to the app's text (all met, and `i18n.test.ts` keeps them), and a three-shot video
      script of about 30 s. **Left:** the video (shots 1 and 2 on the emulator, which I can film;
      shot 3 on the P30 after an outing), then the lead submits and records the answer here.
      ✅ **Shots 1 and 2 filmed 2026-10-07** on the emulator in English; the cut points are in the doc.

### Verification

- [ ] **T-126** Untrained older tester completes install → first stamp with no help ⇠ T-114,
      T-113
- [ ] **T-127** Network monitor shows zero outbound requests over a full simulated trip
      ⇠ T-117
- [ ] **T-128** Both store privacy declarations verified truthful ⇠ T-120, T-122

**Milestone M6 — "It is honest and easy"** ⇠ T-123, T-126, T-127, T-128

---

## Phase 7 — Beta and launch

- [ ] **T-129** Recruit closed beta testers taking real Madeira trips ⇠ M6
      ⚠ **Now a hard gate (Play Console, read 2026-10-09):** production access needs a closed test
      with **12 or more testers opted in for 14 days or more**, then Google's questions about it.
      Testers need not be in Madeira to count; Google counts opt-ins. Version 4 is on internal
      testing (active, not reviewed, since 2026-10-08 15:31); no pre-launch report has run there.
      **The lead sources the 12 testers themselves** (2026-10-09, outsourced); not ours to recruit.
      **Builds:** version 7 uploaded 2026-10-12; **version 9** (motion wake, 2026-10-13) is the one
      to have on the closed track; 5, 6, 7 and 8 must not go to testers (field log, D-106).
      **2026-10-21: version 11** (`bruma-0.1.0-vc11.aab`, from `09a6591`) replaces 9 and 10 for the
      closed track. The console steps, and the two declarations that gate review (background
      location, T-123; foreground service, new), are in `docs/closed-testing.md`.
- [ ] **T-131** Tune matching thresholds and geofence radii against real trip data ⇠ T-130,
      T-094
- [ ] **T-132** Collect and act on beta feedback ⇠ T-129
- [ ] **T-133** Store listing — screenshots, copy, preview video ⇠ M6
      Store listing. Feature graphic G2 (24 Nov) ready to upload; screenshots and
      texts (T-317) live 23 Dec. **Left:** check whether G2 is the graphic on Play.
      History: `docs/task-history.md`.
- [ ] **T-134** Verify ≥10 real week-long trips recorded end to end with no tracking failure
      ⇠ T-129
- [ ] **T-135** Verify no beta tester reports a missing levada or a false stamp ⇠ T-132
- [ ] **T-136** Verify at least half of beta testers share their souvenir unprompted (this is
      the distribution hypothesis under test — D-013) ⇠ T-132
- [ ] **T-137** Submit to both stores ⇠ T-133, T-134
      ⚠ **Before the public release: take the debug SHA-1 (`5E:8F:16:...:F6:25`) off the Maps key.**
      It is the React Native template key, identical on every machine, so package plus that SHA-1
      lets anyone who lifts the key out of the APK spend its quota. Kept until then because the
      emulator and dev builds use it (`docs/dev-build.md`).
- [ ] **T-138** Launch ⇠ T-137

**Milestone M7 — Launched** ⇠ T-138

---

## Future goals (not scheduled)

- [ ] **T-352** **A leaderboard, as WalkNYC has** (the lead, 7 Dec 2026). People compete on who
      has the most achievements (stamps, places, islands) or has walked the most of the island
      (roads lit, km walked). A goal only: nothing designed or built yet.
      ⚠ **Needs a tier 3 decision first.** It contradicts **D-001/D-031 (no backend)** and
      **D-091 (no account)**: a ranking needs somewhere to send scores and a name to rank them
      under. To settle before any code: what is ranked (stamps, % of roads, km), global or
      friends only, how people identify (none today), opt-in and what leaves the phone (the
      privacy policy and the Play data safety form change), and cheating (a mocked location
      would top the board in a day).
      **How Sidewalk does it** (thesidewalk.app, the page the lead pointed to, read 7 Dec; it
      does not name WalkNYC): ranks **blocks walked**, one global board, windows today, week,
      month, year and all time. **No account**: a random device id made at first launch, an
      optional display name and neighbourhood, blank shows *Anonymous*. Only totals leave the
      phone (blocks, distance, walks, walking time, speed), **never routes or coordinates**.
      Imported walks (Strava, GPX) light the map but **do not count** on the board. No friends,
      no anti-cheat described, opt-in or default not stated, deletion by email with the id.
      That shape fits Bruma's privacy promise better than accounts would: a small server, a
      device id, totals only. It still breaks D-001.

---

## Critical path

The longest dependency chain, and therefore the schedule driver:

```
T-013 (framework) ✅ RESOLVED — React Native
  → T-029 (scaffold) → T-031 (expo-location) → T-039 (geofence manager)
  → T-071 (stamp rules) → T-075 (primary screen) → T-112 (UI reduction)
  → T-123 (Play background-location review)  ← slow, external, budget generously
  → T-129 (beta) → T-137 (submit) → T-138 (launch)
```

Two items sit on the critical path and are **outside our control**: the Google Play
background-location review (T-123) and the real-world beta (T-129), which requires people to
actually go to Madeira for a week. Start both as early as possible.

**No longer a gate:** `T-024` (stable OSM way IDs in tiles) was previously the project's
critical decision gate. **D-022 retired it** — visited segments are drawn from our own local
geometry, so nothing depends on addressing tile features at runtime.
