# Session Handoff

**Updated 2026-12-28.** Current state only, kept short on purpose: replace a line when it goes
stale rather than adding a dated section above it. The dated log until 11 Dec is
`docs/handoff-history.md` (99 KB: grep it, never read it whole). **Mode: EXECUTION.**

## Where the app is

- **Live on Google Play since 23 Nov 2026.** Play carries **version 22 (1.0.5)**, live since 24 Dec. A recorder
  change is a store update now.
- **Version 21 (1.0.4) went live 23 Dec** (T-371):
  `Madeira-fieldwork/apks/bruma-1.0.4-vc21.aab` from 7efda59. It replaces version 20, which has the
  stuck video (T-370): **do not upload 20.** It has had **no real trip yet**. ⚠ It carries the wrong
  days figure in the trip video ("90 dias" for 26), fixed since in T-373.
- **The P30 runs a field build since 23 Dec: version 21 plus T-373** (the days figure, the message of a
  hidden day, the screen on while saving), **T-374** (a day's video comes closer) **and T-375** (the video
  saves on phones that cannot encode 60 fps; a film gives back its day), **T-376 and T-377** (a day's road
  higher and closer, from the side the mountains leave open; a calmer last card; smaller stamps, landing where they were earned; an island seen end on drawn bigger)
  **and T-378** (the first replay no longer waits 26 s; migration 6), **T-379** (the island no longer twitches
  as the video ends). **Version 22 (1.0.5) is built
  and carries exactly that** (T-380, `bruma-1.0.5-vc22.aab`, 24 Dec): smoke passed on the P30, which now runs it;
  **live since 24 Dec** (Play Console, read 28 Dec). No real trip on it yet.
- **T-381 (28 Dec) is on `main` and, since 28 Dec, the P30** (a field build that still says 1.0.5), not in Play: an ended trip's missing roads, on the map and
  in the totals people share. **So is T-382** (28 Dec, D-120): the calmer passport page, with the trips and
  *Terminar viagem* now behind *Dia X de Y* in the trip viewer.
- **Review 15 Dec: 13.0 / 20 product, 4 / 20 traction** (`docs/bruma-score-2026-12-15.md`).
  0 to 5 installs a week. What moves it most: people (distribution, not polish), a second phone
  on Android 13+, the canopy levada walk (T-018), and the smoke gate (fixed 21 Dec).
- **1,519 unit tests**, strict `tsc`, content valid. 83 places on Madeira, 9 on Porto Santo.
- Everything from T-313 to T-372 is in version 21.
- **T-376 (22 Dec) is on `main` and the P30, not in version 21:** the phone's three buttons no longer
  cover the walk button. ⚠ It adds a native module: run `npm install` in `app/` before the next build.
- **The trip video (T-369, D-119)** is on the P30 through phase 4, faster than T-367 in preview and
  export (numbers in TASKS). The lead's yes on 21 Dec.
- **Marketing** is its own track: `marketing/README.md` is the map.

## Open, and waiting on the project lead

- T-331: short stamp names for the 11 cut on the band (`docs/stamp-band-names-draft.md`).
- T-160a: a German speaker should read the German strings before a German listing.
- Launch price: €2.99 until 28 Feb 2027, then **raise to €5.99 by hand on 1 March** (D-110).
- R8: close T-333 after a week of clean crash reports.

## Known open faults

- The recorder glue (`samplingGate`, `tripRecording`, `backgroundTasks`, `walkSession`,
  `recorderHealth`) has no tests of its own.
- Only one phone ever measured: the lead's Huawei P30, Android 10 (EMUI 12).
- Content: Risco and Alecrim levada starts sit 0 m apart (a geofence warning).

## Traps. Each cost a session

**Working tree and builds**
- ⚠⚠ **Several sessions share this working tree.** Build only from a tree with nothing
  uncommitted under `app/` and `content/`, check nothing changed during the build, and **never
  build in `app/android` while another session does** (one APK was mixed that way, 9 Dec).
- ⚠ **Never upload an AAB named `…DIRTY…` or `…OLD…`.** Each release's SHA-256 is in its task.
- **R8 lives in `app.json`** (expo-build-properties) since vc17, with its two keep rules, so a
  prebuild keeps them. Check after any prebuild that both still hold.
