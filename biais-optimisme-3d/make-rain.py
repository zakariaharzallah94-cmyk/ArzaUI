"""Bruitages de pluie synthétisés (aucun fichier sous droits) : public/sfx/rain.wav (averse douce, 14 s),
public/sfx/pitter.wav (gouttes qui tapent sur la toile d'un parapluie, 8 s), public/sfx/splash.wav (« plouf »)."""
import numpy as np
import soundfile as sf
from scipy import signal

SR = 48000
RNG = np.random.default_rng(512)


def band(x, lo=None, hi=None, order=2):
    if lo and hi:
        sos = signal.butter(order, [lo, hi], 'bp', fs=SR, output='sos')
    elif lo:
        sos = signal.butter(order, lo, 'hp', fs=SR, output='sos')
    else:
        sos = signal.butter(order, hi, 'lp', fs=SR, output='sos')
    return signal.sosfilt(sos, x).astype(np.float32)


def norm(x, peak=0.8):
    return (x / (np.abs(x).max() + 1e-9) * peak).astype(np.float32)


def drops(n, rate, lo, hi, decay):
    out = np.zeros(n, np.float32)
    k = int(rate * n / SR)
    for t in RNG.integers(0, n - 4000, k):
        L = int(SR * decay * (0.6 + 0.8 * RNG.random()))
        env = np.exp(-np.arange(L) / (L / 5)).astype(np.float32)
        f = RNG.uniform(lo, hi)
        s = np.sin(2 * np.pi * f * np.arange(L) / SR * (1 + 0.6 * np.exp(-np.arange(L) / (L / 3)))).astype(np.float32)
        out[t:t + L] += s * env * RNG.uniform(0.3, 1.0)
    return out


n = 14 * SR
hiss = band(RNG.normal(0, 1, n).astype(np.float32), lo=1100, hi=7500)
flutter = 0.75 + 0.25 * band(RNG.normal(0, 1, n).astype(np.float32), hi=2.5) / 0.05
hiss = hiss * np.clip(flutter, 0.4, 1.2)
rain = norm(hiss, 0.5) + norm(drops(n, 55, 2200, 5200, 0.012), 0.35)
fade = np.minimum(1, np.minimum(np.arange(n) / (0.3 * SR), (n - np.arange(n)) / (0.3 * SR)))
sf.write('public/sfx/rain.wav', norm(band(rain, lo=300) * fade, 0.7), SR)

n = 8 * SR
taps = drops(n, 26, 300, 900, 0.03) + 0.4 * band(RNG.normal(0, 1, n).astype(np.float32), lo=600, hi=2400) * 0.05
fade = np.minimum(1, np.minimum(np.arange(n) / (0.2 * SR), (n - np.arange(n)) / (0.3 * SR)))
sf.write('public/sfx/pitter.wav', norm(taps * fade, 0.7), SR)

n = int(0.7 * SR)
t = np.arange(n) / SR
body = band(RNG.normal(0, 1, n).astype(np.float32), lo=200, hi=1800) * np.exp(-t / 0.09)
blip = np.sin(2 * np.pi * (520 - 300 * t) * t) * np.exp(-t / 0.06)
sf.write('public/sfx/splash.wav', norm(body + 0.5 * blip, 0.8), SR)
print('ok rain.wav pitter.wav splash.wav')
