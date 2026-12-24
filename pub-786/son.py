"""Bande-son de la pub « 786 » : voix d'origine nettoyée + vrais bruits de cuisine (BigSoundBank, CC0), pas de musique. Sortie public/son.wav, -14 LUFS."""
import re, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from pedalboard import Pedalboard, Reverb

C = open('src/contenu.ts').read(); D = '/home/user/pub3d/786/'
T = {a: float(b) for a, b in re.findall(r"(\w+): (\d+\.?\d*)", re.search(r"T = \{(.*?)\}", C).group(1))}
val = lambda s: T[s[2:].split(' ')[0]] - (0.3 if '- 0.3' in s else 0) if s.startswith('T.') else float(s)
COUPES = [val(s) for s in re.findall(r"\{ t: ([^,]+), clip", C)]
VOIX = [(a, float(b)) for a, b in re.findall(r"\['(v\w+)', ([\d.]+)\]", C)]
SR, DUR = 48000, float(re.search(r"DUREE = ([\d.]+)", C).group(1)); N = int(SR * DUR); rng = np.random.default_rng(7)
fond, bruits, voix, mouille = (np.zeros((N, 2)) for _ in range(4))
filtre = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], 'bandpass', fs=SR, output='sos'), x)

def pose(s, t, g=1.0, pan=0.0, rev=0.2, bus=bruits):
    s = np.stack([s * np.sqrt((1 - pan) / 2), s * np.sqrt((1 + pan) / 2)], 1) * 1.414 * g; i = max(0, int(t * SR)); n = min(len(s), N - i)
    if n > 0: bus[i:i + n] += s[:n]; mouille[i:i + n] += s[:n] * rev
def bsb(n, a, d, lo=80, hi=15000, norme='pic'):
    x = filtre(sf.read(f'{D}sons/{n}.wav')[0], lo, hi)[int(a * SR):int((a + d) * SR)]; k = min(len(x) // 4, int(.02 * SR)); x[:k // 8] *= np.linspace(0, 1, k // 8); x[-k:] *= np.linspace(1, 0, k)
    return x / (np.abs(x).max() if norme == 'pic' else np.sqrt((x ** 2).mean()) * 8)
def ken(n):
    x, sr = sf.read(f'../assets/sfx-kenney/{n}.wav', always_2d=True); x = x.mean(1); x = resample_poly(x, SR, sr) if sr != SR else x; return x / np.abs(x).max()
def ton(x, r): return np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)
def souffle(d, f0, f1, pic=0.6):
    n = int(d * SR); b = rng.standard_normal(n); u = np.arange(n) / n; o = np.zeros(n); K = 12
    for k in range(K): f = f0 * (f1 / f0) ** (k / (K - 1)); o += filtre(b, f * 0.75, min(f * 1.33, 20000)) * np.exp(-(((u - k / (K - 1)) * K / 1.6) ** 2))
    return o * np.where(u < pic, (u / pic) ** 2, ((1 - u) / (1 - pic)) ** 1.5) / (np.abs(o).max() + 1e-9)
def coup(f0=50, d=0.5, dur=0.13):
    t = np.arange(int(d * SR)) / SR; f = f0 + f0 * 2.2 * np.exp(-t / 0.028)
    return 0.75 * np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / dur)) + 0.25 * filtre(rng.standard_normal(len(t)), 1500, 7000) * np.exp(-t / 0.011)
def premier(x, seuil=0.25):  # commence pile sur l'attaque
    i = int(np.argmax(np.abs(x) > seuil * np.abs(x).max())); return x[max(0, i - 120):]

pop, clic, cloche = ken('drop_002'), ken('click_002'), ken('impactBell_heavy_000')
assiette, petite, couvert, poele = premier(bsb('1189', 0, 35)), premier(bsb('1190', 0, 24)), premier(bsb('1191', 0, 17)), bsb('0143', 0, 6.4, 200, 15000, 'moy')
assiette, petite, couvert = assiette[:int(.9 * SR)], petite[:int(.7 * SR)], couvert[:int(.5 * SR)]
for x in (assiette, petite, couvert): x[-4000:] *= np.linspace(1, 0, 4000)

