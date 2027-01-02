"""Bruitages de la pub du portfolio, calés sur contenu.ts (mêmes secondes). Pas de musique. Sortie public/son.wav, -14 LUFS."""
import re, subprocess, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from pedalboard import Pedalboard, Reverb

C = open('src/contenu.ts').read()
T = {a: float(b) for a, b in re.findall(r"(\w+): (\d+\.?\d*)", re.search(r"T = \{(.*?)\}", C).group(1))}
SR, DUR = 48000, float(re.search(r"DUREE = ([\d.]+)", C).group(1))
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
    return 0.6 * np.tanh(1.8 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / dur)) + 0.2 * filtre(rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t / 0.012)

def note(m, d=1.2):
    t = np.arange(int(d * SR)) / SR; f = 440 * 2 ** ((m - 69) / 12)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t / 0.35) + 0.25 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t / 0.06)) * np.minimum(1, t / 0.002)


SONS = '/home/user/pub3d/toit3/sons/'
def bsb(n, a, d, lo=60, hi=16000):
    p = f'out/{n}.wav'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(a), '-t', str(d), '-i', f'{SONS}{n}.mp3', '-ar', str(SR), p], check=True)
    x = filtre(sf.read(p, always_2d=True)[0].mean(1), lo, hi); return np.tanh(x / np.sqrt((x ** 2).mean()) / 5)
def forme(x, ts, vs): return x * np.interp(np.arange(len(x)) / SR, ts, vs)
def assiette(g=1.0, d=1.4, f0=930):
    t = np.arange(int(d * SR)) / SR; s = sum(a * np.sin(2 * np.pi * f0 * r * t + p) * np.exp(-t / q) for r, a, q, p in ((1, .5, .16, 0), (2.41, 1, .2, 1), (3.93, .7, .13, 2), (5.6, .5, .09, .5), (7.7, .3, .05, 1)))
    return g * (s + 0.9 * filtre(rng.standard_normal(len(t)), 1800, 9000) * np.exp(-t / 0.008)) / 3
def bruit(d, lo, hi): return filtre(rng.standard_normal(int(d * SR)), lo, hi)
def neon(d):
    t = np.arange(int(d * SR)) / SR; return np.tanh(3 * np.sin(2 * np.pi * 100 * t)) * 0.4 + 0.3 * np.sin(2 * np.pi * 300 * t) + 0.12 * bruit(d, 2500, 7000)[:len(t)]
def bois(f=210, d=0.3):
    t = np.arange(int(d * SR)) / SR; return np.sin(2 * np.pi * f * t) * np.exp(-t / 0.035) + 0.6 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-t / 0.018) + 0.5 * filtre(rng.standard_normal(len(t)), 900, 5000) * np.exp(-t / 0.01)

tic, clic, pop, cloche = ken('click_002'), ken('click_001'), ken('drop_002'), ken('impactBell_heavy_000')
P = T['plat']
# la Terre : souffle grave, lettres, cible, chute
g = bruit(P + 0.2, 35, 130); g /= np.abs(g).max(); pose(forme(g, [0, 0.4, 2.6, 5.6, P, P + 0.15], [0.05, 0.2, 0.2, 0.5, 0.45, 0]), 0, 0.6)
v = np.zeros(int(3.9 * SR)); u = np.linspace(0, 1, len(v)); b = rng.standard_normal(len(v))
for i in range(12):
    f = 260 * 13 ** (i / 11); v += filtre(b, f * 0.75, min(f * 1.35, 9000)) * np.exp(-((u - i / 11) * 7) ** 2)
