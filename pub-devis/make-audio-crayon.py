"""Bande-son de « Le prix rayé » : voix, vrai crayon sur papier (BigSoundBank, CC0), téléphone, atelier le soir. Pas de musique. Sortie public/mix-crayon.wav, -14 LUFS."""
import glob, json, os, re, subprocess
X = json.load(open('src/crayon.json')); G = json.load(open('src/crayon-gestes.json')); Q = json.load(open('src/plans-crayon.json')); L = X['lignes']; DU = X['duree'] / 60; os.makedirs('out', exist_ok=True)
D = open('../pub-dix/son.py').read(); S = open('../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = 'rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]
tete = re.sub(r"C = open.*?\nT = .*?\n", '', tete, flags=re.S).replace("float(re.search(r\"DUREE = ([\\d.]+)\", C).group(1))", str(DU)); exec(tete); exec(D[D.index('KIT = '):D.index('TIC = (')])
vx, vsr = sf.read('public/crayon.wav', always_2d=True); vx = vx.mean(1); vx = resample_poly(vx, SR, vsr) if vsr != SR else vx; u = np.arange(N) / SR
app, prix, carton = (Q[c] / 60 for c in ('app', 'prix', 'carton')); a = lambda i: L[i]['a'] / 60; z = lambda i: L[i]['b'] / 60
def env(*c): return np.interp(u, [x for x, _ in c], [y for _, y in c])
# l'atelier le soir : souffle de pièce et horloge, coupés dans l'appli
piece = filtre(rng.normal(0, 1, N), 70, 480); piece /= np.sqrt((piece ** 2).mean()); R = env((0, 1), (app - .05, 1), (app + .15, .25), (prix - .1, .25), (prix + .2, 1), (DU, 1)); sec += np.stack([piece, np.roll(piece, 5000)], 1) * R[:, None] * .010
for i, t in enumerate(np.arange(.5, DU, 1.0)):
    if t < app or t > prix: pose(k('data-tick', .62 if i % 2 else .7), t, .10 + .06 * (z(5) < t < G['sort']), .5, .5)
# le crayon : un vrai trait par geste, pris dans quatre enregistrements
TRAITS = [('3233', .4, .40), ('3233', 1.1, .15), ('3233', 1.45, .35), ('3233', 2.1, .25), ('3233', 4.55, .65), ('3233', 5.4, .6), ('3233', 7.65, .55), ('3234', 1.25, .25), ('3234', 1.75, .2), ('3234', 2.8, .5), ('3234', 6.2, .25), ('3235', .45, .25), ('3235', 2.1, .4), ('3235', 3., .2), ('3235', 6.8, .2), ('0221', .15, .45), ('0221', 5.6, .35), ('0221', 8.2, .3), ('0221', 10.85, .55), ('0221', 16.7, .45), ('0221', 22.4, .6)]
vu = []
def trait(d):
    r = sorted(TRAITS, key=lambda c: abs(c[2] - d) + .25 * (c in vu[-6:])); c = r[0]; vu.append(c); v = float(np.clip(c[2] / d, .75, 1.35)); return b(c[0], c[1] - .01, min(d + .04, (c[2] + .03) / v), v, .04)
def ecrit(gestes, dec=0., g=.42):
    for x in gestes:
        t = x['t'] + dec
        if x['fort'] == 0 and x['d'] > .02: pose(trait(x['d']), t, g * rng.uniform(.85, 1.1), .1, .12)
        if x['fort'] == 1: pose(b('0221', 20.86, x['d'] + .1, 1.05, .05), t, .85, .1, .15); pose(k('foley-paper-touch', .8), t, .35); pose(coup(60, .4, .1), t + .02, .25)
        if x['fort'] == 2: pose(k('foley-wood-touch', 1.5), t, .28, .15, .2)
        if x['fort'] == 3: pose(k('foley-wood-touch', 1.05), t, .6, .1, .3); pose(k('foley-paper-touch', .7), t, .3)
ecrit([x for x in G['gestes'] if x['t'] >= 0])
pose(trait(.12), .0, .3)
for i, (d, f) in enumerate(G['ecrit'][1:]): pose(k('foley-card-touch', 1.2 - .12 * i), f + .07, .22)  # −200 €
pose(k('foley-fabric-slide', .9), G['sort'] - .15, .28, .3)
# le téléphone s'allume et vibre sur le bois
def vibre(d=.34):
    n = int(d * SR); t = np.arange(n) / SR; x = np.sign(np.sin(2 * np.pi * 158 * t)) * .5 + np.sin(2 * np.pi * 316 * t) * .4 + .25 * rng.normal(0, 1, n); return filtre(x, 110, 1500) * np.minimum(1, t / .02) * np.minimum(1, (d - t) / .04)
pose(vibre(), G['vibre'], .30, .2, .2); pose(vibre(), G['vibre'] + .46, .26, .2, .2); pose(note(83, .5), G['vibre'], .13, .2, .4); pose(note(88, .7), G['vibre'] + .1, .11, .2, .4)
pose(coup(44, .9, .26), a(6), .42, 0, .4); pose(trait(.4), a(7) + .8, .5); pose(k('foley-card-touch', .8), a(7) + 1.05, .3)
# l'appli : l'appui, la dictée, les lignes du devis
dic = a(9); touche = dic - .2; fini = z(9) + 8 / 60; doc = a(10) - 26 / 60; tot = a(10) + 40 / 60
pose(souffle(.55, 260, 2200, .5), app - .16, .34); pose(k('foley-wood-touch', .9), app + .02, .4); pose(k('click-tap-medium'), touche, .6); pose(note(79, .3), touche + .04, .11); pose(note(84, .4), touche + .13, .11)
pose(note(84, .25), fini, .09); pose(note(79, .35), fini + .1, .09)
pose(k('foley-paper-slide', .9), doc, .55); pose(souffle(.5, 400, 2400, .5), doc, .22)
for i in range(5): pose(k('keyboard-letter-medium', 1.1 + .05 * i), doc + (26 + i * 8) / 60, .32, .1 * i - .2)
pose(k('foley-card-touch', 1.1), doc + 74 / 60, .5); pose(b('3233', 2.62, .5, 1.1, .06), tot + 18 / 60, .55); pose(note(81, .7), tot + 40 / 60, .12, 0, .4)
# la fin : le crayon se repose, la réponse, la marque
pose(souffle(.5, 1600, 280, .45), prix - .2, .3); fe = G['ecrit'][0][1]; ecrit([x for x in G['gestes'] if x['fort'] == 0 and 0 <= x['t'] < fe], prix); pose(k('foley-fabric-slide', .9), prix + fe + .3, .28, .3); pose(vibre(.26), z(11) + 8 / 60, .24, 0, .2); pose(note(88, .7), z(11) + 9 / 60, .13, 0, .4)
pose(k('foley-card-touch', 1.), carton - 6 / 60, .5); pose(coup(50, .6, .18), carton - 6 / 60, .35); pose(k('foley-card-touch', 1.2), carton + 8 / 60, .38)
v = np.zeros(N); n = min(N, len(vx)); v[:n] = vx[:n]; e = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, 'same')); d = 1 - .40 * np.clip(e / .03, 0, 1); d = np.convolve(d, np.ones(7200) / 7200, 'same'); sec *= d[:, None]; mouille *= d[:, None]
v *= .16 / (np.sqrt((v[np.abs(v) > .01] ** 2).mean()) + 1e-9); sec += v[:, None]
exec(fin)
os.replace('public/son.wav', 'public/mix-crayon.wav')
