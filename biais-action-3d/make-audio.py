"""Bande-son du « Biais de l'action » (public/sfx.wav), par synthèse, déterministe.

Instants calés sur src/voice.json (frames d'animation converties en frames vidéo) :
- stade lointain (rumeur étouffée), ballon au ralenti (souffle grave qui tourne) ;
- panique : cœur qui s'emballe, tension qui monte ; plongée : souffle + choc au sol ;
- temps figé : tout s'étouffe, une onde cristalline ; calme : nappe douce ;
- reprise : le ballon dans le filet ; « pop » des boutons, carillon de la bannière.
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


KEY = dict(panic=138, dive=196, freeze=300, calm=360, label=372, resume=452, getUp=454, buttons=486, banner=520)

still = 1 - ramp(f2s(KEY["freeze"]), f2s(KEY["freeze"] + 8)) * (1 - ramp(f2s(KEY["resume"]), f2s(KEY["resume"] + 16)))
crowd = lowpass(rng.normal(size=N), 60) - lowpass(rng.normal(size=N), 600)
crowd *= (0.8 + 0.2 * np.sin(2 * np.pi * 0.23 * t)) * ramp(0, 0.4) * (0.25 + 0.75 * still)
# Ballon au ralenti : souffle grave modulé par sa rotation.
roll = lowpass(rng.normal(size=N), 120) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.6 * t)) * still
roll *= ramp(0, 0.3) * (1 - ramp(f2s(KEY["resume"] + 30), f2s(KEY["resume"] + 40)))
tension = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(73.4, 1, 0.2), (77.8, 0.8, 1.3), (110, 0.5, 2.2)])
tension *= ramp(f2s(KEY["panic"]), f2s(KEY["dive"])) * still
calmpad = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(220, 1, 0.1), (277.2, 0.7, 0.7), (329.6, 0.6, 1.9), (440, 0.3, 0.4)])
calmpad *= ramp(f2s(KEY["calm"]), f2s(KEY["calm"] + 50)) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.3 * t))

fx = np.zeros(N)
heart = np.zeros(N)
at, step = f2s(20), 0.95
while at < f2s(KEY["freeze"]):  # le cœur s'emballe
    place(heart, thump(54, 0.9, 0.3, 13), at)
    place(heart, thump(48, 0.6, 0.3, 13), at + 0.14)
    step = 0.95 if at < f2s(KEY["panic"]) else max(0.42, step * 0.93)
    at += step
x = seg(0.45)  # la plongée
place(fx, lowpass(rng.normal(size=x.size), 6) * np.sin(np.pi * x / 0.45) ** 2 * 0.9, f2s(KEY["dive"]) - 0.05)
place(fx, thump(62, 1.3, 0.5, 9), f2s(KEY["dive"] + 14))
x = seg(0.7)  # le ballon passe là où il était
place(fx, lowpass(rng.normal(size=x.size), 10) * np.sin(np.pi * x / 0.7) ** 2 * 0.5, f2s(KEY["freeze"]) - 0.55)
a, b = f2s(KEY["freeze"]) - 0.25, f2s(KEY["freeze"]) + 0.6  # le temps se fige : onde descendante puis cristal
x = seg(b - a)
place(fx, np.sin(2 * np.pi * np.cumsum(500 * np.exp(-x * 3) + 60) / SR) * np.exp(-x * 2.2) * 0.25, a)
for k, fr in enumerate([1568, 2093, 2637]):
    place(fx, bell(fr, 0.06, 1.2, 2.5), f2s(KEY["freeze"]) + 0.05 * k)
for k, fr in enumerate([1046.5, 1318.5, 1568, 2093]):  # « JE SUIS RESTÉ AU CENTRE »
    place(fx, bell(fr, 0.07, 1.0, 4), f2s(KEY["label"]) + 0.06 * k)
x = seg(0.5)  # reprise du temps
place(fx, lowpass(rng.normal(size=x.size), 8) * (x / 0.5) ** 2 * 0.5, f2s(KEY["resume"]) - 0.45)
x = seg(0.4)  # le ballon dans le filet
place(fx, (lowpass(rng.normal(size=x.size), 3) * np.exp(-x * 9)) * 0.5 + thump(90, 0.4, 0.4, 14)[: x.size], f2s(KEY["resume"] + 22))
for k, fr in enumerate([KEY["buttons"], KEY["buttons"] + 8]):  # les boutons
    x = seg(0.18)
    place(fx, np.sin(2 * np.pi * (520 + k * 140) * x) * np.exp(-x * 22) * 0.6, f2s(fr))
for k, fr in enumerate([1046.5, 1318.5, 1568]):  # la bannière
    place(fx, bell(fr, 0.08, 0.7, 6), f2s(KEY["banner"]) + 0.06 * k)

mix = crowd * 0.9 + roll * 0.25 + tension * 0.07 + calmpad * 0.03 + fx * 0.6 + heart * 0.6
mix = np.tanh(mix * 1.2)
mix = mix / np.max(np.abs(mix)) * 0.85
mix *= 1 - ramp(DUR - 0.15, DUR)
with wave.open("public/sfx.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok public/sfx.wav")
