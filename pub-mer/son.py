"""Bande-son de « Ça, c'est pas la mer » : voix devant, un vrai bruit par geste, pas de musique → public/son.wav, −14 LUFS.
Sons CC0 : wyzowl/sfx-kit ; BigSoundBank 0265 vagues, 1521 et 1533 éclaboussures, 0230 bulles, 1092 disjoncteur, 2145 et 2118 néon, 2655 battement de montre, 0148 et 0387 verre brisé, 1776 métal ; sons des sites (carreau, sac, chaîne, disjoncteur)."""
import glob, json, os, re, subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__))); D = open('../pub-dix/son.py').read(); T_ = json.load(open('temps.json'))
S = open('../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = 'rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]
tete = re.sub(r"C = open.*?\nT = .*?\n", '', tete, flags=re.S).replace("float(re.search(r\"DUREE = ([\\d.]+)\", C).group(1))", str(T_['fin'])); exec(tete); T = T_; exec(D[D.index('KIT = '):D.index('TIC = (')]); V, TR, S0, C0 = T['voix'], T['T'], T['s'], T['c']; E0 = round(S0 + .8, 3)
def site(p, v=1.): x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f'../portfolio-sites/{p}.mp3', '-af', f'asetrate=48000*{v},aresample=48000' if v != 1 else 'anull', '-f', 'f32le', '-ac', '1', '-ar', '48000', '-']), np.float32).copy(); return egal(x)
rn = np.random.default_rng(4); court = lambda x, d: fondu(x[:int(d * SR)], .001, min(.09, d / 2)); tt = np.arange(N) / SR
def boum(t, g=.8, v=.8): pose(k('impact-deep-soft', v), t, g)
def tap(t, g=.8, v=1.): pose(k('click-tap-firm', .85 * v), t - .02, g, .05, .04); pose(k('foley-glass-touch', .8 * v), t - .01, .34 * g, .05, .04)
def fond(x, courbe_, niveau, g=(1, 1)):   # nappe réelle, au niveau demandé, dessinée dans le temps
    x = np.resize(x, N); x = x * niveau / np.sqrt((x ** 2).mean()); return x * np.interp(tt, *zip(*courbe_))
# 1. la mer, une vague dès la première image ; la barre du navigateur claque ; on plonge
G0 = .26; mer = b('0265', 38.6, 12., 1., .3, 70, 12000); pose(fondu(b('0265', 39.7, 1.5, 1.0, .5), .004, .8), 0, .60, -.3, .1)
pose(fondu(b('1521', G0 + .5, .9, .7, .5, 60, 3000), .004, .6), 0, .5, .2, .12)
s = T['slam']; pose(b('1521', G0, 1.3, .95, .6), s - .10, 1.2, 0, .14); pose(b('1533', .02, 1.0, .9, .4), s - .03, .75, .2, .12); pose(fondu(b('1521', G0 + .1, 1.4, .5, .8, 40, 500), .05, .7), s, 1.1, 0, .2); pose(k('impact-medium-firm', .85), s, .85, 0, .12); boum(s, .9, .66)
for i in range(6): pose(b('0230', .3 + .37 * i, .16, .9 + .13 * (i % 4), .06, 200, 7000), s + .16 + .07 * i + .02 * rn.random(), .34, float(rn.uniform(-.6, .6)), .2)
pose(k('impact-medium-firm', 1.25), T['devine'] + .02, .62, 0, .12); pose(k('click-tap-firm', 1.15), TR[0][1] + .02, .5, .5, .05); a, z = TR[0]; pose(b('1533', .02, .7, 1.2, .3), z - .22, .62, 0, .12); pose(b('1529', .1, .5, 1.3, .25), z - .14, .45, .2, .12)
# 2. les carreaux : deux cascades, du milieu vers les bords
for j, c in enumerate(T['carreaux']):
    tap(c, .8)
    for i in range(26): u = rn.random() ** .62; pose(site('bains/son/carreau', .82 + .5 * rn.random()), c + .05 + u * .42, .56 * (1 - .40 * u), float(rn.uniform(-1, 1)) * (.2 + .7 * u), .14)
a, z = TR[1]; pose(k('foley-glass-slide', .85)[:int(.42 * SR)] * np.linspace(.3, 1, int(.42 * SR)), a + .05, .55, .1, .08); pose(k('foley-glass-touch', .62), a + .30, .95, 0, .18); pose(k('impact-medium-soft', .8), z - .10, .6, 0, .12)
# 3. les six disjoncteurs, puis l'ampoule
for i, d in enumerate(T['disj']):
    pose(site('electricien/son/clac', .94 + .035 * i), d - .01, 1.0, -.5 + .2 * i, .12); pose(k('click-rocker-firm', .9 + .05 * i), d, .4, -.5 + .2 * i, .06)
    if i in (0, 2, 5): boum(d + .01, .5, .9)
