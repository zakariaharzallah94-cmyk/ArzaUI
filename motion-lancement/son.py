"""Bruitages calés sur Film.tsx (mêmes secondes). Pas de musique : le son TikTok se choisit à la publication. Sortie public/son.wav, -16 LUFS."""
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from pedalboard import Pedalboard, Reverb

SR, DUR = 48000, 11.2
N = int(SR * DUR); rng = np.random.default_rng(3); sec, mouille = np.zeros((N, 2)), np.zeros((N, 2))
filtre = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], 'bandpass', fs=SR, output='sos'), x)

def pose(s, t, g=1.0, pan=0.0, rev=0.25):
    s = np.stack([s * np.sqrt((1 - pan) / 2), s * np.sqrt((1 + pan) / 2)], 1) * 1.414 * g
    i = int(t * SR) % N
    for bus, q in ((sec, 1.0), (mouille, rev)):
        n = min(len(s), N - i); bus[i:i + n] += s[:n] * q
        if n < len(s): bus[:len(s) - n] += s[n:] * q  # ce qui dépasse revient au début : boucle

def ken(n):
    x, sr = sf.read(f'../assets/sfx-kenney/{n}.wav', always_2d=True); x = x.mean(1)
    x = resample_poly(x, SR, sr) if sr != SR else x
    return x / np.abs(x).max()

def souffle(d, f0, f1, pic=0.6):
    """Bruit filtré qui balaie de f0 à f1, sommet à `pic` de la durée."""
    n = int(d * SR); b = rng.standard_normal(n); u = np.arange(n) / n; out = np.zeros(n); K = 14
    for k in range(K):
        f = f0 * (f1 / f0) ** (k / (K - 1)); out += filtre(b, f * 0.75, min(f * 1.33, 20000)) * np.exp(-(((u - k / (K - 1)) * K / 1.6) ** 2))
    return out * np.where(u < pic, (u / pic) ** 2, ((1 - u) / (1 - pic)) ** 1.5) / (np.abs(out).max() + 1e-9)

def coup(f0=52, d=0.6, dur=0.16):
    t = np.arange(int(d * SR)) / SR; f = f0 + f0 * 2 * np.exp(-t / 0.03)
    return np.tanh(1.8 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / dur)) + 0.2 * filtre(rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t / 0.012)

def note(m, d=1.2):
    t = np.arange(int(d * SR)) / SR; f = 440 * 2 ** ((m - 69) / 12)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t / 0.35) + 0.25 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t / 0.06)) * np.minimum(1, t / 0.002)

tic, clic, pop = ken('click_002'), ken('click_001'), ken('drop_002')
pose(coup(60, 0.5, 0.12), 0.0, 0.7); pose(note(74), 0.0, 0.22)
for i in range(0, 21, 2): pose(tic, 0.11 + i * 0.016, 0.13, (i - 10) / 20)
pose(souffle(0.3, 400, 2600, 0.7), 0.64, 0.3); pose(pop, 0.9, 0.4)
for i in range(3): pose(pop, 0.95 + i * 0.085, 0.26 - i * 0.05, (-1) ** i * 0.3); 
for i in range(6): pose(tic, 1.57 + i * 0.032, 0.2, -0.3 + i * 0.05)
pose(souffle(0.32, 1800, 500), 1.55, 0.18)
for i in range(4): pose(pop, 1.96 + i * 0.07, 0.2, 0.2)
pose(clic, 2.8, 0.75); pose(note(81, 0.6), 2.8, 0.12)
pose(souffle(0.6, 250, 4200, 0.72), 2.95, 0.95); pose(coup(46, 0.7, 0.2), 3.3, 0.55)
for i in range(5): pose(souffle(0.2, 900, 3000, 0.5), 3.38 + i * 0.1, 0.3 - i * 0.04, (-1) ** i * 0.7)
pose(coup(50, 0.9, 0.25), 4.08, 0.8, rev=0.5); pose(note(69, 1.4), 4.08, 0.2, rev=0.6); pose(note(76, 1.4), 4.1, 0.16, rev=0.6)
pose(souffle(0.75, 300, 2200, 0.55), 4.8, 0.7)
for i in range(9): pose(souffle(0.24, 700, 2600, 0.55), 5.28 + i * 0.135, 0.42, (-1) ** i * 0.85)
pose(pop, 6.78, 0.55); pose(tic, 6.88, 0.3); pose(tic, 6.98, 0.3); pose(clic, 7.05, 0.4); pose(clic, 7.36, 0.5); pose(tic, 7.5, 0.22); pose(tic, 7.65, 0.22)
pose(clic, 7.8, 0.6); pose(souffle(0.45, 200, 3000, 0.35), 7.82, 0.75); pose(coup(44, 0.9, 0.24), 7.95, 1.0, rev=0.5)
pose(souffle(0.3, 3000, 600, 0.6), 8.56, 0.45); pose(coup(50, 0.6, 0.18), 8.82, 0.75, rev=0.4)
pose(souffle(0.3, 500, 3500, 0.6), 9.66, 0.4); pose(coup(46, 1.0, 0.3), 9.96, 1.0, rev=0.6)
for i, m in enumerate((69, 73, 76, 81)): pose(note(m, 1.6), 10.1 + i * 0.055, 0.2, 0.4 - i * 0.2, 0.7)
pose(souffle(0.3, 4000, 500, 0.8), 10.92, 0.5)

rv = Pedalboard([Reverb(room_size=0.55, damping=0.5, wet_level=1.0, dry_level=0.0)])
m2 = np.concatenate([mouille, mouille]); x = sec + rv(m2.T.astype(np.float32), SR).T[N:] * 0.6
def limite(x, p=10 ** (-1.2 / 20), rel=0.06):
    e = np.maximum(1, np.abs(x).max(1) / p); L = int(0.004 * SR); g = np.empty(N); c = 1.0; a = np.exp(-1 / (rel * SR))
    av = np.lib.stride_tricks.sliding_window_view(np.pad(e, (0, L - 1), mode='edge'), L).max(1)
    for i in range(N): c = max(av[i], 1 + (c - 1) * a); g[i] = c
    return x / np.convolve(np.pad(g, (L // 2, L - 1 - L // 2), mode='edge'), np.ones(L) / L, 'valid')[:, None]
mt = pyln.Meter(SR)
for _ in range(4): x = limite(x * 10 ** ((-16 - mt.integrated_loudness(x)) / 20))
sf.write('public/son.wav', x, SR, subtype='PCM_24'); print('LUFS', round(mt.integrated_loudness(x), 1), 'crête', round(20 * np.log10(np.abs(x).max()), 1))
