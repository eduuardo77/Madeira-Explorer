# Session Handoff

**Updated 2026-12-30.** Current state only, kept short on purpose: replace a line when it goes
stale rather than adding a dated section above it. The dated log until 11 Dec is
`docs/handoff-history.md` (99 KB: grep it, never read it whole). **Mode: EXECUTION.**

## Where the app is

- **Live on Google Play since 23 Nov 2026.** Play carries **version 22 (1.0.5)**, live since 24 Dec. A recorder
  change is a store update now.
- **First real trip of version 22's code, with the fixes below but T-396 on top: 28 Dec, 94.3% within 10 m**, by car
  96.6%, no crash (`docs/field-test-log.md`). Version 22's history is in `docs/tasks-done.md` (T-373 to T-380).
  Never upload version 20: it has the stuck video (T-370).
- **On `main` only, in no build yet** (1 Jan 2027): T-399, the false *no server* text and the timelapse date line.
- **Version 23: the public Play page shows its release notes, updated 30 Dec** (read 1 Jan), so it looks live; the lead
  confirms in Play Console. The next lines were written before that.
- **Version 23 (1.0.6) is built, not uploaded** (T-398): `bruma-1.0.6-vc23.aab` in `Madeira-fieldwork/apks/`, everything
  below. Smoke passed on the P30 on 30 Dec; it waits for the lead's upload.
- **On `main` and the P30, not in Play** (the P30 runs `bruma-field-vc23.apk`, 1.0.6, since 30 Dec 18:29): **T-381**, an ended trip's missing roads; **T-382** (D-120), the calmer passport page,
  with the trips and *Terminar viagem* behind *Dia X de Y* in the trip viewer; **T-384**, roads
  ready 2.4 s after launch, not 5.3; **T-383**, the polish of the
  timelapse, video and medal screens; **T-397** (D-121), the stamp page on cream paper; and six recorder fixes, **T-387, T-389, T-391, T-394, T-395** and
  **T-396** (a stay looks again every five minutes; no real trip yet). Smoke passed on the
  P30 on that build.
- **Review 15 Dec: 13.0 / 20 product, 4 / 20 traction** (`docs/bruma-score-2026-12-15.md`).
  0 to 5 installs a week. What moves it most: people (distribution, not polish), a second phone
  on Android 13+, the canopy levada walk (T-018), and the smoke gate (fixed 21 Dec).
- **1,697 unit tests**, strict `tsc`, content valid. 83 places on Madeira, 9 on Porto Santo.
- **Marketing** is its own track: `marketing/README.md` is the map.

## Open, and waiting on the project lead

- T-160a: a German speaker should read the German strings before a German listing.
- **Trader status in Play Console, by 1 February 2027.** Decide first how the address and phone are shown
  (`docs/store-privacy-answers.md`).
- In Google Cloud, is the debug SHA-1 off the Maps key (T-137)? In Play Console, the pre-launch report (T-207).
- Launch price: €2.99 until 28 Feb 2027, then **raise to €5.99 by hand on 1 March** (D-110).
- R8: close T-333 after a week of clean crash reports.

## Known open faults

- Since 28 Dec the main recorder files have tests of their own: `fakePhone.ts` (calls and their order), `fakeDatabase.ts` (real SQLite).
- With no database write possible at all, recording starts but `startRecording`'s own diary line throws, so
  `startTrip` stops before the places are watched. Seen in a test (T-391), left: nothing could be stored then.
- Only one phone ever measured: the lead's Huawei P30, Android 10 (EMUI 12).
- Content: Risco and Alecrim levada starts sit 0 m apart (a geofence warning).

## Traps. Each cost a session

**Working tree and builds**
- `tools/out/` is ignored since 28 Dec: a picture a document points to needs `git add -f`.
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
| `docs/README.md` | The map of `docs/`. Finished reviews, plans and drafts are in `docs/archive/` |
| `docs/field-test-log.md` | Every real trip, measured |
| `docs/dev-build.md` | Building, signing, the emulator, the checkout's size |
| `docs/handoff-history.md` | Everything this file used to say, dated |
