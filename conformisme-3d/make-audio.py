"""Bande-son du « Conformisme » (public/sfx.wav), par synthèse, déterministe.

Durée et instants calés sur src/voice.json (les frames d'animation sont converties
en frames vidéo) :
- nappe sombre ; elle se tend quand le groupe pointe la mauvaise ligne ;
- « bip » d'écran quand le test apparaît, petits tics quand les lignes s'affichent ;
- murmure du groupe (bruit filtré) quand ils pointent la A ;
- battement de cœur pendant la chute, qui accélère jusqu'à ce qu'il cède ;
- grondement grave quand il bascule au rouge ;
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


drone = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(55, 1, 0.2), (55.5, 0.8, 1.3), (82.4, 0.35, 2.2)])
tension = 0.5 + 0.5 * ramp(f2s(196), f2s(410))
drone *= tension * (0.7 + 0.3 * np.sin(2 * np.pi * 0.17 * t)) * ramp(0, 0.4) * (1 - 0.5 * ramp(f2s(456), f2s(480)))

fx = np.zeros(N)
d = seg(0.25)
place(fx, np.sin(2 * np.pi * 880 * d) * np.exp(-d * 18) * 0.5, f2s(128))  # l'écran s'allume
for k in range(4):
    d = seg(0.08)
    place(fx, np.sin(2 * np.pi * (1400 + k * 200) * d) * np.exp(-d * 60) * 0.35, f2s(136 + k * 6))  # les lignes
d = seg(1.6)
murmur = lowpass(rng.normal(size=d.size), 25) * (np.sin(np.pi * np.clip(d / 1.6, 0, 1)) ** 2) * 1.6
place(fx, murmur, f2s(196))  # le groupe pointe la A

def thump(freq, amp):
    d = seg(0.32)
    return np.sin(2 * np.pi * (freq + 25 * np.exp(-d * 30)) * d) * np.exp(-d * 13) * np.minimum(d / 0.006, 1) * amp


heart = np.zeros(N)
at = f2s(300)
while at < f2s(445):
    frame = float(np.interp(at * FPS, [x[0] for x in ANCH], [x[1] for x in ANCH]))
    bpm = 95 + (frame - 300) / 145 * 75
    place(heart, thump(58, 1), at)
    place(heart, thump(50, 0.7), at + 0.13)
    at += 60 / bpm

d = seg(1.4)
place(fx, lowpass(rng.normal(size=d.size), 300) * 8 * np.minimum(d / 0.05, 1) * np.exp(-d * 2.5), f2s(410))  # bascule au rouge
for k, fr in enumerate([470, 478]):
    d = seg(0.18)
    place(fx, np.sin(2 * np.pi * (520 + k * 140) * d) * np.exp(-d * 22) * 0.6, f2s(fr))  # les boutons

mix = drone * 0.17 + fx * 0.5 + heart * 0.9
mix = np.tanh(mix * 1.2)
mix = mix / np.max(np.abs(mix)) * 0.85
mix *= 1 - ramp(DUR - 0.15, DUR)
with wave.open("public/sfx.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok public/sfx.wav")
