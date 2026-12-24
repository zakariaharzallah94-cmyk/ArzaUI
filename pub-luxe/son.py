"""Bruitages de la pub Vesprée / Tierce, calés sur contenu.ts. Pas de musique. Sortie public/son.wav, -14 LUFS. Outils communs : ../pub-portfolio/son.py (début et fin)."""
S = open('../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = 'rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]
exec(tete); tic, clic, pop, cloche = ken('click_002'), ken('click_001'), ken('drop_002'), ken('impactBell_heavy_000')

def norm(x): return x / (np.abs(x).max() + 1e-9)
def bulle(f, d=0.09):
    t = np.arange(int(d * SR)) / SR; g = f * (1 + 0.9 * (t / d) ** 2); return np.sin(2 * np.pi * np.cumsum(g) / SR) * np.exp(-t / (d * 0.35)) * np.minimum(1, t / 0.003)
def coule(d, dens=26):
    """Filet de chocolat : souffle grave épais, bulles rondes."""
    n = int(d * SR); t = np.arange(n) / SR; x = norm(bruit(d, 140, 620)) * (0.7 + 0.3 * np.sin(2 * np.pi * 2.3 * t + np.sin(5 * t))) * 0.5
    for _ in range(int(d * dens)):
        i = int(rng.uniform(0, d - 0.12) * SR); b = bulle(rng.uniform(170, 520), rng.uniform(0.05, 0.12)) * rng.uniform(0.15, 0.6); x[i:i + len(b)] += b
    return norm(x)
def tourne(d, a=0.4, b=1.0):
    """Tourbillon : souffle qui tourne de plus en plus vite."""
    n = int(d * SR); u = np.arange(n) / n; ph = np.cumsum((2.2 + 8 * u ** 1.6) / SR); x = np.zeros(n); r = rng.standard_normal(n)
    for f0, w in ((260, 1), (520, .8), (1100, .5)): x += filtre(r, f0 * .7, f0 * 1.5) * w * (0.55 + 0.45 * np.sin(2 * np.pi * ph + f0))
    return norm(x) * (a + (b - a) * u)
def choc(f, v=1.0):
    t = np.arange(900) / SR; return filtre(rng.standard_normal(2400), f * .8, f * 1.25) * np.exp(-np.arange(2400) / 120) * v
def battement(t0, k, g=0.5):
    pose(norm(choc(4200 if k % 2 else 3700)) * .55, t0, g, 0, .35); pose(norm(choc(5600)) * .3, t0 + .0045, g, .1, .35); pose(norm(choc(3000 if k % 2 else 2700)) * .85, t0 + .0105, g, -.1, .35)
def tinte(f, d=1.4, g=1.0):
    t = np.arange(int(d * SR)) / SR; return g * sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / q) for r, a, q in ((1, 1, .5), (2.76, .5, .22), (5.4, .28, .1), (8.9, .12, .05))) * np.minimum(1, t / .0008) / 1.8
def glisse(t0, pan=0.0, g=.5, d=.4): pose(souffle(d, 420, 2600, .5), t0, g, pan)

