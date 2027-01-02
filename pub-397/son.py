"""Bande-son de « Ton site, il s'ouvre encore ? » : voix devant, un vrai bruit par geste, pas de musique → public/son.wav, −14 LUFS.
Sons CC0 : wyzowl/sfx-kit ; BigSoundBank 1521 et 1533 éclaboussures, 0230 bulles, 1384 gouttes, 0265 mer (fond grave), 1092 disjoncteur, 2145 et 2118 néon, 1776 métal ; disjoncteur du site de l'électricien."""
import glob, json, os, re, subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__))); D = open('../pub-dix/son.py').read(); T_ = json.load(open('temps.json'))
S = open('../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = 'rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]
tete = re.sub(r"C = open.*?\nT = .*?\n", '', tete, flags=re.S).replace("float(re.search(r\"DUREE = ([\\d.]+)\", C).group(1))", str(T_['fin'])); exec(tete); T = T_; exec(D[D.index('KIT = '):D.index('TIC = (')]); V = T['voix']; F = T['fin']
def site(p, v=1.): x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f'../portfolio-sites/{p}.mp3', '-af', f'asetrate=48000*{v},aresample=48000' if v != 1 else 'anull', '-f', 'f32le', '-ac', '1', '-ar', '48000', '-']), np.float32).copy(); return egal(x)
rn = np.random.default_rng(7); court = lambda x, d: fondu(x[:int(d * SR)], .001, min(.09, d / 2)); tt = np.arange(N) / SR
def boum(t, g=.8, v=.8): pose(k('impact-deep-soft', v), t, g)
def tap(t, g=.8, v=1.): pose(k('click-tap-firm', .85 * v), t - .02, g, .05, .04); pose(k('foley-glass-touch', .8 * v), t - .01, .34 * g, .05, .04)
def fond(x, courbe_, niveau): x = np.resize(x, N); x = x * niveau / np.sqrt((x ** 2).mean()); return x * np.interp(tt, *zip(*courbe_))
def neon(t, g=1., pan=0.):   # deux ratés, puis plein
    for i, d in enumerate((0, .075, .14)): pose(b('2145', .24, (.05, .05, .32)[i], 1.05 + .06 * i, .03 if i < 2 else .14), t + d, (.55, .5, .8)[i] * g, pan, .16); pose(k('click-snap-firm', 1. + .1 * i), t + d, .34 * g, pan, .08)
def coupe(t, g=1., pan=0., v=1.):   # l'écran saute : disjoncteur, grésillement bref, le noir qui tombe
    pose(b('1092', .28, .3, .9 * v, .15), t - .005, .95 * g, pan, .16); pose(site('electricien/son/clac', .9 * v), t, .8 * g, pan, .14); pose(b('2145', .24, .10, .8 * v, .06), t, .5 * g, pan, .12); boum(t + .01, .75 * g, .72)
def plouf(t, g=1., pan=0., v=1.):   # l'écran tape l'eau à plat
    pose(b('1521', .26, 1.1, .82 * v, .5), t - .08, 1.05 * g, pan, .16); pose(k('impact-medium-firm', .8 * v), t, .62 * g, pan, .14); boum(t, .7 * g, .62)
    for i in range(3): pose(b('0230', .3 + .37 * i, .16, .9 + .13 * i, .06, 200, 7000), t + .22 + .09 * i, .22 * g, float(np.clip(pan + rn.uniform(-.3, .3), -1, 1)), .2)
# 1. le doigt recharge la page ; elle s'ouvre… et tout saute
def recharge(t): tap(t, .55); pose(court(k('foley-glass-slide', 1.35), .22), t + .02, .34, .05, .05)
recharge(0.); pose(k('data-tick', 1.0), .14, .30, .1, .05); pose(k('data-tick', 1.12), .27, .30, .1, .05)
m = T['mort']; coupe(m, 1.35); pose(k('impact-heavy-firm', .8), m + .01, .8, 0, .2); pose(b('2118', .3, .34, .7, .25, 80, 3000), m + .02, .30, 0, .1)
# 2. le téléphone descend ; on recule entre les écrans : chacun passe avec son tube et sa page qui se pose
d = T['descend']; pose(k('foley-fabric-slide', .9), d - .02, .55, .1, .06); pose(k('foley-plastic-touch', .75), d + .12, .5, .1, .06)
a0, a1 = T['recul'] + .22, T['arret'] - .10
for i in range(15):
    u = (i + .4) / 15; t = a0 + (a1 - a0) * (.5 - np.cos(np.pi * u) / 2) if 0 < u < 1 else a0; p = -.75 if i % 2 else .75
    pose(b('2145', .24, .09, 1.15 + .05 * (i % 4), .05), t, .30, p, .10); pose(k(('click-snap-firm', 'click-rocker-firm')[i % 2], .9 + .06 * (i % 5)), t, .50, p, .08); pose(k('impact-medium-soft', .85 + .03 * i), t + .01, .34, p * .7, .12)
