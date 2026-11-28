"""Bande-son de « L'effet Dunning-Kruger » (public/sfx.wav), par synthèse, déterministe.

Instants calés sur src/voice.json : petite fanfare prétentieuse au sommet, la crête qui se dessine
(souffle qui monte), la glissade (sifflet qui descend), le choc dans la vallée, les petits oiseaux du
sonné, le « ? » de l'expert, les axes, « pop » des boutons, carillon de la bannière.
"""
import json
import wave

import numpy as np

SR = 48000
FPS = 30
V = json.load(open("src/voice.json"))
DUR = V["duration"] / FPS
N = int(SR * DUR)
ANCH = V["anchors"]
t = np.arange(N) / SR
rng = np.random.default_rng(3)


def f2s(anim_frame):
    return float(np.interp(anim_frame, [a[1] for a in ANCH], [a[0] for a in ANCH])) / FPS


def ramp(a, b):
    return np.clip((t - a) / max(b - a, 1e-6), 0, 1)


def lowpass(x, k):
    c = np.cumsum(np.insert(x, 0, 0.0))
    y = (c[k:] - c[:-k]) / k
    return np.pad(y, (k // 2, len(x) - len(y) - k // 2))


def place(buf, s, at):
    i = int(at * SR)
    j = min(i + len(s), len(buf))
    if 0 <= i < len(buf):
        buf[i:j] += s[: j - i]


def seg(d):
    return np.arange(int(d * SR)) / SR


def bell(freq, amp, d=0.9, decay=5):
    x = seg(d)
    return (np.sin(2 * np.pi * freq * x) + 0.3 * np.sin(2 * np.pi * freq * 2.01 * x)) * np.exp(-x * decay) * np.minimum(x / 0.004, 1) * amp


def thump(freq, amp, d=0.3, decay=14):
    x = seg(d)
    return np.sin(2 * np.pi * (freq + 30 * np.exp(-x * 30)) * x) * np.exp(-x * decay) * np.minimum(x / 0.004, 1) * amp


def blip(freq, amp, d=0.14):
    x = seg(d)
    return np.sign(np.sin(2 * np.pi * freq * x)) * 0.5 * np.exp(-x * 20) * np.minimum(x / 0.003, 1) * amp


KEY = dict(draw=120, stupid=134, fall=206, land=244, valley=256, expert=262, axes=304, travel=356, getUp=452, buttons=486, banner=520)

dark = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(55, 1, 0.2), (58.3, 0.7, 1.3), (82.4, 0.4, 2.2)]) * ramp(0, 0.4)
calm = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(220, 1, 0.1), (277.2, 0.7, 0.7), (329.6, 0.6, 1.9)])
calm *= ramp(f2s(KEY["getUp"]), f2s(KEY["getUp"] + 40))
fx = np.zeros(N)
for k, fr in enumerate([523.3, 659.3, 784, 1046.5]):  # fanfare prétentieuse
    place(fx, bell(fr, 0.09, 0.8, 4), 0.1 + 0.09 * k)
a0, a1 = f2s(KEY["draw"]), f2s(KEY["draw"] + 50)  # la crête se dessine
x = seg(a1 - a0)
place(fx, lowpass(rng.normal(size=x.size), 10) * (x / (a1 - a0)) * np.sin(np.pi * x / (a1 - a0)) * 0.6, a0)
place(fx, bell(784, 0.12, 0.9, 4), f2s(KEY["stupid"]))
a0, a1 = f2s(KEY["fall"]), f2s(KEY["land"])  # la glissade : sifflet qui descend
x = seg(a1 - a0)
place(fx, np.sin(2 * np.pi * np.cumsum(1500 - 1100 * x / (a1 - a0)) / SR) * 0.2 * np.minimum(x / 0.05, 1), a0)
place(fx, thump(52, 1.6, 0.9, 6), a1)  # il tombe de haut
for k in range(6):  # sonné : petits gazouillis
    xx = seg(0.12)
    place(fx, np.sin(2 * np.pi * np.cumsum(2400 + 600 * np.sin(2 * np.pi * 18 * xx)) / SR) * np.exp(-xx * 14) * 0.08, a1 + 0.15 + 0.18 * k)
x = seg(0.2)  # le « ? » de l'expert
place(fx, np.sin(2 * np.pi * np.cumsum(300 + 500 * np.exp(-x * 25)) / SR) * np.exp(-x * 14) * 0.35, f2s(KEY["expert"] + 6))
x = seg(0.6)  # les axes
place(fx, lowpass(rng.normal(size=x.size), 6) * np.sin(np.pi * x / 0.6) ** 2 * 0.4, f2s(KEY["axes"]))
for k, fr in enumerate([KEY["buttons"], KEY["buttons"] + 8]):  # les boutons
    x = seg(0.18)
    place(fx, np.sin(2 * np.pi * (520 + k * 140) * x) * np.exp(-x * 22) * 0.6, f2s(fr))
for k, fr in enumerate([1046.5, 1318.5, 1568]):  # la bannière
    place(fx, bell(fr, 0.08, 0.7, 6), f2s(KEY["banner"]) + 0.06 * k)

mix = dark * 0.12 + calm * 0.03 + fx * 0.6
mix = np.tanh(mix * 1.2)
mix = mix / np.max(np.abs(mix)) * 0.85
mix *= 1 - ramp(DUR - 0.15, DUR)
with wave.open("public/sfx.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok public/sfx.wav")
