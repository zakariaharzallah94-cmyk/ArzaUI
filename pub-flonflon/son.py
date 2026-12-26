"""Bruitages de la pub Flonflon, calés sur les temps T de src/Film.tsx. Pas de musique. Sortie public/son.wav, -14 LUFS.
Vrais enregistrements : BigSoundBank (canette 0116, soda 0117 et 0230, choc de métal 0796, bouteilles 0487, bulles 1074, gouttes 1382, passage 0128, cassette 0566...), wyzowl/sfx-kit et Kenney, tous CC0."""
import glob, os, re, sys, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from pedalboard import Pedalboard, Reverb
os.chdir(os.path.dirname(os.path.abspath(__file__)))
C = open('src/Film.tsx').read(); T = {a: float(b) for a, b in re.findall(r"(\w+): (\d+\.?\d*)", re.search(r"const T = \{(.*?)\n\};", C, re.S).group(1))}
SR, DUR = 48000, float(re.search(r"DUREE = ([\d.]+)", C).group(1)); N = int(SR * DUR); rng = np.random.default_rng(3)
sec, mouille, geles, gelem = (np.zeros((N, 2)) for _ in range(4)); PISTE = [sec, mouille]
def filtre(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
RY = [(float(a), float(b)) for a, b in re.findall(r"\[([\d.]+), ([\d.]+)\]", re.search(r"RYTHME = \[(.*?)\];", C).group(1))]
film = lambda t: float(np.interp(t, [b for _, b in RY], [a for a, _ in RY]))  # temps de la scène -> temps du film
def pose(s, t, g=1., pan=0., rev=.2):
    t = film(t) if t >= 0 else t
    s = np.stack([s * np.sqrt((1 - pan) / 2), s * np.sqrt((1 + pan) / 2)], 1) * 1.414 * g; i = int(t * SR) % N
    for bus, q in ((PISTE[0], 1.), (PISTE[1], rev)):
        n = min(len(s), N - i); bus[i:i + n] += s[:n] * q
        if n < len(s): bus[:len(s) - n] += s[n:] * q
def egal(x):
    e = np.sqrt(np.convolve(x ** 2, np.ones(2400) / 2400, 'same').max()) + 1e-9; return np.tanh(x * .22 / e / .9) * .9
KIT = {os.path.basename(p)[:-4]: p for p in glob.glob('/home/user/wyzowl/sfx-kit/sounds/*/*.wav')}; MEM = {}
def lit(p):
    if p not in MEM: x, sr = sf.read(p, always_2d=True); x = x.mean(1); MEM[p] = resample_poly(x, SR, sr) if sr != SR else x
    return MEM[p]
vite = lambda x, v: x if v == 1 else np.interp(np.arange(0, len(x) - 1, v), np.arange(len(x)), x)
def k(n, v=1., a=0, d=None): x = vite(lit(KIT[n])[int(a * SR):], v); return egal(x[:int(d * SR)] * np.minimum(1, (int(d * SR) - np.arange(len(x[:int(d * SR)]))) / (.05 * SR)) if d else x)
def ken(n, v=1.): return egal(vite(lit(f'../assets/sfx-kenney/{n}.wav'), v))
def b(n, a=0, d=1., v=1., fin=.06, lo=None, hi=None, deb=.002):
    x = vite(lit(f'/home/user/pub3d/flonflon/sons/{n}.mp3')[int(a * SR):int((a + d * v) * SR)], v); x = filtre(x, lo, hi) if lo else x; u = np.arange(len(x)) / SR
    return egal(x * np.minimum(1, u / deb) * np.clip((len(x) / SR - u) / fin, 0, 1))
def coup(f0=60, d=.5, dur=.12): t = np.arange(int(d * SR)) / SR; f = f0 + f0 * 1.6 * np.exp(-t / .025); return .55 * np.tanh(1.6 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / dur))
METAL = (8.37, 10.51, 11.91, 13.21, 24.66, 26.14)
def metal(j=0, v=1., d=.3): return b('0796', METAL[j % 6] - .012, d, v, .18)
def goutte(v=1.): return b('1382', (.12, 2.01, 8.72, 10.68, 12.65, 16.58, 19.48, 21.40)[int(rng.integers(8))] - .01, .22, v, .12)
def passe(v=1., d=.42): return b('0128', .03, d / 1., v, .1)
def lettres(t, n, d, g=.4, h=1.):
    """une petite frappe par lettre, qui monte un peu"""
    for i in range(n): pose(k('click-tap-medium', h * (.86 + .3 * i / max(1, n - 1)) * rng.uniform(.97, 1.03)), t + .05 + i * d, g * (.8 + .4 * rng.random()), -.5 + i / max(1, n - 1), .12)
