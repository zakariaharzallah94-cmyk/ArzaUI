# Chorégraphie des pouces (60 i/s) → src/pouces.json (poses et images à calculer) et src/film.json (texte tapé, touches, temps forts), calée sur src/voix.json
import json, math, numpy as np
V = json.load(open('src/voix.json')); L = V['lignes']; DUR = V['duree']; l0 = lambda i: L[i]['a'] / 60; l1 = lambda i: L[i]['b'] / 60
PPM, CY, EL, EH = 10.3, 1150, 69, 151  # px par mm, centre du téléphone, écran en mm
RANGS = ['azertyuiop', 'qsdfghjklm', "wxcvbn'"]; YR = [-29.6, -40.2, -50.8, -61.2]
def touche(c):
    c = {'à': 'a', 'ç': 'c', 'é': 'e', 'ê': 'e', 'è': 'e', '\u202f': ' ', '\u00a0': ' '}.get(c.lower(), c.lower())
    if c == ' ': return (3, YR[3])
    if c in '?': return (30, YR[2])
    if c in '.,': return (22, YR[3])
    for r, s in enumerate(RANGS):
        if c in s: i = s.index(c); return (-EL / 2 + 1 + (i + .5) * (EL - 2) / 10 + (0, 0, (EL - 2) / 10 * 1.5)[r], YR[r])
AV, MSG = 'Bonjour, ça goutte dans ', 'la chambre du petit. Vous pouvez passer ?'; rng = np.random.default_rng(5)
def frappe(t0, texte, cad=.105):
    t, S = t0, []
    for i, c in enumerate(texte): S.append((round(t, 3), c)); t += cad * rng.uniform(.75, 1.3) + (.17 if c in '.,' else .05 if c == ' ' else 0)
    return S
APPEL, EFF, ENV, SUPPR = (12, 7.5), (31, YR[2]), (31, -16.8), 2.1  # lien du site, touche d'effacement, bouton d'envoi, durée de l'effacement
T = dict(lien1=l1(1) - .45); f1 = frappe(.12, MSG); k = (T['lien1'] - .75) / (f1[-1][0]); f1 = [(round(t * min(k, 1.15), 3), c) for t, c in f1] if k < 1.15 else [(round(t * 1.15, 3), c) for t, c in f1]
T.update(site1=T['lien1'] + .25, retour1=l0(3) - .75); T['eff'] = T['retour1'] + .45; T['vide'] = T['eff'] + SUPPR; T['goutte2'] = l1(4) + .45; T['rembob'] = l0(5) + .1; T['lien2'] = l1(5) - .7; T['site2'] = T['lien2'] + .25; T['retour2'] = l0(6) - .45; T['envoi'] = l0(6) + .55; T['montage'] = l0(7) - .35; T['fin'] = l0(8) - .5
f2 = frappe(DUR / 60 - 1.35, 'Bonjour, ')
gestes = {'d': [], 'g': []}; dernier = 'd'
for t, c in f1 + f2:
    x, y = touche(c)
    if c == ' ': m = 'g' if dernier == 'd' else 'd'; x = 9 if m == 'd' else -9
    else: m = 'd' if x > 0 else 'g'
    gestes[m].append((t, x if m == 'd' else -x, y, .055)); dernier = m
