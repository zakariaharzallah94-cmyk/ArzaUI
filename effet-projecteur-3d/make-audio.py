"""Bande-son de « L'effet projecteur » (public/sfx.wav), par synthèse, déterministe.

La durée et l'instant de chaque événement viennent de src/voice.json (version
dynamique calée sur la voix) : les frames d'animation sont converties en frames vidéo.

- nappe sombre et tendue, qui s'éteint quand le projecteur s'éteint ;
- pas feutrés pendant la marche (0–4 s) ;
- « clac » électrique quand chaque projecteur s'allume ;
- battement de cœur rapide pendant la panique (4–15 s), qui ralentit ensuite ;
- grondement sourd du dézoom (15 s) ;
- longue respiration apaisée à la fin, puis silence.
"""
import wave

import json

import numpy as np

SR = 48000
FPS = 30
V = json.load(open("src/voice.json"))
DUR = V["duration"] / 30
N = int(SR * DUR)
t = np.arange(N) / SR
rng = np.random.default_rng(5)
ANCH = V["anchors"]


def f2s(anim_frame):
    """Frame d'animation -> secondes de vidéo."""
    return float(np.interp(anim_frame, [a[1] for a in ANCH], [a[0] for a in ANCH])) / FPS


def v2s(video_frame):
    return video_frame / FPS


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


def env_t(d):
    return np.arange(int(d * SR)) / SR


# Nappe : deux notes graves qui battent + une note haute très douce.
drone = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(49, 1, 0.3), (49.6, 0.8, 1.1), (73.4, 0.4, 2.0), (293.7, 0.06, 0.5)])
drone *= (0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t)) * ramp(0, 1.2) * (1 - ramp(f2s(616), f2s(650)))

# Pas feutrés pendant la marche.
steps = np.zeros(N)
for k in range(8):
    d = env_t(0.18)
    place(steps, lowpass(rng.normal(size=d.size), 40) * np.exp(-d * 30) * 2.2, f2s(34 + k * (np.pi / 0.3)))

# Clac du projecteur qui s'allume.
def clack():
    d = env_t(0.35)
    hit = lowpass(rng.normal(size=d.size), 3) * np.exp(-d * 60) + np.sin(2 * np.pi * 95 * d) * np.exp(-d * 18) * 0.8
    hum = np.sin(2 * np.pi * 100 * d) * 0.12 * np.exp(-d * 4)
    return hit + hum


spots = np.zeros(N)
place(spots, clack() * 1.0, 0.0)
for on in [482, 486, 489, 492, 494, 497, 499, 502, 504, 506, 509, 511, 513, 516, 518, 520]:
    place(spots, clack() * 0.55, f2s(on))
d = env_t(0.6)
place(spots, lowpass(rng.normal(size=d.size), 6) * np.exp(-d * 9) * 0.6, f2s(616))  # le projecteur s'éteint

# Battement de cœur : rapide pendant la panique, puis ralentit jusqu'au calme.
def thump(freq, amp):
    d = env_t(0.32)
    return np.sin(2 * np.pi * (freq + 25 * np.exp(-d * 30)) * d) * np.exp(-d * 13) * np.minimum(d / 0.006, 1) * amp


heart = np.zeros(N)
at = f2s(170)
while at < f2s(650):
    frame = float(np.interp(at * FPS, [x[0] for x in ANCH], [x[1] for x in ANCH]))  # frame d'animation
    bpm = 160 if frame < 450 else 160 - (frame - 450) / 200 * 90
    amp = min((frame - 170) / 20, 1) * (1 if frame < 600 else max(0, (650 - frame) / 50))
    place(heart, thump(58, amp), at)
    place(heart, thump(50, amp * 0.7), at + 0.12)
    at += 60 / bpm

# Dézoom : grondement sourd qui monte puis s'ouvre.
d = env_t(1.6)
rumble = lowpass(rng.normal(size=d.size), 260) * 9 * np.minimum(d / 0.08, 1) * np.exp(-d * 2.2)
place(heart, rumble, v2s(V["sentences"]["c5"]["from"]))

# Respiration apaisée : inspiration puis longue expiration (bruit filtré).
d = env_t(2.4)
inhale = np.sin(np.pi * np.clip(d / 0.9, 0, 1)) * (d < 0.9)
exhale = np.sin(np.pi * np.clip((d - 1.0) / 1.4, 0, 1)) * (d >= 1.0)
breath = lowpass(rng.normal(size=d.size), 12) * (inhale * 0.7 + exhale)
place(spots, breath * 0.5, f2s(640))

mix = drone * 0.16 + steps * 0.25 + spots * 0.45 + heart * 0.9
mix = np.tanh(mix * 1.2)
mix = mix / np.max(np.abs(mix)) * 0.85
mix *= 1 - ramp(DUR - 0.15, DUR)
with wave.open("public/sfx.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok public/sfx.wav")