def cale(x, t, *a, u=None):
    """pose un son pour que sa crête tombe à t"""
    e = np.convolve(np.abs(x), np.ones(960) / 960, 'same'); pose(x, t - (np.argmax(e) / SR if u is None else u), *a)

P = T['POP']
# 1. la canette tremble, on l'ouvre pour de vrai
for i in range(9): pose(metal(i, 1.5 + .05 * i, .09), .04 + .75 * (i / 9) ** .8, .1 + .035 * i, (-1) ** i * .15, .1)
pose(k('riser-1s-soft', 1.25), P - .82, .5, 0, .1)
pose(b('0116', .085, .16, 1., .05), P - .05, 1.7, 0, .3); pose(b('0116', .43, .37, 1., .16), P + .03, 2., 0, .35); pose(b('0230', .22, 1.9, 1., 1.4, 900, 15000), P + .3, .8, 0, .1)
pose(b('1074', 14.3, 1.6, 1.3, .6), P + .5, .28, .2); cale(k('whoosh-fast-soft'), P + .16, .5)
for d, p in ((.42, -.3), (.47, .3), (.52, 0)): pose(k('impact-light-soft'), P + d, .5, p)
cale(k('swipe-fast-soft'), T['L2'] + .1, .6)
for j, n in enumerate((7, 7, 9)): lettres(T['L2'] + .13 + j * .09, n, .022, .3, .9 + .1 * j); pose(k('impact-light-firm', 1. + .08 * j), T['L2'] + .22 + j * .09, .45, (-.3, .3, 0)[j])
# 2. la page défile : souffle, toile de l'auvent, tour de canette
D = T['DEFILE']; cale(k('whoosh-slow-medium', .95), D + .72, .95); pose(k('foley-fabric-slide', .8), D + .28, .75, -.3); pose(k('foley-fabric-slide', .68), D + .66, .8, .3); cale(passe(.75, .5), D + .78, .5, .2)
for i in range(14): u = i / 13; pose(k('data-tick', 1.1), D + .2 + 1.05 * (np.arcsin(2 * u - 1) / np.pi + .5), .16, .4, .05)
# 3. éclaboussure, puis tout s'arrête net
PISTE[:] = [geles, gelem]; R = T['ROUGE']
lettres(R - .05, 9, .022, .35); pose(k('props-splash', .9), R + .12, 1.1, 0, .35); cale(k('whoosh-medium-medium'), R + .3, .8); pose(b('0117', .8, .8, 1., .2), R + .15, .5, .3); cale(passe(.7, .55), R + .5, .6, -.3)
for i in range(8): pose(k('swish-soft', 1 + .06 * i), R + .3 + i * .042, .3, -.5 + i / 7, .1)
F = int(film(T['FIGE']) * SR); r = int(.018 * SR)
for x in (geles, gelem): x[F - r:F] *= np.linspace(1, 0, r)[:, None]; x[F:F + 6 * SR] = 0
PISTE[:] = [sec, mouille]; sec += geles; mouille += gelem
pose(k('mechanical-shutter-heavy', .85), T['FIGE'] - .02, .85, 0, .5); pose(coup(46, .5, .13), T['FIGE'] - .01, .8, 0, .4)
for i, d in enumerate((.42, .92, 1.42)): pose(b('1567', (3.19, 5.35, 9.70)[i] - .01, .22, 1., .1), T['FIGE'] + d, .34 + .06 * i, 0, .5)
RE = T['REPREND']; cale(k('reverse-whoosh-short-strong'), RE - .02, .75); pose(k('props-splash', 1.1), RE - .02, .8, .1); pose(k('impact-medium-soft'), RE, .7)
for i in range(8): pose(goutte(rng.uniform(.9, 1.6)), RE + .1 + i * .085, .32, rng.uniform(-.7, .7), .35)
# 4. on plonge sur l'étiquette mouillée : tout près, des bulles et deux gouttes
M = T['MACRO']; cale(k('whoosh-medium-soft', .8), M + .4, .95); pose(b('1074', 18., 2., 1., .5, deb=.4), M + .6, .5, 0, .1); pose(b('0230', .9, 2., 1., .6, 2500, 15000, .5), M + .55, .2, 0, .05)
pose(goutte(.8), M + 1.0, .6, .3, .5); pose(goutte(.95), M + 1.85, .5, -.3, .5)
# 5. tour sec, puis l'étiquette se décolle et se déroule
S = T['S2']; cale(passe(1.1, .35), S + .2, .8, -.2); cale(k('whoosh-fast-hard'), S + .25, .8); pose(k('props-tape'), S + .42, .4, .1); pose(k('foley-paper-slide', .62), S + .5, .55, -.1); pose(k('props-page-turn', .8), S + .9, .6, .1)
pose(k('foley-card-touch', .7), T['PAGE'] - .1, .8); pose(k('impact-light-firm', .8), T['PAGE'] - .1, .55)
# 6. il choisit
G = T['PAGE']; pose(k('foley-plastic-slide', .8), G + .08, .55, -.2); lettres(11.02, 8, .022, .25, 1.2); lettres(11.36, 8, .028, .4); cale(k('whoosh-fast-soft', .9), T['S3'] + .22, .7); pose(metal(1, .9, .35), T['S3'] + .58, .5, 0, .3)
for i in range(3): pose(k('pop-small-in', 1 + .1 * i), 11.52 + i * .07, .45, -.3 + .3 * i)
for j, c in enumerate((T['C1'], T['C2'])):
    pose(k('click-mouse-firm'), c - .01, .8, 0, .1); pose(k('pop-large-out', 1 + .1 * j), c + .02, .55); cale(k('whoosh-medium-soft', 1.15), c + .27, .6); cale(passe(1.05 + .1 * j, .4), c + .26, .85, -.2); cale(passe(1.2 + .1 * j, .35), c + .42, .5, .2); pose(metal(2 + j, 1., .3), c + .57, .55, 0, .3)
