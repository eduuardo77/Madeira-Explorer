"""The Christmas videos' music: carols in the public domain, and one phrase of our own, on a music box.

    python tools/make-carols.py     -> marketing/media/audio/<name>.wav

Original audio, made here from the notes below, so Instagram's music rule (BRAND.md §8) holds and nothing
is licensed. Adeste Fideles (18th century), Stille Nacht (Gruber, 1818), Deck the Halls (Welsh, 16th century).
"""
import pathlib
import wave

import numpy as np

SR = 48000
OUT = pathlib.Path(__file__).resolve().parent.parent / 'marketing' / 'media' / 'audio'
RNG = np.random.default_rng(23)


def note(midi, dur, box=True):
    """One note: a struck comb tooth (box) or a soft low string under it."""
    f = 440 * 2 ** ((midi - 69) / 12)
    n = int(SR * dur)
    t = np.arange(n) / SR
    if box:
        parts = [(1, 1.0, 1.5), (2, 0.42, 2.6), (3.01, 0.16, 4.5), (5.4, 0.10, 9.0), (8.9, 0.035, 16.0)]
        attack = 0.003
    else:
        parts = [(1, 1.0, 0.9), (2, 0.35, 1.5), (3, 0.12, 2.4)]
        attack = 0.05
    y = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-d * t) for k, a, d in parts if f * k < SR / 2.5)
    y *= np.minimum(1, t / attack)
    tail = min(n, int(0.05 * SR))
    y[-tail:] *= np.linspace(1, 0, tail)
    return y


def room(x, seconds=1.8, wet=0.22):
    """A small stone room: the dry sound through a fading noise tail, a different one in each ear."""
    n = int(SR * seconds)
    size = 2 ** int(np.ceil(np.log2(len(x) + n)))
    ears = []
    for _ in range(2):
        ir = RNG.standard_normal(n) * np.exp(-np.arange(n) / SR * 4.2)
        ir = np.convolve(ir, np.ones(12) / 12, 'same')
        ir /= np.sqrt(np.sum(ir ** 2))
        ears.append(x + wet * np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[:len(x)])
    return np.stack(ears, 1)


def play(name, beat, tune, chords, seconds):
    """tune: (midi or None, beats). chords: ([midi, ...], beats), rolled gently under it."""
    y = np.zeros(int(SR * (seconds + 4)))

    def put(sig, at, gain):
        i = int(at * SR)
        sig = sig[:max(0, len(y) - i)]
        y[i:i + len(sig)] += gain * sig

    at = 0.0
    for midi, beats in tune:
        if midi is not None:
            put(note(midi + 12, 2.6), at, 0.30)
            put(note(midi, 2.6), at, 0.10)
        at += beats * beat
    at = 0.0
    for midis, beats in chords:
        for k, m in enumerate(midis):
            put(note(m, beats * beat + 0.9, box=False), at, 0.13 if k == 0 else 0.07)
            if k and beats >= 3:
                put(note(m + 12, 1.8), at + k * beat, 0.055)
        at += beats * beat
    y = room(y)[:int(SR * seconds)]
    fade = int(SR * 0.6)
    y[-fade:] *= np.linspace(1, 0, fade)[:, None]
    y *= 0.7 / np.abs(y).max()
    OUT.mkdir(parents=True, exist_ok=True)
    with wave.open(str(OUT / f'{name}.wav'), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((y * 32767).astype('<i2').tobytes())
    print(name, f'{seconds} s, the tune ends at {sum(b for _, b in tune) * beat:.1f} s')


# G major. O come, all ye faithful, joyful and triumphant; o come ye, o come ye to Bethlehem.
play('adeste-fideles', 0.355,
     [(67, 1), (67, 2), (62, 1), (67, 1), (69, 2), (62, 2), (71, 1), (69, 1), (71, 1), (72, 1), (71, 2), (69, 1), (67, 1),
      (67, 2), (66, 1), (64, 1), (66, 1), (67, 1), (69, 1), (71, 1), (66, 2), (64, 1.5), (62, .5), (62, 3)],
     [([], 1), ([43, 59, 62], 4), ([50, 57, 62], 4), ([43, 59, 62], 4), ([43, 59, 62], 2), ([50, 57, 62], 2),
      ([52, 59, 64], 2), ([48, 60, 64], 2), ([50, 57, 62], 4), ([45, 57, 61], 4), ([50, 57, 62], 4)], 12.0)

# C major, three in a bar. Silent night, holy night, all is calm, all is bright.
play('noite-feliz', 0.5,
     [(67, 1.5), (69, .5), (67, 1), (64, 3), (67, 1.5), (69, .5), (67, 1), (64, 3),
      (74, 2), (74, 1), (71, 3), (72, 2), (72, 1), (67, 3)],
     [([48, 55, 64], 3), ([48, 55, 64], 3), ([48, 55, 64], 3), ([48, 55, 64], 3),
      ([43, 59, 65], 3), ([43, 59, 65], 3), ([48, 55, 64], 3), ([48, 55, 64], 3)], 12.5)

# F major. Deck the halls, twice through its first line.
DECK = [(72, 1.5), (70, .5), (69, 1), (67, 1), (65, 1), (67, 1), (69, 1), (65, 1),
        (67, .5), (69, .5), (70, .5), (67, .5), (69, 1.5), (67, .5), (65, 1), (64, 1), (65, 2)]
play('deck-the-halls', 0.36, DECK + DECK,
     [([41, 57, 60], 4), ([41, 57, 60], 4), ([48, 58, 64], 2), ([41, 57, 60], 2), ([48, 58, 64], 2), ([41, 57, 60], 2)] * 2, 12.2)

# Ours. D major, four bars that climb and come home, twice.
OWN = [(62, .5), (66, .5), (69, .5), (74, 1.5), (73, .5), (69, .5), (71, 1), (69, .5), (66, .5), (67, 2),
       (64, .5), (67, .5), (71, .5), (76, 1.5), (74, .5), (73, .5), (74, 3), (None, 1)]
play('volta-a-ilha', 0.40, OWN + OWN,
     [([50, 57, 66], 4), ([47, 59, 62], 2), ([43, 59, 62], 2), ([45, 57, 64], 4), ([50, 57, 66], 4)] * 2, 13.8)
