"""Bande-son de « L'effet témoin » (public/sfx.wav), par synthèse, déterministe.

Durée et instants calés sur src/voice.json (les frames d'animation sont converties
en frames vidéo) :
- ambiance de rue la nuit (rumeur lointaine, bourdonnement de lampadaire) ;
- cœur lent et irrégulier pendant le malaise, qui s'accélère quand il lève la main ;
- petites notifications de téléphone dans la foule ;
- scintillement de l'hologramme, « pop » doux pour chaque pensée ;
- pas qui reculent ; deux tonalités d'appel quand quelqu'un appelle enfin les secours ;
- « pop » doux à l'apparition de chaque bouton.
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


def tone(freq, amp, d, decay):
    x = seg(d)
    return np.sin(2 * np.pi * freq * x) * np.exp(-x * decay) * np.minimum(x / 0.004, 1) * amp


def thump(freq, amp, d=0.32, decay=13):
    x = seg(d)
    return np.sin(2 * np.pi * (freq + 25 * np.exp(-x * 30)) * x) * np.exp(-x * decay) * np.minimum(x / 0.006, 1) * amp


# Rue la nuit : rumeur lointaine + bourdonnement électrique des lampadaires.
city = lowpass(rng.normal(size=N), 400) * 4 * (0.8 + 0.2 * np.sin(2 * np.pi * 0.07 * t))
hum = (np.sin(2 * np.pi * 100 * t) + 0.4 * np.sin(2 * np.pi * 200 * t)) * 0.12
# Nappe de tension qui s'installe quand on découvre la foule immobile.
tense = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(65.4, 1, 0.3), (69.3, 0.7, 1.1), (98, 0.35, 2.0)])
tense *= ramp(f2s(124), f2s(200)) * (1 - 0.6 * ramp(f2s(622), f2s(660)))

fx = np.zeros(N)
for k, fr in enumerate([190, 236, 268]):  # notifications dans la foule
    place(fx, tone(1567.98, 0.16, 0.12, 30) + np.pad(tone(2093, 0.12, 0.12, 30), (int(0.08 * SR), 0))[: int(0.12 * SR)], f2s(fr))
x = seg(0.9)
shimmer = np.sin(2 * np.pi * (600 + 900 * x / 0.9) * x) * np.exp(-x * 3) * 0.12 + lowpass(rng.normal(size=x.size), 3) * 0.05 * np.exp(-x * 4)
place(fx, shimmer, f2s(310))  # l'hologramme s'allume
for k in range(4):  # les pensées
    place(fx, tone(700 + 120 * k, 0.32, 0.14, 26), f2s(326 + [0, 10, 18, 26][k]))
for k in range(3):  # la foule recule d'un pas
    x = seg(0.12)
    place(fx, lowpass(rng.normal(size=x.size), 20) * 3 * np.exp(-x * 30), f2s(500) + k * 0.13)
for k in range(2):  # « Toi, appelle les secours ! » : tonalités d'appel
    place(fx, tone(440, 0.22, 0.35, 2) + tone(480, 0.22, 0.35, 2), f2s(626) + k * 0.5)
for k, fr in enumerate([664, 672]):  # les boutons
    place(fx, tone(520 + k * 140, 0.6, 0.18, 22), f2s(fr))

heart = np.zeros(N)
at = 0.05
while at < f2s(630):
    frame = float(np.interp(at * FPS, [x[0] for x in ANCH], [x[1] for x in ANCH]))
    bpm = 62 + 40 * min(max((frame - 450) / 60, 0), 1)
    irregular = 0.12 * np.sin(at * 3.1)
    place(heart, thump(52, 0.9), at)
    place(heart, thump(46, 0.6), at + 0.14)
    at += 60 / bpm + irregular

mix = city * 0.05 + hum * 0.05 + tense * 0.12 + fx * 0.6 + heart * 0.75
mix = np.tanh(mix * 1.2)
mix = mix / np.max(np.abs(mix)) * 0.85
mix *= 1 - ramp(DUR - 0.15, DUR)
with wave.open("public/sfx.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok public/sfx.wav")
