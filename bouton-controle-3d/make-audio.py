"""Effets sonores du court-métrage « Ton cerveau te ment » (public/sfx/*.wav), par synthèse, déterministe.

Chaque son est un fichier séparé, placé dans la timeline par une <Sequence> de Composition.tsx :
shutter (obturateur), subdrop (basse sourde), rain (pluie légère), room (ambiance de pièce),
heartbeat (cœur qui s'accélère, durée du plan 2), click (clic métallique), ui (bips d'interface),
whoosh (dézoom), breath (souffle relâché), drop (le bouton tombe), morning (matin calme), pad (nappe qui monte).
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

# Pluie légère (toute la durée) : bruit filtré + gouttes.
x = seg(DUR)
r = (lowpass(noise(x.size), 4) - lowpass(noise(x.size), 60)) * 0.6
for k in range(int(DUR * 22)):
    at = rng.uniform(0, DUR)
    xx = seg(0.03)
    place(r, np.sin(2 * np.pi * rng.uniform(1800, 4200) * xx) * env(xx, 0.0003, 200) * rng.uniform(0.05, 0.25), at)
save("rain", r * (0.9 + 0.1 * np.sin(2 * np.pi * 0.13 * x)), 0.7)

# Ambiance de pièce : souffle grave + léger bourdonnement.
x = seg(DUR)
save("room", lowpass(noise(x.size), 220) * 3 + 0.08 * np.sin(2 * np.pi * 50 * x) + 0.04 * np.sin(2 * np.pi * 100 * x), 0.5)

# Cœur qui s'accélère pendant le plan 2.
d2 = (S["c6"]["from"] - S["c4"]["from"]) / FPS + 0.3
x = seg(d2)
hb = np.zeros_like(x)
at, step = 0.0, 0.95
while at < d2:
    for off, fr, a in [(0, 54, 1.0), (0.14, 46, 0.65)]:
        xx = seg(0.32)
        place(hb, np.sin(2 * np.pi * (fr + 25 * np.exp(-xx * 30)) * xx) * env(xx, 0.004, 13) * a, at + off)
    at += step
    step = max(0.42, step * 0.93)
save("heartbeat", hb)

# Clic métallique.
x = seg(0.2)
save("click", (noise(x.size) - lowpass(noise(x.size), 2)) * env(x, 0.0003, 160) * 0.8 + np.sin(2 * np.pi * 3100 * x) * env(x, 0.0003, 60) * 0.5 + np.sin(2 * np.pi * 820 * x) * env(x, 0.0005, 45) * 0.35)

# Bips d'interface rouge (discrets).
x = seg(0.6)
ui = np.zeros_like(x)
for k in range(3):
    xx = seg(0.07)
    place(ui, np.sign(np.sin(2 * np.pi * 1320 * xx)) * env(xx, 0.002, 30) * 0.5, k * 0.16)
save("ui", ui, 0.6)

# Whoosh du dézoom.
x = seg(1.0)
save("whoosh", lowpass(noise(x.size), 5) * np.sin(np.pi * np.clip(x / 0.9, 0, 1)) ** 2 + lowpass(noise(x.size), 18) * np.sin(np.pi * np.clip(x / 0.9, 0, 1)) ** 4 * 2)

# Souffle relâché (expiration).
x = seg(1.6)
save("breath", lowpass(noise(x.size), 12) * np.sin(np.pi * x / 1.6) ** 2 * (1 - 0.3 * x / 1.6), 0.7)

# Le bouton tombe : choc métallique + rebonds.
x = seg(1.2)
dr = np.zeros_like(x)
for at, a in [(0.0, 1.0), (0.22, 0.4), (0.36, 0.15)]:
    xx = seg(0.5)
    place(dr, (np.sin(2 * np.pi * 95 * xx) * env(xx, 0.001, 18) + 0.5 * np.sin(2 * np.pi * 1450 * xx) * env(xx, 0.001, 22) + 0.3 * np.sin(2 * np.pi * 2330 * xx) * env(xx, 0.001, 30)) * a, at)
save("drop", dr)

# Matin calme : souffle doux de ville lointaine.
d4 = DUR - S["c9"]["from"] / FPS + 0.5
x = seg(d4)
save("morning", lowpass(noise(x.size), 80) * 2 * np.minimum(x / 1.5, 1), 0.35)

# Nappe musicale qui monte doucement (accord majeur, chaud).
x = seg(d4)
pad = sum(a * np.sin(2 * np.pi * fr * x + p) for fr, a, p in [(130.8, 1, 0.1), (164.8, 0.8, 0.7), (196, 0.7, 1.9), (261.6, 0.5, 0.4), (329.6, 0.3, 1.1)])
pad *= (0.85 + 0.15 * np.sin(2 * np.pi * 0.25 * x)) * np.clip(x / (d4 * 0.75), 0, 1) ** 1.5
save("pad", pad, 0.6)
