"""Minutage de la pub « C'est un site. Cogne. », calé sur les voix (voix.json) → temps.json (secondes), et la danse du sac image par image → sac.json"""
import json, math, os
import numpy as np
D = os.path.dirname(os.path.abspath(__file__)) + '/'; V = json.load(open(D + 'voix.json')) if os.path.exists(D + 'voix.json') else dict(W1=dict(d=1.95), W3=dict(d=2.0, geste=1.05), W2=dict(d=2.1, geste=1.2), W4=dict(d=1.8, geste=1.25), W5=dict(d=1.7, second=.75), W6=dict(d=1.9, second=.55))
d = lambda k: V[k]['d']; r = lambda x: round(float(x), 3); I = 1 / 60; q = lambda x: round(x * 60) / 60; T = {}; v = {}
# 1. la boxe : gant au contact dès l'image 0, deuxième coup, puis le sac nous arrive dessus
v['W1'] = .14; h2 = q(1.02); ch = q(max(v['W1'] + d('W1') + .10, h2 + .95)); T.update(h1=0., h2=h2, charge=ch, plein1=q(ch + .30), parti1=q(ch + .54))
# 2. le parfumeur : le doigt touche, la fumée sort de l'écran
v['W3'] = T['plein1'] + .22; T['fum'] = q(v['W3'] + .24); T['glisse1'] = q(v['W3'] + d('W3') + .62)
# 3. la salle de bains : on choisit, le vrai mur se carrèle
v['W2'] = T['glisse1'] + .10; T['pose'] = q(v['W2'] + V['W2']['geste'] - .22); T['nuit'] = q(v['W2'] + d('W2') + .36)
# 4. l'électricien : tout s'éteint, on enclenche, la vraie ampoule s'allume
v['W4'] = T['nuit'] - .14; T['faux'] = q(v['W4'] + .50); T['clac'] = q(v['W4'] + V['W4']['geste']); v['W5'] = max(T['clac'] + .40, v['W4'] + d('W4') + .16); T['site'] = q(v['W5'] - .04); T['prix'] = q(v['W5'] + V['W5']['prix'] - .03); T['compris'] = q(v['W5'] + V['W5']['compris'] - .02)
v['W6'] = 9.107 + math.ceil((v['W5'] + d('W5') + .16 - 9.107) * 60) / 60; T['toi'] = q(v['W6'] - .03); T['metier'] = q(T['toi'] + .32); T['arza'] = T['toi']; T['cta'] = q(T['metier'] + .30); g0 = v['W6'] + .10; T['defile'] = [q(g0 + .46 * i) for i in range(3)]
T['cogne'] = q(v['W6'] + d('W6') + .02); T['fin'] = q(T['cogne'] + 1.33); T['plein2'] = q(T['fin'] - .34)
T['textes'] = [['boxe', T['plein2'], 99], ['boxe', -1, T['plein1']], ['cible', T['plein2'], 99], ['cible', -1, T['plein1']], ['parfum', T['plein1'], T['glisse1'] + .06], ['bains', T['glisse1'] + .10, T['nuit']], ['elec', T['nuit'] + .06, T['site']], ['site', T['site'], T['toi']], ['prix', T['prix'], T['toi']], ['compris', T['compris'], T['toi']], ['toi', T['toi'], T['plein2']], ['metier', T['metier'], T['plein2']], ['arza', T['arza'], T['plein2']], ['cta', T['cta'], T['plein2']]]
T['voix'] = {k: r(x) for k, x in v.items()}
# le chemin du doigt sur la fumée (points de l'image, 0 à 1), partagé avec fumee.html
P = np.array([[.60, .70], [.43, .62], [.37, .49], [.50, .39], [.64, .45], [.65, .60], [.48, .69], [.37, .58], [.50, .47], [.685, .41]]); n = int((T['glisse1'] - .30 - T['fum']) * 60); u = np.linspace(0, 1, n) ** .9 * (len(P) - 1)
def cat(a, x): i = np.clip(np.floor(x).astype(int), 0, len(a) - 2); f = (x - i)[:, None]; p = lambda k: a[np.clip(i + k, 0, len(a) - 1)]; return .5 * (2 * p(0) + (p(1) - p(-1)) * f + (2 * p(-1) - 5 * p(0) + 4 * p(1) - p(2)) * f ** 2 + (3 * p(0) - p(-1) - 3 * p(1) + p(2)) * f ** 3)
T['chemin'] = [[r(a), r(b)] for a, b in cat(P, u)]
json.dump(T, open(D + 'temps.json', 'w'), indent=0)
# ---------- le sac : angle (négatif = sorti de l'écran), torsion, coups ; puis la charge vers nous ----------
L = 1.33; X0, Y0, Z0 = .16, 1.16, -.58
def pch(xs, ys, x):
    from scipy.interpolate import PchipInterpolator; return float(PchipInterpolator(xs, ys)(min(max(x, xs[0]), xs[-1])))
