"""Bande-son de « Ta voisine a une fuite » : voix devant, un vrai bruit par geste, la pluie la nuit, la rue le matin, pas de musique. → public/son.wav, −14 LUFS.
Sons CC0 : wyzowl/sfx-kit ; BigSoundBank : 1382 gouttes dans une casserole, 3113 tonnerre, 0187 voiture qui arrive et s'arrête, 3100 frein à main, 0411 cuillère dans une tasse, 0627 tasse posée, 1776 métal, 1289 pluie."""
import glob, json, os, re, subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__))); D = open('../pub-dix/son.py').read(); T_ = json.load(open('temps.json'))
S = open('../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = 'rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]
tete = re.sub(r"C = open.*?\nT = .*?\n", '', tete, flags=re.S).replace("float(re.search(r\"DUREE = ([\\d.]+)\", C).group(1))", str(T_['fin'])); exec(tete); T = T_; exec(D[D.index('KIT = '):D.index('TIC = (')]); V = T['voix']
PL = (.10, 1.05, 1.99, 2.94, 4.84, 5.79, 6.76, 8.70, 10.66)
def ploc(t, i, g=1.): pose(b('1382', PL[i % 9], .55, .92 + .05 * (i % 3), .2), t - .02, 1.05 * g, .05, .16); pose(k('props-drip', .8 + .1 * (i % 2)), t, .40 * g, .05, .12)
def clac(t, i=0, g=1., pan=0.): pose(k('click-rocker-medium', .9 + .06 * i), t, .62 * g, pan, .1); pose(k('mechanical-switch-heavy', 1.05 + .05 * i), t, .34 * g, pan, .08)
def tape(t, i, g=.42): pose(k(('click-tap-soft', 'click-tap-medium')[i % 2], (1.0, 1.09, .95, 1.14, 1.04)[i % 5]), t - .01, g, .05, .03)
def appui(t, g=.85): pose(k('click-tap-firm', .85), t - .02, g, .05, .04); pose(k('foley-glass-touch', .8), t - .01, .34, .05, .04)
# la nuit : deux gouttes, le tonnerre, le camion qu'elle voit tous les jours
for i, t in enumerate(T['ploc']): ploc(t, i, .6 if i == 0 else 1.2)
e = T['eclair'] - .03; pose(k('digital-static', 1.4)[:int(.07 * SR)], e, .20, .1, .1); pose(fondu(b('3113', 1.17, 1.75, 1.0, .8), .004, .9), e + .03, 1.05, .1, .2); pose(k('impact-deep-soft', .8), e + .05, .8)
for i, t in enumerate(T['jours']): clac(t, i, 1.05, -.2 + .1 * i)
# le téléphone, la nuit
def sort_tel(t): pose(k('foley-fabric-slide', 1.15), t, .42, 0, .06); pose(k('foley-plastic-touch', .85), t + .22, .62, 0, .06)
sort_tel(T['tel1'])
for i in range(16): tape(T['frappe1'] + i * T['cad'], i)
appui(T['rien'] - .07); pose(k('impact-deep-soft', .75), T['rien'], .85, 0, .15); pose(k('notification-error-soft', .9), T['rien'] + .01, .30, 0, .08)
for i, t in enumerate(T['vides']): pose(k('foley-paper-touch', .95), t, .52, -.1 + .2 * i, .05); pose(k('click-snap-medium', .8), t, .40, -.1 + .2 * i, .05)
for i in range(8): tape(T['efface'] + i * .038, i, .34)
for i in range(4): pose(k('foley-card-touch', 1.0 + .06 * i), T['liste'] + .05 * i, .34, -.15 + .1 * i, .05)
pose(fondu(k('foley-glass-slide', 1.2)[:int(.3 * SR)], .02, .1), T['defile'], .36, .1, .04)
appui(T['choix'], .95); pose(k('foley-card-slide', 1.1), T['choix'] + .05, .34, 0, .05); pose(fondu(k('foley-glass-slide', 1.1)[:int(.4 * SR)], .02, .12), T['site2'] + .42, .36, .1, .04)
appui(T['envoyer'], .95); pose(k('mechanical-shutter-light', 1.1), T['photo'] - .12, .72, 0, .06); pose(k('foley-paper-slide', 1.3), T['msg'], .30, 0, .05); pose(k('click-snap-soft', 1.1), T['photo'], .45, 0, .06)
for i in range(2): x = np.arange(int(.30 * SR)) / SR; pose((np.sin(6.2832 * (880, 1318)[i] * x) + .35 * np.sin(6.2832 * (1760, 2636)[i] * x)) * np.exp(-x * 13) * .5, T['reponse'] - .02 + .10 * i, .70, .05, .22)
pose(k('mechanical-latch-light', .6), T['reponse'], .4, .05, .06)
# le matin : il se gare devant le tien
m = T['matin']; pose(k('foley-fabric-slide', .9), m - .02, .34, 0, .06)
a = T['arrive']; d = T['gare'] - a; x = fondu(b('0187', 16.55, 2.55, 1.0, .5), .08, .6); n = len(x); pose(x, a - .12, 1.05, -.35, .08); pose(k('foley-wood-slide', .7), T['gare'] - .34, .26, 0, .1)
g = T['gare']; pose(b('3100', .46, .40, 1.0, .1), g + .10, .72, .1, .1); pose(k('mechanical-latch-heavy', .8), g + .52, .66, .2, .14); pose(k('impact-medium-firm', .75), g + .53, .62, .2, .14)
# de ta fenêtre : ses pas sur l'échelle, ta cuillère
for i in range(9):
    t = T['enface'] + .28 + .55 * i
    if t < T['adresse'] - .2: q = .50 if t < T['tasse'] else .24; pose(b('1776', .05, .34, .80 + .05 * (i % 3), .2, 200, 7000), t, q, -.3, .2); pose(k('mechanical-latch-light', .75 + .06 * (i % 2)), t + .02, q * .7, -.3, .16)
