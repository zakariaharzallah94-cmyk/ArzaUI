"""Bande-son de la pub ARZA (17 s) : voix placée sur les plans, musique cinéma, effets sonores. -> audio/mix.wav

La voix vient de deux prises ElevenLabs (voix « Paul ») : audio/voix-brute.mp3 et audio/voix-ajout.mp3,
découpées par phrase (temps mesurés avec faster-whisper) puis placées sur la timeline de scene.py.
"""
import subprocess
import wave

import numpy as np

SR = 48000
DUR = 17.0
N = int(SR * DUR)
rng = np.random.default_rng(3)
t = np.arange(N) / SR


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


brute = load("audio/voix-brute.mp3")
ajout = load("audio/voix-ajout.mp3")


def clip(src, a, b):
    s = src[int(a * SR): int(b * SR)].copy()
    f = int(0.012 * SR)
    s[:f] *= np.linspace(0, 1, f)
    s[-f:] *= np.linspace(1, 0, f)
    return s


def place(buf, s, at, gain=1.0):
    i = int(at * SR)
    j = min(i + len(s), len(buf))
    if 0 <= i < len(buf):
        buf[i:j] += s[: j - i] * gain


# (source, début, fin, position dans la pub)
VOIX = [
    (brute, 0.00, 2.05, 0.25),  # Ton cerveau te ment. Tous les jours.
    (brute, 2.22, 4.50, 2.35),  # Biais, illusions, faux souvenirs.
    (brute, 4.66, 6.72, 5.00),  # Sur ARZA, on te montre où il triche.
    (ajout, 0.00, 1.62, 7.25),  # Des vidéos sur la métacognition.
    (ajout, 1.80, 3.98, 9.25),  # Tu veux un sujet ? Demande-le en commentaire.
    (ajout, 4.30, 5.85, 11.75),  # Objectif : dix mille abonnés.
    (brute, 6.86, 8.70, 13.85),  # Pirate ton cerveau. Abonne-toi.
]
voice = np.zeros(N)
for src, a, b, at in VOIX:
    place(voice, clip(src, a, b), at)


def seg(d):
    return np.arange(int(d * SR)) / SR


def lowpass(x, k):
    c = np.cumsum(np.insert(x, 0, 0.0))
    y = (c[k:] - c[:-k]) / k
    return np.pad(y, (k // 2, len(x) - len(y) - k // 2))


def env(x, a, d):
    return np.minimum(x / max(a, 1e-4), 1) * np.exp(-x * d)


def ramp(a, b):
    return np.clip((t - a) / max(b - a, 1e-6), 0, 1)


# ------------------------------------------------------------------ musique
# Nappe grave (ré mineur) + pulsation sourde à 100 BPM, qui s'ouvre au logo et se pose à la fin.
drone = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(36.7, 1.0, 0.0), (73.4, 0.6, 1.1), (110, 0.35, 2.0), (146.8, 0.2, 0.5)])
drone *= (0.55 + 0.45 * ramp(0, 5)) * (1 - 0.5 * ramp(15.6, 17))
pad = sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(293.7, 1, 0.1), (349.2, 0.8, 0.7), (440, 0.7, 1.9), (587.3, 0.4, 0.4)])
pad *= ramp(5.0, 7.5) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.25 * t)) * (1 - ramp(16.2, 17))
pulse = np.zeros(N)
beat = 60 / 100
bt = 0.25
while bt < 15.5:
    x = seg(0.35)
    place(pulse, np.sin(2 * np.pi * (48 + 40 * np.exp(-x * 30)) * x) * env(x, 0.003, 11), bt, 0.9 if bt > 5 else 0.6)
    bt += beat
music = drone * 0.22 + pad * 0.05 + pulse * 0.55

# ------------------------------------------------------------------ effets
fx = np.zeros(N)


def boom(at, g=1.0):
    x = seg(2.2)
    s = np.tanh(2 * np.sin(2 * np.pi * np.cumsum(32 + 70 * np.exp(-x * 7)) / SR)) * env(x, 0.004, 1.8)
    s += (rng.normal(size=x.size) - lowpass(rng.normal(size=x.size), 3)) * env(x, 0.001, 40) * 0.4
    place(fx, s, at, g)


def whoosh(at, d=0.6, g=0.45):
    x = seg(d)
    place(fx, lowpass(rng.normal(size=x.size), 5) * np.sin(np.pi * x / d) ** 2, at - d * 0.6, g)


def tick(at, f=1800, g=0.25):
    x = seg(0.08)
    place(fx, np.sin(2 * np.pi * f * x) * env(x, 0.0005, 70), at, g)


def chime(at, notes, g=0.12):
    for k, f in enumerate(notes):
        x = seg(1.2)
        place(fx, (np.sin(2 * np.pi * f * x) + 0.3 * np.sin(2 * np.pi * f * 2.01 * x)) * env(x, 0.003, 3.5), at + 0.06 * k, g)


boom(0.0, 1.0)  # ouverture
for c in (2.5, 7.2, 9.2, 11.7):  # coupes
    whoosh(c)
for at in (2.6, 3.0, 3.8):  # les mots surgissent
    tick(at, 1500, 0.3)
x = seg(1.6)  # montée vers le logo
place(fx, lowpass(rng.normal(size=x.size), 4) * (x / 1.6) ** 2.5, 3.45, 0.7)
boom(5.07, 1.1)  # le logo
x = seg(1.2)  # balayage de lumière
place(fx, lowpass(rng.normal(size=x.size), 2) * np.sin(np.pi * x / 1.2) ** 2 * 0.25, 5.87)
for at in (9.33, 10.0, 10.4, 10.8):  # bulles
    x = seg(0.18)
    place(fx, np.sin(2 * np.pi * np.cumsum(300 + 600 * np.exp(-x * 30)) / SR) * env(x, 0.002, 18), at, 0.45)
at = 11.85  # compteur qui défile
for k in range(18):
    tick(at + k * 0.075, 1200 + 40 * k, 0.12)
chime(12.0, [587.3, 880, 1174.7], 0.1)
boom(13.7, 0.9)  # carte de fin
x = seg(0.12)  # bouton pressé
place(fx, (rng.normal(size=x.size) - lowpass(rng.normal(size=x.size), 2)) * env(x, 0.0005, 80) * 0.6, 15.2)
chime(15.22, [880, 1108.7, 1318.5, 1760], 0.12)

# ------------------------------------------------------------------ mix : la musique s'efface sous la voix
duck = 1 - 0.45 * np.clip(lowpass(np.abs(voice), 4800) * 12, 0, 1)
mix = voice * 1.0 + music * duck * 0.9 + fx * 0.55
mix = np.tanh(mix * 1.1) * (1 - ramp(16.6, 17.0))
mix = mix / np.max(np.abs(mix)) * 0.9
with wave.open("audio/mix.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok audio/mix.wav", len(mix) / SR)
