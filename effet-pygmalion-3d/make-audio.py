"""Bande-son de « L'effet Pygmalion » (public/sfx.wav), par synthèse, déterministe.

Durée et instants calés sur src/voice.json (les frames d'animation sont converties
en frames vidéo) :
- nappe sombre ; sifflement qui descend avec l'étiquette « NUL », coup sourd quand elle s'enfonce ;
- la motivation qui tombe (trois bips de plus en plus graves), cœur lent ;
- pas de l'ami, « arrachage » de l'étiquette, carillon doré pour « CAPABLE » ;
- nappe chaude qui monte, la motivation qui remonte (trois bips qui montent) ;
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


def thump(freq, amp, d=0.3, decay=14):
    x = seg(d)
    return np.sin(2 * np.pi * (freq + 30 * np.exp(-x * 30)) * x) * np.exp(-x * decay) * np.minimum(x / 0.004, 1) * amp


def blip(freq, amp, d=0.14):
    x = seg(d)
    return np.sign(np.sin(2 * np.pi * freq * x)) * 0.5 * np.exp(-x * 20) * np.minimum(x / 0.003, 1) * amp


dark = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(55, 1, 0.2), (58.3, 0.7, 1.3), (82.4, 0.4, 2.2)])
dark *= ramp(0, 0.4) * (0.6 + 0.4 * ramp(f2s(140), f2s(240))) * (1 - ramp(f2s(352), f2s(390)))
warm = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(220, 1, 0.1), (277.2, 0.7, 0.7), (329.6, 0.6, 1.9), (440, 0.3, 0.4)])
warm *= ramp(f2s(364), f2s(420)) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.3 * t))

fx = np.zeros(N)
a, b = f2s(140), f2s(206)
x = seg(b - a)
place(fx, np.sin(2 * np.pi * np.cumsum(900 - 600 * x / (b - a)) / SR) * 0.08 * np.minimum(x / 0.2, 1), a)  # « NUL » descend
place(fx, thump(46, 1.6, 0.9, 5), b)  # elle s'enfonce
for k in range(3):  # la motivation s'effondre
    place(fx, blip(660 - 160 * k, 0.25), f2s(222 + 8 * k))
heart = np.zeros(N)
at = f2s(200)
while at < f2s(360):
    place(heart, thump(54, 0.9, 0.3, 13), at)
    place(heart, thump(48, 0.6, 0.3, 13), at + 0.15)
    at += 1.05
at = f2s(300)
while at < f2s(334):  # les pas de l'ami
    place(fx, thump(90, 0.3, 0.12, 40), at)
    at += 0.28
x = seg(0.25)
place(fx, (rng.normal(size=x.size) - lowpass(rng.normal(size=x.size), 6)) * np.exp(-x * 18) * 0.45, f2s(352))  # il arrache « NUL »
for k, fr in enumerate([1046.5, 1318.5, 1568, 2093]):  # « CAPABLE »
    place(fx, bell(fr, 0.12, 1.4, 3), f2s(364) + 0.06 * k)
x = seg(1.0)
place(fx, lowpass(rng.normal(size=x.size), 10) * np.sin(np.pi * x / 1.0) ** 2 * 0.9, f2s(378))  # il se redresse
for k in range(3):  # la motivation remonte
    place(fx, blip(440 + 220 * k, 0.22), f2s(400 + 6 * k))
for k, fr in enumerate([478, 486]):  # les boutons
    x = seg(0.18)
    place(fx, np.sin(2 * np.pi * (520 + k * 140) * x) * np.exp(-x * 22) * 0.6, f2s(fr))
for k, fr in enumerate([1046.5, 1318.5, 1568]):  # la bannière
    place(fx, bell(fr, 0.08, 0.7, 6), f2s(520) + 0.06 * k)

mix = dark * 0.12 + warm * 0.035 + fx * 0.6 + heart * 0.7
mix = np.tanh(mix * 1.2)
mix = mix / np.max(np.abs(mix)) * 0.85
mix *= 1 - ramp(DUR - 0.15, DUR)
with wave.open("public/sfx.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok public/sfx.wav")
