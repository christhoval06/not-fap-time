#!/usr/bin/env python3
"""Synthesizes the app's short UI sounds as 16-bit mono WAVs (no third-party deps).

Writes the same files to every place the platforms load them from:
  android/app/src/main/res/raw/<name>.wav   (SoundPool + notification channel)
  ios/NotFapTime/Sounds/<name>.wav          (AudioServices + UNNotificationSound)

Run from mobile/: python3 scripts/generate-sounds.py
"""
import math
import os
import struct
import wave

RATE = 44100


def note(freq, start, length, gain, decay):
    """A bell-ish tone: fundamental + soft overtones, quick attack, exponential decay."""
    return (freq, start, length, gain, decay)


def render(notes, total, master=0.8):
    n = int(total * RATE)
    buf = [0.0] * n
    for freq, start, length, gain, decay in notes:
        s0 = int(start * RATE)
        for i in range(int(length * RATE)):
            idx = s0 + i
            if idx >= n:
                break
            t = i / RATE
            attack = min(1.0, t / 0.006)
            env = attack * math.exp(-t * decay)
            v = (
                math.sin(2 * math.pi * freq * t)
                + 0.35 * math.sin(2 * math.pi * freq * 2 * t)
                + 0.12 * math.sin(2 * math.pi * freq * 3 * t)
            )
            buf[idx] += gain * env * v
    peak = max(abs(x) for x in buf) or 1.0
    # Short fade-out so the file never ends on a click.
    fade = int(0.02 * RATE)
    for i in range(fade):
        buf[n - 1 - i] *= i / fade
    return [int(32767 * master * x / peak) for x in buf]


SOUNDS = {
    # Bright two-note rise: a small reward for logging the day.
    "check_in": (
        [note(659.25, 0.0, 0.5, 1.0, 7.0), note(987.77, 0.09, 0.6, 0.9, 6.0)],
        0.7,
        0.75,
    ),
    # Soft, warm, falling pair: acknowledges the slip without sounding like an alarm.
    "slip": (
        [note(392.0, 0.0, 0.5, 1.0, 6.0), note(329.63, 0.14, 0.55, 0.8, 5.5)],
        0.7,
        0.55,
    ),
    # Gentle three-note chime for the daily reminder notification.
    "reminder": (
        [
            note(783.99, 0.0, 0.6, 0.9, 5.0),
            note(1046.5, 0.16, 0.6, 0.8, 5.0),
            note(1318.5, 0.32, 0.9, 0.7, 4.0),
        ],
        1.3,
        0.8,
    ),
}

HERE = os.path.dirname(os.path.abspath(__file__))
TARGETS = [
    os.path.join(HERE, "..", "android", "app", "src", "main", "res", "raw"),
    os.path.join(HERE, "..", "ios", "NotFapTime", "Sounds"),
]

for target in TARGETS:
    os.makedirs(target, exist_ok=True)
    for name, (notes, total, master) in SOUNDS.items():
        samples = render(notes, total, master)
        with wave.open(os.path.join(target, f"{name}.wav"), "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(RATE)
            w.writeframes(struct.pack(f"<{len(samples)}h", *samples))
        print("wrote", os.path.relpath(os.path.join(target, f"{name}.wav")))
