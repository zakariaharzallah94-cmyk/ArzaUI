# Chorégraphie des pouces (poses à 60 i/s) → pouces.json, calée sur temps.json. Reprend la méthode de pub-message/gestes.py
import json, numpy as np
T = json.load(open('temps.json')); PPM, CY, EL, EH = 10.3, 1150, 69, 151; RANGS = ['azertyuiop', 'qsdfghjklm', "wxcvbn'"]; YR = [-29.6, -40.2, -50.8, -61.2]
def touche(c):
    if c == ' ': return (3, YR[3])
    for r, s in enumerate(RANGS):
        if c in s: i = s.index(c); return (-EL / 2 + 1 + (i + .5) * (EL - 2) / 10 + (0, 0, (EL - 2) / 10 * 1.5)[r], YR[r])
def px(x, y): return ((x - 355.5) / PPM, (777.5 - y) / PPM)
gestes = {'d': [], 'g': []}; dernier = 'd'
for t0 in (T['frappe1'], T['frappe2']):
    for i, c in enumerate('lormeau couvreur'):
        x, y = touche(c); m = ('g' if dernier == 'd' else 'd') if c == ' ' else 'd' if x > 0 else 'g'; x = {'d': 9, 'g': -9}[m] if c == ' ' else x; gestes[m].append((t0 + i * T['cad'] + .012, x if m == 'd' else -x, y, .030)); dernier = m
def tape(t, p, d=.08): gestes['d'].append((t, *p, d))
tape(T['efface'] + .16, (31, YR[2]), .16); tape(T['choix'], px(470, 760)); tape(T['envoyer'], px(500, 935)); tape(T['oui'] + .10, px(470, 740))
GL = [(T['defile'], -24, -8, .42), (T['photos'], -30, 2, .55)]; REPOS = {'d': (17, -44, 7.5), 'g': (15, -48, 7.5)}; ATT = {'d': (22, -34, 9), 'g': (17, -50, 8)}
N = int(T['fin'] * 60) + 1; out = {}; s = lambda u: (lambda v: v * v * (3 - 2 * v))(np.clip(u, 0, 1))
for m in 'dg':
    K = [(-.4, *REPOS[m])]; ev = sorted([('t', *g) for g in gestes[m]] + ([('g', *g) for g in GL] if m == 'd' else []), key=lambda e: e[1])
    for j, e in enumerate(ev):
        t = e[1]; suiv = ev[j + 1][1] if j + 1 < len(ev) else 1e9
        if e[0] == 't': _, _, x, y, d = e; dd = d if d > .1 else .022; av, ap = t - dd, t + dd; K += [(av - .05, x, y, 5.5), (av, x, y, -.6), (ap, x, y, -.6), (ap + .05, x, y, 5.5)]; fin = ap + .05
        else: _, _, ya, yb, d = e; K += [(t - .14, 16, ya, 6), (t, 16, ya, -.4), (t + d * .55, 19, yb, -.4), (t + d, 22, yb + 4, 8)]; fin = t + d
        if suiv - fin > .55: r = ATT[m] if e[0] == 'g' or d >= .05 else REPOS[m]; K += [(fin + .24, *r), (suiv - .28, *r)]
    K.sort(key=lambda k: k[0]); Q = []
    for k in K:
        while Q and k[0] <= Q[-1][0] + .012: Q.pop()
        Q.append(k)
    tk = np.array([k[0] for k in Q]); vk = np.array([k[1:] for k in Q]); P = np.zeros((N, 3))
    for i in range(N): t = i / 60; j = int(np.clip(np.searchsorted(tk, t, 'right') - 1, 0, len(tk) - 2)); u = s((t - tk[j]) / (tk[j + 1] - tk[j])); P[i] = vk[j] * (1 - u) + vk[j + 1] * u
    out[m] = P
for i in range(N):
    man = 21 - out['d'][i, 0] - out['g'][i, 0]
    if man > 0: a = out['d'][i, 2] + .6; b = out['g'][i, 2] + .6; k = a / max(a + b, .01) if a + b > .01 else .5; out['d'][i, 0] += man * k; out['g'][i, 0] += man * (1 - k)
vu, table = {}, {}
for i in range(0, N, 2):
    if not (T['tel1'] - .05 <= i / 60 <= T['matin'] + .05 or T['tel2'] - .05 <= i / 60 <= T['fin3d'] + .05): continue
    c = tuple(np.round(np.concatenate([out['d'][i], out['g'][i]]) * 4).astype(int)); vu.setdefault(c, i // 2); table[i // 2] = vu[c]
rendre = sorted(set(table.values())); json.dump(dict(duree=N / 60, ppm=PPM, cy=CY, ecran=[EL, EH], d=np.round(out['d'], 2).tolist(), g=np.round(out['g'], 2).tolist(), rendre=rendre, table=table), open('pouces.json', 'w')); print(len(rendre), 'images /', len(table))
