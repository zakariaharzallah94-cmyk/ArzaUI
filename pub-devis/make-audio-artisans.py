# Son de la pub « deux artisans » : dialogue (public/dialogue.wav, dialogue.py) + bruitages, sans musique, -14 LUFS.
import subprocess
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

import json
D = json.load(open('src/dialogue.json'))
L = D['lignes']
SR, DUREE = 48000, D['duree'] / 60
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



S = [0, L[3]['a'] - 4, L[5]['a'] - 4, L[6]['a'] - 4, L[7]['a'] - 4, L[8]['a'] - 4, L[10]['a'] - 4, L[11]['a'] - 4, D['duree']]
d = [S[i + 1] - S[i] for i in range(8)]
for i in range(3):  # feuilles qui tombent
    poser(choc(), 14 + 13 * i, 0.18); poser(clic(0.05, 2500), 14 + 13 * i, 0.5)
poser(note(1319, 0.2), L[2]['a'] + 40, 0.3); poser(note(1760, 0.3), L[2]['a'] + 46, 0.25)  # message reçu
poser(choc(), L[2]['b'] - 4, 0.6); poser(choc(), L[2]['b'] + 2, 0.3)  # chantier perdu
for i in range(11):  # bulles
    poser(pop(900 if L[i]['qui'] == 'B' else 600), L[i]['a'] - 6, 0.18)
for x in [S[1] - 20, S[3] - 20, S[4] - 22, S[5] - 20, S[6] - 22, S[7] - 20]:
    poser(souffle(), x, 0.4)
t2 = L[4]['a'] + 4  # tampon « arnaque »
poser(choc(), t2, 0.35)
for i in range(S[2] + 6, S[3] - 36, 3):  # dictée
    poser(clic(0.02, 3000 + 1500 * rng.random()), i, 0.3)
poser(clic(0.04, 2200), S[3] - 24, 0.8)
for i in range(3):
    poser(pop(), S[3] + 4 + 7 * i, 0.25)
for k, i in enumerate(range(S[3] + 26, S[3] + 70, 3)):
    poser(clic(0.03, 1800 + 120 * k), i, 0.4)
poser(tinte(), S[3] + 70, 0.4); poser(pop(), S[3] + 76, 0.3)
poser(gratte(1.0), S[4] + 6, 0.35)
poser(clic(0.04, 2200), S[4] + 74, 0.8); poser(note(1047, 0.25), S[4] + 84, 0.25); poser(note(1568, 0.45), S[4] + 91, 0.25)
t7 = L[9]['a']
for i in range(S[5] + 8, t7 - 6, 20):  # les jours passent
    poser(clic(0.03, 1200), i, 0.5)
poser(pop(), t7 - 4, 0.3); poser(clic(0.04, 2200), t7 + 14, 0.8); poser(note(880, 0.15), t7 + 16, 0.25); poser(note(1320, 0.2), t7 + 24, 0.25)
poser(souffle(0.6, 500, 5000), t7 + 44, 0.35); poser(note(1047, 0.25), t7 + 56, 0.25); poser(note(1568, 0.45), t7 + 63, 0.25)
for k in range(8):
    poser(pop(700 + 60 * k), S[6] + 4 + 6 * k, 0.22)
for i, g in [(4, 0.35), (12, 0.25), (50, 0.3), (180, 0.3), (214, 0.35)]:
    poser(pop(), S[7] + i, g)

voix, sr = sf.read('public/dialogue.wav')
voix = voix.mean(axis=1) if voix.ndim > 1 else voix
assert sr == SR
n = min(len(voix), len(piste))
mix = piste.copy(); mix[:n] += voix[:n]
sf.write('/tmp/mix-brut.wav', np.stack([mix, mix], 1) * 0.5, SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/mix-brut.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9', '-ar', '48000', 'public/mix-artisans.wav'], check=True)
print('public/mix-artisans.wav')