pose(forme(v / np.abs(v).max(), [0, 1.2, 2.9, 3.65, 3.9], [0, 0.1, 0.42, 0.85, 0]), P - 3.8, 0.85)
for i in range(13): pose(tic, 0.27 + i * 0.022, 0.2, (i - 6) / 9); pose(tic, 0.64 + i * 0.022, 0.2, (i - 6) / 9)
pose(coup(58, 0.6, 0.14), 0.02, 0.5); pose(pop, 1.36, 0.45)
for i in range(3): pose(note(88, 0.9), 1.6 + i * 1.15, 0.1 - i * 0.02, 0, 0.7)
pose(souffle(0.55, 300, 3200, 0.8), P - 0.53, 0.8)
pose(assiette(), P, 0.95, 0, 0.35); pose(coup(56, 0.6, 0.13), P, 0.95); pose(assiette(1, 0.6, 1010), P + 0.13, 0.22, 0.2)
pose(souffle(0.6, 700, 3600, 0.35), P + 0.02, 0.4)
for i, c in enumerate((0.6, 1.467, 2.333)): pose(clic, P + c, 0.65); pose(souffle(0.42, 500, 2200, 0.4), P + c + 0.04, 0.42, 0.5 - i * 0.3); pose(assiette(1, 0.6, 1050 + 90 * i), P + c + 0.36, 0.2, -0.2)
# visites : une descente par arrêt
def descente(t0, pan=0.0, g=0.55): pose(souffle(0.36, 420, 2600, 0.45), t0 - 0.02, g, pan); pose(coup(70, 0.3, 0.05), t0 + 0.24, 0.32 * g / 0.55, pan)
R0 = T['tourResto']
for i, f in enumerate((0, 44, 88, 132)): descente(R0 + f / 60, (-1) ** i * 0.25)
pose(assiette(1, 0.6, 980), R0 + 146 / 60, 0.25)
H0 = T['tourHotel']; pose(coup(48, 0.8, 0.2), H0, 0.38)
for i, m in enumerate((71, 76, 80, 83)): pose(note(m, 1.8), H0 + 0.02 + i * 0.05, 0.17, -0.4 + i * 0.27, 0.8)
for i, f in enumerate((27, 65, 105)):
    descente(H0 + f / 60, (-1) ** i * 0.25, 0.36)
    if i < 2: [pose(tic, H0 + (f + 1 + j * 2.4) / 60, 0.26, (-1) ** j * 0.3) for j in range(7)]
