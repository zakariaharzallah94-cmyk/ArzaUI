"""Effets sonores du court-métrage « Coûts irrécupérables » (public/sfx/*.wav), par synthèse, déterministe.

Chaque son est un fichier séparé, placé dans la timeline par une <Sequence> de Composition.tsx :
shutter (obturateur du flash), subdrop (basse sourde), wind (vent de nuit dans le parc), hum (moteur de l'escalator
et claquement régulier des marches), step (pas sur une marche en métal), heartbeat (cœur qui s'accélère),
ding (la sortie s'allume), paper (le ticket qui tombe), whoosh, breath (souffle relâché), warm (ambiance chaude
de la sortie), pad (nappe qui monte).
"""
import json
import os
import wave

import numpy as np

SR = 48000
FPS = 30
V = json.load(open("src/voice.json"))
S = V["sentences"]
DUR = V["duration"] / FPS
rng = np.random.default_rng(11)
os.makedirs("public/sfx", exist_ok=True)


def seg(d):
    return np.arange(int(d * SR)) / SR


def lowpass(x, k):
    c = np.cumsum(np.insert(x, 0, 0.0))
    y = (c[k:] - c[:-k]) / k
    return np.pad(y, (k // 2, len(x) - len(y) - k // 2))


def noise(n):
    return rng.normal(size=n)


def env(x, a, d):
    return np.minimum(x / max(a, 1e-4), 1) * np.exp(-x * d)


def save(name, y, peak=0.9):
    y = np.asarray(y, dtype=np.float64)
    m = np.max(np.abs(y)) or 1
    y = y / m * peak
    with wave.open(f"public/sfx/{name}.wav", "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
    print("ok", name, f"{len(y) / SR:.2f} s")


def place(buf, s, at):
    i = int(at * SR)
    j = min(i + len(s), len(buf))
    if 0 <= i < len(buf):
        buf[i:j] += s[: j - i]



# Obturateur d'appareil photo : deux claquements secs + souffle bref.
x = seg(0.35)
sh = np.zeros_like(x)
for at, a in [(0.0, 1.0), (0.085, 0.7)]:
    xx = seg(0.06)
    place(sh, (noise(xx.size) - lowpass(noise(xx.size), 3)) * env(xx, 0.0005, 90) * a + np.sin(2 * np.pi * 2400 * xx) * env(xx, 0.0005, 120) * 0.4 * a, at)
save("shutter", sh)

# Basse sourde qui tombe (60 -> 28 Hz).
x = seg(2.6)
f = 28 + 34 * np.exp(-x * 2.2)
save("subdrop", np.sin(2 * np.pi * np.cumsum(f) / SR) * env(x, 0.01, 1.3) + 0.25 * np.sin(4 * np.pi * np.cumsum(f) / SR) * env(x, 0.01, 2))

# Vent de nuit dans le parc abandonné (toute la durée) : souffle qui ondule + grincement lointain.
x = seg(DUR)
w = lowpass(noise(x.size), 140) * 3 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.09 * x) * np.sin(2 * np.pi * 0.23 * x + 1))
for at in (3.0, 11.0, 18.5):
    xx = seg(1.4)
    place(w, np.sin(2 * np.pi * np.cumsum(420 + 60 * np.sin(2 * np.pi * 1.3 * xx)) / SR) * np.sin(np.pi * xx / 1.4) ** 2 * 0.05, at)
save("wind", w, 0.5)

# Moteur de l'escalator : ronronnement grave + claquement régulier des marches.
x = seg(DUR)
hm = 0.5 * np.sin(2 * np.pi * 48 * x) + 0.25 * np.sin(2 * np.pi * 96 * x + 0.4) + lowpass(noise(x.size), 60) * 1.5
at = 0.0
while at < DUR:
    xx = seg(0.09)
    place(hm, ((noise(xx.size) - lowpass(noise(xx.size), 3)) * env(xx, 0.0005, 70) * 0.5 + np.sin(2 * np.pi * 640 * xx) * env(xx, 0.0005, 50) * 0.25), at)
    at += 0.92
save("hum", hm, 0.5)

# Un pas sur une marche en métal.
x = seg(0.22)
save("step", np.sin(2 * np.pi * 110 * x) * env(x, 0.001, 30) + (noise(x.size) - lowpass(noise(x.size), 4)) * env(x, 0.0005, 60) * 0.6 + np.sin(2 * np.pi * 1700 * x) * env(x, 0.0005, 80) * 0.2)

# Cœur qui s'accélère (phrases 4 à 6).
d2 = (S["c7"]["from"] - S["c4"]["from"]) / FPS
x = seg(d2)
hb = np.zeros_like(x)
at, step = 0.0, 0.9
while at < d2 - 0.75:
    for off, fr, a in [(0, 54, 1.0), (0.14, 46, 0.65)]:
        xx = seg(0.32)
        place(hb, np.sin(2 * np.pi * (fr + 25 * np.exp(-xx * 30)) * xx) * env(xx, 0.004, 13) * a, at + off)
    at += step
    step = max(0.42, step * 0.93)
save("heartbeat", hb)

# « Ding » clair : la sortie s'allume.
x = seg(2.2)
save("ding", sum(a * np.sin(2 * np.pi * fr * x) * env(x, 0.002, dk) for fr, a, dk in [(1318.5, 1.0, 1.6), (2637, 0.35, 2.8), (3955, 0.12, 4.0), (659.3, 0.25, 1.2)]), 0.7)

# Le ticket tombe : froissement léger qui tourbillonne.
x = seg(0.9)
save("paper", (noise(x.size) - lowpass(noise(x.size), 6)) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 7 * x))) * np.sin(np.pi * x / 0.9) ** 2, 0.5)

# Whoosh.
x = seg(1.0)
save("whoosh", lowpass(noise(x.size), 5) * np.sin(np.pi * np.clip(x / 0.9, 0, 1)) ** 2 + lowpass(noise(x.size), 18) * np.sin(np.pi * np.clip(x / 0.9, 0, 1)) ** 4 * 2)

# Souffle relâché (expiration).
x = seg(1.6)
save("breath", lowpass(noise(x.size), 12) * np.sin(np.pi * x / 1.6) ** 2 * (1 - 0.3 * x / 1.6), 0.7)

# Ambiance chaude de la sortie et nappe musicale (accord majeur) qui monte.
d4 = DUR - S["c7"]["from"] / FPS + 0.5
x = seg(d4)
save("warm", lowpass(noise(x.size), 80) * 2 * np.minimum(x / 1.5, 1), 0.35)
pad = sum(a * np.sin(2 * np.pi * fr * x + p) for fr, a, p in [(130.8, 1, 0.1), (164.8, 0.8, 0.7), (196, 0.7, 1.9), (261.6, 0.5, 0.4), (329.6, 0.3, 1.1)])
pad *= (0.85 + 0.15 * np.sin(2 * np.pi * 0.25 * x)) * np.clip(x / (d4 * 0.6), 0, 1) ** 1.5
save("pad", pad, 0.6)
