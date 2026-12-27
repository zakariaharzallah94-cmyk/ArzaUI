"""Montage image par image de « L'ardoise » : le site d'un couvreur posé ardoise par ardoise sur un vrai toit.
film.py <dossier> [k:N:2 | t1,t2,…] ; 1080×1920, 60 i/s. Décor : scene3d/toit.py (soleil et ciel séparés), page : site.cjs, craie : textes.cjs, temps : temps.py"""
import json, os, subprocess, sys
import cv2, numpy as np
cv2.setNumThreads(2); ICI = os.path.dirname(os.path.abspath(__file__)); R = '/home/user/pub3d/ardoise/'; L, H, IPS, CW, CH, OX, OY, D = 1080, 1920, 60, 1180, 2098, 50, 89, 5000.
T = json.load(open(ICI + '/temps.json')); P = json.load(open(ICI + '/plan.json')); N = round(T['fin'] * IPS); KS, KC = 1.5, .22; CX, CY = 590., 1049.
born = lambda x, a=0., b=1.: min(b, max(a, x)); dou = lambda x: (lambda u: u * u * (3 - 2 * u))(born(x)); sort = lambda x: 1 - (1 - born(x)) ** 3
def courbe(x): x = np.maximum(x, 0); x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); return np.power(np.clip(x, 0, 1), 1 / 2.2)
_g = np.concatenate([[0], np.geomspace(1e-4, 6, 4000)]); _v = np.maximum.accumulate(courbe(_g))
def envers(p): return np.interp(np.clip(p, 0, .985), _v, _g).astype(np.float32)   # valeur de scène qui donnera cette couleur à l'écran
def exr(n):
    p = f'{R}{n}.npy'
    if not os.path.exists(p):
        x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{R}{n}.exr', '-f', 'rawvideo', '-pix_fmt', 'gbrapf32le', '-'], capture_output=True).stdout, np.float32).reshape(4, CH, CW)[[2, 0, 1, 3]].transpose(1, 2, 0); np.save(p, np.nan_to_num(x).astype(np.float16))
    return np.load(p).astype(np.float32)
def deux(n): return [exr(f'{n}-soleil'), exr(f'{n}-ciel')]
def png(n): return cv2.imread(f'{ICI}/public/t-{n}.png', -1)[..., 3].astype(np.float32) / 255
rnd = np.random.default_rng(5); BR = rnd.random((CH, CW)).astype(np.float32); BR = .55 * cv2.GaussianBlur(BR, (0, 0), .8) / .3 + .45 * cv2.GaussianBlur(BR, (0, 0), 2.2) / .13; BR = cv2.GaussianBlur((BR - BR.mean()) / BR.std(), (0, 0), .5)
# ---------- la craie : elle accroche le grain de l'ardoise, dans la même lumière ----------
def craie(S, m, x, y, blanc=(.92, .94, .90), gros=1.):
    h, w = m.shape; x, y = int(x), int(y); q = [s[y:y + h, x:x + w] for s in S]; lu = q[0][..., :3].mean(-1); r = np.clip(lu / (cv2.GaussianBlur(lu, (0, 0), 9) + 1e-4), .45, 1.7)
    d = cv2.GaussianBlur(m, (0, 0), 1.5); f = cv2.GaussianBlur(m, (0, 0), 11); c = np.clip(d * 1.55 - .40 - .21 * gros * BR[y:y + h, x:x + w] + .85 * (r - 1), 0, .90) * np.minimum(1, d * 2.2) + .075 * f * (1 - d); c = c[..., None]; b = np.float32(blanc)
    q[0][..., :3] = q[0][..., :3] * (1 - .93 * c) + c * b * .60 * np.clip(r, .7, 1.25)[..., None]; q[1][..., :3] = q[1][..., :3] * (1 - .93 * c) + c * b * np.float32([.55, .60, .70]) * .9
