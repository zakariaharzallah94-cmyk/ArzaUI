"""Bruitages de la pub des 10 sites, calés sur contenu.ts. Pas de musique. Sortie public/son.wav, -14 LUFS.
Chaque métier a son vrai bruit, aucun son calculé : wyzowl/sfx-kit et constructive-io/media-engine-library-foley (CC0, GitHub), Kenney et BigSoundBank (CC0 ; bruts dans BSB : https://bigsoundbank.com/UPLOAD/mp3/<numéro>.mp3)."""
import glob, os
S = open('../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = 'rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]
exec(tete.replace('", C).group(1))}', '", C, re.S).group(1))}'))
KIT = {os.path.basename(p)[:-4]: p for p in glob.glob('/home/user/wyzowl/sfx-kit/sounds/*/*.wav')}; FOL = '/home/user/constructive-io/media-engine-library-foley/sounds/'
def egal(x):
    """Même force ressentie pour tous : fenêtre de 50 ms la plus forte ramenée à 0,22 (crête limitée)."""
    e = np.sqrt(np.convolve(x ** 2, np.ones(2400) / 2400, 'same').max()) + 1e-9; return np.tanh(x * .22 / e / .9) * .9
def lit(p):
    x, sr = sf.read(p, always_2d=True); x = x.mean(1); return egal(resample_poly(x, SR, sr) if sr != SR else x)
def k(n, v=1.0):
    """Son du kit ; v = vitesse (hauteur)."""
    x = lit(KIT[n]); return x if v == 1 else np.interp(np.arange(0, len(x) - 1, v), np.arange(len(x)), x)
def f(n, a=0, d=None, lo=None, hi=None):
    x = lit(FOL + n + '.flac')[int(a * SR):]; x = x[:int(d * SR)] if d else x; return egal(filtre(x, lo, hi)) if lo else x
def fondu(x, a=.03, b=.12): n = len(x); u = np.arange(n) / SR; return x * np.minimum(1, u / a) * np.minimum(1, (n / SR - u) / b)
norm = lambda x: x / (np.abs(x).max() + 1e-9)
BSB = '/home/user/pub3d/dix/bsb/'; MEM = {}
def b(n, a=0, d=1., v=1., fin=.06, lo=None, hi=None):
    """Extrait d'un enregistrement BigSoundBank : départ a, durée d (à la sortie), vitesse v."""
    if n not in MEM: x, sr = sf.read(BSB + n + '.mp3', always_2d=True); x = x.mean(1); MEM[n] = resample_poly(x, SR, sr) if sr != SR else x
    x = MEM[n][int(a * SR):int((a + d * v) * SR)]; x = np.interp(np.arange(0, len(x) - 1, v), np.arange(len(x)), x)
    if lo: x = filtre(x, lo, hi)
    m = len(x); u = np.arange(m) / SR; return egal(x * np.minimum(1, u / .002) * np.clip((m / SR - u) / fin, 0, 1))
