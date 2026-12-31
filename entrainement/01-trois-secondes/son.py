"""Bande-son : voix devant, un vrai bruit par geste, pas de musique. → public/son.wav, −14 LUFS. Sons CC0 : wyzowl/sfx-kit ; BigSoundBank 2138 chronomètre, 2657 réveil mécanique, 0541 craie au tableau, 1289 pluie."""
import glob, json, os, re, subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__))); D = open('../../pub-dix/son.py').read(); T_ = json.load(open('temps.json'))
S = open('../../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = 'rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]
tete = re.sub(r"C = open.*?\nT = .*?\n", '', tete, flags=re.S).replace("float(re.search(r\"DUREE = ([\\d.]+)\", C).group(1))", str(T_['fin'])); exec(tete); T = T_; exec(D[D.index('KIT = '):D.index('TIC = (')]); V = T['voix']
TK = (.09, .67); PC = (9.05, 9.50, 10.70, 11.15, 11.70, 12.30, .10, 4.55, 5.50)
def tic(t, i, g=.55): pose(b('2138', TK[i % 2], .085, 1. + .02 * (i % 3), .03), t - .004, g, .28, .06)
def trait(t, i, d=.10, g=.62): pose(b('0541', PC[i % 9] - .02, d, 1. + .05 * (i % 4), .03), t - .015, g, -.35, .12)
def ecrit(t, d, n, g=.62): [trait(t + d * j / n, j + n, d / n * .95, g) for j in range(n)]
def efface(t): pose(k('foley-fabric-slide', 1.25), t, .60, -.3, .06); pose(k('foley-paper-slide', .9), t + .02, .26, -.3, .06)
for i in range(29): tic(i * .1, i, .55 + .95 * (i / 29) ** 1.6)
for i in range(9): tic(2.05 + i * .1, i + 1, .55 + .5 * i / 9)   # deux fois plus serré dans la dernière seconde
for a in (.24, .68, 1.12, 1.60, 1.92, 2.22, 2.46, 2.70): pose(k('foley-glass-slide', 1.3 + .1 * (a > 1.5))[:int(.16 * SR)], a - .03, .34, .05, .04); pose(k('foley-glass-touch', 1.3)[:int(.1 * SR)], a - .05, .16, .05, .03)   # le doigt qui fait défiler
ecrit(T['craie'][1][1], .30, 2, .55)
q = T['sonne']; pose(fondu(b('2657', .16, .95, 1.12, .3), .002, .35), q, 1.05, .28, .22); pose(k('impact-deep-soft', .85), q, .75, 0, .1); pose(k('foley-glass-touch', .7), q + .01, .45, .28, .1)
pose(k('foley-card-slide', 1.2), T['trouve'], .34, .05, .05); pose(k('foley-paper-slide', 1.5)[:int(.3 * SR)], T['cercle'], .55, .05, .05); efface(T['craie'][0][2] + .16)
r = T['craie'][2]; ecrit(r[1], r[3], 2, .7); r = T['craie'][3]; ecrit(r[1], r[3], 4, .80); c = T['craie'][4]; ecrit(c[1], c[3], 7, .50)
pose(k('click-tap-firm', .9), T['appel'] - .02, .50, .05, .04); a_ = np.sin(2 * np.pi * 440 * np.arange(int(.42 * SR)) / SR); pose(fondu(filtre(a_ * .2, 300, 3000), .01, .03), T['appel'] + .30, .26, .05, .1); pose(k('foley-card-slide', 1.15), T['appel'], .40, .05, .05)
efface(T['craie'][2][2]); pose(k('swipe-fast-soft', 1.1), T['remonte'], .30, .05, .05)
n = 9; m = T['remonte'] + .02; d = T['depart'] - .10 - m; [pose(k('mechanical-ratchet-light', 1.0 + .05 * j)[:int(.07 * SR)], m + d * j / n, .50, .28, .05) for j in range(n)]
pose(k('click-latch-firm', 1.1), T['depart'] - .02, .60, .28, .06); pose(k('foley-card-slide', 1.1), T['neuf'], .42, .05, .06)
for i in range(1, 8): tic(T['depart'] + i * .1, i, .62)
z = T['tape']; pose(k('click-tap-firm', .85), z - .02, .80, .05, .05); pose(k('mechanical-switch-heavy', 1.15), z + .02, .62, .28, .08); pose(k('tone-ding-mid', 1.0), z + .05, .30, .1, .25)
pose(k('foley-card-slide', 1.15), T['appel2'], .46, .05, .05); pose(fondu(filtre(a_ * .2, 300, 3000), .01, .03), T['appel2'] + .22, .26, .05, .1); pose(k('foley-card-slide', 1.0), T['vide'], .44, .05, .06); x = T['craie'][5]; ecrit(x[1], x[3], 8, .74); efface(x[2]); y = T['craie'][6]; ecrit(y[1], y[3], 7, .62); efface(y[2]); y = T['craie'][7]; ecrit(y[1], y[3], 11, .60); efface(y[2]); y = T['craie'][9]; ecrit(y[1], y[3], 7, .55); efface(y[2]); y = T['craie'][8]; ecrit(y[1], y[3], 3, .5)
n = 1
while V['E5'] + n * .1 < V['E5'] + 2.25: tic(V['E5'] + n * .1, n, .62); n += 1
for j, a in enumerate((T['v7'] - .02, T['v7'] + .54, T['v7'] + 1.02)): pose(k('foley-glass-slide', 1.25 + .08 * j)[:int(.18 * SR)], a, .46, .05, .05); pose(k('click-latch-firm', 1.2 + .1 * j), a + .12, .36, .05, .05)
pose(k('click-tap-firm', .85), T['ouvre'] - .03, .80, .05, .05); pose(k('foley-card-slide', .9), T['ouvre'] + .02, .50, .05, .08); pose(k('tone-ding-mid', 1.12), T['ouvre'] + .22, .26, .05, .25); pose(k('mechanical-switch-heavy', 1.2), T['ouvre'] + .80, .42, .05, .08); pose(k('foley-card-slide', 1.1), T['v6'], .44, .05, .06); pose(k('foley-paper-slide', 1.2)[:int(.25 * SR)], T['v6'] + .76, .40, .05, .06)
for j in range(7): pose(k('mechanical-ratchet-light', 1.05 + .05 * j)[:int(.07 * SR)], T['fin'] - .52 + .46 * j / 7, .42, .28, .05)
for j in range(9): pose(k('click-tap-firm', 1.5 + .06 * (j % 3))[:int(.05 * SR)], T['v6'] + .72 * (j + 1) / 9, .20, .05, .03)
for q_ in (1.5, T['remonte'] + .42, V['E5'] + 1.0): pose(k('click-latch-firm', 1.5), q_ + .06, .24, .28, .05)
tt = np.arange(N) / SR; pl = np.tile(b('1289', 2., 9., 1., .4, 160, 7500), 3)[:N]; pl *= .0085 / np.sqrt((pl ** 2).mean()); pl *= 1 + 4.5 * np.clip((tt - T['neuf']) / .15, 0, 1) * np.clip((T['vide'] + .1 - tt) / .3, 0, 1); sec += pl[:, None]
v, vsr = sf.read('public/voix.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; e_ = np.sqrt(np.convolve(v ** 2, np.ones(3600) / 3600, 'same')); du = 1 - .45 * np.clip(e_ / .03, 0, 1); du = np.convolve(du, np.ones(4800) / 4800, 'same')
sec *= du[:, None]; mouille *= du[:, None]; sec *= .85; sec += v[:, None] * 1.45
exec(fin.replace('-3.4 / 20', '-4.8 / 20'))
