"""Bande-son de « Tape le nom de ta boîte » : voix devant, un vrai bruit d'atelier par geste, pas de musique. → public/son.wav, −14 LUFS.
Sons CC0 : wyzowl/sfx-kit, Kenney, BigSoundBank (0005 et 0006 clou et marteau, 1588 maillet, 0559 scie, 1772/1774/1776 tôles, 3053 bois qui grince, 1299 brindilles, 0461 clou qui tombe, 0792 tiroir de métal, 1500 tiroir de bois)."""
import glob, json, os, re, subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__))); D = open('../pub-dix/son.py').read(); T_ = json.load(open('src/temps.json')); V = json.load(open('src/voix.json'))
S = open('../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = 'rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]
tete = re.sub(r"C = open.*?\nT = .*?\n", '', tete, flags=re.S).replace("float(re.search(r\"DUREE = ([\\d.]+)\", C).group(1))", str(T_['fin'])); exec(tete); T = T_; exec(D[D.index('KIT = '):D.index('TIC = (')])
CLOU = (7.16, 8.45, 9.08, 6.50, 5.24, 4.62); coup = lambda q=60: k('impact-deep-soft', float(np.clip(q / 60, .7, 1.25)))
def frappe(t, i=0, g=1., pan=0., grave=1.):
    """Marteau : l'acier (0005), le bois dessous (maillet), un peu de poids."""
    pose(b('0005', CLOU[i % 6] - .01, .34, .94 + .05 * (i % 3), .2), t - .008, .95 * g, pan, .12); pose(b('1588', .02, .26, .80 * grave, .1), t - .004, .75 * g, pan, .15); pose(k('impact-medium-firm', .9 * grave), t, .45 * g)