t = T['tasse']; pose(b('0411', 4.36, .5, 1.0, .2), t + .06, .55, .25, .1); pose(b('0411', 6.02, .4, 1.0, .2), t + .42, .42, .25, .1)
t = T['poing']; pose(k('impact-heavy-firm', .72), t, .95, .1, .16); pose(k('impact-deep-soft', .8), t, .9); pose(k('foley-wood-touch', .6), t + .01, .8, .1, .1); pose(b('0627', 1.74, .28, 1.0, .15), t + .03, .9, .25, .1); pose(b('0411', 6.02, .4, 1.1, .2), t + .07, .8, .25, .1)
t = T['zoom']; pose(k('mechanical-shutter-light', .9), t, .5, 0, .06); pose(k('foley-fabric-slide', 1.3), t, .3, 0, .05)
t = T['adresse']; pose(k('mechanical-shutter-heavy', 1.0), t - .02, .66, 0, .08); pose(k('impact-heavy-firm', 1.0), t + .03, .66, 0, .16); pose(k('impact-deep-soft', .85), t + .03, .7)
# le téléphone, chez toi
sort_tel(T['tel2'])
for i in range(16): tape(T['frappe2'] + i * T['cad'], i)
appui(T['oui'] - .07); pose(k('click-toggle-on-soft', 1.1), T['oui'], .50, 0, .08); pose(k('foley-card-slide', 1.2), T['site1'] - .02, .40, 0, .06)
for i, t in enumerate(T['coches']): pose(k('click-snap-firm', .92 + .07 * i), t, .55, .15, .06); pose(k('foley-card-touch', 1.05 + .05 * i), t, .30, .15, .05)
p = T['prix']; pose(k('impact-heavy-firm', .95), p, .74, 0, .2); pose(k('impact-deep-soft', .9), p, .8); pose(k('money-coin-drop', 1.0), p + .04, .30, .1, .12)
# ton camion : l'aimant claque sur la tôle, le métier change
z = T['aimant']; pose(b('1776', .05, .5, .62, .3), z, .95, 0, .2); pose(k('impact-medium-firm', .85), z, .85, 0, .14); pose(k('mechanical-latch-heavy', 1.1), z, .5, 0, .1)
for i, t in enumerate(T['metiers'][1:]): pose(k('mechanical-shutter-light', .92 + .08 * i), t, .50, -.1 + .1 * i, .05); pose(k('foley-wood-touch', 1. + .06 * i), t + .03, .28, -.1 + .1 * i, .04)
pose(k('impact-deep-soft', .8), T['arza'], .75); pose(k('foley-wood-touch', .8), T['arza'], .4)
q = T['noir']; clac(q, 3, 1.1); ploc(T['fin'] - .02 + T['ploc'][0], 0, 1.) if T['fin'] + T['ploc'][0] < N / SR else None
# fonds : pluie contre la vitre, puis rue du matin ; jamais de silence total
tt = np.arange(N) / SR; nuit = np.interp(tt, [0, T['matin'] - .05, T['matin'] + .15, q - .02, q + .06, 99], [1, 1, 0, 0, 1, 1]); fort = np.interp(tt, [0, T['tel1'], T['tel1'] + .3, 99], [1.45, 1.45, .8, .8]); fort = np.where(tt > q, 1.45, fort)
pl = np.tile(b('1289', 2., 9., 1., .4, 160, 7500), 4)[:N]; pl *= .0105 / np.sqrt((pl ** 2).mean()); ru = np.tile(b('0187', 9.5, 3.4, 1., .5, 90, 3500), 10)[:N]; ru = np.convolve(ru, np.ones(9) / 9, 'same'); ru *= .0046 / np.sqrt((ru ** 2).mean()); sec += (pl * nuit * fort + ru * (1 - nuit))[:, None]
v, vsr = sf.read('public/voix.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; e_ = np.sqrt(np.convolve(v ** 2, np.ones(3600) / 3600, 'same')); d = 1 - .50 * np.clip(e_ / .03, 0, 1); d = np.convolve(d, np.ones(4800) / 4800, 'same')
for c, l in ((T['ploc'][0], .30), (T['aimant'] - .02, .22), (T['eclair'] - .02, .22)): _a = int((c - .03) * SR); d[max(0, _a):_a + int(l * SR)] = 1.
sec *= d[:, None]; mouille *= d[:, None]; sec *= .8; sec += v[:, None] * 1.4
exec(fin)
