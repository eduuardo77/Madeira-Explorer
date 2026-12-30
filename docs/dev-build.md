# Getting the app onto something that can run it

> ### ⚠ You need a Google Maps API key now — 2026-08-14 (D-057)
> The app draws Google Maps on Android. Without a key the map is a **grey grid with the Google
> logo**, which looks exactly like a broken screen and is not one — recording, stamps, the passport
> and the card all work regardless.
>
> ```bash
> cp app/.env.example app/.env      # then paste your key into it
> ```
>
> The key comes from the Google Cloud console: create a project, enable **Maps SDK for Android**,
> create an API key, and restrict it to the package `com.proa.madeira` **plus your build's
> SHA-1 fingerprint** and to that one API. Map display on the mobile SDK is free and unlimited
> (SKU `6DE1-4D9C-5B67`); the project still needs billing enabled.
>
> ```bash
> # the debug fingerprint, for the key restriction
> # ⚠ NOT ~/.android/debug.keystore — Expo's prebuild writes its own into the
> # generated project, and that is the one this app is actually signed with.
> tools/jdk/jdk-21.0.12+8/bin/keytool -list -v >   -keystore app/android/app/debug.keystore -alias androiddebugkey >   -storepass android -keypass android | grep SHA1
> ```
>
> ⚠ **The debug key is not yours and not secret.** It comes from the Expo
> template, so every Expo project shares it. That is fine for a debug build and
> is exactly why it must never be the only fingerprint on a released key.
>
> ⚠ **THE RELEASE FINGERPRINT IS A DIFFERENT ONE, AND IT IS NOT YOUR UPLOAD
> KEY.** Google Play re-signs every new app (Play App Signing), so the
> certificate the store serves is Google's, not the one you uploaded with. The
> SHA-1 to restrict against is in **Play Console → Test and release → Setup →
> App integrity → App signing key certificate**. Restricting to the upload key
> instead is the classic way to ship an app whose map is blank for everyone but
> the developer. One key can carry several package + SHA-1 pairs, so add both.
>
> `app/.env` is gitignored. `app.config.js` injects it; `app.json` holds everything else.

---

## Getting the Google Maps key without spending money

**Checked against Google's own pricing and cost-management pages on 2026-08-14.** Pricing changes;
re-check before trusting this.

### The one fact that makes this safe

**Map display in a native mobile app is SKU `6DE1-4D9C-5B67` — free cap *Unlimited*, no charge at
any tier.** It is not "free up to N". The 10,000-then-$7/1,000 figure everybody quotes is the
**web** Dynamic Maps SKU (`FAF4-3B2D-51B2`) and does not apply to an Android app.

What *does* cost money is the rest of the platform: Places, Directions, Geocoding, Static Maps.
**This app calls none of them.** There is no code path that can — the Directions handoff was
deleted in D-055, so the only request the app makes is "draw the map".

### The structural protection: enable one API and only one

An API that was never enabled cannot bill you, whatever happens to the key. So:

1. **console.cloud.google.com** → new project (`madeira-explorer`).
2. **Billing** → link a billing account. ⚠ A card is required even for a free SKU. Steps 3–6 are
   what make that safe.
3. **APIs & Services → Library** → **Maps SDK for Android** → *Enable*. **Nothing else.** Not
   Places, not Directions, not Maps SDK for iOS "for later" — add that the day there is an iOS
   build.
