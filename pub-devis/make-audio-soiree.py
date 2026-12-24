# Son d'une pub « deux artisans » : dialogue (dialogue.py) + bruitages, sans musique, -14 LUFS.
# Usage : python make-audio-soiree.py [soiree | camion | peintre | reveillon]
import subprocess, sys
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

import json
NOM = sys.argv[1] if len(sys.argv) > 1 else 'soiree'
D = json.load(open(f'src/{NOM}.json'))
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



P = json.load(open('src/plans.json' if NOM == 'soiree' else f'src/plans-{NOM}.json'))
quand = lambda i, m: L[i]['a'] + (L[i]['b'] - L[i]['a']) * L[i]['texte'].index(m) / len(L[i]['texte'])


def vibre(d=0.32):  # téléphone qui vibre sur le bois
    n = int(d * SR); t = np.arange(n) / SR
    x = np.sign(np.sin(2 * np.pi * 158 * t)) * 0.5 + np.sin(2 * np.pi * 316 * t) * 0.4 + 0.25 * rng.normal(0, 1, n)
    return sosfilt(butter(2, [110, 1500], 'bandpass', fs=SR, output='sos'), x) * np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.04)


n = len(piste); masque = np.zeros(n); masque[:fr(P['tel'])] = 1; masque[fr(P['fin3d']):fr(P['carton'])] = 1
lisse = np.convolve(masque, np.ones(9600) / 9600, 'same')
if NOM == 'camion':  # rue de jour derrière les vitres : rumeur grave, voitures qui passent
    piste += lisse * sosfilt(butter(2, [45, 260], 'bandpass', fs=SR, output='sos'), rng.normal(0, 1, n)) * 0.034
    for i, f0 in [(60, 700), (430, 520), (P['fin3d'] + 30, 620)]:
        d = 2.6; m = int(d * SR); t = np.arange(m) / SR; v = sosfilt(butter(2, [90, f0], 'bandpass', fs=SR, output='sos'), rng.normal(0, 1, m)) * np.sin(np.pi * t / d) ** 2
        poser(v, i, 0.09)
    rond = quand(2, 'oublié')
    poser(note(1319, 0.2), 4, 0.12); poser(gratte(0.75), rond, 0.55); poser(choc(), rond + 48, 0.35)
    poser(souffle(0.4, 200, 1200), P['plans'][1]['a'] - 10, 0.22); poser(souffle(0.4, 200, 1200), L[3]['a'] - 8, 0.2)
    poser(gratte(0.12), P['plans'][2]['a'] + 2, 0.4); poser(clic(0.05, 1300), P['plans'][2]['a'] + 16, 0.7); poser(choc(), quand(4, 'il est pour') + 4, 0.4)
elif NOM == 'peintre':  # salon vide le jour, puis la nuit : souffle de pièce, tic-tac le soir, un son par message
    piste += lisse * sosfilt(butter(2, [70, 520], 'bandpass', fs=SR, output='sos'), rng.normal(0, 1, n)) * 0.018
    message = lambda i, g=0.3: (poser(note(988, 0.16), i, g), poser(note(1319, 0.32), i + 6, g), poser(vibre(0.2), i, g * 0.8))
    poser(souffle(1.1, 160, 900), 6, 0.2); message(14, 0.24)
    A2 = P['plans'][1]['a']; poser(souffle(0.35, 200, 1500), A2 - 10, 0.25); poser(pop(620), A2 + 8, 0.3); poser(pop(760), A2 + 30, 0.25)
    message(quand(2, "J'ai pas") - 6, 0.26); message(L[3]['a'] - 2, 0.34); poser(choc(), L[3]['a'] + 6, 0.5)
    N = P['plans'][2]; poser(souffle(0.6, 900, 140), N['a'] - 14, 0.34); poser(clic(0.05, 1300), N['a'] + 3, 1.0)
    for k, i in enumerate(range(N['a'] + 40, N['b'], 60)): poser(clic(0.03, 2100 if k % 2 else 1700), i, 0.2)
    E2 = quand(8, 'Tu l'); poser(souffle(0.45, 500, 4500), E2 + 4, 0.4); message(E2 + 22, 0.24)
    poser(choc(), quand(4, "J'allume"), 0.32); poser(tinte(), P['fin3d'] + 10, 0.22)
