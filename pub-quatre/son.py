"""Bande-son des « 4 tests » : voix devant, un vrai bruit par geste, pas de musique ni de souffle. → public/son.wav, −14 LUFS.
Sons CC0 : wyzowl/sfx-kit ; BigSoundBank 1776 (métal)."""
import glob, json, math, os, re, subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__))); D = open('../pub-dix/son.py').read(); T_ = json.load(open('temps.json'))
S = open('../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = 'rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]
tete = re.sub(r"C = open.*?\nT = .*?\n", '', tete, flags=re.S).replace("float(re.search(r\"DUREE = ([\\d.]+)\", C).group(1))", str(T_['fin'])); exec(tete); T = T_; exec(D[D.index('KIT = '):D.index('TIC = (')]); V = T['voix']; F = T['fin']; TS = T['t']
def toc(t, v=1., g=.6, pan=0.): pose(k('foley-wood-touch', v), t - .01, g, pan, .08)
def tap(t, v=1., g=.8, pan=.05): pose(k('click-tap-firm', .85 * v), t - .02, g, pan, .04); pose(k('foley-glass-touch', .8 * v), t - .01, .34 * g, pan, .04)
def boum(t, g=.8, v=.8): pose(k('impact-deep-soft', v), t, g)
def plaque(t, v=1., g=.6): pose(k('foley-plastic-slide', 1.25 * v), t - .02, .42 * g, 0, .06); pose(k('mechanical-latch-heavy', 1.1 * v), t + .10, .85 * g, 0, .1); pose(k('foley-plastic-touch', .8 * v), t + .11, .8 * g, 0, .08)
def rate(t, i):   # la croix rouge : le jeton se retourne et claque
    p = (-.3, -.1, .1, .3)[i]; pose(k('mechanical-switch-heavy', 1.15), t - .10, .5, p, .06); pose(k('impact-heavy-firm', .92), t, .85, p, .14); boum(t, .75); pose(k('notification-failure-knock', .95 - .04 * i), t + .02, .42, p, .1)
