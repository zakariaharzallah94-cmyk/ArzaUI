"""Bande-son de « L'effet de halo » (style studio premium) : musique légère + effets, par synthèse, déterministe.

public/sfx/*.wav, placés par des <Sequence> dans Composition.tsx :
music (pop douce à 100 BPM, accords Cmaj7 / Am7 / Fmaj7 / G6, arpège pincé, pad, petit kick, shaker),
pop (carte qui apparaît), blip (bulle), ding (coche dorée), shimmer (auréole / tout devient doré),
sparkle (éclat du sourire), uhoh (le doute), lift (l'auréole s'envole), whoosh (coupe), click + success (abonnement).
"""
import json
import os
import wave

import numpy as np

SR = 48000
FPS = 30
V = json.load(open("src/voice.json"))
DUR = V["duration"] / FPS
rng = np.random.default_rng(5)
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


def place(buf, s, at, g=1.0):
    i = int(at * SR)
    j = min(i + len(s), len(buf))
    if 0 <= i < len(buf):
        buf[i:j] += s[: j - i] * g


def note(f0, d, decay=6.0, bright=0.35):
    """Note pincée (corde / marimba douce) : fondamentale + harmoniques qui s'éteignent vite."""
    x = seg(d)
    y = np.sin(2 * np.pi * f0 * x) + bright * np.sin(2 * np.pi * 2 * f0 * x) * np.exp(-x * 8) + 0.12 * np.sin(2 * np.pi * 3 * f0 * x) * np.exp(-x * 14)
    return y * env(x, 0.004, decay)


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


# ------------------------------------------------------------------ musique
BPM = 100
beat = 60 / BPM
bar = 4 * beat
CHORDS = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 64]]  # Cmaj7 Am7 Fmaj7 G6
x = seg(DUR + 1)
music = np.zeros(len(x))
t = 0.0
k = 0
while t < DUR + 1:
    ch = CHORDS[k % 4]
    # pad doux (accord tenu, attaque lente)
    xx = seg(bar)
    pad = sum(np.sin(2 * np.pi * hz(m) * xx + i) for i, m in enumerate(ch)) * np.minimum(xx / 0.4, 1) * np.minimum((bar - xx) / 0.3, 1)
    place(music, lowpass(pad, 6) * 0.05, t)
    # basse
    place(music, note(hz(ch[0] - 24), beat * 1.8, 2.5, 0.1) * 0.22, t)
    place(music, note(hz(ch[0] - 24), beat * 1.8, 2.5, 0.1) * 0.16, t + 2 * beat)
    # arpège pincé en croches
    arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[2] + 12, ch[1] + 12, ch[3] + 12, ch[2] + 12]
    for i, m in enumerate(arp):
        place(music, note(hz(m), 0.5, 7, 0.45) * (0.075 if i % 2 == 0 else 0.055), t + i * beat / 2)
    # petit kick + shaker
    for b in range(4):
        xx = seg(0.25)
        if b in (0, 2):
            place(music, np.sin(2 * np.pi * (45 + 60 * np.exp(-xx * 35)) * xx) * env(xx, 0.002, 14) * 0.3, t + b * beat)
        for h in (0, 0.5):
            xx = seg(0.06)
            place(music, (noise(xx.size) - lowpass(noise(xx.size), 2)) * env(xx, 0.001, 70) * (0.035 if h else 0.02), t + (b + h) * beat)
    t += bar
    k += 1
music *= np.minimum(x / 0.6, 1)
save("music", music[: int(DUR * SR)], 0.8)

# ------------------------------------------------------------------ effets
x = seg(0.25)
save("pop", np.sin(2 * np.pi * np.cumsum(500 + 900 * np.exp(-x * 40)) / SR) * env(x, 0.002, 22))
x = seg(0.18)
save("blip", np.sin(2 * np.pi * np.cumsum(700 + 500 * (1 - np.exp(-x * 30))) / SR) * env(x, 0.002, 25))
x = seg(1.6)
save("ding", sum(a * np.sin(2 * np.pi * f * x) * env(x, 0.002, d) for f, a, d in [(1760, 1.0, 3.2), (2637, 0.5, 4.5), (3520, 0.25, 6), (880, 0.3, 2.5)]), 0.7)
# Scintillement doré : arpège montant très rapide + poussière aiguë
sh = np.zeros(int(1.8 * SR))
for i, m in enumerate([72, 76, 79, 83, 84, 88, 91, 95, 96]):
    place(sh, note(hz(m), 1.0, 5, 0.3), i * 0.045, 0.5)
xx = seg(1.8)
sh += (noise(xx.size) - lowpass(noise(xx.size), 2)) * np.exp(-xx * 3) * 0.06 * (np.sin(2 * np.pi * 22 * xx) > 0.6)
save("shimmer", sh, 0.75)
sp = np.zeros(int(0.8 * SR))
for i, m in enumerate([96, 100, 103]):
    place(sp, note(hz(m), 0.5, 9, 0.2), i * 0.06, 0.6)
save("sparkle", sp, 0.6)
uh = np.zeros(int(0.9 * SR))
place(uh, note(hz(67), 0.5, 6, 0.6), 0.0)
place(uh, note(hz(62), 0.6, 5, 0.6), 0.2)
save("uhoh", uh, 0.7)
x = seg(1.2)
lift = lowpass(noise(x.size), 4) * np.sin(np.pi * x / 1.2) ** 2 * 0.6 + np.sin(2 * np.pi * np.cumsum(600 + 900 * x) / SR) * np.sin(np.pi * x / 1.2) ** 2 * 0.25
save("lift", lift, 0.7)
x = seg(0.9)
save("whoosh", lowpass(noise(x.size), 6) * np.sin(np.pi * np.clip(x / 0.8, 0, 1)) ** 2)
x = seg(0.12)
save("click", (noise(x.size) - lowpass(noise(x.size), 2)) * env(x, 0.0005, 90) * 0.6 + np.sin(2 * np.pi * 1900 * x) * env(x, 0.0005, 60) * 0.5)
su = np.zeros(int(1.4 * SR))
place(su, note(hz(84), 1.0, 4, 0.3), 0)
place(su, note(hz(91), 1.2, 3.5, 0.3), 0.11)
save("success", su, 0.7)