GOUTTES = (.14, 1.57, 3.0, 4.44, 5.86, 7.29, 8.73, 11.61, 13.06, 15.96, 17.42); PIERRES = (1.7, 6.2, 11.69, 13.23, 14.95, 16.54, 18.62); PLATS = (6.64, 7.92, 8.87, 12.74, 13.74)
def bulle(q, d=.16): return b('1384', GOUTTES[int(rng.integers(11))] - .01, max(.12, d), np.clip(q / 420, .55, 1.7))
def coule(d): x = b('0492', 6.1, d, .72, .3); y = b('1721', 1.25, d, .66, .3) * .7; m = min(len(x), len(y)); return egal(x[:m] + y[:m])
def ardoise(q=1.0): return b('1022', PIERRES[int(rng.integers(7))] - .01, .2, 1.25 * q, .09) if rng.random() < .55 else b('1188', PLATS[int(rng.integers(5))] - .01, .17, .72 * q, .09)
def metal(v=1., d=.9): return b('1776', .04, d, v, .3)
def verre(v=1., d=.8): return b('1335', .01, min(d, .75 / v), v, .3)
TIC = (.02, .49, .94, 1.39, 1.84, 2.29), (.26, .70, 1.15, 1.60, 2.05, 2.49)
def batt(t0, j, g=.5): pose(b('2655', TIC[j % 2][j // 2 % 6] - .008, .1, 1.35, .04), t0, g, 0, .25)
def coup(q, *_): return k('impact-deep-soft', float(np.clip(q / 60, .7, 1.25)))
assiette = lambda *_: b('1190', 15.66, .7, 1., .3)
tel_ = lambda m: T['t_' + m]; rep = lambda m: T['r_' + m]; dep = lambda m: T['a_' + m]
def telephone(m, g=.5):
    """Le film rentre dans le téléphone : un glissé de papier, le boîtier qui se pose."""
    pose(k('foley-card-slide'), tel_(m) + .06, .8 * g, -.15); pose(k('foley-plastic-touch', .8), tel_(m) + .40, 1.1 * g); pose(coup(66, .35, .06), tel_(m) + .40, .5 * g)
def doigts(m, L, s=None, g=.85):
    for i, j in enumerate(L):
        t = tel_(m) + .36 + j / 60; pose(k('click-tap-medium'), t - .009, g, .1)
        if s: x, v, d = s[i] if isinstance(s, list) else s; pose(x, t + d, v, .1)

# 1. couture : la laine frotte, les ciseaux, la cape qui tourne
for t, v, p in ((0, .8, -.2), (.34, .55, .2), (.72, .6, -.1), (1.08, .7, .15)): pose(k('foley-fabric-slide', .72), t, v, p)
pose(k('props-scissors', .86), rep('cape') - .165, 1.0); pose(k('props-scissors'), rep('cape') + .1, .7, .3); pose(coup(52, .6, .12), rep('cape'), .6)
pose(k('foley-fabric-slide', .55), rep('cape') + .16, 1.0, .2); pose(ken('cloth1'), rep('cape') + .5, .5, -.3); telephone('cape')
doigts('cape', (28, 54), (k('foley-fabric-touch'), .8, .02))
# 2. lunettes : on entre dans le tissu, la plaque claque, le verre s'emboîte
A = dep('lunettes'); pose(k('foley-fabric-slide', .5), A - .34, .9); pose(k('foley-plastic-touch', .6), A + .02, .9); pose(k('mechanical-ratchet-light', .9), A + .42, .55, -.2); pose(k('mechanical-ratchet-light', 1.1), A + .7, .6, .2)
pose(k('foley-glass-slide'), rep('lunettes') - .02, .6, .2); pose(k('foley-glass-touch'), rep('lunettes') + .3, .9); pose(k('click-snap-medium', 1.2), rep('lunettes') + .3, .5); telephone('lunettes')
for j, p in ((2, -.3), (36, .3)): pose(k('foley-glass-slide', .9), tel_('lunettes') + .36 + j / 60, .4, p)
# 3. restaurant : la loupe s'ouvre, les œufs, la pâte, l'assiette
A = dep('trattoria'); pose(verre(1.), A - .24, .45, 0, .4); pose(k('props-splash', .8), A - .02, .6); pose(bulle(230, .14), A + .3, .7, -.2); pose(bulle(300, .12), A + .46, .6, .2)
pose(k('foley-fabric-slide', .62), rep('trattoria') - .14, .8); pose(egal(assiette(1, 1.3, 760)), rep('trattoria') + .42, .75, .1, .4); pose(k('foley-wood-touch', .8), rep('trattoria') + .42, .6); telephone('trattoria')
doigts('trattoria', (20, 38, 56), (k('foley-paper-touch', 1.3), .3, .02))
# 4. menuisier : le rabot, les marches qui se posent une à une
A = dep('vauquelot'); pose(k('foley-wood-slide', .9), A - .16, .9, -.2); pose(k('foley-wood-slide', .75), A + .3, 1.0, .15)
for i in range(9): pose(k('foley-wood-touch', .82 + .055 * i), rep('vauquelot') - .1 + i * .062, .85 - .03 * i, -.4 + i * .1, .3)
telephone('vauquelot'); pose(k('mechanical-slider-light'), tel_('vauquelot') + .36 + 16 / 60, .5, .1)
# 5. chocolat : la coulée descend, tourne, la noisette craque
A = dep('choco'); pose(fondu(coule(1.3), .1, .4), A - .34, .95, 0, .1); pose(coup(46, .8, .2), A + .02, .6)
pose(b('0050', 7.21, .5, 1.1), rep('choco') - .02, 1.0, 0, .2); telephone('choco')
doigts('choco', (18, 32, 46, 60), [(k('foley-wood-touch', 1.2 + .12 * i), .8, .1) for i in range(4)])
# 6. montre : le couvercle de la boîte glisse, puis seulement elle
A = dep('tierce'); pose(k('foley-wood-slide', 1.2), A - .24, .8, .3); pose(k('mechanical-latch-light', .8), A + .16, .6, -.3); x, j = A + .1, 0
while x < rep('tierce') - .06: batt(x, j, 1.15); x += .125; j += 1
pose(k('foley-glass-touch', .85), rep('tierce'), .7, 0, .4); telephone('tierce', .4)
doigts('tierce', (22, 54), [(k('mechanical-latch-light'), .5, .02), (k('mechanical-latch-light', 1.15), .5, .02)])
A = dep('lormeau')
for i in range(12): batt(A - .3 + .6 * i / 11, i, .55)
# 7. couvreur : la pluie, puis les ardoises qui se posent
pose(fondu(f('rain', 1, 2.3), .3, .9), A - .1, .75, 0, .05); pose(f('thunder' if os.path.exists(FOL + 'thunder.flac') else 'impact', 0, 2.2, 40, 900), A + .1, .4, 0, .3)
for i in range(10): pose(ardoise(rng.uniform(.75, 1.25)), rep('lormeau') - .16 + .62 * (i / 9) ** .85, .5 + .3 * rng.random(), rng.uniform(-.6, .6), .3)
telephone('lormeau'); doigts('lormeau', (22, 52)); B = dep('lagrive')
for i in range(16): pose(ardoise(rng.uniform(.55, 1.05)), B - .3 + .44 * (i / 15) ** .9, .45 + .4 * rng.random(), rng.uniform(-.7, .7), .25)
pose(coup(58, .5, .12), B + .1, .7)
# 8. carrossier : la tôle ressort d'un coup, le pistolet à peinture
pose(k('foley-card-slide', .5), B + .5, .4); pose(k('pop-large-in', .7), rep('lagrive') - .12, 1.0); pose(metal(.8, .9), rep('lagrive') - .1, .8, 0, .4); pose(coup(60, .5, .1), rep('lagrive') - .1, .7); telephone('lagrive')
doigts('lagrive', (22, 52), [(b('1771', .02, .35, 1.2), .3, .01), (k('foley-card-touch'), .5, .02)]); A = dep('altana')
pose(b('0048', 1.58, .85, 1., .25), A - .38, .9, 0, .05); pose(k('mechanical-latch-light', .8), A - .4, .5)
# 9. hôtel : le vent de la montagne, la porte, le parquet
pose(fondu(f('wind', 2, 2.9), .5, 1.2), A + .02, .7, 0, .1); pose(f('door'), rep('altana') + .28, .5, .2, .4); pose(b('2531', .15, 2.2, 1., 1.2), rep('altana'), .6, 0, .2); telephone('altana')
doigts('altana', (20, 44), (k('foley-paper-slide', 1.2), .3, .02))
# 10. piscine : l'eau monte dans le bassin, plouf
A = dep('piscine'); pose(k('foley-paper-slide', .8), A - .28, .5); pose(k('transform-fill', 1.05), A + .06, .95); pose(k('props-splash', .82), rep('piscine') - .02, 1.1, 0, .35); pose(bulle(420), rep('piscine') + .36, .4, .4); telephone('piscine')
for j, v in ((14, 1), (54, .9)): pose(k('mechanical-slider-light', v), tel_('piscine') + .36 + j / 60, .45, .1)
# le mur : l'eau recouvre tout, on est dessous
M = T['a_mur']; pose(k('props-splash', .6), M - .3, .9, 0, .4); pose(b('0150', 11.6, 1.8, .8, .8, 60, 900), M - .2, .6, 0, .2)
for i in range(16): pose(bulle(rng.uniform(260, 700), rng.uniform(.05, .11)), M + .2 + .16 * i + rng.uniform(0, .1), .28, rng.uniform(-.7, .7), .4)
for d, q in ((.5, 54), (.72, 60)): pose(coup(q, .7, .16), M + d, .9, 0, .3)
P = T['prix']; pose(k('mechanical-shutter-heavy', .8), P, .5)
for i in range(3): pose(k('money-coin-drop', 1 + .06 * i), P + .34 + i * .1, (.9, .55, .4)[i], (-.2, .2, 0)[i], .3)
pose(coup(46, .9, .24), P + .34, 1.0, 0, .35); pose(k('foley-wood-touch', .8), P + .64, .8)
# la phrase : un vrai bruit par métier
Z = T['a_fin']; pose(k('foley-paper-slide', .8), Z - .26, .9); pose(k('foley-paper-touch', .9), Z + .1, .4)
V = [assiette(), b('1771', .02, .5, 1.), b('2531', .15, 1.2, 1.1, .8), b('0008', 4.93, .36, 1.), b('1529', .05, .9, 1.)]
for i, x in enumerate(V): t = Z + .3 + i * .36; pose(x, t - (.13 if i == 3 else .01), .9, (-1) ** i * .2, .15); pose(k('keyboard-letter-medium'), t, .35)
Q = T['vide']; pose(k('writing-wipe', 1.6), Q - .04, .45)
for i in range(6): pose(k('keyboard-letter-medium', rng.uniform(.9, 1.1)), Q + .14 + i * .062, .55, -.2)
pose(k('keyboard-typing-quick-short'), Q + .56, .5, .1)
for a in (1.36, 1.82): pose(k('click-hover-soft'), Q + a, .35)
pose(fondu(b('1104', 4.4, 1.1, 1.), .5, .3), T['boucle'] - .95, .3); pose(k('foley-fabric-slide', .6), T['boucle'] - .02, 1.0); pose(k('foley-fabric-touch', .7), T['fin'] - .12, .7)
exec(fin)