def email(t, g=1., pan=0., v=1.): pose(b('1772', .46, .34, v, .2), t, .62 * g, pan, .06); pose(k('impact-heavy-firm', 1.12 * v)[:int(.30 * SR)] * np.linspace(1, 0, int(.30 * SR))[:len(k('impact-heavy-firm', 1.12 * v)[:int(.30 * SR)])], t, .72 * g, 0, .05); pose(b('1588', .02, .2, .7, .1), t, .5 * g)
def rabot(t, d, i): pose(fondu(b('0559', 5.0 + 1.31 * i, d + .10, .86, .08, 500, 9500), .03, .08), t - .04, .40, -.2 + .2 * i, .06); pose(fondu(k('foley-wood-slide', .8 + .06 * i)[:int((d + .1) * SR)], .02, .1), t - .02, .30, -.2 + .2 * i, .05); pose(b('1299', 3.70, .3, 1.5, .1, 1500, 14000), t + .06, .12, .2)
def bois(t, v=1.4, g=.4, pan=0.): pose(k('foley-wood-touch', v), t, g, pan, .1)
h = T['h']
for i, t in enumerate(h): frappe(t, i, 1.05 if i in (0, 4) else .82, -.3 + .13 * i)
for i, t in enumerate(h[:4]): bois(t + .09, 1.5 + .1 * i, .28, -.2 + .1 * i)
pose(k('impact-heavy-firm', 1.0), h[-1], .55, .2, .2)
# la loupe : le verre décolle, glisse, repart
pose(k('foley-glass-touch', 1.1), V['B61'][0] - .02, .50, -.4, .08); pose(k('foley-wood-touch', 1.1), V['B61'][0] + .24, .26, -.1, .05); pose(k('foley-glass-slide', 1.1), V['B61'][0] + .12, .34, -.1, .05); pose(fondu(k('foley-glass-slide', 1.35)[:int(.30 * SR)], .01, .1), V['B61'][0] + .50, .26, .3, .03)
email(T['p1'], .78, -.1); email(T['p2'], .85, .1, .92)
for i, p in enumerate((T['p1'], T['p2'])): pose(b('1588', .02, .24, .72 - .06 * i, .1), p + .05, .34, .1, .1); pose(b('3053', .62, .22, 1.6 - .15 * i, .06), p + .02, .16, .1, .03)   # la planche racle et descend d'un cran
# la planche balance, le clou lâche, elle tombe, rebondit
gr = b('3053', .30, .75, .80, .2, 200, 9000); pose(b('3053', .30, .5, .95, .2, 200, 9000), T['toi'] + .10, .55, .1, .12); pose(b('3053', .62, .30, 1.05, .1), T['aie'] - .20, .5, .1, .1)
pose(b('1299', 3.72, .3, .9, .12), T['aie'] - .03, .95, .1, .1); pose(b('0005', 7.80 - .01, .3, 1.3, .1), T['aie'] - .01, .4); pose(b('0461', 19.16, 1.3, 1., .5), T['aie'] + .62, .26, .5, .2)
pose(k('foley-fabric-slide', .8), T['aie'] + .1, .30); P = T['pose']; pose(b('1500', .92, .36, .82, .12), P - .01, 1.05, 0, .2); pose(k('impact-heavy-hard'), P, .85, 0, .25); pose(coup(46), P, .7); pose(b('1588', .02, .2, .9, .1), P + .20, .16, .1, .1); pose(b('1588', .02, .2, 1.05, .1), P + .36, .10, -.1, .1)
for i, r in enumerate(T['r']): rabot(r, T['rd'], i); bois(r + T['rd'] + .10, 1.2 + .15 * i, .3, .4 - .3 * i)
pose(k('impact-medium-firm', 1.1), T['neuf'], .55, 0, .15); pose(k('foley-glass-touch', .8), T['neuf'] + .02, .55, 0, .2); pose(ken('confirmation_001'), T['neuf'] + .06, .13, 0, .2)
email(T['titre'], .55, 0, 1.06)
for i in range(5): pose(k('data-tick', .9 + .05 * i), T['neuf'] + .42 + .13 * i, .24, .2, .04)
# le mètre : le boîtier claque, le ruban file, chaque étiquette pivote, le ruban se bloque
m0 = T['et'][0] - .62; pose(k('mechanical-latch-heavy', 1.1), m0 + .18, .75, 0, .1); pose(k('impact-medium-firm'), m0 + .18, .5)
def ruban(a, d, g=.55): pose(fondu(b('0792', 8.12, d, 1.9, .05, 900, 12000), .01, .05), a, g, 0, .05); pose(fondu(k('mechanical-ratchet-light', 1.5)[:int(d * SR)], .01, .04), a, g * .7, .1, .04)
ruban(m0 + .26, .34, .7); ruban(T['et'][0] + .26, max(.2, T['et'][1] - T['et'][0] - .26)); ruban(T['et'][1] + .26, max(.2, T['et'][2] - T['et'][1] - .26)); ruban(T['et'][2] + .32, max(.15, T['prix'] - T['et'][2] - .32), .75)
for i, e in enumerate(T['et']): pose(k('click-latch-firm', 1. + .08 * i), e, .75, .2, .08); email(e, .42, .2, 1.25 - .05 * i); pose(b('1772', .47, .25, 1.7 + .1 * i, .12), e + .03, .26, (.35, -.35, .35)[i], .1); bois(e + .12, 1.7, .22, (.35, -.35, .35)[i])
x = T['prix']; pose(k('impact-heavy-hard'), x, 1.0, 0, .3); pose(coup(42), x, .85); pose(k('mechanical-latch-heavy', .9), x, .8, 0, .15); pose(b('1774', .10, .5, .9, .3), x + .22, .34, 0, .2); [frappe(x + .055 * i, i, .62 - .05 * i, -.4 + .2 * i, 1. + .06 * i) for i in range(4)]; [pose(b('3053', .62 + .04 * i, .16, 1.35 + .12 * i, .08), x + .40 + .055 * i, .13, -.3 + .2 * i, .1) for i in range(4)]   # les « ? » tombent par terre
email(T['compris'], .85, .05, 1.1)
# le ruban rentre d'un coup, on remonte à la barre
r = T['retour']; pose(fondu(b('0792', 8.12, .26, 2.6, .04, 1200, 14000), .005, .03), r, .65, 0, .05); pose(k('mechanical-ratchet-heavy', 1.8)[:int(.24 * SR)], r, .6); pose(k('mechanical-latch-heavy', 1.25), r + .24, .9, 0, .1); pose(k('swish-soft', .9), r + .08, .28)
frappe(T['f0'], 0, 1.0); email(T['f0'], .55, 0, 1.05)
for i, g in enumerate(T['g']): frappe(g, 1 + i, .78, -.1 + .15 * i)
email(T['offre'], .8, 0, .97)
# le dernier coup fait tout tomber, la barre est vide : ça reboucle
z = T['boum']; frappe(z, 0, 1.1, .2, .85); pose(coup(44), z, .8); pose(k('impact-heavy-hard', .95), z, .8, 0, .2); pose(b('1776', .05, .8, 1.15, .4), z + .10, .5, .1, .15)
A = T['fin'] - .12; pose(b('1500', .92, .30, .95, .1), A - .01, .75, 0, .1); pose(b('0005', 8.44, .25, 1.15, .1), A, .45, -.1, .1)   # la vieille pancarte retombe à sa place
pose(b('3053', .62, .30, .9, .12), T['g'][2] + .42, .34, .2, .1); pose(b('1588', .02, .2, 1.15, .1), T['g'][2] + .62, .26, -.2, .1); pose(b('3053', .30, .45, 1.05, .15), z - .52, .34, -.2, .1); pose(b('0461', 19.16, .5, 1.3, .2), z - .30, .34, .4, .1)   # les plaques finissent de se poser
air = filtre(rng.standard_normal(N), 90, 1400); air *= .0032 / np.sqrt((air ** 2).mean()); sec += air[:, None]   # l'air de l'atelier : jamais de silence total
for i in range(5): bois(z + .08 + .045 * i, 1.2 + .17 * i, .34, (-1) ** i * .4)
v, vsr = sf.read('public/voix.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; e = np.sqrt(np.convolve(v ** 2, np.ones(3600) / 3600, 'same')); d = 1 - .62 * np.clip(e / .03, 0, 1); d = np.convolve(d, np.ones(4800) / 4800, 'same'); sec *= d[:, None]; mouille *= d[:, None]; sec *= .8; sec += v[:, None] * 1.4
exec(fin)