# 1. le chocolat coule
pose(forme(coule(4.6), [0, .02, 2, 2.5, 4.6], [.8, .8, .8, .34, .12]), 0, .5, 0, .15); pose(coup(50, .7, .16), .02, .45)
pose(souffle(.62, 320, 2400, .6), T['tel'], .6); pose(coup(64, .4, .08), T['tel'] + .52, .5); pose(tic, T['tel'] + .56, .4)
D = T['defile']
for i, (a, d) in enumerate(((0, .4), (.6, .3), (1.07, .35))): glisse(D + a, (-1) ** i * .3, .5, d + .1)
pose(forme(tourne(1.5), [0, .3, 1.1, 1.5], [0, .6, .7, 0]), D + .5, .42, 0, .2)
for i in range(8): pose(tic, D + .05 + i * .045 + (i > 3) * .45, .14, .3)
P = T['plein']; pose(souffle(.6, 260, 3000, .55), P - .32, .72); pose(coup(46, .9, .22), P + .2, .75, 0, .35)
craque = np.concatenate([norm(bruit(.03, 900, 7000)) * np.exp(-np.arange(int(.03 * SR)) / 260), np.zeros(int(.012 * SR)), norm(bruit(.09, 500, 5200)) * np.exp(-np.arange(int(.09 * SR)) / 900)])
pose(craque, P + .62, .75, 0, .3); pose(coup(90, .3, .05), P + .62, .5)
for i, (d, f) in enumerate(((.82, 300), (1.0, 380), (1.2, 470), (1.42, 580))): pose(bulle(f, .14), P + d, .3, (-1) ** i * .3, .5)
# 2. la boîte se remplit
B = T['boite']; glisse(B - .1, .2, .6, .5); G = B + .1
for i, f in enumerate((24, 40, 56, 72)): pose(clic, G + f / 60, .4); pose(ken('drop_003'), G + f / 60 + .12, .5, -.3 + i * .2); pose(bois(190 + 22 * i, .2), G + f / 60 + .12, .32, -.3 + i * .2); pose(note(76 + (0, 3, 7, 12)[i], .8), G + f / 60 + .12, .1, 0, .6)
pose(clic, G + 96 / 60, .5)
for i in range(5): pose(ken('drop_003'), G + 1.68 + i * .055, .42, -.4 + i * .2); pose(bois(210 + 26 * i, .2), G + 1.68 + i * .055, .28)
for i, m in enumerate((76, 80, 83, 88)): pose(note(m, 1.4), G + 1.95 + i * .04, .13, -.3 + i * .2, .8)
# 3. on plonge, le tourbillon devient cadran
V = T['tourbillon']; M = T['montre']; pose(souffle(.6, 260, 2800, .75), V - .45, .75); pose(forme(tourne(M - V + .15, .35, 1), [0, .15, M - V - .04, M - V + .13], [0, .7, 1, 0]), V, .85, 0, .15)
pose(forme(coule(1.2, 34), [0, .2, 1.1, 1.2], [0, .5, .4, 0]), V, .35)
pose(tinte(1318), M, .55, 0, .8); pose(tinte(1976, 1.2), M + .03, .3, .2, .8); pose(coup(48, .9, .22), M, .8, 0, .4)
for i in range(10): pose(tic, M + .06 + .07 * i ** 1.25, .22 - .012 * i, .3 - i * .06)
k, x = 0, M + .75
while x < T['rubis'] - .1: battement(x, k, .6); x += 1 / 6; k += 1
pose(clic, M + .3, .12); R0 = T['rubis']; pose(souffle(.62, 280, 3600, .78), R0 - .5, .85)
# 4. les rouages, puis tout s'écarte
C = T['rouage']; pose(tinte(2093, 1.6), C, .42, 0, .9); pose(coup(56, .5, .1), C, .6)
x, k = C - .4, 0
while x < C + 1.3: battement(x, k, .3 + .2 * (x > C)); x += .083; k += 1
pose(souffle(.9, 400, 1700, .5), C + .35, .45)
for i, (d, f) in enumerate(((.62, 1046), (.74, 1174), (.85, 1318), (.96, 1568), (1.08, 1760), (1.22, 2093), (1.38, 2349))): pose(tinte(f, .9), C + d, .17, -.5 + i * .17, .9)
# 5. les cadrans, la gravure
K = T['choix']; glisse(K - .08, -.2, .6, .5); L = K + .1; pose(coup(64, .4, .08), K + .42, .4)
for i, f in enumerate((26, 54, 82)): pose(clic, L + f / 60, .6); pose(tinte((1046, 1396, 1174)[i], .9), L + f / 60 + .02, .26, -.2 + i * .2, .7); pose(souffle(.3, 900, 3000, .4), L + f / 60, .14)
glisse(L + 86 / 60, 0, .36); pose(souffle(.8, 420, 2300, .6), L + 100 / 60, .6)
for f, d in ((126, .24), (143, .1), (152, .34), (176, .1), (185, .4), (212, .1)): e = norm(bruit(d, 2600, 9000)) * (.6 + .4 * np.sign(np.sin(np.arange(int(d * SR)) / SR * 2 * np.pi * 62))); pose(forme(e, [0, .01, d - .02, d], [0, 1, .8, 0]), L + f / 60, .3, .1, .4)
pose(tinte(1568, 1.2), L + 220 / 60, .22, 0, .8)
# 6. l'aiguille balaie, le prix tombe
A = T['prix']; pose(souffle(.66, 380, 3200, .62), A - .02, .85)
for i in range(12): pose(tic, A + .62 * (i / 11) ** .8, .22, .5 * np.sin(i / 11 * 6.28))
pose(coup(44, 1, .28), A + .56, .95, 0, .45); pose(cloche, A + .56, .18, 0, .7)
for i in range(9): pose(tic, A + .62 + i * .03, .15, (i - 4) / 6)
N0 = T['chiffre']
for i in range(26): pose(ken('tick_002'), N0 + .55 * (i / 25) ** 1.4, .26, -.3 + .6 * (i % 4) / 3)
for i in range(4): t0 = N0 + .5 + i * .13; pose(bois(240 - 14 * i, .2), t0, .6, -.3 + i * .2); pose(ken('switch_002'), t0, .45, -.3 + i * .2)
pose(tinte(1318, 1.8), N0 + 1.03, .4, 0, .8); pose(tinte(1760, 1.6), N0 + 1.08, .3, .2, .8); pose(coup(54, .8, .2), N0 + 1.03, .85, 0, .35)
Q = T['marque']; pose(souffle(.35, 500, 2600, .6), Q - .12, .4)
for i, m in enumerate((69, 73, 76, 81)): pose(note(m, 1.7), Q + .2 + i * .055, .2, .4 - i * .2, .7)
pose(pop, Q + .46, .5); Z = T['boucle']; pose(forme(coule(.62, 60), [0, .5, .62], [.2, 1, .8]), Z, .8); pose(souffle(.62, 1800, 260, .7), Z, .6); pose(coup(46, .7, .18), T['fin'] - .1, .6)
exec(fin)
