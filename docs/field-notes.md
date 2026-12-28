# Field notes

What real walks taught this project. **The only entries here are things somebody
observed outdoors** — everything else in the repository is reasoning, and this file
is the small pile of facts it has to answer to.

---

## 2026-08-16 — PR18, Levada do Rei. The first walk.

**Who:** the project lead. **What they were carrying:** no app — this is an
observation about levadas, not a recorded trace.

### What they found, in their words

> *"Grand majority of the levadas you technically do the levada twice because
> you go and return to your parked car."*

> *"A lot of levadas you don't really finish it because in a few you can continue
> walking nonstop. For example, this PR18 had a quite strong waterfall so we
> decided to return at that point but 'technically' we didn't finish it — but
> that's not fair."*

> *"Data on the levada comes and goes."*

> *"I prefer to mistakenly give the levada stamp than doing the levada and not
> earning it."*

### What was wrong because of it

The crediting rules written that morning (D-065) measured a walk against the
**mapped course** — 60% of it, or 3 km. Both assumptions fail here:

1. **A levada has no finish line.** The drawn course is however much of the
   channel OSM happens to have mapped, which can run on for tens of kilometres.
   Turning back at the waterfall is a *complete walk*; measuring it against
   30 km of channel is measuring it against nothing.
2. **The walk is a there-and-back**, so the ground covered is half the distance
   walked. A two-hour walk out and back to the midpoint scores 50% and was
   refused by a 60% bar.
3. **Canopy drops fixes**, so coverage under-measures exactly where levadas are.

### What changed (D-068)

A **time criterion**, alongside the distance ones: 45 minutes on the corridor,
at walking pace, having covered at least 800 m. The distance floor is what keeps
an hour in a café beside the channel from being a levada walk.

⚠ **45 minutes is deliberately generous**, on the project lead's instruction
above. It will hand out stamps to some walks that were not really levada walks.
That is the trade this project chose (D-009), stated by the person whose app it
is, and it is cheaper than the alternative: somebody walks four hours and the app
tells them nothing happened.

### Added 2026-08-17 — how long it took, and why it could take longer

> *"For the PR18 we took +3 hours both ways."*

> *"It was kind of empty because it was at the end of the day. On peak hours it can
> take longer because some parts of the levada it can be narrow and you might need
> to wait for people to cross before you go."*

**The first duration this project has.** OSM gives PR18 as 5.3 km signed, so the
there-and-back is ~10.6 km, so the pace including stops was **~3.4 km/h**. That is
now the only pace figure in the project, and `tools/levada-routes.mjs` uses it to
derive times for the other ten — as a **floor**, because this walk was the empty,
end-of-day, fast case.

**What it says about D-068.** 45 minutes against a 3-hour walk is **~25% of the
walk**. The generosity is therefore larger than it looked when the number was
chosen, and still the right shape: a per-levada threshold would demand most from the
long remote levadas, which are exactly where canopy costs fixes. The draft in
[`docs/archive/levada-routes-draft.md`](archive/levada-routes-draft.md) argues for leaving the
threshold alone and shipping the durations as **content on the place card** instead.

**Why the crowding observation is not just colour — and what it does not break.**
Waiting for people to cross means **standing still, repeatedly, mid-walk**. Checked
in the code rather than assumed:

- `secondsOnCourse` is the span between the **first and last** fix on the corridor,
  not a sum of moving intervals, so waiting still counts toward the 45 minutes — and
  so does a total canopy blackout in the middle. Robust to both.
- The pace test is an **upper bound only** (`MAX_WALKING_PACE_MPS`, to catch the road
  beside the channel). Being slower than walking cannot refuse a stamp. Waiting for
  people is safe.
- ⚠ `WALKED_MINUTES_FLOOR_M = 800` is what stops an hour in a café counting, and it
  is the rule crowding pushes against: a walk that is mostly waiting still has to have
  covered 800 m. On these distances that is a low bar, so the trade holds.

⚠ Standing still *does* get collapsed out of the **drawn** trace (D-066). That is the
picture, never the record — but it means a heavily-crowded walk will draw as a
slightly shorter line than it was.

### Still unmeasured

- **How much data actually drops under canopy.** "Comes and goes" is the
  observation; no trace exists to measure it, so the corridor width and the
  accuracy rules are still guesses (T-018).
