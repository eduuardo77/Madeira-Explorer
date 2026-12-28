# Tasks

The open work: every task not yet done, under the section it was planned in. Current state and
order of work: `HANDOFF.md`. Finished tasks: [`docs/tasks-done.md`](docs/tasks-done.md).

**This file is the short version.** Before working on a task, read its full notes:

```bash
sed -n '/^### T-158$/,/^### /p' docs/task-history.md   # one task, whole
grep -A30 "^### T-063" docs/task-notes.md      # post-mortems
```

**Keep each entry to about three lines:** title, state, what is left. Everything longer goes to
`docs/task-history.md` under `### T-xxx`, newest first. IDs are stable: never renumber. `⇠ T-xxx`
is a dependency. A ticked task moves to `docs/tasks-done.md`, its history with it.

Legend: `[ ]` not started · `[~]` in progress · `[!]` blocked.

---

## In progress and recent

- [ ] **T-394** `ensureActivityUpdates` and `ensureMotionWake` write to the diary unguarded, though the file promises
      never to throw. With the database locked, a permission just given reads as refused, a batch loses its
      activity labels, and *Começar passeio* ends in an error after recording began. Found by T-393's tests,
      never seen on a phone. **Left:** guard both lines, then drop `todo` from the test.
- [ ] **T-395** A motion permission given after the motion wake was armed is not used by it until the app's process
      restarts: `MotionWakeTaskConsumer` asks for Google's activity updates only in `didRegister`, and Expo's
      `registerTask` on a task that exists only calls `setOptions`. The significant-motion sensor still wakes
      it; the *still* labels (T-286) do not come. ⚠ A first install looks like the usual case:
      coming back from the *always* screen starts recording and arms the wake (`App.tsx`, `onReturnToFront`),
      and the motion permission is asked next. So a stop while driving may not sleep, and uses more battery,
      until the process restarts. Read in the code, not reproduced. **Left:** ask again in `setOptions` and re-arm on a grant; needs a phone.
- [~] **T-384** Faster opening. Steps 1 to 5 on `main` and the P30 (28 Dec): roads current 2.4 s after
      launch (was 5.3), the passport's first opening 0.3 s (was 0.5), zoom drops fewer
      frames on the first pass over a town.
      **Left:** the next store version.
- [~] **T-383** Overall polish: video, timelapse and medal screens. On `main` and the P30 (28 Dec).
      Not seen: a locked medal's sheet, a phone that cannot save, English, German. **Left:** the
      lead's eye, the next store version.
- [~] **T-382** A calmer passport page (D-120). On `main` and the P30. **Left:** the next store version.
- [~] **T-381** An ended trip's roads are finished before anyone reads them (`finishTripRoads`). On
      `main` and the P30. Leave the 26 Dec totals report out of averages. **Left:** a trip ending on
      the phone, a store version.
- [~] **T-376** Buttons kept clear of a three-button bar (`bottomClearance`). **Left:** the Xiaomi
      itself; video, unlock, medal and place cards and first run not opened with three buttons.
- [~] **T-375** The video saves on weaker phones (`encoderLadder.js`), and a film returns to its day.
      Tested only by making the P30 refuse. **Left:** a real weaker phone.
- [ ] **T-364** Lag, and a stamp page that must not scroll. Built, on the P30. The lag the lead feels
      was not in the frame counts. **Left:** the lead's word on it.
- [ ] **T-359** A shared trip carries a link to get the app. Live since version 19, video share only.
      **Left:** see the caption in WhatsApp on a phone that has it.
- [ ] **T-351** Lit roads: dashed tunnels and a white edge. Built, cost too many fps, unwired 7 Dec.
      A new attempt must come with its fps; idea: a per-line zoom floor in the expo-maps patch.