pose(note(76, 1.2), H0 + 82 / 60, 0.1, 0.2, 0.8); pose(souffle(0.6, 280, 3400, 0.84), H0 + 132 / 60, 0.6)
V0 = T['tourToit']
for i, f in enumerate((0, 84, 125)): descente(V0 + f / 60, (-1) ** i * 0.25)
pose(clic, V0 + 26 / 60, 0.7); pose(note(81, 1.0), V0 + 30 / 60, 0.14, 0.2, 0.7); pose(souffle(0.42, 420, 1600, 0.5), V0 + 34 / 60, 0.3)
for j in range(11): pose(tic, V0 + (34 + j * 1.6) / 60, 0.2 + 0.012 * j, 0.15)
pose(note(85, 1.2), V0 + 52 / 60, 0.17, 0.1, 0.7)
# l'assiette devient soleil
E0 = T['envol']; h = T['hotel']; pose(assiette(1, 0.7, 860), E0, 0.3); pose(souffle(0.7, 350, 2800, 0.6), E0 + 0.05, 0.6)
r = bruit(0.75, 50, 420); pose(forme(r / np.abs(r).max(), [0, 0.3, 0.75], [0, 1, 0]), E0 + 0.15, 0.6)
for i, m in enumerate((76, 83, 88)): pose(note(m, 1.8), h - 0.02 + i * 0.05, 0.2, -0.4 + i * 0.4, 0.8)
# hôtel : vent et horloge qui s'accélère
w = bruit(5.6, 250, 1100); w /= np.abs(w).max(); tw = np.arange(len(w)) / SR
pose(forme(w * (0.6 + 0.4 * np.sin(tw * 1.9)), [0, 0.6, 4.6, 5.4, 5.6], [0, 0.16, 0.2, 0.05, 0]), h, 1, 0, 0.1)
x = h + 0.12
while x < T['zoomHotel']: a = (x - h) / 4.9; pose(tic, x, 0.2 + 0.1 * np.sin(np.pi * a), 0.25 * (-1) ** int(x * 50)); x += 0.17 - 0.09 * np.sin(np.pi * min(1, a))
pose(note(64, 2.2), h + 4.15, 0.12, 0, 0.8); pose(note(71, 2.2), h + 4.22, 0.1, 0, 0.8)
# fenêtre puis lucarne, pluie, orage, neige, soleil
z = T['zoomHotel']; to = T['toit']; pose(souffle(0.62, 250, 3600, 0.82), z, 0.8); pose(coup(48, 0.8, 0.2), to, 0.85); pose(souffle(0.6, 2600, 400, 0.2), to, 0.5)
pl = bsb('1289', 12, 5.0, 180, 14000); pose(forme(pl, [0, 0.35, 1.7, 2.1, 3.2, 3.75, 4.6, 5], [0, 0.6, 0.6, 0.9, 0.9, 0.7, 0, 0]), to, 0.62, 0, 0.05)
pose(forme(bsb('1289', 20, 0.95, 180, 14000), [0, 0.15, 0.7, 0.95], [0, 1, 0.9, 0]), V0 + 92 / 60, 0.42, 0, 0.05)
s0 = to + 0.1; te = bsb('3114', 0, 5, 55, 9000)
pose(clic, s0 + 95 / 60, 0.5)
for f, q in ((106, 1.0), (150, 0.55)): e = bruit(0.5, 1500, 12000); pose(e * np.exp(-np.arange(len(e)) / SR / 0.05) / np.abs(e).max(), s0 + f / 60, 0.4 * q); pose(coup(38, 1.2, 0.35), s0 + f / 60 + 0.04, 0.36 * q, 0, 0.5)
pose(forme(te, [0, 0.05, 1.5, 2.4, 5], [0, 1, 0.55, 0, 0]), s0 + 106 / 60 + 0.05, 0.33, 0, 0.3)
pose(clic, s0 + 190 / 60, 0.5); w = bruit(1.9, 350, 1400); pose(forme(w / np.abs(w).max(), [0, 0.6, 1.3, 1.9], [0, 0.18, 0.16, 0]), s0 + 3.1, 1, 0, 0.3)
for i in range(7): pose(note(93 + [0, 3, 7, 10, 5, 12, 8][i], 0.9), s0 + 3.35 + i * 0.19, 0.045, (-1) ** i * 0.6, 0.9)
pose(clic, s0 + 290 / 60, 0.5)
for i, m in enumerate((69, 76, 81)): pose(note(m, 1.5), s0 + 4.95 + i * 0.06, 0.15, -0.3 + i * 0.3, 0.7)
pose(souffle(0.5, 500, 2400, 0.5), s0 + 372 / 60, 0.55)
for i in range(6): pose(bois(150 + i * 26), s0 + 6.78 + i * 0.13, 0.5, (-1) ** i * 0.35); pose(souffle(0.2, 600, 1800, 0.6), s0 + 6.68 + i * 0.13, 0.18, (-1) ** i * 0.35)
pose(souffle(0.58, 280, 3400, 0.86), T['zoomToit'] - 0.02, 0.85)
# carrosserie : les néons s'allument, la lumière passe, trois bosses, « Nous non plus »
A = T['auto']; pose(coup(40, 1.1, 0.35), A, 0.8, 0, 0.5)
for i in range(24):
    a = A + 0.16 + 0.9 * i / 23 + 0.05 * ((i * 7) % 5) / 5; pose(ken('tick_002') if i % 2 else tic, a, 0.3, -0.7 + 1.4 * i / 23)
    if i % 3 == 0: pose(forme(neon(0.3), [0, 0.02, 0.08, 0.12, 0.3], [0, 1, 0.1, 0.8, 0]), a, 0.11, -0.7 + 1.4 * i / 23)