- ~~**What a typical completion time is per levada.**~~ **Partly answered
  2026-08-17**: one measured walk (PR18, above) plus OSM's signed distances give
  derived times for six of eleven — see `docs/archive/levada-routes-draft.md`. ⚠ Still one
  pace figure from one walk, and five levadas have no signed distance at all.

---

## 2026-09-25 — Is it capturing? The P30's last four days, and the "random blue lines"

Asked by the project lead before an outing: *"I've had some random blue lines around where I live and
they are now gone. And those blue lines were just random, not exactly on the street."* Database
pulled through the field build (`Madeira-fieldwork/p30-2026-09-25/`, SHA-256 alongside, never
committed), read on the laptop. The phone sat plugged in all week, so this measures a still phone,
not a moving one.

- **Capture is continuous.** 1,928 / 2,967 / 1,605 / 988 fixes on 22 to 25 September; longest silence
  on the 25th 27 min (342 min on the 22nd was the dead-recorder era, T-174/T-212). Accuracy p50 4 to
  7 m, p90 6 to 14 m, 95% or more within 20 m every day. `dumpsys location` shows a 5 s GPS request
  on Proa's behalf (*Preciso*).
- **The lines vanished because a trip ended, not because data was lost.** The previous session's
  *Terminar viagem* test closed trip #30 (6,509 fixes, kept) on 24 September; the map draws the trip
  on show, #31.
- **The lines themselves were indoor GPS, drawn.** Still at home, 90% of fixes sit within 3 m, but 7
  hops of 50 to 109 m out and back. Through the app's own `drawableSegments`, trip #30 drew 3 lines
  of 23 points, 6 of them 50 to 109 m from the phone: the spikes drift out slowly, so the speed test
  in `rejectSpikes` (2.5 m/s) passes them. **T-229.** Trip #31, the same phone still, draws nothing.
- **4 logged errors**, *"Couldn't start the foreground service"* on a background launch sync
  (24 Sept 14:45 and 14:53, 25 Sept 09:20 twice). No silence around them beyond 27 min: the service
  was already running, and the error was a redundant start.
- **After an app update the recorder is off until the app is opened** (seen twice today): Android's
  rule, T-210's notice says so, T-212 restarts it on open.

## 2026-09-22 — The first recorded data. A Huawei P30, 22–28 August.

**Who:** the project lead's borrowed Android (CLAUDE.md's loan), found still
plugged in a month later with its database intact. **What it is:** **831 real
fused fixes**, 30 trips, 2,699 geofence events, 3,627 recording events —
recovered from `files/SQLite/madeira.db` via `run-as`, backed up **outside this
repository** at `Madeira-fieldwork/p30-2026-09-22/` with SHA-256 sums.

⚠ **It is not a levada walk.** Speed is 0 m/s at the median and 19.2 m/s at p90:
this is a phone mostly standing still and occasionally driving. It answers
questions about the *recorder*, and leaves T-018's canopy question exactly where
it was. ⚠ **It must not be committed** — unmasked real movement, which is what
D-016 and D-040 exist for, and `tools/fixtures/` is deliberately not gitignored.

### ⚠⚠ The modelled noise is far more pessimistic than the island is

`tools/preview-trace.mjs` invents its own error, and every judgement about the
cleanup has been made against it. Run over **real** fixes, the same code barely
does anything:

| | Modelled route | **Real fixes** |
|---|---|---|
| Drawn length, raw → cleaned | 4.49 km → 2.55 km (**−43%**) | 16.8 km → 16.5 km (**−2%**) |
| Spikes removed | 4 in 211 | **11 in 818 (1.3%)** |

**The cleanup is a tidy-up on real data, not a rescue.** That is reassuring about
`SIMPLIFY_TOLERANCE_M = 16` — it buys vertex count and costs almost no length,
which is exactly what its own comment claims and could not prove. It also means
**the sweep's numbers should never again be quoted as if they described Madeira.**

### Reported accuracy, measured

| p50 | p75 | p90 | p95 | p99 | max |
|---|---|---|---|---|---|
| **5.2 m** | 6.2 m | 20.0 m | 88.7 m | 108.7 m | **153.7 m** |

