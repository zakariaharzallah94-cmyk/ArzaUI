"""Son de la version « coulisses » : une phrase d'ouverture sur les vrais coups de marteau, le temps qui se fige, la caméra qui coulisse pendant « tape le nom de ta boîte », puis la bande-son de la pub. → public/son-coulisses.wav"""
import glob, json, os, re, subprocess, sys
os.chdir(os.path.dirname(os.path.abspath(__file__))); D = open('../pub-dix/son.py').read(); P = json.load(open('src/temps.json')); FG, I0 = 56 / 60, 72 / 60   # le temps se fige à FG, pendant I0 secondes
S = open('../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = ('rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]).replace('public/son.wav', 'public/son-coulisses.wav')
tete = re.sub(r"C = open.*?\nT = .*?\n", '', tete, flags=re.S).replace("float(re.search(r\"DUREE = ([\\d.]+)\", C).group(1))", str(I0 + P['fin'])); exec(tete); exec(D[D.index('KIT = '):D.index('TIC = (')])
X = FG - .008; q = open('son.py').read().replace("v, vsr = sf.read('public/voix.wav')", 'v = np.zeros(N)').replace('exec(fin)', "exec(fin.replace('public/son.wav', 'public/son-bruits.wav'))")   # la même bande-son sans la voix, pour les premiers coups
open('.bruits.py', 'w').write(q); subprocess.run([sys.executable, '.bruits.py'], check=True, stdout=subprocess.DEVNULL); os.remove('.bruits.py')
c = round(X * SR); deb = sf.read('public/son-bruits.wav')[0][:c] * np.minimum(1, np.arange(c, 0, -1) / (.01 * SR))[:, None]; j = c + round(I0 * SR); m = sf.read('public/son.wav')[0][c:][:N - j]; m[:240] *= np.linspace(0, 1, 240)[:, None]
pose(fondu(k('digital-scan-subtle', .9)[:int(.2 * SR)], .03, .06), 46 / 60, .30, 0, .05); pose(k('mechanical-switch-heavy', .8), FG, .9, .1, .12); pose(k('impact-deep-soft', .8), FG, .6, 0, .12)
pose(fondu(k('mechanical-slider-heavy', .8)[:int(.55 * SR)], .03, .2), FG + .02, .50, -.3, .08); pose(fondu(k('mechanical-slider-heavy', .95)[:int(.62 * SR)], .05, .12), FG + .54, .45, .3, .08)
pose(k('mechanical-latch-heavy', .9), FG + I0 - .07, .8, .1, .1); pose(k('impact-deep-firm', .9), I0 + P['h'][-1], .8, 0, .12)
a, d = I0 + 446 / 60, 35 / 60; pose(k('mechanical-switch-light', 1.1), a, .5, -.3, .06); pose(fondu(k('digital-scan-subtle', .8)[:int(d * SR)], .06, .15), a + .02, .26, 0, .05); pose(fondu(k('digital-scan-subtle', .9)[:int(.35 * SR)], .05, .12), I0 + 853 / 60, .24, 0, .05)
v = np.zeros(N); mt0 = pyln.Meter(SR)
for w, a in ((sf.read('/home/user/voix/cache/arza-marteau/B0-7.wav')[0], 0), (sf.read('public/voix.wav')[0][:int(.955 * SR)], 1.10)): w = w * 10 ** ((-14.5 - mt0.integrated_loudness(w)) / 20); w[-480:] *= np.linspace(1, 0, 480); a = int(a * SR); v[a:a + len(w)] += w   # « rien n'est filmé, ici » puis « tape le nom de ta boîte »
e = np.sqrt(np.convolve(v ** 2, np.ones(3600) / 3600, 'same')); q = 1 - .55 * np.clip(e / .03, 0, 1); q = np.convolve(q, np.ones(4800) / 4800, 'same'); sec *= q[:, None]; mouille *= q[:, None]; sec += v[:, None]; sec[j:j + len(m)] += m; sec[:len(deb)] += deb * q[:len(deb), None] * .9
exec(fin)