- **Gradle does not re-bundle when only an env variable or `content/` changes.** Delete the bundle
  outputs first (`docs/dev-build.md`, *Two ways a release build lies*).
- **A second Android SDK breaks every Gradle build** with a message blaming `build.gradle` line 24.
  `unset ANDROID_SDK_ROOT` (it is in the env block below).
- **Expo modules ship prebuilt AARs:** a patch to their source does nothing unless the module is in
  `expo.autolinking.android.buildFromSource`. Check the compiled class (`javap`).
- `smoke-release.mjs` needs `--internal` for a testing build.
- ⚠ **A bundled `.png` is an Android drawable**: expo-asset gives its name, not a file, so it cannot
  be copied for a WebView. Ship such a file under another extension (`.texture`, T-369).

**The P30** (installs allowed any time; ask before a probe or a restore, the lead may be out)
- Back up its database before anything that could lose it. **Read backups from copies**: SQLite
  rewrites `-shm` even read only.
- **Never run force-stop loops on it**: EMUI's iAware starts killing the app at launch.
- **Every uninstall resets** *Definições → Bateria → Iniciar aplicações → Bruma* (manual, three
  switches on); ask the lead to set it again. Play Protect prompts on every install, only the
  lead can tap them.
- `run-as` works only on a debuggable field build; performance numbers are valid only on a
  release build.
- `am start -W` hangs if the app never comes to the front. `TaskStop` does not kill a background
  bash script here: kill by pid.
- React Native runs **no JS timers in the background**; the recorder's waits are Android alarms
  (T-295). Do not add a `setTimeout` to the recorder.

**Maps and drawing**
- **Lit roads: performance first.** Any line style must hold pan fps; measure island and street
  zoom on a plain build before proposing (T-351 dropped the island view to 19 fps).
- Google's map: grey grid with the wordmark = the API key; pure black = the emulator GPU
  (`-gpu host`); cold-boot first. The emulator only loads the LEGACY renderer.
- `expo-maps` polylines take `points`, `color`, `geodesic`, `width` and nothing else.
- Google's terms forbid map images leaving the app; the exported video draws Bruma's own OSM map.
- No SVG filters in anything shipped (`feGaussianBlur` is unreliable on Android). A fill naming
  another `Svg`'s gradient draws black; a glow drawn behind a view is a grey frame on Android.

Code comments that cite "HANDOFF" for a fact not here mean `docs/handoff-history.md`.

**Tests that cannot see the bug**
- T-145 (no geofence ever started) and T-167 (the map drew the uncleaned trace) both passed every
  test. When a renderer is replaced, check what the **new** screen calls. Before trusting the
  recorder, count `Handling` against `Finished task` in `adb logcat -s TaskService`.
- The free tier gates a display and nothing else; `freeTier.test.ts` guards it.
- The workbench cannot see `hitSlop`. Hermes lacks `Intl.DateTimeFormat.formatRange`.

## Building and verifying

```bash
cd app && npm test && npx tsc --noEmit
node tools/validate-content.mjs          # after any content edit, then build-regions --assign and build-levadas

export ANDROID_HOME=$(pwd)/tools/android-sdk
unset ANDROID_SDK_ROOT
export JAVA_HOME=$(pwd)/tools/jdk/jdk-21.0.12+8
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"
bash tools/run-emulator.sh               # emulator: rendering, UI, storage only
node tools/smoke-release.mjs --internal  # release gate on the P30 (see the open fault above)
node tools/compare-sensorlogger.mjs      # a P30 trip against the lead's iPhone track
node tools/preview-tour.mjs              # the whole product on one page
```

Keys, signing, the beta and store recipes, and what is safe to delete: `docs/dev-build.md`.
Field results and the next test: `docs/field-test-log.md`.

## Where things are written down

| | |
|---|---|
| `TASKS.md` | The checklist, open tasks only, a few lines each; long histories in `docs/task-history.md`, finished tasks in `docs/tasks-done.md`. Grep by ID |
| `DECISIONS.md` | One-line index; full text in `docs/decisions-full.md` |
| `CONTEXT.md` | The why. §6 conventions, §9 the doc protocol |
| `docs/field-test-log.md` | Every real trip, measured |
| `docs/dev-build.md` | Building, signing, the emulator, the checkout's size |
| `docs/handoff-history.md` | Everything this file used to say, dated |