- `MAX_DRAWN_ACCURACY_M = 120` rejects **0.6%** of fixes. A reasonable cut.
- `NEVER_DRAWN_ACCURACY_M = 500` **never fired once.** Nothing observed came close.
- The distribution is **bimodal** — a tight cluster at 5–6 m, then a jump to
  ~90–150 m. There is very little in between, which is worth knowing before any
  threshold is placed in the gap.

⚠ All of it open-sky. Under canopy is still unmeasured.

### ⚠⚠ Leaving the archipelago puts the recorder in a loop

**30 trips in six days, 18 of them under 60 seconds, several lasting 0 s** —
created and killed back to back:

```
trip 20  17:00:32  lasted 0s      trip 23  17:57:43  lasted 0s
trip 21  17:00:33  lasted 0s      trip 24  17:57:43  lasted 2s
```

`tripEnd.ts:186` ends a trip as soon as **any** fix lands outside the archipelago
— correct in itself. But nothing stops the recorder opening a *new* trip while
still outside, so the next fix kills that one too, forever. The fixes span
lat 32.65→38.94 and lon −16.83→−9.33: the phone flew to mainland Portugal, and
the loop ran from then on.

**The user-visible cost is notifications.** D-011's cap is **per trip**, so a new
trip means a fresh allowance:

```
x25  reveal: 1 of 2 (D-011)        <- 25 separate trips each sent one
x 1  reveal: 2 of 2 (D-011)
x41  reveal already sent for this trip
```

**26 "your trip has ended" notifications.** The cap worked exactly as written and
was defeated by the churn underneath it. ⚠ A returning visitor — the person most
likely to fly home *with the app installed* — is the case this hits.

### Smaller things, all measured

- **2,699 geofence events, every one an `exit`, none an `enter`.** They arrive in
  simultaneous bursts — **83 sharing one timestamp**, then 81, then 74. Nobody
  leaves 83 places in a second: this is every region firing EXIT as the set is
  registered. `backgroundTasks.ts:135` maps the transition correctly, so the
  initial trigger is where to look.
- **Zero stamps, and that is correct.** Checked properly rather than assumed: all
  831 fixes against all 60 places' geofence radii — **the phone was never inside
  one.** Not a repeat of T-145. But it means the award path is still *untested* on
  real hardware, not proven.
- **Trip 30 is 606 fixes of which 598 collapse as standing still** — 0.11 km raw
  drawing down to 0.00 km. A phone on a desk, still recording.
- **Two errors never seen before:** `ExpoLocation.startLocationUpdatesAsync`
  rejected at recording launch, and `NativeStatement.finalizeAsync` rejected
  inside `onLocations`.
- `activity_type` is `'unknown'` on all 831 rows — hardcoded at
  `backgroundTasks.ts:55`, consistent with D-081, and read by nothing. Not a bug.

### What this still does not answer

- **Canopy** (T-018). No walk, no trees, no dropout.
- **Battery** (T-054) and **background survival** (T-051/T-053). Recording clusters
  on five days with a 25-day gap, and "killed by EMUI" is indistinguishable here
  from "the app was not running". ⚠ The soak test is still the only way.

### ✅ What was fixed because of this, 2026-09-22

**T-171, T-172 and T-173, same day.** `recording/recordingAdmission.ts` holds the rules and its
header carries the evidence. The shape they share: **extending a trip and starting one are
different privileges** — an out-of-bounds fix is still stored when a trip is open, because it is
what ends that trip honestly, and refusing to store it would trade a loop for a holiday that
never finishes.

Replayed over these same 831 fixes:

| | before | after |
|---|---|---|
| trip creations | 226 | **1** |
| notification re-arms | 226 | **1** |
| geofence events written | 2,706 | **0** |

⚠ **2,706 → 0 settles the diagnosis rather than overshooting it**: not one of those exits had a
matching enter, so every single one was the registration artefact. A real exit — one that follows
an enter — is kept, because it is half of a dwell and `stampRules` needs it.

**Confirmed on the phone itself.** Before: `geofence exit camacha`, `geofence exit
ponta-do-garajau-main`, `geofence exit praia-dos-reis-magos`, all at 11:16:27. After:
`watching 74, 0 out of range` and **no exit rows at all**.

⚠ **The FOREIGN KEY error had a different cause than it looked.** `deleteAllUserData` deletes
every `trip` row and ran **outside the recorder's serial queue** — a batch holding a trip id
inserted against it the moment the delete committed. A transaction stops a half-delete; it does
not stop that. The queue is shared now (`storage/recordingQueue.ts`).

