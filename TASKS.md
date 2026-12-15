# Tasks

The open work: every task not yet done, under the section it was planned in. Finished tasks
move to [`docs/tasks-done.md`](docs/tasks-done.md), under the same headings; post-mortems on
them are in [`docs/task-notes.md`](docs/task-notes.md). Current state and order of work:
`HANDOFF.md`.

Task IDs are stable: reference them in commits and never renumber. Dependencies are written
`⇠ T-xxx`; a task does not start until they are done. When a task is ticked, move it whole
(its notes included) to the archive under its heading.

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
- [ ] **T-367** **The trip video: a map with life in it, and motion that eases (15 Dec, the lead: "the map looks
      really bland... it should be something appealing to the eye"; "the video movement is still a bit choppy, you
      can easily tell it's AI").** Field build on the P30 since 10:30 (`Madeira-fieldwork/apks/bruma-field-t367.apk`,
      debuggable), not in Play. **Look** (`map/videoPalette.ts`, **Provisional**): chosen live on the P30's own
      renderer through the WebView's debug port against three others (`tools/out/t367/looks-compared.png`): deep
      Atlantic blue, lush greens, relief shaded 0.9 with dark green shadows lit from the north-west, minor roads
      hidden (they laid a white web over the island), main roads faint; the credit line white on the deeper sea.
      **Motion, measured** (`node tools/video-motion-check.mjs --db <copy>`, the lead's trip 31): three causes found.
      (1) the road was switched on one simplified piece at a time, when the pen reached its far end, so long straight
      pieces popped in behind a gliding pen: now cut to a frame each (`splitByTime`); frames mid-draw with no new road
      on the 8 Dec day video 98 to 48. (2) a day's quiet roads landed in one frame as it closed (146 px at once): now
      swept in over 0.6 s (`sweepTimes`). (3) the camera's speed limits are clamps, so it started and stopped in a
      frame and *Mais perto* slid at its cap: a last pass (`videoCamera.easePath`) pulls back rather than slide past
      150 pt/s (220 for *Mais perto*) and smooths 450 ms, never closer than before. Whole trip, *Normal*: zoom jolt
      max 14.9 to 0.5 lv/s². *Mais perto*: pan p95 408 to 190 pt/s, frames with a pan jolt over 1 pt 41 to 0, its
      zoom kept (median 9.42). Videos on the P30's gallery and in `tools/out/t367/` (sheets: `day-compare.png`,
      `close-compare.png`, old above new).
      **Second pass, 15 Dec** (the lead: "an improvement... still a lot more things to improve. Keep working"; and
      yes to the lowered day centre). Field build `bruma-field-t367b.apk` on the P30 since 10:52. (4) **60 fps**
      (`VIDEO_FPS`): a rendered map has no motion blur, so at 30 a moving camera stepped. Encoded at H.264 level 4.2,
      14 Mbit/s. Cost on the P30: the 8 Dec day 657 frames in 32 s; the whole trip on *Mais perto* 1093 frames in
      67 s (about twice the 30 fps time). No frame mid-draw without new road. (5) a day on *Normal* lowered
      (`LOWER.normal` 200): the title over sea, the island in the middle. (6) place names: towns only
      (`VIDEO_FILTERS`), the island's own italic name hidden. Tried and dropped: a lighter shallow-water band along
      the coast (tile seams showed as straight lines in the sea), distance haze (MapLibre fogs only near the
      horizon, which these tilts never show). Sheet `t367b-sheet.png`. ⚠ A town at the frame's very edge can
      still be cut mid-word (MapLibre places a label that is half off screen).
      **Satellite, tried 15 Dec** (the lead: "Yes, try it"): Sentinel-2 cloudless **2016** by EOX is CC BY 4.0
      (commercial use with the credit; 2018 on is non-commercial). Loaded live from EOX's tile server into the
      P30's renderer under the relief (hillshade 0.3, land fills and all map lines hidden, sea kept blue):
      `tools/out/t367/satellite-try.jpg` (current look, then satellite twice). Reads as the real island. Not in the
      app: it would ship the tiles (size not measured) and put the EOX credit in every frame.
      The lead also asked why the in-app film (Google's map) and *Fazer o vídeo* differ: Google's terms (D-112).
      They find the in-app film better than the saved one.
      **Third pass, 15 Dec: what the lead wants from the camera and the line.** The lead: the in-app film (Google's
      map) feels better: "the camera movement... feels smoother. The line being drawn feels smoother too"; then,
      watching the P30: you must always see where the line is (it went behind mountains, the camera was too far, the
      pen too fast to tell the region); but "flat terrain, a camera tight behind the pen, and a slower pen are not
      necessarily the answer". **The lead's reactions so far, not decisions** ("those are not fixed decisions. I'm
      still trying figure out what's best"): a view turned to face the part of the island being drawn is nice
      (`ref-turned-view.jpg`); the line shown through ridges, not liked (`ref-line-through-ridge.jpg`); a mini map,
      not bad but the aim is a view that keeps you oriented by itself (`ref-mini-map.jpg`).
      Measured, not the cause: the P30 plays the 60 fps video at 60 with no frame over 34 ms; by
      `video-motion-check` (now also the pen on screen against the in-app film's) the video's camera pans less and
      more gently than the app's. Done: the pen eases into and out of each day (`pacedFilm.easeDays`), worst pen
      speed change on the trip p95 21.8 to 19.5 pt a frame (most lurches are hops between new stretches, which the
      app's film has more of). **The line** ("in Funchal a spaghetti mess", "the road to Porto Moniz a bit crooked"):
      four tenths thinner (`renderer.js`), so Funchal's streets separate (`line-funchal.jpg`). The crooked coast is
      the relief: SRTM is coarse where cliffs meet the sea and is raised 1.8 times, so the road, painted on the
      ground, climbs the cliff (flat it runs smooth). Thinner halves it (`line-porto-moniz.jpg`); the real fix would
      be carving the roads into the relief at build time, not done. Satellite (`satellite-try.jpg`) liked: "looks
      nicer... more animated"; not in the app yet (tiles to ship).
      **Turned day camera, built to watch (15 Dec, the lead: "Yes build it"), not decided:** a day on *Normal*
      frames the road the pen drew in the last 1.5 s and draws in the next 2 s (`pacedFilm.penWindowBounds`, as a
      square so it holds at any bearing), faces from the sea in to the island's middle (`videoCamera.turnedBearings`,
      smoothed 1.5 s, at most 30°/s; the middle from the municipality outlines that join up, `islandCentre`), tilted
      55°. Whole trip and *Mais perto* unchanged. Field build `bruma-field-t367d.apk`; the 8 Dec day on the P30 and
      `day-turned.mp4`, sheet `day-turned-sheet.jpg`. ⚠ At a day's distance the thinner line is faint.
      **Better terrain, asked 15 Dec:** the Madeira regional government lists a terrain model of the island (10 m
      on dados.gov.pt, its metadata elsewhere says 5 m, 2018/2019), licence not stated: ask DROTe before any use.
      Copernicus GLO-30 is free with "© DLR e.V." (30 m, as SRTM, but cleaner at coasts and voids).
      Seen 15 Dec: the 5 m model is served at `geoservices.madeira.gov.pt/geoserver/EL_MDTMadeira_5m_2018/wcs`
      (WCS 2.0.1, EPSG:5016, "Fees NONE, AccessConstraints NONE", which is not a licence). A 6.6 by 4.9 km piece
      around Seixal, swapped in on the P30 in place of SRTM: `terrain-5m-seixal.jpg`. Ravines and the cliff edge
      appear and the coast road sits on its shelf, at a day's distance as well as close. Not in the app.
      The same piece cut to 32 m and 16 m (`terrain-levels-seixal.jpg`): 32 m already shows the ravines and the
      shelf (most of the gain, about +14 MB estimated); 16 m is hard to tell from 5 m at a day's distance. The flat
      patch top left of the 32 m far view is this test's fallback failing on a tile, not the model.
      **Chosen 15 Dec (the lead: "let's go with 32m"), D-118:** `tiles/pipeline/build-terrain-regional.py`, pack
      4.8 to 6.7 MB, APK +1.9 MB (measured). Credit from the style's `madeira:relief`. Field build
      `bruma-field-t367e.apk`; on the P30, `day-regional.mp4` and `trip-regional.mp4`, sheet `regional-in-video.jpg`:
      plain on a day, slight on the whole trip. ⚠ Field only until DROTe answers on the licence.
      **The line, 15 Dec (the lead: "D for now", so provisional):** Funchal's knot was not side streets (almost
      all main roads): the white edge split the expressway's two carriageways into lines with white between, and
      from far away a line was about 200 m wide on the ground. D drops the edge and thins around zoom 10 (unchanged
      from 12). D as first built also thinned below 10 and the whole trip's line (zoom 8.6) all but vanished, so it
      holds 2.6 there, near the old weight; town streets (OSM residential, unclassified, service; `TimedPoint.street`) at half weight, a small
      help. Options sheet `line-options-funchal.jpg`; field build `bruma-field-t367g.apk`, `trip-lineD.mp4`,
      `day-lineD.mp4`. ⚠ Close up, no edge costs contrast on pale ground: the lead to judge on the P30.
      **Fun and animated, 15 Dec (the lead: "I'm looking for an animated kind of video. It must be fun"; all
      provisional, to be judged):** (1) the close is a wave that lights the roads in the order driven, a pale
      gold front running through the trip in 2.2 s (`roadWaveAt`); the glow is the front's alone, which ends the
      red patch over Funchal. (2) The municipality the pen stays in pops up as a tag on the map (`regionTags.ts`:
      a stay of 0.6 s, one at a time, not the same one twice in 5 s); the pen's speed is unchanged. (3) The
      "grey sky" on the turned day was not sky (the map has none at 55°): it was the title's white wash over the
      sea. The wash is gone; the title, dates, day and line sit on a white card that pops in, the day on a red
      badge that pops at each new day; the stamp pill pops too, the closing card bounces. (4) Satellite dropped
      (the lead, 15 Dec: "Ok, drop satellite"): photographic ground goes against an animated look. Field build
      `bruma-field-t367h.apk`; `trip-fun.mp4`, `day-fun.mp4`, sheet `fun-in-video.jpg`.
      **Then quieter, 15 Dec (the lead was "not really a fan" and would not post it; chose 1, 3 and 4 of five
      ideas, then "delete the date information and the stamps information too"; photos and sound not wanted
      now):** close camera only, no choices on the screen (`DEFAULT_CHOICES`, `loadChoices` no longer reads a
      stored choice; the camera and information strings are now unused, left in `strings.ts`, which holds
      other sessions' edits). The video has its own timing (`videoFilm`: opens in 0.25 s already low on the
      pen, draws in 10 s at most, closes in 3.2 s; the in-app film is unchanged): the whole trip 18.2 s to
      13.5 s. While drawing only the municipality tags; the close is the wave and one card, the destination
      and the road lit (none with *Nenhuma*). The grey band was real after all with the close camera: pulled
      back at 60°, the horizon shows, MapLibre drew a striped sky over a band left undrawn, saved dark grey;
      now sky and fog are the sea's colour and the sea is painted under each frame. Close pan 26 to 36 km/s
      for the faster pen. ⚠ The whole trip in 10 s is still pulled back over the island much of the time: a
      day reads far better. Field build `bruma-field-t367i.apk`; `trip-quiet.mp4`, `day-quiet.mp4`.
      **Back to the morning's video, on satellite ground, 15 Dec evening (the lead: "we are overcomplicating it",
      "I prefer this old version", pointing at `satellite-try.jpg`'s right frame; "Yes, do both"):** the video
      code is back to 44febb3 (north-up day camera, title wash with date and figures, the white-edged line, the
      Information and Camera choices), undoing line D, the animated version, the quiet close-camera version and
      the turned and orbit cameras (the orbit work is in `git stash`, never committed). Kept: 60 fps, the regional
      terrain and its credit. New: Sentinel-2 cloudless 2016 by EOX (CC BY 4.0; later years are non-commercial)
      as the video's ground, z7 to 13, 2.46 MB (`tiles/pipeline/build-satellite.py`, tiles cached in
      `../Madeira-fieldwork/satellite/`), styled as tried (`videoPalette.applyVideoSatellite`); credit on its own
      line in the video and in full on the licences screen. Map revision 4. ⚠ Two traps found: a tile missing
      inside a raster pack's bounds hangs the P30's WebView for good (the gaps between the islands are filled with
      one plain sea tile); and `ensureCopied` never replaced a stale copy of the same revision (now deletes it
      first). Gradle also kept the old pack bundled until `app/build/generated/res/react/release` was deleted.
      Field build `bruma-field-t367j.apk`; `trip-satellite.mp4`, `day-satellite.mp4`, sheet `satellite-in-video.jpg`.
      **For the lead:** watch the three videos (*Normal* day, whole trip *Normal* and *Mais perto*); the look. The
      phone counts as unlocked, so these videos carry the small mark, not the free one.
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
- [ ] **T-365** **Version 20 (1.0.3) for the Play Store (11 Dec, the lead: "Build the version 20 AAB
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
- [ ] **T-364** **Still laggy, and the stamp page must not scroll (11 Dec, the lead).** b1ded88.
      Stamp page (`TrophyCard.tsx`): N11's ScrollView replaced by shrink-to-fit; on the P30 it
      fits at full size (screenshot 11 Dec). Splash: the road is no longer a JS-driven dash
      offset; drawn once, revealed by a native-driven window (its x never falls). Celebration:
      rays, spinning stamp and the trophy's floating stamp as hardware textures; the timeline
      starts after the card's first frame. **Measured on the P30** (gfxinfo, after warm-up):
      the trophy page's open frames are unchanged at ~3% janky, cold start unchanged. ⚠ **The lag
      the lead feels is the page's opening**: two stalled frames, ~410 and ~590 ms, nearly all
      in layout. An experiment build without the locked mini stamps' SVG blur
      (`FeGaussianBlur`, `LOCKED_BLUR`) cut them to ~230 and ~250 ms, five runs each, Levada dos
      Tornos (six locked minis). The passport draws the same blur on every locked stamp.
      **Frost, the lead said build it (11 Dec):** on Android `StampArt` draws a locked stamp sharp
      but tiny (`FROST_PIXELS_PER_BLUR` = 1.2 screen pixels per blur radius) into a hardware
      texture the GPU enlarges; the enlargement is the softening. Other platforms keep the SVG
      blur. On the P30, five runs each: the passport's open from ~800 to 980 ms twice (about
      1.7 s frozen) to ~120 to 150 ms twice; the stamp page from ~410 + 590 ms to ~225 + 270 ms.
      Looks close to the blur, a touch blockier at the edges and less halo (screenshots
      compared 11 Dec; 1.5 was crisper). APK `bruma-field-frost-t364.apk`, backup
      `p30-2026-12-11-before-frost`, on the P30 since 09:14. **The lead to judge the look.**
      **Lead, same day: softer; the set and the next stamp take far too much room.** Frost now
      0.8. Stamp page: the set's minis in one 30 dp row, overlapping like a fanned hand when long
      (was up to three rows of 36 to 46 dp); the next stamp a 30 dp mini, its label and a name of
      up to two lines, the distance on the right (was four lines). The long sentence stays in its
      accessibility label; *counts for the medal* is no longer shown. The stamp grew 176 to 200 dp
      into the room given back; it fits the P30 unscaled. On the P30 09:29 (backup
      `p30-2026-12-11-before-compact2`; APK `bruma-field-compact-t364.apk`).
      **Then: the next stamp more subtle, meaning smaller** (the lead: subtle in size; keep the
      blue, after a muted try). The card, blue label and chevron stay; label 12, name 14 on one
      line, distance 12, mini 22 dp, chevron 16, one tap target high. The full name fits on the
      P30. On the P30 09:43 (backup `p30-2026-12-11-before-small-next2`; APK
      `bruma-field-small-next-t364.apk`).
      On the P30 since 09:04 (backup `p30-2026-12-11-before-t364`, integrity ok; APK
      `Madeira-fieldwork/apks/bruma-field-b1ded88-t364.apk`). Not in Play.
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
      `marketing/archive/downloads-plan-2026-12-09.md`).** The share intent now holds a caption beside the
      file, in the phone's language: *Feito com o Bruma: https://bruma.lol* (EN *Made with*, DE
      *Erstellt mit*), the same for the picture and the video. ⚠ **The plain site, not the tagged
      `bruma.lol/get?p=share&m=app`** that a7523c4 first shipped: the lead tried it 9 Dec and
      disliked it (long, and a near blank page before Play), so ed8303b dropped the tags; shares
      are no longer counted apart in Play Console. Caption in the pure `souvenir/shareLink.ts`
      (string `share.message`, 2 tests). ⚠ **expo-sharing cannot send text beside a file on
      Android**, so our own `modules/video-export` share became `shareFile(uri, mime, title, text)`
      (EXTRA_TEXT, cache files through expo-sharing's FileProvider); without the module the picture
      goes alone. ⚠ **Version 19 (T-360, 7afb166) was cut with the tagged link**: rebuild from
      ed8303b or later before uploading. On the P30 9 Dec as field builds (backup
      `p30-2026-12-09-before-t359`, integrity ok). Tagged link (a7523c4): share sheet and Gmail's
      compose got the MP4 and the caption (draft discarded, nothing sent). **Plain link (ed8303b),
      11:07:** ⚠ installed 11:05 as 1.0.2 (19) *not debuggable*: my gradle run overlapped T-360's
      in the same `app/android`, so the APK was a mix (its bundle has no `m=app`). Two sessions
      must not build there at once. The video's share sheet reads *Feito com o Bruma: https://bruma.lol*
      (`tools/out/t359-share-sheet-caption-p30.png`). WhatsApp is not on the
      P30, so it is unseen there; it reads EXTRA_TEXT as the caption the same way. The first test
      saved this trip's video to the P30's gallery (Movies/Bruma). ⚠ **Found:** the only share a
      user can reach is the video. The trophy picture is hidden since T-327 (`SHOW_SHARE = false`,
      the lead), so its caption is wired but dormant and unseen; that picture carries no app name
      either (the old card that printed it went in T-327). The trip totals (T-358) go to our
      inbox, not to friends, so they get no link. **In version 19 (1.0.2, T-360), live on Play 9 Dec.** Left: see the caption in WhatsApp on a phone that has it.
- [ ] **T-354** **The home map's lit roads as one polyline (7 Dec, the lead: "build it").** From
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
      researching other ways to draw the roads", then "build it").** The expo-maps patch takes
      `tiled`, `edgeColor` and `edgeScale` on a polyline: every tiled line goes to one painter
      (`LitTiles` in `GoogleMapsView.kt`), a Google `TileOverlay` that paints 256 dp tiles on the
      phone (Android Canvas, PNG), all edges first and then every line, round ends and joins
      everywhere, dashes (30/22 px, square ends) from tile zoom 13; below every polyline. The home
      map (`NativeMapScreen`) sends two tiled lines from `litRoadLines`: the surface with tunnels
      laid in as gaps, and the tunnels and cable cars dashed; the edge is `TRACE_PAINT`'s casing at
      its width ratio (white 0.9 at twice the width on the light map). Trip viewer and film unchanged
      (polylines). **Measured** (plain builds, P30): the bare prototype, four zoom runs alternated
      with T-354: 55.3 to 56.4 fps, no stall over 50 ms; T-354 50.3 to 57.2 with 6 stalls. With
      edge and dashes as two overlays, four runs alternated: 53.1 to 55.1, 2 stalls; T-354 47.2 to
      49.7, 8 stalls. **The final build** (one painter), three runs: 52.3, 55.7, 56.1, 1 stall; pan
      58.8. **Found on the way:** as two overlays the surface's white edge ringed every tunnel
      mouth, and the south coast read as beads at island view; one painter fixed it. **Seen on
      the P30:** island view clean; near Madalena do Mar the tunnel dashed with its edge, the road
      beside it solid (`tools/out/t355-madalena-tunnel-2026-12-07.png`). For about a second after
      a zoom the line shows thicker (the previous level's tile stretched). At island view the line
      reads heavier than the polyline did (a tile is shown up to twice its size between levels).
      **On the P30 7 Dec** as a field build (backup `p30-2026-12-07-before-t355`, integrity ok,
      recording on, no crash). ⚠ Not in Play. Not checked: the LEGACY renderer (emulator), a road
      lit while the map is open (a new painter is made, so the tiles should repaint). To judge:
      the look and the zoom by hand, and whether the island view is too heavy.
      **The lead, 7 Dec night:** *"overall the performance is good"*, three flaws. (1) Lines
      vanish for a moment at each zoom: Android's PNG encoder took 60 to 110 ms a tile (probe
      build, P30) on Google's 2 or 3 tile threads. Now a PNG of our own at zlib's fastest level,
      ~25 ms, and an LRU of painted tiles (24 MB) so a pinch back shows them at once. (2) Lone
      pieces: **not the tiles**, the matcher; T-354 drew them too. 19 of 1,110 lit lines touch no
      other (2.7 km of 393), most from slow walks in Funchal's old town, matched as separate
      chains 5 to 8 min and 30 to 170 m apart, past `MAX_BRIDGE_S` (5 min); fixes about one a
      minute at 20 to 50 m there. Not changed here. (3) Chubby zoomed out: Google shows a tile from
      its zoom to the next (camera 9.44 takes zoom 9 tiles, seen at 1.36x), so below tile zoom 13
      the line is painted at 0.75 of its width and without the edge. Measured (plain build, three
      zoom runs): 56.5, 55.9, 55.6 fps, **no stall**; pan 58.4. On the P30 (backup
      `p30-2026-12-07-before-t355-probe`, integrity ok, recording on, no crash).
- [ ] **T-351** **Lit roads: tunnels dashed again, and a white edge (7 Dec, the lead: "build it").**
      From `docs/lit-roads-look-research-2026-12-07.md` (Calheta: the orange ran beside Google's
      road because it was a tunnel, drawn solid since T-278). Home map only: `packLitRoads` lays
      tunnels in as gaps, so every round end stays where T-278 put it, and draws them as one dashed
      line; an edge in `TRACE_PAINT`'s casing colour (white 0.9 light, dark 0.7 night) at twice the
      line's width under every line. ~180 polylines on the lead's map, was 89. Trip viewer, film
      and share card unchanged. ⚠ **Field build, for the lead's eye, not in Play.**
      **On the P30 7 Dec 16:44** (field build of 5ea1a58, backup `p30-2026-12-07-before-t351`,
      integrity ok). **Seen:** the edge renders right, an even white rim (the 14 Aug failure is
      gone); tunnels dashed from Paúl do Mar to Estreito da Calheta, over Google's own tunnels.
      ⚠ **Too slow at the island view.** `measure-map-frames.sh`, plain (non-debuggable) builds,
      same view, same phone: island view **57.2 fps before, 19.2 with T-351**; dashes alone 29.8,
      the edge alone 29.9 (opaque edge 29.9, so not the alpha), the tunnel line solid instead of
      dashed 52.6. Street zoom (*Centrar*): 58.8 before, 53.1 with it. So the dash pattern is
      the dear part, and the edge costs as lines, not as alpha: past the frame budget each frame
      snaps to 33 or 50 ms. Not shippable as is. The cheap way out, not built: a zoom floor per
      line in the expo-maps patch (`visible`, and the dash pattern only above it), so the island
      view draws what it drew before and the dashes and edge appear from town zoom.
      **Unwired 7 Dec (the lead: "put it back"):** `NativeMapScreen` is back to its pre-T-351 form
      and the P30 back on a field build without it; `packLitRoads`, the `hidden` gaps and the width
      scale stay, tested, for the next attempt. The lead's bar: *"the answer visually needs to also
      answer and be solid performance wise"*, so the next attempt comes with its fps.
- [ ] **T-333** **Turn on R8 for release builds. ⚠ Play's deadline: February 2027 (seen 3 Dec).**
      Play Console on vc15: *"A otimização de código DEX está abaixo do nosso limite"*, obfuscation
      1%; any category under 25% may cost visibility and publishing features after the deadline.
      Cause: `enableMinifyInReleaseBuilds` defaults to false (`app/android/app/build.gradle:69`,
      Expo's default), so 42.4 MB of DEX ships unshrunk. Fix: set `android.enableMinifyInReleaseBuilds`
      (and resource shrinking) through the Expo config so prebuild keeps it, **with obfuscation on**
      (`-dontobfuscate` would leave the failing category at 1%). The AAB carries the mapping file,
      so Play's crash reports stay readable. ⚠ The risk: R8 drops code reached only by name at
      runtime and the crash appears only in release. Most exposed: the recorder, the Android alarms
      (T-295), the motion wake (D-106), the location service, the film module (T-329). Order:
      build and `smoke-release.mjs` on the P30, then **two or three real trips as a field build**
      against SensorLogger, then Play. Start in December. Play also suggests AGP 9 (we are on
      8.12): not needed for the deadline, leave it. **Not in vc16** (lead, 3 Dec): its own version.
      ⚠ **Found 4 Dec, needs a keep rule:** expo-task-manager saves the consumer's class name and
      restores it with `Class.forName` (`TaskService.java:561`). expo-location keeps its own
      consumers; our `MotionWakeTaskConsumer` has no rule, so R8 would rename it and the saved
      motion wake would not come back. Receivers in the manifest, Expo `Module` classes and `Record`s
      are already kept by AAPT and expo-modules-core's rules.
      ⚠ **Second check (4 Dec), every native library swept** for lookups by name: one more at risk.
      `AppLoaderProvider.kt:34` reads `expo.modules.adapters.react.apploader.RNHeadlessAppLoader`
      from a manifest `meta-data` value and calls `Class.forName`; that is how a background task
      starts the app with no screen open. Its only rule keeps the constructor, not the class name,
      and manifest `meta-data` values are not kept by AAPT. Keep it by name too, in the same rule
      file. The rest are safe: Expo's autolinking, React's delegate fields and SQLite's native
      bindings have rules, expo-localization reads an Android system class, and a constant string
      in `Class.forName` is followed by R8 itself. **After the build, look both names up in
      `mapping.txt`**: each must map to itself, or the rule did not take.
      **Plan (4 Dec):**
      1. *Baseline* (desk, before any change): from the current release build, DEX size, APK size
         for arm64, and the AAB size, so the gain is measured, not guessed.
      2. *Config* (desk): in `app.json`'s `expo-build-properties`: `enableMinifyInReleaseBuilds`,
         `enableShrinkResourcesInReleaseBuilds`, and `extraProguardRules` keeping
         `expo.modules.activitytransitions.MotionWakeTaskConsumer` by name. `android/` is
         generated, so nothing is edited there; prebuild, then check `build.gradle` carries it.
         Build; read R8's `missing_rules.txt` and warnings; confirm `mapping.txt` and that the AAB
         holds `BUNDLE-METADATA/com.android.tools.build.obfuscation/proguard.map`. Tests stay green
         (they do not see R8; that is why steps 3 and 4 exist).
      3. *Play's score first* (lead uploads): the AAB to **internal testing** only, to read the
         new DEX percentages before spending trips on a build Play still flags.
      4. *P30, desk* (backup first): install **over** the live version, not fresh, to test the
         saved motion wake across the update. `smoke-release.mjs`, then by hand: the wake armed
         (logcat, no *"Task consumer … failed"*), a follow-up alarm firing, the location service,
         the film export, the paid unlock and restore (expo-iap), notifications, *Licenças*, the map.
         A fresh install on the emulator for the first run.
      5. *Field* (lead): two or three real trips against SensorLogger. Pass: within-10 m in the
         range of recent trips (86 to 97%), every stop sleeps, quiet nights, no crash.
      6. *Release*: version bump, AAB, smoke, the lead's upload; watch Play's crash reports for a week.
      Undo: drop the two flags and rebuild. Target: steps 1 to 4 by mid December, trips over the
      holidays, release early January, a month before the deadline.
      **Steps 1 and 2 done (4 Dec, from 0570787, the vc16 source).** Baseline vc16: AAB 71.2 MB,
      DEX 40.5 MiB in 4 files (Play's 42.4 MB). With R8: **AAB 64.7 MB, DEX 11.3 MiB in 2 files
      (−72%)**, 92% of classes renamed (15,352 of 16,729), so obfuscation should clear 25%.
      `MotionWakeTaskConsumer` and `RNHeadlessAppLoader` map to themselves in `mapping.txt`; no
      `missing_rules.txt`; the AAB carries `BUNDLE-METADATA/…/obfuscation/proguard.map`. The only
      build warnings are the release manifest's old `tools:remove` notes. 1 min 44 s.
      ⚠ **Not in `app.json` yet, on purpose:** vc16 awaits upload, and a rebuild of it from `main`
      must not pick R8 up. This build passed `-Pandroid.enableMinifyInReleaseBuilds=true
      -Pandroid.enableShrinkResourcesInReleaseBuilds=true` on the command line, and the two keep
      rules sit in the generated `android/app/proguard-rules.pro` (inert while minify is off; a
      prebuild would drop them). Once vc16 is live, both move into `expo-build-properties`
      (`extraProguardRules`). Saved: `Madeira-fieldwork/apks/r8-test/` (AAB and mapping), versionCode
      16, **not for Play**: step 3 needs versionCode 17, and if the trips pass that same 17 can be
      promoted from internal testing to production.
      **Step 4 done at the desk (4 Dec, 15:35, P30).** Field build with R8 (arm64 APK 39.1 MB
      against 50.3), backup `p30-2026-12-04-before-r8` (database and `TaskManagerModule.xml`),
      installed with `install -r` over the vc16 field build, data kept. The saved tasks name their
      consumers by class (`"consumerClass":"expo.modules.activitytransitions.MotionWakeTaskConsumer"`
      in `shared_prefs/TaskManagerModule.xml`): all three came back, geofencing jobs ran at
      15:35:22, a `madeira-motion-wake` intent was handled at 15:35:30, the location service
      foreground, no error-level line from the app's process. `smoke-release.mjs` passes (every
      screen). The film's *Fazer o vídeo* opens and its MapLibre preview draws (one screenshot);
      **not pressed: *Guardar na Galeria***, which would replace one of the two videos the lead
      saved, so the encoder and MediaStore save are still unseen. **Also still unseen:** a
      follow-up alarm firing under R8 (needs a real stop), the paid unlock's purchase and
      restore, a notification. The P30 now runs the R8 field build; to put vc16 back, rebuild the
      field APK without the two `-P` flags (no vc16 field APK was kept) and `install -r` it.
      **Video save seen under R8 (4 Dec 15:43, the lead's yes):** *Guardar na Galeria* on the whole
      trip encoded and saved, *Substituiu o vídeo desta viagem*; the file decodes end to end (613
      frames, 20.4 s, 1080×1920, as the one it replaced) and a frame shows the trip drawn. The
      replaced video is kept in the backup's `gallery-videos/`. ⚠ **Found along the way, not R8:** a
      replaced video keeps its old file name (`Gallery.kt:31` writes into the old entry), so it
      reads *…a 25 de novembro* while the video says *…a 4 de dezembro*. **Fixed the same day**
      (the lead: "fix the video file name too"): after writing over the old entry, `Gallery.save`
      renames it to the new name; a refused rename keeps the old name and never makes a second
      copy. Seen on the P30 (R8 field build with the fix, 15:48, backup
      `p30-2026-12-04-before-r8-namefix`): the file became *…a 4 de dezembro de 2026.mp4*, still one.
      **Step 5 started 4 Dec:** that build is on the P30 for the trips; what to do is the field
      log's *Next test*.
      **Overall check, 4 Dec 16:10:** 1,374 tests pass, typecheck clean; both backups pass
      `integrity_check` (31 trips, 61,326 fixes, 32 stamps). Every class named by string in the
      merged manifest (startup initialisers, Firebase registrars, the app loader) and in the P30's
      `shared_prefs` (the three task consumers) maps to itself. ⚠ The P30's last real trip was
      24 Nov: the next one is version 16's first outing too, so a failure there needs a field
      build without the flags before it is put on R8.
      **Trip 1 of step 5, 5 Dec (field log):** 94.3% within 10 m over 39.8 km; the motion wake,
      the follow-up alarms, two stops slept and a stamp notification all seen under R8; no crash.
      Found, both older than R8: the departure lag (about 400 m dark at 11:01), and a burst of 30
      JavaScript starts at home at 05:50 with GPS every 6 s for 7 min (also on 7 to 23 Oct). One or
      two trips left. **From 5 Dec 12:36 the P30's build also carries T-335**, so the trips left
      test R8 and T-335 together, which is what version 17 would ship.
      **Trip 2, 5 Dec afternoon (field log):** a 4.4 km walk in town and a short drive. R8 again
      clean (wakes, alarms, three stops slept, no crash) and T-335 quiet at home (2 fixes in 2.5 h).
      The walked track was only 57% within 10 m, from rough fixes in the old streets, a slow stroll
      slept as a stop (16:36, *within 153 m for 12 min*) and the known departure lag; none of it R8
      or T-335. **R8's pass criteria are met on two trips;** a third is optional.
      **Step 6, 5 Dec evening (vc16 live, the lead):** R8 moved into `app.json`'s
      `expo-build-properties` (minify, resource shrinking, `extraProguardRules` with both keep
      rules), versionCode 17 (fb7f22a); `npx expo prebuild` (not `--clean`) wrote both flags into
      `gradle.properties` and the rules as a marked block. ⚠ **Found in the prebuild:** the launcher
      icon and splash logo in `android/` were not A2 (`app/assets`, the Play listing's icon) but an
      island with inner white lines that no commit records; vc16 shipped it. The prebuild restored A2.
      **`bruma-0.1.0-vc17.aab`** (`Madeira-fieldwork/apks/`), SHA-256 `adb4ff7d…320344`, 64.7 MB,
      upload key `87:5F:7F…47:61`, four ABIs, DEX 11.3 MiB in 2 files, both names kept, Play's map
      inside; mapping beside it. Carries T-335, the video name fix and T-336. Notes
      `store/release-notes/vc17.txt`. Field build of the same commit on the P30 (backup
      `p30-2026-12-05-before-vc17`): smoke passes, the three task consumers saved by name. **Left:**
      the lead uploads it to **internal testing** and reads the DEX score; if it clears 25%, promote
      the same 17 to production. **Rebuilt as 1.0.0 (the lead, 5 Dec; T-336 item 4):**
      **`bruma-1.0.0-vc17.aab`** from ae10050, SHA-256 `81bfadfa…a7af9a`, the same checks
      (key, four ABIs, DEX 11.3 MiB, both names kept, map inside), mapping
      `bruma-1.0.0-vc17-mapping.txt`; the 0.1.0 one renamed `…-OLD-version-name-do-not-upload`.
      Field build of ae10050 on the P30 (backup `p30-2026-12-05-before-vc17-1.0.0`): smoke passes,
      Settings reads *Bruma · Versão 1.0.0 (17)*.
      **Play's verdict on internal testing (5 Dec, the lead's screenshot): DEX optimisation *Alta*,
      obfuscation 90% (was 1%), uncompressed DEX 11.8 MB (was 42.4).** R8: full mode and resource
      shrinking ticked; *optimised resource shrinking* and *class repackaging* not, both optional
      (Play ties the best results to AGP 9, which the deadline does not need). Play found the
      mapping inside the bundle by itself. **The lead promoted 17 to production on 5 Dec; live on Play the same day.** Left: a
      week of Play's crash reports (*Falhas e ANRs*), then close this task.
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
- [ ] **T-325** **The passport's front page, and an island you can use (the lead, 23 Nov).** The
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
- [ ] **T-322** **Review stamps that sit on top of each other (the lead, 23 Nov).** The lead:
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
- [ ] **T-321** **A slow departure on a stale *still* drops driving to walking (23 Nov trip).**
      After a 36 min stop on driving, the first batch of the drive home (16:21:31) carried the
      stop's own *driving exit, still enter* label from 15:44, 37 min late. The policy's moving
      branch saw 325 m at under 25 km/h and no *driving* label, so driving fell to walking; fixes
      54 s apart, the chain dropped, about 3 km dark from the stop to 16:28. The still check put
      it back at 16:26:34. A *still* label is not evidence of walking, and the label rule says it
      may only make the rate denser. Candidate fix: out of driving, a move goes to walking only on
      a *walking* label (or a fresh *still* after the move started); otherwise it stays driving.
      Needs a replay fixture from `p30-2026-11-23-after-trip`. Awaits the lead: the app is live,
      so a recorder change is now a Play update.
      — **Built the same evening (the lead's yes).** Out of driving, a move whose moving fixes
      *and* newest fix are all labelled still stays on driving (*still by an old label, so no
      walking*). Each fix carries the label in force at its own time, so at an arrival the road
      fixes say driving and only the parked ones still: those lower as before. The broader rule
      (any still label) was rejected: over the P30's 38 real driving-to-walking drops it kept 10
      arrivals on driving, which had slept within 1 to 20 min on walking, the same day a stop on
      driving stayed awake 36 min. The narrow one changes 5 of 38: today's and four October walks
      after parking under a lagging still (Doppler spikes of 6.6 to 7.8 m/s there too, so speed
      does not separate them). Cost: those walks stay on the denser rate until a walking label;
      no road lost. Replay fixture `departure-stale-still-2026-11-23` (fails before, passes
      after). 1,318 tests. Not in the Play build.
      — **24 Nov trip: 17:28 and 20:04 left a stop out of a *still* label and raised driving;
      nothing dropped to walking.** Not the exact case (those were raises, not a drive held), so
      still to see the narrow rule fire.
      **9 Dec:** the rule keeps driving, and an unchanged profile is not written to the diary,
      so the diary cannot show it firing; only a replay of a departure's fixes can.
      **9 Dec replay** (today's rule at every logged batch on driving since 23 Nov 17:09, backup
      `p30-2026-12-09-before-t362`): 68 batches on driving, the rule fired at none; the replay's
      two drops to walking match the two the phone logged (24 Nov 17:08, 5 Dec 17:53). No
      departure since has carried a stale still, so still to see it fire on a trip.
- [ ] **T-320** **A first-run tutorial with a selling point (idea, 23 Nov).** The lead's idea:
      three or four picture steps before the permission cards, the last one the founder stamp and
      the launch price. Written up with its constraints (Play's disclosure order, no gate, D-110)
      and four open questions in `docs/first-run-tutorial-idea.md`.
      **Built 1 Dec (D-113, the lead's answers: show only, real screens, once plus Settings).**
      `onboarding/tourModel.ts` (pure, 4 tests: counts from content and `FREE_STAMP_ALLOWANCE`, the
      founder page only while its window is open, in the unlock sheet's own words, the launch price
      under it while it lasts, never a price), `onboarding/Tour.tsx` (swiped pages, *Saltar* on
      each, one button that only moves on), shown by `App.tsx` before the welcome card when
      onboarding is due and `tour_seen` is not set, and from Settings, *Ver a introdução outra
      vez*. Pictures: three crops of the demo database's screens with no words of their own
      (`app/assets/tour/`, 171 KB); the founder stamp drawn by `MedalArt`. `launchPriceEndMs`
      moved to `founder.ts` so the sheet and the tutorial share it. **Seen on the P30 from
      Settings**, all four pages and their screen reader labels (`tools/out/tour-p30-2026-12-01.png`).
      **First run seen 1 Dec, the same day** (`tools/out/first-run-check-2026-12-01.png`). Emulator
      (`madeira` AVD, x86_64 field build, its old non-debuggable copy uninstalled, nothing
      recoverable lost): a fresh install opens on the tutorial in English, *Skip* leads to the
      welcome card, then the background-location disclosure card, with no Android dialog before it
      (T-311 holds). P30 (the lead's go-ahead; force-stopped, backup
      `p30-2026-12-01-before-first-run-check`, `onboarding_completed` set false in a pulled copy and
      pushed back): the tutorial opened by itself, its four pages, then the one card still due on
      that phone, *Mantém o Bruma acordado* (1 of 1, no welcome since location is granted). That
      card was not answered (the lead's to decide); the flags were set back the same way, and the
      app state compared with the backup: only `tour_seen` added. Recording seen resuming.
      Found: the P30 is **not battery-exempt** (the card is still due), and on that card the
      *Recomendado* badge breaks as *Recomendad* / *o* at the P30's width; neither is from T-320.
      **The badge fixed the same day (the lead):** in a two-button replica the answer to pick takes
      1.5 of the row to the other's 1, with 12 dp padding, and the badge stays on one line (shrinks
      to 85% before it would break). Seen on the P30 by the same flag reset (backup
      `p30-2026-12-01-before-badge-check`, card unanswered, state compared after: nothing added). The welcome card after it still says stamps and roads
      again, in its own words; left for the lead to judge.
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
- [ ] **T-317** **Store screenshots from a modelled month (22 Nov, started).** `tools/make-demo-db.mjs`
      writes 11 day drives routed on `content/roads.json` through named places (nobody's movements,
      D-016) into a copy of the app's database: 243 km, 43 of 81 stamps (awarded where a drive
      crosses a geofence), unlocked, every stamp marked seen. The app matches the fixes itself.
      Captured on the `madeira` AVD at 1080x2340 / 480 dpi with Android's demo status bar
      (`tools/out/demo-db/shots/`), framed in split block style 1 (`tools/out/store-shots/`,
      `?panel=N` renders one at 1080x1920). Found: (1) the emulator that was running was
      `nightlog-api36`, not ours; restored. (2) The passport's Share is slow on the emulator, not
      broken: nothing after 12 s, the share sheet open by 60 s (export log: 11,003 fixes, nothing
      to mask); time not measured closer, nor on the P30. Panel 5 is the app's own share picture,
      pulled from its cache (`Bruma-<date>.png`, 3240 x 5760), headline *Share the island you've
      collected*. (3) The trip list, and with it the day viewer, appears only with two trips. (4)
      Forte de São João Baptista is in Porto Moniz; Portela's road is not connected in the graph.
      **23 Nov: PT and DE done** (`tools/out/store-shots/{en,pt,de}-1..5.png`, 1080x1920, and
      `sheet-<lang>.png`), the app's language set through its `language` row. The generator now
      dates the last drive today and stores the Levada Nova da Calheta question as answered.
      Shifting the demo a day on the device was refused by `raw_fix`'s append-only trigger, as it
      should be (the shell then ran the other updates; the database was regenerated). Seen in DE:
      the stamp page's *Auf der Karte zeigen* wraps to two lines and touches the button's edges.
      Headlines 1 and 2 reworded by the lead's choice (23 Nov): *Every road you travel, lit up.*
      and *Put your phone away. Your map fills in by itself.* (the app's own onboarding promise;
      PT and DE follow its wording, `onboarding` done screen). The headlines live only in
      `tools/out/store-shots/index.html`, which is not committed.
      **Screens redone (lead, 23 Nov: panels 1 and 2 were the same map, panel 5 looked broken).**
      Panel 2 is now Funchal's streets close up with the app's own *Recording your trip*
      notification over it; panel 5 is the day viewer, headline *Relive any day, then share it.*
      The day viewer needs the passport's trip list, which needs two trips **with matched road**,
      and the app matches only the running trip: the generator now also writes
      `<out>-step1.db` (the first two days, running) and `<out>-step2.sql` (end it, add the rest),
      so the app matches trip 1 before trip 2 exists, as a phone would have.
      **23 Nov: on bruma.lol** (the lead's go): the English set as `site/screenshots/1..5.jpg`
      (600x1067), tiles 9:16; the template is kept as `tools/store-shots.html`. The intro said
      *your trip never leaves your phone*, the phrase i18n.test.ts bans (the phone's own backup
      can copy it); now *your trips are never sent to us*, the policy's wording.
      Left: Play upload (the lead's). PT headlines approved by the lead, 23 Nov evening.
      **23 Nov evening: upload-ready** in `store/screenshots/{en,pt,de}/1..5.png` (1080x1920,
      RGB, no alpha); the October set (four raw captures, *1 / 80*) removed. The live listing
      still showed that October set. Its description and *What's new* still say the trip stays
      on the phone, the phrase the site dropped (the phone's own backup can copy it).
      **9 Dec:** `store/listing/*.txt` rewritten (b3e149d): *your route is never sent to us*, the
      totals ask named, no counts. Left: the lead pastes them and the screenshots into Play.
- [ ] **T-313** **A driven road left dark by a GPS bad patch (21 Nov, Poiso to above Parque
      Ecológico, 1.8 km).** The lead: treat it seriously. Research in
      `docs/research-broken-line-2026-11-21.md`: a join along the road when every fix between two
      chains lies within 150 m of it fixes this case and changes nothing else on 16 iPhone days.
      **Built 2026-11-22** (the lead: "Yes, build it"): `corridorBetween` in `mapMatch.ts`, joined
      after the tunnel test in `joinAcrossBreaks`; every usable fix in the gap counts, stopped
      ones too, and a gap with no fix is not joined. `MATCHER_VERSION` 6, so every trip is
      rematched once and 21 Nov lights on the phone. Tests: the bad patch joined, two minutes
      120 m off joined, 250 m off kept apart; the first two fail with the join off, the last
      with a 300 m corridor. ⚠ A two-minute patch is needed in a test: fixes with no road in
      reach break a chain only after `OFF_NETWORK_BREAK_S` (90 s). 17 iPhone drives unchanged
      but 21 Nov (recall 94.8 to 96.6% within 30 m). 1,287 tests. Next: the parallel-road
      choice at Ribeiro Frio (13:03).
      **9 Dec, the parallel roads measured** (research doc, last section): minor roads 1.5 times
      dearer when driving lifts 945 km of iPhone drives from 89.20 to 89.57% within 10 m, no day
      down over 0.1 point, but **does not fix Ribeiro Frio**: the car stood there two minutes on
      fixes nearer the old road, and a cost per metre has no say over a stopped car. Not built;
      the lead's call (a matcher change rematches every trip and ships as a Play update).
      **Built 9 Dec (the lead: "Yes, build it").** `MODE_COSTS.driving` gives `r` 1.5; the
      emission penalty now needs a cost of 2 (`MODE_EMISSION_MIN_COST`), so footways and levadas
      keep it and minor roads do not. `MATCHER_VERSION` 7: every trip rematches once. Two tests: a
      car between a main road and an old road 30 m beside it lights the main road (lit the old
      one before), and a car on the old road still lights it. The 22 iPhone days on the real code
      match the prototype exactly (by car 89.57% within 10 m, was 89.20%). ⚠ The synthetic drives
      lose a little at any cost over 1 (town recall 97.4 to 97.0%, automatic 95.0 to 94.3%): their
      routes take minor streets more than real ones. 1,414 tests. Not in Play.
      **On the P30 9 Dec 17:34** (the lead: "Yes, install it"): field build of 5285da1 (also
      carries T-314/D-117), `install -r`, debuggable; backup `p30-2026-12-09-before-t313`
      (integrity ok, 139 chains on version 6). All 140 chains rematched to version 7 within a
      minute of opening (17:35:46). Road lit once, all trips: 393.3 km before, 389.0 km after
      (4.3 km less: road lit beside the road driven, by the iPhone days' precision). Left: see
      it on a drive.
- [ ] **T-314** **When should a trip end?** (`docs/trip-ending-question.md`). Trip 31 ended by
      three quiet days on 21 Nov and the lead read it as data lost; folded back by hand the same
      evening. **B done 2026-11-22** (the lead: "Yes, do that too"): `INACTIVITY_END_MS` null,
      silence never ends a trip; tests rewritten to keep the rule's shape for when a silence
      comes back. On the P30 since 10:49 (backup `p30-2026-11-22-before-t314`). Still open: C,
      everything adding up across trips. **9 Dec: C drafted for the lead to veto** (the lead: "Yes,
      draft it"), five questions with recommendations in `docs/trip-ending-question.md`.
      **The lead: "All as recommended" (D-117). Built 9 Dec:** `acrossTrips` (pure, `freeTier.ts`,
      4 tests) and `progress/everyTrip.ts` feed the passport, map button and pins, progress, medals
      and unlock sheet; `runAwardPass` writes a revisit but does not announce it or ask about it;
      `roadLinesFor(trip, fixes, others)` lights every trip, merged by edge, the others read from
      `matched_chain` (matched once if never matched in this version). Trip list, viewer, film and
      totals unchanged. 1,414 tests.
      **On the P30 since 17:34** (the Ongoing work session's build of 5285da1, with T-313). Found
      there: trips 1 to 29 (August tests, no road) keep a resume point of minus infinity, so the
      other trips' reader took them as never matched and rematched them each launch; now judged by
      the matcher version. **Measured** (zoom, three cold starts, debuggable build): 46.9, 51.0,
      52.6 fps, one stall over 50 ms; T-355's plain build gave 52.3 to 56.1. ⚠ Not a test of more
      trips: on the P30 the other trips add one short stretch (trip 30), and the map drew 1,090
      lines against 1,142 before (T-313 rematched trip 31), so the gap is the build and T-313, not
      C. A phone with two real trips is still to see.
- [ ] **T-311** **Play rejected version 13 for production: "Declaração em destaque inadequada".**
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
      times make the day photo less pleasing; the film lags, loses the line out of frame, shows
      blanks in tunnels and lingers where more time was spent). **Photo done and seen on the P30
      2026-10-19:** no tags and, since the same evening, no stamp dots either (the lead: "remove
      the time dots"), so the tap that named a stamp went with them; the *Horas* pill shows
      every time, the share follows the pill. **Film built and measured 2026-10-19, not yet
      watched by the lead.** Measured on the lead's trip first (`tools/film-check.mjs`, numbers
      only): the pen ran 10 to 60 km of road a second (it advanced a road point per step); half
      the whole-trip film, 7 of 14 s, redrew road already drawn; 42 of 46 jumps under 1 km were
      holes another pass had driven through (a tunnel without GPS one way). Now: the pen is paced
      by ground (`penPath.ts`), road drawn again at a quarter of the cost, those holes filled from
      the pass that has them; the camera is a target every 100 ms, smoothed, every box widened to
      hold the pen (`filmCamera.ts`), played by the map on its own frame clock (`playCameraPath`
      in the expo-maps patch) instead of six eased moves; the line grows 30 times a second, not 10.
      After: new road at one speed (p10 = p50), redrawing 3.5 s, jumps under 1 km 6, the pen in
      frame in every sample of the whole film. P30 (`tools/measure-film-frames.sh`): the day
      film 56 fps, no gap over 50 ms; the whole trip 44 fps, no gap over 66 ms. **For the lead:**
      4 holes are on every pass, so the map has them too; closing them is the matcher's
      `MAX_BRIDGE_S`, a separate decision. Stamp cues and `filmPaint.ts` removed (the film shows
      no stamps since 17 Oct).
      **Second round, same evening (the lead: "the tunnels are still skipped", "the camera must be
      more smooth"):** the two drive-speed holes left (2.0 km in 119 s, 3.4 km in 149 s) were not
      silences: GPS inside put the car on roads over the hill, and the chain broke at the portal
      (an accepted surface fix with no way on, or the far carriageway). **Provisional (tier 2):**
      the matcher now joins two chains under `MAX_BRIDGE_S` apart when the short way between them
      runs through a tunnel (`joinThroughTunnels`, `MATCHER_VERSION` 5); on the lead's trip 2
      joins, lit 263.3 to 267.3 km, the P30 shows 267 km after rematching; synthetic scores
      unchanged. The camera judder was its speed changing in a step at every 100 ms target (up to 5
      dp per frame per frame, `film-check`): now a Gaussian centre, a held-then-smoothed size, a
      monotone cubic sampled at 60 points a second, and the pull-back begun 0.6 s before the last
      stroke from the moving camera. p99 0.2 to 0.4, max under 0.75; pen in frame throughout; P30
      day film 54 fps, whole trip 46.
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
- [ ] **T-187** **The project lead's own actions:** ✅ **domain bought 2026-09-25: `bruma.lol`**, for a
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

### ⚠⚠ 2026-09-27: the map lights roads, not GPS positions (D-093)

- [ ] **T-246** ⚠ **The field outing that tunes D-093** ⇠ T-245 ⚠ **the project lead, outdoors**
      ✅ **Automatic recording with the app closed, 2026-10-11 to 16 (review F1, D-106):** failed
      on 11 Oct (Expo's background hold; no GPS from the low-power providers), passed on 12 Oct
      with the GPS (94.5% once awake, slow start, Huawei warning), failed on 12 Oct evening with
      Wi-Fi at home (a drive unseen), then the **motion wake**: 13 Oct 97.7%, 15 Oct 89.6%,
      16 Oct 90.1% within 10 m, about 97% within 30 m, every start woken by motion. Field log
      has each trip. ⚠ 17 Oct 83.1%: two faults in switching modes, fixed that evening
      (`profileSinceTs`, `raiseProfile`); **left:** a day out with stops to confirm them.
      ✅ **(3) partly, 2026-10-08: a motorcycle ride as an outing, against SensorLogger** (iPhone 15,
      1 Hz, `compare-sensorlogger.mjs`, 17:32 to 18:31): **of what was lit, 99.6% within 10 m of the
      ridden track** (median 1.8 m); **of what was ridden, 93.7% lit within 10 m, 95.8% within
      30 m**; the P30's fix against the iPhone's at the same second, median 4.1 m, p90 7.7 m.
      **One miss, 790 m at the start:** the outing was started at the gym, still, so the profile was
      `stationary`, and 1 min 41 s passed unsampled until movement switched it. **Fixed:** a walk
      never samples as `stationary` (`recorderControls.effectiveProfile`, tested). No tunnel was
      ridden, so the VR1 case is still open.
      ✅ **Second ride, 2026-10-09, the fix confirmed** (outing started standing still at 10:56 UTC,
      fixes every 5 to 15 s from the press; rode off 11:00:39, first metres recorded): **lit vs track
      100.0% within 10 m** (median 1.8 m); **track vs lit 99.5% within 10 m, 100% within 30 m**, no
      stretch missed; same-second fix error median 6.7 m. Stamp *Praia dos Reis Magos* on the way
      (268 s, confidence 0.30). **VR1 tunnels** read from the 2026-10-04 drives: each direction on its
      own carriageway; drawn dashed since `679447e`.
      — On the P30 with the T-245 build: **(1)** a 20 to 30 minute walk in Funchal as an outing
      (*Começar passeio*); **(2)** a similar walk with automatic recording only; **(3)** a drive
      that goes through at least one VR1 tunnel. Then pull the database (field build, `run-as`)
      and run `node tools/eval-matching.mjs --db <copy> --svg <outside the repo>`.
      — **What it answers:** how far dense fixes sit from the mapped street (the brief's cause 3);
      whether OSM's geometry sits on Google's roads at street zoom; every threshold in
      `mapMatch.ts` and `motionGate.ts`, all of which say *NOT TUNED*.
      — **Also measure the start latency of automatic recording:** on walk (2), how many metres
      from the door to the first fix? The stationary profile samples every 5 minutes or 100 m, and
      WalkNYC admits its passive capture misses *"the first 2-3 blocks"* (teardown item 17). This
      number decides whether the *Começar passeio* question (asked 2026-09-27) needs the button.
      — ⚠ Automatic recording samples every 30 s at balanced accuracy, the matcher's weakest case
      on synthetic trips; if (2) is poor, T-034a (denser sampling while moving) is the lever.
- [ ] **T-248** **The step counter for canopy gaps** ⇠ T-246 — same permission (D-094); reading
      Android's cumulative `TYPE_STEP_COUNTER` across suspended batches needs native work. Worth it
      only if the outing shows levada stretches with no fixes.

### The monetisation build (`docs/monetization-execution-plan.md`, D-089, D-091)

Tasks T-232 to T-239 and T-156a to T-156e, added here as each starts. The plan's §1.3 is this
section's definition of done.

- [~] **T-156b** ✅ **Code and tests 2026-10-04; not yet run on a phone.** **The store adapter**
      (plan §5 Phase 2, D-091). `expo-iap` **5.8.2**, exact. `entitlement/storeBilling.ts` is the
      only importer: connect, price, owned purchases, start a purchase, acknowledge, listen.
      `billingOutcomes.ts` (pure) maps the library's error codes to the closed outcome set of §4.3
      and its purchases to `StorePurchase`; `storeBilling.web.ts` scripts the store for the
      workbench, and the compiler checks it matches the real one. **Product ID `passport_madeira`**
      (chosen with the project lead, permanent) is a top level `productId` in `content/pois.json`,
      not inside `destination` as §4.2 sketched: `destination` is already a string the reveal
      reads. The validator fails a pack without one. **Tests (920):** codes to outcomes; an absent
      acknowledgement reads as unacknowledged; only one file imports the library; acknowledge is
      non-consumable; no verification service is called. The last three were proved by breaking
      the code on purpose. `BILLING` in the release APK, read with `aapt`.
      **Found along the way:** `billing-unavailable` is ambiguous (no Play Store, an old one, or a
      country Play does not sell in), so T-156d must not say the phone has no Google Play.
      Google's billing library brings its logging transport (`docs/dependency-audit.md`),
      unmeasured. `tools/build-licences.mjs` crashed on T-247's local module (no `package.json`);
      it now skips the app's own modules, and the list is regenerated (287 packages).
      **Left:** nothing calls the adapter until T-156c, so it has not run on a device. A release
      signed with the upload key cannot install over the P30's debug-signed build; **the P30's
      database was pulled first** (`Madeira-fieldwork/p30-2026-10-04/`, 16,267 fixes, SHA-256,
      integrity ok) so the uninstall that switch needs loses nothing.
- [~] **T-156d** ✅ **Code, tests and workbench 2026-10-04.** ⚠ **Waiting on OQ-8** (the project lead
      reads the Portuguese aloud) **and on the sheet being seen on a phone.** **The unlock sheet.**
      `entitlement/unlockSheet.ts` (pure) decides text and buttons for each state: offer (Google's
      price or none), working, pending, offline, unavailable, failed, unlocked, nothing to restore;
      `stateAfterFailure` maps the store's outcomes. `ui/UnlockSheetView.tsx` draws it,
      `ui/UnlockSheet.tsx` holds the state and talks to `billingSync`. **Entry point: a tinted
      *Unlock to see this stamp* on a locked stamp's place card**, never in a beta build; the
      Settings row is T-156e. **Not done, on purpose:** T-157's one-time passport line (its own notes
      lean towards no prose, the locks already say it; the project lead's call). Medals and the
      founder line are off until T-235 and T-233 exist, so the sheet never offers what the app does
      not have. The hero stamp is drawn muted until paid; whether to show it in full as a teaser
      is open. **Found while writing it:** cancelling Google's sheet arrives while the sheet says
      *waiting*, and the first version stayed waiting forever; a test now holds the return to the
      offer. **Tests (958).** **Workbench:** eight `Unlock:` screens; at 375 px the card is 340
      wide with nothing overflowing and every button 60 dp tall; a locked stamp's card opens it.
      **P30, 2026-10-04 22:25:** with 8 labelled probe awards (database backed up first,
      `Madeira-fieldwork/p30-2026-10-04c`), the passport showed 10 of 80, the card offered *Desbloquear
      para ver este carimbo* and the sheet read **Google's real price, 5,99 €**. **The test purchase
      did not reach payment:** Google's own sheet said *item not found* (`item-unavailable`, in the
      diary), because the internal testing track is **Inativo**: the release was saved, never rolled
      out. Nothing was charged and no card was offered. The sheet showed *A compra não foi concluída*
      as designed. **Found:** after that failure the button lost its price; the price now sits
      beside the state, not inside it, and a test holds it (959). The probes were then removed from
      the live database by their reason, and `stamps_notified` / `stamps_shown` put back, so fixes
      recorded meanwhile were kept; the phone reads 2 of 80 again. **Method, for next time:** stop
      the app, pull `madeira.db*` through `run-as`, change a copy, push it back with
      `MSYS_NO_PATHCONV=1`, delete the device's `-wal` and `-shm` first. The probes also produced one
      *Novo selo* pop-up each (D-096), which `stamps_shown` records.
      ✅ **OQ-8, 2026-10-04:** the project lead read the Portuguese as Brazilian-sounding (no Brazilian
      forms were found; the rhythm read as translated) and rewrote it **in the informal "tu"**
      (*Desbloqueia o teu passaporte*, *Já visitaste 10 lugares. Há 5 carimbos à tua espera.*,
      *Recuperar compra*, *Podes tentar outra vez.*). ⚠ **The rest of the app is still in the formal
      register** (*Abrir o seu passaporte*, the locked stamp's *Desbloqueie...*), so the sheet and
      the card it opens from now speak differently: the project lead's call whether to move the
      whole app to "tu". Seen on the P30: the new text, and Google's price kept on the button after
      a failure.
      ⚠ **Second purchase attempt, after the track was rolled out: still `item-unavailable`.** The
      P30 has two Google accounts and the app has no installer (sideloaded by `adb`), so Play may be
      choosing an account that is not the opted-in tester, or the rollout has not propagated yet.
      **Left:** a purchase that reaches Google's payment sheet.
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
- [~] **T-249** **D-097: the paywall, its reminders and the new-stamp pop-up, redesigned** (built 2026-10-05, emulator only) ⇠ the
      project lead's pick. Options drawn 2026-10-05: `node tools/preview-unlock-options.mjs` →
      `tools/out/unlock-options.html` (served by the `options` entry in `.claude/launch.json`).
      Sheet A (your stamps behind frosted glass), B (the full passport, price tag), C (founder,
      only once the window is set and T-233 is drawn); reminders R1 (a card atop the passport), R2
      (a gold count on the map's passport button); new stamp E1 (slammed, ink ring, confetti), E2
      (gold rays, spin-in, counter), E3 (a locked stamp's celebration with the offer). Built with
      React Native's own `Animated`; no new library.
      ✅ **Picked 2026-10-05: A + R1 + R2 + E2 + E3.** Sheet A, though the project lead *"likes the
      other options too"* (B's price tag and lighting stamps, C once the founder window exists, are
      fair to borrow from). Both reminders. E2 for a collected stamp and E3 for a locked one; E1 is
      not disliked, and **E2 "could have some more work done"**: take E1's impact (the shake, the ink
      ring, confetti) into E2's rays and counter, and show the revision before building it.
      **Revision drawn 2026-10-05** on the same page as the trophies: a gold flash opens the rays, the
      stamp drops spinning and lands with E1's shake and ink ring, a dated cancellation is stamped
      on, gold confetti, then the counter and the set's bar; and a second frame for when the stamp
      lifts the passport's rank (bronze to silver at 10, D-078), shown only when it really does.
      ✅ **Picked 2026-10-05: E2 revised, with the rank-up frame.** ("I really like the revised E2".)
      **Building, piece 1 of 4 ✅ 2026-10-05: sheet A.** `unlockSheet.ts` gains the eyebrow and a
      headline that counts the waiting stamps (*Tens 5 carimbos à tua espera*), the lead *Já lá
      estiveste. Só falta vê-los.*, and *Ver os meus carimbos · {price}*; with nothing waiting
      (Settings) the plain offer stands. `UnlockSheetView` redrawn: a violet panel, the waiting
      stamps fanned **in colour behind a blur** (`StampArt` gains `blur`, an SVG Gaussian filter),
      a drawn padlock that wobbles, green ticks, and a button that breathes. Colours are a new
      `reward` palette in `theme.ts`, measured in `contrast.test.ts`. The sheet now receives the
      waiting stamps, the tapped one first. **Seen on the emulator** (Android 14), with a probe
      trip of 10 stamps: the blur renders on Android. **Found by looking:** a glow drawn behind the
      button read as a grey frame (Android has no blur under a view), so the button breathes
      instead; the first blur (2.4) left names readable, now 3.4. 968 tests.
      **Piece 2 of 4 ✅: R1.** `UnlockNudge`, a gold-edged card under the passport's number while
      stamps are locked: a frosted stack of three, *"5 carimbos teus à espera · Desbloqueia e vê-os a
      cores"* and a gold *Ver*; it opens the sheet with every locked stamp. Never in a beta build.
      The passport now opens the sheet from a list (`openUnlock`), the tapped stamp first when there
      is one. Seen on the emulator under *10 / 80*.
      **Piece 3 of 4 ✅: R2.** A gold count on the map's passport button (`WaitingBadge` in
      `PrimaryOverlay`), 30 dp drawn and 60 dp to the finger through a measured `BADGE_HIT_SLOP`
      (the accessibility rule refuses a single number); it pulses twice when the count rises, and
      tapping it opens the unlock sheet over the map. The stamp under it still opens the passport.
      The map reads the waiting stamps through `stampAnnouncer.earnedStamps`, like the passport and
      Settings. Never in a beta build. Seen on the emulator: the badge reads 5 and opens the sheet.
      **Piece 4 of 4 ✅: E2 revised with rank-up, and E3.** `StampNewsCard` redrawn: a gold flash
      opens rotating rays centred on the stamp, which drops spinning and lands with a shake, a
      short vibration, an ink ring and confetti; a red postmark with the day is stamped on; the
      counter ticks; the set's bar fills (*5 de 19 miradouros*), or, only when this stamp crossed a
      rank line, the new medal arrives (*Passaporte de bronze!*). A locked stamp (E3) lands frosted
      under the padlock with *É teu. Desbloqueia para o ver a cores, a ele e aos outros 4 à
      espera.* and *Desbloquear*, which opens sheet A with that stamp leading the fan. The numbers
      are `progress/stampCelebration.ts` (pure, 6 tests), as of the stamp, so queued pop-ups each
      tell their own truth. Heading now *"Novo carimbo!"* (it said *selo*, alone in the app). All
      motion is `Animated` on the native driver; *remove animations* shows it all at once, still.
      **Seen on the emulator:** rank-up (Pico do Areeiro, the first), plain (Chão dos Terreiros,
      5 of 19), locked (Praia Formosa), and E3's button opening the sheet. **Found by looking:**
      the burst was centred on the screen's top, not the stamp, and cut off; an empty band sat
      above the buttons; the medal repeated the counter. All three fixed.
      ⚠ **Found, for the tools:** `uiautomator` cannot read a screen whose animation never stops
      (the rays, the sheet's padlock and button): it reports *could not get idle state* and returns
      stale nodes, so `tools/lib/device.mjs` cannot drive these screens, and taps went by position.
      `smoke-release.mjs` will need to dismiss them by coordinate or the loops need a pause.
      **Left:** none of it has been on the P30, whose app now comes from Play: it reaches the phone
      with the next internal testing upload. 974 tests.
      **Update 2026-10-05 13:23:** the P30 is back on a cable field build with all of it; the
      passport is locked (test order refunded with *Remover titularidade*), but with 2 real stamps
      nothing is locked, so R1, R2 and E3 need probes to be seen there.
- [~] **T-251** **A collected stamp's card should feel like a trophy** (built 2026-10-05, emulator only) (project lead, 2026-10-05:
      *"When you click on a stamp you already got, the pop-up is quite simple... make it feel like a
      trophy"*). Today `PlaceCardView` draws the stamp small beside the name. Draw options first, as
      for D-097 (`tools/preview-unlock-options.mjs` is the pattern): the stamp large and lit, the date
      and its postmark, how it ranks in its set (*4 de 19 miradouros*), the same visual language as
      E2. Keep *Ver no mapa* and the place's why-line.
      **Options drawn 2026-10-05:** `node tools/preview-trophy-options.mjs` → `tools/out/trophy-options.html`.
      T1 *Vitrine* (spotlight, pedestal, a slow sheen, three facts: when, minutes there, place in
      the set), T2 *Página do passaporte* (paper page, an ink cancellation, the time handwritten), T3
      *Na mão* (tilts with the phone, a holographic sheen: Phase 5's tilt and shine, T-236/T-237).
      Every fact is one an award already stores. ⚠ **No place has a why-line** (`content/pois.json`,
      0 of 80), so none shows; T-201 built the field and nothing fills it.
      ✅ **Picked 2026-10-05: T1.** T2 is liked but speaks a different design language (*"maybe in the
      future"*); T3's tilt is not bad but its rainbow sheen *"still needs some work"* (Phase 5).
      *"15 min no local"* is not worth showing: T1 reworked in two layouts (section 3 of the page),
      both with an entrance (the spotlight comes on, the stamp rises onto the pedestal) and facts
      the app can derive: the municipality's medal set (Câmara de Lobos, 1 of 4, D-089), the
      category set (1 of 19 villages), the stamp's place in the trip (the 2nd), and the nearest
      place not collected (Cabo Girão, 2,9 km in a straight line, in the same medal set). **A** shows
      the medal's four stamps and the next stamp as cards; **B** shows two progress bars and the
      next stamp as one sentence. ✅ **Picked: A** (2026-10-05).
      **Built 2026-10-05, seen on the emulator.** `places/trophy.ts` (pure, 7 tests): the stamp's
      place in the trip, the municipality's medal set (only with ≥ 3 places, OQ-3), and the
      nearest place not collected, with whether it counts for the medal. `ui/TrophyCard.tsx`: the
      spotlight catches and flickers, the stamp rises onto a lit pedestal and floats; the medal
      card with the set's stamps lighting in turn; the next stamp, which opens it on the map;
      *Ver no mapa*, *Partilhar* (a picture of the trophy through the share sheet) and *Fechar*.
      Opened by a collected, unlocked stamp; locked and uncollected still open the place card.
      `useReduceMotion` now shared with the celebration. **Found by looking:** Santana's 12 places
      ran off the card (a big set now wraps, smaller); the spotlight was a black wedge, because a
      fill naming a gradient in another Svg is black on Android; an empty band above the buttons.
      **Left:** *Partilhar* not tried on a phone; on the P30 since 2026-10-05 13:23 (cable field
      build), not yet looked at there. 981 tests.
- [ ] **T-237** ⏸ **Tilt, set aside 2026-10-06.** Built and removed the same day. If it returns:
      expo-sensors registers at `SENSOR_DELAY_FASTEST` below Android 12 (seen: 500 Hz on the P30,
      `dumpsys sensorservice` *samplingPeriod=2000us*) and `SENSOR_DELAY_NORMAL` (about 5 Hz) from 12,
      whatever `setUpdateInterval` asks; `SensorSubscription.kt` needs a patch and `expo-sensors` a
      `buildFromSource` entry first.
- [~] **T-241** **bruma.lol, a WalkNYC-style page** (project lead, 2026-09-26). ✅ `site/`: `index.html`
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
- [~] **T-223** **The home map cannot be lost in the ocean (N8).** ⚠ **`expo-maps` cannot fence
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
- [ ] **T-197** **Memory doubles after sharing** — P2-9. 510 MB PSS against 275 MB at rest. Find
      out what holds the capture and release it. The recorder shares this process, so the
      memory pressure puts it at risk.
      📏 **Measured on the P30 2026-09-25 (review N9, beta release, `dumpsys meminfo`, PSS MB):**
      map at rest 300 (native 102, Java 46, graphics 44, code 57) · passport 282 · map 303 ·
      Settings 231 (native 75, graphics 17) · map 251. **No leak**: it follows the screen and does
      not creep. About 50 MB is the Google map view (gone on Settings), which WalkNYC pays too; the
      rest of the gap to WalkNYC's 208 is the React Native and Hermes baseline (native 75 MB with
      no map), structural rather than a bug. Bundled JSON is ~400 KB in all. The passport builds
      1,505 native views from 80 SVG stamps, without raising the total. ⚠ Still unmeasured: after
      sharing, which needs a stamp (the P30 has none).
      📏 **Measured again 9 Dec on the P30** (field build of 8768a9b, version 19's code; PSS MB;
      `smoke-release.mjs --meminfo`, new `tools/probe-memory-loop.mjs`). **Cold start 275 to 308**
      (native 100 to 125), as in September. Three screen walks in a row end at **409, 425, 439**
      (native 174, 183, 187): it rises with use and levels off. **The unlock sheet** is the biggest
      step: native +12 per open, in a sawtooth that falls back every 5 to 7 opens (25 opens: 480 to
      535, bounded); Settings alone is flat (+1 a round). Billing is not it: no failed call in the
      diary, the connection is reused. In the background a minute after Home: **462**, nothing let
      go. A forced Java collection (`kill -10` through `run-as`) freed 6 MB of Java and no native,
      so the ~90 MB held after use is most likely JavaScript (Hermes) memory, whose collector
      makes the drops; not proven. **No leak found**: every loop is bounded. The 5 Dec review's
      487 to 555 is this plateau after heavy browsing. The 30 Oct worry stands only for low-RAM
      phones, where 450 to 500 MB in the background is heavy; the P30 has never lost the recorder
      to it. To go further: a native heap profile (Perfetto heapprofd, Android 10 allows it on a
      debuggable build) to say what the 90 MB is. Debuggable build, so Java may run heavier than
      in Play's.
      🔬 **Profiled 9 Dec (the lead: "Profile it")**: Perfetto heapprofd on the P30 (Android 10
      needs `persist.traced.enable` and `persist.heapprofd.enable` set to 1; both set back to 0
      after), attached after a cold start (native 101 MB), then three screen walks (native 199),
      sampled every 4 KB, read with `trace_processor_shell` v59.1 (Google's prebuilt, SHA-256
      checked). **Held at the end: 69.5 MB.** About 30 MB is Android's own drawing: display lists
      of React Native views, glyph caches, the Mali GPU driver, a RenderScript context; normal for
      an app that has drawn many screens. **38 MB is one site the profiler cannot name**: 204,000
      allocations (1.23 GB) and 196,000 frees, 8,358 blocks of ~4.7 KB held, whose stack stops at
      one frame inside `classes.dex` in the APK, i.e. the unwinder could not walk through Java run
      by the interpreter (a debuggable build is interpreted more). Too small a block for a bitmap
      (a stamp is ~83 KB). ⚠ **Found: churn.** 8.8 GB allocated and freed in about 6 minutes of
      walking the screens; costs CPU while the app is open, not while it records with the screen
      off. **Not answered:** what the 38 MB is. Next, if wanted: a plain (non-debuggable) build
      profiled the same way, which would also need the P30 off the field build for a while.

### Stage 3 — Product clarity (after the decisions it depends on)

- [~] **T-198** **One recording model, used the same way on home, Settings and onboarding** ⇠
      T-183, D-087. ✅ **Pure half done 2026-09-23:** `recording/recorderControls.ts` (12 tests). It
      covers the button's three states, the one notice the home screen may show (`recorder-stopped`
      cannot be dismissed, per T-174), the pause (the sink drops what arrives, so nothing has to
      wake up to resume), a walk taking `precise`, and the summary. ⚠ **Still to do:** the wiring,
      the strings, the two notification channels, and the pause's lengths and where it lives
      (D-087 leaves those open).
      — ✅ **Wired 2026-09-23 (code).**
      - `recording/walkSession.ts` is the impure half: it reads the control state from evidence,
        and starts and ends outings.
      - A walk changes the recorder through `buildOptions` (`precise`, plus its own notification
        text), re-applied in place with `setSamplingProfile`, never restarted (D-010).
        `manualWalk` gained `retune`.
      - The sink drops fixes and crossings while paused.
      - The map shows the button's three states and the notice. The notice is polled on the
        existing 10 s timer, and `recorder-stopped` cannot be dismissed.
      - Settings is *Registo automático* and has the pause. Ending an outing shows its summary.
      - The trip messages have their own Android channel with sound.
      - Outing, pause and restart lines use a new diary kind, `outing`: logged as `start` they
        would have reset `recorderSilence`'s evidence.
      - Found along the way: erase-all deleted `app_state` under the tier cache (since T-146).
        `forgetCachedTrackingSettings` now runs after it.
      ✅ **Seen on the P30 2026-09-23** (field build `5af1ec6`, pt-PT), checked with `dumpsys`, not by eye:
      - The home screen reads *Começar passeio*, with no notice while recording works.
      - Outing on the *Equilibrado* tier, app in the background: **no GPS request → `FINE gps
        +10 s`**, and the notification changes to *Passeio em curso*. Ended: the request is gone
        and the notification is back. The summary read *Passeio terminado / < 1 min · distância
        não medida / Nenhum carimbo novo neste passeio*. That is honest: indoors, lying still,
        no fixes arrived.
      - Pause: Settings shows *Em pausa até às 17:52 · Retomar agora*; the map notice reads
        *Registo em pausa até às 17:52 · Retomar* (one screenshot: placed beside the settings
        control, readable). *Retomar* clears it.
      ⚠ **Not seen:** the sink actually dropping fixes during a pause. Indoors and stationary,
      nothing was delivered to drop (0 stored, 0 dropped). Tests only, until a pause happens
      outdoors while moving. Also unexercised: `needs-always`, `recorder-stopped`, and the trip
      channel.
      ⚠⚠ **The device found two bugs, both fixed after `5af1ec6`:**
      1. **Changing the tier in Settings did nothing until the next launch** (since T-146).
         *Preciso* → *Equilibrado* left the request at +10 s. `retuneRecorder` now applies it
         in place. The guard is a source scan whose first version passed with the call removed
         (it matched the word in a comment); it now matches the call.
      2. **An outing started during a pause recorded nothing.** Starting one now ends the
         pause.
      ✅ **Both fixes seen on the P30** (build from `13893fa`, installed 17:01). With the app in
      the background, *Preciso* gave `FINE gps +10 s`; switching to *Equilibrado* dropped the
      request **without a relaunch**, and switching back restored it. Pausing, then starting an
      outing, cleared the pause notice. The project lead's tier was left on *Máximo detalhe*. ⚠ Today the button does nothing when background recording is on (`manualWalk.ts` → `leave-alone`). The home control reads the recorder's real state, the same check `soak-check.sh`
      makes, not `isRecording()` (T-174).
- [~] **T-199** **The home map shows what there is to collect** ⇠ T-184. ✅ **Code done 2026-09-23,
      ⚠ the rings not yet judged by eye on the P30.** ⚠ **The chip is gone (2026-09-24):** seen on the
      P30 reading *"Mais perto por visitar: Praia dos Reis Magos"*, then removed on the project
      lead's word, to keep the map as quiet as WalkNYC's (D-085). ✅ Gone on the P30
      (`675ae50`): the home screen reads only *Começar passeio*. `map/placesToCollect.ts` (8 tests) draws every uncollected place
      as a hollow ring, with the nearest three (from the last known position) as a larger hollow
      ring in the collected disc's grey. **D-085's rule is kept by construction:** hollow against
      filled, a circle against Google's teardrops, grey against the blue location dot and green
      parks, and a test checks every ring on both maps. Shown from z8, so the island view on day
      one has them (`MIN_MARK_ZOOM` for collected stays 10). Tapping a ring opens its card, now
      asked whether it is collected. ⚠ Judged by eye on the device next; no paint is new.
      — **Seen on the P30 2026-09-23** (build from `c15c8a9`, one screenshot at street zoom):
      - ✅ The ring renders hollow and grey, and reads as neither a stamp, a Google teardrop nor
        the location dot. D-085's hard rule holds on the device.
      - ⚠⚠ **But it does not yet do the job P1-1 asked for.** The ring has **no label**, and it
        sits just below **Google's own pin for the same beach** (*Praia dos Reis Magos*). A new
        user sees an unexplained small circle beside a named green pin. With one place in view,
        the "nearest" call-out cannot be told from a plain ring. **Needs a design answer, not a
        tweak.** Candidates to put to the project lead: a label on the nearest ones (expo-maps
        markers need `expo-image`, see `collectedMarks.ts`), hiding Google's POI pin where one of
        ours sits, or a one-line *"3 lugares perto de si"* entry into the passport.
      - ⚠ **Not seen:** the island view with all 80 (adb cannot pinch), and the tap to open a
        ring's card (the phone had locked).
      — ~~Answer built 2026-09-23: `ui/NearestChip.tsx`~~ **Removed 2026-09-24** (see above). A ring
        is named by tapping it.
- [~] **T-201** ✅ **Content in: 80 of 80 places have a line, in en, pt and de.** 76 on 2026-10-07:
      the lead approved the draft whole; every `⚠` fact was checked on the web first and five lines
      changed (the list is at the top of `docs/why-go-draft.md`). The four blanks on 2026-10-08,
      proposed with sources and kept by the lead ("keep all"); Levada das Faias rests on one
      source. Seen on the P30: Pico do Areeiro's card. **Left:** the German read by a native speaker (T-160a); practical information (length, time)
      from IFCN's official figures. ~~Mechanism done 2026-09-24; the content waits on the veto.~~
      `pois.json` places take an optional `why: { en, pt, de }`. It is parsed so that a bad line
      is dropped and its place kept, never the other way. The card shows the line in its own
      language or not at all, never another language's. `validate-content.mjs` counts coverage
      (0 / 80 today) and warns on missing languages and on lines over 140 characters (measured:
      about 3–4 lines on the card). The passport now dims behind the card, and a tap on the
      dimmed page closes it. The map does not dim, because that would hide the ring the card is
      about. **Next: the veto of `docs/why-go-draft.md`** (80 English lines, 4 left blank, ⚠
      on the facts I am unsure of), then pt/de, then into `pois.json`. Practical information
      (length, time, difficulty) is **not** drafted: it comes from IFCN's official PR figures,
      not from memory.
      **The original task:** The place card gives a reason to go — P1-4. A "why go" line and practical
      information (length, difficulty, access) for all 80 places, stored in `content/` (D-017),
      drafted and vetoed as D-064 sets out; a dimmed backdrop behind the sheet. Photos only with
      clear rights. **The biggest single job in this plan.**
- [~] **T-203** **A design pass on the passport and the empty state** — P2-5, P2-6, P2-7, P2-8.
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
      ✅ **First real figure, 2026-10-16:** a carried day out on the motion-wake build, Equilibrado,
      unplugged at 93% (so the P30's full-charge hold hid nothing): **74% after 9 h 45, about
      2 points an hour**, the app's GPS on 7 h 13, screen 11 min. One day, one phone. ⚠ The
      task's "≤5%" target was for a still day and does not fit a day of tracking. **Left:** a
      second carried day (the lead's next test); the app states no figure until then (D-041).
      ✅ **Second day, 2026-10-17:** 84 to 67% in 8 hours out, **about 2.1 points an hour**. Two days
      on one phone now agree on about 2 points an hour while tracking. Whether the app states it is
      the lead's call (D-041). batterystats puts the cell radio's search for a network (no SIM) at
      about half the drain, Bruma at about a quarter. ✅ **Airplane mode, 2026-10-18:** about
      1.6 points an hour (10 points in 6 h 04), the GPS on 80% of the day against 90%, so the cell
      radio's share is smaller than that estimate. stops now end after 5 still minutes (about 11 GPS minutes a day).
      ✅ **Bruma's own share, 25 Oct (desk, no control day, the lead's choice):** about **1 to 1.3
      points an hour** while carried, not the 0.5 the "quarter" implied (that was a share of
      Android's estimated total). The radios cost at most 0.45 an hour (17 against 18 Oct). A
      stop replay (`tools/replay-stops.mjs`) finds about 20 more GPS minutes a day at most.
      Detail: `docs/recording-modes-proposal-2026-10-25.md`. ⚠ The raw batterystats of 16 to 18 Oct
      were never saved: save the dump to `Madeira-fieldwork` next time.
      ⏱ **Run started 2026-10-07 16:57:** `dumpsys batterystats --reset` at 100%, still on USB, recorder
      running; the lead unplugs and uses the phone normally (a rainy day, no ride). Read on re-plug.
      **Read 2026-10-08 09:32: a stationary night, not the day this task asks for.** 16h 22m on
      battery, screen on 1 min. The level never left 100%, so the run gives no percentage. The
      P30's charge counter is broken (estimated capacity "1 mAh", `charge=1`), so its 12.0 mAh
      discharge figure is not a measurement either. Voltage fell 4339 to 4108 mV; the record
      cannot turn that into a percentage. What it does show: Bruma's foreground service held all
      16h 20m, yet the phone was in deep idle 92.6% of the time; Bruma used the GPS once, 1 min 2 s
      (the start); 30 s CPU, 6 s of blamed wakelocks, 12 TaskJobService runs (77 canceled).
      Asleep, the recorder costs almost nothing.
      **The ride, read 2026-10-08 18:41** (record from 16:19, unplugged at 100%): 2 h 21 min on
      battery; an outing 17:31 to 18:30 local, a motorcycle ride from 17:37 (driving profile, top
      fix 21 m/s), 263 fixes, 199 of 201 moving fixes matched, **9,011 m newly lit** (47,176 to
      56,187 m). The GPS was on about an hour, from the ride's start to the plug. **The level read
      100% throughout and 99% at the plug**; voltage 4335 to 4347 mV at the start, 4274 mV before
      the plug. By Android's own estimate Bruma was the largest user over the period, two thirds of
      it the GPS; its CPU 2 min 21 s, wakelocks 34 min. ⚠ Still no percentage worth the name: the
      level moved one step and EMUI holds 100% near the top, and the mAh counter is broken. **What
      would give one:** a run started well below full (say 80%), where every step shows.
      **Second ride, 2026-10-09** (unplugged 11:30 at 100%): **100 to 96% in 2 h 03 min**, the steps
      at +46, +74, +93 and +105 min; the screen on 22 min; Bruma's GPS on 1 h 03 min. Android's
      estimate puts Bruma second, after an app streaming over wifi. A morning with an hour's ride and
      some phone use, not Bruma alone; still not the 12-hour day the target names.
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

- [~] **T-066** Curate **~80 POIs (target band 60–100, D-049)** on **Madeira only** — hand-verified. Porto Santo POI
      curation is explicitly deferred (D-021) — do not spend effort on it. ⇠ T-015, T-016d
      — ⚠ **A starter set of 80 exists as of 2026-08-14, and it is not this task.** The project
      lead asked for it twice; selection was by prominence and coverage, so the app can be used
      and looked at. **The hand-verification this task is actually about has not happened for a
      single place.** `content/README.md` says how to redo it and what the traps are.
      — What the starter set did prove: the passport at 80 is legible, the artwork survives real
      Portuguese names, and 12 of 80 names are too long for the sticker band (they end in an
      ellipsis; the card carries the full name).
      — **Every place must be assigned exactly one of the five categories** (D-027):
      **Viewpoints · Levadas · Villages · Beaches · Landmarks**. There is deliberately no
      "Other" — if a place fits nowhere, that is a signal about the place, not a missing row.
      — Each place also carries a `region_id`, used by the map screen rather than the passport.
      — Categories live in the content pack, never in `app/` (D-017).
      — **This is selection, not research** (T-028): OSM already offers 569 `tourism=viewpoint`
      nodes, 180 peaks and 79 settlements in the bbox — far more candidates than the 150–250
      target. The work is hand-verification and editorial judgement, which is the one thing a
      global competitor cannot buy (CONTEXT §5a).
      — **Unblocked 2026-08-10 (T-040).** The file to fill in is `content/pois.json`; the format,
      the levada two-geofence rule and the guidance on choosing radii are in
      `content/README.md`; `node tools/validate-content.mjs` checks the work and reports
      progress against the target. Nothing else is waiting on anything.
      — **Made cheaper 2026-08-12: `node tools/poi-candidates.mjs`.** The task always said this
      was *selection, not research* — but there was nothing to select *from*, so it was a blank
      file and a coordinate lookup per place. The tool reads the tile pack already in the repo
      (no download, no new dependency) and writes **~390 candidates** to
      `content/pois.candidates.json`: name, coordinates, suggested category, suggested radius,
      region. Ordered by OSM's `min_zoom` prominence so the ones most likely to matter are first.
      **The work is now deleting, which is a thing a person can finish.**
      — ⚠ **It does not curate and must not** — everything in it is a name, a coordinate and a
      lookup table. It leaves levadas alone (they need a start *and* an end, D-009 — the 33 named
      trailheads are listed separately) and departure points alone (worth getting right by hand).
      — Two mistakes it made on the way, both caught by measuring the output: ranking across
      categories on one scale produced **397 villages, three landmarks and no viewpoints**, and
      deduping on rounded coordinates left pairs "0 m apart" that the validator flagged. Ranking
      is now per-category and dedupe is by name plus 150 m.
- [ ] **T-067a** Porto Santo lock/unlock gate (D-024): hidden from map, region list and UI
      until an island-level geofence fires; unlock is permanent. **The stamp denominator must
      count unlocked regions only**, or the headline number breaks. ⇠ T-039, T-067, T-073
      — **The data half is done (T-067).** Every region in `content/regions.json` carries its
      `islandId`, and `regionPack.ts` parses it: Porto Santo is `porto-santo`, everything else is
      `ilha-da-madeira`. What is missing is the gate — the island-level geofence, the persisted
      unlock, and passing `lockedRegionIds` into `computeTripProgress`, which has taken that
      argument since T-073 and has never been given a non-empty set.
      — **State on 2026-10-26.** One seam feeds every consumer: `getLockedRegionIds()` in
        `progress/currentProgress.ts`, still a stub returning an empty set. Trip progress, the
        medals (`medalProgress`, T-234) and the stamp tiers (`stampTier.ts`) already drop locked
        regions from both halves of every count, so filling that one function locks them all.
        The unlock key `porto_santo_unlocked` is reserved in `appStateDao.ts` but nothing reads
        or writes it. No geofence, no UI hiding (map, region list, passport) and no Porto Santo
        places yet (D-021 still defers them; the airport in `pois.json` is a departure point).
      — ⚠ **Paid only since D-107 (2026-10-22):** Porto Santo comes with the €5.99 purchase. Ask the
        lead D-107's four open points before building this gate. So the region is unlocked only
        when **been there** (the permanent flag) **and paid** (`entitlementStore.isUnlocked()`)
        hold, or whatever the answers to D-107 make of the free user's case. Unchanged for
        everyone: recording works there and the trip stays open across the ferry (D-021).
        Places for Porto Santo come after the gate, by draft-and-veto (D-064), as their own task.
      — **Rebuilt the same day for D-109 (option B):** Porto Santo has its own passport, a card
        in Madeira's passport from day one, its own count apart from the 81, one free stamp of
        its own (`ISLAND_FREE_ALLOWANCE`), named on the paywall. `islandPassports` in `pois.json`;
        `hiddenIslands` is empty, so the hiding below is off (putting the island back restores
        it). Seen in the workbench (*Passport with an island card*, *Island passport page*, with
        an invented island). **Nothing shows in the app until Porto Santo has places:** the card
        and the paywall line wait for at least one, and the island medal for three.
        **Places added 2026-10-26** (`docs/curation-draft-porto-santo.md`, all eight kept plus
        Pico Branco e Terra Chã): 9 places, the beach with five circles, the island medal
        `region-porto-santo`. **Seen on the P30 the same day** (field build, `install -r`, data
        kept): the card under the number (*Porto Santo, 0 de 9 lugares*), Madeira still 26 / 81,
        the island page (0 / 9, *Falta 1 carimbo grátis*), and both Backs return to Madeira's
        passport. ⚠ Shots came out white once: the screen had gone to sleep, not a bug.
        **Still needs Porto Santo itself:** one free stamp, the rest padlocked, the medal.
      — **Built 2026-10-26, unit tested only (1,181 tests).** The lead answered D-107's four points
        (all as recommended): the island opens on arrival **for everyone**, stamps padlocked for a
        free user; roads free; never in the free five; the paywall names it only after arrival.
        So the gate keys on *been there* alone, and payment stays in `freeTier.ts`.
        Pure `progress/islandGate.ts` (+ test, including the shipped content: Porto Santo's airport
        is inside the outline, Madeira's is not), impure `progress/islandGateStore.ts`. Which island
        is hidden is content: `hiddenIslands` in `pois.json`, checked by `validate-content.mjs`.
        Arrival is a stored fix of 100 m or better inside the island's outline, checked by
        `recordingSink` after each insert and once per process over every stored fix (diary kind
        `island`). The flag is the reserved `porto_santo_unlocked` row, now a JSON array of island
        ids. Hidden while locked: passport stamps, trophy suggestions, region rows, medals, the
        unlock sheet's showcase, onboarding's count and stamp fan. The map draws no place marks
        since 2026-10-04, so it needed nothing. `freeTier` takes a `paidOnly` set; the unlock sheet
        adds *Every stamp on {island}* once visited.
        ⚠ **Not done:** the camera's zoom floor still fits both islands (`mapFence`), against
        D-024's *Madeira-only until unlocked*; Google's base map shows Porto Santo regardless, so
        it was left for the lead's eye. **Needs:** an emulator pass (`adb emu geo fix` on the
        island, diary line and `app_state` row), then the P30 on a real trip there.
      — **Emulator pass, 2026-10-26** (build from `8bdd5ac`, x86_64 field build, same JS bundle
        byte for byte as the P30's; a modelled route from the harbour into Vila Baleira, then the
        beach, with two still stops; no app change, the lead had asked for none). **Works:** the
        jump from Funchal kept the trip; Vila Baleira stamped by the trace detector (180 s, on foot)
        and shown in colour, the island's one free stamp; Praia do Porto Santo stamped and shown
        padlocked (*Unlock it to see it in colour*); Madeira's passport still **0 / 81**, its card
        *Porto Santo, 2 of 9*, the island page **2 / 9** with *1 of your stamps is waiting*.
        No `porto_santo_unlocked` row and no `island` diary line, as expected while
        `hiddenIslands` is empty. ⚠ **Bug, not fixed (no app changes, 26 Oct):** the new stamp
        pop-up reads **"1 / 90 places collected"** and **"Bronze passport!"** for a Porto Santo
        stamp. `stampAnnouncer.ts` passes `places.length` and every earned stamp, both islands
        together, to `celebrationFor`, against D-109 point 1 (its own count, Madeira's 81 apart).
        The category line (*n of total*) is probably mixed the same way. Fix: count within the
        stamp's own passport. **Still needs:** a real trip there (none planned, the lead, 26 Oct).
- [ ] **T-156** **Play Billing, and the privacy claim it costs** ⇠ T-155, T-117
      — **D-089 (2026-09-25):** one non-consumable at **€5.99**, *all of Madeira, forever*; Play's
      regional conversions. The purchase time on Google's record also decides the **founder stamp**
      (first 3 months after the public launch), so it must survive restore.
      — **D-091 (2026-09-25): `expo-iap`, pinned to one version; RevenueCat rejected.** Its tests must
      prove: `finishTransaction` after granting (or Google refunds in 3 days), *pending* never
      unlocks, offline says *unlock later* and a stored unlock holds, purchases queried at launch
      and resume, restore brings back the purchase time.
      — **The project lead's step:** a **payments profile** in Play Console (bank and tax details)
      before any purchase can be tested, and license testers for free test purchases.
      — A single non-consumable product. StoreKit 2 can validate on-device via JWS with no server of
      ours, but **Play's `queryPurchasesAsync` makes a network call when its cache expires**.
      — ⚠ **This is the first time the app talks to the network on its own account.** It does **not**
      break *"we collect nothing"* — no data of ours leaves the device — but it **does** break
      *"this app makes no network requests"*, which is the stronger claim and the one written into
      `docs/store-privacy-answers.md`, D-044 and the Data Safety form.
      — **Required before shipping it:** re-run D-043's network audit against the billing library,
      and reword the privacy copy to *"nothing leaves your phone except a purchase you started"*.
      **T-117b and T-127 must be restated**, not quietly failed.
      — Restore-purchases must work offline after first sync, because the user is in a levada valley.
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
      — ✅ **`passport/stampTier.ts`** (pure, 13 tests): bronze/silver/gold/platinum by **how many**
      places you have, never by which ones. Thresholds 1 / 10 / 25 / all. **The passport button now
      wears the rank** — it was always drawn as a stamp, and now it is the stamp you earned.
      — ⚠ **The project lead replaced my design and theirs is better.** I proposed rarity *per
      place*, which **ranks places** — precisely what killed the "stars" proposal that stamps
      replaced. A rank by quantity ranks the journey and leaves every place worth the same.
      — ⚠ **I also cited a rule that does not exist**: the design brief says nothing against
      gamification, and the decision that rejected "badges" did so *because stamps are inherently
      collectible*. Corrected in D-078.
      — ⚠ **A failing test moved the metal from the mark to the button and improved the design.**
      Metals are pale; none survives on the action blue (silver 1.29:1, platinum 1.15:1). The
      button *is* the stamp, so the metal is the fill.
      — ⚠ **Nobody has looked at the metals.** `node tools/preview-stamps.mjs` draws all five ranks
      at real size. Does bronze read as bronze or as brown? Is platinum *colder* than silver?
      — ✅ **Motifs built (D-079), 2026-08-19.** `passport/stampMotif.ts` — eleven generic glyphs
      (`peak`, `cliff`, `waterfall`, `forest`, `tunnel`, `harbour`, `lighthouse`, `fort`,
      `terrace`, `cableCar`, `blackSand`), 11 tests. A place names one in `content/pois.json` and
      the stamp draws it instead of the category emblem.
      — ⚠⚠ **D-017 decided the architecture:** glyphs generic and in `app/`, the *assignment* in
      `content/`. **A test fails the build if an islandish word reaches a motif id** — including
      `levada`, which looks ordinary here and is a Madeiran word for a Madeiran thing.
      — ⚠ **The part to argue with:** a motif *replaces* the category emblem, so D-015's category
      signal moves to the passport's five fixed rows (D-027). That holds only while stickers live
      inside the passport; if one ever stands alone, the motif should become a second smaller mark.
      — ⚠ **Nobody has looked at the eleven glyphs.** `node tools/preview-stamps.mjs` draws them
      on a real sticker at one fixed place id. Does the cliff read as a cliff or as a wall?
      — ⚠⚠ **THE RANK MEDAL IS MID-DESIGN AND THE ARTWORK IS NOT SETTLED.** Four rounds so far,
      all in `tools/preview-rank.mjs` → `tools/out/rank.html`. **Nothing has been promoted into
      `app/` yet** — `TIER_METAL` there is still five flat fills and is the *old* answer.
      **1.** Five flat pills changing hue. Project lead: *"não passa um feeling de premium ou de
      raridade"*. Correct — I changed hue and nothing else, when what makes metal read as metal is
      how it handles light.
      **2.** Four directions drawn (medallion / wax seal / enamel pin / trophy plate) with real
      bevel, specular and an engraved number. **They chose the wax seal**, and were surprised to.
      **3.** The seal developed with more ornament. Project lead: *"os pontos na volta e as linhas
      do centro para fora fazem parecer uma poker coin."* ⚠ **Exactly right, and both devices were
      mine** — borrowed from `stampArt.ts`'s own perforation and sunburst on sound reasoning. **A
      good rule applied without looking produced a casino chip.**
      **4.** Five sparse vocabularies with the ornament stripped out. Project lead preferred the
      chip one — *"não por parecer uma ficha de poker mas por parecer mais exclusiva e detalhada"*.
      ⚠⚠ **THE KEY NOTE OF THE WHOLE THREAD: I had collapsed two things into one.** Density is what
      felt premium; only the *grammar* was the chip. **Keep the density, change the rhythm.**
      — ✅ **Where it stands now (2026-08-19):** the dense seal is back with the two chip devices
      replaced — rim dots became an **overlapping twisted cord**, full-face spokes became a
      **starburst confined to the well with alternating ray lengths**. Verified: **zero rim dots,
      648 cord links, no SVG filters**. Drawn at 132/64/44 px, on dark, light and **green** (most
      of this island is laurel forest), plus **greyscale** — if ranks separate only by hue, a
      colour-blind user has one rank and everybody else has five.
      **5.** *"Try to make them more 3D. Ensure the higher the rank, more premium looking and
      boogie looking."* Depth came from **stepped bevels** — 1 to 5 concentric rings, each catching
      light at its own angle, which is what reads as a *turned edge*; a single rim with a gradient
      is a disc however good the gradient. Plus **two shadows** (wide drop + tight contact, which is
      what makes an object rest on something rather than float) and a **bounce-light arc on the
      side away from the key light** — the biggest single 3D tell in the drawing.
      — ⚠ **The escalation is structural, not chromatic**, in a table (`ESCALATION`): bevel count,
      cord, starburst, laurel, raised dome, cut facets, halo, sparkles. **Measured monotonic: 13 →
      14 → 65 → 86 → 141 drawn elements.** Doing it with colour would be five hues again, which
      already failed once — structure is what survives greyscale, 44 dp and colour blindness.
      **5.** *"Make them more 3D, higher rank more premium and boogie."* Stepped bevels, a raised
      dome, a halo, sparkles, and a structural escalation table. ⚠ **Rejected: *"I didn't like, was
      a downgrade."*** Reverted to round 4.
      — ⚠⚠ **WHY IT FAILED, AND IT IS THE USEFUL PART.** That pass mixed two different things:
      better **lighting** (contact shadow, bounce arc, per-rank falloff) and more **ornament**
      (bevel steps, dome, halo, sparkles). **The ornament was the downgrade** — it read as loud
      rather than as expensive, a medal wearing everything it owns at once. **The lighting was
      never the problem**, and discarding it along with the ornament would have been the same
      mistake in the other direction.
      **6.** The chosen edition refined with **the lighting and the material only, and no new shape
      at all**: an occlusion ring where the well meets the face, a machined lip at the rim, a
      second tighter shadow for contact, a bounce arc on the unlit side, a deeper press for the
      mark, and a **per-rank falloff** — platinum's face turns over like a mirror, bronze's like
      something matte, **same hues**. Measured: **exactly +4 elements per rank** (13→17, 35→39,
      51→55, 69→73, 98→102), and zero of round 5's machinery.
      — ✅ **`rank.html` now opens with a side-by-side**: chosen edition on top, refined below, at
      study size and at the real 64 dp. ⚠ **Judging a change against a description is how round 5
      slipped through**; judging it against the thing it replaces is harder to fool.
      **7.** ✅ **Ring and centre studies, 2026-08-19.** *"Show other designs for the ring and
      square inside the stamps."* **Seven rings** — twisted cord (control), chain links, guilloché,
      laurel wreath, milled edge, two hairlines, and nothing at all — and **six centres** —
      pressed in (control), standing proud, cut through, on a cartouche, with a keyline, and the
      number alone with no mark.
      — ⚠⚠ **ONE VARIABLE AT A TIME, and that is the lesson from round 5 applied.** Body, lighting,
      material and shadows are frozen across every row; only the piece under study changes. Round 5
      moved five things at once and had to be discarded whole rather than partly, which threw away
      the lighting along with the ornament.
      — Each row shows **gold, bronze and the real 64 dp button**: gold carries ornament without
      platinum's facets competing, and a ring that only works on the showy rank is not a ring.
      — ⚠ **`milled` is in there deliberately as the closest thing to the rejected chip**, so the
      difference can be *seen* rather than argued: reeding sits on the outer edge, is far finer,
      and is cut across the rim rather than dotted on the face. If it still reads as a token, that
      settles the question for good.
      — ⚠ **`bare` and `number` exist to test the assumption, not to be chosen.** No ring at all is
      the only way to know how much the ring contributes; the count alone is the only way to know
      whether the mark is even the most interesting thing to put in the middle.
      **8.** ⚠ **The six centres were one drawing with six surface treatments** — pressed, proud,
      cut through, on a cartouche, keylined — all the app's mark with the light moved around. The
      project lead asked for *different* centres and was right that those were not. Eight now, and
      they are different **things**: compass rose, a prow, contour rings, a walked path, Roman
      numeral, one star per rank, the mark filling the well, and the mark as control.
      — ⚠⚠ **THE OBVIOUS ONE IS FORBIDDEN, AND IT IS WORTH RECORDING WHY.** The island's silhouette
      is what a Madeira app would put in the middle of its medal. **D-017 is absolute: no Madeira
      knowledge in `app/`**, and a coastline is island knowledge of the purest kind. It would have
      to be handed in from `content/` — which for a *rank* medal, shown before anything has been
      collected, makes no sense anyway. **Out by rule, not by taste.** Everything drawn would be as
      correct for the Azores.
      — **The prow is the one exception that costs nothing:** it is the app's own *name*
      (`brand.ts`), not its geography. A name is ours; a coastline is the island's.
      — ⚠ **`numeral` and `stars` change with the rank**, so the bronze column shows a different
      glyph on purpose. Stars are the most legible rank signal there is — you can *count* them —
      and the most gamey; drawn so the trade can be looked at rather than assumed.
      **9.** ⚠ *"All of those new are a bit weak. Try exploring Madeira typical houses silhouette."*
      **They were weak, and the diagnosis is reusable: the second pass was mostly line work** —
      contours, a trace, a compass, all thin strokes and open shapes. **A medal centre is read at
      64 dp on a moving map, and at that size a stroke is a smudge.** What survives is **mass**: a
      solid silhouette with weight and one clear outline. Seven new centres, all filled shapes —
      gabled cottages, one cottage filling the well, terraces, a peak above cloud, a boot sole, a
      laurel leaf, an anchor.
      — ⚠⚠ **THE HOUSES AND D-017.** A *Santana palheiro* is island knowledge and may not live in
      `app/`. **A steep-gabled cottage is a building typology, not a fact about an island** — which
      is precisely why `stampArt.ts` has always been able to draw *"a church tower and rooftops on
      a slope"* for the village category. What would break the rule is **naming** it Madeiran in
      `app/`, or shipping a coastline. Drawn on that basis, and the reasoning is recorded so nobody
      has to re-derive whether it was allowed.
      — ⚠ **BUT IT PROBABLY BELONGS SOMEWHERE ELSE.** D-079 built per-place motifs whose assignment
      lives in `content/`. **A gabled house is a far stronger village *motif* than it is a rank
      medal**: there the content decides which villages have earned it, the island knowledge stays
      where it belongs, and the rank medal stays about the rank. **Worth settling before anything
      is promoted.**
      **10.** *"I want the center to buy the typical Madeira / Portuguese cross."* Five versions of
      the **Cruz de Cristo** — the Order of Christ cross, painted on the sails of the caravels:
      two-tone with the plain cross inset, solid silhouette, cut through, **on a sail**, and ringed.
      — ⚠⚠ **IT BINDS THE PRODUCT TO PORTUGAL, AND THAT IS A REAL COST WORTH RECORDING.** It puts no
      Madeira *fact* into `app/`, so D-017 is not literally broken — it is national iconography, not
      island geography. **But D-017 exists so this app could ship for another island by swapping
      `content/`**, and a Portuguese cross on the rank medal would have to be removed to do that
      where a cottage or an anchor would not. **The project lead's call, taken knowingly**, and
      written here so that when somebody later asks *"why is there a cross in the chrome?"* the
      answer exists rather than being re-litigated.
      — ⚠ The symbol is centuries old and freely used. **There is no rights question, only a
      positioning one.**
      — ⚠ **The inner cross is the first thing to vanish when the medal gets small**, and two tones
      are the whole of what makes it *that* cross rather than any cross — which is why the solid
      version is drawn beside it and why the 64 dp column is the one that decides.
      — **`crossSail` is the most specific to this app of anything drawn in ten rounds:** a
      caravel's sail carrying the cross, for an app named after the prow of the same ship.
      **11.** *"Mais relevo e detalhe. Quero a cruz maior a utilizar o stamp todo e o número de
      23/60 em baixo, fora da medalha."* ⚠⚠ **Two structural changes, not a bigger glyph.**
      **(a) The well is gone** — a cross filling the seal cannot sit inside a pressed well, because
      the well's edge would cut across its arms. The face now runs to the cord and the cross is
      struck straight onto it. **(b) The count left the medal**, which frees the whole face and
      turns the button from *a pill containing an icon and text* into **an object with a caption**.
      — ⚠ **The relief is facets, not a gradient.** A raised cross is a set of **planes**: each arm
      is split along its spine and each half shaded by which way it faces the light. That is what a
      struck cross does, and no amount of soft shading on a flat silhouette imitates it. Plus a
      raised keyline beneath the arms and the inner cross **engraved into** them rather than laid
      on top — so it reads as one object instead of two stacked ones.
      — ⚠⚠ **THIS CHANGES THE MAP BUTTON AND THAT IS NOT SETTLED.** `PrimaryOverlay` draws a
      **horizontal pill** with the mark and the count side by side. A medal with the count beneath
      it is a **stacked** control of a different shape, and **D-015's 60 dp tap floor then applies
      to the medal alone** — a caption is not a tap target. The passport button is also the only
      place the map screen shows progress at all, so the caption is load-bearing, not decoration.
      **Settle the button's shape before promoting any of this.**
      — Drawn with and without the inner cross, at study size, 64 dp and **44 dp**, plus on green.
      ⚠ The inner cross is the first thing to die when the medal shrinks, which is why the solid
      version with a centre boss is drawn beside it every time.
      **12.** The project lead sent **the flag of Madeira** and said the cross was too big and the
      wrong shape. Both true.
      — ⚠⚠ **THE FLANKS ARE CONCAVE, AND THAT IS THE WHOLE SHAPE.** What had been drawn was a plain
      **cross pattée** — straight-sided arms flaring to wide tips. The *Cruz de Cristo* has arms
      whose flanks **curve inward**. **A straight flare is any medieval cross; a concave flare is
      that one**, and that single difference is most of why the drawn version looked generic. Now
      built with the flank control point pulled *inside* the waist-to-tip line.
      — ⚠ **And it covered the rim.** Filling the whole seal threw away the bevel, the beading and
      the bounce light — every part of the medal that took rounds to get right. It now leaves a
      clear band of metal between the tips and the cord, and the rim reads again. **"Fills the
      stamp" and "keeps the medal" turned out to be in direct conflict, and the medal wins.**
      — ✅ **Added a `crossShapeCheck` in flat flag colours — red on yellow, white inner cross, no
      metal at all.** Facets and gold make it impossible to judge an *outline*; this is the only
      fair way to ask **"is this that cross?"** before dressing it up. ⚠ Worth keeping as a habit:
      judge silhouette flat, judge material in metal, never both at once.
      — The inner cross is plain, constant width, and **stops short of the tips** exactly as the
      flag's does — stopping short is what keeps the red visible at the ends.
      **13.** *"Make the cross more like a + sign, with more straight lines."* ⚠ **Rather than guess
      how much straighter, the whole scale is drawn — A to E**, from a plain `+` to the flag's
      cross, flat in flag colours and then on gold at study and 64 dp. **Pointing at one is faster
      and more exact than describing one**, and it turns a matter of taste into a number.
      — **Two parameters do all of it.** `flare` — how much wider the tip is than the waist, where
      `1.0` is a true `+` with parallel sides. `curve` — how far the flank bows inward, where `0`
      is a straight line. ⚠ At `flare: 1.0` the shape has **no flanks at all**: a `+` is two
      overlapping bars, twelve right angles and nothing else. Every step after that is a departure
      from the sign towards the heraldic cross.
      — ⚠ **The waist widens as the flare shrinks, deliberately.** A `+` built with a heraldic
      cross's waist is a spindly thing; holding the *tip* width roughly constant is what makes the
      five comparable rather than just five different sizes.
      — **My reading: C** — straight lines throughout with real flare — is the most likely answer
      to *"more like a + with straight lines"* without giving up being a cross at all. But it is
      one click on the page, so the guess costs nothing either way.
      **14.** *"Sinceramente isto está a parecer uma cruz religiosa ou dos cavaleiros lendários."*
      ⚠⚠ **Correct, and the fault was a proportion rather than the outline.** On the flag the white
      cross is **thick** and runs **almost to the tips** of the red one. Mine was thin and stopped
      short, which leaves the red dominating — **and a big red flared cross with a thin white line
      through it *is* a Templar cross. The white `+` is the only thing stopping it being one.**
      — **Two numbers changed and neither is the shape:** the inner cross roughly **doubles in
      thickness** and reaches **90%** of the red instead of 80%.
      — ✅ **The flag is now drawn beside the medal**, and beside the old proportion too — same
      outline in both, only the white cross differs, and the difference is the entire reading.
      ⚠ **Describing a proportion in prose is what produced four wrong versions.** Putting the real
      thing next to the drawn thing makes the error obvious in a second. **Compare against the
      source; do not argue about it** — same habit as the flat shape check, and it should survive
      into whatever gets promoted.
      **15.** *"Straight lines and at the end triangle shape."* ⚠⚠ **That sentence is the geometry,
      and it is not what any previous round drew.** Every version flared **continuously from the
      centre** — a cross pattée. **That is a Templar cross by construction**, and no amount of
      adjusting flare or curve was ever going to stop it being one. **Four rounds spent tuning the
      wrong parameter.**
      — **The flag's cross is three parts:** a **parallel-sided bar** from the centre for most of
      the arm, then the sides **step out on straight diagonals** — the triangular shoulders — then
      a **flat tip**. ⚠ **The bar is the whole point.** An arm that is a rectangle for two thirds
      of its length reads as a `+`; an arm that widens from the very centre reads as heraldic. Same
      tip width, same reach, completely different object.
      — ✅ `crossFlag()` takes a **`shoulder`** parameter — where along the arm the flare begins.
      At `1.0` there are no shoulders and it is a plain `+`; at `0` it is the cross pattée that was
      wrong all along. Drawn at 0.7 / 0.6 / 0.5 so the dial can be set by eye.
      — ⚠ **The lesson, and it is the same one three rounds running:** I kept adjusting *numbers*
      inside a construction that was itself wrong. **The user's description named the construction
      in eight words.** When a shape is not converging, stop tuning it and ask what it is built
      from.
      — ⚠ **NEXT ACTION: the project lead looks at `tools/out/rank.html` and says what survives.**
      Then, and only then, promote the chosen seal into a pure module beside `stampTier.ts` with a
      second renderer, and replace `TIER_METAL`'s flat fills.
      — ⚠ **No SVG filters, ever, in whatever is promoted.** `feGaussianBlur` is unreliable in
      `react-native-svg` on Android. Shadow is an offset copy, deboss is three passes, sheen is a
      gradient — that constraint is why these sketches are drawable by the app at all.
      — **Still to build:** the **per-place assignment** for all sixty (draft and veto, D-064); the
      **date** on the stamp; ~~**more levadas** now D-002 is loosened, with **PR numbers** as the
      spine~~ (T-066b); and **3D** later (`TIER_METAL.sheen` exists unused for exactly that).
- [ ] **T-164** **Import walks the app did not record** ⇠ T-021, T-104, D-040 ⚠ **requested 2026-08-18**
      — **The project lead:** *"One thing we should add is the ability to import data from Health,
      Strava, Google Timeline, GPX, etc..."* — after reading that the reference app's real feature
      is import, not export. It is a good fit for Madeira specifically: a visitor who walked three
      levadas before installing has a passport that says 0.
      — ⚠⚠ **THESE ARE NOT ONE FEATURE. THEY ARE FOUR, AND THREE OF THEM COST THE PRIVACY CLAIM.**
      **GPX is a file the user picks.** No account, no network, no permission, nothing new to
      declare — and Strava, Garmin, Komoot and Google Timeline all *export* GPX or JSON, so the
      file path covers most of the want at a fraction of the cost. **Strava is OAuth and an API**:
      accounts, tokens, a network call on our own account, and a third party who then knows the
      user walks in Madeira. **Apple Health is iOS**, and there is no iOS build (D-032). **Google
      Timeline** is an export file today, so it lands in the GPX/JSON bucket.
      — ⭐ **Recommended v1 subset: import a file the user hands us. Nothing else.** Everything
      above the file is a different decision and should be raised as one.
      — ⚠⚠ **THE REAL TRAP IS NOT THE PARSING. IT IS WHETHER AN IMPORT CAN EARN A STAMP.**
      An imported track is a file anyone can write. If it feeds `runAwardPass`, **the passport
      stops being a record of where you went and becomes a record of what you uploaded** — and the
      app has spent four decisions insisting it never claims a visit it cannot stand behind (D-002,
      D-009, T-149's "the app is politely calling you a liar", D-065's confidence values). A
      stamp earned from a stranger's GPX is the same failure as a false geofence award, except
      deliberate. **Decide this before writing a parser**, not after.
      — Three shapes, none chosen: **(a) drawn but never credited** — the trace appears on the map
      and in the souvenir, no stamps, which keeps the passport honest and is the smallest thing
      that answers the request; **(b) credited with a visibly lower confidence**, which D-065's
      column already supports and T-149's UI already knows how to talk about; **(c) credited
      normally**, which is the one to argue *for* explicitly rather than fall into.
      — **What already exists:** `tools/import-sensor-logger.mjs` parses a third-party export into
      the app's own fixture shape, so the reader/normalise half has a working precedent. ⚠ It has
      **never seen a real export** either.
      — ⚠ **`exportTrace.ts` and D-040 are the other end of this.** The masking rule exists so a
      trace cannot publish where the user sleeps; an *imported* trace has never been masked by us
      and must go through the same door before it reaches a souvenir.
- [ ] ⚠⚠ **T-175** **The sampling downshift is driven by the thing it exists to reduce**
      ⇠ T-034, T-054 ⚠ **found 2026-09-22 while auditing efficiency**
      — **`applySamplingGate` runs in exactly one place**: inside the location task
      (`backgroundTasks.ts:94`), i.e. **only when the OS delivers fixes.** It reads a ten-minute
      window of them and downshifts to the `stationary` profile when nothing has moved.
      — ⚠⚠ **So the cheapest state is the one the app cannot notice it is in.** A phone indoors
      on a table, GPS trying and failing, delivers **nothing** — so the gate never runs, and the
      profile stays wherever it was last set. On the `precise` tier that is
      `pauseWhenStationary: false`, i.e. the OS is never allowed to stop the chip either. **The
      worse the situation, the less likely the mechanism that fixes it is to fire.**
      — **Measured on the P30**, stationary indoors: the OS request was
      `ACCURACY_FINE gps requested=+10s0ms` from `com.proa.madeira`, which is `walking × precise`
      uniquely (30 s ÷ 3 = 10 s, accuracy `high`). It had been that way for as long as it had been
      running. ⚠ `precise` is **not** the default — `DEFAULT_TRACKING_QUALITY` is `balanced` and
      its reasoning is sound — but any user who picks *Máximo detalhe* gets this.
      — **Candidate fixes, none chosen:** *(a)* give the gate a second trigger that does not
      depend on fixes arriving — ⚠ which costs a periodic wake-up, the very thing being saved;
      *(b)* let the OS decide, by never setting `pauseWhenStationary: false`, which makes the
      `precise` tier cheaper and slightly less precise; *(c)* treat **absence** of fixes as
      evidence of stillness and downshift from the health check, which already runs. **(c) looks
      cheapest and reuses a wake-up the app already pays for.**
      — ⚠ **This wants T-054's real numbers before it is tuned**, and those want a healthy
      battery. What is measurable here regardless is **GPS-on time and wake-up count**, which a
      degraded battery does not distort.
- [~] ⚠⚠ **T-177** **On real hardware the map sometimes never appears — blank light-grey screen,
      no Google wordmark** ⇠ found 2026-09-22 on the P30, release builds, seen by the project lead
      — **Signature**, from `dumpsys activity top`: `GoogleMapsView` → `ComposeView` →
      `AndroidViewsHandler` with **no child** — maps-compose never attached its `MapView`. A good
      launch has a `ViewFactoryHolder` there, and uiautomator shows *"Mapa do Google Maps"*. The
      Maps SDK itself starts cleanly both times (key accepted, renderer LATEST, a GL surface made);
      no error or exception is logged. The buttons over the map render normally.
      — **Tally: 2 blank of 9 launches**, one on each build (field and plain release), both the
      first launch after an install or force-stop. Fine: 3/3 cold starts after force-stop, 3/3
      reopen after Back, 1/1 launch after an install whose process the recorder had already
      started. **Not reproducible on demand.** The only error near a failure was
      `HeadlessJsTaskContext: Cannot start headless task, CatalystInstance not available` —
      the location task firing before React was up — ⚠ which is also a possible recording gap
      at cold start and deserves its own look.
      — ⚠ **First hypothesis was wrong and is recorded so nobody repeats it:** the debuggable
      manifest flag (T-176) was blamed on one A/B pair; the plain build then failed too.
      — **Workaround for a user today:** swipe the app away from recents and reopen. The
      recorder is unaffected — `soak-check.sh` read ALIVE through every blank map.
      — **Next step:** a launch loop on the P30 (force-stop / install / reboot × N) logging the
      signature, to find the start path that fails; then read how `expo-maps` mounts its
      composable. Nothing tests a screen (T-145/T-167 shape), so only a device sees this.
      — **The acceptance bar and the plan are in *Release readiness* at the top of this file
      (2026-09-23):** 60 clean launches in a row before a fix counts. The cold-start warning is
      split out as T-196.
      — ✅ **MEASURED 2026-09-23 on the P30:** 30 force-stopped cold starts, field build `2ea386f`.
      Each launch was polled every 1 s with `dumpsys activity top`, **restricted to Proa's own
      task**:
      - **24** normal: map in 2–6 s, median 3 s.
      - **3** late: `AndroidViewsHandler` with no `MapView` for 13–34 s, then the map (17/22/38 s).
      - **3** failed: still empty at 45 s.

      So **20% go wrong and 10% show no map within 45 s** (95% interval ≈2–27%). The old *"2 of
      9"* was about right. Some "blank maps" are ~20-second delays, not permanent; nothing waited
      longer than 45 s, so whether the rest ever recover is unknown.
      — ⚠ **Three probes were wrong before this one, all recorded so nobody repeats them:**
      1. A fixed 8 s check counted a late map as blank.
      2. `uiautomator dump` crashed *itself* when polled (*"UiAutomationService already
         registered"*), inflating times and producing false "other" results.
      3. `dumpsys activity top` lists every task, and a "holder present" check matched
         **WalkNYC's** map.
      — **Not the cause, checked:** the Maps SDK's `ClientParamsBlocking` stack appears in two
      failures and in none of three later slow launches, so it does not tell good from bad.
      — **Lead, untested:** every launch fires a burst of `madeira-geofencing` jobs on the main
      thread (0–33 per launch) as the region set is re-registered. **Next experiment:** the same
      loop with the launch-time geofence refresh suppressed, A/B. ⚠ Launches were slower after 30
      back-to-back cold starts; run A and B interleaved, not one after the other.
      — **Mitigation available whatever the cause:** remount the map when no `MapView` exists after
      N s (a key change on the expo-maps view). A workaround, not a fix, and it must be called
      one.
      — ✅ **2026-09-24: a mechanism, read from source (commit `1dfb549`).**
      - **Why the map is blank.** `ExpoComposeView` (expo-modules-core 57.0.10, the same on Expo's
        `main`) pins the map's composition to `appContext.currentActivity` **when the view is
        built**. With no current Activity it falls back to disposing the composition on the first
        re-attach after a detach. That listener runs after `onAttachedToWindow` has made a fresh
        composition, so the fresh one dies and nothing replaces it. That is the measured
        signature.
      - **What the log shows.** Stuck launch 24: maps-compose's initializer at 28.796, a `MapView`
        created at 28.804, the map ready at 29.033, and at 10 s no `MapView` in the tree.
      - **When the Activity is missing.** React sets it in `onHostResume`, the same moment
        `AppState` turns `active`. It can be null while views mount when JavaScript was already
        running (T-196). 2 of the 4 captured blanks were warm starts into a process that already
        existed.
      - **Fix:** `map/mapMountGate.ts`. The map waits for the first `active` and then latches. A
        test fails if `GoogleMaps.View` renders outside the gate.
      - **Also read, not the cause here.** maps-compose's `GoogleMapsInitializer` catches
        `Exception`, and coroutine cancellation is one. A map disposed mid-init therefore leaves
        the state `FAILURE` for the life of the process.
      — **Baseline on the plain release before the fix:** **1 blank in 97 force-stopped cold
      starts** (probe 5: 1/25; probe 6: 0/72), against 6/30 on the field build on 2026-09-23. On
      cold starts, "60 clean in a row" cannot tell a fix from luck. **The proof targets warm
      starts** (`warmloop.sh`: Back, wait 2–12 s, relaunch, with the recorder keeping the process
      alive).
      — **Warm starts on the old build: 0 blank in 30** (all 30 in the same process, map in
      0–1 s). ⚠ So Back-then-relaunch does **not** reproduce it. The stuck launches were into a
      process that existed with **no Activity ever having run in it**, which Back does not make.
      The trigger is not reproduced on demand; the gate removes a code path that produces the exact
      signature, and that is all it can claim. ⚠ **A probe mistake, recorded:** the first old-build
      run was corrupted by a second loop still driving the phone. `TaskStop` does not kill the
      child bash script here, so the loops now take a pid lock.
      — ✅✅ **THE CAUSE, 2026-09-24: a maps-compose 6.10.0 bug, googlemaps/android-maps-compose#776.**
      - **The bug.** expo-maps pins 6.10.0. There, `GoogleMapsInitializer` sets `SUCCESS` inside
        `withContext(IO)`. A recomposition before `withContext` returns cancels the
        `LaunchedEffect`, and `catch (_: Exception)` turns the cancellation into `FAILURE`, which
        is never retried. Fixed upstream in **6.12.0** (#778).
      - **The trigger, measured.** 22/22 blank launches ran in an app process that already
        existed before the launch (no class loader, no Firebase provider, no `onCreate` lines).
        37/37 good ones created theirs during the launch.
      - **Remounting does not help.** 3/3 blank maps stayed blank, because the state was
        `FAILURE`.
      - **The gate from `1dfb549` was wrong and is reverted.** Its marker never fired in 60
        launches, 17 of which went blank.
      - **Fix (`675ae50`):** `plugins/withMapsComposeFix.js` forces 6.12.1 in `allprojects`.
        expo-maps is a **precompiled AAR**, so compatibility was checked, not assumed: 17/17
        classes and 34/34 methods and fields it references exist in 6.12.1, and the checker flags
        planted fakes. `src/mapsComposeFix.test.ts` fails once expo-maps pins ≥ 6.12.0.
      - ⚠ **The probes harmed the phone.** After hundreds of force-stops, EMUI's iAware
        force-stopped Proa 2 ms after launch (`iAwareF[CrashClean]`). A normal launch worked
        again minutes later. Keep device loops short and spaced.
      - **Release loop on 6.12.1:** 29/29 clean, but **all 29 were fresh processes** (the reinstall
        reset EMUI's prelaunch). That says nothing about the fix. **The proof is an A/B on the
        failing path:** field builds with 6.10.0 and 6.12.1, `bgstart.sh`. It kills the process,
        Android restarts it in the background, then the app is opened.
      - ⚠ **That A/B cannot be run on this phone (tried 2026-09-24).** After a kill, EMUI never
        restarted the process in the background within 90 s (T-210 again). `run-as kill` is
        denied by SELinux on the release-signed process. No pending job existed to force. The
        pre-started processes came from EMUI's own prelaunch, which cannot be triggered. **What
        stands:** the upstream report names exactly 6.10.0 and exactly this symptom, and the device
        behaves as that bug predicts (map created then torn down; no recovery on remount; only in
        pre-started processes). The fix is Google's own. **Open:** a blank-prone launch seen
        coming up on 6.12.1. It will happen with ordinary use once EMUI prelaunches Proa again.
        Check with `adb logcat` for a launch that has no `createClassLoader … com.proa` line.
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
- [~] **T-105b** ~~MOVED TO v2 2026-08-12 (D-051)~~ **BACK IN v1 SCOPE 2026-08-16 (D-063).**
      Encode the storyboard to an MP4 ⇠ T-105a, T-105c
      — ⚠ **Not a commitment yet — a spike.** The deliverable that turns this into a promise is
      **one five-second MP4 written on the project lead's own Android**, not a plan. Until that
      exists, treat the video as unproven.
      — ✅ **The sampler landed 2026-08-18: `souvenir/frame.ts`** (pure, 15 tests). `frameAt(film,
      t)` turns the storyboard into what is on screen — eased camera, the trace drawn so far, the
      stamps landed and how long ago, the finale's numbers — plus `frameTimes` for the encoder's
      schedule and `projector` for lat/lon → pixels. **The remaining half of T-105b is the encoder
      itself**, which needs Kotlin and a device (`docs/video-encoder-research.md`).
      — ⚠ **It is deliberately not a bet on the video.** The same `frameAt` drives an in-app
      **replay** from a wall clock — see **OD-12**, which the project lead opened the same day.
      — ✅ **`tools/preview-film.mjs` draws a contact sheet**, because nobody had ever seen a frame.
      — ⚠⚠ **THE TARGET CHANGED 2026-08-18 (D-076): the film is the map now**, so encoding it means
      encoding **Google's map**, not frames this app draws. That makes the encoder half *less*
      certain than `docs/video-encoder-research.md` assumed — a native map renders on its own
      surface, `captureRef` over it is not reliable, and the Maps SDK's `snapshot()` is slow and
      may not be exposed by `expo-maps`. **Treat the exported video as an open spike again.**
      — ⚠⚠ **AND THERE IS NOW A LICENCE TO OBEY.** Google's Geo Guidelines permit Maps imagery in
      online video for *"educational, instructional, recreational, or entertainment purposes"*
      without asking — a user posting their own holiday is squarely that. But **the attribution
      must survive**: *"Don't remove, obscure, or crop out the attribution information"*, and it
      must stay beside the imagery. **The encoder may not crop the Google wordmark and no overlay
      of ours may cover it.** ⚠ The replay's hero number is centred low and the wordmark sits
      bottom-left; **nobody has checked whether they collide** — that check belongs to this task.
      ⚠ **Our own marketing video is a different case and needs Google's approval** (T-133/T-161).
      — ⚠ **The old framing worry below is obsolete.** With a map under the trace there is no empty
      frame to fill, and the three options are moot (D-076).
      — ⚠⚠ **What it found before the rewrite, kept because it is why the rewrite happened:**
      Measured on all three routes: the trace fills **108 px of 108 across** and **10–35 px of 192
      down**. An east–west walk in a portrait frame is a thin horizontal line floating in a tall
      black rectangle — and most of Madeira's coastal and levada routes run east–west. The
      arithmetic is right and the picture is poor, which is exactly the failure the second-renderer
      rule exists to catch (the stamp mark that passed every geometry test and rendered as a
      crosshair).
      — **Three ways out, none chosen — this wants the project lead's eye:** (a) **rotate the
      camera** to the route's principal axis so the walk runs down the frame, which is what Relive
      does and is the only option that actually fills it; (b) **use the empty space** — the walk is
      a band and the rest is the card's words, stamps and hero, which is closest to the still
      souvenir already approved (T-105d); (c) **accept it**. ⚠ Option (a) is a real change to
      `composition.ts` and would need its own tests.
      — Notes: `docs/task-notes.md` (T-105b)
- [~] **T-105d** ✅ **STARTED 2026-08-16 — the card is composed and can be looked at.**
      `app/src/souvenir/shareCard.ts`: a 9:16 layout — destination, dates, the hero `23 / 60`, the
      trace, the places named, the app's mark — plus an SVG renderer, which is what
      `react-native-svg` (already a dependency) draws. 12 tests.
      `tools/preview-souvenir.mjs` writes the same card to `tools/out/souvenir-card.svg`, from a
      real route cleaned by the app's own `traceCleanup`, so the souvenir cannot flatter the map.
      — ⚠ **The preview earned its keep immediately**: the names were set on one line and shrunk to
      fit, which took the most personal line on the card down to 20 px on a 1080 px image. They
      wrap now, at a size chosen to be read.
      — ✅ **And it can now leave the app, 2026-08-16.** The project lead chose the capture
      library. `react-native-view-shot` photographs the drawn card; `expo-sharing` hands the PNG to
      the OS share sheet; both are audited in `docs/dependency-audit.md` and **neither makes a
      network request** — what changed is that the user can hand a file to another app *on purpose*,
      which is what D-001 always allowed.
      — ⚠ **The card is drawn from data, never screenshotted from the UI**, so the trace goes
      through `getExportableTrace()` and the accommodation masking D-016 requires. A capture of the
      map screen would have bypassed the only door D-040 permits.
      — **Share lives on the passport**, opposite the back control where iOS puts it. The card is
      mounted off-screen to be photographed and unmounted after: `captureRef` photographs a view,
      not a description.
      — ✅ **VERIFIED ON THE EMULATOR 2026-08-16.** Rebuilt with the new native modules, tapped
      Share, and the Android share sheet opened with the real card in its preview: *Madeira*, the
      dates, `1 / 60`, the drawn trace, *Forte de São Tiago*, the app's mark. The SVG → PNG →
      share-sheet path works end to end.
      — ⚠ **And it settled a question the tests could not**: Hermes has no
      `Intl.DateTimeFormat.formatRange`, so the card takes the spelled-out fallback — *"August 14,
      2026 – August 16, 2026"*. The feature detection is the live path, not a precaution.
      — ⚠ **Two bugs found while building it, both by tests.** `formatDateRange` printed
      *"12–August 19, 2026"* on a month-first locale, because the same-month shortcut assumed the
      day comes first; it uses `Intl.DateTimeFormat.formatRange` now, feature-detected because
      Hermes ships a partial `Intl`. And the pure/impure split earned itself again: the formatter
      could not be tested while it sat in the module that imports `expo-sharing`.
      — ~~DROPPED 2026-08-12~~ **REVIVED 2026-08-16 (D-063), and it goes first.** Make
      the trip worth sharing as a **still image** — the trace, the number, the stamps earned —
      plus the share sheet. ⇠ T-074, T-107, T-108
      — **Why first: it is the only part with no unknowns.** No native code, no new dependency,
      both platforms, and it can be judged in the workbench before it reaches a phone. It is most
      of the distribution value at a small fraction of the risk, and it does not compete with the
      soak tests for the phone's time.
      — Notes: `docs/task-notes.md` (T-105d)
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
      — ⚠ **D-062 (2026-08-16) is this task winning an argument, and it is worth reading as
      precedent**: region progress had a decision behind it (D-027) and a computed number ready
      to render, and it still does not go on the map screen, because the screen is allowed three
      things. The fourth control has to be asked for by the product, not by the data.
      — **Started 2026-08-13, from screenshots rather than from reading the code.** Three things
      the running app was doing that no test could see: a LogBox toast for the known T-063b glyph
      error sat **on top of the passport button** (a tap opened a red error page instead of the
      passport); the passport's stamps were 62 dp postage stamps in mostly-empty cards; and empty
      category rows were full-height grey slabs. Now: the known error is silenced by its exact
      text, stamps are 96 dp, and an empty row is a slim outline.
      — **Measured again 2026-08-16, this time from a checked-in script**
      (`tools/ui-audit.js`, run in the workbench). Every screen, every control:
      **13 screens, no overlaps, no clipped text, nothing off the edge**, and the primary screen
      is at **2 controls (Always) / 3 (While-Using)** — which is design brief §3's target met,
      and no sign of the banner accumulation the reference app suffers.
      — ⚠ **One failure, and it was invisible to the last measurement pass.** The passport's
      *See all* (added by T-144) is a 41 × 19 dp word carrying `hitSlop={spacing.sm}` — a
      **57 × 35** target against the 60 dp floor D-015 chose over the platform's 44. Now
      `SEE_ALL_HIT_SLOP`, four measured sides, 65 × 60, with ~8 dp of clearance to the sticker
      below it.
      — ⚠ **Why T-113's pass could not have seen it: react-native-web does not render `hitSlop`.**
      The DOM shows the *word*, not the target, whatever the prop says. So the measurement is
      necessary and not sufficient, and `accessibility.test.ts` now refuses a `hitSlop` written
      as one number — the shape that cannot be checked against anything. Probed: the rule fails
      on the old line and passes on the new.
      — **What is left is judgement, not measurement**: whether anything on these screens should
      be *removed*. That wants the project lead's eye and T-065 (outdoors, at arm's length).
      — Target is already set by `docs/design-brief.md` §3: map plus three controls. Watch
      specifically for banner/promo cards accumulating over the map; the reference app loses the
      top third of its map to two stacked dismissible banners.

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
      ✅ **Copy revised 2026-10-07 (T-269), pending the lead:** `marketing/archive/marketing-plan.md` §4. The
      Portuguese in *tu* (D-098), with a 30-character title (*Bruma: Madeira por onde passei*) and a
      79-character short line; the privacy paragraph no longer claims "nothing measuring how you use
      the app", which the Data safety form's *Analytics* row (the Maps SDK) contradicts; the picture
      paragraph covers the trips list and the timelapse. **Left:** the lead's approval and the data
      decision it depends on; 6 to 8 screenshots per language (the P30's trace is the lead's real
      movements, so their choice which); the founder line once its window exists.
      **Screenshots without the lead's trace, 2026-10-08:** `tools/make-demo-route.mjs` writes a
      modelled drive on real roads (`tools/routes/demo-drive.txt`, 9 km from the Forte); replayed
      on a fresh emulator install with an outing, it lit 7.8 km and earned the Forte's stamp. Four
      English candidates in `tools/out/store-candidates.html` (map, passport, place card, trophy);
      the trip viewer's map drew no tiles on the emulator after 45 s, so it is not among them.
      Found on the way: "1 / 80 place collected" (`7b7d40c`). **Upload-ready:** `store/screenshots/`,
      the four cut to 720 × 1440 (Play refuses longer than 2:1; the capture is 2.17) and saved
      without alpha, by `tools/store-screenshots.mjs`.
      ✅ **Feature graphic chosen 2026-10-07: B, the flag as drawn** (of A, B, C, then B against three
      quieter versions; the lead: "I'll keep B"). `store/feature-graphic.png` (1024 × 500, 24-bit
      RGB: Play refuses alpha there) and `store/icon-512.png`, both written by `build-icon.mjs` from
      the icon's art (`lib/feature-graphic.mjs`), so they cannot drift from the launcher.
      ✅ **Feature graphic replaced 2026-11-24: G2**, the island as a light map with "Bruma" and
      MADEIRA on its left. The lead found B "a bit too similar to the icon"; rounds three (D, E, F,
      dark) and four (G, G2, H, lighter, "more professional finish") drawn, G2 picked. Lit roads are
      every expressway plus a few `drivenRoute` trips, not a trace (D-016). The name is text, so
      `build-icon.mjs` renders with system fonts (Segoe UI): build it on Windows. Awaits the lead's
      upload to Play.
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
