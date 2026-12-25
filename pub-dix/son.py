"""Bruitages de la pub des 10 sites, calés sur contenu.ts. Pas de musique. Sortie public/son.wav, -14 LUFS.
Chaque métier a son vrai bruit : wyzowl/sfx-kit et constructive-io/media-engine-library-foley (CC0, GitHub), BigSoundBank et Kenney (CC0)."""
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
def bulle(q, d=.09):
    t = np.arange(int(d * SR)) / SR; return egal(np.sin(2 * np.pi * np.cumsum(q * (1 + .9 * (t / d) ** 2)) / SR) * np.exp(-t / (d * .35)) * np.minimum(1, t / .003))
def coule(d, dens=30):
    n = int(d * SR); x = norm(bruit(d, 140, 620)) * .35
    for _ in range(int(d * dens)): i = int(rng.uniform(0, d - .13) * SR); b = bulle(rng.uniform(170, 520), rng.uniform(.05, .12)) * rng.uniform(.3, 1.2); x[i:i + len(b)] += b
    return egal(x)
def ardoise(q=1.0):
    t = np.arange(int(.22 * SR)) / SR; return egal(sum(a * np.sin(2 * np.pi * 980 * q * r * t) * np.exp(-t / z) for r, a, z in ((1, 1, .018), (1.83, .8, .012), (3.1, .5, .008))) + 1.1 * filtre(rng.standard_normal(len(t)), 1200, 7000) * np.exp(-t / .014))
def metal(q=620, d=1.1):
    t = np.arange(int(d * SR)) / SR; return egal(sum(a * np.sin(2 * np.pi * q * r * t) * np.exp(-t / z) for r, a, z in ((1, 1, .22), (1.52, .6, .16), (2.31, .5, .1), (3.7, .3, .05))) * np.minimum(1, t / .001))
def verre(q=2100, d=1.2):
    t = np.arange(int(d * SR)) / SR; return egal(sum(a * np.sin(2 * np.pi * q * r * t) * np.exp(-t / z) for r, a, z in ((1, 1, .35), (2.76, .4, .15), (5.4, .2, .05))) * np.minimum(1, t / .0008))