pose(k('impact-medium-firm', .95), T['arret'], .72, 0, .14); boum(T['arret'], .7, .8)
# 3. vingt-huit : le disjoncteur, puis la dalle qui tombe à l'eau ; ça s'enchaîne de plus en plus vite
for i, c in enumerate(T['clacs']):
    p = -.55 if i % 2 else .55; g = (1.15, 1.05, .95, .8, .75, .7, .7, .7, .95)[i]; coupe(c, g, p, 1. - .02 * i); plouf(c + .20 + .62, (1., .95, .85, .6, .5, .45, .4, .4, .45)[i] * .9, p * .8, 1. + .03 * i)
# 4. la cliente : le téléphone remonte, elle réessaie (raté), le pouce passe à l'autre site
e = T['tape']; tap(e, .95, .95); pose(k('data-tick', 1.0), e + .10, .3, .1, .05); pose(k('data-tick', 1.12), e + .17, .3, .1, .05); pose(b('2118', .3, .16, .8, .08, 80, 2600), e + .24, .5, 0, .1); pose(k('impact-medium-soft', .85), e + .24, .7, 0, .1)
r = T['monte']; pose(k('foley-fabric-slide', 1.05), r, .5, -.1, .06); pose(k('foley-plastic-touch', .9), r + .22, .55, -.1, .06)
g = T['glisse']; tap(g - .10, .7, 1.1); pose(court(k('foley-glass-slide', 1.15), .30), g - .04, .62, 0, .05); pose(k('foley-card-slide', .9), g + .02, .55, .2, .08); neon(g + .16, .7, .25); pose(k('impact-medium-soft', 1.0), g + .24, .5, .2, .1)
q = T['pose2']; pose(k('foley-fabric-slide', .85), q - .02, .42, 0, .06); pose(k('foley-plastic-touch', .7), q + .16, .42, 0, .06)
# 5. seul devant l'écran noir : deux gouttes
v0, v1 = T['vol']; pose(fondu(b('0265', 39.2, 1.0, .55, .4, 40, 600), .25, .4), v0 + .05, .55, 0, .2)
for i, t in enumerate(T['rates']):   # il essaie de repartir : le tube claque, crache des étincelles, retombe
    pose(b('1092', .28, .22, 1.05 + .1 * i, .12), t - .005, .85, (.3, -.3)[i], .14); neon(t, 1.05 + .15 * i, (.3, -.3)[i]); pose(k('impact-medium-firm', .8 + .08 * i), t, .6, 0, .14); boum(t + .01, .7, .8)
    for j in range(9): pose(k('click-snap-firm', 1.5 + .12 * (j % 5)), t + .04 + .035 * j + float(rn.uniform(0, .02)), .16 * (1 - j / 11), (.3, -.3)[i] + float(rn.uniform(-.25, .25)), .1)
    pose(b('1384', GOUTTES[(0, 4)[i]] - .01, .4, .9 + .1 * i, .2), t + .62, .5, .2, .35)
# 6. on le rallume : le bouton, les tubes, les flammes qui prennent (gaz qui s'enflamme = toile lourde ralentie + grave)
a = T['allume']; coupe(a - .02, .75, 0, 1.12); neon(a, 1.25); boum(a + .05, 1., .62); pose(k('impact-heavy-firm', .75), a + .03, .8, 0, .2)
for i in range(4): pose(fondu(k('foley-fabric-slide', .38 + .03 * i)[:int(.62 * SR)], .06, .3), a + .04 + .13 * i, .52 - .07 * i, .5 * np.sin(i * 1.9), .2)
# 7. la page se monte : chaque lettre claque, trois photos, le numéro qui vibre comme un téléphone
n = T['nom']
for i in range(7):
    if i != 3: pose(k('impact-medium-firm', .9 + .05 * i), n + .055 * i, .55, -.4 + .12 * i, .10); pose(k('click-clap-firm', .85 + .04 * i), n + .055 * i, .40, -.4 + .12 * i, .08)
