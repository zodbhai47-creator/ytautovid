"""Builds the tiny CC0 SFX pack shipped in public/sfx."""
from __future__ import annotations

import math
import random
import struct
import wave
from pathlib import Path

RATE = 48_000
OUT = Path(__file__).resolve().parents[1] / "public" / "sfx"
OUT.mkdir(parents=True, exist_ok=True)
random.seed(7)


def write(name: str, seconds: float, sample) -> None:
    count = int(seconds * RATE)
    frames = bytearray()
    for i in range(count):
        t = i / RATE
        left, right = sample(t, count)
        for value in (left, right):
            clipped = max(-1.0, min(1.0, value))
            frames += struct.pack("<h", int(clipped * 32767))
    with wave.open(str(OUT / name), "wb") as handle:
        handle.setnchannels(2)
        handle.setsampwidth(2)
        handle.setframerate(RATE)
        handle.writeframes(bytes(frames))


def whoosh(t: float, count: int):
    p = t / (count / RATE)
    env = math.sin(math.pi * min(1.0, p * 1.04)) ** 1.7
    noise = random.uniform(-1, 1) * (0.26 + 0.22 * math.sin(2 * math.pi * 2.1 * t))
    sweep = math.sin(2 * math.pi * (240 + 720 * p) * t) * 0.08
    value = (noise * 0.22 + sweep) * env
    return value * 0.9, value


def click(t: float, count: int):
    env = math.exp(-t * 90)
    impulse = random.uniform(-1, 1) * math.exp(-t * 130)
    tone = math.sin(2 * math.pi * 1450 * t)
    value = (impulse * 0.4 + tone * 0.2) * env
    return value, value * 0.92


def impact(t: float, count: int):
    env = math.exp(-t * 4.2)
    sub = math.sin(2 * math.pi * (72 - 30 * t) * t) * 0.7
    noise = random.uniform(-1, 1) * math.exp(-t * 22) * 0.2
    value = (sub * env + noise) * 0.9
    return value, value * 0.98


def riser(t: float, count: int):
    p = t / (count / RATE)
    env = math.sin(math.pi * p) ** 0.8
    tone = math.sin(2 * math.pi * (110 + 980 * p * p) * t) * (0.12 + 0.2 * p)
    noise = random.uniform(-1, 1) * (0.08 + 0.18 * p)
    value = (tone + noise) * env * 0.75
    return value, value * 0.94


write("soft-whoosh.wav", 0.9, whoosh)
write("click.wav", 0.45, click)
write("impact.wav", 1.4, impact)
write("riser.wav", 1.2, riser)
print("wrote", sorted(path.name for path in OUT.glob("*.wav")))
