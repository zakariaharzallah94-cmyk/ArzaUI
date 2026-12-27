"""Son de la version « coulisses » : une phrase d'ouverture, le clavier qui écrit le titre, la caméra qui coulisse, puis la bande-son de la pub. → public/son-coulisses.wav"""
import glob, json, os, re, subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__))); D = open('../pub-dix/son.py').read(); P = json.load(open('src/temps.json')); CH, ON, I0 = 25 / 60, 15 / 60, 124 / 60   # chute, onde, puis la caméra figée
S = open('../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = ('rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]).replace('public/son.wav', 'public/son-coulisses.wav')
tete = re.sub(r"C = open.*?\nT = .*?\n", '', tete, flags=re.S).replace("float(re.search(r\"DUREE = ([\\d.]+)\", C).group(1))", str(I0 + P['fin'] - CH)); exec(tete); exec(D[D.index('KIT = '):D.index('TIC = (')])
m, _ = sf.read('public/son.wav'); j = round(I0 * SR); deb = m[int((P['fin'] - CH) * SR):][:int(CH * SR)] * np.linspace(1, .55, int(CH * SR))[:, None]; m = m[:N - j]
# l'ouverture : tout tombe, le temps se fige (l'interrupteur), la caméra coulisse autour de la maquette, se verrouille en face, le coup part
z = CH; pose(k('mechanical-switch-heavy', .8), z, .9, .1, .12); pose(k('impact-deep-soft', .8), z, .6, 0, .12)
pose(fondu(k('mechanical-slider-heavy', .8)[:int(.60 * SR)], .03, .2), z + ON - .02, .55, -.3, .08); pose(fondu(k('mechanical-slider-heavy', .95)[:int(.75 * SR)], .05, .12), z + ON + .56, .50, .3, .08)
pose(fondu(k('mechanical-ratchet-light', 1.2)[:int(.5 * SR)], .02, .1), z + ON + .50, .30, 0, .05); pose(k('mechanical-latch-heavy', .9), I0 - .07, .8, .1, .1)
pose(k('impact-deep-firm', .9), I0 + P['h'][0], .8, 0, .12)
for a, b_ in ((400, 445), (806, 847)):   # la bande « rayon X » : un volet mécanique
    t = I0 + a / 60; d = (b_ - a) / 60; pose(k('mechanical-switch-light', 1.1), t, .5, -.3, .06); pose(fondu(k('digital-scan-subtle', .8)[:int(d * SR)], .06, .15), t + .02, .26, 0, .05)
v, vsr = sf.read('/home/user/voix/cache/arza-marteau/B0-7.wav'); v = np.pad(v, (int(.10 * SR), 0)); v = np.pad(v, (0, max(0, N - len(v))))[:N]; mt0 = pyln.Meter(SR); v *= 10 ** ((-14.5 - mt0.integrated_loudness(v[:int(1.6 * SR)])) / 20)
e = np.sqrt(np.convolve(v ** 2, np.ones(3600) / 3600, 'same')); q = 1 - .55 * np.clip(e / .03, 0, 1); q = np.convolve(q, np.ones(4800) / 4800, 'same'); sec *= q[:, None]; mouille *= q[:, None]; sec += v[:, None]; sec[j:j + len(m)] += m; sec[:len(deb)] += deb * .8
exec(fin)