- [ ] **T-333** R8 for release builds (Play's deadline: February 2027). On since version 17, live since
      5 Dec. **Left:** a week of clean crash reports (*Falhas e ANRs*), then close.
- [ ] **T-326** Ask for a Play rating, rarely (D-111; from the second stamp since version 19).
      **Left:** Google's sheet has never been seen; it shows only on a copy installed from Play.
- [ ] **T-321** A stale *still* label drops driving to walking on a slow departure. Narrow rule built,
      with a replay fixture. **Left:** see it fire on a real departure.
- [ ] **T-320** First-run tour (D-113). Built, seen on the P30. **Left, the lead:** the welcome card
      after it repeats stamps and roads.
- [ ] **T-318** Launch price €2.99 (D-110). Live. **Left: on 1 March 2027 the lead sets
      `passport_madeira` back to €5.99** in Play Console. Texts say *launch price*, never "50% off".
- [ ] **T-314** When a trip ends: silence never ends one; totals add up across trips. On the P30 since
      9 Dec. **Left:** a phone with two real trips.
- [ ] **T-313** A driven road left dark by a GPS gap (`corridorBetween`, MATCHER_VERSION 7). On the P30
      since 9 Dec. **Left:** see it on a drive.
- [ ] **T-302** The buy button says what it buys. Built, seen on the P30. **Left:** airplane mode on a
      Play install: which code the price lookup returns decides whether the offline line ever shows.
- [ ] **T-294** A leftover batch must not raise the profile at home (`LEFTOVER_FIX_MS`). Built.
      **Left:** see *a leftover batch* in the P30's diary; not seen by 9 Dec.
- [ ] **T-288** GPS held at home after an install or restart. Fixed and seen on the P30, 27 Oct.
      **Left:** one night at home off the cable, for the battery.
- [~] **T-279** *Ver a tua viagem*: photo done, film rebuilt (**Provisional**; P30 54 fps for a day, 46
      for the whole trip). **Left:** the lead watches the film.
- [~] **T-277** The unlock offer from the first day (D-105). Seen in the workbench only. **Left:** the
      3rd and 5th stamp pop-ups and the three-place sheet on a phone.
- [~] **T-270** The smoke test passes the animated screens. Passes on the P30, 12 steps. **Left:** the
      stamp pop-up step, which needs a real new stamp.
- [~] **T-268** The Data safety form. Submitted, last change 8 Dec 2026. **Left:** its outcome is not
      recorded; the packet capture (T-117b).
- [~] **T-264** Inventory of permissions, tables and connections. Done, in
      `docs/store-privacy-answers.md`; socket sampling saw only Google. **Left:** the packet capture (T-117b).
- [~] **T-258** An update must not stop the recorder. On EMUI's *automatic* launch setting it stops
      silently; on *manual* the notice appears, so the app guides Huawei users there. **Left:** the
      first-run card on a phone; the day-after check (T-049).
- [~] **T-256** The place card. Done, in its ground's colours. No Directions button, on purpose
      (D-055): *Ver no mapa* does it. **Left:** nothing recorded; close if the lead agrees.

## Release readiness (from the 22 September review)

Finding IDs (P0-1 to P2-10) are in `docs/archive/app-review-2026-09-22.md`. **A task is done when it
has:** the change; a test that fails if it is reverted; evidence on the P30 for anything a user can
see; the docs updated in the same commit.

### Decisions only the project lead can make (tier 3)

- [~] **T-214** A quiet progress line on the home map (D-090). Built. **Left:** judged by eye outdoors.

### The map lights roads, not GPS positions (D-093)

- [ ] **T-246** ⚠ The outing that tunes D-093 (**the lead, outdoors**) ⇠ T-245. Recording with the app
      closed passed. **Left:** a street-zoom walk to tune `mapMatch.ts` and `motionGate.ts` (all *NOT
      TUNED*), and the start delay from the door.
- [ ] **T-248** The step counter for canopy gaps ⇠ T-246. Needs native work; only if levada stretches
      turn out to have no fixes.

### The monetisation build (D-089, D-091)

Definition of done: §1.3 of `docs/archive/monetization-execution-plan.md`.

- [ ] **T-156** Play Billing: one non-consumable, `expo-iap` ⇠ T-155, T-117. Ends the claim *no network
      requests*; privacy copy must say so. Its parts:
- [~] **T-156b** The store adapter (`storeBilling.ts`, `passport_madeira`). Code and tests done.
- [~] **T-156d** The unlock sheet. Built, seen on the P30.
- [~] **T-156 verification (plan §6)** First test purchase went through on 5 Oct 2026: V2 and V3 pass.
      **Left:** the relaunch check, V4 to V10. The buyer must be in *License testing*, not only on the
      internal testing list, or Google charges a real card.
- [~] **T-249** The paywall, its reminders and the stamp pop-up (D-097). Built, on the P30. **Left:** R1,
      R2 and E3 not seen on the phone; they need probes.
- [~] **T-251** A collected stamp's card as a trophy. Built, on the P30. **Left:** *Partilhar* not tried
      (the picture is hidden since T-327).
- [ ] **T-157** Say what is waiting, once. **Superseded by D-097** (a standing reminder is wanted).
- [ ] **T-237** ⏸ Tilt, set aside 6 Oct. If it returns, `expo-sensors` needs a patch first: its rate
      ignores what the app asks.

### The second review's findings (`docs/archive/app-review-2026-09-24.md`)

- [~] **T-216** The privacy policy says only what is true. Text done, held by tests. **Left:** controller
      and contact (T-187); the lead's eye on the Portuguese (T-160b).
- [~] **T-217** The replay without a stamp. Code done. **Left:** see it on a trip with none.
- [~] **T-218** The place card shows the stamp, white, option B (the lead's choice). Built. **Left:**
      nothing recorded.
- [~] **T-219** A passport row shows part of the next stamp (`stripLayout.ts`). Built, seen in the
      workbench. **Left:** the phone.
- [~] **T-221** Licences: what really ships, 286 packages (`tools/build-licences.mjs`). **Left:** nothing
      recorded beyond a look on the phone.
- [~] **T-222** Every screen opened before a release (`tools/smoke-release.mjs`). Passes on the P30; what
      is left is T-270.

### Stage 1: release hygiene

- [~] **T-190** No English leaks in Portuguese or German, and a gate that finds them. Code done; card and
      passport seen. **Left:** refusal alerts, confirmation prompt and reveal seen on a phone. Single
      English words are the gate's blind spot.
- [~] **T-192** Share: a proper file name, disabled at zero stamps. Built. **Left:** the file name was
      never seen (the picture is hidden since T-327).
- [~] **T-194** Release permissions trimmed to 12, both directions tested. **Left:** a notification had
      not yet fired on that build.

### Stage 2: correctness and stability

- [~] **T-195** ⚠ A trip could not end once recording resumed after a silence. Fixed in code
      (`tripHasLapsed`, both write paths). **Left:** a real silence on a phone; read T-314 first, which
      changed when a trip ends.
- [~] ⚠⚠ **T-177** The map sometimes never appears: blank light grey, no Google wordmark. Only in
      EMUI-prelaunched processes; matches a bug in Maps SDK 6.10.0, now on 6.12.1. **Left:** see a
      prelaunched launch on 6.12.1 (no `createClassLoader … com.proa` line). Accept a fix only after 60
      clean launches in a row.
- [~] **T-259** The blank map, counted: the diary logs how long the map took to draw. The count restarted
      19 Oct 2026, 21:23; it cannot see a map that blanks on returning to the front. **Left:** read it;
      T-177 closes on none blank.
- [ ] **T-196** The location task fires before React is up. From source: a stall, not a loss; one
      observed run was fine. **Left:** compare fixes stored with fixes delivered, on a field build.
- [ ] **T-197** Memory after sharing. No leak; follows the screen. **Not answered:** 38 MB the profiler
      cannot name.
- [ ] ⚠⚠ **T-175** The sampling downshift only runs when fixes arrive, so a phone indoors on *Máximo
      detalhe* never downshifts ⇠ T-034, T-054. Candidate: treat no fixes as stillness.

### Stage 3: product clarity

- [~] **T-198** One recording model on home, Settings and onboarding. Built. ⚠ The home button does
      nothing while background recording is on. **Left:** notification channels, the pause's lengths (D-087).
- [~] **T-199** Uncollected places as hollow rings on the home map. Built. **Left, the lead:** a ring has
      no label and sits beside Google's own pin.
- [~] **T-201** A why-go line for every place, in three languages. **Left:** a native reads the German
      (T-160a); length and time from IFCN's official figures.

### Stage 4: proof on a real phone

- [ ] **T-205** One real trip, planned and evidenced ⇠ T-195, T-177: stamps in the database, the
      notification, the souvenir and the replay seen, one screenshot of each.

### Stage 5: store and compliance

- [ ] **T-207** Google's pre-launch report. The internal track ran (8 Oct) and the Maps key carries Play's
      SHA-1. **Left, the lead:** open it in Play Console and read crashes, accessibility and screenshots
      per language. No record that anyone has.

### Gates

- [ ] **T-208** Re-run the review at each gate, same method and weights, no predicted scores. Last:
      15 Dec 2026, 13.0 / 20 (`docs/bruma-score-2026-12-15.md`). Gate definitions R1 to R3 are in the
      history.

---

## Phase 0: validation

### Field GPS reality check

How to do it: [`docs/field-testing.md`](docs/field-testing.md). Results: `docs/field-test-log.md`.

- [ ] **T-017** Obtain a raw sensor logger; do not build one. Sensor Logger, paid tier.
- [ ] **T-017a** Ground truth: a photo at each waypoint (trailhead, tunnel portals, exit).
- [ ] **T-018** Walk one full levada under Laurissilva canopy with the logger ⇠ T-017
- [ ] **T-019** Drive one tunnel-heavy VR1/VE1 route with the logger ⇠ T-017
- [ ] **T-020** Analyse blackouts, errors, barometer, altitude (VR1 against ER101) and pedometer into
      `docs/field-notes.md` ⇠ T-018, T-019
- [ ] **T-021** Commit the traces to `tools/fixtures/` as the matching regression suite ⇠ T-018, T-019.
      Importer built (`tools/import-sensor-logger.mjs`). `--fixes` gives no deviation: there is no
      ground truth.
- [ ] **T-021a** Repeat a run on a mid-range Android: iPhone fixtures are best-case ⇠ T-018, T-019

### Tile pipeline spike

- [ ] **T-024** Do OSM way IDs survive into the tiles? No longer load-bearing (D-022) ⇠ T-023
- [ ] **T-025** Prove a highlighted road from local geometry aligns with the basemap ⇠ T-023
- [ ] **T-025a** Draw roads from our own overlay instead ⇠ T-025. All is ~51,000 ways; levada paths only
      is ~1,386, so evaluate that first.
- [~] **T-026** Record the tile pack's size and judge it for hotel WiFi ⇠ T-023
- [ ] **T-027** Removed by D-022.

### Content feasibility

- [ ] **T-028a** Field-verify the OSM levada data: connectivity, tunnel portals, PR relations ⇠ T-018
- [ ] **T-028b** Install WalkMe, the direct competitor, and look at it (`docs/competitors.md`).

**Milestone M0**, assumptions validated ⇠ T-020, T-025, T-026, T-028

---

## Phase 1: the recorder

### Foundations

- [~] **T-029** Scaffold Expo + React Native in TypeScript. **Left:** the iOS dev build ⇠ T-013
- [ ] **T-031a** Contingency: the Transistor Soft SDK, only if T-051 to T-054 fail. Do not buy before.
- [~] **T-032a** Backup policy: the database in, the tile pack out. Going over Android's cap can fail the
      whole backup silently ⇠ T-032, T-057

### Capture

- [~] **T-033** Batched location delivery ⇠ T-031
- [ ] **T-034a** Deferred: walking against driving gating, once T-020 shows it pays ⇠ T-020, T-034
- [~] **T-036** Pedometer step counts alongside GPS ⇠ T-030
- [ ] **T-038** Sampling policy tuned against field data ⇠ T-020, T-033, T-034

### Permissions and survival

- [ ] **T-047** iOS region monitoring and significant changes, to survive a force quit ⇠ T-039
- [~] **T-048** Service health monitor and gap annotation ⇠ T-037

### Verification

- [~] **T-052b** Detect a recorder that is running but receiving nothing ⇠ T-052a, T-049
- [~] **T-051** 72-hour untouched soak ⇠ T-047, T-048. Set up on the P30, never started. The phone must be
      charged, then **unplugged** (Doze never engages on a cable) and untouched for three days. Read it
      with `tools/soak-check.sh`, which never opens the app.
- [ ] **T-052** iOS force-quit test: recording must resume ⇠ T-047
- [ ] **T-053** Aggressive-OEM test (Xiaomi, Samsung, Oppo) ⇠ T-045, T-046
- [ ] **T-054** Battery over a 12-hour day ⇠ T-038. Two carried days on the P30, about 2 points an hour
      while tracking; the ≤5% target was for a still day. No figure in the app (D-041) until more days
      agree.
- [ ] **T-055** Zero network traffic from recording ⇠ T-051. One capture with T-117b.

**Milestone M1**, "It remembers" ⇠ T-051, T-052, T-053, T-054, T-055

---

## Phase 2: offline map rendering

⚠ **Not the shipping path since D-057:** the app draws Google Maps. `MapLibreScreen.tsx` and `tiles/`
are kept, at the lead's instruction, in case offline or privacy ever outranks looking native.

- [~] **T-063** Cold start renders fully in airplane mode ⇠ T-057
- [~] **T-063a** The four unbundled glyph ranges ⇠ T-063
- [ ] **T-063b** One glyph range still requested ⇠ T-063a. Moot since D-057. The real fix is stripping
      non-Portuguese names in the tile build.
- [ ] **T-064** Performance: recolour the real graph, ~51,000 ways ⇠ T-059. No longer gates v1.
- [ ] **T-065** Legibility in Funchal at midday, at arm's length, now of Google's map ⇠ T-060

**Milestone M2**, "It looks like Madeira" ⇠ T-063, T-064, T-065

---

## Phase 3: stamps, geofences and regions

### Content curation

- [~] **T-066** The places on Madeira: 83, vetoed by the lead one by one (D-064) ⇠ T-015, T-016d. **Left:**
      hand verification of each.
- [ ] **T-067a** Porto Santo's own passport (D-109) works ⇠ T-039, T-067, T-073. The new-stamp
      pop-up counts each island apart since 27 Oct (T-291, tested, in version 22). **Left:** a real trip
      there, which would also show the pop-up on a phone.
- [~] **T-158** Make the stamps worth buying. Rank by count is in (D-078). **Next, the lead:** choose the
      seal in `tools/out/rank.html`. Then the pure module, the date on the stamp, 3D later. No SVG filters.
- [ ] **T-164** Import walks the app did not record ⇠ T-021, T-104, D-040. GPX is the cheap one; the
      others cost the privacy claim. Open: whether imports earn stamps. Same masking as exports.
- [ ] **T-154** Is the native dark map still dark with the clutter rules on? Needs a real phone. If it
      shows light, `HIDE_GOOGLE_POIS` is the suspect.
- [~] **T-068** Levada corridors with entry and exit nodes ⇠ T-028, T-028a. The drawing is done
      (`tools/build-levadas.mjs`). **Left (v2):** nodes and a connectivity check. Select by name plus
      relation, never one tag (D-029).
- [ ] **T-069** Tunnel portal pairs from OSM into `content/tunnels.geojson`, the 108 levada tunnels
      included ⇠ T-022

### Verification

- [ ] **T-076** The geofence set reshuffles while crossing the island ⇠ T-039, T-066. The debug screen's
      field test does it in a five-minute walk; it sets D-033's three guessed constants.
- [~] **T-077** A stamp fires on arrival at a miradouro ⇠ T-071. Emulator half done. **Left:** the field half.
- [ ] **T-078** Driving past a levada trailhead does **not** award it ⇠ T-071
- [ ] **T-079** Stamps still award at 100 m accuracy ⇠ T-071
- [ ] **T-080** Geofencing's battery cost is not measurable above baseline ⇠ T-076

**Milestone M3**, "It rewards you" ⇠ T-077, T-078, T-079, T-080, T-081

---

## Phase 4: map matching and road highlighting

⛔ **Deferred to v2 by D-032; do not build as written.** Road lighting came back later in another form
(D-093, T-246). Raw traces are kept (D-010), so matching can run over old trips.

### Graph and core matching

- [ ] **T-082** The road graph in SQLite with an R-tree, ~51,000 ways ⇠ T-022, T-030. Decide first whether
      the 16,066 footways belong in it; probably not.
- [ ] **T-083** Snap to segment by heading, speed and altitude ⇠ T-082, T-035
- [ ] **T-084** Hysteresis between stacked roads (VR1 against ER101) ⇠ T-083
- [ ] **T-085** A wider corridor for paths, 50 to 75 m against 15 to 25 m ⇠ T-083
- [ ] **T-086** Movement bouts by activity and speed ⇠ T-034, T-083

### Generous crediting (D-009)

- [ ] **T-087** Tunnel inference: portal A then B credits the whole tunnel ⇠ T-069, T-083
- [ ] **T-088** Shortest-path gap bridging (under ~30 min, ~15 km), never across the Porto Santo ferry
      (D-021) ⇠ T-082, T-083
- [ ] **T-089** Trailhead plus exit credits the whole levada ⇠ T-068
- [ ] **T-090** Sensor-only fallback: trailhead, steps, elevation ⇠ T-036, T-035, T-089
- [ ] **T-091** `confidence` and `credit_method` on every visited segment ⇠ T-083

### Execution and verification

- [ ] **T-092** Burst matching on idle or charge, never per fix ⇠ T-086
- [ ] **T-093** Re-runnable matching over stored traces ⇠ T-092, T-016
- [ ] **T-094** Regression harness on the Phase 0 fixtures ⇠ T-021, T-083
- [ ] **T-095** A tunnel drive credited with no fixes inside ⇠ T-087, T-094
- [ ] **T-096** A canopy-blackout levada credited end to end ⇠ T-089, T-090, T-094
- [ ] **T-097** VR1 and the coastal road never confused ⇠ T-084, T-094
- [ ] **T-098** Matching a full day has no noticeable battery cost ⇠ T-092

**Milestone M4**, "The map fills in", v2 ⇠ T-095, T-096, T-097, T-098

---

## Phase 5: the souvenir

- [ ] **T-105** The on-device vertical video ⇠ T-059, T-074. Shipped in another form (T-329 on). Parent of:
- [~] **T-105b** The first encoder spike (D-063) ⇠ T-105a, T-105c. A vertical frame wastes an east-west walk.
- [ ] **T-105b-v2** Encode the storyboard to MP4 ⇠ T-105a, T-105c. Not on Google's map: see T-329.
- [~] **T-105d** The still share card (`shareCard.ts`). Built; hidden since T-327 (`SHOW_SHARE = false`).
- [ ] **T-106** Watermark, specified by D-089 rule 8 ⇠ T-105b. Exported file only.
- [ ] **T-109** A render finishes on the phone in under ~30 s ⇠ T-105b
- [ ] **T-110** The accommodation is not identifiable in a default export ⇠ T-104
- [ ] **T-111** The reveal works when the app was not opened since install day ⇠ T-102

**Milestone M5**, "It hands you a souvenir" ⇠ T-109, T-110, T-111

---

## Phase 6: simplicity, accessibility and compliance

- [~] **T-112** UI reduction: the map plus three controls ⇠ T-075. Measured fixes done. **Left:** the
      lead's judgement, outdoors, on what to remove.
- [ ] **T-117b** Packet capture on a real phone ⇠ T-117, T-051. Only Google expected, plus the totals the
      user agrees to send (D-116). PCAPdroid on the P30 would do it.
- [ ] **T-119** iOS purpose strings for While Using and Always ⇠ T-042, T-043
- [~] **T-122** The first Data safety form. Redone as T-268; close with it.
- [ ] **T-126** An untrained older tester gets from install to first stamp alone ⇠ T-114, T-113
- [ ] **T-127** No unexpected requests over a full simulated trip ⇠ T-117
- [ ] **T-128** Both stores' privacy declarations verified true ⇠ T-120, T-122

**Milestone M6**, "It is honest and easy" ⇠ T-123, T-126, T-127, T-128

---

## Phase 7: beta and launch

- [ ] **T-131** Tune matching thresholds and geofence radii on real trips ⇠ T-130, T-094
- [ ] **T-132** Collect and act on beta feedback ⇠ T-129
- [ ] **T-133** The store listing ⇠ M6. Screenshots and texts live 23 Dec. **Left:** is G2 the graphic on
      Play? The text still offers a picture and never mentions the video
      (`docs/trip-video-improvements.md`).
- [ ] **T-134** At least 10 week-long trips recorded with no tracking failure ⇠ T-129
- [ ] **T-135** No tester reports a missing levada or a false stamp ⇠ T-132
- [ ] **T-136** At least half of testers share their souvenir unprompted (D-013) ⇠ T-132
- [ ] **T-137** Submit to both stores ⇠ T-133, T-134. Play is live; iOS is not started. ⚠ **Check that the
      debug SHA-1 (`5E:8F:16:...:F6:25`) is off the Maps key:** it was to go before the public release, and
      nothing here records it done.

**Milestone M7**, launched ⇠ T-138

---

## Future goals (not scheduled)

- [ ] **T-352** A leaderboard, as WalkNYC has (the lead, 7 Dec). ⚠ Needs a tier 3 decision: it breaks
      D-001 and D-031 (no backend) and sits badly with D-091 (no account). How Sidewalk does it without
      accounts is in the history.
