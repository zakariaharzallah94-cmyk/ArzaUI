"""Bruitages de la pub Flonflon, calés sur les temps T de src/Film.tsx. Pas de musique. Sortie public/son.wav, -14 LUFS.
python3 son.py : film entier ; python3 son.py court : version de 15 s (temps COURT de src/Court.tsx) -> public/son-court.wav.
Presque aucun « whoosh » : chaque geste a le son de l'objet. BigSoundBank (doigt sur un miroir 0402, bouchon 0211, pièces qui tournent 2698 à 2702, drapeau 1788, glaçons 2123, pistolet à eau 0473, vitre 0689, canette 0116, soda 0117 et 0230, choc de métal 0796, bouteilles 0487, bulles 1074, gouttes 1382, passage 0128, cassette 0566...), wyzowl/sfx-kit et Kenney, tous CC0."""
import glob, os, re, sys, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from pedalboard import Pedalboard, Reverb
os.chdir(os.path.dirname(os.path.abspath(__file__)))
C = open('src/Film.tsx').read(); T = {a: float(b) for a, b in re.findall(r"(\w+): (\d+\.?\d*)", re.search(r"const T = \{(.*?)\n\};", C, re.S).group(1))}
SR, DUR = 48000, float(re.search(r"DUREE = ([\d.]+)", C).group(1)); COURT = sys.argv[1:] == ['court']; CC = open('src/Court.tsx').read(); FILM = DUR; DUR = float(re.search(r"DUREE_C = ([\d.]+)", CC).group(1)) if COURT else DUR
N = int(SR * DUR); rng = np.random.default_rng(3)
sec, mouille, geles, gelem = (np.zeros((N, 2)) for _ in range(4)); PISTE = [sec, mouille]
def filtre(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
paires = lambda nom, s: [(float(a), float(b)) for a, b in re.findall(r"\[([\d.]+), ([\d.]+)\]", re.search(nom + r" = \[(.*?)\];", s).group(1))]
RY, RC = paires('RYTHME', C), paires('COURT', CC); TEL = float(re.search(r"TEL = ([\d.]+)", CC).group(1)); SAUTE = next(i for i, a in enumerate(RC) if a[0] > TEL)
film = lambda t: float(np.interp(t, [b for _, b in RY], [a for a, _ in RY]))  # temps de la scène -> temps du film
def court(s):  # temps de la scène -> temps de la version courte, None si ce passage n'y est pas
    for L in (RC[:SAUTE], RC[SAUTE:]):
        if L[0][1] - .1 <= s <= L[-1][1] - (.12 if L[0][1] == 0 else 0): return float(np.interp(s, [b for _, b in L], [a for a, _ in L])) + min(0, s - L[0][1])
def pose(s, t, g=1., pan=0., rev=.2):
    """t : temps de la scène ; vrai(t) : temps du film entier ; tel(t) : temps de la version courte"""
    if t < -1500: t = t + 2000
    elif COURT:
        if t < -500: t = t + 1000; t = t if t < 2 else court(float(np.interp(t, [a for a, _ in RY], [b for _, b in RY])))
        else: t = court(t)
        if t is None: return
    else: t = t + 1000 if t < -500 else film(t) if t >= 0 else t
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

vrai = lambda s: s - 1000
tel = lambda s: s - 2000
def piece(num, fin, t, d, g, v=1., pan=0.): """la fin d'une pièce qui tourne sur une table : le dernier claquement tombe à t"""; pose(b(num, fin - d * v, d + .12, v, .1, deb=min(.25, d / 3)), t - d, g, pan, .15)
FLOP = lambda v=1.: b('1788', .2, .42, v, .12)
GLACON = lambda i, v=1.: b(('2123', '2127', '2205')[i % 3], (.02, .03, .66)[i % 3], .3, v, .12)
JET = lambda i, v=1.: b('0473', (.54, 1.54, 3.79, 7.06, 11.91)[i % 5], .3, v, .1)

P = T['POP']
# 1. on toque à l'écran (vrai doigt sur un miroir), la canette vibre, on l'ouvre pour de vrai
pose(b('0402', .24 - .012, .24, 1., .08), vrai(.02), 4.6, 0, .15); pose(b('0402', .50 - .012, .3, 1.04, .12), vrai(.25), 5., 0, .18)
for i in range(6): pose(metal(i, 1.5 + .06 * i, .08), vrai(.29 + .032 * i), .2 + .06 * i, (-1) ** i * .2, .08)
pose(b('0116', .085, .16, 1., .05), P - .05, 3., 0, .25); pose(b('0116', .43, .37, 1., .16), P + .03, 3.6, 0, .3); pose(b('0230', .22, 1.9, 1., 1.4, 900, 15000), P + .3, .9, 0, .1)
pose(b('1074', 14.3, 1.6, 1.3, .6), P + .5, .35, .2)
for d, x, q in ((.42, -.3, 0), (.47, .3, 1), (.52, 0, 2)): pose(k('impact-light-soft'), P + d, .5, x); pose(GLACON(q, 1.1), P + d, .35, x)
for j, n in enumerate(() if COURT else (7, 7, 9)): lettres(T['L2'] + .13 + j * .09, n, .022, .34, .9 + .1 * j); pose(k('impact-light-firm', 1. + .08 * j), T['L2'] + .22 + j * .09, .6, (-.3, .3, 0)[j])
# 2. la page défile : la toile de l'auvent claque, la canette tourne
D = T['DEFILE']; cale(FLOP(.8), D + .3, .7, -.3); cale(FLOP(.9), D + .56, .95, .25); cale(FLOP(1.05), D + .78, 1.1, -.1); cale(FLOP(1.2), D + 1.02, .8, .3); pose(k('foley-fabric-slide', .7), D + .35, .7)
for i in range(18): u = i / 17; pose(k('mechanical-ratchet-light', 1.2, 0, .05), D + .2 + 1.05 * (np.arcsin(2 * u - 1) / np.pi + .5), .22, .4, .05)
cale(k('whoosh-slow-soft'), D + .7, .22)
# 3. éclaboussure et glaçons, puis tout s'arrête net
PISTE[:] = [geles, gelem]; R = T['ROUGE']
lettres(R - .05, 9, .022, .35); pose(k('props-splash', .9), R + .1, 1.3, 0, .35); pose(JET(1, .8), R + .1, .8, -.3); pose(b('0117', .8, .8, 1., .2), R + .15, .6, .3); pose(coup(70, .4, .1), R + .1, .6)
for i in range(7): pose(GLACON(i, .8 + .07 * i), R + .2 + i * .07, .6 - .04 * i, (-1) ** i * .5, .2)
for i in range(8): pose(k('foley-wood-touch', .9 + .07 * i), R + .42 + i * .042, .45, -.5 + i / 7, .1)
F = int(film(T['FIGE']) * SR); r = int(.018 * SR)
if not COURT:
  for x in (geles, gelem): x[F - r:F] *= np.linspace(1, 0, r)[:, None]; x[F:F + 6 * SR] = 0
PISTE[:] = [sec, mouille]; sec += geles; mouille += gelem
pose(k('mechanical-shutter-heavy', .85), T['FIGE'] - .02, 1.1, 0, .5); pose(coup(46, .5, .13), T['FIGE'] - .01, .9, 0, .4)
for i, d in enumerate((.42, .92, 1.42)): pose(b('1567', (3.19, 5.35, 9.70)[i] - .01, .22, 1., .1), T['FIGE'] + d, .5 + .08 * i, 0, .5)
RE = T['REPREND']; pose(k('props-splash', 1.1), RE - .02, 1., .1); pose(k('impact-medium-soft'), RE, .9)
for i in range(9): pose(goutte(rng.uniform(.9, 1.6)), RE + .06 + i * .08, .5, rng.uniform(-.7, .7), .35)
# 4. tout contre l'étiquette mouillée : des bulles, un doigt qui couine sur le métal froid
M = T['MACRO']; pose(b('0150', .4, 1.5, .8, .5, deb=.25), M + .15, .8, 0, .1); pose(b('1074', 18., 2., 1., .5, deb=.4), M + .5, .6, 0, .1); pose(b('0230', .9, 2., 1., .6, 2500, 15000, .5), M + .55, .25, 0, .05)
pose(goutte(.8), M + .95, .8, .3, .5); pose(b('0689', .2, .5, 1.15, .2), M + 1.3, .5, .1, .2); pose(goutte(.95), M + 2.0, .6, -.3, .5)
# 5. la canette tourne comme une pièce, puis l'étiquette se décolle et se déroule
S = T['S2']; piece('2702', 14.12, S + .42, .5, 1., 1.1); pose(k('props-tape'), S + .42, .6, .1); pose(k('foley-paper-slide', .62), S + .5, .4, -.1); pose(k('props-page-turn', .8), S + .9, .5, .1)
pose(k('foley-card-touch', .7), T['PAGE'] - .1, .9); pose(k('impact-light-firm', .8), T['PAGE'] - .1, .7)
# 6. il choisit : clic, jet de jus, la canette tourne et se repose
G = T['PAGE']; pose(k('foley-plastic-slide', .8), G + .08, .6, -.2); lettres(11.02, 8, .022, .25, 1.2); lettres(11.36, 8, .028, .42); pose(k('pop-large-bubble', .9), T['S3'] + .16, .7); pose(metal(1, .9, .35), T['S3'] + .58, .8, 0, .3)
for i in range(3): pose(k('pop-small-in', 1 + .1 * i), 11.52 + i * .07, .5, -.3 + .3 * i)
for j, c in enumerate((T['C1'], T['C2'])):
    pose(k('click-mouse-firm'), c - .01, 1., 0, .1); pose(JET(j, .9 + .1 * j), c + .03, 1.1, -.1, .2); pose(k('props-splash', 1.25 + .1 * j), c + .12, .75, .1); piece(('2700', '2698')[j], (13.66, 16.14)[j], c + .57, .45, .8, 1.15); pose(metal(2 + j, 1., .3), c + .57, .85, 0, .3)
J = T['SAUT']; pose(k('foley-plastic-touch', .8), J + .05, .6); pose(k('move-spring', 1.1), J + .1, .6); pose(b('0117', .82, 1.1, 1.2, .5), J + .02, .9, 0, .15); pose(b('0230', 7.98, .8, 1., .4, 700, 15000), J + .2, .7)
# 7. six canettes dans la caisse, qu'on referme
CH = [T['S4'] + a for a in (.24, .47, .67, .84, .98, 1.1)]
for i, c in enumerate(CH):
    pose(metal(i, .84 + .045 * i, .34), c - .005, 1.15, (-.35, .35)[i % 2], .25); pose(k('foley-wood-touch', .62 + .03 * i), c - .005, .8, 0, .1); pose(coup(74 + 5 * i, .3, .07), c - .004, .8); pose(k('click-tap-firm', 1. + .07 * i), c + .02, .35)
Z = T['FERME']; pose(k('foley-card-slide', .7), Z + .02, .9, 0, .1); pose(k('props-book-close', 1.1), Z + .24, .9); pose(k('foley-card-slide', .8), Z + .14, .8); pose(k('props-book-close', .85), Z + .42, 1.2); pose(coup(58, .4, .1), Z + .45, .8); pose(k('pop-small-out'), Z + .2, .3, .4); pose(k('click-tap-medium', 1.4), 15.9, .4, .5)
# 8. il écrit : clic, bouchon qui saute, tintement
B = T['BOITE']; lettres(15.78, 10, .028, .4); pose(k('transform-shrink', 1.2), B + .04, .5); pose(k('pop-medium-in', .9), B + .16, .8); L = T['CLIC']
for i in range(12): pose(k(('keyboard-letter-soft', 'keyboard-letter-medium')[i % 2], rng.uniform(.9, 1.15)), B + .36 + i * .042, .5, rng.uniform(-.3, .3), .06)
pose(k('foley-paper-touch', 1.2), B + .28, .5)
pose(k('click-mouse-firm'), L - .01, 1.1, 0, .1); pose(b('0211', .008, .4, 1., .2), L + .1, 1.7, 0, .35); pose(b('1631', .005, 1.2, 1.15, .7), L + .24, .6, 0, .4)
for i in range(9): pose(GLACON(i, 1.1 + .05 * i) if i % 3 == 0 else ken(('card-slide-1', 'chip-lay-1')[i % 2], rng.uniform(1.2, 1.7)), L + .3 + i * .08, .2, rng.uniform(-.8, .8))
if COURT:  # le site dans le téléphone
    G3 = [float(v) for v in re.search(r"G3 = \[(.*?)\]", CC).group(1).split(',')]; GOUT, ENVOI, RECU, ECRIT = (float(re.search(n + r" = ([\d.]+)", CC).group(1)) for n in ('GOUT', 'ENVOI', 'RECU', 'ECRIT')); h = lambda u: tel(TEL + u)
    pose(k('foley-plastic-slide', .6), h(.05), .8); pose(k('foley-plastic-touch', .75), h(.56), .9); pose(coup(62, .35, .08), h(.56), .6)
    for j, a in enumerate(G3):  # chaque glissade : toile qui claque, crans, puis la page se cale
        cale(FLOP(.85 + .12 * j), h(a + .2), 1., (-.2, .2, 0)[j]); pose(k('impact-light-firm', .9 + .08 * j), h(a + .4), .8); pose(coup(66 + 6 * j, .3, .08), h(a + .4), .6)
        for i in range(7): pose(k('mechanical-ratchet-light', 1.2 + .1 * j, 0, .05), h(a + .06 + .05 * i), .3, .3, .05)
    for a, n in ((.3, 10), (.55, 8), (G3[1] + .22, 8), (G3[2] + .22, 8)):
        for i in range(n): pose(k('click-tap-medium', (.9 + .3 * i / n) * rng.uniform(.97, 1.03)), h(a + .05 + i * .02), .42 * (.8 + .4 * rng.random()), -.5 + i / n, .12)
    for i in range(4): pose(GLACON(i, .85 + .1 * i), h(G3[0] + .3 + .08 * i), .6 - .1 * i, (-1) ** i * .5, .2)
    pose(k('click-mouse-firm'), h(GOUT), 1., 0, .1); pose(JET(0, 1.), h(GOUT + .03), 1.1, -.1, .2); pose(k('props-splash', 1.3), h(GOUT + .1), .6); pose(metal(2, 1.1, .25), h(GOUT + .3), .6, 0, .3)
    pose(k('foley-paper-touch', 1.2), h(ECRIT), .6)
    for i in range(12): pose(k(('keyboard-letter-soft', 'keyboard-letter-medium')[i % 2], rng.uniform(.9, 1.15)), h(ECRIT + .08 + i * .042), .7, rng.uniform(-.3, .3), .06)
    pose(b('0230', .3, 1.2, 1., .5, 900, 15000, .1), h(-.35), .6, 0, .1)
    pose(k('click-mouse-firm'), h(ENVOI), 1.1, 0, .1); pose(b('0211', .008, .4, 1., .2), h(ENVOI + .1), 1.7, 0, .35)
    pose(b('0487', .15 - .012, .8, 1., .5), h(RECU + .02), 1.1, 0, .35); pose(k('pop-medium-out'), h(RECU), .5); pose(k('phone-vibrate-hand', 1.1, 0, .2), h(RECU + .03), .5)
    for i in range(16): pose(k(('foley-paper-touch', 'pop-medium-out')[i % 3 == 2], rng.uniform(1.5, 2.3)), h(RECU + .12 + .72 * (i / 16) ** .8), rng.uniform(.16, .3), rng.uniform(-.7, .7), .1)
# 9. tout tient dans un téléphone, qui rembobine ; trois demandes trinquent
O = T['ZOOM']; pose(k('foley-plastic-slide', .6), O + .1, .8); pose(k('foley-plastic-touch', .75), O + .7, 1.); pose(coup(62, .35, .08), O + .7, .7); lettres(18.25, 8, .024, .45); E_ = T['REMONTE']
pose(b('0566', 3.0, .95, 1., .08, 300, 14000, .12), E_, .8, 0, .05); pose(k('mechanical-latch-light'), E_ + .92, .9); lettres(18.95, 13, .024, .45, .9)
for i, a in enumerate((19.6, 19.95, 20.3)): pose(b('0487', (.15, .87, 3.47)[i] - .012, .8, 1. + .07 * i, .5), a + .02, .95, (-.2, .2, 0)[i], .35); pose(k('pop-medium-out', 1 + .06 * i), a, .45); pose(k('phone-vibrate-hand', 1.1, 0, .2), a + .03, .5)
A = T['ANNEAU']
# 10. la roue des sites : une carte qui claque à chaque passage devant
for i in range(10): pose(ken('card-slide-1', .9 + .05 * i), A + .04 + i * .058, .6, -.5 + i / 9, .1)
lettres(21.3, 11, .026, .4); lettres(22.0, 13, .026, .45, .9)
CRAN = float(re.search(r'CRAN = ([\d.]+)', C).group(1))
for j in range(5):  # cinq crans : la roue file, puis clac, deux sites nets
    d = A + .45 + j * CRAN; pose(ken('card-slide-1', 1. + .06 * j), d, .6, .3 - .15 * j, .1)
    for i in range(5): pose(k('mechanical-ratchet-light', 1.15 + .05 * j, 0, .05), d + .03 + i * .026, .35, .3 - .15 * i, .05)
    pose(k('mechanical-latch-light', .92 + .05 * j), d + .165, 1., 0, .12); pose(k('foley-wood-touch', 1. + .06 * j), d + .175, .75, 0, .12); pose(coup(70 + 5 * j, .3, .08), d + .175, .55)
t = np.arange(T['SERRE'], T['S5'], .0005); phi = 956 * ((t - T['SERRE']) / (T['S5'] - T['SERRE'])) ** 2.1
for i in np.nonzero(np.diff(np.floor((phi + 16.4) / 32.73)))[0]: h = i / len(t); pose(k('foley-card-touch', 1.3 + .4 * h), t[i], .7 - .2 * h, .12 * (-1) ** i, .12); pose(k('foley-wood-touch', 1.4 + .3 * h), t[i], .3, 0, .1)
pose(k('foley-paper-slide', 1.1), T['SERRE'] + .2, .6)
# 11. la canette tourne comme une pièce, se pose, clac : l'offre
pose(k('props-page-turn', 1.2), T['S5'] - .1, .7); piece('2700', 13.68, T['ARZA'] - .04, 1.15, .75, 1.)
W = T['ARZA']; pose(metal(1, .72, .5), W - .05, 1.2, 0, .35); pose(coup(56, .5, .12), W - .04, .9); lettres(W - .15, 7, .026, .4); lettres(W, 7, .026, .45, .85)
Q = T['PANNEAU']; pose(k('foley-paper-slide', .8), Q, .5, .4); pose(k('foley-paper-touch', .8), Q + .24, .7, .3)
for i in range(5): pose(k('writing-pen-tick', 1 + .04 * i), Q + .3 + i * .13, .7, .3)
pose(k('impact-medium-firm'), Q + 1.03, 1., .2); pose(k('money-register', 1., 0, .9), Q + 1.0, .75, .2, .3)
pose(b('0230', .9, 2.4, 1., .8, 1500, 15000, .5), vrai(film(Q + 1.1) + .15), .4, 0, .1); pose(goutte(.85), vrai(film(Q + 1.1) + 1.1), .5, .3, .4)
Y = T['BIO']; pose(k('foley-paper-slide', 1.2), Y - .05, .6, .4); lettres(Y + .08, 10, .022, .42); lettres(Y + .2, 11, .022, .47, .9); pose(k('click-button-firm'), 28.35, .9); pose(k('impact-light-firm', .8), 28.35, .6)
pose(b('0230', 1.2, 1.3, 1., .5, 1500, 15000, .3), 28.5, .35, 0, .1); pose(goutte(.8), 28.8, .4, -.3, .4)
# 12. dernier tour : elle redevient la canette du début et se pose juste avant qu'on toque
V = T['RETOUR']; piece('2698', 16.14, FILM - .16, 1.0, .7)
for i in range(4): pose(GLACON(i, 1.), V + .42 + i * .09, .5, (-.6, .6, .5, -.5)[i])
lettres(FILM - .85, 9, .03, .4); lettres(FILM - .77, 4, .05, .45, .8); pose(metal(0, .9, .4), FILM - .16, .9, 0, .3); pose(coup(60, .4, .1), FILM - .15, .6)

rv = Pedalboard([Reverb(room_size=.42, damping=.55, wet_level=1., dry_level=0.)]); m2 = np.concatenate([mouille, mouille]); x = sec + rv(m2.T.astype(np.float32), SR).T[N:] * .5
u = np.arange(N) / SR
if not COURT: x *= (1 - .55 * np.clip((u - T['FIGE'] - .4) / .3, 0, 1) * (u < film(RE) - .4) * (u > T['FIGE'] + .5))[:, None]
def limite(x, p=10 ** (-3.4 / 20), rel=.06):
    e = np.maximum(1, np.abs(x).max(1) / p); L = int(.004 * SR); g = np.empty(N); c = 1.; a = np.exp(-1 / (rel * SR)); av = np.lib.stride_tricks.sliding_window_view(np.pad(e, (0, L - 1), mode='edge'), L).max(1)
    for i in range(N): c = max(av[i], 1 + (c - 1) * a); g[i] = c
    return x / np.convolve(np.pad(g, (L // 2, L - 1 - L // 2), mode='edge'), np.ones(L) / L, 'valid')[:, None]
mt = pyln.Meter(SR)
for _ in range(4): x = limite(x * 10 ** ((-14 - mt.integrated_loudness(x)) / 20))
sf.write('public/son-court.wav' if COURT else 'public/son.wav', x, SR, subtype='PCM_24'); print('LUFS', round(mt.integrated_loudness(x), 1), 'crête', round(20 * np.log10(np.abs(x).max()), 1))
