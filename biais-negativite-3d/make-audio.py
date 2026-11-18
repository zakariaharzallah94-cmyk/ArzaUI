"""Bande-son du « Biais de négativité » (public/sfx.wav), par synthèse, déterministe.

Durée et instants calés sur src/voice.json (les frames d'animation sont converties
en frames vidéo) :
- nappe douce et claire tant que les compliments flottent, qui s'éteint ;
- carillons légers pour les compliments (et leur « pulse » sur « dix compliments ») ;
- la critique : coup grave à son apparition, puis une nappe sombre et dissonante qui enfle ;
- grondement qui monte pendant qu'elle grossit, impact sourd quand elle l'écrase (et « 5 fois ») ;
- battement de cœur pendant la chute ;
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


def bell(freq, amp, d=0.9):
    x = seg(d)
    return (np.sin(2 * np.pi * freq * x) + 0.3 * np.sin(2 * np.pi * freq * 2.01 * x)) * np.exp(-x * 5) * np.minimum(x / 0.004, 1) * amp


def thump(freq, amp, d=0.32, decay=13):
    x = seg(d)
    return np.sin(2 * np.pi * (freq + 25 * np.exp(-x * 30)) * x) * np.exp(-x * decay) * np.minimum(x / 0.006, 1) * amp


# Nappe claire (compliments) puis nappe sombre et dissonante (critique).
warm = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(220, 1, 0.1), (277.2, 0.7, 0.7), (329.6, 0.6, 1.9), (440, 0.25, 0.4)])
warm *= ramp(0, 0.3) * (1 - ramp(f2s(128), f2s(300))) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.3 * t))
dark = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(55, 1, 0.2), (58.3, 0.8, 1.3), (82.4, 0.4, 2.2), (87.3, 0.3, 0.9)])
dark *= ramp(f2s(128), f2s(150)) * (0.45 + 0.55 * ramp(f2s(300), f2s(352))) * (1 - 0.35 * ramp(f2s(450), f2s(480)))

fx = np.zeros(N)
notes = [880, 1046.5, 1174.7, 1318.5, 1568, 1760, 1318.5, 1568, 1174.7, 2093]
for k, fr in enumerate(notes):  # les compliments sont déjà là : carillons dès le début
    place(fx, bell(fr, 0.16), 0.05 + k * 0.11)
for k, fr in enumerate(notes):  # « dix compliments » : elles pulsent une à une
    place(fx, bell(fr * 1.5, 0.11, 0.5), f2s(108 + k))
place(fx, thump(42, 1.6, 1.4, 3.5), f2s(128))  # la critique apparaît
d = seg(1.0)
place(fx, np.sin(2 * np.pi * 61.7 * d) * np.exp(-d * 3) * 0.5 * np.minimum(d / 0.01, 1), f2s(128))
# Elle grossit : grondement qui monte jusqu'à l'impact.
a, b = f2s(300), f2s(352)
d = seg(b - a)
rise = (d / (b - a)) ** 1.6
fx_rumble = (lowpass(rng.normal(size=d.size), 160) * 5 + np.sin(2 * np.pi * (38 + 30 * rise) * d) * 0.5) * rise
place(fx, fx_rumble, a)
place(fx, thump(40, 2.2, 1.6, 3) + np.pad(lowpass(rng.normal(size=int(0.5 * SR)), 120) * 6 * np.exp(-seg(0.5) * 8), (0, int(1.1 * SR))), b)  # elle l'écrase
place(fx, thump(36, 1.6, 1.2, 4), f2s(424))  # « 5 fois plus lourd »

heart = np.zeros(N)
at = f2s(300)
while at < f2s(470):
    frame = float(np.interp(at * FPS, [x[0] for x in ANCH], [x[1] for x in ANCH]))
    bpm = 92 + min(max((frame - 300) / 130, 0), 1) * 70
    place(heart, thump(58, 1), at)
    place(heart, thump(50, 0.7), at + 0.13)
    at += 60 / bpm

for k, fr in enumerate([482, 490]):
    d = seg(0.18)
    place(fx, np.sin(2 * np.pi * (520 + k * 140) * d) * np.exp(-d * 22) * 0.6, f2s(fr))  # les boutons

mix = warm * 0.035 + dark * 0.16 + fx * 0.5 + heart * 0.8
mix = np.tanh(mix * 1.2)
mix = mix / np.max(np.abs(mix)) * 0.85
mix *= 1 - ramp(DUR - 0.15, DUR)
with wave.open("public/sfx.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok public/sfx.wav")
