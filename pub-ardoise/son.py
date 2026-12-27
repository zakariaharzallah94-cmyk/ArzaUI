"""Bande-son de « L'ardoise » : voix devant, un vrai bruit par geste, pas de musique → public/son.wav, −14 LUFS.
Sons CC0 : wyzowl/sfx-kit (craie, bois, chocs), BigSoundBank (1022 pierres, 1188 plats, 1772 et 1776 tôle, 0461 clou)."""
import glob, json, os, re, subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__))); D = open('../pub-dix/son.py').read(); T_ = json.load(open('temps.json')); P = json.load(open('plan.json'))
S = open('../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = 'rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]
tete = re.sub(r"C = open.*?\nT = .*?\n", '', tete, flags=re.S).replace("float(re.search(r\"DUREE = ([\\d.]+)\", C).group(1))", str(T_['fin'])); exec(tete); T = T_; exec(D[D.index('KIT = '):D.index('TIC = (')])
rng = np.random.default_rng(8); court = lambda x, d, f=.5: fondu(x[:int(d * SR)], .001, d * f)
def tuile(t, g=1., pan=0., v=1.):   # une ardoise claque sur le liteau : la pierre, puis le bois dessous
    pose(ardoise(v), t - .004, 1.0 * g, pan, .10); pose(court(k('impact-medium-hard', 1.12 * v), .20), t, .80 * g, pan, .08); pose(court(k('foley-wood-touch', .78 * v), .18), t + .012, .52 * g, pan, .08); pose(k('impact-deep-soft', .95), t, .42 * g, pan)
def ecolier(t, g=1.):   # l'ardoise d'écolier : cadre en bois plein, plaque qui sonne
    pose(court(k('impact-heavy-firm', .96), .30), t - .004, 1.0 * g, 0, .10); pose(court(k('foley-wood-touch', .62), .22), t, .95 * g, -.05, .08); pose(ardoise(.72), t, .85 * g, .05, .12); pose(k('impact-deep-soft', .8), t, .65 * g); pose(court(k('foley-wood-touch', .9), .12), t + .075, .34 * g, .15, .08)
def craie(t, d, g=1., v=1.):
    x = k('writing-chalk-write', v); n = int(d * SR); x = np.tile(x, 1 + n // len(x))[:n]; pose(fondu(x, .012, .05), t, .62 * g, -.05, .06)
def air(t, d, g=1., v=1.): pose(fondu(k('foley-card-slide', v)[:int(d * SR)], d * .5, d * .3), t, .30 * g, 0, .05)
ecolier(T['choc'], 1.05)
for i in range(19): t = T['barre'][0] + i * T['barre'][1]; pose(k('click-latch-soft', 1.5 + .1 * (i % 3)), t, .20, -.45 + .05 * i, .03)
craie(T['rond'][0], T['rond'][1] - T['rond'][0], .95, .86)
for d, g in ((.13, .8), (.30, .6)): t = T['toque'] + d; pose(court(k('foley-wood-touch', .7), .16), t, g, 0, .08); pose(court(k('impact-medium-firm', 1.05), .14), t, .55 * g, 0, .06)
def tombe(t, g, p):   # une ardoise glisse sur les liteaux, bute, tombe
    pose(fondu(k('foley-wood-slide', 1.15)[:int(.42 * SR)], .04, .10), t + .04, .42 * g, p, .05)
    for i in range(4): pose(court(k('foley-wood-touch', 1.1 + .08 * i), .08), t + .10 + .085 * i, (.22 + .05 * i) * g, p, .05)
    pose(ardoise(1.12), t + .43, .80 * g, p, .10); pose(court(k('impact-medium-hard', 1.2), .14), t + .43, .45 * g, p, .08)
for t, x, s_, g in T['seule']: tombe(t, g * (.7 if s_ < 0 else 1.), (x - 540) / 700)
for i, t in enumerate(T['pose']): tuile(t, 1.05, (-.35, .3)[i % 2], (.96, 1.04, .92, 1.0, .98, 1.08)[i]); air(t - .16, .16, .7, 1.2)
for i in (1, 3, 5): tuile(T['pose'][i] + .05, .42, .7, 1.2)
pose(b('1776', .04, .7, 1.25, .5), T['point'], .30, .1, .14)   # le reflet sur le zinc
n = sum(1 for a in P['ardoises'] if a['r'] in (0, 1))
for i in range(n): tuile(T['reste'] + .036 * i, .55, float(rng.uniform(-.7, .7)), 1.05 + .03 * i)
air(T['leve'], .34, 1.4, .8)
C5 = next(a for a in P['ardoises'] if a['n'] == '21')
for a in P['ardoises']:   # la vague : chaque ardoise se retourne, du centre vers les bords
    d = .30 * np.hypot((a['x0'] + a['x1'] - C5['x0'] - C5['x1']) / 2, (a['y0'] + a['y1'] - C5['y0'] - C5['y1']) / 2) / 1200; t = T['vague'] + d; p = float(np.clip((a['x0'] + a['x1'] - 1080) / 1300, -.8, .8)); pose(ardoise(1.15 + .25 * rng.random()), t + .25, .50, p, .12); pose(court(k('foley-card-touch', 1.1), .1), t + .02, .22, p, .05)
pose(k('impact-deep-firm', .9), T['net'] - .06, .60, 0, .10)
for x in (T['anime'] + .30, T['anime'] + .85): pose(fondu(k('foley-glass-slide', .9)[:int(.30 * SR)], .03, .12), x, .20, .1, .05)
air(T['choc2'] - .22, .22, 1.2, .9); ecolier(T['choc2'], 1.0); craie(T['choc2'] + .05, .34, .75, 1.1); craie(T['prix'], .34, 1.05); craie(T['compris'], .40, .9, 1.08); pose(k('writing-chalk-tick', 1.), T['compris'] + .42, .55, .1, .05)
air(T['tourne'], .3, 1.2, 1.); ecolier(T['tourne'] + .34, .72); craie(T['tourne'] + .40, .22, .6, 1.1); craie(T['metier'], .36, 1.05, .95); craie(T['metier'] + .34, .40, .62, 1.15)
for i in range(10): t = T['tourne'] + .5 + i * .045; pose(k('click-latch-soft', 1.5), t, .17, -.5 + .04 * i, .03); pose(court(b('1772', .46, .14, 2.3, .1), .08), t, .17, -.5 + .04 * i, .05)
for i in range(26): t = T['glisse'] + .06 + .25 * rng.random(); pose(ardoise(.9 + .5 * rng.random()), t, .34, float(rng.uniform(-.8, .8)), .12)   # tout le toit glisse
pose(fondu(k('foley-wood-slide', .8)[:int(.5 * SR)], .05, .2), T['glisse'] + .05, .34, 0, .08); pose(k('impact-deep-soft', .7), T['glisse'] + .10, .6); air(T['saute'], .3, 1.2, .9)
v, vsr = sf.read('public/voix.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; e = np.sqrt(np.convolve(v ** 2, np.ones(3600) / 3600, 'same')); d = 1 - .46 * np.clip(e / .03, 0, 1); d = np.convolve(d, np.ones(4800) / 4800, 'same'); d[:int(.18 * SR)] = 1.; sec *= d[:, None]; mouille *= d[:, None]; sec *= .8; sec += v[:, None] * 1.4
exec(fin)
