"""Bande-son de « L'effet Mandela » (public/sfx.wav), par synthèse, déterministe.

Instants calés sur src/voice.json (frames d'animation converties en frames vidéo) :
- télé qui grésille (souffle blanc filtré, bourdonnement à 60 Hz) ;
- « pop » de chaque bulle ; choc (accord grave) quand la vraie réplique apparaît ; la bulle barrée ;
- le cerveau bogue : courtes coupures numériques propres, cliquetis de disque dur ;
- les fils se reconnectent (petites étincelles), accord qui se résout ;
- « pop » des boutons, carillon de la bannière.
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


KEY = dict(side=82, bubbleL=126, bubbleR=182, wrong=242, brain=304, rewire=372, stable=410, turn=452, buttons=486, banner=520)
GLITCHES = [(310, 322), (332, 338), (348, 360), (366, 371), (382, 386)]

tvmask = 1 - 0.75 * ramp(f2s(300), f2s(310)) * (1 - 0) - 0.15 * ramp(f2s(KEY["turn"]), f2s(KEY["turn"] + 20))
hiss = (rng.normal(size=N) - lowpass(rng.normal(size=N), 3)) * (0.85 + 0.15 * np.sin(2 * np.pi * 7 * t)) * tvmask * ramp(0, 0.1)
hum = (np.sin(2 * np.pi * 60 * t) + 0.5 * np.sin(2 * np.pi * 120 * t)) * tvmask
dark = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(55, 1, 0.2), (58.3, 0.7, 1.3), (82.4, 0.4, 2.2)]) * ramp(0, 0.4)
resolve = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(261.6, 1, 0.1), (329.6, 0.7, 0.7), (392, 0.6, 1.9), (523.3, 0.3, 0.4)])
resolve *= ramp(f2s(KEY["stable"]), f2s(KEY["stable"] + 30)) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.3 * t))

fx = np.zeros(N)
for k in (KEY["bubbleL"], KEY["bubbleR"]):  # « pop » des bulles
    x = seg(0.2)
    place(fx, np.sin(2 * np.pi * np.cumsum(260 + 420 * np.exp(-x * 30)) / SR) * np.exp(-x * 16) * 0.5, f2s(k))
x = seg(1.4)  # choc : la vraie réplique
place(fx, (np.sin(2 * np.pi * 55 * x) + 0.6 * np.sin(2 * np.pi * 82.4 * x) + 0.4 * np.sin(2 * np.pi * 116.5 * x)) * np.exp(-x * 2.2) * np.minimum(x / 0.01, 1) * 0.5, f2s(KEY["bubbleR"]) + 0.05)
x = seg(0.3)  # la bulle barrée
place(fx, np.sign(np.sin(2 * np.pi * 180 * x)) * np.exp(-x * 12) * 0.18, f2s(KEY["wrong"]))
place(fx, np.sign(np.sin(2 * np.pi * 140 * x)) * np.exp(-x * 12) * 0.18, f2s(KEY["wrong"]) + 0.12)
for i, (a0, a1) in enumerate(GLITCHES):  # le bug : coupures numériques propres
    s0, s1 = f2s(a0), f2s(a1)
    x = seg(s1 - s0)
    fr = 900 + 300 * (i % 3)
    stut = (np.floor(x * 40) % 2) * 0.6 + 0.4
    place(fx, np.sign(np.sin(2 * np.pi * fr * x)) * stut * 0.07 * np.minimum(x / 0.005, 1) * np.minimum((s1 - s0 - x) / 0.01, 1), s0)
at = f2s(KEY["brain"])
k = 0
while at < f2s(KEY["stable"]):  # cliquetis de disque dur
    x = seg(0.025)
    place(fx, np.sin(2 * np.pi * (2600 + 400 * (k % 3)) * x) * np.exp(-x * 200) * 0.14, at)
    at += 0.09 + 0.07 * ((k * 7) % 5) / 5
    k += 1
for i in range(7):  # les fils se reconnectent
    x = seg(0.12)
    place(fx, (rng.normal(size=x.size) - lowpass(rng.normal(size=x.size), 3)) * np.exp(-x * 40) * 0.25 + np.sin(2 * np.pi * (1200 + 150 * i) * x) * np.exp(-x * 30) * 0.12, f2s(KEY["rewire"] + i * 5 + 9))
for k2, fr in enumerate([KEY["buttons"], KEY["buttons"] + 8]):  # les boutons
    x = seg(0.18)
    place(fx, np.sin(2 * np.pi * (520 + k2 * 140) * x) * np.exp(-x * 22) * 0.6, f2s(fr))
for k2, fr in enumerate([1046.5, 1318.5, 1568]):  # la bannière
    place(fx, bell(fr, 0.08, 0.7, 6), f2s(KEY["banner"]) + 0.06 * k2)

mix = hiss * 0.05 + hum * 0.02 + dark * 0.1 + resolve * 0.03 + fx * 0.6
mix = np.tanh(mix * 1.2)
mix = mix / np.max(np.abs(mix)) * 0.85
mix *= 1 - ramp(DUR - 0.15, DUR)
with wave.open("public/sfx.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok public/sfx.wav")
