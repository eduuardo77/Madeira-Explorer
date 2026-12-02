"""Two-finger gestures for the emulator's touchscreen, for screen recordings (2 Dec 2026).

    python -I tools/emu-gestures.py <out_dir> pinch <cx> <cy> <from_px> <to_px> <frames>
    python -I tools/emu-gestures.py <out_dir> drag <x0> <y0> <x1> <y1> <frames>

`adb shell input` has no pinch, and its swipe starts and stops abruptly. This writes one file
per touch frame of raw `input_event` structs (x86_64: 16 byte timeval, u16 type, u16 code, s32
value; the kernel ignores the time on write) for the emulator's "virtio_input_multi_touch_1",
which speaks multi-touch protocol B (slots) on a 0..32767 range. `tools/record-demo-reel.sh`
pushes them and plays them back, one `cat` per frame, about 60 a second.

The P30 has its own, protocol A version: tools/make-pinch.py.
"""
import math
import os
import struct
import sys

EV_SYN, EV_KEY, EV_ABS = 0, 1, 3
SYN_REPORT = 0
BTN_TOUCH = 0x14A
MT_SLOT, MT_X, MT_Y, MT_ID, MT_PRESSURE = 0x2F, 0x35, 0x36, 0x39, 0x3A
W, H, MAX = 1080, 2340, 32767


def ev(kind, code, value):
    return struct.pack('<qqHHi', 0, 0, kind, code, value)


def sx(x):
    return round(x * MAX / W)


def sy(y):
    return round(y * MAX / H)


def ease(t):
    return 0.5 - 0.5 * math.cos(math.pi * t)


def frames_for(fingers_by_frame):
    """fingers_by_frame: a list of [(x, y), ...] per frame, same finger count throughout.
    Fingers land one frame apart, as a hand does: two landing in one report did not zoom."""
    out = []
    n = len(fingers_by_frame[0])

    def down(i, x, y):
        return (ev(EV_ABS, MT_SLOT, i) + ev(EV_ABS, MT_ID, 100 + i) + ev(EV_ABS, MT_PRESSURE, 60)
                + ev(EV_ABS, MT_X, sx(x)) + ev(EV_ABS, MT_Y, sy(y)))

    x, y = fingers_by_frame[0][0]
    out.append(down(0, x, y) + ev(EV_KEY, BTN_TOUCH, 1) + ev(EV_SYN, SYN_REPORT, 0))
    for i in range(1, n):
        x, y = fingers_by_frame[0][i]
        out.append(down(i, x, y) + ev(EV_SYN, SYN_REPORT, 0))
    for fingers in fingers_by_frame[1:]:
        out.append(b''.join(ev(EV_ABS, MT_SLOT, i) + ev(EV_ABS, MT_X, sx(x)) + ev(EV_ABS, MT_Y, sy(y))
                            for i, (x, y) in enumerate(fingers)) + ev(EV_SYN, SYN_REPORT, 0))
    for i in range(n - 1, -1, -1):
        out.append(ev(EV_ABS, MT_SLOT, i) + ev(EV_ABS, MT_ID, -1) + (ev(EV_KEY, BTN_TOUCH, 0) if i == 0 else b'') + ev(EV_SYN, SYN_REPORT, 0))
    return out


def main():
    out_dir, kind, *nums = sys.argv[1:]
    a = [float(v) for v in nums]
    steps = int(a[-1])
    if kind == 'pinch':
        cx, cy, d0, d1 = a[:4]
        frames = []
        for k in range(steps + 1):
            d = d0 + (d1 - d0) * ease(k / steps)
            frames.append([(cx - d / 2 * 0.6, cy - d / 2 * 0.8), (cx + d / 2 * 0.6, cy + d / 2 * 0.8)])
    elif kind == 'drag':
        x0, y0, x1, y1 = a[:4]
        frames = [[(x0 + (x1 - x0) * ease(k / steps), y0 + (y1 - y0) * ease(k / steps))] for k in range(steps + 1)]
    else:
        raise SystemExit(f'unknown gesture {kind}')
    os.makedirs(out_dir, exist_ok=True)
    for i, frame in enumerate(frames_for(frames)):
        with open(os.path.join(out_dir, f'{i:03d}.bin'), 'wb') as f:
            f.write(frame)
    print(f'{out_dir}: {len(frames) + 1} frames')


if __name__ == '__main__':
    main()