pose(b('2145', .24, .28, 1., .12), T['disj'][0] + .05, .30, .2, .15)
a, z = TR[2]; m = z - a; pose(fondu(np.tile(b('2118', .3, 4., 1.0, .1, 90, 6000), 2)[:int((m + .1) * SR)], .02, .12) * np.linspace(.2, 1.6, int((m + .1) * SR)) ** 2, a - .05, .34, 0, .08); pose(k('foley-glass-touch', 1.5), a + .28, .5, 0, .2); pose(b('2145', .24, .16, .8, .06), a + .30, .5, 0, .14); boum(a + .32, .7, .75)
# 4. le chocolat : bouton, puis la matière qui tourne (toile et papier lourds, ralentis), une cuve de cuivre
p = T['plonge']; tap(p, .95); boum(p + .05, .6, .7)
for i in range(6): pose(fondu(k('foley-fabric-slide' if i % 2 else 'foley-paper-slide', .50 + .035 * i)[:int(.5 * SR)], .12, .2), p + .22 + .26 * i, .30 + .03 * i, .6 * np.sin(i * 1.7), .16)
for i in range(6): pose(b('0230', .3 + .41 * i, .2, .55 + .05 * (i % 3), .08, 60, 1800), p + .45 + .23 * i, .46, .4 * np.sin(i * 2.1), .12)
pose(b('1776', .05, .8, .48, .5, 90, 4000), p + .30, .42, 0, .25)
a, z = TR[3]; pose(fondu(k('foley-fabric-slide', .42)[:int(.5 * SR)], .2, .1), a, .5, 0, .1); boum(z - .12, .7, .8)
# 5. la montre : le balancier bat vite, les rouages cliquettent, le rubis tinte
TICS = [8.05 + E0 + (q + S0 - E0 - 8.05) / 1.163 for q in (8.70, 8.90, 9.10, 9.30, 9.50, 9.68, 9.86, 10.04, 10.22, 10.40)]
for i, t in enumerate(TICS): pose(k('data-tick', .8 + .12 * (i % 2)), t, .60, -.2 + .4 * (i % 2), .10); pose(k('click-snap-soft', 1.3 + .15 * (i % 2)), t, .40, -.2 + .4 * (i % 2), .08)
pose(court(k('mechanical-ratchet-heavy', 1.15), .62), 8.62 + E0, .78, .1, .10); pose(court(k('mechanical-ratchet-light', 1.0), .5), 8.96 + E0, .55, -.2, .10); pose(k('mechanical-lock-light', 1.1), 8.36 + E0, .5, 0, .08)
a, z = TR[4]; pose(k('foley-glass-touch', 1.75), a + .03, .75, 0, .3); pose(k('foley-glass-touch', 1.17), a + .18, .6, 0, .3); boum(z - .14, .7, .7); pose(k('foley-plastic-touch', .6), z - .12, .5, 0, .1)
# 6. la boxe : gant, cuir, chaîne ; au troisième coup la page est en verre
for i, c in enumerate(T['coups']):
    g = (1.0, 1.05, 1.25)[i]; pose(court(site('boxe/son/coup', (.98, .94, .86)[i]), .34), c - .005, 1.45 * g, .1, .08); pose(court(k('impact-heavy-firm', .9), .4), c, .85 * g, .1, .08); boum(c, .85 * g, .8); pose(k('foley-fabric-touch', .8), c - .02, .4, .1, .05); pose(site('boxe/son/chaine', 1. - .06 * i), c + .06, .42, .3, .12)
    pose(b('0148', .0, (.10, .16, 1.6)[i], 1.15 - .1 * i, (.05, .08, .7)[i], 500, 15000), c + .01, (.45, .62, 1.25)[i], .15, .16)
c = T['coups'][2]; pose(fondu(b('0387', .0, 1.4, .9, .6, 300, 15000), .002, .7), c + .03, .95, -.2, .2)
for i in range(9): pose(k('foley-glass-touch', 1.2 + .9 * rn.random()), c + .22 + .055 * i + .02 * rn.random(), .30 - .02 * i, float(rn.uniform(-.8, .8)), .22)
# 7. l'atelier : bouton, une rafale d'images (obturateur), puis les néons
p = T['allume']; tap(p, .95); pose(b('1092', .28, .30, .95, .15), p + .02, .55, 0, .14)
for i in range(8): t = p + .10 + .135 * i; pose(k('mechanical-shutter-heavy' if i % 3 == 0 else 'mechanical-shutter-light', .92 + .05 * (i % 4)), t, .60, -.4 + .8 * (i % 2), .06); pose(k('impact-medium-soft', .85 + .05 * i), t, .34)
def tubes(t, g=1., pan=0.):   # deux ratés puis plein, comme à l'image
    for i, d in enumerate((0, .075, .14)): pose(b('2145', .24, (.05, .05, .32)[i], 1.05 + .06 * i, .03 if i < 2 else .14), t + d, (.55, .5, .8)[i] * g, pan, .16); pose(k('click-snap-firm', 1. + .1 * i), t + d, .34 * g, pan, .08)
    pose(b('1092', .28, .3, .9, .15), t + .13, .62 * g, pan, .14); boum(t + .14, .6 * g, .85)