J = T['SAUT']; pose(k('foley-plastic-touch', .8), J + .05, .5); pose(k('move-spring', 1.1), J + .1, .5); cale(k('whoosh-fast-medium'), J + .3, .85); pose(b('0117', .82, 1.1, 1.2, .5), J + .02, .6, 0, .15)
# 7. six canettes dans la caisse, qu'on referme
CH = [T['S4'] + a for a in (.24, .47, .67, .84, .98, 1.1)]
for i, c in enumerate(CH):
    cale(passe(1.25 + .05 * i, .26), c - .1, .42, (-.4, .4)[i % 2]); pose(metal(i, .84 + .045 * i, .34), c - .005, .95, (-.35, .35)[i % 2], .25); pose(k('foley-wood-touch', .62 + .03 * i), c - .005, .7, 0, .1); pose(coup(74 + 5 * i, .3, .07), c - .004, .75); pose(k('click-tap-firm', 1. + .07 * i), c + .02, .35)
Z = T['FERME']; pose(k('foley-card-slide', .7), Z + .02, .8, 0, .1); pose(k('props-book-close', 1.1), Z + .24, .8); pose(k('foley-card-slide', .8), Z + .14, .7); pose(k('props-book-close', .85), Z + .42, 1.1); pose(coup(58, .4, .1), Z + .45, .8); pose(k('pop-small-out'), Z + .2, .3, .4); pose(k('click-tap-medium', 1.4), 15.9, .4, .5)
# 8. il commande
B = T['BOITE']; lettres(15.78, 10, .028, .4); pose(k('transform-shrink', 1.2), B + .04, .6); pose(k('pop-medium-in', .9), B + .16, .75); L = T['CLIC']
pose(k('click-mouse-firm'), L - .01, 1., 0, .1); pose(k('pop-large-in'), L + .1, .7); pose(k('celebration-popper'), L + .1, .75, 0, .3); pose(b('1631', .005, 1.2, 1.15, .7), L + .24, .55, 0, .4)
for i in range(7): pose(ken(('card-slide-1', 'chip-lay-1')[i % 2], rng.uniform(1.2, 1.7)), L + .3 + i * .08, .14, rng.uniform(-.8, .8))
# 9. tout tient dans un téléphone, qui rembobine ; trois commandes trinquent
O = T['ZOOM']; cale(k('whoosh-slow-soft', 1.15), O + .38, .9); pose(k('foley-plastic-touch', .75), O + .7, .9); pose(coup(62, .35, .08), O + .7, .6); lettres(18.25, 8, .024, .45); E_ = T['REMONTE']
pose(b('0566', 3.0, .95, 1., .08, 300, 14000, .12), E_, .5, 0, .05); cale(k('swipe-slow-firm'), E_ + .45, .7); pose(k('mechanical-latch-light'), E_ + .92, .7); lettres(18.95, 13, .024, .45, .9)
for i, a in enumerate((19.6, 19.95, 20.3)): pose(b('0487', (.15, .87, 3.47)[i] - .012, .8, 1. + .07 * i, .5), a + .02, .85, (-.2, .2, 0)[i], .35); pose(k('pop-medium-out', 1 + .06 * i), a, .4); pose(k('phone-vibrate-hand', 1.1, 0, .2), a + .03, .4)
A = T['ANNEAU']; cale(k('swipe-fast-firm'), A - .08, .8)
# 10. la roue des sites : une carte qui claque à chaque passage devant
for i in range(10): pose(ken('card-slide-1', .9 + .05 * i), A + .04 + i * .058, .5, -.5 + i / 9, .1)
cale(k('whoosh-medium-soft'), A + .4, .6); lettres(21.3, 11, .026, .4); lettres(22.0, 13, .026, .45, .9)
t = np.arange(A, T['S5'], .0005); q = np.clip((t - A - .25) / (T['SERRE'] - A - .25), 0, 1); s = np.maximum(0, t - T['SERRE']); phi = 372 * q * q * (1.6 - .6 * q) + 175 * s + 2700 * s ** 2.4
for i in np.nonzero(np.diff(np.floor((phi + 16.4) / 32.73)))[0]: h = min(1, (t[i] - A) / 3); pose(k('foley-card-touch', 1.05 + .5 * h), t[i], .62 - .25 * h, .12 * (-1) ** i, .12)
cale(k('riser-1s-strong', 1.3), T['S5'] - .03, .55); cale(k('whoosh-medium-hard'), T['S5'] + .02, .95)
# 11. la canette freine, clac, et l'offre
t = np.arange(0, 1.25, .0005); sp = -1420 + 1414 * (1 - (1 - t / 1.25) ** 2.6)
for i in np.nonzero(np.diff(np.floor(sp / 360)))[0]: h = t[i] / 1.25; cale(passe(1.5 - .75 * h, .26 + .3 * h), T['S5'] + t[i], .7 - .2 * h, .2 * (-1) ** i)
W = T['ARZA']; pose(metal(1, .72, .5), W - .05, .9, 0, .35); pose(coup(56, .5, .12), W - .04, .75); lettres(W - .15, 7, .026, .4); lettres(W, 7, .026, .45, .85)
Q = T['PANNEAU']; pose(k('foley-paper-slide', .8), Q, .9, .4); pose(k('foley-paper-touch', .8), Q + .24, .7, .3)
for i in range(5): pose(k('writing-pen-tick', 1 + .04 * i), Q + .3 + i * .13, .55, .3)
pose(k('impact-medium-firm'), Q + 1.03, .8, .2); pose(k('money-register', 1., 0, .9), Q + 1.0, .5, .2, .3)
Y = T['BIO']; cale(k('swipe-medium-firm'), Y + .05, .7, .3); lettres(Y + .08, 10, .022, .4); lettres(Y + .2, 11, .022, .45, .9); pose(k('click-button-firm'), 28.35, .8); pose(k('impact-light-firm', .8), 28.35, .5)
# 12. dernier tour : elle redevient la canette du début
V = T['RETOUR']; cale(k('whoosh-medium-medium', .9), V + .6, .9); cale(passe(.8, .5), V + .5, .8, -.2); cale(passe(1., .4), V + .85, .5, .2)
for i in range(4): pose(k('pop-small-in', .8 + .1 * i), V + .42 + i * .06, .4, (-.6, .6, .5, -.5)[i])
lettres(DUR - .85, 9, .03, .4); lettres(DUR - .77, 4, .05, .45, .8); pose(metal(0, .9, .4), DUR - .16, .7, 0, .3); pose(coup(60, .4, .1), DUR - .15, .55)