AN = [(-.60, -.10), (-.34, -.30), (0, -.66), (.17, .20), (.27, .10), (.72, -.86), (h2, -.72), (h2 + .15, .26), (h2 + .25, .12), (max(h2 + .72, ch - .06), -1.02), (ch + .10, -1.12)]; TO = [(-.4, .5), (0, .25), (.2, -.35), (.6, .12), (h2, -.1), (h2 + .2, .5), (h2 + .6, -.1), (ch + .1, -.25), (ch + .7, -.6)]
A2 = [(T['defile'][2] - T['fin'], .55), (T['defile'][2] + .34 - T['fin'], -.24), (T['defile'][2] + .52 - T['fin'], .02), (T['cogne'] - T['fin'], -.16), (T['cogne'] + .16 - T['fin'], .34), (T['cogne'] + .27 - T['fin'], .14), (-.58, -1.0), (-.33, -1.12)]   # à la fin, le sac arrive avec la page, se balance, puis nous revient dessus
def pose(t):
    f = T['fin']; w = t if t < f / 2 else t - f   # la fin prépare la première image
    a = pch(*zip(*(A2 if w < -.34 else AN)), w); to = pch(*zip(*TO), w); cy = Y0 - L * math.cos(a); cz = Z0 - L * math.sin(a); cx = X0; an = a
    def mel(k, cib): nonlocal cx, cy, cz, an; z0, z1 = 1 / (5 - cz), 1 / (5 - cib[2]); cx, cy, an = cx + (cib[0] - cx) * k, cy + (cib[1] - cy) * k, an + (cib[3] - an) * k; cz = 5 - 1 / (z0 + (z1 - z0) * k)
    PL, HA = (0, .02, 4.28, -.10), (0, 1.55, 4.22, .10); s = lambda x: x * x * (3 - 2 * x)
    if w > ch: mel(min(1, (w - ch) / .30) ** 2.2, PL)
    if w > ch + .30: k = min(1, (w - ch - .30) / .24); mel(k ** 1.5, HA)
    if w < 0:
        x = (w + .34) / .34   # 0 = plein cadre, 1 = image 0
        if x >= 0: mel((1 - x) ** 2.4, PL)
        elif w > -.62: mel(((w + .62) / .28) ** 2.2, PL)
    h = []
    for t0, y, f_ in ((0, -.10, .17), (h2, -.02, .20), (T['cogne'] - f, -.06, .19)):
        z = w - t0
        if -.001 <= z < .5: am = f_ * math.exp(-z * 9) * math.cos(z * 26) if z > .03 else f_
        elif -.05 < z < 0: am = f_ * (1 + z / .05) * .6
        else: continue
        h.append([.06, y, .37, am])
    return dict(e=.5, x=cx, y=cy + L * math.cos(an), z=cz + L * math.sin(an), a=an, t=to, r=.05 * math.sin(w * 3.1), h=h)
F = {}; N = round(T['fin'] * 60)
for f in list(range(0, round(T['parti1'] * 60) + 1)) + list(range(round(T['defile'][2] * 60), N)):
    t = f / 60; rap = abs(pose(t + .01)['a'] - pose(t)['a']) > .02 or t > ch or t > T['fin'] / 2; n = 7 if (t > ch and t < T['fin'] / 2) or t > T['fin'] - .60 else 4; F[f] = [pose(t + k / n * .6 / 60) for k in range(n)] if rap else [pose(t)]
json.dump(F, open(D + 'sac.json', 'w'), separators=(',', ':')); print(T['fin'], len(F), 'images de sac', {k: T[k] for k in T if k not in ('chemin', 'textes', 'voix')}, T['voix'])
