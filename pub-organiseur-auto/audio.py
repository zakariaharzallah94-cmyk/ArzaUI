"""Bande-son de la pub : musique (make-music.py) + bruitages calés à l'image, -14 LUFS. python3 audio.py"""
import subprocess
import numpy as np
import soundfile as sf
import pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import minimum_filter1d

SR, FPS, DUR = 48000, 30, 19.0
N = int(SR * DUR)
rng = np.random.default_rng(3)
KEN = "../assets/sfx-kenney/"


def t_(d):
    return np.arange(int(d * SR)) / SR


def filt(x, kind, c, o=2):
    return sosfilt(butter(o, c, kind, fs=SR, output="sos"), x)


def ken(name):
    x, sr = sf.read(KEN + name + ".wav", always_2d=True)
    x = x.mean(1)
    return resample_poly(x, SR, sr) if sr != SR else x


def piece(f0=3100.0, d=0.6):
    """Tintement de pièce : partiels inharmoniques qui s'éteignent vite + petit clic."""
    t = t_(d)
    x = sum(a * np.sin(2 * np.pi * f0 * r * t) * np.exp(-t / tau) for r, a, tau in [(1, 1, 0.22), (1.47, 0.6, 0.16), (2.09, 0.45, 0.1), (2.78, 0.3, 0.06)])
    clic = filt(rng.standard_normal(len(t)), "highpass", 5000) * np.exp(-t / 0.004)
    return (x * 0.5 + clic * 0.6) * np.minimum(1, t / 0.0015)


def rebonds(n=4):
    """Pièce qui tombe et rebondit dans le trou : tintements de plus en plus rapprochés et sourds."""
    out = np.zeros(int(1.0 * SR))
    st = 0.0
    for k in range(n):
        s = piece(2900 - 180 * k, 0.4) * (0.9 ** k)
        s = filt(s, "lowpass", 6000 - 1100 * k)
        i = int(st * SR)
        out[i:i + len(s)] += s[: len(out) - i]
        st += 0.16 * 0.72 ** k
    return out


def whoosh(d=0.42, f0=250, f1=3800):
    t = t_(d)
    u = t / d
    x = rng.standard_normal(len(t))
    bands = [filt(x, "bandpass", [max(80, f * 0.7), f * 1.3]) for f in np.geomspace(f0, f1, 6)]
    idx = np.minimum((u * 6).astype(int), 5)
    y = np.choose(idx, bands)
    return y * np.sin(np.pi * u) ** 2


def riser(d=0.6):
    t = t_(d)
    u = t / d
    x = filt(rng.standard_normal(len(t)), "highpass", 600)
    f = 200 * 7 ** (u ** 1.4)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3
    return (x * 0.5 + tone) * u ** 2.4


def boum():
    t = t_(0.7)
    return np.tanh(1.6 * np.sin(2 * np.pi * np.cumsum(45 + 70 * np.exp(-t / 0.04)) / SR) * np.exp(-t / 0.22))


sfx = np.zeros(N)


def at(frame, x, gain=1.0):
    i = int(frame / FPS * SR)
    if i < 0:
        x, i = x[-i:], 0
    x = x[: N - i]
    sfx[i:i + len(x)] += x * gain


CUTS = [48, 96, 150, 258, 306, 363, 456]
for c in CUTS:
    w = whoosh()
    at(c - 8, w, 0.22)
# Problème
at(8, piece(), 0.55)
at(30, rebonds(), 0.5)
at(62, ken("impactSoft_medium_001"), 0.7)
at(100, ken("cloth1"), 0.8)
at(128, ken("cloth2"), 0.7)
at(168, ken("handleCoins2"), 0.35)
# Révélation
at(186, riser(), 0.45)
at(204, boum(), 0.6)
at(207, ken("confirmation_002"), 0.55)
# Solution
at(262, ken("pluck_001"), 0.5)
at(314, piece(3300), 0.5)
at(328, ken("impactSoft_medium_001"), 0.35)
at(331, ken("confirmation_001"), 0.5)
for k in (8, 30, 52, 74):
    at(363 + k, ken("pluck_002"), 0.45)
at(463, ken("pluck_001"), 0.35)
at(470, ken("pluck_001"), 0.35)
at(477, ken("pluck_002"), 0.4)
at(497, ken("glass_001"), 0.5)
at(497, ken("confirmation_004"), 0.4)

subprocess.run(["python3", "../tools/make-music.py", "public/music.wav", "--duree", str(DUR), "--bpm", "100",
                "--parties", "tension@0,dore@6.8"], check=True)
m, sr = sf.read("public/music.wav", always_2d=True)
m = m.mean(1)
if sr != SR:
    m = resample_poly(m, SR, sr)
m = np.pad(m, (0, max(0, N - len(m))))[:N]
duck = np.ones(N)
duck[int(6.2 * SR):int(6.9 * SR)] = np.linspace(1, 0.35, int(0.7 * SR))  # petit silence avant la révélation
duck[int(6.9 * SR):int(7.1 * SR)] = np.linspace(0.35, 1, int(0.2 * SR))
fin = np.ones(N)
fin[-int(0.8 * SR):] = np.linspace(1, 0, int(0.8 * SR))
mix = (m * 0.55 * duck + sfx) * fin
mix = np.stack([mix, mix], 1)


def limite(x, plafond=10 ** (-1.0 / 20), rel=0.06):
    look = int(0.002 * SR)
    g = np.minimum(1.0, plafond / (np.abs(x).max(1) + 1e-12))
    g = minimum_filter1d(g, 2 * look + 1)
    g = np.concatenate([g[look:], np.ones(look)])
    a = np.exp(-1 / (rel * SR))
    out = np.empty_like(g)
    cur = 1.0
    for i, v in enumerate(g):
        cur = v if v < cur else v + (cur - v) * a
        out[i] = cur
    return x * out[:, None]


meter = pyln.Meter(SR)
for _ in range(4):
    mix = mix * 10 ** ((-14.0 - meter.integrated_loudness(mix)) / 20)
    mix = limite(mix)
print("LUFS", round(meter.integrated_loudness(mix), 2), "crête", round(20 * np.log10(np.abs(mix).max()), 2), "dB")
sf.write("public/mix.wav", mix.astype(np.float32), SR, subtype="PCM_24")
