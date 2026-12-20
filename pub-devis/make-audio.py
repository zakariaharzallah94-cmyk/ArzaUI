# Son de la pub Devis Express : voix (public/voix.wav, faite par ../pub-organiseur-auto/voix.py) + bruitages, sans musique, -14 LUFS.
import subprocess
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR, DUREE = 48000, 25.0
fr = lambda image: int(image / 60 * SR)  # image à 60 i/s → échantillon
rng = np.random.default_rng(3)
piste = np.zeros(int(DUREE * SR))


def poser(son, image, gain=1.0):
    a = fr(image)
    b = min(len(piste), a + len(son))
    piste[a:b] += gain * son[: b - a]


def env(n, att=0.005, dec=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / att) * np.exp(-t / dec)


def souffle(d=0.45, f0=300, f1=3000):
    n = int(d * SR)
    bruit = rng.normal(0, 1, n)
    out = np.zeros(n)
    for k in range(0, n, 1200):  # passe-bande qui monte
        fc = f0 + (f1 - f0) * k / n
        sos = butter(2, [fc * 0.6, min(fc * 1.6, 20000)], 'bandpass', fs=SR, output='sos')
        out[k:k + 1200] = sosfilt(sos, bruit[k:k + 1200])
    return out * np.sin(np.pi * np.arange(n) / n) ** 2 * 0.5


def pop(f=700, d=0.09):
    n = int(d * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (f + 900 * np.exp(-t * 40)) * t) * env(n, 0.002, 0.03)


def choc():
    n = int(0.35 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * (55 + 90 * np.exp(-t * 30)) * t) * env(n, 0.001, 0.09) + 0.2 * rng.normal(0, 1, n) * env(n, 0.001, 0.02)


def tinte():
    n = int(0.5 * SR); t = np.arange(n) / SR
    return sum(np.sin(2 * np.pi * h * t) * a for h, a in [(2350, 0.5), (3720, 0.3), (5480, 0.2)]) * env(n, 0.001, 0.12)




def clic(d=0.025, fc=3500):
    n = int(d * SR)
    sos = butter(2, [fc * 0.5, fc * 1.5], 'bandpass', fs=SR, output='sos')
    return sosfilt(sos, rng.normal(0, 1, n)) * env(n, 0.0005, 0.006)


def note(f, d=0.35):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env(n, 0.003, 0.12)


def gratte(d):
    n = int(d * SR); t = np.arange(n) / SR
    sos = butter(2, [1800, 6000], 'bandpass', fs=SR, output='sos')
    return sosfilt(sos, rng.normal(0, 1, n)) * (0.5 + 0.5 * np.abs(np.sin(t * 23))) * np.minimum(1, t / 0.03) * 0.5


for i in range(6):
    poser(choc(), 26 + 12 * i, 0.18); poser(clic(0.05, 2500), 26 + 12 * i, 0.5)
for i in [104, 132, 426, 645, 887, 917, 1069, 1141, 1335]:
    poser(souffle(), i - 4, 0.45)
for i in range(172, 322, 3):
    poser(clic(0.02, 3000 + 1500 * rng.random()), i + int(rng.integers(0, 2)), 0.35)
for i, g in [(158, 0.25), (341, 0.35), (382, 0.3), (467, 0.25), (481, 0.25), (495, 0.25), (511, 0.3), (595, 0.3), (681, 0.25), (957, 0.3), (1173, 0.35), (1181, 0.25), (1187, 0.25), (1219, 0.3), (1383, 0.35)]:
    poser(pop(), i, g)
poser(note(880, 0.15), 344, 0.25); poser(note(1320, 0.2), 352, 0.25)
for k, i in enumerate(range(521, 577, 3)):
    poser(clic(0.03, 1800 + 120 * k), i, 0.4)
poser(tinte(), 577, 0.4); poser(note(1568, 0.5), 579, 0.2)
poser(gratte(1.35), 707, 0.35)
for i in [424, 817, 1067]:
    poser(clic(0.04, 2200), i, 0.8)
for i in [839, 1072]:
    poser(note(1047, 0.25), i, 0.25); poser(note(1568, 0.45), i + 7, 0.25)

voix, sr = sf.read('public/voix.wav')
voix = voix.mean(axis=1) if voix.ndim > 1 else voix
assert sr == SR
n = min(len(voix), len(piste))
mix = piste.copy(); mix[:n] += voix[:n] * 1.0
sf.write('/tmp/mix-brut.wav', np.stack([mix, mix], 1) * 0.5, SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/mix-brut.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9', '-ar', '48000', 'public/mix.wav'], check=True)
print('public/mix.wav')