# le téléphone saute et cogne le titre
pose(k('pop-large-out', .85), 0, .95, 0, .1); c = T['choc']; pose(k('impact-heavy-firm', 1.05), c, 1.0, 0, .14); boum(c, .9); pose(k('foley-glass-touch', .75), c, .7, 0, .08)
for i, (d, v) in enumerate(((.05, 1.1), (.11, .95), (.30, 1.2), (.36, 1.05), (.41, .9))): toc(c + d, v, (.55, .5, .6, .55, .5)[i], (-.3, .3, -.2, .1, .3)[i])
for i in range(4): t = c + .03 + .06 * i; pose(k('pop-small-out', .85 + .12 * i), t, .55, -.3 + .2 * i, .06); pose(k('click-snap-medium', .9 + .08 * i), t + .30, .5, -.3 + .2 * i, .06)
# à chaque test : la couleur déborde, le jeton avance
for i, a in enumerate(TS + [T['bon'], T['sinon'], T['liste']]): boum(a + .02, .62, .95); pose(k('foley-paper-slide', .95 + .04 * (i % 3)), a, .34, 0, .08)
for i, a in enumerate(TS): pose(k('click-snap-firm', .9 + .06 * i), a + .16, .55, -.3 + .2 * i, .05)
for i, t in enumerate(T['croix']): rate(t, i)
# 1. la recherche
plaque(TS[0] + .10)
for i in range(7): pose(k(('keyboard-letter-firm', 'keyboard-letter-medium')[i % 2], (1., 1.07, .95, 1.1, 1.02)[i % 5]), T['tape'] + .10 + .085 * (i + (i > 1)) + .14, .85, -.2 + .06 * i, .05)
for j in range(2): pose(k('foley-card-slide', 1.05 + .1 * j), T['sors'] - .02 + .15 * j, .55, 0, .06); pose(k('foley-card-touch', .9 + .1 * j), T['sors'] + .10 + .15 * j, .7, 0, .06)
t = T['sors'] + .34; pose(k('foley-plastic-touch', .65), t + .06, .6, 0, .1); pose(k('digital-blip-subtle', .7), t + .05, .35, 0, .1)
# 2. la page trop large
t = T['ouvre'] + .02; tap(t - .06); pose(k('foley-paper-slide', .8), t, .5, 0, .06); pose(k('impact-medium-firm', .85), t + .12, .75, 0, .12)
for i, q in enumerate((.02, .34, .66)): t = T['zoom'] + q; pose(k('foley-glass-touch', .9 + .05 * i), t - .02, .5, 0, .04); pose(k('transform-stretch', 1.5 + .22 * i)[:int(.34 * SR)], t, .52, 0, .06); pose(k('foley-glass-slide', 1.3 + .1 * i)[:int(.24 * SR)], t, .34, 0, .04)
# 3. l'adresse et le cadenas
plaque(T['adresse'] - .02, .9, .7); a = T['adresse'] + .32; pose(k('mechanical-lock-heavy', .9), a + .15, .8, 0, .1); pose(b('1776', .05, .4, 1.1, .3), a + .15, .5, 0, .16)
c = T['cadenas']; pose(k('mechanical-lock-light', 1.0), c - .02, .9, 0, .08); pose(k('mechanical-latch-heavy', 1.35), c + .01, .8, 0, .08)
t = c + .10 + math.sqrt(2 * 1.0 / 22); v_ = 22 * math.sqrt(2 * 1.0 / 22) * .40
for i in range(3): pose(k('impact-heavy-hard', 1.0 + .1 * i), t, (.95, .5, .25)[i], .05, .16); pose(b('1776', .05, .5, .8 + .12 * i, .3), t, (.85, .45, .22)[i], .05, .2); (boum(t, .8, .8) if i == 0 else None); t += 2 * v_ / 22; v_ *= .4
# 4. le numéro : on appuie, rien, tout tombe
plaque(T['appuie'] - .16, 1.05, .65)
for i, q in enumerate((T['appuie'] + .34, T['sonne'] + .20, T['sonne'] + .46)): tap(q + .08, 1 + .05 * i, 1.05, .2)
pose(k('digital-power-down', 1.5)[:int(.5 * SR)], T['chute'] - .05, .34, 0, .08); rng = np.random.default_rng(3)
for i in range(10): toc(T['chute'] + .028 * ((i * 5) % 14) + .47 + .02 * (i % 3), rng.uniform(1.2, 1.9), rng.uniform(.28, .45), rng.uniform(-.4, .4)); toc(T['chute'] + .028 * ((i * 5) % 14) + .83, rng.uniform(1.5, 2.1), .14, rng.uniform(-.4, .4))
# quatre sur quatre
for i in range(4): t = T['bon'] + .10 + .10 * i; pose(k('tone-ding-mid', (1, 1.122, 1.26, 1.498)[i]), t, .42, -.3 + .2 * i, .16); pose(k('click-snap-firm', 1. + .07 * i), t, .55, -.3 + .2 * i, .06)
toc(T['touche'], .9, .5); toc(T['touche'] + .16, 1.0, .4)
# sinon : il fait deux tours et c'est un site neuf
a = T['sinon'] + .05
for i in range(9): pose(k('mechanical-ratchet-light', 1.2)[:int(.05 * SR)], a + .74 * (i / 9) ** .8, .5 - .02 * i, .2 * (-1) ** i, .05)
pose(k('impact-medium-firm', 1.), a + .78, .8, 0, .14); pose(k('foley-glass-touch', .7), a + .78, .6, 0, .08); pose(k('notification-success-pluck', 1.), a + .80, .34, 0, .16)
for i in range(5): t = T['prix'] - .10 + .055 * i + math.sqrt(2 * 1.3 / 30); pose(k('impact-heavy-firm', .85 + .07 * i), t, .8 if i in (0, 4) else .5, -.3 + .15 * i, .14)
boum(T['prix'] + .36, 1.); pose(k('money-coin-drop', 1.), T['prix'] + .42, .34, .1, .12); toc(T['prix'] + .46, .9, .5)
for i in range(5): t = T['offre'] + .13 * i; pose(k('foley-card-slide', 1.1 + .06 * i), t, .40, (-1) ** i * .2, .05); pose(k('click-snap-firm', .9 + .07 * i), t + .11, .62, (-1) ** i * .2, .06)
# la liste à garder
for i in range(4): t = T['liste'] + .02 + .09 * i; pose(k('foley-card-slide', 1. + .06 * i), t, .45, 0, .05); pose(k('mechanical-latch-heavy', 1.05 + .06 * i), t + .12, .55, 0, .08)
for i, t in enumerate((T['score'] - .35, T['score'] - .1, T['score'] + .1, T['score'] + .25, T['com'] - .05, T['com'] + .1)): toc(t + .08, .95 + .06 * (i % 3), .5, -.2 + .08 * i)
pose(k('writing-marker-tick', 1.1), T['com'] + .5, .4, 0, .06)
for i in range(4): pose(k('pop-small-in', 1.1 + .1 * i), F - .32 + .04 * i, .45, -.2, .05)
pose(k('foley-fabric-slide', 1.2), F - .34, .3, 0, .05)
rt = np.random.default_rng(1).normal(size=N + 4000); rt = np.convolve(rt, np.ones(60) / 60, 'same')[:N]; sec += (rt * .0012 / rt.std())[:, None]
v, vsr = sf.read('public/voix.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; e_ = np.sqrt(np.convolve(v ** 2, np.ones(3600) / 3600, 'same')); d = 1 - .48 * np.clip(e_ / .03, 0, 1); d = np.convolve(d, np.ones(4800) / 4800, 'same')
for t in [T['choc']] + T['croix'] + [T['cadenas'] + .40]: _a = int((t - .03) * SR); d[max(0, _a):_a + int(.18 * SR)] = np.maximum(d[max(0, _a):_a + int(.18 * SR)], .85)
sec *= d[:, None]; mouille *= d[:, None]; sec *= .8; sec += v[:, None] * 1.4
exec(fin)
