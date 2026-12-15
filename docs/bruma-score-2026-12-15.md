# Bruma: Evaluation, 2026-12-15

Same 16-KPI rubric and weights as `bruma-score-and-plan-2026-10-30.md` (11.9), so the two compare.
**Product score 13.0 / 20.** Traction is outside the rubric and is scored apart: **4 / 20**.

## Method, all run today

| Check | Result |
|---|---|
| Unit tests, `tsc`, content | 1,414 pass in 7.9 s; `tsc` clean; content valid, 6 geofence warnings (one duplicate: Risco and Alecrim starts 0 m apart) |
| P30 install | versionCode 20 (1.0.3) field build, installed 11 Dec 09:57; Play carries 19 |
| Smoke test ×2 | **fails both times** at *a stamp, its card*: a collected stamp now opens the trophy, whose shine keeps `uiautomator` from ever reading the screen. No crash, app alive. The release gate no longer covers that step |
| Cold start ×3 | 909, 854, 858 ms, reported COLD (30 Oct: ~1.0 to 1.1 s, reported warm) |
| Pan | 56.3 fps, p99 33 ms, no stall in motion |
| Zoom | 55.2 fps, no stall in motion, two start gaps (99, 165 ms) (30 Oct: 46 to 47 fps, worst 182 ms) |
| Memory | 367 MB PSS on the map |
| GPS | fine GPS every 5 s only while on screen, as before |
| Crash buffer | nothing from Bruma |
| Database copy | 31 trips, 63,104 fixes, 33 stamps (1 levada of 18); no movement since 8 Dec 16:52, so **version 20 has had no real trip** |
| Reach | `marketing/metrics/reviews/2026-12-07.md`: 0 Play installs 7 to 12 Dec, 5 in the 28 days to 9 Dec, 5 listing visitors, 7 bio link taps from 764 profile visits |

## KPIs

| KPI | Weight | 30 Oct | Today | Why it moved, or did not |
|---|---:|---:|---:|---|
| Recording, driving | 10 | 16 | **16** | Seven more field days, 86 to 97.5% within 10 m; still one phone |
| Recording, foot and levadas | 10 | 9 | **10** | The 31 Oct walk 86%; still no canopy walk (T-018), 1 of 18 levadas ever stamped |
| GPS on/off logic | 10 | 10 | **13** | Alarms instead of JS timers, T-308/309/312/321 fixed, stops slept on 24 Nov and 8 Dec, quiet nights. The glue (`samplingGate`, `tripRecording`, `backgroundTasks`, `walkSession`, `recorderHealth`) still has no test of its own; `recorderCore` covers part |
| Battery | 8 | 12 | **12** | No new measurement since the two carried days; figure stays `null` |
| Crash-free stability | 8 | 13 | **14** | Three versions in production, none crashing here. But with ~5 installs Android vitals cannot say anything, and the smoke gate is broken |
| Performance | 5 | 15 | **16** | Zoom 47 to 55 fps since the tiles (T-355); start under 0.9 s; memory still heavy for a 6 GB phone, worse for a 3 GB one |
| First run | 6 | 16 | **16** | Tutorial added (T-320); not re-walked today |
| Home and map | 7 | 10 | **13** | Place pins, whole island framed, lit roads drawn into tiles |
| Visual consistency | 5 | 12 | **14** | Several polish rounds; the trophy screen is good |
| Content | 7 | 12 | **13** | 83 + 9 places, levada routes on cards |
| Monetisation | 6 | 9 | **10** | €2.99, clearer button; no sale is possible without installs |
| Privacy and security | 4 | 17 | **16** | A server now exists (stats inbox, opt-in, disclosed, never the route) |
| Accessibility and languages | 3 | 13 | **13** | No TalkBack pass yet |
| Code quality | 3 | 16 | **15** | 1,414 tests, strict types; screens to 1,532 lines; a shared working tree with other sessions' uncommitted edits, one APK already mixed by two builds (9 Dec) |
| Device coverage | 5 | 4 | **4** | Still one Huawei on Android 10 |
| Store readiness | 3 | 10 | **16** | In production since 23 Nov, R8, Data safety sent |
| **Weighted** | 100 | **11.9** | **13.0** | |

## What would move it most

1. **People.** The product is ahead of its audience by a wide margin; 0 installs a week makes every
   other number untestable. Distribution, not polish.
2. **A second phone on Android 13+ for one ordinary day.** Device coverage +5, and the only way the
   crash and battery KPIs can mean anything for real users.
3. **The canopy levada walk (T-018).** Levadas are the island's identity and 1 of 18 is stamped.
4. **Fix the smoke gate** before version 21 (open the trophy by its control, check by screen hash).
