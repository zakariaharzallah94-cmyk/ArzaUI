# Chorégraphie des pouces (poses à 60 i/s) → pouces.json, calée sur temps.json. Millimètres depuis le centre de l'écran, y vers le haut ; z = hauteur au-dessus du verre
import json, numpy as np
T = json.load(open('temps.json')); PPM, CY, EL, EH = 10.3, 1150, 69, 151; F = T['fin']
s = lambda u: (lambda v: v * v * (3 - 2 * v))(np.clip(u, 0, 1)); RD, RG = (16, -42, 6.5), (13, -50, 6.5)
# à droite : il fait défiler la page (elle meurt sous son doigt) ; elle, elle balaie vers la page d'à côté ; à la fin, retour à l'image 0
g = T['glisse']; a0 = F - .30
D = [(-1, 19, -36, 5), (-.30, 19, -36, 5), (-.10, 17, -34, -.4), (.10, 16.5, -27, -.4), (.34, 18, -9, -.4), (.46, 20, -4, 6), (.72, 16, -36, 8), (T['mort'] + .20, 17, -42, 8.4), (T['mort'] + .5, *RD), (T['monte'], *RD), (T['tape'] - .20, *RD), (T['tape'] - .08, 16.5, -31, 4), (T['tape'], 16.5, -30.5, -.4), (T['tape'] + .09, 16.5, -30.5, -.4), (T['tape'] + .24, *RD), (g - .34, 24, -20, 7), (g - .12, 25, -19, -.4), (g + .02, 21, -19, -.4), (g + .16, 6, -17, -.4), (g + .26, 4, -16, 6), (g + .62, *RD), (F - .72, 19, -36, 6), (a0, 19, -36, 5), (F - .10, 17, -34, -.4), (F, 16.8, -31.5, -.4), (F + .5, 16.5, -27, -.4)]
D = [k for k in D if not (k[0] == .10)] ; D[2] = (-.10, 17, -34, -.4); D.insert(3, (0, 16.8, -31.5, -.4))
G = [(-1, *RG), (T['mort'], *RG), (T['mort'] + .12, 14, -48, 8.4), (T['mort'] + .5, *RG), (F + 1, *RG)]
N = int(round(F * 60)) + 2; out = {}
for m, K in (('d', D), ('g', G)):
    K = sorted(K, key=lambda k: k[0]); tk = np.array([k[0] for k in K]); vk = np.array([k[1:] for k in K], float); P = np.zeros((N, 3))
    for i in range(N): t = i / 60; j = int(np.clip(np.searchsorted(tk, t, 'right') - 1, 0, len(tk) - 2)); u = s((t - tk[j]) / max(tk[j + 1] - tk[j], 1e-6)); P[i] = vk[j] * (1 - u) + vk[j + 1] * u
    out[m] = P
vus, table = {}, {}
for i in range(0, N):
    t = i / 60
    if not (t <= T['descend'] + .40 or T['monte'] - .05 <= t <= T['pose2'] + .40 or t >= T['remonte'] - .05): continue
    if i % 2 and not (t < .5 or abs(t - g) < .35 or abs(t - T['tape']) < .16): continue
    c = tuple(np.round(np.concatenate([out['d'][i], out['g'][i]]) * 4).astype(int)); vus.setdefault(c, i); table[i] = vus[c]
L = sorted(set(table.values())); json.dump(dict(duree=N / 60, ppm=PPM, cy=CY, ecran=[EL, EH], d=np.round(out['d'], 2).tolist(), g=np.round(out['g'], 2).tolist(), rendre=L, table=table), open('pouces.json', 'w')); print(len(L), 'images /', len(table))