b_ = T['brille']; tubes(b_ - .10, .8)
a, z = TR[6]
for i in range(3): pose(k('mechanical-shutter-heavy', 1. - .1 * i), a + .10 + .13 * i, .66, 0, .08); pose(k('impact-medium-firm', .9 - .08 * i), a + .11 + .13 * i, .5, 0, .12)
# 8. la fin : la barre tombe, le plafond s'allume, le prix, « tout compris », on tape son métier, on replonge
t = T['barre']; pose(k('foley-plastic-slide', 1.1), t - .02, .45, 0, .06); pose(k('mechanical-latch-heavy', 1.05), t + .16, .8, 0, .1); boum(t + .16, .5, .95)
tubes(T['milieu'], .75, -.2); tubes(T['prix'], 1.15); pose(k('impact-heavy-firm', .85), T['prix'] + .01, .95, 0, .18); pose(b('1776', .05, .7, .55, .4), T['prix'] + .02, .55, 0, .22); boum(T['prix'], 1.0, .7)
tubes(T['mot'], .7, .15); pose(k('impact-medium-firm', 1.05), T['barre'] + .24, .5, -.2, .1); pose(k('impact-medium-soft', 1.2), T['prix'] + .55, .55, 0, .1); pose(k('impact-medium-soft', 1.1), T['prix'] + .65, .5, 0, .1); d = TR[7][0] - T['prix']; pose(fondu(np.tile(b('2118', .3, 4., 1., .1, 90, 5200), 3)[:int(d * SR)], .1, .15), T['prix'] + .15, .05, 0, .04)
for a_, n, q in ((0., 9, 1), (.60, 8, 1), (1.14, 6, 0)):
    for i in range(n): pose(k(('keyboard-letter-firm', 'keyboard-letter-medium')[i % 2], (1., 1.07, .95, 1.1, 1.02)[i % 5]), T['tape'] + a_ + .032 * i, .62, -.2 + .05 * i, .05)
    if q: pose(court(k('foley-plastic-slide', 1.6), .14), T['tape'] + a_ + n * .032 + .20, .34, 0, .04)
a, z = TR[7]; tap(a, .9); pose(b('1521', G0, .9, 1.05, .4), z - .20, .85, 0, .14); boum(z - .16, .7, .65)
# fonds : la mer au début et à la toute fin, l'atelier ensuite ; jamais de silence total
sec += (fond(mer, [(0, 1), (T['slam'] - .04, 1), (T['slam'] + .06, .22), (1.7, .16), (TR[0][1], 0), (T['fin'] - .45, 0), (T['fin'] - .05, 1.), (T['fin'], 1)], .020) + fond(b('0265', 38.6, 12., .55, .5, 40, 420), [(0, 0), (T['slam'], 0), (T['slam'] + .1, 1), (TR[0][1] - .33, 1), (TR[0][1] - .03, 0), (30, 0)], .012) + fond(b('2118', .3, 4., .8, .1, 60, 2500), [(0, 0), (1.9 + E0, .25), (3.8 + E0, .5), (7.6 + E0, .6), (9.8 + E0, .3), (11.1 + E0, 1), (T['fin'] - .5, 1), (T['fin'] - .1, 0), (30, 0)], .0036))[:, None]
v, vsr = sf.read('public/voix.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; e = np.sqrt(np.convolve(v ** 2, np.ones(3600) / 3600, 'same')); d = 1 - .52 * np.clip(e / .03, 0, 1); d = np.convolve(d, np.ones(4800) / 4800, 'same')
for c, l in ((0., .07), (T['slam'] - .01, .10), (T['coups'][2], .25), (T['prix'], .10)): i = int(c * SR); d[i:i + int(l * SR)] = np.maximum(d[i:i + int(l * SR)], .92)
d = np.convolve(d, np.ones(960) / 960, 'same'); sec *= d[:, None]; mouille *= d[:, None]; sec *= .8; sec += v[:, None] * 1.4
exec(fin)