elif NOM == 'reveillon':  # la table en fête (rumeur, couverts : BigSoundBank, CC0) contre l'atelier silencieux
    B = '/home/user/pub3d/786/sons/'; lit = lambda k: sf.read(f'{B}{k}.wav')[0]
    def fete(a, b, g, d0):  # rumeur de repas entre deux images
        x = sosfilt(butter(2, [120, 4200], 'bandpass', fs=SR, output='sos'), lit('3376'))[int(d0 * SR):][:fr(b - a)]; k = int(.12 * SR); x = x / np.sqrt((x ** 2).mean()); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k); poser(x, a, g)
    def objet(k, a, d, i, g):
        x = lit(k)[int(a * SR):int((a + d) * SR)]; j = int(np.argmax(np.abs(x) > .3 * np.abs(x).max())); x = x[max(0, j - 100):]; x = x / np.abs(x).max(); x[-2000:] *= np.linspace(1, 0, 2000); poser(x, i, g)
    p1, p2, p4, p5 = P['plans']
    fete(0, p1['b'], .030, 12); objet('1191', 14.0, .6, 10, .16); objet('1191', 4.2, .6, 118, .12); poser(tinte(), 60, .10)
    N = p2['b'] - p2['a']; x = sosfilt(butter(2, [60, 420], 'bandpass', fs=SR, output='sos'), rng.normal(0, 1, fr(p4['b'] - p2['a']))) * .020; poser(x, p2['a'], 1)
    for k, i in enumerate(range(p2['a'] + 24, p4['b'], 60)): poser(clic(0.03, 2100 if k % 2 else 1700), i, 0.2)
    poser(souffle(0.5, 1400, 160), p2['a'] - 12, 0.32); poser(choc(), p2['a'], 0.35)
    message = lambda i, g=0.3: (poser(note(988, 0.16), i, g), poser(note(1319, 0.32), i + 6, g), poser(vibre(0.3), i, g * 1.1))
    message(quand(2, 'Ils sont') - 4, 0.26); message(quand(2, "Ils m'att") + 16, 0.32); poser(choc(), quand(2, "Ils m'att") + 24, 0.45)
    poser(souffle(0.35, 200, 900), p4['a'] - 12, 0.22); poser(gratte(0.8), p4['a'] + 4, 0.30); poser(clic(0.05, 1300), p4['a'] + 70, 0.5)
    for i in [8, 20, 29, 44, 53]: poser(clic(0.03, 1500), quand(4, 'et je recompte') + i, 0.32)
    E2 = quand(8, 'Tu l'); poser(souffle(0.45, 500, 4500), E2 + 4, 0.4); poser(note(1319, 0.2), E2 + 22, 0.2)
    fete(p5['a'], p5['b'], .034, 24); poser(tinte(), p5['a'] + 10, 0.24); objet('1191', 9.0, .6, p5['a'] + 90, .14); poser(tinte(), p5['b'] - 40, 0.18)
else:
    # ambiance de nuit : souffle de pièce et tic-tac discret pendant les plans réels
    amb = sosfilt(butter(2, [60, 420], 'bandpass', fs=SR, output='sos'), rng.normal(0, 1, n)) * 0.022
    piste += amb * lisse
    for debut, fin in [(30, P['tel']), (P['fin3d'], P['carton'])]:
        for k, i in enumerate(range(debut, fin, 60)):
            poser(clic(0.03, 2100 if k % 2 else 1700), i, 0.16)
    # plans réels
    poser(vibre(), P['allume'], 0.42); poser(vibre(), P['allume'] + 28, 0.36); poser(note(1319, 0.2), P['allume'], 0.16)
    for x in P['plans'][2:4]:
        poser(souffle(0.35, 200, 900), x['a'] - 12, 0.22)
    for i in [8, 20, 29, 44, 53]:  # calculatrice
        poser(clic(0.03, 1500), L[3]['a'] + i, 0.35)
