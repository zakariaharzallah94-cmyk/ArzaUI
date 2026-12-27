"""Son de la version « coulisses » : une phrase d'ouverture, le clavier qui écrit le titre, la caméra qui coulisse, puis la bande-son de la pub. → public/son-coulisses.wav"""
import glob, json, os, re, subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__))); D = open('../pub-dix/son.py').read(); P = json.load(open('src/temps.json')); I0, RET = 96 / 60, 26 / 60
S = open('../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = ('rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]).replace('public/son.wav', 'public/son-coulisses.wav')
tete = re.sub(r"C = open.*?\nT = .*?\n", '', tete, flags=re.S).replace("float(re.search(r\"DUREE = ([\\d.]+)\", C).group(1))", str(I0 + P['fin'] + RET)); exec(tete); exec(D[D.index('KIT = '):D.index('TIC = (')])
m, _ = sf.read('public/son.wav'); j = round(I0 * SR); m = m[:N - j]
# l'ouverture : la caméra coulisse et se verrouille en face
pose(fondu(k('mechanical-slider-heavy', .8)[:int(1.4 * SR)], .03, .3), .02, .42, .2, .08); pose(k('mechanical-latch-heavy', .9), I0 - .06, .55, .1, .1)
z = I0 + P['h'][-1]; pose(k('mechanical-switch-heavy', .85), z + .03, .8, .3, .1); pose(k('impact-deep-firm', .9), z, .7, 0, .1)   # la maquette devient réelle
for a, b_ in ((309, 364), (621, 661)):   # la bande « rayon X » : un vrai volet mécanique
    t = I0 + a / 60; d = (b_ - a) / 60; pose(k('mechanical-switch-light', 1.1), t, .5, -.3, .06); pose(fondu(k('digital-scan-subtle', .8)[:int(d * SR)], .06, .15), t + .02, .26, 0, .05)
z = I0 + P['fin']; pose(fondu(k('mechanical-slider-heavy', 1.1)[:int(RET * SR)], .02, .05), z - .02, .40, -.2, .06); pose(fondu(k('keyboard-typing-quick-short', 1.1)[:int(RET * SR)], .005, .04), z, .5, -.1, .05)
v, vsr = sf.read('/home/user/voix/cache/arza-marteau/B0-7.wav'); v = np.pad(v, (int(.14 * SR), 0)); v = np.pad(v, (0, max(0, N - len(v))))[:N]; mt0 = pyln.Meter(SR); v *= 10 ** ((-14.5 - mt0.integrated_loudness(v[:int(1.6 * SR)])) / 20)
e = np.sqrt(np.convolve(v ** 2, np.ones(3600) / 3600, 'same')); q = 1 - .55 * np.clip(e / .03, 0, 1); q = np.convolve(q, np.ones(4800) / 4800, 'same'); sec *= q[:, None]; mouille *= q[:, None]; sec += v[:, None]; sec[j:j + len(m)] += m
exec(fin)
