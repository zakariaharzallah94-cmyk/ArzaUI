"""Bande-son de « La malédiction du savoir » (public/sfx.wav), par synthèse, déterministe.

Instants calés sur src/voice.json (frames d'animation converties en frames vidéo) :
- nappe sombre ; bourdonnement aigu du cerveau qui brille ;
- chaque symbole qui sort de sa bouche : un petit « zip » ; points d'interrogation : trois « pop » ;
- l'ami recule : deux coups sourds ; zoom : souffle qui monte ;
- l'aura : nappe blanche, lumineuse ; il comprend : extinction qui descend ;
- les symboles disparaissent (scintillement), « pop » des boutons, carillon de la bannière.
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


KEY = dict(talk=132, emit=148, emitEnd=292, confused=176, recoil1=186, recoil2=238, zoom=300, aura=356, wide=366, realize=452, vanish=458, buttons=480, banner=520)
NSYM = 24

dark = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(55, 1, 0.2), (58.3, 0.7, 1.3), (82.4, 0.4, 2.2)])
dark *= ramp(0, 0.4) * (1 - 0.5 * ramp(f2s(KEY["aura"]), f2s(KEY["aura"] + 20)) * (1 - ramp(f2s(KEY["realize"]), f2s(KEY["realize"] + 20))))
# Le cerveau qui brille : bourdonnement aigu, avec un léger trémolo ; plus fort dans l'aura.
hum = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(880, 1, 0), (1320, 0.5, 1), (1764, 0.25, 2)]) * (0.75 + 0.25 * np.sin(2 * np.pi * 5 * t))
hum *= ramp(0, 0.3) * (1 + 1.5 * ramp(f2s(KEY["zoom"]), f2s(KEY["zoom"] + 16))) * (1 - ramp(f2s(KEY["realize"]), f2s(KEY["realize"] + 10)))
# L'aura : nappe blanche lumineuse (accord aigu + souffle filtré).
glow = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(523.3, 1, 0.3), (659.3, 0.8, 1.1), (784, 0.7, 2.0), (1046.5, 0.4, 0.7)])
glow = glow + lowpass(rng.normal(size=N), 4) * 0.8
glow *= ramp(f2s(KEY["aura"]), f2s(KEY["aura"] + 24)) * (1 - ramp(f2s(KEY["realize"]), f2s(KEY["realize"] + 6)))

fx = np.zeros(N)
step = (KEY["emitEnd"] - KEY["emit"]) / (NSYM - 1)
for i in range(NSYM):  # les symboles qui sortent
    x = seg(0.12)
    f0 = 700 + 60 * (i % 5)
    place(fx, np.sin(2 * np.pi * np.cumsum(f0 + 2600 * x / 0.12) / SR) * np.exp(-x * 26) * 0.16, f2s(KEY["emit"] + i * step))
for k in range(3):  # points d'interrogation
    x = seg(0.2)
    place(fx, np.sin(2 * np.pi * np.cumsum(300 + 500 * np.exp(-x * 25)) / SR) * np.exp(-x * 14) * 0.35, f2s(KEY["confused"] + 9 * k))
for at in (KEY["recoil1"], KEY["recoil2"]):  # il recule
    place(fx, thump(60, 1.0, 0.5, 9), f2s(at))
x = seg(0.9)  # zoom sur le cerveau
place(fx, lowpass(rng.normal(size=x.size), 8) * (x / 0.9) ** 2 * 0.9, f2s(KEY["zoom"]) - 0.85)
a, b = f2s(KEY["realize"]), f2s(KEY["realize"] + 30)  # il comprend : extinction
x = seg(b - a)
place(fx, np.sin(2 * np.pi * np.cumsum(900 * np.exp(-x * 3)) / SR) * np.exp(-x * 2.5) * 0.22, a)
place(fx, thump(48, 1.2, 0.8, 5), a)
for k, fr in enumerate([2093, 1568, 1318.5, 1046.5]):  # les symboles disparaissent
    place(fx, bell(fr, 0.06, 0.6, 7), f2s(KEY["vanish"]) + 0.07 * k)
for k, fr in enumerate([KEY["buttons"], KEY["buttons"] + 8]):  # les boutons
    x = seg(0.18)
    place(fx, np.sin(2 * np.pi * (520 + k * 140) * x) * np.exp(-x * 22) * 0.6, f2s(fr))
for k, fr in enumerate([1046.5, 1318.5, 1568]):  # la bannière
    place(fx, bell(fr, 0.08, 0.7, 6), f2s(KEY["banner"]) + 0.06 * k)

mix = dark * 0.12 + hum * 0.012 + glow * 0.03 + fx * 0.6
mix = np.tanh(mix * 1.2)
mix = mix / np.max(np.abs(mix)) * 0.85
mix *= 1 - ramp(DUR - 0.15, DUR)
with wave.open("public/sfx.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok public/sfx.wav")
