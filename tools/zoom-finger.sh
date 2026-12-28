# The zoom test with every fake touch logged, to tell a stutter in the app from
# one in the test (T-384). Runs ON the phone; the strokes must be there already
# (`measure-map-zoom.sh` pushes them).
#
#     adb push tools/zoom-finger.sh /data/local/tmp/ && adb shell sh /data/local/tmp/zoom-finger.sh warm none 0
#     adb pull /data/local/tmp/t384f <dir> && python tools/zoom-finger.py <dir>
#
# fresh restarts the app first (sparingly on the P30), warm does not. The second
# word freezes the finger or the app for 0.2 s during the stroke named third: a
# frozen finger keeps its frames and ends late, a frozen app loses frames and
# ends on time. Freezing the app needs a debuggable build.
P=com.proa.madeira; O=/data/local/tmp/t384f; rm -rf $O; mkdir $O
input keyevent WAKEUP; sleep 1
if [ $1 = fresh ]; then am force-stop $P; sleep 2; am start -n $P/.MainActivity >/dev/null; sleep 13
input swipe 640 1530 640 1100 1500; sleep 2; for t in 1 2; do input tap 640 1100 & sleep 0.08; input tap 640 1100; sleep 1.5; done; fi
case "$(dumpsys window | grep mCurrentFocus)" in *$P*) ;; *) echo NOT IN FRONT; exit;; esac
L=$(dumpsys SurfaceFlinger --list | grep "^$P/" | head -1); dumpsys SurfaceFlinger --latency-clear "$L" >/dev/null
( while [ ! -f $O/stop ]; do dumpsys SurfaceFlinger --latency "$L"; sleep 0.5; done > $O/frames ) &
for i in 1 2 3 4 5 6; do
log -t fingermark "$EPOCHREALTIME"
monkey -v -v -f /data/local/tmp/zoom-stroke-$i.txt 1 2>&1 | while read l; do echo "$EPOCHREALTIME $i $l"; done >> $O/touch &
if [ $2 != none ] && [ $i = $3 ]; then sleep 0.75
 if [ $2 = finger ]; then X=$(pgrep -f com.android.commands.monkey | head -1); echo "$EPOCHREALTIME freeze finger $X" >> $O/fz; kill -STOP $X; sleep 0.2; kill -CONT $X
 else X=$(pidof $P); echo "$EPOCHREALTIME freeze app $X" >> $O/fz; run-as $P sh -c "kill -STOP $X; sleep 0.2; kill -CONT $X"; fi; echo "$EPOCHREALTIME end" >> $O/fz; fi
wait %2 2>/dev/null; while pgrep -f commands.monkey >/dev/null; do sleep 0.05; done; sleep 0.8; done
sleep 0.6; touch $O/stop; sleep 0.7
logcat -d -v monotonic -s fingermark:I | grep fingermark > $O/marks
