"""Bande-son de « C'est un site. Cogne. » : voix devant, un vrai bruit par geste, pas de musique → public/son.wav, −14 LUFS.
Sons CC0 : wyzowl/sfx-kit, BigSoundBank (1092 disjoncteur, 2118 et 2145 ampoule, 3061 interrupteur), et ceux des sites (sac de cuir, chaîne, cloche, carreau, disjoncteur)."""
import glob, json, os, re, subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__))); D = open('../pub-dix/son.py').read(); T_ = json.load(open('temps.json'))
S = open('../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = 'rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]
tete = re.sub(r"C = open.*?\nT = .*?\n", '', tete, flags=re.S).replace("float(re.search(r\"DUREE = ([\\d.]+)\", C).group(1))", str(T_['fin'])); exec(tete); T = T_; exec(D[D.index('KIT = '):D.index('TIC = (')])
def site(p, v=1.): x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f'../portfolio-sites/{p}.mp3', '-af', f'asetrate=48000*{v},aresample=48000' if v != 1 else 'anull', '-f', 'f32le', '-ac', '1', '-ar', '48000', '-']), np.float32).copy(); return egal(x)
rn = np.random.default_rng(4); coupe_ = lambda x, d: fondu(x[:int(d * SR)], .001, min(.08, d / 3)); W = lambda t: t if t >= 0 else t + T['fin']
# 1. le sac : gant sur le cuir, chaîne qui tinte, sac qui revient
def coup(t, g=1., n=1.):   # n : longueur gardée, pour laisser la place à la voix
    c = (lambda x: x) if n == 1 else (lambda x: fondu(x[:int(n * SR)], .001, n * .6)); pose(c(site('boxe/son/coup', .94)), t, 1.5 * g, .05, .10 * n); pose(c(k('impact-heavy-firm', .9)), t, .95 * g, .05, .08 * n); pose(c(k('impact-deep-soft', .8)), t, .8 * g * n); pose(k('foley-fabric-touch', .8), t - .01, .4 * g, .1, .05); pose(site('boxe/son/chaine', 1.), t + (.05 if n == 1 else .62), .50 * g * n, 0, .12)
coup(0., 1., .20); coup(T['h2'], 1.12); pose(site('boxe/son/chaine', .86), T['h2'] + .55, .34, .1, .14); pose(site('boxe/son/chaine', .8), T['charge'] - .02, .6, .1, .12)
t = T['plein1']; pose(k('impact-deep-firm', .85), t - .06, 1.1, 0, .10); pose(k('foley-fabric-slide', .7), t - .16, .7, 0, .06); pose(site('boxe/son/coup', .72), t - .05, .9, 0, .12)
# 2. la fumée : le doigt sur le verre, un frottement très doux tant qu'il tourne
t = T['fum']; pose(k('click-tap-soft', .85), t - .01, .75, .1, .04); pose(k('foley-glass-touch', 1.3), t, .26, .1, .12); n = max(1, round((len(T['chemin']) / 60) / .36))
for i in range(n): pose(fondu(k('foley-fabric-slide' if i % 2 else 'foley-paper-slide', .62 + .04 * i)[:int(.42 * SR)], .10, .16), t + .10 + .36 * i, .20, .35 * np.sin(i * 1.9), .20)
def glisse(t, g=1., v=1.): pose(fondu(k('foley-glass-slide', v)[:int(.32 * SR)], .02, .1), t - .02, .46 * g, .1, .04); pose(k('click-tap-soft', .95), t - .03, .46 * g, .1, .03); pose(k('data-tick', .8), t + .22, .22 * g, .05, .04)
glisse(T['glisse1'], 1.1)
# 3. les carreaux : une cascade de vrais carreaux qu'on pose, du téléphone vers les bords
t = T['pose']; pose(k('click-tap-soft', .85), t - .02, .9, -.1, .04)
for i in range(34): u = rn.random() ** .62; a = .04 + u * .80; pose(site('bains/son/carreau', .82 + .5 * rn.random()), t + a, .52 * (1 - .45 * u), float(rn.uniform(-1, 1)) * (.2 + .7 * u), .14)
# 4. la nuit d'un coup, puis le disjoncteur et l'ampoule
t = T['nuit']; pose(b('3061', .06, .30, .8, .15), t, .85, 0, .2); pose(k('digital-power-down', 1.2)[:int(.45 * SR)] * np.linspace(1, 0, int(.45 * SR)), t, .24); pose(k('impact-deep-soft', .8), t, .6); glisse(t, .7, .9)
t = T['faux']; [pose(b('2145', .24, .16, 1.1 + .1 * i, .06), t + .13 * i, .42 - .12 * i, .6, .12) for i in range(2)]; pose(fondu(b('2118', .6, .20, 1.3, .1, 90, 5200), .01, .08), t, .16, .5, .06)
t = T['clac']; pose(site('electricien/son/clac'), t - .01, 1.2, 0, .14); pose(b('1092', .28, .30, .95, .15), t - .02, .8, 0, .14); pose(k('impact-medium-firm', .9), t, .4)
for i in range(2): pose(b('2145', .24, .28, 1. + .08 * i, .12), t + .03 + .05 * i, .34, .6, .15)
pose(k('foley-glass-touch', 1.5), t + .06, .22, .6, .15); d = T['plein2'] - t - .2; pose(fondu(np.tile(b('2118', .3, 4., 1., .1, 90, 5200), 3)[:int(d * SR)], .1, .1), t + .15, .065, .5, .04)
pose(k('impact-medium-soft', 1.2), T['site'], .45, -.2, .1); t = T['prix']; t -= .03; pose(fondu(k('impact-heavy-firm', .92)[:int(.22 * SR)], .001, .15), t, .95, 0, .10); pose(site('boxe/son/cloche'), T['compris'] + .32, .34, .1, .16); pose(k('impact-medium-firm', 1.05), T['compris'], .62, -.1, .12)
# 5. les quatre sites défilent sous le doigt ; le sac revient
for i, d in enumerate(T['defile']): glisse(d, 1., 1. + .06 * i)
pose(k('impact-medium-soft', 1.1), T['metier'], .5, -.1, .1); pose(k('foley-wood-touch', 1.1), T['cta'], .40, -.2, .08)
coup(T['cogne'], 1.1); t = T['plein2']; pose(site('boxe/son/chaine', .82), t - .42, .7, 0, .12); pose(k('foley-fabric-slide', .7), t - .22, .6, 0, .06); pose(k('impact-deep-firm', .85), t - .04, .9, 0, .1); pose(k('foley-fabric-touch', .8), T['fin'] - .10, .4, .2, .05)
v, vsr = sf.read('public/voix.wav'); v = np.pad(v, (0, max(0, N - len(v))))[:N]; e = np.sqrt(np.convolve(v ** 2, np.ones(3600) / 3600, 'same')); d = 1 - .50 * np.clip(e / .03, 0, 1); d = np.convolve(d, np.ones(4800) / 4800, 'same'); d[:int(.16 * SR)] = 1.; sec *= d[:, None]; mouille *= d[:, None]; sec *= .8; sec += v[:, None] * 1.4
exec(fin)
