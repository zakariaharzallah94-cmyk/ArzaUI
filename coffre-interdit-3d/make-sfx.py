"""Fabrique les bruitages de la vidéo (synthèse, aucun fichier externe).

boom.wav       impact grave du début
magie.wav      whoosh magique + cristaux (le coffre s'ouvre)
grondement.wav grondement du monstre
cri.wav        cri étouffé de Tom
seisme.wav     la terre tremble
tictac.wav     tic-tac de suspense qui s'arrête net
"""
import wave

import numpy as np

SR = 48000
rng = np.random.default_rng(7)


def save(name, x):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.9
    with wave.open(f"public/sfx/{name}", "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def t(d):
    return np.arange(int(SR * d)) / SR


def lowpass(x, k):
    return np.convolve(x, np.ones(k) / k, mode="same")


# Impact : sinus qui plonge de 90 à 35 Hz + claquement de bruit
tt = t(2.2)
f = 35 + 55 * np.exp(-tt * 6)
boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 2.2)
boom += lowpass(rng.normal(size=tt.size), 30) * np.exp(-tt * 18) * 2
save("boom.wav", boom)

# Whoosh magique : bruit filtré qui monte puis redescend + cristaux (sinus aigus scintillants)
tt = t(2.0)
env = np.sin(np.pi * np.clip(tt / 1.2, 0, 1)) ** 2
whoosh = lowpass(rng.normal(size=tt.size), 14) * env
crystals = np.zeros_like(tt)
for k in range(14):
    start = rng.uniform(0.15, 1.3)
    freq = rng.uniform(1800, 4200)
    e = np.where(tt > start, np.exp(-(tt - start) * 5), 0)
    crystals += np.sin(2 * np.pi * freq * tt) * e * 0.35
save("magie.wav", whoosh + crystals)

# Grondement : bruit très grave modulé (trémolo) + sous-basse
tt = t(3.2)
env = np.minimum(tt / 0.4, 1) * np.exp(-np.maximum(tt - 2.2, 0) * 2.5)
growl = lowpass(rng.normal(size=tt.size), 160) * 6 * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * tt))
growl += np.sin(2 * np.pi * (48 + 6 * np.sin(2 * np.pi * 0.7 * tt)) * tt) * 0.6
save("grondement.wav", growl * env)

# Cri étouffé : son glissant aigu avec un peu de souffle
tt = t(1.1)
f = 650 + 260 * np.sin(np.pi * tt / 1.1)
scream = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sin(2 * np.pi * 2 * np.cumsum(f) / SR)
scream = np.tanh(scream * 2) * 0.6 + lowpass(rng.normal(size=tt.size), 4) * 0.25
scream *= np.minimum(tt / 0.05, 1) * np.exp(-np.maximum(tt - 0.6, 0) * 6)
save("cri.wav", scream)

# Séisme : grondement de fond continu
tt = t(6.0)
quake = lowpass(rng.normal(size=tt.size), 300) * 10 * (0.7 + 0.3 * np.sin(2 * np.pi * 3 * tt))
quake *= np.minimum(tt / 0.3, 1) * np.minimum((6 - tt) / 0.8, 1)
save("seisme.wav", quake)

# Tic-tac : 8 coups (tic aigu, tac plus grave) puis silence net
tt = t(4.3)
tick = np.zeros_like(tt)
for k in range(8):
    s = k * 0.5
    freq = 2400 if k % 2 == 0 else 1700
    e = np.where(tt > s, np.exp(-(tt - s) * 90), 0)
    tick += np.sin(2 * np.pi * freq * tt) * e
save("tictac.wav", tick)
print("ok")
