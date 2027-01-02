"""Bande-son du « Biais de confirmation » (public/sfx.wav), par synthèse, déterministe.

Durée et instants calés sur src/voice.json (les frames d'animation sont converties
en frames vidéo) :
- bourdonnement chaud de la sphère rouge, qui pulse quand il la serre ;
- cascade de petites bulles quand les faits apparaissent ;
- souffle + « bloop » à chaque poussée (les bulles bleues chassées) ;
- carillon qui monte quand les rouges se rapprochent ; nappe sourde pendant l'aura ;
- éclatement cristallin de la sphère, « pop » des boutons, scintillement de la bannière.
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


def bloop(freq, amp):
    x = seg(0.16)
    return np.sin(2 * np.pi * (freq * (1 + 1.2 * x / 0.16)) * x) * np.exp(-x * 26) * np.minimum(x / 0.003, 1) * amp


# La sphère : bourdonnement chaud qui pulse au rythme où il la serre, jusqu'à l'éclatement.
pulse = 0.75 + 0.25 * np.sin(2 * np.pi * (0.32 * FPS / (2 * np.pi)) * t)
hum = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(110, 1, 0), (220, 0.35, 0.6), (164.8, 0.3, 1.2)]) * pulse
hum *= ramp(0, 0.2) * (1 - ramp(f2s(464), f2s(468)))
# Nappe sourde, rouge, pendant le zoom et l'aura.
dark = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(55, 1, 0.2), (58.3, 0.7, 1.3), (82.4, 0.4, 2.2)])
dark *= ramp(f2s(290), f2s(330)) * (1 - ramp(f2s(464), f2s(500)))

fx = np.zeros(N)
for k in range(42):  # les faits apparaissent
    place(fx, bloop(500 + (k * 37) % 600, 0.14), f2s(122 + (k % 12) * 1.5) + (k // 12) * 0.03)
for at in [186, 222, 246, 268, 288]:  # les poussées
    x = seg(0.45)
    sweep = lowpass(rng.normal(size=x.size), 6) * np.sin(np.pi * np.clip(x / 0.45, 0, 1)) ** 2 * 1.2
    place(fx, sweep, f2s(at - 4))
    for m in range(4):
        place(fx, bloop(380 + 90 * m, 0.22), f2s(at) + 0.05 * m)
for k, fr in enumerate([523.3, 659.3, 784, 1046.5]):  # les rouges se rapprochent
    place(fx, bell(fr, 0.1, 1.2, 3), f2s(214) + k * 0.18)
# Éclatement : un « crac » cristallin, une gerbe de clochettes et un grave qui retombe.
x = seg(0.6)
crack = (rng.normal(size=x.size) - lowpass(rng.normal(size=x.size), 8)) * np.exp(-x * 14) * 0.5
place(fx, crack, f2s(464))
for k in range(9):
    place(fx, bell(1400 + 260 * k, 0.07, 0.8, 7), f2s(464) + 0.02 * k)
x = seg(1.2)
place(fx, np.sin(2 * np.pi * (70 - 30 * x / 1.2) * x) * np.exp(-x * 3) * 0.9, f2s(464))
for k, fr in enumerate([478, 486]):  # les boutons
    x = seg(0.18)
    place(fx, np.sin(2 * np.pi * (520 + k * 140) * x) * np.exp(-x * 22) * 0.6, f2s(fr))
for k, fr in enumerate([1046.5, 1318.5, 1568]):  # la bannière
    place(fx, bell(fr, 0.08, 0.7, 6), f2s(520) + 0.06 * k)

mix = hum * 0.05 + dark * 0.12 + fx * 0.55
mix = np.tanh(mix * 1.2)
mix = mix / np.max(np.abs(mix)) * 0.85
mix *= 1 - ramp(DUR - 0.15, DUR)
with wave.open("public/sfx.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok public/sfx.wav")