def batt(t0, j, g=.5):
    for q, dt, v in ((4200 - 500 * (j % 2), 0, .5), (5600, .0045, .3), (2700 + 300 * (j % 2), .0105, .85)): pose(norm(filtre(rng.standard_normal(2400), q * .8, q * 1.25) * np.exp(-np.arange(2400) / 120)) * v, t0 + dt, g, 0, .35)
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
A = dep('trattoria'); pose(verre(1500), A - .24, .3, 0, .6); pose(k('props-splash', .8), A - .02, .6); pose(bulle(230, .14), A + .3, .7, -.2); pose(bulle(300, .12), A + .46, .6, .2)
pose(k('foley-fabric-slide', .62), rep('trattoria') - .14, .8); pose(egal(assiette(1, 1.3, 760)), rep('trattoria') + .42, .75, .1, .4); pose(k('foley-wood-touch', .8), rep('trattoria') + .42, .6); telephone('trattoria')
doigts('trattoria', (20, 38, 56), (k('foley-paper-touch', 1.3), .3, .02))
# 4. menuisier : le rabot, les marches qui se posent une à une
A = dep('vauquelot'); pose(k('foley-wood-slide', .9), A - .16, .9, -.2); pose(k('foley-wood-slide', .75), A + .3, 1.0, .15)
for i in range(9): pose(k('foley-wood-touch', .82 + .055 * i), rep('vauquelot') - .1 + i * .062, .85 - .03 * i, -.4 + i * .1, .3)
telephone('vauquelot'); pose(k('mechanical-slider-light'), tel_('vauquelot') + .36 + 16 / 60, .5, .1)
# 5. chocolat : la coulée descend, tourne, la noisette craque
A = dep('choco'); pose(fondu(coule(1.25), .1, .3), A - .34, .85, 0, .15); pose(coup(46, .8, .2), A + .02, .6)
pose(egal(np.concatenate([bruit(.03, 900, 7000) * np.exp(-np.arange(1440) / 260), np.zeros(560), bruit(.09, 500, 5200) * np.exp(-np.arange(4320) / 900)])), rep('choco'), 1.0, 0, .3); telephone('choco')
doigts('choco', (18, 32, 46, 60), [(k('foley-wood-touch', 1.2 + .12 * i), .8, .1) for i in range(4)])
# 6. montre : une seconde de noir, puis seulement elle
A = dep('tierce'); x, j = A - .02, 0
while x < rep('tierce') - .06: batt(x, j, 1.15); x += .125; j += 1
pose(verre(1318, 1.8), rep('tierce'), .55, 0, .7); pose(verre(1976, 1.4), rep('tierce') + .04, .25, .2, .7); telephone('tierce', .4)
doigts('tierce', (22, 54), [(k('mechanical-latch-light'), .5, .02), (k('mechanical-latch-light', 1.15), .5, .02)])
A = dep('lormeau')
for i in range(12): batt(A - .3 + .6 * i / 11, i, .55)
# 7. couvreur : la pluie, puis les ardoises qui se posent
pose(fondu(f('rain', 1, 2.3), .3, .9), A - .1, .75, 0, .05); pose(f('thunder' if os.path.exists(FOL + 'thunder.flac') else 'impact', 0, 2.2, 40, 900), A + .1, .4, 0, .3)
for i in range(16): pose(ardoise(rng.uniform(.75, 1.25)), rep('lormeau') - .16 + .62 * (i / 15) ** .85, .5 + .3 * rng.random(), rng.uniform(-.6, .6), .3)
telephone('lormeau'); doigts('lormeau', (22, 52)); B = dep('lagrive')
for i in range(34): pose(ardoise(rng.uniform(.55, 1.05)), B - .3 + .44 * (i / 33) ** .9, .45 + .4 * rng.random(), rng.uniform(-.7, .7), .25)
pose(coup(58, .5, .12), B + .1, .7)
# 8. carrossier : la tôle ressort d'un coup, le pistolet à peinture
pose(k('foley-card-slide', .5), B + .5, .4); pose(k('pop-large-in', .7), rep('lagrive') - .12, 1.0); pose(metal(310, .9), rep('lagrive') - .1, .8, 0, .4); pose(coup(60, .5, .1), rep('lagrive') - .1, .7); telephone('lagrive')
doigts('lagrive', (22, 52), [(metal(720, .4), .3, .01), (k('foley-card-touch'), .5, .02)]); A = dep('altana')
pose(forme(egal(bruit(.86, 2600, 13000)), [0, .06, .5, .8, .86], [0, 1, .85, .3, 0]), A - .38, .75, 0, .1); pose(k('mechanical-latch-light', .8), A - .4, .5)
# 9. hôtel : le vent de la montagne, la porte, le parquet
pose(fondu(f('wind', 2, 2.9), .5, 1.2), A + .02, .7, 0, .1); pose(f('door'), rep('altana') + .28, .5, .2, .4); pose(egal(metal(1180, 1.6)), rep('altana'), .3, 0, .9); telephone('altana')
doigts('altana', (20, 44), (k('foley-paper-slide', 1.2), .3, .02))
# 10. piscine : l'eau monte dans le bassin, plouf
A = dep('piscine'); pose(k('foley-paper-slide', .8), A - .28, .5); pose(k('transform-fill', 1.05), A + .06, .95); pose(k('props-splash', .82), rep('piscine') - .02, 1.1, 0, .35); pose(bulle(420), rep('piscine') + .36, .4, .4); telephone('piscine')
for j, v in ((14, 1), (54, .9)): pose(k('mechanical-slider-light', v), tel_('piscine') + .36 + j / 60, .45, .1)
# le mur : l'eau recouvre tout, on est dessous
M = T['a_mur']; pose(k('props-splash', .6), M - .3, .9, 0, .4); pose(forme(egal(bruit(4.0, 60, 420)), [0, .3, 1, 3.2, 4], [0, .8, .55, .4, 0]), M - .25, .5, 0, .2)
for i in range(16): pose(bulle(rng.uniform(260, 700), rng.uniform(.05, .11)), M + .2 + .16 * i + rng.uniform(0, .1), .28, rng.uniform(-.7, .7), .4)
for d, q in ((.5, 54), (.72, 60)): pose(coup(q, .7, .16), M + d, .9, 0, .3)
P = T['prix']; pose(k('mechanical-shutter-heavy', .8), P, .5)
for i in range(3): pose(k('money-coin-drop', 1 + .06 * i), P + .34 + i * .1, (.9, .55, .4)[i], (-.2, .2, 0)[i], .3)
pose(coup(46, .9, .24), P + .34, 1.0, 0, .35); pose(k('foley-wood-touch', .8), P + .64, .8)
# la phrase : un vrai bruit par métier
Z = T['a_fin']; pose(k('foley-paper-slide', .8), Z - .26, .9); pose(k('foley-paper-touch', .9), Z + .1, .4)
V = [egal(assiette(1, .5, 900)), ardoise(.9), k('tone-ding-high'), metal(520, .4), k('foley-wood-touch', .9), k('props-scissors'), k('props-splash', 1.3), k('foley-glass-touch'), bulle(300, .12), k('mechanical-ratchet-light', 1.3)]
for i, x in enumerate(V): t = Z + .42 + i * .145; pose(x - 0 if i != 5 else x, t - (.12 if i == 5 else 0), .85, (-1) ** i * .2, .25); pose(k('keyboard-letter-medium'), t, .4)
Q = T['vide']; pose(k('writing-wipe', 1.6), Q - .04, .45)
for i in range(6): pose(k('keyboard-letter-medium', rng.uniform(.9, 1.1)), Q + .14 + i * .062, .55, -.2)
pose(k('keyboard-typing-quick-short'), Q + .56, .5, .1)
for a in (1.36, 1.82): pose(k('click-hover-soft'), Q + a, .35)
pose(k('foley-fabric-slide', .6), T['boucle'] - .02, 1.0); pose(k('foley-fabric-touch', .7), T['fin'] - .12, .7)
exec(fin)