boum(n + .33, .8, .8); pose(k('mechanical-latch-heavy', 1.1), n + .36, .6, -.3, .1)
for i in range(3): t = T['photos'] + .14 * i; pose(k('mechanical-shutter-heavy', 1. + .06 * i), t, .85, -.45 + .45 * i, .08); pose(k('impact-medium-soft', .9 + .08 * i), t, .5, -.45 + .45 * i, .1)
z = T['numero']; pose(k('impact-medium-firm', .85), z, .85, 0, .12); boum(z, .7, .85)
for i in range(2): pose(court(b('2118', .3, .24, 1.6, .05, 90, 900), .24), z + .02 + .38 * i, .85, 0, .05)
# 8. le prix sort de l'eau
p = T['prix']; pose(b('1533', .02, 1.0, .9, .4), p - .02, .85, .1, .12); pose(b('1521', .5, 1.2, .7, .5, 50, 5000), p, .75, -.1, .16); pose(k('impact-heavy-firm', .8), p + .22, 1.0, 0, .2); pose(b('1776', .05, .8, .5, .5, 90, 4000), p + .23, .5, 0, .25); boum(p + .22, 1.05, .66)
for i in range(5): pose(b('0230', .3 + .37 * i, .16, .9 + .13 * (i % 4), .06, 200, 7000), p + .34 + .09 * i, .26, float(rn.uniform(-.6, .6)), .2)
t = T['compris']; pose(b('1533', .02, .6, 1.05, .3), t - .02, .5, .1, .12); pose(k('impact-medium-firm', 1.0), t, .7, 0, .12); pose(k('click-latch-firm', 1.), t + .01, .6, 0, .08)
# 9. trois métiers, trois déclics ; la dernière page attend ; le téléphone revient et on recharge
for i, t in enumerate(T['metiers']): pose(k('mechanical-latch-heavy', 1. + .07 * i), t - .02, .9, (-.3, 0, .3)[i], .1); pose(site('electricien/son/clac', 1. + .05 * i), t, .7, (-.3, 0, .3)[i], .12); pose(k('impact-medium-firm', .95 + .06 * i), t, .55, 0, .1)
t = T['ecris']; pose(b('1533', .02, .7, .8, .35), t - .06, .55, 0, .14); pose(b('1521', .5, .7, .65, .4, 50, 4000), t - .02, .5, 0, .16); boum(t + .12, .7, .7)   # le prix replonge
for i in range(11): pose(k(('keyboard-letter-firm', 'keyboard-letter-medium')[i % 2], (1., 1.07, .95, 1.1, 1.02)[i % 5]), t + .10 + .035 * i, .40, -.25 + .05 * i, .05)
pose(k('impact-medium-soft', 1.0), t + .27, .5, 0, .1)
r = T['remonte']; pose(fondu(b('1521', .5, .7, .75, .4, 50, 3000), .05, .3), r - .02, .55, 0, .16); pose(k('foley-fabric-slide', 1.), r, .5, .1, .06); pose(k('foley-plastic-touch', .85), r + .26, .55, .1, .06); neon(r + .12, .5)
# fonds : l'eau grave tout du long, les tubes tant qu'il reste des écrans allumés ; coupés net quand tout saute
c = T['clacs']; sec += (fond(b('0265', 38.6, 12., .5, .5, 40, 420), [(0, .5), (m, 1), (F - .3, .8), (F, .5)], .011) + fond(b('2118', .3, 4., .8, .1, 60, 2500), [(0, 1), (m, 1), (m + .02, 0), (d + .2, 0), (T['arret'], 1), (c[0], .8), (c[-1], .15), (g, .15), (g + .2, .6), (q, .5), (v1, 0), (a, 0), (a + .12, 1), (F, 1)], .0052))[:, None]
v, vsr = sf.read('public/voix.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; e = np.sqrt(np.convolve(v ** 2, np.ones(3600) / 3600, 'same')); d = 1 - .52 * np.clip(e / .03, 0, 1); d = np.convolve(d, np.ones(4800) / 4800, 'same')
for c_, l in ((m - .01, .14), (T['clacs'][0] - .01, .08), (a - .02, .12), (T['prix'] + .20, .10)): i = int(c_ * SR); d[i:i + int(l * SR)] = np.maximum(d[i:i + int(l * SR)], .92)
d = np.convolve(d, np.ones(960) / 960, 'same'); sec *= d[:, None]; mouille *= d[:, None]; sec *= .8; sec += v[:, None] * 1.4
exec(fin)