def tape(t, p, d=.09, m='d'): gestes[m].append((t, *p, d))
tape(T['lien1'], APPEL, .10); tape(T['lien2'], APPEL, .10); tape(T['eff'] + SUPPR / 2, EFF, SUPPR / 2); tape(T['envoi'], ENV, .10)
GL = [(T['site1'] + 1.0, -34, -6, .42), (T['site1'] + 1.72, -30, -2, .42), (T['site2'] + .55, -36, 0, .55)]  # glissés : début, y de départ, y d'arrivée, durée
REPOS = {'d': (17, -44, 7.5), 'g': (15, -48, 7.5)}; ATT = {'d': (22, -30, 9), 'g': (17, -50, 8)}
N = DUR + 1; out = {}; s = lambda u: (lambda v: v * v * (3 - 2 * v))(np.clip(u, 0, 1))
for m in 'dg':
    K = [(-.4, *REPOS[m])]  # clés (t, x, y, z)
    ev = sorted([('t', *g) for g in gestes[m]] + ([('g', *g) for g in GL] if m == 'd' else []), key=lambda e: e[1])
    for j, e in enumerate(ev):
        t = e[1]; suiv = ev[j + 1][1] if j + 1 < len(ev) else 1e9
        if e[0] == 't': _, _, x, y, d = e; dd = d if d > .2 else .022; av, ap = t - dd, t + dd; K += [(av - .05, x, y, 5.5 if d < .2 else 6), (av, x, y, -.6), (ap, x, y, -.6), (ap + .06, x, y, 5.5)]; fin = ap + .06
        else: _, _, ya, yb, d = e; K += [(t - .16, 16, ya, 6), (t, 16, ya, -.4), (t + d * .55, 19, yb, -.4), (t + d, 22, yb + 4, 8)]; fin = t + d
        if suiv - fin > .7: r = ATT[m] if e[0] == 'g' or d >= .09 else REPOS[m]; K += [(fin + .28, *r), (suiv - .34, *r)]
    K.sort(key=lambda k: k[0]); Q = []
    for k in K:
        while Q and k[0] <= Q[-1][0] + .012: Q.pop()
        Q.append(k)
    tk = np.array([k[0] for k in Q]); vk = np.array([k[1:] for k in Q]); P = np.zeros((N, 3))
    for i in range(N): t = i / 60; j = int(np.clip(np.searchsorted(tk, t, 'right') - 1, 0, len(tk) - 2)); u = s((t - tk[j]) / (tk[j + 1] - tk[j])); P[i] = vk[j] * (1 - u) + vk[j + 1] * u
    out[m] = P
for i in range(N):  # les deux pouces ne se croisent pas : celui qui est levé s'écarte
    man = 21 - out['d'][i, 0] - out['g'][i, 0]
    if man > 0: a = out['d'][i, 2] + .6; b = out['g'][i, 2] + .6; k = a / max(a + b, .01) if a + b > .01 else .5; out['d'][i, 0] += man * k; out['g'][i, 0] += man * (1 - k)
IPS = 30; vu, table, rendre = {}, [], []  # images où rien ne bouge : une seule calculée
cache = [(T['site2'] + .75, T['retour2'] - .1), (T['montage'] + .35, T['fin'] - .1)]  # le site ou le montage remplit l'écran
for i in range(0, N, 60 // IPS):
    if any(a < i / 60 < b for a, b in cache): table.append(-1); continue
    c = tuple(np.round(np.concatenate([out['d'][i], out['g'][i]]) * 4).astype(int)); vu.setdefault(c, i * IPS // 60); table.append(vu[c])
rendre = sorted(set(t for t in table if t >= 0)); json.dump(dict(duree=N / 60, ppm=PPM, cy=CY, ecran=[EL, EH], d=np.round(out['d'], 2).tolist(), g=np.round(out['g'], 2).tolist(), rendre=rendre), open('src/pouces.json', 'w'))
CP, CN = 2302, 48  # fin resserrée : images immobiles retirées entre la voix et « Bonjour, »
assert len(set(table[CP // 2:(CP + CN) // 2])) == 1; del table[CP // 2:(CP + CN) // 2]; f2 = [[round(a - CN / 60, 3), *r] if a > CP / 60 else [a, *r] for a, *r in f2]; DUR -= CN
json.dump(dict(T={k: round(v, 3) for k, v in T.items()}, avant=AV, frappe1=f1, frappe2=f2, glisses=GL, effacer=SUPPR, table=table, ppm=PPM, cy=CY, ecran=[EL, EH], duree=DUR, plus=round(T['site2'] + 2.05, 3), bio=round(l0(8) + 2.35, 3)), open('src/film.json', 'w'), ensure_ascii=False)
print({k: round(v, 2) for k, v in T.items()}, 'durée', DUR / 60, 'images', len(rendre), '/', len(table), 'fin frappe', f1[-1][0])
