"""Bande-son de « L'illusion de contrôle » (public/sfx.wav), par synthèse, déterministe.

Instants calés sur src/voice.json (frames d'animation converties en frames vidéo) :
- tempête : souffle qui tourbillonne, puis s'apaise ; cœur rapide quand il s'épuise ;
- chaque coup sec sur un fil : « twang » de corde tendue ;
- il lâche un fil : claquement, l'objet tombe (sifflement), touche le sol, s'évapore (scintillement) ;
- il souffle ; hologramme : nappe cristalline + tic-tac de l'engrenage qui tourne à vide ;
- il s'assoit : nappe calme ; « pop » des boutons, carillon de la bannière.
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


KEY = dict(tangle=212, release=306, land=326, gone=340, exhale=316, holo=362, letGo=452, sit=462, buttons=486, banner=520)
FPS_ANIM = 30


def yanks():
    out, f, n = [], 4, 0
    while f < 300:
        out.append(f)
        f += 11 if f < 120 else 9 if f < 212 else 7
        n += 1
    return out


wind = lowpass(rng.normal(size=N), 30) - lowpass(rng.normal(size=N), 300)
wind *= (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t)) * ramp(0, 0.2)
wind *= 1 + 0.6 * ramp(f2s(KEY["tangle"]), f2s(280))
wind *= 1 - 0.55 * ramp(f2s(KEY["release"]), f2s(KEY["release"] + 30)) - 0.35 * ramp(f2s(KEY["letGo"]), f2s(KEY["letGo"] + 40))
dark = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(55, 1, 0.2), (58.3, 0.7, 1.3), (82.4, 0.4, 2.2)])
dark *= ramp(0, 0.4) * (1 - 0.7 * ramp(f2s(KEY["letGo"]), f2s(KEY["letGo"] + 30)))
calm = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(196, 1, 0.1), (246.9, 0.7, 0.7), (293.7, 0.6, 1.9), (392, 0.3, 0.4)])
calm *= ramp(f2s(KEY["sit"]), f2s(KEY["sit"] + 40)) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.3 * t))

fx = np.zeros(N)
heart = np.zeros(N)
at = f2s(10)
while at < f2s(KEY["exhale"]):  # cœur rapide
    place(heart, thump(54, 0.8, 0.25, 15), at)
    place(heart, thump(48, 0.5, 0.25, 15), at + 0.13)
    at += 0.62
for k, y in enumerate(yanks()):  # twang de chaque fil
    x = seg(0.35)
    fr = 180 + 70 * (k % 4) + 30 * (y > KEY["tangle"])
    place(fx, (np.sin(2 * np.pi * fr * x) + 0.4 * np.sin(2 * np.pi * fr * 2.02 * x) + 0.2 * np.sin(2 * np.pi * fr * 3.01 * x)) * np.exp(-x * 11) * np.minimum(x / 0.002, 1) * 0.16, f2s(y))
x = seg(0.12)  # il lâche : le fil claque
place(fx, (rng.normal(size=x.size) - lowpass(rng.normal(size=x.size), 4)) * np.exp(-x * 40) * 0.6, f2s(KEY["release"]))
a, b = f2s(KEY["release"]), f2s(KEY["land"])
x = seg(b - a)
place(fx, np.sin(2 * np.pi * np.cumsum(1400 - 900 * x / (b - a)) / SR) * 0.06 * np.minimum(x / 0.05, 1), a)  # il tombe
place(fx, thump(70, 0.9, 0.4, 12), b)  # il touche le sol
for k, fr in enumerate([2093, 2637, 3136]):  # il s'évapore
    place(fx, bell(fr, 0.05, 0.6, 7), b + 0.08 + 0.07 * k)
x = seg(1.1)  # il souffle
place(fx, lowpass(rng.normal(size=x.size), 14) * np.sin(np.pi * x / 1.1) ** 2 * 0.35, f2s(KEY["exhale"]))
holo = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(1046.5, 1, 0), (1568, 0.5, 1), (2093, 0.25, 2)]) * (0.7 + 0.3 * np.sin(2 * np.pi * 4 * t))
holo *= ramp(f2s(KEY["holo"]), f2s(KEY["holo"] + 12)) * (1 - ramp(f2s(KEY["sit"] + 10), f2s(KEY["sit"] + 30)))
at = f2s(KEY["holo"] + 6)
while at < f2s(KEY["sit"] + 10):  # tic-tac de l'engrenage qui tourne à vide
    x = seg(0.03)
    place(fx, np.sin(2 * np.pi * 3200 * x) * np.exp(-x * 160) * 0.12, at)
    at += 0.11
for k, fr in enumerate([KEY["buttons"], KEY["buttons"] + 8]):  # les boutons
    x = seg(0.18)
    place(fx, np.sin(2 * np.pi * (520 + k * 140) * x) * np.exp(-x * 22) * 0.6, f2s(fr))
for k, fr in enumerate([1046.5, 1318.5, 1568]):  # la bannière
    place(fx, bell(fr, 0.08, 0.7, 6), f2s(KEY["banner"]) + 0.06 * k)

mix = wind * 0.5 + dark * 0.1 + calm * 0.03 + holo * 0.01 + fx * 0.6 + heart * 0.55
mix = np.tanh(mix * 1.2)
mix = mix / np.max(np.abs(mix)) * 0.85
mix *= 1 - ramp(DUR - 0.15, DUR)
with wave.open("public/sfx.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok public/sfx.wav")
