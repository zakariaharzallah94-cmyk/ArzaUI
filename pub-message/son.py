"""Bande-son de la pub « Le message effacé » : voix, pluie et gouttes, clavier. Pas de musique. Sortie public/son.wav, -14 LUFS.
Sons CC0 : BigSoundBank (pluie 1289, gouttes 1384, 0740…), wyzowl/sfx-kit et Kenney ; voix VoxCPM2 en local."""
import glob, json, os, subprocess, re
D = open('../pub-dix/son.py').read(); F = json.load(open('src/film.json')); T_ = F['T']; os.makedirs('out', exist_ok=True)
S = open('../pub-portfolio/son.py').read(); tete, reste = S.split("\ntic, clic, pop, cloche = "); fin = 'rv = Pedalboard(' + reste.split('rv = Pedalboard(')[1]
tete = re.sub(r"C = open.*?\nT = .*?\n", '', tete, flags=re.S).replace("float(re.search(r\"DUREE = ([\\d.]+)\", C).group(1))", str(F['duree'] / 60)); exec(tete); T = T_
exec(D[D.index('KIT = '):D.index('TIC = (')])
DU = F['duree'] / 60; vx = sf.read('public/voix.wav', always_2d=True)[0].mean(1); vsr = sf.info('public/voix.wav').samplerate; vx = resample_poly(vx, SR, vsr) if vsr != SR else vx
u = np.arange(N) / SR
def env(*c): return np.interp(u, [a for a, _ in c], [b for _, b in c])
# pluie dehors : présente au début, coupée net par le retour en arrière, puis presque plus rien
p = bsb('1289', 8, DU + 1, 120, 6500)[:N]; p = np.pad(p, (0, N - len(p))); R = env((0, 1), (T['vide'], 1), (T['vide'] + .8, 1.5), (T['rembob'] - .02, 1.5), (T['rembob'] + .2, .75), (T['site2'] + .6, .75), (T['site2'] + 1.6, .22), (T['montage'], .12), (T['montage'] + .5, 0), (T['fin'], 0), (T['fin'] + 1, .25), (DU, 1))
sec += np.stack([p, np.roll(p, 900)], 1) * R[:, None] * .15
ploc = lambda v=1.0: b('1384', GOUTTES[int(rng.integers(11))] - .01, .32, v, .2)
for i, g in enumerate((1.35, 2.75, 4.35, 5.95, 7.5, 9.0, 10.6, 12.0)): pose(ploc(.86 + .05 * (i % 3)), g, .62, .3, .9); pose(verre(.62, .5), g, .06, .3, .9)
pose(ploc(1.25), 2.3, .5, .1, .2); pose(k('impact-light-soft', 1.3), 2.3, .25)
pose(ploc(1.0), T['goutte2'], .95, 0, 1.2); pose(k('impact-light-soft', 1.1), T['goutte2'], .45, 0, .6)
def frappe(L, g):
    for t, c in L: pose(k('keyboard-letter-medium', rng.uniform(.92, 1.12) * (.8 if c == ' ' else 1)), t - .012, g * rng.uniform(.75, 1), .12 if rng.random() < .5 else -.12, .06)
frappe(F['frappe1'], .55); frappe(F['frappe2'], .55)
for t in (T['lien1'], T['lien2']): pose(k('click-tap-medium'), t, .55); pose(k('foley-card-slide', 1.15), t + .16, .30, .3)
for t, *_ in F['glisses'][:2]: pose(k('foley-paper-slide', 1.25), t, .16)
pose(k('digital-denied', .9), T['site1'] + .5, .16); pose(k('foley-card-slide', 1.0), T['retour1'], .30, -.3)
# effacement : la touche tenue, de plus en plus vite
t = T['eff']; pas = .15
while t < T['vide']: pose(k('keyboard-letter-medium', .78 + .35 * (t - T['eff']) / F['effacer']), t, .26 + .12 * (t - T['eff']) / F['effacer'], 0, .08); t += pas; pas = max(.045, pas * .93)
pose(coup(44, .9, .3), T['vide'], .45, 0, .5)
x = k('move-zoom-out', 1.1)[::-1]; pose(x[-int(.9 * SR):], T['rembob'] - .02, .30); frappe([(T['rembob'] + .28 + .045 * i, 'a') for i in range(18)], .16)
# le bon site : l'écran grandit, les ardoises se posent
D0 = T['site2'] + .78; pose(souffle(1.0, 220, 1500, .7), D0 - .1, .38); pose(coup(46, .9, .26), D0 + .72, .5, 0, .4)
tp = np.linspace(D0 + .9, T['retour2'] - .7, 15)
for i, q in enumerate(tp): pose(ardoise(rng.uniform(.95, 1.1)), q + rng.uniform(-.03, .03), .22 + .2 * (i % 3 == 0), rng.uniform(-.5, .5), .15)
pose(souffle(.7, 1400, 260, .4), T['retour2'] - .5, .30)
pose(k('click-tap-medium'), T['envoi'], .7); pose(souffle(.42, 500, 2600, .45), T['envoi'] + .02, .42); pose(ken('confirmation_001') if os.path.exists('../assets/sfx-kenney/confirmation_001.wav') else note(79, .5), T['envoi'] + .42, .12); pose(note(76, .7), T['envoi'] + 1.52, .16, 0, .4); pose(note(81, .8), T['envoi'] + 1.62, .14, 0, .4)
P_ = (T['fin'] - T['montage']) / 4; met = [assiette(), k('foley-fabric-slide', .6), metal(1.1, .8), b('1384', 1.56, .7, .7, .4)]
for i, m in enumerate(met): a = T['montage'] + i * P_; pose(souffle(.45, 300, 1700, .55), a - .2, .34, (-1) ** i * .2); pose(m, a + .12, .40, .1, .4); pose(k('foley-card-touch', 1.2), a + .42, .55); pose(note((74, 76, 79, 81)[i], .6), a + .44, .13, 0, .4)
pose(souffle(.5, 1500, 300, .45), T['fin'] - .1, .34); pose(k('foley-card-touch', 1.0), T['fin'] + .16, .7); pose(coup(50, .6, .18), T['fin'] + .18, .5); pose(k('foley-paper-slide', .8), T['fin'] + .8, .22); pose(k('foley-card-touch', 1.25), F['bio'], .45); pose(note(83, .6), F['bio'] + .02, .10, 0, .4)
# la voix devant, le reste s'efface un peu quand elle parle
v = np.zeros(N); n = min(N, len(vx)); v[:n] = vx[:n]; vp, ps = sf.read('public/voix-plus.wav', always_2d=True); vp = resample_poly(vp.mean(1), SR, ps); ip = int((F['plus'] - json.load(open('src/voix-plus.json'))['lignes'][0]['a'] / 60) * SR); v[ip:ip + len(vp)] += vp; e = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, 'same')); d = 1 - .42 * np.clip(e / .03, 0, 1); d = np.convolve(d, np.ones(7200) / 7200, 'same'); sec *= d[:, None]; mouille *= d[:, None]
v *= .16 / (np.sqrt((v[np.abs(v) > .01] ** 2).mean()) + 1e-9); sec += v[:, None]
exec(fin)