# téléphone en 3D
ouvre, dicte, chiffre = quand(5, 'Aplomb') - 6, L[6]['a'] - 8, L[6]['b'] + 44
doc, retour, signer = chiffre + 39, quand(8, 'ton client') - 14, quand(8, 'signe') - 4
valide = L[8]['b'] + 8
poser(souffle(0.6, 250, 3500), P['tel'], 0.4)
poser(pop(), ouvre, 0.3); poser(note(784, 0.3), ouvre + 4, 0.16); poser(note(1175, 0.45), ouvre + 11, 0.16)
poser(clic(0.04, 2200), dicte, 0.8); poser(note(1047, 0.12), dicte + 2, 0.2); poser(note(1319, 0.14), dicte + 8, 0.2)
poser(note(1319, 0.12), L[6]['b'] + 4, 0.2); poser(note(1047, 0.14), L[6]['b'] + 10, 0.2)
poser(clic(0.04, 2200), chiffre, 0.9); poser(souffle(0.7, 300, 5000), chiffre + 4, 0.35)
poser(souffle(0.5, 400, 2600), doc, 0.4)
for i in range(6 if NOM == 'camion' else 5):
    poser(gratte(0.13), doc + 16 + 9 * i, 0.22); poser(clic(0.03, 1500 + 200 * i), doc + 16 + 9 * i, 0.4)
for k, i in enumerate(range(L[7]['a'], L[7]['a'] + 40, 4)):
    poser(clic(0.025, 1800 + 120 * k), i, 0.3)
poser(tinte(), L[7]['a'] + 42, 0.4)
poser(pop(), L[8]['a'], 0.25); poser(souffle(0.5, 2500, 400), retour, 0.35)
poser(gratte((valide - 14 - signer) / 60), signer, 0.28)
poser(clic(0.04, 2200), valide, 0.9); poser(souffle(0.45, 400, 2600), valide + 14, 0.4)
poser(choc(), valide + 38, 0.55); poser(note(1047, 0.25), valide + 40, 0.2); poser(note(1568, 0.45), valide + 47, 0.22)
# la lampe s'éteint, puis le carton final
if 'coupe' in P:
    poser(clic(0.05, 1300), P['coupe'] - 3, 1.5); poser(clic(0.04, 2600), P['coupe'], 1.2)
F = P['carton']
poser(souffle(0.6, 250, 4000), F - 14, 0.4); poser(pop(), F + 2, 0.3)
for m in ['Quatorze', 'sans']:
    poser(pop(), quand(11, m) - 6, 0.3)
poser(pop(900), L[11]['b'] - 6, 0.3); poser(note(1047, 0.25), L[11]['b'] - 2, 0.2); poser(note(1568, 0.5), L[11]['b'] + 5, 0.2)

voix, sr = sf.read(f'public/{NOM}.wav')
voix = voix.mean(axis=1) if voix.ndim > 1 else voix
assert sr == SR
for l in L[:11]:  # Samir est au téléphone (haut-parleur)
    if l['qui'] == 'B':
        x, y = fr(l['a'] - 8), fr(l['b'] + 8)
        voix[x:y] = 1.15 * sosfilt(butter(2, [260, 4300], 'bandpass', fs=SR, output='sos'), voix[x:y]) + 0.12 * voix[x:y]
n = min(len(voix), len(piste))
mix = piste.copy(); mix[:n] += voix[:n]
sf.write('/tmp/mix-brut-pub.wav', np.stack([mix, mix], 1) * 0.5, SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/mix-brut-pub.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9', '-ar', '48000', f'public/mix-{NOM}.wav'], check=True)
print(f'public/mix-{NOM}.wav')