4. **APIs & Services → Credentials → Create credentials → API key.**
5. Edit the key → **Application restrictions → Android apps**, and add the package
   `com.proa.madeira` with the SHA-1 fingerprint (see above for which one — debug and
   release are different, and the release one is Google's, not your upload key).
6. Same page → **API restrictions → Restrict key** → **Maps SDK for Android** only. Save.

A leaked key can then only draw a map, only from an app signed by you, and that draw is free.

### ⚠ Two ways the key silently stops working, and how to tell them apart

**The restriction is bound to the package name AND the SHA-1. Change either and the map dies with
no error, no crash and nothing in the log.** Both happened on 2026-08-17.

**1. The package name changed.** D-074 renamed the app to `com.proa.madeira`, and a key restricted
to the old package keeps returning tiles to nobody. The fix is an **edit, not a new key** — Cloud
console → *APIs & Services → Credentials* → the existing key → *Application restrictions → Android
apps* → change the package. Leave the SHA-1 alone. ⚠ Google says changes take **up to 5 minutes**
to propagate, so a grey map immediately afterwards is not yet a failure.

**2. The SHA-1 changed.** `npx expo prebuild --clean` regenerates `android/`, and that includes
`app/android/app/debug.keystore`. It has been stable so far because it is React Native's template
keystore — its certificate is valid from **31 December 2013**, which is how you can tell it is the
shared one rather than yours:

```bash
export JAVA_HOME="$(pwd)/tools/jdk/jdk-21.0.12+8"
"$JAVA_HOME/bin/keytool" -list -v -keystore app/android/app/debug.keystore \
  -alias androiddebugkey -storepass android -keypass android | grep SHA1
```

⚠ **That fingerprint is not really yours, and the restriction is weaker than it looks.** Thousands
of projects ship the same template keystore, so "package + this SHA-1" is guessable. Acceptable for
a **debug** key on a free SKU; not a security control. The release fingerprint below is the one that
matters.

### ⚠ Grey map or black map — they are different faults

| What you see | Cause | Fix |
|---|---|---|
| **Grey grid, Google logo, no tiles** | The **API key** is missing, wrong, or restricted to the wrong package/SHA-1 | This section |
| **Pure black, no logo, no error** | The **emulator GPU** — `-gpu host` never draws the map surface | `tools/run-emulator.sh` (defaults to swiftshader); restart it: every start is a cold boot since 30 Dec 2026 |

Telling these apart first saves debugging the wrong half of the stack. **The Google wordmark is the
tell:** the SDK drew *something*, so the surface works and the problem is the key.

### ⚠ Before publishing: a second entry, or the map is grey for every real user

**Google re-signs uploaded apps with their own key** (Play App Signing), so the SHA-1 in the
installed app is **not** the debug one above and **not** your upload key.

- **Play Console → Test and release → Setup → App integrity → App signing key certificate** → copy
  its SHA-1.
- Add it as a **second Android entry on the same key**. One key carries several package + SHA-1
  pairs, so debug and release coexist.
- **Bruma's two SHA-1s (2026-10-04, read from Play Console and the AAB; not secret):**
  - Google's **app signing** key, for anything installed from Play:
    `75:05:0C:DB:E2:85:A8:C7:03:F0:39:1D:20:E5:F2:19:B5:C2:15:FC`
  - The project lead's **upload** key, for a build signed here and installed by cable (the P30's
    field builds from now on): `87:5F:7F:68:94:C1:7D:87:A8:B4:FF:9B:82:BA:D4:19:6C:CC:47:61`
  - ✅ **Both added to the Maps key 2026-10-04**, beside the debug entry, which stays until the
    public release (T-137).
  - ⚠ In Play Console the app signing SHA-1 is behind a copy button; the only one printed as text
    on that page is the upload key's. Easy to copy the wrong one.

⚠ **Skip this and the map works perfectly in every build you make and is grey for everybody who
installs from the store** — invisible until a stranger opens it. This is the worst version of the
failure and it belongs on the pre-launch checklist (T-137).

### ⚠ A budget does NOT cap spending

Google's own words: *"Setting a budget does not automatically cap Google Cloud or Google Maps
Platform usage or spending."* It emails you; it does not stop anything.

- **Budget alert as a tripwire.** Billing → Budgets & alerts → **€1**, alerting at 50/90/100%. With
  nothing billable enabled the correct lifetime spend is €0.00, so *any* alert means something is
  enabled that should not be.
- **Quota limits are the actual hard stop** (APIs & Services → the API → Quotas): requests simply
  stop being served past the limit. Not needed while nothing billable is enabled — but it is the
  lever if a paid API is ever added, and setting one too low is its own outage.
- **Verify after a few days:** Billing → Reports should read €0.00.

### The realistic failure mode

Not this app. It is enabling an extra API later to try something, forgetting, and leaving it
reachable from a key that is already in a shipped binary. The €1 alert is what catches that.




**This is the only real blocker in the project.** Nothing written so far has ever run, and
nothing can until this exists — background location and MapLibre both need a native build, so
Expo Go is out and every claim is a hypothesis until then.

**Corrected 2026-08-10.** An earlier version of this document said "Android alone unblocks
everything, and it needs no Apple Developer membership." That was written without checking what
hardware exists. The actual situation:

| | |
|---|---|
| Phone | **iPhone 15** |
| Computer | Windows, portable JDK 21 (`tools/fetch-toolchain.sh`) |
| Android device | **none** |
| Mac | none |

Which makes the free advice wrong: an iPhone development build requires the **Apple Developer
Program, $99/year**, with no way around it. A free Apple ID can sign an app for a personal
device only through Xcode, which needs a Mac.

So there are three paths, and they are not alternatives so much as a sequence.

---

## Path A — the emulator, free, today

A virtual Android phone on the Windows machine. **This is the recommended first step** and it
needs no hardware, no Apple money, and no decision about anything.

```bash
bash tools/fetch-android-emulator.sh
```