# fond : salle, puis friture pendant les plats
salle = bsb('3376', 4, DUR, 120, 6000, 'moy'); pose(salle * np.interp(np.arange(len(salle)) / SR, [0, .5, DUR - .6, DUR], [.6, 1, 1, .5]), 0, 0.10, 0, 0, fond)
fr = np.concatenate([bsb('2507', 3, 24, 250, 15000, 'moy')]); m = int((T['vote'] - T['plats'] + .1) * SR); fr = np.resize(fr, m); pose(fr * np.interp(np.arange(m) / SR, [0, .25, m / SR - .3, m / SR], [0, 1, 1, 0]), T['plats'], 0.17, 0.1, 0, fond)
# accroche : grésillement + trois coups
pose(poele[:int(1.25 * SR)] * np.interp(np.arange(int(1.25 * SR)) / SR, [0, .03, .9, 1.25], [0, 1.4, 1, 0]), 0, 0.75)
for t, f in ((0, 52), (0.38, 56), (0.74, 62)): pose(coup(f), t, 0.8); pose(assiette, t, 0.35, 0.2)
TITRES = [T[k] for k in ('plats', 'bao', 'smash', 'korean', 'escalope', 'bavette', 'magistral')]
for i, t in enumerate(COUPES[3:]):
    if t in TITRES:
        pose(souffle(0.34, 380, 3800, 0.7), t - 0.24, 0.55, (-1) ** i * 0.3); pose(coup(50 if t != T['magistral'] else 42, .7, .15 if t != T['magistral'] else .26), t, 0.75 if t != T['magistral'] else 1.0)
        pose([assiette, petite, assiette, petite][i % 4], t + 0.01, 0.5, 0.15); pose(poele[int(.3 * SR):int(1.1 * SR)] * np.linspace(1, 0, int(1.1 * SR) - int(.3 * SR)) ** 2, t, 0.32); pose(ton(pop, 1 + .05 * TITRES.index(t)), t + 0.2, 0.34, -0.3)
    elif T['encore'] <= t < T['gourmands']: pose(coup(56 + 5 * i % 12, .3, .08), t, 0.6); pose(petite if i % 2 else couvert, t, 0.4, (-1) ** i * .4)
    else: pose(souffle(0.24, 700, 4200, 0.6), t - 0.13, 0.34, (-1) ** i * 0.35); pose(coup(66, .22, .05), t, 0.28)
pose(souffle(0.6, 300, 2600, 0.5), T['marche'] - 0.05, 0.55, -0.4); pose(souffle(0.3, 600, 3000, 0.5), T['marche'] + 0.08, 0.35, 0.4)
pose(cloche, T['logo'] + 0.03, 0.22, 0, 0.5)
for t, r in ((T['ville'] + 0.18, 1), (T['pince'] + 0.05, 1.2), (T['adresse'] + 0.34, 0.95), (T['adresse'] + 0.7, 1.25)): pose(ton(pop, r), t, 0.42)
papier = bsb('0785', 1, 0.7, 300, 14000)
for t in (T['plats'] - 0.28, T['vote'] - 0.2, T['adresse'] - 0.3): pose(papier, t, 0.4); pose(souffle(0.42, 500, 5200, 0.55), t, 0.32)
for n in range(7): pose(ton(pop, 0.85 + n * 0.09), T['vote'] + 0.24 + n * 0.075, 0.36, (n % 3 - 1) * 0.4)
pose(ton(pop, 1.6), T['vote'] + 0.86, 0.34); pose(clic, T['adresse'] + 1.42, 0.8); pose(cloche, T['adresse'] + 1.47, 0.26, 0, 0.6)
# voix
for n, t in VOIX: pose(sf.read(f'{D}voix/{n}.wav')[0], t, 1.0, 0, 0.05, voix)
env = np.abs(voix).max(1); env = uniform_filter1d(maximum_filter1d(env, int(.16 * SR)), int(.09 * SR)); duck = 1 - 0.8 * np.clip(env / 0.12, 0, 1)
rv = Pedalboard([Reverb(room_size=.22, damping=.6, wet_level=1, dry_level=0)])(mouille.T.astype(np.float32), SR).T
x = voix * 1.25 + bruits * (0.2 + 0.8 * duck)[:, None] + fond * duck[:, None] + rv * 0.5
def limite(x, p, rel=0.06):
    e = maximum_filter1d(np.abs(x).max(1), int(.006 * SR)); g = np.minimum(1, p / np.maximum(e, 1e-9)); g = np.minimum(uniform_filter1d(g, int(.004 * SR)), g); a = np.exp(-1 / (rel * SR)); o = np.empty_like(g); v = 1.0
    for i, q in enumerate(g): v = q if q < v else q + (v - q) * a; o[i] = v
    return x * o[:, None]
mt = pyln.Meter(SR)
for _ in range(3): x = x * 10 ** ((-14 - mt.integrated_loudness(x)) / 20); x = limite(x, 10 ** (-1.6 / 20))
k = int(.004 * SR); x[:k] *= np.linspace(0, 1, k)[:, None]; x[-k:] *= np.linspace(1, 0, k)[:, None]
sf.write('public/son.wav', x, SR, subtype='PCM_24'); vx = np.sqrt((voix[env > .05] ** 2).mean()); print('LUFS', round(mt.integrated_loudness(x), 1), 'crête', round(20 * np.log10(np.abs(x).max()), 1))
b = (x - 0)[env > .05]; print('voix/bruits pendant la parole :', round(20 * np.log10(np.sqrt((voix[env > .05] ** 2).mean()) * 1.25 / np.sqrt(((bruits * (0.2 + 0.8 * duck)[:, None] + fond * duck[:, None])[env > .05] ** 2).mean())), 1), 'dB')
