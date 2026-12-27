"""Bande-son de « La seule vitrine éteinte de la rue » : voix devant, un vrai bruit par geste, la pluie derrière, pas de musique. → public/son.wav, −14 LUFS.
Sons CC0 : wyzowl/sfx-kit, BigSoundBank (1092 vrai disjoncteur, 3061 et 3062 interrupteurs industriels, 2118 néon, 2143 et 2145 ampoule qui hésite, 0514 pas d'homme, 0166 talons, 1289 pluie sur le béton)."""
import glob, json, os, re, subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__))); D = open('../pub-dix/son.py').read(); T_ = json.load(open('temps.json'))
S = open('../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = 'rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]
tete = re.sub(r"C = open.*?\nT = .*?\n", '', tete, flags=re.S).replace("float(re.search(r\"DUREE = ([\\d.]+)\", C).group(1))", str(T_['fin'])); exec(tete); T = T_; exec(D[D.index('KIT = '):D.index('TIC = (')]); V = T['voix']
DISJ = (.30, 2.43, 4.05, 9.39, 13.81)
def clac(t, i=0, g=1., pan=0.): pose(b('1092', DISJ[i % 5] - .02, .30, .92 + .04 * (i % 3), .15), t - .02, .95 * g, pan, .14); pose(k('mechanical-switch-heavy', .95 + .05 * i), t, .55 * g, pan, .08); pose(k('impact-medium-firm', .9), t, .34 * g, pan, .1)
def pas(t, i, g, pan, femme=False):
    if 0 <= t < T['fin'] - .1: pose(b('0166', (.43, 1.02, 1.59, 2.21, 2.85)[i % 5] - .01, .22, 1. + .03 * (i % 3), .1) if femme else b('0514', (.43, 1.13, 2.53, 3.24, 4.66)[i % 5] - .01, .26, .92 + .04 * (i % 3), .1), t, g, pan, .14)
# les passants : un pas à chaque pose du talon (images 5 et 17 du cycle de 24 pour lui, 6,5 et 18,5 pour elle)
for l, a, z, x0, v, prof, sens, arr in T['passants']:
    for n in range(14):
        t = a + ((6.5 if l else 5) + 12 * n) / 24 * T['pas'][l] / v
        if t > z or (arr and t > a + arr + .15): break
        x = x0 - v * (t - a)
        if abs(x) < 2.3: pas(t, n, (.60 if l == 0 else .55) * (1 - .22 * abs(x)), float(np.clip(x / 2, -.7, .7)), l == 1)
        if l == 0 and n % 2 == 0 and abs(x) < 2: pose(k('props-splash', 1.25 + .1 * n), t + .01, .13, float(np.clip(x / 2, -.7, .7)), .1)