---

## 2026-09-22 (later) — ⚠⚠ The recorder was dead, and the app said it was recording

**Found while setting up the T-051 soak test, which it was silently blocking.** The soak would
have run for 72 hours and returned nothing, with no explanation.

Four observations, all at once, on the P30 with the switch **on** and the settings screen saying
*"A registar a sua viagem"*:

- `dumpsys activity services com.proa.madeira` — **no foreground service**
- `dumpsys location` — **no request** from the package
- `madeira.db-wal` mtime **frozen for minutes** while the app was backgrounded
- last real fix in the database: **2026-08-28**, the same day as T-173's error

**The mechanism.** `isRecording()` is `Location.hasStartedLocationUpdatesAsync`, which reports
that the **task is registered** — a flag that outlives the service it stands for.
`syncRecordingWithPreferences` asked it first and returned early, so once the service died (an OEM
kill, or T-173's foreground-service refusal firing *after* the task was registered) **the recorder
was never restarted again for the life of the install.**

⚠ **The app reported itself healthy while recording nothing.** That is worse than failing loudly,
and only a manual off-and-on in Settings recovered it — which no user would think to do. Nothing
would have told them except T-049's day-1 check, which fires once.

**Proved both ways on the device.** Toggling off and on produced `LocationTaskService
isForeground=true` and a live `ACCURACY_FINE gps requested=+10s0ms` request where there had been
nothing. After the fix, a force-stop followed by a relaunch brings both back **by itself** —
which is exactly what the old code could not do.

⚠ **This is the third time this project has shipped a subsystem nothing called** (T-145, T-167,
now T-174), and the first where the app actively asserted the opposite. The pattern is worth
naming: **a flag that means "we asked for X" is not evidence that X is happening**, and every
place the app reports its own health from one is suspect.

## 2026-09-22 (evening) — The WAL was 27 MB, over the auto-backup cap (T-178)

`madeira.db` 684 KB, `madeira.db-wal` **27 MB**. Auto-backup takes the whole `SQLite/` folder and
has historically capped app data around 25 MB — past it the *entire* backup can fail silently,
which defeats ARCHITECTURE §4a. Read from the WAL's frame headers and the `-shm` index, on a
scratch copy and then on the live phone:

- **Only 615 of 6,560 frames were live.** Five generations by salt; today's reset normally at
  ~1,000 frames (four resets in a few hours). SQLite resets the log but **never shrinks the file**
  without `journal_size_limit` or a `TRUNCATE` checkpoint, and Android never closes cleanly. The
  file was the high-water mark, not the current state.
- **One generation ran 22 → 28 Aug 12:41 with no completed checkpoint** — ≥6,560 frames, ≥1,900
  commits of median 3 frames. It ends when T-174's recorder died. Mechanism reproduced off-device
  (SQLite 3.50): **one stepped-but-unfinalised statement on the same connection** makes every
  checkpoint fail with *"database table is locked"*; 3,000 commits gave a 48 MB WAL. That week's
  diary has two *"getFirstAsync: released object, repeated once"* lines (T-142) — a race that
  rejects `finalizeAsync` would leak exactly that. ⚠ **Inferred, not observed.**

**Fixed:** `journal_size_limit = 1 MiB`, a `PASSIVE`+`TRUNCATE` checkpoint at every open, at trip
end, and after erase-all's `VACUUM`. Replayed on a copy of the live files: **27 MB → 0 bytes, all
836 fixes and 3,660 diary rows intact, `integrity_check` ok.**

**Then on the phone** (field build, 19:40): pre-launch state pulled byte-exact to
`Madeira-fieldwork/p30-2026-09-22c/` first. First launch took the WAL from **27,027,232 to 78,312
bytes** (19 frames written after the truncate); every table's count equal or grown by the
recorder's own new writes; `integrity_check` ok; foreground service back by itself. No
`wal_checkpoint` diary line, correctly — 830 live frames, under the 2,000-frame stall threshold.

⚠ **Erase-all was not erasing.** Dead WAL frames hold old page versions, so after erase-all and
`VACUUM` the deleted history sat on in the `-wal` file — six days of August, in the P30's case.
The truncate is what makes *"delete my data"* true on disk.

⚠ **What is not fixed:** a pinned connection refuses every checkpoint, so the WAL still grows until
the process dies, and auto-backup kills the process and copies the files *before* the next open
can truncate them. The app now writes a `wal_checkpoint` diary line when that happens, instead of
it taking a phone plugged in by accident to find.

### T-179 — the pin's cause, and a stress test that could not provoke it

Cause from source and upstream, not from the phone: **expo/expo#49799** — a shared object's JS peer
can be collected between an `AsyncFunction` call and the queue converting its arguments; in
expo-sqlite the release destroys the binding without `sqlite3_finalize`, and a `SELECT` that has
stepped one row keeps the read transaction. Fixed by holding every statement until finalized.

On the P30, `statementStress.ts` (debug screen → *Statement leak stress*) ran #48995's loop with the
library's calls and with the held ones, on throwaway databases, at concurrency 8, 64 and 256, while
`run-as … kill -10` forced **70 ART GCs** (ART logs *"SIGUSR1 forcing GC"*, so they ran):
**0 released-object rejections in ~45,000 bare statements**, every checkpoint clean. ⚠ **Read that
as an inert probe, not an absent bug** — August produced two in six days of ordinary use, and
upstream needed a blocked modules queue to make it fire on demand.

## 2026-09-26 — Why the map draws lines where nobody went (T-244)

Asked by the project lead, again: *the highlighted lines are random and not on the street.*
Measured with the map's own `drawableSegments` over the P30's real fixes (copies outside the
repository; distances only).

**1. Lines around a phone that did not move.** The P30 lay on a desk from 22 to 25 September.
90% of its fixes sat within 1 to 3 m of where it lay, and the map still drew **0.8 km of lines**
(22 to 23 Sep, 4,340 fixes) and **0.3 km** (24 to 25 Sep): 18 and 7 vertices, up to 109 m out.
The cleanup collapses the honest cluster to one point and keeps the rest. **The rest is not a
few lone spikes** (the first hypothesis, and wrong): sampled every 7 to 12 s, the position drifts
out 20 to 110 m **smoothly over several minutes** and back, at ±5 m reported accuracy. By position
alone that is indistinguishable from walking slowly, so no geometric rule can remove it without
also removing real slow movement. Either indoor multipath drift, or the phone was carried: unknown.

**2. Straight lines across holes.** On the August loan trips (not on Madeira) a 4.0 km jump in
2.3 minutes and a 3.2 km one in 5 minutes were drawn as single strokes: under the 30-minute gap
rule and under `MAX_DRAWN_SPEED_MPS`. **Fixed (T-244):** `MAX_DRAWN_STEP_M = 500` breaks the line
there. On those trips the longest stroke fell from 4,084 m to 862 m; what remains over 500 m is
simplified straight stretches, each within 16 m of recorded fixes.

**3. Whether dense fixes sit on the street: not measurable yet.** No real movement on Madeira
has ever been recorded on this phone; the one drive (26 Sep) was lost to T-242. The offline road
geometry is ready for the question (`app/assets/map/madeira.pmtiles`, `roads` layer, read
locally), so the next recorded outing answers it without sending a coordinate anywhere.


## 2026-09-27 — The P30's own speed tells rest from movement; matching on the phone (D-093)

Measured on copies of the P30's database outside the repository (distances and speeds only), and on
the phone itself with a probe database (synthetic trips over real streets added to the real desk
trip, then the original restored byte for byte).

**1. The receiver's speed separates desk drift from walking.** While the phone lay on the desk and
its position wandered 20 to 40 m out, the speed it reported had a median of **0.14 m/s** (90th
percentile 0.37), where the positions implied up to 6 m/s. A few drift fixes reported 1 to 9 m/s,
one at a time. GNSS speed comes from the Doppler shift, not from positions, so multipath barely
touches it. This is what `matching/motionGate.ts` stands on, and why the desk now lights **11 m and
0 m** where the old line drew 0.8 km and 0.3 km.

**2. Android writes exactly 0 for "no speed".** All 243 fixes with a speed of exactly 0 had bearing 0
and came from the network, at ±12 m or worse (±43 m on average). A GNSS fix at rest reports a small
non-zero speed (0.04 m/s typically). Read as votes, those zeros would call a walk on wifi fixes
standing still.

**3. Still no real movement on Madeira.** Since the recorder fix (T-242) every fix on the P30 is the
phone on the desk. Whether dense fixes sit on the street is still T-246's question.

**4. OSM sits on Google's streets in central Funchal**, seen at street zoom on the P30 with matched
synthetic walks: Rua do Pina, Via 25 de Abril, Rua João de Deus, within a few pixels. Tunnels under
the city, drawn at full strength, looked like lines in random places; they are faded now.

**5. What matching costs on the P30 (Hermes).** Decoding the network: 1,241 ms in one block as first
written, about 800 ms after rewriting for an interpreter, now spread in 12 ms slices (1.4 s wall).
Matching: 1.6 ms a moving fix in one block at first, about 0.9 ms after, sliced. A second cold open
reused 4 chains from `matched_chain` and rematched 1 (118 fixes) in 67 ms.

## 2026-10-06 — First motorbike ride: the P30 recorded almost nothing in the background

83 min, 32.7 km, a loop from home through Camacha, P30 in *Poupança* the whole ride (`tracking_quality`
last written 14:28:52; the lead remembers switching to *Equilibrado* mid-ride, and nothing in
`app_state` or `recording_event` shows it). Ground truth: Sensor Logger on an iPhone 15, ~1 Hz,
±3 m, kept outside the repo at `Madeira-fieldwork/iphone-2026-10-06-ride/` (unmasked: never commit).
Phone DB: `Madeira-fieldwork/p30-2026-10-06-t235b/` (taken after the ride).

- **29 fixes in 83 minutes**, and a **33-minute hole (14:38 to 15:11) at 30–60 km/h**. Fixes arrive
  almost only when the app is in front; the one background run (15:39–15:44, one a minute) was
  delivered in a batch when the app was opened at 15:56. Lit length went 44.8 → 46.1 km.
- The process was **alive** at 15:11:51 (a resume, not an `app_launch`), so the hole is not simply
  a killed process; but nothing buffered from it was flushed either. Unresolved between EMUI
  holding location/JobScheduler back and the deferred buffer being lost.
- **What Poupança asks for while driving:** 60 s / 150 m, `Accuracy.Low` (= Android
  BALANCED_POWER, no GPS: 150 m fixes), and a background deferral of **9 min and 3 km**, held in
  `LocationTaskConsumer`'s in-memory list until both are met. That buffer does not survive the
  process.
- Four cold starts during the ride (14:28, 14:36, 15:12, 15:18): EMUI killed the app between
  looks, which is likely most of "struggling to load"; one launch had no data (`billing ... offline`).
- **Camacha was stamped correctly** (the iPhone stopped there 15:29–15:30), but with `1554s inside`:
  the exit was only processed at the next launch, so dwell is inflated by however long the app sleeps.
- ⚠ **Stale speed lit a road at home.** From 15:56 to 16:05 the phone lay still, and every fix
  carried the same 8.6 m/s (31 km/h), the last riding speed. `motionGate` trusts the receiver's speed
  (D-093), so the map kept a chain for those nine minutes. ✅ **Fixed the same day (T-252).** The
  history shows it is not only after a ride: 1.2663035392 m/s at ±100 m and bearing 142.0 recurs 21
  times at home on 4 October between real readings, and on 22 August a motorway speed came back six
  hours later at a standstill. So a non-zero speed equal to one an earlier fix reported is a copy
  (`recording/staleSpeed.ts`): it does not vote in the motion gate or bound the matcher, a window
  with copies skips the lagging motion label for the positions, and the stamp speed check leaves
  copies out. On the real database: today 91 moving fixes and 2 chains at home became 1 and none;
  4 October still lights 44,754 m, the same as before.
- The restore by the other session (about 16:11) lost nothing: a read-only pull at 16:20 has the
  ride's fixes, the Camacha stamp and both of today's chains.
- No `deviceidle` whitelist entry for the app. The reinstall of 2026-10-05 (signing key change) may
  have reset EMUI's *Iniciar aplicações* manual setting (HANDOFF traps). ✅ **Checked the same
  evening, read off the phone's screen over adb: Bruma was on *Gestão automática*.** So the whole ride
  ran with Huawei managing the app. Power saving mode was off. The lead then set it to manual, and
  the list read *Gestão manual* (the three switches inside are not visible from the list).