def red(m, s): return cv2.resize(m, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
CE = {a['n']: a for a in P['ardoises']}; CASES = ['40', '41', '30', '31', '20', '21']; COTE = {'41': '42', '31': '32', '21': '22'}   # les six promesses ; l'ardoise du bord tombe avec sa voisine
E_ = {k: deux(k) for k in ('nu', 'r4', 'r3', 'r2', 'r1', 'r0')}; E_['nu'] = [a[..., :3].copy() for a in E_['nu']]
_b = E_['nu'][0]; _k = np.clip((_b[..., 0] / (_b[..., 2] + 1e-4) - 1.25) / .5, 0, 1)[..., None]; _k[:OY + 290] = 0; E_['nu'] = [a * (1 - _k + _k * np.float32([.98, .89, .92])) for a in E_['nu']]   # bois : du sapin, pas du jaune
ZH, ZB = 245, 425   # le faîtage en zinc, de haut en bas : il passe toujours par-dessus la première rangée
_r = np.random.default_rng(11); JA = np.full((ZH + 40, CW, 3), (.034, .048, .020), np.float32)
for i in range(420): c_ = [(.050, .068, .026), (.028, .046, .018), (.105, .115, .050), (.016, .026, .012), (.150, .135, .085)][int(_r.choice(5, p=[.34, .28, .16, .17, .05]))]; cv2.circle(JA, (int(_r.uniform(0, CW)), int(_r.uniform(0, ZH + 40))), int(_r.uniform(16, 74)), [float(z * _r.uniform(.7, 1.3)) for z in c_], -1, cv2.LINE_AA)
JA = cv2.GaussianBlur(JA, (0, 0), 20)[:ZH]; _a = np.clip((ZH - 1 - np.arange(ZH, dtype=np.float32)) / 2.5, 0, 1)[:, None, None]
for b, k in zip(E_['nu'], (1., .8)): b[:ZH] = b[:ZH] * (1 - _a) + JA * k * _a
for b in E_['nu']:   # zinc brossé dans la longueur, sans marbrures
    z = b[ZH:ZB]; g_ = cv2.GaussianBlur(np.random.default_rng(3).standard_normal((ZB - ZH, CW)).astype(np.float32), (0, 0), sigmaX=70, sigmaY=.7); z[:] = cv2.blur(z, (401, 1), borderType=cv2.BORDER_REFLECT) * (1 + .045 * g_ / g_.std())[..., None]
BX0, BX1, BY0, BY1 = OX + 44, OX + 1036, OY + 176, OY + 292   # la barre d'adresse : une plaque émaillée blanche posée sur le zinc
def _pilule(m): o = np.zeros((CH, CW), np.uint8); r = (BY1 - BY0) // 2 - m; [cv2.circle(o, (x, (BY0 + BY1) // 2), r, 255, -1, cv2.LINE_AA) for x in (BX0 + m + r, BX1 - m - r)]; o[BY0 + m:BY1 - m, BX0 + m + r:BX1 - m - r] = 255; return cv2.GaussianBlur(o.astype(np.float32) / 255, (0, 0), .8)
_p, _q = _pilule(0), _pilule(5); _o = cv2.GaussianBlur(cv2.warpAffine(_p, np.float32([[1, 0, 8], [0, 1, 9]]), (CW, CH)), (0, 0), 4); _y = np.clip((np.arange(CH, dtype=np.float32) - BY0) / (BY1 - BY0), 0, 1)[:, None]; _e = _p - _q
for b, c, f in zip(E_['nu'], (np.float32([.92, .93, .90]) * .66, np.float32([.55, .60, .70]) * .95), (.9, .35)):
    b *= (1 - f * _o * (1 - _p))[..., None]; b[:] = b * (1 - _p[..., None]) + c * (_p * (1.05 - .13 * _y) + _e * (.45 - 1.25 * _y))[..., None]
    for n, x in (('cadenas', BX0 + 40), ('recharge', BX1 - 96)): i_ = png(n); h_, w_ = i_.shape; y = (BY0 + BY1) // 2 - h_ // 2; b[y:y + h_, x:x + w_] *= 1 - .80 * i_[..., None]
# ---------- ardoises seules, découpées ----------
def rect(a, m=0): return max(0, a['x0'] + OX - m), a['y0'] + OY - m, min(CW, a['x1'] + OX + m), min(CH, a['y1'] + OY + m)
def morceau(a):
    S = E_[f"r{a['r']}"]; x0, x1 = max(0, int(a['x0'] + OX)), min(CW, int(a['x1'] + OX)); y1 = min(CH, a['y1'] + OY + 14); y0 = max(0, int(a['y1'] + OY - 1.74 * (a['y1'] - a['y0'])) - 8); q = [s[y0:y1, x0:x1].copy() for s in S]
    return q, q[0][..., 3], x0, y0
def pose(B, ns, E=None):   # l'ardoise se pose : son ombre portée sur la rangée d'en dessous et sur les liteaux, puis elle
    m = np.zeros((CH, CW), np.float32)
    for n in ns: _, al, x, y = PIE[n]; m[y:y + al.shape[0], x:x + al.shape[1]] = np.maximum(m[y:y + al.shape[0], x:x + al.shape[1]], np.clip(al, 0, 1))
    S = (E or E_)[f'r{ns[0][0]}']; al = np.clip(S[0][..., 3], 0, 1); o = np.zeros_like(m)
    for e in (4., 9., 15.): o = np.maximum(o, cv2.warpAffine(m, np.float32([[1, 0, 1.55 * e], [0, 1, 1.30 * e]]), (CW, CH)))
    o = (cv2.GaussianBlur(o, (0, 0), 1.) * (1 - al))[..., None]; c = (cv2.GaussianBlur(m, (0, 0), 9) * (1 - al))[..., None]; m = m[..., None]
    return [(b * (1 - f * o) * (1 - g * c)) * (1 - m) + s[..., :3] * m for b, s, f, g in zip(B, S, (.95, .25), (0., .55))]
def sous(S):   # le zinc recouvre le haut des ardoises, et y laisse son ombre
    y = np.arange(60, dtype=np.float32)[:, None, None]
    for b, n, f in zip(S, E_['nu'], (.92, .5)): b[:ZB] = n[:ZB]; b[ZB:ZB + 60] *= 1 - f * np.clip(1.25 - y / 20, 0, 1)
    return S
PIE = {n: morceau(a) for n, a in CE.items() if a['r'] < 5}; LISSE = E_['nu']
for k in (4, 3, 2, 1, 0): LISSE = pose(LISSE, [n for n in PIE if n[0] == str(k)])
LISSE = sous(LISSE)   # le toit fini, sans craie : c'est lui qui porte la page
E_B = {k: [s.copy() for s in E_[k]] for k in ('r4', 'r3')}; PIEB = {n: morceau(a) for n, a in CE.items() if a['r'] in (3, 4)}; ZT = []   # les mêmes, sans craie
for i, n in enumerate(CASES):
    a = CE[n]; g, d = max(a['x0'], 0) + 36, min(a['x1'], 930); m = png(f'l{i}'); m = red(m, min(1., (d - g - 14) / m.shape[1])); x = OX + g + (d - g - 14 - m.shape[1]) * .38; y = OY + a['y0'] + (a['y1'] - a['y0'] - m.shape[0]) * (.90 if n[0] == '2' else .52)
    M_ = cv2.warpAffine(m, cv2.getRotationMatrix2D((m.shape[1] / 2, m.shape[0] / 2), [1.2, -1.0, .8, 1.4, -1.2, .7][i], 1), m.shape[::-1])
    craie(E_[f'r{n[0]}'], M_, x, y); ZT.append((int(x) - 30, int(y) - 20, int(x) + m.shape[1] + 30, int(y) + m.shape[0] + 20))
PIE = {n: morceau(a) for n, a in CE.items() if a['r'] < 5}
ORD = [['40'], ['41', '42'], ['30'], ['31', '32'], ['20'], ['21', '22']]; FIX = [E_['nu']]
for g in ORD: FIX.append(pose(FIX[-1], g))
FIXB = [E_['nu']]
for g in ORD: FIXB.append(pose(FIXB[-1], g, E_B if g[0][0] in '43' else None))
RESTE = sorted([n for n in CE if n[0] in '10'], key=lambda n: (-int(n[0]), int(n[1]))); TR = {n: T['reste'] + .036 * i for i, n in enumerate(RESTE)}
for n in RESTE: FIX.append(pose(FIX[-1], [n]))
[sous(FIX[-1 - i]) for i in range(len([n for n in RESTE if n[0] == '0']))]
E_['plein'] = FIX[-1]
TOMBE = [(T['pose'][i] + (.05 if n in COTE.values() else 0), n) for i, g in enumerate(ORD) for n in g] + [(TR[n], n) for n in RESTE]; ETAPES = [t for t in T['pose']] + [TR[n] for n in RESTE]
# ---------- l'ardoise d'écolier ----------
x0, y0, x1, y1 = P['cadre']; MG = 34; bx, by, bw, bh = OX + x0 - MG, OY + y0 - MG, x1 - x0 + 2 * MG, y1 - y0 + 2 * MG; EC = [s[by:by + bh, bx:bx + bw].copy() for s in deux('cadre')]; ECX, ECY = bx + bw / 2, by + bh / 2 + 74
_n = np.random.default_rng(8).standard_normal((bh, bw)).astype(np.float32); _t = cv2.warpAffine(cv2.GaussianBlur(_n, (0, 0), sigmaX=60, sigmaY=5), cv2.getRotationMatrix2D((bw / 2, bh / 2), 11, 1.25), (bw, bh)); _t = np.clip(_t / _t.std(), -1.5, 2.2); _n = cv2.GaussianBlur(_n, (0, 0), .8); _n /= _n.std()
for s, w_ in zip(EC, (1., .7)):   # l'ardoise d'écolier : grain mat et vieilles traces de craie effacée, à la place des marbrures
    z = s[MG + 48:bh - MG - 48, MG + 48:bw - MG - 48, :3]; l = z.mean(-1); e_ = np.median(l, 1, keepdims=True) * np.median(l, 0, keepdims=True) / np.median(l); r = np.clip(l / (e_ + 1e-5), .4, 2.5); c_ = np.median(z.reshape(-1, 3), 0); c_ = c_ / c_.mean()
    z[:] = (e_ * r ** .10 * (1 + .05 * _n[MG + 48:bh - MG - 48, MG + 48:bw - MG - 48] + .085 * w_ * _t[MG + 48:bh - MG - 48, MG + 48:bw - MG - 48]) * .86)[..., None] * (c_ * .5 + np.float32([.97, 1., 1.05]) * .5)
def milieu(m, y, s=1., rot=0.):
    m = red(m, s) if s != 1 else m; o = np.zeros((bh, bw), np.float32); xx = int((bw - m.shape[1]) / 2); o[y:y + m.shape[0], xx:xx + m.shape[1]] = m; return cv2.warpAffine(o, cv2.getRotationMatrix2D((bw / 2, bh / 2), rot, 1), (bw, bh)) if rot else o
M1 = {k: milieu(png(n), y, s, r) for k, n, y, s, r in (('a', 'e1a', 78, .93, 1.), ('b', 'e1b', 190, .98, 1.), ('h', 'e2a', 68, .84, .8), ('c', 'e1b', 132, .84, 1.2), ('d', 'e2b', 294, .74, .8), ('e', 'e3a', 72, .80, .8), ('f', 'e3b', 138, .84, 1.), ('g', 'e3c', 290, 1.08, .6))}
an = np.linspace(-2.2, -2.2 + 2 * np.pi * 1.09, 260); ry = 1 + .030 * np.sin(an * 1.7 + 1) + np.linspace(-.05, .05, 260); ROND = np.stack([bw / 2 + 330 * ry * np.cos(an), 291 + 113 * ry * np.sin(an)], -1).astype(np.float32)
def rond(u): o = np.zeros((bh, bw), np.uint8); cv2.polylines(o, [np.round(ROND[:max(2, int(260 * u))] * 16).astype(np.int32)], False, 255, 11, cv2.LINE_AA, 4); return o.astype(np.float32) / 255
XX = np.arange(bw, dtype=np.float32)[None, :]
def ecrit(k, u): m = M1[k]; c = np.nonzero(m.max(0) > .1)[0]; a, b = c[0], c[-1]; return m if u >= 1 else m * np.clip((a + (b - a + 40) * u - XX) / 22, 0, 1)
VE = {}
def ecole(face, t):
    if face == 1: k = (1, 1., 1., round(born((t - T['rond'][0]) / (T['rond'][1] - T['rond'][0])) * 40) if T['choc'] < t < T['choc2'] else 0)
    elif face == 2: k = (2, round(born((t - T['choc2'] - .05) / .34) * 24) / 24, round(born((t - T['prix']) / .34) * 24) / 24, round(born((t - T['compris']) / .40) * 24) / 24, 0)
    else: k = (3, round(born((t - T['tourne'] - .14) / max(.5, T['metier'] - T['tourne'] - .34)) * 40) / 40, round(born((t - T['metier']) / .36) * 24) / 24, round(born((t - T['metier'] - .34) / .40) * 24) / 24)
    if k not in VE:
        if len(VE) > 6: VE.pop(next(iter(VE)))
        S = [s.copy() for s in EC]; q = [('a', 1.), ('b', 1.)] if face == 1 else [('h', k[1]), ('c', k[2]), ('d', k[3])] if face == 2 else [('e', k[1]), ('f', k[2]), ('g', k[3])]; m = np.zeros((bh, bw), np.float32)
        for n, u in q:
            if u > 0: m = np.maximum(m, ecrit(n, u))
        if face == 1 and k[3]: craie(S, rond(k[3] / 40), 0, 0, (.98, .80, .28), 1.2)
        craie(S, m, 0, 0); VE[k] = S
    return VE[k]
# ---------- géométrie : la caméra est à 5 m, 1 000 pixels par mètre ----------
def homo(w, h, cx, cy, z, th=0., rz=0., ax=None):   # image w×h dont le centre est posé en (cx, cy) à la hauteur z, tournée autour de son axe horizontal
    p = np.float32([[0, 0], [w, 0], [w, h], [0, h]]); q = []
    for a, b in p - [w / 2, h / 2]: a, b = a * np.cos(rz) - b * np.sin(rz), a * np.sin(rz) + b * np.cos(rz); Z = z + b * np.sin(th); f = D / (D - Z); q.append([CX + (cx + a - CX) * f, CY + (cy + b * np.cos(th) - CY) * f])
    return p, np.float32(q)
def colle(B, S, al, p, q, ks=1., kc=1.):
    x, y, X, Y = max(0, int(q[:, 0].min()) - 2), max(0, int(q[:, 1].min()) - 2), min(CW, int(q[:, 0].max()) + 3), min(CH, int(q[:, 1].max()) + 3)
    if X - x < 2 or Y - y < 2: return
    A = cv2.getPerspectiveTransform(p, q - np.float32([x, y])); w = lambda s: cv2.warpPerspective(s, A, (X - x, Y - y), flags=cv2.INTER_LINEAR); a = np.clip(w(al), 0, 1)[..., None]
    for b, s, k in zip(B, S, (ks, kc)): b[y:Y, x:X] = b[y:Y, x:X] * (1 - a) + w(s[..., :3] * np.clip(al, 0, 1)[..., None]) * k
OMB = np.zeros((CH // 2, CW // 2), np.float32)
def ombre(O, al, p, q, z, ep=10.):
    fo = born(1.12 - z / 520)
    if fo <= 0: return   # le soleil vient d'en haut à gauche : plus l'objet est haut, plus son ombre est loin, et floue
    for e in (4., ep * .5, ep) if ep > 12 else (ep * .6,):
        d = np.float32([1.55 * (z + e), 1.30 * (z + e)]); A = cv2.getPerspectiveTransform(p, (q + d) / 2); m = cv2.warpPerspective(np.clip(al, 0, 1), A, (CW // 2, CH // 2)); s = (z + e) * .012 + .5; np.maximum(O, (cv2.GaussianBlur(m, (0, 0), s) if s > .6 else m) * fo, out=O)
# ---------- la page ----------
PG = {}; NS = len([f for f in os.listdir(R + 'site') if f.endswith('.jpg')]) if os.path.isdir(R + 'site') else 0; YP = OY + 300
def page(t):
    x = max(0., (t - T['anime']) * IPS); x = x * 18 / 42 if x < 42 else x - 24; f = int(born(round(x), 0, NS - 1))   # l'accueil du site reste lisible 0,7 s (la pluie tombe au ralenti), puis la page défile
    
    if f not in PG:
        if len(PG) > 4: PG.pop(next(iter(PG)))
        a = cv2.cvtColor(cv2.imread(f'{R}site/{f:04d}.jpg'), cv2.COLOR_BGR2RGB).astype(np.float32) / 255; a = cv2.copyMakeBorder(envers(a), 0, CH - YP - a.shape[0], OX, CW - OX - a.shape[1], cv2.BORDER_REPLICATE); y = np.arange(a.shape[0], dtype=np.float32)[:, None, None]; PG[f] = a * (1 - .55 * np.clip(1.5 - (y - ZB + YP) / 16, 0, 1))
    return PG[f]
_l = LISSE[0][YP:].mean(-1); REL = np.clip(_l / (cv2.GaussianBlur(_l, (0, 0), 26) + 1e-4), .12, 1.5)[..., None]
def cou(p): return [p * .80 / KS, p * .20 / KC]
TUI = list(CE.values()); C5 = CE['21']; dist = lambda a, b=C5: np.hypot((a['x0'] + a['x1'] - b['x0'] - b['x1']) / 2, (a['y0'] + a['y1'] - b['y0'] - b['y1']) / 2)
DV = {a['n']: .30 * dist(a) / 1200 for a in TUI}; DG = {a['n']: .19 * (1 - a['y1'] / 1980) + .06 * rnd.random() for a in TUI}; AG = {a['n']: rnd.uniform(-.5, .5) for a in TUI}
# ---------- l'adresse, lettre à lettre dans la barre ----------
def lettres(n):
    m = png(n); c = m.max(0) > .08; b = np.nonzero(np.diff(np.r_[0, c.astype(int), 0]))[0].reshape(-1, 2); return m, b
ZI = {n: lettres(n) for n in ('zinc', 'z1', 'z3', 'arza')}; NM = ('z1', 'z3'); NT = 8   # « ton-nom- » reste, le métier change
def zinc(B, t):
    K_ = T['metiers']; i_ = sum(t >= x for x in K_)
    if i_ == 0: n, u, v = 'zinc', 99, max(NT - 1, (K_[0] - t) / .010 + NT - 1)
    elif i_ < 3: n, u, v = NM[i_ - 1], NT - 1 + (t - K_[i_ - 1]) / .022, (K_[i_] - t) / .010 + (NT - 1 if i_ < 2 else 0)
    elif t < T['barre'][0]: n, u, v = 'arza', (t - K_[2]) / .040, (T['barre'][0] - .02 - t) / .012
    else: n, u, v = 'zinc', (t - T['barre'][0]) / T['barre'][1], 99
    m, b = ZI[n]; o = np.zeros_like(m)
    for i in range(max(0, min(len(b), int(u) + 1, int(v) + 1))): o[:, b[i][0]:b[i][1]] = m[:, b[i][0]:b[i][1]]
    x, y = OX + 136, int((BY0 + BY1) / 2 - o.shape[0] / 2 + 5); h, w = o.shape; q = o[..., None]
    for b_ in B: b_[y:y + h, x:x + w] = b_[y:y + h, x:x + w] * (1 - .94 * q) + q * np.float32([.004, .007, .012])
    r = (t - T['point']) / .42
    if n == 'zinc' and 0 < r < 1: g = np.exp(-((np.arange(CW) - (60 + 900 * r)) / 46) ** 2)[None, :, None].astype(np.float32); B[0][BY0:BY1] += g * .5 * B[1][BY0:BY1]
# ---------- poussière ----------
def poudre(B, t, t0, x, y, w, h, n, coul, g=1., gr=0):
    u = (t - t0) / .55
    if not 0 <= u < 1: return
    r = np.random.default_rng(int(t0 * 1000) + gr); a = r.uniform(0, 2 * np.pi, n); s = r.uniform(.3, 1, n); k = 1 - (1 - u) ** 2.4; px = x + np.cos(a) * (w / 2 + 130 * s * k); py = y + np.sin(a) * (h / 2 + 100 * s * k) + 40 * u * u; o = np.zeros((CH // 2, CW // 2), np.float32)
    for i in range(n): cv2.circle(o, (int(px[i] * 8), int(py[i] * 8)), int(r.uniform(10, 34)), float(r.uniform(.25, .9)), -1, cv2.LINE_AA, 4)
    f = cv2.GaussianBlur(o, (0, 0), .7) * .9 + cv2.GaussianBlur(o, (0, 0), 16) * 2.2; f = np.clip(cv2.resize(f, (CW, CH)) * (1 - u) ** 1.5 * .55 * g, 0, .8)[..., None]; B[0] += (np.float32(coul) * .55 - B[0]) * f; B[1] += (np.float32(coul) * .6 - B[1]) * f
CH_ = [(T['choc'], 13.)] + [(t, 5.5) for t in T['pose']] + [(TR[n], 2.6) for n in RESTE] + [(T['choc2'], 12.), (T['tourne'] + .34, 6.), (T['toque'] + .13, 4.), (T['toque'] + .30, 3.)]
def scene(t):
    w = t - T['fin'] if t >= T['glisse'] else t; k = sum(t >= x for x in ETAPES); O = np.zeros((CH // 2, CW // 2), np.float32); V = []; tuiles = []
    if t < T['vague'] and k < 7 and t < T['ecrit'][3] + .40:
        B = [b.copy() for b in FIXB[k]]
        for (x, y, X, Y), t0 in zip(ZT, T['ecrit']):   # la craie passe de gauche à droite
            u = (t - t0) / .34
            if u > 0: x = max(0, x); w_ = np.clip((x + (X - x + 40) * u - np.arange(x, X)) / 22, 0, 1)[None, :, None]; [b.__setitem__((slice(y, Y), slice(x, X)), b[y:Y, x:X] * (1 - w_) + c[y:Y, x:X] * w_) for b, c in zip(B, FIX[k])]
    elif t < T['vague']: B = [b.copy() for b in FIX[k]]
    elif t < T['net']:
        B = [b.copy() for b in E_['plein']]; p = page(t); sl = [c * REL for c in cou(p)]; u_ = dou((t - T['net'] + .24) / .24); sl = [a * (1 - u_) + b * u_ for a, b in zip(sl, cou(p))]
        for a in TUI:
            x, y, X, Y = [int(z) for z in rect(a)]; y = max(y, YP); u = (t - T['vague'] - DV[a['n']]) / .28
            if u <= 0: continue
            for b, s, n in zip(B, sl, E_['nu']): b[y:Y, x:X] = s[y - YP:Y - YP, x:X] if u >= 1 else n[y:Y, x:X] * .5
            if u < 1: av = u < .5; th = np.pi * dou(u); tuiles.append(([s[y:Y, x:X] for s in E_['plein']] if av else [s[y - YP:Y - YP, x:X] for s in sl], (x + X) / 2, (y + Y) / 2, 190 * 4 * u * (1 - u), th if av else th - np.pi, 0., 1.))
    elif t < T['glisse']: B = [b.copy() for b in E_['plein']]; [b.__setitem__(slice(YP, None), c) for b, c in zip(B, cou(page(t)))]
    else:
        B = [b.copy() for b in E_['nu']]; u_ = dou((t - T['glisse']) / .10); p = page(t); sl = [c * (1 - u_ + u_ * REL) for c in cou(p)]
        for a in sorted(TUI, key=lambda a: a['r']):
            x, y, X, Y = [int(z) for z in rect(a)]; y = max(y, YP); u = t - T['glisse'] - .06 - DG[a['n']]; s = [s[y - YP:Y - YP, x:X] for s in sl]
            if u <= 0:
                for b, c in zip(B, s): b[y:Y, x:X] = c
            else:
                dy = 5200 * u * u + 300 * u
                if y + dy < CH + 80: tuiles.append((s, (x + X) / 2 + 60 * AG[a['n']] * u * 8, (y + Y) / 2 + dy, 60 + 260 * u, -.5 * born(u * 4), AG[a['n']] * u * 3.4, 1.))
    if t >= T['vague']:
        for b, n in zip(B, E_['nu']): b[:ZB] = n[:ZB]
    zinc(B, t); ZC = [b[:ZB].copy() for b in B]
    for tl, n in TOMBE:   # les ardoises qui tombent
        df = .20 if tl < T['reste'] else .16; u = (t - tl + df) / df
        if 0 < u < 1: q, al, x, y = PIEB[n] if n[0] in '43' else PIE[n]; g = 1 - u ** 1.7; s = 1 if int(n[1]) else -1; V.append((q, al, x + al.shape[1] / 2 + s * 170 * g, y + al.shape[0] / 2 + 330 * g, 1000 * g, -.55 * g, .20 * s * g, 10.))
    for q, cx, cy, z, th, rz, _ in tuiles: V.append((q, np.ones(q[0].shape[:2], np.float32), cx, cy, z, th, rz, 8.))
    # l'ardoise d'écolier
    z = th = rz = dx = dy = 0.; face = 1; la = True
    if t >= T['saute']: a = t - T['fin']; u = (a + .42) / .52; z = 620 * 4 * u * (1 - u); q_ = dou((a + .42) / .38); th = np.pi * q_; face = 1 if q_ >= .5 else 3; th = th - np.pi if q_ >= .5 else th; rz = .05 * np.sin(np.pi * u)
    elif t < T['choc']: u = (t + .42) / .52; z = 620 * 4 * u * (1 - u); rz = .05 * np.sin(np.pi * u)
    elif t < T['leve']:
        for a, A in ((T['toque'], 74.), (T['toque'] + .17, 46.)):
            u = (t - a) / .13
            if 0 < u < 1: z = A * 4 * u * (1 - u); th = .16 * A / 74 * np.sin(np.pi * u)
        r = t - T['choc']; rz = .012 * np.exp(-r * 16) * np.sin(r * 60)
    elif t < T['choc2']:
        u = (t - T['leve']) / .36; v = (T['choc2'] - t) / .24
        if u < 1: z = 2600 * u ** 1.6; dy = -900 * u ** 1.7; rz = -.35 * u; th = -.5 * dou(u * 2)
        elif v < 1: z = 1500 * v ** 1.3; dy = -420 * v; rz = .22 * v; th = .4 * v; face = 2
        else: la = False
    elif t < T['tourne'] + .17: face = 2
    else: face = 3
    if T['choc2'] <= t: 
        r = t - T['choc2']; rz += .012 * np.exp(-r * 16) * np.sin(r * 60); u = (t - T['tourne']) / .34
        if 0 < u < 1: z = 430 * 4 * u * (1 - u); th = np.pi * dou(u); th = th - np.pi if u >= .5 else th; face = 3 if u >= .5 else 2
    if la: V.append((ecole(face, t), EC[0][..., 3], ECX + dx, ECY + dy, z, th, rz, 41.))
    G = [(v, homo(v[0][0].shape[1], v[0][0].shape[0], v[2], v[3], v[4], v[5], v[6])) for v in sorted(V, key=lambda v: v[4] + (9e3 if v[7] > 20 else 0))]
    for v, (p_, q_) in G: ombre(O, v[1], p_, q_, v[4], v[7])
    if G: o = cv2.resize(O, (CW, CH))[..., None]; B[0] *= 1 - (.94 if t < T['vague'] or t > T['glisse'] else .58) * o; B[1] *= 1 - .30 * o
    def zinc_dessus():   # l'ardoise d'écolier passe devant le zinc, les autres dessous
        for b, z_, f_ in zip(B, ZC, (.94, .30)): b[:ZB] = z_ * (1 - f_ * (o[:ZB] if G else 0))
    for v, (p_, q_) in G:
        if v[7] > 20: zinc_dessus()
        k_ = born(np.cos(v[5]) - 1.3 * np.sin(v[5]), .05, 2.); colle(B, v[0], v[1], p_, q_, k_, .8 + .2 * np.cos(v[5]))
    if not la: zinc_dessus()
    poudre(B, t, T['choc'], ECX, ECY, 800, 380, 46, (.85, .86, .82), 1.); poudre(B, t, T['choc2'], ECX, ECY, 800, 380, 46, (.85, .86, .82), 1.)
    for i, t0 in enumerate(T['pose']): q, al, x, y = PIE[CASES[i]]; poudre(B, t, t0, x + al.shape[1] / 2, y + al.shape[0] * .72, 380, 210, 22, (.42, .44, .47), .8, i)
    return B[0] * KS + B[1] * KC
from scipy.interpolate import PchipInterpolator
ZO = PchipInterpolator(*zip((0, 1.004), (T['toque'], 1.012), (T['ecrit'][0] - .15, 1.012), (T['reste'], 1.050), (T['vague'] + .10, 1.006), (T['net'], 1.0), (T['choc2'] - .1, 1.022), (T['choc2'] + .05, 1.0), (T['compris'] + .3, 1.028), (T['tourne'] + .3, 1.006), (T['glisse'], 1.046), (T['glisse'] + .45, 1.010), (T['fin'], 1.004)))
MOTS = T['ecrit'] + [T['prix'], T['compris'], *T['metiers']]
def vite(t):
    e = [(T['choc'] - .7, T['choc']), (T['leve'], T['leve'] + .38), (T['choc2'] - .26, T['choc2']), (T['tourne'], T['tourne'] + .34), (T['vague'], T['net'] - .02), (T['glisse'] + .05, T['fin']), (T['toque'], T['toque'] + .3)] + [(x, x + .3) for x in T['metiers']] + [(a - .21, a) for a, _ in TOMBE]; return any(a - .02 < t < b for a, b in e)
DEM = cv2.imread(ICI + '/public/t-demo.png', -1).astype(np.float32) / 255
def image(f):
    t = f / IPS; n = 6 if vite(t) else 1; S = sum(scene(min(t + k / n * .55 / IPS, T['fin'] - 1e-4)) for k in range(n)) / n
    x = y = a = 0.
    for t0, A in CH_:
        r = t - t0
        if 0 <= r < .5: e = A * np.exp(-r * 13); x += e * np.sin(r * 88 + t0 * 7) * .6; y += e * np.cos(r * 74); a += e * .012 * np.sin(r * 61)
    z = float(ZO(t)) + sum(.010 * np.exp(-(t - q_) * 8) * min(1, (t - q_) / .04) for q_ in MOTS if 0 <= t - q_ < .7); M = cv2.getRotationMatrix2D((CX - 330, CY - 160), a, z); M[0, 2] += x - OX; M[1, 2] += y - OY; I = courbe(cv2.warpAffine(S, M, (L, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT))
    b = cv2.GaussianBlur(cv2.resize(np.maximum(I - .82, 0), None, fx=.25, fy=.25), (0, 0), 9); I = I + .22 * cv2.resize(b, (L, H)); I = I + .22 * (I - cv2.GaussianBlur(I, (0, 0), 1.1))
    if T['net'] < t < T['glisse']: k = dou((t - T['net']) / .2) * dou((T['glisse'] - t) / .1); h, w = DEM.shape[:2]; q = DEM[..., 3:] * k; I[1396:1396 + h, 62:62 + w] = I[1396:1396 + h, 62:62 + w] * (1 - q) + DEM[..., [2, 1, 0]] * q
    g = np.random.default_rng(f % 997).normal(0, .0085, (H // 2, L // 2)).astype(np.float32); return I + cv2.resize(g, (L, H))[..., None]
if __name__ == '__main__':
    d, q = sys.argv[1], sys.argv[2]; os.makedirs(d, exist_ok=True); F = range(*[int(x) for x in q.split(':')]) if ':' in q else [round(float(x) * IPS) for x in q.split(',')]
    for f in F:
        p = f'{d}/{f:04d}.jpg'
        if f >= N or (os.path.exists(p) and ':' in q): continue
        cv2.imwrite(p, cv2.cvtColor((np.clip(image(f), 0, 1) * 255 + .5).astype(np.uint8), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 97]); print(f, flush=True)
