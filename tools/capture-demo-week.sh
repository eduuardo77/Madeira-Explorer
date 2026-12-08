#!/usr/bin/env bash
# The "Dia 1 e dia 7" Reel's screens: the app's own map after each day of the
# demo week (DEMO_WEEK in make-demo-db.mjs), on the emulator, never the P30
# (it holds the lead's real trips, D-016).
#
#     for k in 1 2 3 4 5 6 7; do DEMO_WEEK=$k node tools/make-demo-db.mjs tools/out/demo-v18/in.db tools/out/demo-week/day$k.db; done
#     bash tools/capture-demo-week.sh [1 2 ... 7]
#
# Needs the emulator running (bash tools/run-emulator.sh) with version 18 installed.
# Writes marketing/app-screens/v18/week/dayK.png, a 1080 x 2340 screenshot after the app has matched.
set -euo pipefail
cd "$(dirname "$0")/.."
export MSYS_NO_PATHCONV=1
ADB="${ADB:-$LOCALAPPDATA/Android/Sdk/platform-tools/adb.exe}"
A() { "$ADB" -s emulator-5554 "$@"; }
PKG=com.proa.madeira
DIR=/data/data/$PKG/files/SQLite
OUT=tools/out/demo-week
PNG=marketing/app-screens/v18/week
mkdir -p "$PNG"
DAYS="${*:-1 2 3 4 5 6 7}"
A root >/dev/null; sleep 2
A shell settings put global sysui_demo_allowed 1
for cmd in enter 'clock -e hhmm 0941' 'network -e wifi show -e level 4' 'network -e mobile show -e datatype none -e level 4' 'battery -e level 100 -e plugged false' 'notifications -e visible false'; do
  A shell am broadcast -a com.android.systemui.demo -e command $cmd >/dev/null
done
owner=$(A shell stat -c %U $DIR | tr -d '\r')
for k in $DAYS; do
  A shell am force-stop $PKG
  A push "$OUT/day$k.db" /data/local/tmp/demo.db >/dev/null
  A shell "rm -f $DIR/madeira.db-wal $DIR/madeira.db-shm; cp /data/local/tmp/demo.db $DIR/madeira.db; chown $owner:$owner $DIR/madeira.db; chmod 600 $DIR/madeira.db; restorecon $DIR/madeira.db"
  A shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  sleep "${WAIT:-40}"   # the app matches the week's fixes on launch
  if A shell 'uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; cat /sdcard/ui.xml' | grep -q 'text="Wait"'; then
    A shell input tap 540 1320; sleep 20
  fi
  A exec-out screencap -p > "$PNG/day$k.png"
  echo "$PNG/day$k.png"
done