~2.5 GB, portable, entirely inside `tools/android-sdk/` — gitignored, nothing installed
system-wide, delete the folder to undo it. **Already done on this machine (2026-08-10),
including the AVD.**

✅ **Working since 2026-08-11**, when the project lead enabled CPU virtualization in firmware.
`emulator-check accel` returns `0` and reports WHPX usable; the `madeira` AVD boots to Android 14
in about 55 seconds. ⚠ Note the reporting quirk: Windows still says
`VirtualizationFirmwareEnabled: False` once a hypervisor is running, so **ask
`emulator-check accel`, not Windows**.

*Historical note, kept because it cost a week:* it would not start until CPU virtualization was
enabled in the BIOS — measured on this
machine and switched off there. That is a one-time firmware toggle no program can make;
**[emulator-setup.md](archive/emulator-setup.md)** has the exact ASUS menu path and the driver step
that follows it. Roughly five minutes, and nothing else in Path A works before it.

The install deliberately skips the native build toolchain (NDK, CMake — another ~5 GB): EAS
compiles the APK in the cloud for free, and the emulator only has to run it.

Then create a free Expo account, build once, and install:

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest build --profile development --platform android
```

```bash
bash tools/run-emulator.sh
```

```bash
bash tools/install-apk.sh <the-apk-that-build-printed>
```

### What the emulator settles

Everything that does not involve a real radio — which is most of the currently-unverified pile:

- **Does the map render at all**, offline, from the bundled packs — terrain shading, Portuguese
  labels, the lot (T-063, D-035, D-036). This has never been seen.
- Migrations run, the debug screen works, the content pack loads.
- Permission dialogs appear and are recorded correctly.
- **A replayed GPX route** (Extended controls ▸ Location ▸ Routes, or `bash
  tools/replay-route.sh`) drives the whole recorder end-to-end: fixes land in `raw_fix`, the trace
  draws, the sampling gate switches profiles (T-034), and the geofence set reshuffles around the
  synthetic fixture (T-039, T-076). **Verified 2026-08-12** — 41 replayed points produced 12
  fixes 15 s apart, a trip, and a drawn trace.

  ⚠ **You must record on the `driving` profile for any of that to happen** (D-047). `walking` and
  `stationary` ask for `balanced`/`coarse` accuracy, which resolves to the *network* provider —
  wifi and cell geolocation — and an emulator has neither. Those profiles register no request at
  all and produce a flawless impersonation of a dead recorder; it cost a day before it was
  understood. **`adb shell dumpsys location` is the one-line check:** while recording you want to
  see `gps provider: ProviderRequest[@…, HIGH_ACCURACY, WorkSource{… com.proa.madeira}]`.
  No line naming our package means nothing is being asked for.

### What it cannot settle, ever

- **Battery** (T-054). There is no battery. The honest figure the onboarding copy is required
  to quote (T-042) cannot come from here.
- **OEM background killers** (ARCHITECTURE §6.2). There is no OEM.
- **Force-quit relaunch**, barometer, real GPS noise under canopy.
- **Whether a `balanced`-accuracy request works at all** (D-047). It should on a real phone —
  wifi and cell geolocation are real there — but that is an argument, not a reading, and the
  `walking` and `stationary` profiles both depend on it. **T-051 owes the measurement.**
- Anything iOS: the 20-region cap driving D-033, `CompleteUntilFirstUserAuthentication`,
  `pausesUpdatesAutomatically`.

CONTEXT §6.6 stands unchanged: real-device testing is mandatory for anything touching
recording. **This makes the app visible. It does not make it proven.**

---

## Path B — a cheap used Android phone, ~€50–100 once

**This is already on the plan.** T-021a and the sampling-bias warning in HANDOFF say it
outright: the iPhone 15 has better GNSS than much of what tourists actually carry, so iPhone-only
data is best-case, and tuning thresholds against it risks shipping an app that quietly
under-credits people on cheaper hardware — the exact uninstall trigger D-009 exists to avoid.

So a mid-range Android was always going to be needed. Bought now instead of later it is also
the cheapest way to get real hardware at all: **one-time, and less than the Apple fee**. Any
recent-ish handset with a barometer works; the more mid-range and OEM-skinned, the more honest
the battery and background-survival results.

This is what unlocks T-051–T-055 (the soak tests), the real T-076 walk, and D-033's three
guessed constants.

---

## Path C — the iPhone, $99/year

Needed eventually regardless: publishing to the App Store requires the same membership
(T-137). It is also the only way to test the platform whose behaviour several decisions
depend on — geofence relaunch after force-quit (D-005) is an *iOS* property, and the 20-region
cap (D-033) is an *iOS* limit.

Once paid:

```bash
npx eas-cli@latest device:create
```

```bash
npx eas-cli@latest build --profile development --platform ios
```

**Not urgent.** Nothing about the map, the content pack, the trace or the recorder logic needs
iOS to be checked first.

---

## Recommended order

1. **A now** — free, today, and it clears the largest block of unverified work.
2. **B soon** — already required by T-021a, cheaper than the annual fee, and the only source of
   real battery and background-survival numbers.
3. **C when approaching release** — or earlier if an iOS-specific decision starts blocking.

---

## Why the checkout is ~12 GB, and what is safe to delete

**Measured 2026-08-15, after a cleanup.** The question was asked as *"is there any reason for the
app to be 12gb?"*, and the answer is that **none of it is the app**. The app is one APK:

| | |
|---|---|
| `tools/android-sdk` | **7.9 GB** — `system-images` 4.2, `ndk` 2.2, `emulator` 1.0 |
| `app/node_modules` | **2.0 GB** |
| `tiles/src` | **1.7 GB** — the OSM extract the MapLibre tile pipeline reads |
| `tools/jdk`, `tools/bin` | 0.5 GB |
| `.git` | 0.03 GB |

The **debug APK is 235 MB**, and that is not what users would download either. Looking inside it
(2026-08-15), the top entries are four copies of the React Native runtime — one per CPU
architecture — at 22.3, 21.6, 21.5 and 12.9 MB, plus 30 MB of dex. A dev build carries the dev
client, every architecture, and no minification; a Play App Bundle ships one architecture per
device. **What a release build actually weighs has never been measured here — do not quote a
number for it until one exists.**

⚠ **The offline tile packs are not in the APK.** `app/assets/map/*.pmtiles` is 18 MB and it is the
largest thing in the repository, which makes it look like the obvious saving. It is not: they are
reached only through `map/MapLibreScreen.tsx`, which nothing imports since D-057, so Metro never
bundles them — **verified by listing the APK's own entries**. They cost checkout size, not
download size, and deleting them would break the kept MapLibre path for no user benefit.

### 30 Dec 2026: it had grown to 36 GB, and what was cleared

The table above is from August. By 30 December the folder was 36 GB. Cleared, all of it rebuilt by its
own script: the Gradle intermediates (`app/android`, and `expo-modules-core/android/build`), the
mp4 and png in `tools/out/trends-frames` and `voice-frames` (`render-trends.py`,
`render-voice-reels.py`), `tools/out/trip-reel/*-frames` (`render-trip-reel.mjs`) and the Remotion
webpack cache. These grow back with every batch of videos, so clear them again when space is short.

- **Keep `app/android/app/build/outputs`** (the last APK, AAB and `mapping.txt`), the mp3 in
  `voice-frames`, and the json in `trip-reel`.
- `marketing/studio/out/*.public` looks like 0.7 GB and is hard links to `marketing/media/clips`:
  deleting it frees nothing.
- `tools/out/photos` is the input of the photo posts, not scratch.
- Deleted the same day at the lead's word: `tiles/src` (the MapLibre tile pipeline cannot run until
  the extract is downloaded again), the `madeira-play` AVD with its Play Store image, and the
  `madeira` AVD's saved snapshot (4 GB; `run-emulator.sh` no longer writes it, `MADEIRA_SNAPSHOT=1` brings it back).
- Git packs with `git repack -d`, which drops nothing. Not `git gc`: it prunes old unreachable work.

### Safe to delete, and it comes back on the next build

```bash
rm -rf app/android/app/build app/android/app/.cxx app/android/build app/android/.gradle
```

2.9 GB, regenerated by `npx expo run:android`. The cost is one slow build (~5 minutes). Deleting
it does **not** uninstall anything: the APK already on the emulator stays.

`tools/out/shots/` is gitignored working output — prune it freely.

### Not safe, however tempting

- ⚠ **`tools/android-sdk/ndk` (2.2 GB).** `android/app/build.gradle` declares `ndkVersion` and
  React Native compiles native code under the New Architecture. Removing it breaks the build.
- ⚠ **`system-images` (4.2 GB).** This is the emulator. Without a physical device it is the only
  way to run anything (CONTEXT §6.6).

### A judgement call, not a cleanup

**Deleted 30 Dec 2026.** **`tiles/src` is 1.7 GB of OSM extract** feeding a tile pipeline that **no longer ships**: D-057
moved the app to Google's map. It is kept because D-057 also kept `map/MapLibreScreen.tsx`
working, and re-downloading the extract to revive that path is a slow errand. Delete it only
deliberately, knowing the pipeline cannot run again until it is fetched.

## The first things to check, in order

Each is cheap and each can invalidate the next.

1. **Airplane mode, then open the app.** The island should render fully — coastline, terrain
   shading, Portuguese place names — with no network at all. This is the first ever test of
   hillshade-over-PMTiles on a real renderer (D-035, D-036) and of the bundled glyphs.
2. **The Debug button, top-right.** Migrations ran, the content pack reports itself, the
   recorder state is legible.
3. **Request While-Using.** A real dialog appears; the screen says `while_using` afterwards.
4. **Replay a GPX route** through the emulator's location controls, or walk outside with a real
   device. Fix count climbs, the trace appears on the map.
5. **Start geofence field test** (T-076). Synthetic places appear around the current position
   with an anchor at ~850 m. Cross it. The diary should show a `geofence` rebuild with a
   different set. **On a real device, note how late the anchor exit arrives** — that number
   sets `ANCHOR_MARGIN_M` and confirms or kills D-033.
6. **Overnight, on a real device** (T-051). Check the gap count in the morning. This is where
   `pausesUpdatesAutomatically` and the sampling gate's known hazard either behave or do not.
7. **Battery over a 12-hour day** (T-054), real device only.

---

## Known things that will look wrong and are not

- **`expo-dev-client` adds permissions that must not ship** — `SYSTEM_ALERT_WINDOW`,
  `READ/WRITE_EXTERNAL_STORAGE`, `NSAllowsArbitraryLoads`. Harmless in a development build;
  T-117 confirms they are absent from the production one.
- **The Android foreground-service notification is permanent** while recording. The deliberate
  trade in ARCHITECTURE §6.2 — OEM battery managers kill everything quieter.
- **The bundle identifier is still `com.proa.madeira`**, a placeholder. Permanent only
  after store publication (T-137).
- **The emulator's map may look slightly soft.** It renders through a translated GPU. Judge
  cartography on real hardware, and the final verdict outdoors (T-065).

---

## ⚠ The emulator was configured to be slow, 2026-08-18

**The project lead:** *"The emulator feels laggy, not responsive."* They were right and it was not
Android's fault. `~/.android/avd/madeira.avd/config.ini` held:

| | Was | Now |
|---|---|---|
| `hw.ramSize` | **1536M** | 4096M |
| `vm.heapSize` | **228M** | 512M |
| `hw.keyboard` | **no** | yes |
| `hw.gpu.enabled` | **no** | yes |

**1.5 GB is not enough to run Android 14, Play services, a Google map and a dev client**, and the
228 MB Dalvik heap is the default for a *phone from 2013*. It was thrashing. `hw.keyboard = no`
is the one that makes it feel broken rather than slow: **the physical keyboard does nothing**, so
every text field has to be poked at through the on-screen keyboard.

⚠ **The GPU story is unchanged and is separate.** `run-emulator.sh` still passes
`-gpu swiftshader_indirect` on the command line, because `-gpu host` renders the Google map as
pure black on this machine. Software rendering is a real cost and this does not remove it —
`hw.gpu.enabled = yes` only stops the AVD *also* disabling it a second way. If a future session
wants to try harder: **`MADEIRA_GPU=angle_indirect`** is the option not yet tried, and it is the
one that most often fixes GL surfaces on Windows.

⚠ **CPU acceleration was never the problem** — `emulator -accel-check` reports WHPX installed and
usable.

⚠⚠ **None of this has been measured.** The old numbers were objectively too low and the new ones
are ordinary; whether the emulator now *feels* fine is something only the project lead can say.
A backup of the original sits beside it as `config.ini.bak-<epoch>`.

## ⚠ The emulator was costing 78% of the PC, 2026-10-06

**The project lead:** the emulator uses too much CPU. Measured over an idle stretch with
`Get-Process qemu-system-x86_64`, as a share of all 12 logical cores:

| | Before | After |
|---|---|---|
| Screen | 1080 x 2400, 420 dpi | 720 x 1560, 320 dpi: the P30's 360 x 780 dp |
| Cores | 4 | 2 |
| Audio | on | off |
| **CPU, idle, software GPU** | **78%** | **17%** |

⚠ **The graphics card (`-gpu auto`) gave 6% and then froze the emulator** 25 minutes into a
session (0% CPU, "not responding", adb offline; the start-up log had warned *"a device attached
to the system is not functioning"*). It was the default for one commit and was reverted the same
evening. Software rendering stays; `MADEIRA_GPU=auto` is there for a short session. The Google map
did draw under `auto`, including after a force-stop and relaunch.

The AVD settings live in `~/.android/avd/madeira.avd/config.ini` (backup beside it,
`config.ini.bak-<epoch>`); `fetch-android-emulator.sh` now writes them for a new AVD.

⚠ **Third-party Play apps will not run here.** WalkNYC, copied from the P30, installs and then
refuses: *"Check that Google Play is enabled on your device"*. This image has no Play Store. A
second AVD, `madeira-play` (`system-images;android-34;google_apis_playstore;x86_64`, same
settings), has it; the project lead signed in there and installed WalkNYC to study it. Start it
with `ANDROID_HOME` set to `tools/android-sdk`, or it looks in the other SDK and fails ("Broken
AVD system path"). `tools/routes/manhattan-midtown.txt` walks it round Midtown. **Deleted 30 Dec 2026** with its image.

## ⚠ A second SDK on the machine, and Gradle will not choose, 2026-08-28

Found while building the first dev-client APK for a real phone. Every Gradle build from a fresh
shell failed during **configuration**:

    * What went wrong:
    A problem occurred evaluating root project 'Proa'.
    > Failed to apply plugin 'com.facebook.react.rootproject'.
       > Several environment variables and/or system properties contain different paths to the SDK.
         ANDROID_HOME: ...\Madeira\tools\android-sdk
         ANDROID_SDK_ROOT: ...\AppData\Local\Android\Sdk

`ANDROID_SDK_ROOT` was set **persistently at the Windows User level** to a second, real SDK
(build-tools, platform-tools, platforms — an Android Studio install, not a stale path). The env
block in `HANDOFF.md` set `ANDROID_HOME` and never cleared it, so following the documented
instructions failed on this machine every time.

⚠ **The message blames the wrong thing.** It names `android/build.gradle` line 24 and a React
Native plugin, because that is where evaluation happened to abort — nothing in it says "you have
two SDKs" unless you read to the fourth line.

Fixed both ways: the variable was removed from the User environment on 2026-08-28, and
`unset ANDROID_SDK_ROOT` is now in the env block so a machine that still has one set works anyway.

⚠ **And a reporting trap that hid it for a while:** `./gradlew ... | tail -30` returns **`tail`'s**
exit code, not Gradle's. A failed build reported success. Capture the log to a file and echo `$?`
straight after Gradle, or read `BUILD SUCCESSFUL` out of the output — never trust a piped status.

---

## ⚠ Two ways a release build lies about what is in it, 2026-08-21

Both were found while cutting a throwaway test APK for a trip, both produced a **wrong conclusion
that survived until it was checked**, and both will happen again to anyone who trusts
`BUILD SUCCESSFUL`.

### Gradle does not watch `content/`

`assembleRelease` re-bundles when `app/src` changes and **silently does not when
`content/pois.json` does.** The content pack lives outside the Android project, so it is not in
the bundle task's input set — `poiCatalogue.ts` imports it
(`import rawPack from '../../../content/pois.json'`), but Gradle's up-to-date check never looks
there.

The symptom is a build that succeeds suspiciously fast:

    BUILD SUCCESSFUL in 8s
    629 actionable tasks: 6 executed, 623 up-to-date

and an APK whose `assets/index.android.bundle` is **byte-identical to the previous one**. A
content edit that was definitely on disk was definitely not in the APK.

Force the bundle by deleting the task's outputs first:

```bash
rm -f app/android/app/build/generated/assets/react/release/index.android.bundle       app/android/app/build/intermediates/assets/release/mergeReleaseAssets/index.android.bundle
cd app/android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

A real bundle costs ~25 s here, not 8. ⚠ **Do not trust the timing — verify the artefact.** The
APK is a zip; read the bundle out and grep it for a string only the new content has:

```powershell
Add-Type -AssemblyName System.IO.Compression.FileSystem
$z = [System.IO.Compression.ZipFile]::OpenRead('<path>.apk')
$e = $z.Entries | Where-Object { $_.FullName -eq 'assets/index.android.bundle' }
$s = $e.Open(); $ms = New-Object System.IO.MemoryStream; $s.CopyTo($ms); $s.Close()
[System.Text.Encoding]::UTF8.GetString($ms.ToArray()).Contains('<some-new-id>')
```

### `assembleRelease` empties `outputs/apk/release/`

Every run wipes that directory, so a hand-renamed APK from the previous build is **gone** — this
ate two labelled builds before the pattern was obvious, including the one the Test Lab run of
2026-08-19 had used. **Copy anything worth keeping out of the build tree in the same command that
produced it**, and take a backup before rebuilding over a known-good APK.

⚠ Related: gradle emits `app-release.apk`. The `proa-arm64-release.apk` name used elsewhere in
these docs is a **manual rename**, not something the build produces.

## ⚠ A local module, and a manifest that must be regenerated (D-094, 2026-09-27)

`app/modules/activity-transitions` is a local Expo module (Kotlin), found by autolinking from
`modules/`. ⚠ **After changing `plugins/withoutUnusedPermissions.js`, regenerate the release
manifest** or the old strip list ships: `android/` is generated and not committed, and the file is
only rewritten at prebuild. `node -e "require('./plugins/withoutUnusedPermissions').writeReleaseManifest('android')"`
from `app/`, then check the APK: `aapt dump permissions app-release.apk` must list
`android.permission.ACTIVITY_RECOGNITION`.

## ⚠ Three Expo modules are compiled from source — T-242, 2026-09-26; expo-maps since T-245

⚠ **Since 2026-09-27 `expo-maps` is compiled from source too**, for
`app/patches/expo-maps+57.0.1.patch`: round joints and caps on every polyline (D-093, T-168);
since T-282 also `iconPng` on a marker (a base64 PNG at 480 dpi, the gold place pin); since T-316
lines split at their gaps in plain colour when Google's map loads its LEGACY renderer, which
draws spans black (the emulator logs `loadedRenderer: LEGACY`). To
check a build has it: `javap -c -p` on `GoogleMapsView.class` (since T-384; `…$Content$8` before) under
`app/node_modules/expo-maps/android/build` must mention `RoundCap`.
⚠ **Regenerating that patch (T-278):** `npx patch-package expo-maps` fails on this checkout:
the Gradle output under `node_modules/expo-maps/android/build` has paths too long for Git, and
`--exclude` did not keep it out (the patch swallowed 51,000 lines of it). Move that folder out of
the package, run `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.autocrlf GIT_CONFIG_VALUE_0=false npx
patch-package expo-maps`, move it back, and read the diff of the `.patch` before committing.
Also tested (T-279): `npm pack expo-maps@57.0.1` into an empty scratch folder and `git diff
--no-index` each patched file against it, prefixes fixed to `a/node_modules/...`; check it with
`git apply` on a second clean copy and `cmp` before replacing the patch.

⚠ **Since 2026-10-04 `expo-location` is compiled from source too**, for
`app/patches/expo-location+57.0.9.patch`: `startLocationUpdatesAsync` refused *any* call from the
background when a foreground service was configured, even one that only changes an already running
task's options, so the sampling gate could never change profile from a background batch (seen on a
ride: *"Foreground service cannot be started when the application is in the background"*). The patch
refuses only a task that is not yet running. To check a build has it: the class under
`app/node_modules/expo-location/android/build` that mentions `ForegroundServiceStartNotAllowedException`
must also mention `taskHasConsumerOfClass`.

`app/package.json` lists `expo-task-manager` and `unimodules-app-loader` under
`expo.autolinking.android.buildFromSource`. Every other Expo module comes as a prebuilt AAR from
its `local-maven-repo/`. These two are compiled because `app/patches/expo-task-manager+57.0.9.patch`
fixes a bug in the task service that silently stopped the recorder, and a patch to a prebuilt
module's source never reaches the APK. `npm install` applies the patch (`postinstall`).
To check a build really has it:

```bash
javap -c -p $(find app/node_modules/expo-task-manager/android/build -name TaskService.class) | grep -A8 "void invalidateAppRecord"
```

It must call `invalidateApp` and **not** touch `sHeadlessTaskManagers`. Delete the patch and both
entries when the app moves to SDK 58, which carries the fix itself.

## ⚠ Content changes need the bundle rebuilt — T-180, 2026-09-22

The JS imports `content/pois.json`, `levadas.json` and `regions.json`, which live **outside
`app/`**, and the React Native Gradle plugin only watches `app/`. Until T-180 a content-only change
built "successfully" and shipped the **previous** places (the P30 showed 67 of 80).
`plugins/withContentBundleInputs.js` now makes `content/` an input of the bundle task. On an
`android/` generated before it, apply it without `--clean`:

```bash
cd app && node -e "const fs=require('fs'),{applyContentBundleInputs:a}=require('./plugins/withContentBundleInputs'),p='android/app/build.gradle';fs.writeFileSync(p,a(fs.readFileSync(p,'utf8')))"
```

**To check an APK's places:** `unzip -p <apk> assets/index.android.bundle | grep -ac "<a place name>"`.

⚠ **An image replaced in place is not picked up either** (T-346, 2026-12-06). Overwriting
`app/assets/tour/roads.jpg` with a new picture of the same name built "successfully" twice and
shipped the old one: the bundle task kept `app/android/app/build/generated/res/react` and said
up to date. Delete `generated/res/react` and `generated/assets/react` and build again; check by
the image's size in the APK (`python -c "import zipfile;..."`, the names are shrunk to `res/XX.jpg`).

⚠ **Run `git status` in `app/` before building an APK for a phone.** The bundle is made from the
**working tree**, and `app/android/` exists only in the main checkout — which other sessions edit.
On 2026-09-22 a P30 build started while another session was creating `stampRim.ts` and
`passportButton.ts`; checking the APK showed they had *not* been bundled (`rimElements`,
`rimFor`, `'__passport'` absent; `dotsPath`, `stampElements` present as the control). That was
timing, not a safeguard. Hermes keeps function names and string literals, so
`grep -ac <name>` on the bundle is how to check.

## The beta build — every stamp unlocked, 2026-09-24 (D-084)

The closed beta runs **unlocked**: testers see every stamp they earn, and nobody is asked to pay
before billing exists (T-156). It is a **build-time** switch, which Expo inlines into the bundle:

```bash
rm -f app/android/app/build/generated/assets/react/release/index.android.bundle       app/android/app/build/intermediates/assets/release/mergeReleaseAssets/index.android.bundle
cd app/android && EXPO_PUBLIC_PROA_BETA=1 ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

⚠ **Delete the bundle first, both ways round.** Gradle does not re-bundle when only an environment
variable changes, so switching between beta and store without the `rm` ships the previous flavour.
On the phone, Settings → *Versão* reads **0.1.0 (beta)** on a beta build.

**Verified 2026-09-24:** a beta and a store bundle built from the same commit differ in one Hermes
opcode (the flag compiled to true or false) plus the header and trailer hashes, and in nothing
else. `betaBuild.test.ts` fails if any committed file (`app.json`, `eas.json`, `.env.example`,
`package.json`) sets the variable, because a store build must never unlock by accident.

## The field build — a release APK we can still read, 2026-09-22

⚠ **Since at least 2026-10-19 the P30's build is signed with the upload key** (SHA-1
`87:5F:7F:…:47:61`), so the paragraph below is out of date for it: install the gradle output as
is with `install -r`. A copy re-signed with the debug key is refused (`INSTALL_FAILED_UPDATE_INCOMPATIBLE`).
Check with `apksigner verify --print-certs` on the pulled `base.apk` before choosing.

⚠ **Since 2026-10-04 (T-117e) release builds are signed with the upload key**, from
`~/.gradle/gradle.properties`. ⚠ **Since at least 26 Oct 2026 the P30 is on the upload key too**
(certificate `75e4b738…`): install the Gradle output as it is, and check with `apksigner verify
--print-certs` on the pulled `base.apk` first. Before that, the P30's copy was signed with the **debug key**: `install -r`
fails with `INSTALL_FAILED_UPDATE_INCOMPATIBLE`. Uninstalling would erase the phone's data, so
re-sign the field APK with the debug key and install that:

```bash
apksigner sign --ks app/android/app/debug.keystore --ks-pass pass:android --ks-key-alias androiddebugkey --key-pass pass:android <copy of app-release.apk>
```

(`tools/android-sdk/build-tools/36.0.0/apksigner.bat`; sign a copy outside the repo.) Moving the
P30 to the upload key means one uninstall and the loss of its trip, which is the project lead's call.

For a phone that is going to record a **real walk**: a release build (bundled JS, minified, no dev
client, **no Metro**) that still lets `run-as` pull the database afterwards.

```bash
cd app/android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a -PproaFieldBuild=true
adb install -r app/build/outputs/apk/release/app-release.apk   # -r keeps the phone's data
adb shell dumpsys package com.proa.madeira | grep pkgFlags      # must say DEBUGGABLE
```

**Why it exists.** The dev-client build cannot open without a laptop serving it, so it cannot go
on a levada. A plain release build can — but is not debuggable, and **`run-as` is the only way this
project gets the database off a phone**: `adb backup` returns an empty 47-byte file on the P30
(tested 2026-09-22), and `tools/soak-check.sh` reads the WAL through `run-as` too.

⚠ **Why not `debuggable true` on the build type.** It also sets `BuildConfig.DEBUG`, which React
Native reads as *use developer support* — and the app goes looking for Metro again. So
`plugins/withFieldBuild.js` sets `android:debuggable` in the **manifest only**, through a
placeholder that is `false` unless `-PproaFieldBuild=true` is passed.

⚠ **The swap is the tested route (2026-09-22):** walk with a plain release build, then
`install -r` the field build **only to pull**, then `install -r` the plain one back. `install -r`
kept the data both ways, and writes made by the plain build were readable after the swap. Play
Protect asks to upload the APK each time; *Não enviar* lets the install go ahead.

⚠ **Never measure smoothness on it.** ART runs a debuggable app's Kotlin/Java less optimised. Build
without the flag for that. Play rejects a debuggable upload, so it cannot ship by accident.

⚠ **Both builds are signed with the public debug key** (no upload key is configured here), which is
why `install -r` over the dev-client build keeps the data. Once an upload key exists the
signatures differ, the install is refused, and **the only way past it is an uninstall that wipes
the phone's trips — pull the database first.**