pose(k('props-splash', .95), .02, .30, .4, .15); pose(b('0514', 1.12, .26, .85, .1), .02, .45, .35, .15)   # première image : le pied dans la flaque
# le tableau monte, se cale
t = T['tab']; pose(k('mechanical-slider-heavy', 1.15), t, .42, 0, .06); pose(k('mechanical-latch-heavy', .95), t + .22, .62, 0, .1); pose(k('impact-medium-soft'), t + .22, .4)
for i in range(4): clac(T[f'c{i + 1}'] - (.03 if i == 0 else 0), i, .80 if i == 0 else 1.05, -.24 + .16 * i)
for i in range(4): pose(k('foley-plastic-touch', 1.2), T[f'c{i + 1}'] - .05, .34, -.24 + .16 * i, .05)
c = T['c1']
for i in range(3): pose(b('2145', .24, .28, 1.0 + .08 * i, .12), c + .52 + .04 * i, .22, -.3 + .3 * i, .15); pose(k('foley-glass-touch', 1.5 + .1 * i), c + .54 + .04 * i, .13, -.3 + .3 * i, .15)
pose(b('3062', .05, .35, 1.0, .2), T['c2'] + .16, .42, -.1, .2); pose(k('foley-glass-touch', .85), T['c2'] + .05, .26, -.1, .2)
pose(b('0036', .32, .3, .8, .1), T['c3'] + .04, .38, -.5, .1); pose(k('foley-wood-touch', .9), T['c3'] + .03, .36, -.5, .1)
n = T['c4']
for i, (a, d) in enumerate(((0, .05), (.11, .05), (.22, .5))): pose(fondu(b('2118', 1. + i, d + .06, 1.05, .03, 90, 7000), .004, .03), n + a, .55, .35, .12)
def ronron(a, z, g, pan, v=1.): d = min(z - a, 8.6 / v); pose(fondu(b('2118', .3, d, v, .1, 90, 5200), .15, .05), a, g, pan, .05)
ronron(n + .7, T['tel'] + .1, .10, .35); ronron(T['prix'] + .1, T['fin'], .09, .3); ronron(0, T['coupure'], .14, .2)
t = T['tabfin']; pose(k('mechanical-slider-light', 1.1), t, .30, 0, .06); pose(k('mechanical-latch-light', .9), t + .28, .30)
# le téléphone : verre, coque, le pouce qui fait défiler
t = T['tel']; pose(k('foley-glass-slide', .8), t, .40, 0, .08); pose(k('foley-plastic-touch', .8), t + .40, .66, 0, .06); pose(k('mechanical-latch-light', 1.1), t + .41, .38)
for x, v, g in ((T['def'][0][0], 1.2, .42),): pose(k('click-tap-soft', .9), x - .02, .42, .1, .03); pose(fondu(k('foley-glass-slide', v)[:int(.34 * SR)], .02, .1), x, g, .1, .04); pose(k('data-tick', .8), x + .30, .16, .1, .04)
t = T['doigt']; pose(k('click-tap-soft', .85), t - .02, .9, .1, .04); pose(k('foley-glass-touch', .8), t - .01, .4, .1, .04)
for i in range(2): pose(fondu(b('2118', 1.2, .16, 2.3, .02, 160, 5200), .006, .03), t + .10 + .22 * i, .42, .1, .05)   # il vibre
for i in range(8): x = np.arange(int(.045 * SR)) / SR; pose(np.sin(6.2832 * (1480 if i % 2 else 1180) * x) * np.exp(-x * 34) * .5, t + .10 + .052 * i, .34, .05, .12)   # il sonne
t = T['telfin']; pose(k('foley-glass-slide', .75), t - .02, .40, 0, .08); pose(k('mechanical-latch-heavy', 1.1), t + .36, .42)
# l'enseigne change : 1 000 €
clac(T['prix'], 3, 1.1); pose(k('impact-heavy-firm', .95), T['prix'] + .03, .62, 0, .22); pose(k('impact-deep-soft', .9), T['prix'] + .03, .6)
for i in range(3): pose(k('foley-glass-touch', 1.4 + .1 * i), T['prix'] + .08 + .035 * i, .18, -.3 + .3 * i, .15)
[(pose(k('mechanical-switch-light', .95 + .07 * i), a, .62, -.3 + .12 * i, .1), pose(k('foley-wood-touch', 1.0 + .06 * i), a, .34, -.3 + .12 * i, .06)) for i, (n, a, _) in enumerate([q for q in T['textes'] if q[0][:2] == 't7'])]; [(pose(k('data-tick', .8 + .08 * i), a, .42, .1, .05), pose(k('click-toggle-on-soft', 1. + .06 * i), a, .50, .1, .05)) for i, a in enumerate(T['metiers'])]; pose(k('props-shop-bell'), V['V7'] - .06, .50, .35, .18); pose(b('3061', .06, .25, 1.25, .1), T['signe'], .32, .2, .12)
z = T['noir']; clac(z, 3, .8); [pose(k('foley-glass-touch', 1.4 + .1 * i), z + .05 + .035 * i, .15, -.3 + .3 * i, .15) for i in range(3)]
z = T['coupure']; clac(z, 4, 1.7); pose(k('impact-deep-soft', .8), z, 1.1); pose(k('digital-power-down', 1.5)[:int(.35 * SR)] * np.linspace(1, 0, int(.35 * SR)), z + .01, .22)
pl = np.tile(b('1289', 2., 9., 1., .4, 200, 9000), 3)[:N]; pl *= .0085 / np.sqrt((pl ** 2).mean()); sec += pl[:, None]   # la pluie, jamais de silence total
v, vsr = sf.read('public/voix.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; e = np.sqrt(np.convolve(v ** 2, np.ones(3600) / 3600, 'same')); d = 1 - .55 * np.clip(e / .03, 0, 1); d = np.convolve(d, np.ones(4800) / 4800, 'same'); _a = int((T['coupure'] - .03) * SR); d[_a:_a + int(.30 * SR)] = 1.; sec *= d[:, None]; mouille *= d[:, None]; sec *= .8; sec += v[:, None] * 1.4
exec(fin)