pose(forme(neon(5.2), [0, 1.2, 4.6, 5.2], [0, 1, 1, 0]), A + 0.2, 0.035, 0, 0.1); pose(coup(46, 0.9, 0.25), A + 0.8, 0.6)
pose(souffle(1.5, 400, 1500, 0.5), A + 1.05, 0.28, -0.2)
for i, f in enumerate((170, 205, 240)): pose(coup(120 + 25 * i, 0.3, 0.05), A + f / 60, 0.5); pose(pop, A + f / 60, 0.6, -0.3 + i * 0.3); pose(note(74 + i * 4, 0.9), A + f / 60 + 0.1, 0.14, -0.3 + i * 0.3, 0.6)
for m in (69, 76, 81, 85): pose(note(m, 1.6), A + 4.92, 0.13, (m - 77) / 20, 0.7)
# teintes : pistolet à peinture, puis la vague lilas
te_ = T['teinte']; pose(souffle(0.42, 400, 2600, 0.55), te_ - 0.22, 0.6)
for f in (10, 52, 94): pose(clic, te_ + f / 60, 0.5); e = bruit(0.72, 3000, 14000); pose(forme(e / np.abs(e).max(), [0, 0.05, 0.5, 0.72], [0, 1, 0.8, 0]), te_ + f / 60 + 0.04, 0.24, -0.5 + f / 100)
F = T['flot']; pose(souffle(0.95, 260, 2400, 0.45), F, 0.95); e = bruit(0.95, 120, 700); pose(forme(e / np.abs(e).max(), [0, 0.3, 0.95], [0, 1, 0]), F, 0.55)
# menuisier : la bibliothèque s'étire, change de bois
B = T['bois']
for i in range(9): pose(bois(260 - i * 9), B + 0.2 + i * 0.085, 0.26, -0.3 + i * 0.07)
for i in range(7): pose(bois(200 + i * 16), B + 0.86 + i * 0.09, 0.24, 0.1)
pose(clic, B + 98 / 60, 0.6); pose(souffle(0.7, 900, 300, 0.4), B + 1.66, 0.3); pose(bois(120, 0.4), B + 2.35, 0.5)
# les casiers, la case qui s'allume, le jaune
K = T['casiers']
for r in range(6): pose(bois(190 - r * 14), K + 0.12 + r * 0.055, 0.5, (-1) ** r * 0.5)
pose(souffle(0.75, 260, 3200, 0.6), T['plonge'], 0.85); pose(coup(46, 0.9, 0.25), T['plonge'] + 0.62, 0.85, 0, 0.45)
for r in range(5): pose(ken('drop_003'), T['plonge'] + 0.42 + r * 0.07, 0.24, -0.3)
L = T['lampe']; pose(ken('switch_002'), L, 0.85); pose(forme(neon(1.0), [0, 0.04, 0.06, 0.1, 0.8, 1], [0, 1, 0, 0.8, 0.5, 0]), L, 0.12); pose(cloche, L + 0.1, 0.16, 0, 0.7)
for i in range(13): pose(tic, L + 0.14 + i * 0.018, 0.18, (i - 6) / 9)
J = T['jaune']; pose(souffle(0.5, 320, 3400, 0.72), J - 0.06, 0.8); pose(coup(44, 1.0, 0.28), J + 0.36, 0.95, 0, 0.45)
X = T['prix']
for i in range(7): pose(tic, X + 0.16 + i * 0.03, 0.26, (i - 3) / 6)
pose(coup(54, 0.7, 0.18), X + 0.34, 0.8, 0, 0.35); pose(ken('handleCoins2'), X + 0.3, 0.2, 0.2)
M = T['marque']; pose(souffle(0.35, 500, 2600, 0.6), M - 0.1, 0.4)
for i, m in enumerate((69, 73, 76, 81)): pose(note(m, 1.7), M + 0.24 + i * 0.055, 0.2, 0.4 - i * 0.2, 0.7)
pose(pop, M + 0.4, 0.5); Z = T['ferme']; pose(clic, Z - 0.18, 0.7); pose(souffle(0.52, 3200, 380, 0.75), Z - 0.02, 0.7); pose(pop, Z + 0.5, 0.45)

rv = Pedalboard([Reverb(room_size=0.55, damping=0.5, wet_level=1.0, dry_level=0.0)])
m2 = np.concatenate([mouille, mouille]); x = sec + rv(m2.T.astype(np.float32), SR).T[N:] * 0.6
def limite(x, p=10 ** (-3.4 / 20), rel=0.06):
    e = np.maximum(1, np.abs(x).max(1) / p); L = int(0.004 * SR); g = np.empty(N); c = 1.0; a = np.exp(-1 / (rel * SR))
    av = np.lib.stride_tricks.sliding_window_view(np.pad(e, (0, L - 1), mode='edge'), L).max(1)
    for i in range(N): c = max(av[i], 1 + (c - 1) * a); g[i] = c
    return x / np.convolve(np.pad(g, (L // 2, L - 1 - L // 2), mode='edge'), np.ones(L) / L, 'valid')[:, None]
mt = pyln.Meter(SR)
for _ in range(5): x = limite(x * 10 ** ((-14 - mt.integrated_loudness(x)) / 20))
sf.write('public/son.wav', x, SR, subtype='PCM_24'); print('LUFS', round(mt.integrated_loudness(x), 1), 'crête', round(20 * np.log10(np.abs(x).max()), 1))