rv = Pedalboard([Reverb(room_size=.42, damping=.55, wet_level=1., dry_level=0.)]); m2 = np.concatenate([mouille, mouille]); x = sec + rv(m2.T.astype(np.float32), SR).T[N:] * .5
u = np.arange(N) / SR; x *= (1 - .55 * np.clip((u - T['FIGE'] - .4) / .3, 0, 1) * (u < film(RE) - .4) * (u > T['FIGE'] + .5))[:, None]
def limite(x, p=10 ** (-3.4 / 20), rel=.06):
    e = np.maximum(1, np.abs(x).max(1) / p); L = int(.004 * SR); g = np.empty(N); c = 1.; a = np.exp(-1 / (rel * SR)); av = np.lib.stride_tricks.sliding_window_view(np.pad(e, (0, L - 1), mode='edge'), L).max(1)
    for i in range(N): c = max(av[i], 1 + (c - 1) * a); g[i] = c
    return x / np.convolve(np.pad(g, (L // 2, L - 1 - L // 2), mode='edge'), np.ones(L) / L, 'valid')[:, None]
mt = pyln.Meter(SR)
for _ in range(4): x = limite(x * 10 ** ((-14 - mt.integrated_loudness(x)) / 20))
sf.write('public/son.wav', x, SR, subtype='PCM_24'); print('LUFS', round(mt.integrated_loudness(x), 1), 'crête', round(20 * np.log10(np.abs(x).max()), 1))
