# Son de la pub motion : voix (public/voix.wav, faite par ../pub-organiseur-auto/voix.py) + bruitages, sans musique, -14 LUFS.
import subprocess
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR, DUREE = 48000, 20.0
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


for i in [176, 385, 488, 712, 915]:
    poser(souffle(), i - 6, 0.55)
poser(souffle(0.6, 200, 1200), 18, 0.25)
poser(choc(), 112, 0.8)
for i in [250, 270] + [103 + 200 + 7 * k for k in range(6)]:
    poser(tinte(), i, 0.22)
poser(choc(), 425, 0.6)
poser(choc(), 524, 0.4)
poser(tinte(), 638, 0.35)
poser(choc(), 682, 0.3)
for i in [747, 784, 814, 848, 951, 984, 1017]:
    poser(pop(), i, 0.3)
poser(pop(1100, 0.2), 1040, 0.35)

voix, sr = sf.read('public/voix.wav')
voix = voix.mean(axis=1) if voix.ndim > 1 else voix
assert sr == SR
n = min(len(voix), len(piste))
mix = piste.copy(); mix[:n] += voix[:n] * 1.0
sf.write('/tmp/mix-brut.wav', np.stack([mix, mix], 1) * 0.5, SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/mix-brut.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9', '-ar', '48000', 'public/mix.wav'], check=True)
print('public/mix.wav')
