# Son de la pub « Habitacle » : dialogue (public/habitacle.wav, dialogue.py) + bruitages, sans musique, -14 LUFS.
import subprocess
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

import json
D = json.load(open('src/habitacle.json'))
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



P = json.load(open('src/plans.json'))
quand = lambda i, m: L[i]['a'] + (L[i]['b'] - L[i]['a']) * L[i]['texte'].index(m) / len(L[i]['texte'])


def vibre(d=0.32):  # téléphone qui vibre sur le bois
    n = int(d * SR); t = np.arange(n) / SR
    x = np.sign(np.sin(2 * np.pi * 158 * t)) * 0.5 + np.sin(2 * np.pi * 316 * t) * 0.4 + 0.25 * rng.normal(0, 1, n)
    return sosfilt(butter(2, [110, 1500], 'bandpass', fs=SR, output='sos'), x) * np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.04)




def charge(nom, gain=1.0):
    x, sr = sf.read(f'../assets/sfx-kenney/{nom}.wav'); x = x.mean(axis=1) if x.ndim > 1 else x
    if sr != SR: x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
    return gain * x / max(1e-6, np.abs(x).max())


pl = {p['nom']: p for p in P['plans']}
n = len(piste); tt = np.arange(n) / SR; bruit = rng.normal(0, 1, n)
bas = lambda a, b, x: sosfilt(butter(2, [a, b], 'bandpass', fs=SR, output='sos'), x)


def masque(debut, fin, monte=.05, descend=.35):  # 1 entre deux images, fondus en secondes
    a, b = debut / 60, fin / 60
    return np.clip((tt - a) / monte, 0, 1) * np.clip((b + descend - tt) / descend, 0, 1)


# route : roulement grave + souffle d'air + moteur, coupés net par le frein ; habitacle calme ensuite
route = bas(45, 170, bruit) * .16 + bas(300, 900, bruit) * .022 + .035 * np.sin(2 * np.pi * 62 * tt + 2 * np.sin(tt * 3)) + .02 * np.sin(2 * np.pi * 124 * tt)
F1, F2 = 30, P['frein']
piste += route * (masque(-20, F1, .01, .45) + masque(pl['B6']['a'] - 6, F2, .3, .45)) * .9
piste += bas(60, 420, bruit) * .016 * masque(F1, pl['STUDIO']['a'])


def frein(d=.62):  # pneus qui frottent, puis la caisse qui tasse
    m = int(d * SR); t = np.arange(m) / SR
    x = sosfilt(butter(2, [700, 2600], 'bandpass', fs=SR, output='sos'), rng.normal(0, 1, m)) * .5 + .20 * np.sin(2 * np.pi * (1180 - 330 * t / d) * t + 3 * np.sin(2 * np.pi * 31 * t))
    return x * np.minimum(1, t / .05) * np.clip((d - t) / .25, 0, 1) ** 1.4


poser(vibre(.42), 2, .40)  # l'appel de Maman
for F in (F1, F2): poser(frein(), F - 3, .34); poser(choc(), F + 26, .30)
poser(gratte(.24), F1 + 8, .30); poser(choc(), F1 + 34, .55); poser(charge('impactSoft_medium_001'), F1 + 33, .45); poser(clic(.04, 900), F1 + 41, .8)
poser(vibre(.30), pl['A4']['a'] + 96, .13)  # il vibre au fond du trou
for i in range(pl['A4']['a'] + 14, pl['A3']['b'] - 10, 44): poser(clic(.03, 1500), i, .22); poser(clic(.03, 1100), i + 22, .18)  # feux de détresse
poser(clic(.03, 2600), pl['A2']['a'] + 4, .7); poser(souffle(.4, 200, 1200), pl['A2']['a'] - 10, .2)
poser(charge('handleCoins'), quand(3, 'Des pièces') - 10, .22)
poser(souffle(.55, 250, 2600), pl['B1']['a'] - 8, .45); poser(charge('cloth1'), pl['B1']['a'] + 14, .35); poser(choc(), pl['B1']['a'] + 53, .45); poser(charge('bookPlace1'), pl['B1']['a'] + 52, .35)
poser(charge('cloth2'), pl['B2']['a'] + 4, .45); poser(clic(.04, 1200), pl['B2']['a'] + 31, .7); poser(note(1175, .3), pl['B2']['a'] + 36, .15)
poser(souffle(.5, 400, 2200), pl['B7']['a'] - 6, .22)
poser(souffle(.35, 300, 1500), pl['B3']['a'] - 4, .25); poser(charge('impactSoft_medium_001'), pl['B3']['a'] + 29, .5); poser(note(880, .25), pl['B3']['a'] + 31, .15)
poser(gratte(.22), pl['B4']['a'] + 12, .18); poser(clic(.05, 1700), pl['B4']['a'] + 31, 1.0); poser(note(1047, .25), pl['B4']['a'] + 33, .15)
poser(pop(), quand(7, 'les mouchoirs') - 4, .22); poser(note(1319, .3), quand(7, 'les mouchoirs') - 2, .13)
poser(souffle(.7, 250, 3200), pl['B5']['a'] - 14, .35); poser(note(784, .5), pl['B5']['a'] + 2, .15); poser(note(1175, .7), pl['B5']['a'] + 9, .15)
poser(note(1047, .3), L[10]['b'] + 4, .18); poser(note(1568, .6), L[10]['b'] + 11, .18)
F = pl['STUDIO']['a']
poser(souffle(.8, 200, 4200), F - 18, .5); poser(choc(), F + 2, .4)
for m in ('un hab', 'enfin'): poser(pop(), quand(11, m) - 6, .25)
poser(pop(900), quand(11, 'Le lien') - 4, .3); poser(note(1047, .3), L[11]['b'] + 2, .2); poser(note(1568, .7), L[11]['b'] + 10, .2)

voix, sr = sf.read('public/habitacle.wav'); voix = voix.mean(axis=1) if voix.ndim > 1 else voix
assert sr == SR
m = min(len(voix), len(piste)); mix = piste * .9; mix[:m] += voix[:m]
sf.write('/tmp/mix-brut-hab.wav', np.stack([mix, mix], 1) * .5, SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/mix-brut-hab.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9', '-ar', '48000', 'public/mix.wav'], check=True)
print('public/mix.wav', round(len(mix) / SR, 2), 's')
