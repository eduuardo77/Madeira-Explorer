"""A repeatable pinch for the P30's touchscreen (T-278).

    python -I tools/make-pinch.py <out_dir>

`adb shell input` has no pinch. This writes one file per touch frame of raw
`input_event` structs (arm64: 16-byte timeval, u16 type, u16 code, s32 value;
the kernel ignores the time on write) for /dev/input/event4, the P30's
"input_mt_wrapper", which speaks multi-touch protocol A (no slots).
`measure-map-pinch.sh` pushes them and plays them back, one `cat` per frame.

Two fingers on a vertical line through the map's middle spread from 200 to
800 px apart and close again, three times, 40 frames each way.
"""
import os
import struct
import sys

EV_SYN, EV_KEY, EV_ABS = 0, 1, 3
SYN_REPORT, SYN_MT_REPORT = 0, 2
BTN_TOUCH = 0x14A
MT_X, MT_Y, MT_ID, MT_PRESSURE, MT_MAJOR = 0x35, 0x36, 0x39, 0x3A, 0x30

CX, CY = 540, 1000
STEPS = 40
NEAR, FAR = 200, 800


def ev(kind, code, value):
    return struct.pack('<qqHHi', 0, 0, kind, code, value)


def frame(gap, first):
    out = b''
    for finger, sign in ((0, -1), (1, 1)):
        out += ev(EV_ABS, MT_ID, finger)
        out += ev(EV_ABS, MT_X, CX)
        out += ev(EV_ABS, MT_Y, CY + sign * gap // 2)
        out += ev(EV_ABS, MT_PRESSURE, 50)
        out += ev(EV_ABS, MT_MAJOR, 1)
        out += ev(EV_SYN, SYN_MT_REPORT, 0)
    if first:
        out += ev(EV_KEY, BTN_TOUCH, 1)
    return out + ev(EV_SYN, SYN_REPORT, 0)


def release():
    return ev(EV_SYN, SYN_MT_REPORT, 0) + ev(EV_KEY, BTN_TOUCH, 0) + ev(EV_SYN, SYN_REPORT, 0)


def main(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    for name in os.listdir(out_dir):
        os.remove(os.path.join(out_dir, name))
    n = 0

    def write(data):
        nonlocal n
        with open(os.path.join(out_dir, f'{n:04d}'), 'wb') as f:
            f.write(data)
        n += 1

    for _ in range(3):
        for direction in (1, -1):
            for i in range(STEPS + 1):
                t = i / STEPS
                gap = NEAR + (FAR - NEAR) * (t if direction == 1 else 1 - t)
                write(frame(int(gap), i == 0))
            write(release())
    print(f'{n} frames in {out_dir}')


if __name__ == '__main__':
    main(sys.argv[1])
