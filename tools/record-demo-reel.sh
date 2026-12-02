#!/usr/bin/env bash
# Record the screen-recording reel's clips on the emulator, from the demo month (2 Dec 2026).
#
#   Needs: the emulator running (bash tools/run-emulator.sh) with the demo database in place
#   (node tools/make-demo-db.mjs, see marketing/reels/README.md), language pt, sysui demo mode.
#   Never the P30: it holds the lead's real trips (D-016).
#
#     bash tools/record-demo-reel.sh [map|passport|stamp|film]...      (all four by default)
#
# Clips land in tools/out/demo-reel/clips/; tools/render-demo-reel.py cuts them into the reel.
# Taps are by coordinate on the 1080 x 2340 emulator, read from uiautomator dumps on 2 Dec.
# A pinch drifted sideways on MapLibre, so the map zooms by double tap, which holds the point.
set -euo pipefail
cd "$(dirname "$0")/.."
export MSYS_NO_PATHCONV=1
ADB="${ADB:-$LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe}"
adbe() { "$ADB" -s emulator-5554 "$@"; }
G=tools/out/demo-reel/g
CLIPS=tools/out/demo-reel/clips
mkdir -p "$CLIPS"

python -I tools/emu-gestures.py $G/panA drag 380 1000 820 940 80 >/dev/null
python -I tools/emu-gestures.py $G/scrollUp drag 540 1950 540 950 80 >/dev/null
python -I tools/emu-gestures.py $G/rowL drag 900 1240 250 1240 55 >/dev/null
adbe shell 'rm -rf /data/local/tmp/g; mkdir -p /data/local/tmp/g'
adbe push $G/panA $G/scrollUp $G/rowL /data/local/tmp/g/ >/dev/null

play() { adbe shell "for f in /data/local/tmp/g/$1/*.bin; do cat \$f > /dev/input/event2; usleep 14000; done"; }
dtap() { adbe shell "input tap $1 $2 & sleep 0.08; input tap $1 $2"; }
fresh() {   # the app from cold, on its map, the whole island in view
  adbe shell 'am force-stop com.proa.madeira; monkey -p com.proa.madeira -c android.intent.category.LAUNCHER 1' >/dev/null 2>&1
  sleep 14
  # The emulator is slow from cold and Android may ask whether to wait for the app: wait.
  if adbe shell 'uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; cat /sdcard/ui.xml' | grep -q 'text="Wait"'; then
    adbe shell input tap 540 1320; sleep 6
  fi
}
rec() { adbe shell "screenrecord --bit-rate 16000000 --time-limit $2 /sdcard/$1.mp4" & sleep 1; }
pull() { wait; adbe pull "/sdcard/$1.mp4" "$CLIPS/" >/dev/null; adbe shell rm "/sdcard/$1.mp4"; echo "$CLIPS/$1.mp4"; }

map() {
  fresh; rec map 13
  sleep 1.6; dtap 637 1146; sleep 2.4; dtap 600 1120; sleep 2.6; play panA; sleep 2.5
  adbe shell input keyevent 0   # a last frame, so the recording does not stop early
  pull map
}
passport() {
  fresh; rec passport 18
  sleep 1; adbe shell input tap 200 1770; sleep 3; play rowL; sleep 1.2; play scrollUp; sleep 2.5
  pull passport
}
stamp() {   # the passport open, its first row unscrolled
  fresh; adbe shell input tap 200 1770; sleep 4
  rec stamp 7
  sleep 0.8; adbe shell input tap 223 1198; sleep 5
  pull stamp
}
film() {
  fresh; adbe shell input tap 200 1770; sleep 4; adbe shell input tap 942 682; sleep 4   # the Viagem card
  adbe shell input tap 276 180; sleep 1.2
  rec film 28
  sleep 0.8; adbe shell input tap 503 321
  pull film
}

for clip in "${@:-map passport stamp film}"; do for c in $clip; do $c; done; done
