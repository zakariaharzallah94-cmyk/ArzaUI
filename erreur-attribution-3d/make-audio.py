"""Bande-son de « L'erreur fondamentale d'attribution » (public/sfx.wav), par synthèse, déterministe.

Durée et instants calés sur src/voice.json (les frames d'animation sont converties
en frames vidéo) :
- scintillement du miroir quand le reflet sourit ;
- écran partagé : moteurs au ralenti, klaxons lointains, petit sifflement « innocent » ;
- pas de course du pote, « tampon » de chaque étiquette ;
- l'hologramme du cerveau, une note grave (moi) et une note aiguë (les autres) ;
- « pop » des boutons, scintillement de la bannière.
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


def thump(freq, amp, d=0.25, decay=18):
    x = seg(d)
    return np.sin(2 * np.pi * (freq + 30 * np.exp(-x * 30)) * x) * np.exp(-x * decay) * np.minimum(x / 0.004, 1) * amp


room = lowpass(rng.normal(size=N), 300) * 2.5 * ramp(0, 0.3)
# Écran partagé : moteurs au ralenti (graves qui tremblent), seulement pendant les panneaux.
split_env = ramp(f2s(122), f2s(132)) * (1 - ramp(f2s(292), f2s(302)))
engine = (np.sin(2 * np.pi * 38 * t) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t)) + 0.4 * np.sin(2 * np.pi * 76 * t)) * split_env
# Nappe douce pendant le cerveau et la fin.
pad = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(110, 1, 0), (164.8, 0.5, 0.7), (220, 0.3, 1.4)])
pad *= ramp(f2s(300), f2s(330)) * (1 - 0.4 * ramp(f2s(452), f2s(480)))

fx = np.zeros(N)
for k, fr in enumerate([1318.5, 1568, 1975.5, 2637]):  # le reflet sourit
    place(fx, bell(fr, 0.09, 0.8, 5), f2s(64) + 0.07 * k)
for at, fr in [(150, 415), (196, 370)]:  # klaxons lointains
    x = seg(0.35)
    horn = (np.sign(np.sin(2 * np.pi * fr * x)) * 0.3 + np.sin(2 * np.pi * fr * 1.26 * x) * 0.3) * np.minimum(x / 0.02, 1) * np.exp(-np.maximum(x - 0.25, 0) * 30)
    place(fx, lowpass(horn, 6) * 0.35, f2s(at))
for k, fr in enumerate([1046.5, 1396.9]):  # sifflement innocent
    x = seg(0.22)
    place(fx, np.sin(2 * np.pi * fr * x * (1 + 0.02 * np.sin(2 * np.pi * 7 * x))) * np.minimum(x / 0.03, 1) * np.exp(-x * 6) * 0.12, f2s(156) + 0.25 * k)
at = f2s(206)
while at < f2s(250):  # le pote court
    place(fx, thump(90, 0.35, 0.12, 40), at)
    at += 0.21
for at, fr in [(170, 300), (252, 220)]:  # « tampon » des étiquettes
    place(fx, thump(fr / 3, 0.9, 0.25, 22), f2s(at))
    place(fx, bell(fr * 4, 0.08, 0.3, 14), f2s(at))
x = seg(0.9)
place(fx, np.sin(2 * np.pi * (500 + 800 * x / 0.9) * x) * np.exp(-x * 3) * 0.1, f2s(308))  # hologramme
place(fx, bell(392, 0.22, 1.2, 3), f2s(330))  # « moi = circonstances »
place(fx, bell(784, 0.18, 1.2, 3) + bell(830.6, 0.1, 1.2, 3), f2s(372))  # « les autres = personnalité »
for k, fr in enumerate([478, 486]):  # les boutons
    x = seg(0.18)
    place(fx, np.sin(2 * np.pi * (520 + k * 140) * x) * np.exp(-x * 22) * 0.6, f2s(fr))
for k, fr in enumerate([1046.5, 1318.5, 1568]):  # la bannière
    place(fx, bell(fr, 0.08, 0.7, 6), f2s(520) + 0.06 * k)

mix = room * 0.03 + engine * 0.07 + pad * 0.04 + fx * 0.6
mix = np.tanh(mix * 1.2)
mix = mix / np.max(np.abs(mix)) * 0.85
mix *= 1 - ramp(DUR - 0.15, DUR)
with wave.open("public/sfx.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok public/sfx.wav")
