"""Bande-son de la pub « Suivant » : voix devant, un vrai bruit par geste, pas de musique. Sortie public/son-suivant.wav, -14 LUFS.
Sons CC0 : wyzowl/sfx-kit, Kenney, BigSoundBank ; voix VoxCPM2 en local (public/voix-suivant.wav, faite par suivant.py)."""
import glob, json, os, re, subprocess
D = open('../pub-dix/son.py').read(); J = json.load(open('src/suivant.json')); T_, V = J['T'], J['v']
S = open('../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = 'rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]
tete = re.sub(r"C = open.*?\nT = .*?\n", '', tete, flags=re.S).replace("float(re.search(r\"DUREE = ([\\d.]+)\", C).group(1))", str(T_['fin'])); exec(tete); T = T_; exec(D[D.index('KIT = '):D.index('TIC = (')])
def coup(q=60): return k('impact-deep-soft', float(np.clip(q / 60, .7, 1.25)))
ardoise = lambda q=1.: b('1022', PIERRES[int(rng.integers(7))] - .01, .2, 1.25 * q, .09)
# 0 s : le doigt se pose sur la vitre, puis fait défiler ; le compteur bat
pose(k('foley-glass-touch'), .0, .95, .15, .05)
for t in (T['sw1'], T['sw2']): pose(k('foley-glass-slide', 1.15), t - .03, .55, .2, .05); pose(k('foley-paper-slide', 1.3), t, .25, .1, .05)
u = .0
while u < T['choc1'] - .05: pose(k('data-tick', 1.0 + .12 * (u > 2)), u, .34 + .16 * u / 3, -.25, .05); u += .25 if u < 2 else .125
pose(k('digital-denied', 1.0), V['c2']['a'] - .04, .30); pose(k('impact-light-soft', .9), V['c2']['a'], .55)
# « Suivant ! » : la page part, le compteur se fige
pose(k('foley-card-slide', .9), T['part'] - .02, .85, -.2, .1); pose(k('click-latch-firm'), T['choc1'], .8); pose(k('foley-paper-touch', .8), V['c2']['a'] + .1, .5, .2, .05); pose(k('foley-paper-slide', 1.6), V['c2']['a'] + .16, .5, .2, .05); pose(k('click-tap-firm'), T['part'] + .44, .75, .1, .05); pose(k('foley-card-touch'), T['choc1'] + .22, .6, .2, .08); pose(ken('confirmation_001'), T['choc2'] - .14, .14, .2)
pose(k('impact-heavy-firm'), T['choc1'], .75, 0, .25); pose(k('impact-heavy-hard', .9), T['choc2'], .95, 0, .35); pose(coup(46), T['choc2'], .7)
# retour en arrière, le nouveau site, l'appui
pose(k('data-decrease-short', 1.2), T['rembob'], .55); pose(k('impact-medium-firm', 1.1), T['rembob'], .6); pose(k('impact-medium-firm', 1.3), T['neuf'], .75); pose(note_ := k('digital-blip-clear'), T['neuf'] + .03, .3); pose(k('click-tap-firm'), T['tap'], .9, .1, .1)
D0 = T['tap']; u = D0 + .3
while u < V['c4']['a'] + .1: pose(k('data-tick', 1.0), u, .32, -.25, .05); u += .25
pose(k('click-latch-firm'), T['envoi'], .7); pose(k('foley-card-slide', 1.1), D0 + .1, .45); pose(coup(52), D0 + .6, .75, 0, .3)
for i, q in enumerate(np.linspace(D0 + .75, T['envoi'] - .25, 13)): pose(ardoise(rng.uniform(.95, 1.1)), q + rng.uniform(-.03, .03), .24 + .16 * (i % 3 == 0), rng.uniform(-.5, .5), .12)
pose(k('impact-light-firm'), V['c4']['a'] + .2, .45); pose(k('impact-heavy-firm', 1.2), T['envoi'] + .1, .75, 0, .25); pose(k('foley-card-touch', 1.1), V['c5']['a'] - .05, .7); pose(k('click-tap-firm', 1.1), T['envoi'], .8); pose(ken('confirmation_001'), T['envoi'] + .1, .16)
# un métier par mot, chacun son bruit ; la carte claque
for i, (a, m) in enumerate(zip(T['mots'], (b('1190', 15.66, .7, 1., .3), k('click-latch-firm', .9), k('foley-fabric-slide', .9), k('foley-card-slide', 1.2)))): pose(k('impact-medium-firm', .95 + .06 * i), a, .55, (-1) ** i * .15, .1); pose(m, a + .03, .55, (-1) ** i * .3, .15)
pose(k('foley-card-touch', 1.2), T['mots'][0] + .1, .6, -.2, .08)
# le prix tombe, les étiquettes se posent, on tape SITE
pose(k('impact-heavy-hard'), T['prix'], 1.0, 0, .3); pose(coup(44), T['prix'], .8); pose(k('impact-heavy-firm', 1.15), T['compris'], .7, 0, .2)
for i in range(3): pose(k('foley-card-touch', 1.05 + .06 * i), T['prix'] + .16 + .09 * i, .5, (-1) ** i * .3, .08)
pose(k('impact-medium-firm', 1.1), T['ecris'], .6); tp = T['site']
for i in range(4): pose(k('keyboard-letter-medium', .95 + .05 * i), tp + .07 * i - .01, .75, .1, .05)
pose(k('click-tap-firm'), tp + .36, .85, .3, .05); pose(ken('confirmation_001'), tp + .44, .16); pose(k('impact-medium-firm', 1.0), T['avant'], .7, 0, .15); pose(k('foley-card-slide', .9), T['fin'] - .26, .7, 0, .1)
v, vsr = sf.read('public/voix-suivant.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; e = np.sqrt(np.convolve(v ** 2, np.ones(3600) / 3600, 'same')); d = 1 - .5 * np.clip(e / .03, 0, 1); d = np.convolve(d, np.ones(4800) / 4800, 'same'); sec *= d[:, None]; mouille *= d[:, None]; sec *= .8; sec += v[:, None] * 1.25
exec(fin.replace('public/son.wav', 'public/son-suivant.wav'))
