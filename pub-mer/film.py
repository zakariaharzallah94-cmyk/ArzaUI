"""Montage image par image de « Ça, c'est pas la mer » : un seul plongeon, le rond d'un site ouvre le site suivant.
film.py <sortie.mp4|dossier> <de:à[:pas] | t1,t2…> ; 1080×1920, 60 i/s. Pages filmées : filmer.sh, film-mer.cjs ; décor de fin : scene3d/fin.py ; temps : temps.py"""
import json, os, subprocess, sys
import cv2, numpy as np, OpenEXR
from PIL import Image, ImageDraw, ImageFont
cv2.setNumThreads(1); ICI = os.path.dirname(os.path.abspath(__file__)); R = '/home/user/pub3d/mer/'; L, H, IPS, BAR = 1080, 1920, 60, 236
T = json.load(open(ICI + '/temps.json')); V = T['voix']; TR = T['T']; POL = R + 'polices/'
born = lambda x, a=0., b=1.: min(b, max(a, x)); dou = lambda x: (lambda u: u * u * (3 - 2 * u))(born(x)); sort = lambda x: 1 - (1 - born(x)) ** 3; ent = lambda x: born(x) ** 3
def ress(x, f=1.5, a=8.): return 0. if x <= 0 else 1 - np.exp(-a * x) * np.cos(f * 6.283 * x)
YY, XX = np.mgrid[0:H, 0:L].astype(np.float32)

# ---------- les pages ----------
SITES = ['renfort', 'bains', 'elec', 'choco', 'tierce', 'boxe', 'lagrive', 'fin']; FCACHE = {}; DOS = {'renfort': 'renfort5', 'choco': '../seq2/choco', 'lagrive': '../seq2/lagrive'}
def jpg(s, f):
    k = (s, f)
    if k not in FCACHE:
        while len(FCACHE) > 24: FCACHE.pop(next(iter(FCACHE)))
        FCACHE[k] = cv2.imread(f'{R}seq/{DOS.get(s, s)}/{f:04d}.jpg')
    return FCACHE[k]
def image_n(s, t):   # l'image filmée à montrer au temps t
    a = TR[SITES.index(s) - 1][0] if s != 'renfort' else 0; f = 60 * (t - a)
    if s == 'renfort': return int(born(f, 0, 121))
    if s == 'bains': return int(born(f, 0, 161))
    if s == 'elec': return int(born(f, 0, 167))
    if s == 'choco': return int(born(6 * born((t - a) / (T['plonge'] - a)) + max(0, t - T['plonge']) * 134, 0, 249))
    if s == 'tierce': return int(born(f * T['vite'], 0, 129))
    if s == 'boxe': return int(born(f, 0, 141))
    return int(born(6 + (t - T['allume']) * 112 if t > T['allume'] else 6 - (T['allume'] - t) * 8, 0, 166))
def page(s, t):
    if s == 'fin': return fin(t)
    n = image_n(s, t); zb = .06 * dou((t - T['brille'] - .05) / 1.1) if s == 'lagrive' else 0; k = ('p', s, n, round(zb, 4))
    if k in FCACHE: return FCACHE[k]
    P = jpg(s, n); I = np.empty((H, L, 3), np.uint8); y = BAR
    c = P[2:5, 6:60].mean((0, 1)); I[:max(0, y)] = c.astype(np.uint8); h = min(H - y, P.shape[0]); I[y:y + h] = P[:h]
    if y + h < H: I[y + h:] = P[-1:]
    while len(FCACHE) > 24: FCACHE.pop(next(iter(FCACHE)))
    if s == 'lagrive':   # le plafond de néons continue derrière la barre, dans l'ombre ; la voiture s'approche tout doucement
        I[:y] = cv2.copyMakeBorder(P[:52], y, 0, 0, 0, cv2.BORDER_REFLECT)[:y] * np.linspace(.10, .55, y, dtype=np.float32)[:, None, None]
        if zb: I = cv2.warpAffine(I, np.float32([[1 + zb, 0, -540 * zb], [0, 1 + zb, -1010 * zb]]), (L, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    FCACHE[k] = I; return I

# ---------- le décor de fin : une image par circuit de lumière ----------
CIRC = {}
def exr(n):
    if n not in CIRC: a = list(OpenEXR.File(f'{R}fin/{n}.exr').channels().values())[0].pixels[..., 2::-1].astype(np.float32); CIRC[n] = np.nan_to_num(np.ascontiguousarray(a))
    return CIRC[n]
def neon(x):   # l'allumage d'un tube : deux ratés, puis plein
    return 0. if x <= 0 else .9 if x < .03 else .08 if x < .075 else .7 if x < .11 else .25 if x < .14 else 1 + .35 * np.exp(-(x - .14) * 9)
def courbe(x): x = np.maximum(x, 0); x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); return np.power(np.clip(x, 0, 1), 1 / 2.2)
FIN = {}
def fin(t):
    k = round(t * 240)
    if k in FIN: return FIN[k]
    g = dict(fond=.42 * born(neon(t - TR[6][0] - .12)), milieu=.50 * neon(t - T['milieu']), avant=.62 * neon(t - T['prix']), face=1.0 * neon(t - T['prix'] - .05), mot=1.0 * neon(t - T['mot'])); S = 0
    for n, p in g.items():
        if p > 0 and os.path.exists(f'{R}fin/{n}.exr'): S = S + exr(n) * np.float32(p)
    if isinstance(S, int): S = np.zeros((2112, 1188, 3), np.float32)
    z = 1.0 + .045 * dou((t - TR[6][0]) / 5.0); w = S.shape[1]; e = L / w * .955 * z; I = cv2.warpAffine(S, np.float32([[e, 0, 514 - e * w / 2], [0, e, 1130 - e * S.shape[0] * .605]]), (L, H), flags=cv2.INTER_AREA if e < 1 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    p = cv2.resize(I, (L // 4, H // 4), interpolation=cv2.INTER_AREA); b = np.minimum(np.maximum(p - .7, 0), 6); b = cv2.GaussianBlur(b, (0, 0), 4) * .10 + cv2.GaussianBlur(b, (0, 0), 20) * .13 + cv2.GaussianBlur(b, (0, 0), 60) * .07; I = I + cv2.resize(b, (L, H))
    nuit = 1 - min(1., neon(t - T['prix'])); I = I * (1 - nuit * NOIR)
    I = (courbe(I * VIG) * 255).astype(np.uint8); FIN.clear() if len(FIN) > 3 else None; FIN[k] = I; return I
VIG = (1 - .30 * np.clip(np.hypot((XX - L / 2) / 900, (YY - 1000) / 1250), 0, 1.4) ** 2.4)[..., None]

NOIR = np.clip((YY - 800) / 190, 0, 1).astype(np.float32)[..., None] * .985   # avant le prix, tout ce qui est sous le plafond reste dans le noir

# ---------- les passages ----------
# A : centre du rond de départ (écran), r0 : son rayon, F : l'endroit de la page suivante où l'on arrive
PA = [dict(A=(540, 1196), r0=200, F=(540, 1010)), dict(A=(873, 668), r0=117, F=(540, 960)), dict(A=(180, 346), r0=23, F=(540, 880)), dict(A=(575, 1103), r0=46, F=(528, 1352)), dict(A=(471, 1160), r0=40, F=(620, 960)), dict(A=(905, 905), r0=1, F=(540, 1000)), dict(A=(540, 1010), r0=16, F=(540, 1060)), dict(A=(136, 0), r0=30, F=(540, 1040))]
def rayon_plein(F): return max(np.hypot(F[0] - x, F[1] - y) for x in (0, L) for y in (0, H)) + 30
def allure(u): u = born(u); return u * u * u * (u * (6 * u - 15) + 10) * .55 + (1 - (1 - u) ** 2.2) * .45 * dou(u * 1.6) if u < 1 else 1.
def etat(i, t):   # échelle dehors, rayon, centre, échelle dedans
    p = PA[i]; a, z = TR[i]; u = born((t - a) / (z - a)); e = allure(u); Rf = rayon_plein(p['F']) * 1.02; r = p['r0'] * (Rf / p['r0']) ** e; S = r / p['r0']; q = e ** 1.6
    c = (p['A'][0] + (p['F'][0] - p['A'][0]) * q, p['A'][1] + (p['F'][1] - p['A'][1]) * q); R1 = 590. if i != 7 else 235.; s = (1 + (R1 / r) ** 4) ** -.25 / (1 + (R1 / Rf) ** 4) ** -.25; return u, e, S, r, c, s
def zoom(I, s, A, c, rot=0., flou=False):   # le point A de l'image va en c, à l'échelle s
    M = cv2.getRotationMatrix2D((float(A[0]), float(A[1])), rot, s); M[0, 2] += c[0] - A[0]; M[1, 2] += c[1] - A[1]
    if s < .55:
        k = 2 if s > .27 else 4; I = cv2.resize(I, (L // k, H // k), interpolation=cv2.INTER_AREA); M[:, :2] *= k; M[:, 2] += M[:, :2] @ np.array([.5, .5]) * (1 - 1 / k)
    return cv2.warpAffine(I, M, (L, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
def hexa(c, r, rot):   # distance « hexagonale » au centre
    x, y = XX - c[0], YY - c[1]; a = np.float32(rot); xr, yr = x * np.cos(a) + y * np.sin(a), np.abs(-x * np.sin(a) + y * np.cos(a)); xr = np.abs(xr); return np.maximum(yr, xr * .8660254 + yr * .5) / .8660254
def passage(i, t):
    u, e, S, r, c, s = etat(i, t); a, z = TR[i]; X, Y_ = SITES[i], SITES[i + 1]; tx = a if i in (3, 4) else t   # la matière se fige sous le zoom
    O, N = page(X, tx if i != 3 else min(t, a + .3)), page(Y_, t); p = PA[i]; F = p['F']; d = np.hypot(XX - c[0], YY - c[1])
    if i == 3:   # le tourbillon de chocolat : le dehors tourne avec le zoom, le cadran arrive en tournant
        O = zoom(O, S ** .8, p['A'], c, -150 * e); N = zoom(N, s, F, c, 240 * (1 - e) ** 2); an = np.arctan2(YY - c[1], XX - c[0]); d = d * (1 + .30 * (1 - e) * ((an / 6.2832 + np.log(d / r + .2) * .6 + 3 * e) % 1 - .5))
    else: O = zoom(O, S, p['A'], c); N = zoom(N, s, F, c)
    O, N = O.astype(np.float32), N.astype(np.float32); dur = {0: .16, 1: .012, 2: .42, 3: .10, 4: .03, 7: .02}[i]
    m = np.clip((r - d) / (dur * r + 1.2) + .5, 0, 1)[..., None]
    if i == 0:   # le puits de lumière : on traverse la surface, liseré d'écume
        b = np.exp(-((d - r) / (.20 * r + 6)) ** 2)[..., None]; k = 1 - dou((u - .16) / .5); N = N * (1 - k) + np.float32([255, 252, 246]) * k; I = O * (1 - m) + N * m; return I + (255 - I) * b * .75 * (1 - e ** 3)
    if i == 1:   # le miroir : il reflète le site suivant, un éclat glisse sur le verre
        k = dou((u + .02) / .22); g = np.exp(-(((XX - c[0]) * .8 + (YY - c[1]) * .6 - r * (2.6 * u * 1.5 - 1.2)) / (.16 * r + 4)) ** 2)[..., None]; I = O * (1 - m * k) + N * m * k; return I + g * m * 70 * (1 - e) * np.float32([1, .98, .95])
    if i == 2:   # l'ampoule : la lumière déborde, puis on voit au travers
        w = np.float32([120, 205, 255]); h = np.exp(-(d / (1.35 * r + 10)) ** 1.6)[..., None]; k = 1 - dou((u - .42) / .5); N = N * (1 - k) + np.float32([190, 236, 255]) * k; I = O * (1 - m) + N * m; return I + (w * 1.05 - I) * np.clip(h * 1.15 * (1 - dou((u - .48) / .5)), 0, 1)
    if i == 4:   # le rubis : une loupe rouge, facettes, puis la page
        r2 = r * dou((u - .16) / .62) ** 1.4 * 1.05; an = np.arctan2(YY - c[1], XX - c[0]) + 1.2 * e; rr = d / r; fz = np.round(an / .3927 + .5 * (rr > .62)); fa = (.74 + .10 * np.cos(fz * 2.4 + 1) + .30 * np.exp(-((rr - .62) / .035) ** 2) + .55 * np.exp(-((rr - .84) / .10) ** 2) * np.clip(np.cos(an - .8), 0, 1) ** 6 - .30 * np.exp(-((rr - 1) / .10) ** 2))[..., None].astype(np.float32); ru = np.float32([38, 14, 205]) * fa; w = np.clip((r2 - d) / (.05 * r2 + 1.5) + .5, 0, 1)[..., None]; N = N * w + ru * (1 - w); I = O * (1 - m) + N * m; return I + (np.exp(-((d - r) / (.035 * r + 2)) ** 2) * 60 * (1 - e) + np.exp(-((d - r2) / (.03 * r2 + 2)) ** 2) * 120 * (r2 > 6) * (1 - e ** 4))[..., None] * np.float32([.8, .8, 1])
    b = np.exp(-((d - r) / (.09 * r + 3)) ** 2)[..., None]; I = O * (1 - m) + N * m; return I * (1 - .55 * b * (1 - e ** 4))   # i == 3 : l'ombre du creux
def neon_hexa(t):   # l'atelier : trois cadres de néon qui s'ouvrent l'un dans l'autre, le dernier donne sur le décor
    a, z = TR[6]; u = born((t - a) / (z - a)); O, N = page('lagrive', a), page('fin', t); c = (540, 1010 + 50 * dou(u)); e = allure(u); O = zoom(O, 1 + .55 * e, PA[6]['A'], c).astype(np.float32); I = O; lu = np.zeros((H, L), np.float32)
    for j, (dl, noir) in enumerate(((0., .86), (.16, .93), (.32, 1.))):
        v = allure(born((u - dl) / (1 - dl)));
        if v <= 0: continue
        r = 14 * (1500 / 14) ** v; h = hexa(c, r, .5 - 1.1 * v + j * .35); m = np.clip((r - h) / 2 + .5, 0, 1)[..., None]
        if j == 2: Z = zoom(N, .62 + .38 * dou(v), PA[6]['F'], c).astype(np.float32)
        else: Z = O * (.42 - .18 * j)
        I = I * (1 - m) + Z * m; w = 3 + .011 * r; lu = np.maximum(lu, 4.2 * np.clip((w - np.abs(h - r)) / 3 + .5, 0, 1)) + (.55 * np.exp(-np.abs(h - r) / (4 * w)) + .20 * np.exp(-np.abs(h - r) / (18 * w))) * (1 - v ** 6)
    return I + 255 * lu[..., None] * np.float32([1, .99, .97])
# le coup de poing : la page se fend puis vole en éclats
rnd = np.random.default_rng(11); IMP = (905., 905.)
def eclats():
    P = []; ns = 15; an = np.sort((np.arange(ns) + rnd.uniform(-.28, .28, ns)) * 6.2832 / ns); ra = [0, 78, 190, 350, 560, 830, 1180, 1750]
    j = [[r * (1 + rnd.uniform(-.10, .10)) for _ in range(ns)] for r in ra]
    for q in range(len(ra) - 1):
        for k in range(ns):
            b = (k + 1) % ns; pt = lambda r, k: (IMP[0] + r * np.cos(an[k]), IMP[1] + r * np.sin(an[k])); Q = [pt(j[q][k], k), pt(j[q + 1][k], k), pt(j[q + 1][b], b), pt(j[q][b], b)] if q else [IMP, pt(j[1][k], k), pt(j[1][b], b)]
            L_ = [[Q[0], Q[1], Q[2]], [Q[0], Q[2], Q[3]]] if q and rnd.random() < .7 else [Q]
            for z in L_:
                z = np.float32(z); g = z.mean(0)
                if -260 < g[0] < L + 260 and -260 < g[1] < H + 260: P.append(dict(p=z, g=g, r=np.hypot(*(g - IMP)), v=rnd.uniform(.75, 1.35), w=rnd.uniform(-1, 1), i=rnd.uniform(-1, 1), z=rnd.uniform(.4, 1.6)))
    return sorted(P, key=lambda e: e['z'])
EC = eclats()
def fissures(I, t):   # les fentes gagnent la page à chaque coup
    n = sum(t >= c + .012 for c in T['coups'])
    if not n: return I
    por = [0, 150, 400, 2200][n]; m = np.zeros((H, L), np.uint8); o = np.zeros((H, L), np.uint8)
    for e in EC:
        if e['r'] < por:
            q = (e['p'] * 16).astype(np.int32); cv2.polylines(m, [q], True, 235 if e['i'] > 0 else 120, 1 + (e['r'] < 200), cv2.LINE_AA, 4); cv2.polylines(o, [q + 32], True, 130, 2, cv2.LINE_AA, 4)
    I = I.astype(np.float32); I *= 1 - o[..., None].astype(np.float32) / 255 * .8; m = m[..., None].astype(np.float32) / 255; return I + (255 - I) * m * .9
def coup(t):   # derrière les éclats, l'atelier éteint
    x = t - T['coups'][2]; O = GANTE(page('boxe', T['coups'][2]), T['coups'][2]).astype(np.uint8); s = 1.10 - .10 * sort(x / .5); I = zoom(page('lagrive', t), s, (540, 960), (540, 960)).astype(np.float32); d0 = np.clip(1 - x / .45, 0, 1); I *= 1 - .35 * d0
    for e in EC:
        dt = max(0, x - e['r'] / 5200); g = e['g']; di = (g - IMP) / (e['r'] + 40); k = 1 - np.exp(-3.2 * dt); dep = di * 1500 * e['v'] * k + np.float32([0, 2600 * dt * dt + 60 * dt]); sc = 1 + 1.5 * e['z'] * k * e['v']; ro = e['w'] * 210 * dt; in_ = np.cos(min(1.45, abs(e['i']) * 5.2 * dt)); a = np.deg2rad(ro)
        M = np.float32([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]) @ np.float32([[in_ if e['w'] > 0 else 1, 0], [0, 1 if e['w'] > 0 else in_]]) * sc; tr = g + dep - M @ g; q = (e['p'] @ M.T + tr); x0, y0 = np.floor(q.min(0)).astype(int) - 2; x1, y1 = np.ceil(q.max(0)).astype(int) + 3; x0, y0, x1, y1 = max(0, x0), max(0, y0), min(L, x1), min(H, y1)
        if x1 - x0 < 2 or y1 - y0 < 2: continue
        A = np.hstack([M, (tr - [x0, y0])[:, None]]).astype(np.float32); w, h = int(x1 - x0), int(y1 - y0); W = cv2.warpAffine(O, A, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32); m = np.zeros((h, w), np.uint8); qi = ((q - [x0, y0]) * 16).astype(np.int32); cv2.fillConvexPoly(m, qi, 255, cv2.LINE_AA, 4); b = np.zeros((h, w), np.uint8); cv2.polylines(b, [qi], True, 255, max(2, int(2.2 * sc)), cv2.LINE_AA, 4)
        op = 1 - dou((dt - .42) / .16); W = W * (.62 + .38 * in_) + 26 * abs(e['w']) * k; b = b[..., None].astype(np.float32) / 255; W = W + (255 - W) * b * .72; m = m[..., None].astype(np.float32) / 255 * op; Z = I[y0:y1, x0:x1]; Z[:] = Z * (1 - m) + W * m
    return I
# le gant : cuir noir, il arrive d'en bas à gauche
def _gant():
    g = cv2.imread('/home/user/pub3d/toucher/gant-long.png', -1).astype(np.float32); g /= 65535. if g.max() > 255 else 255.; b = np.clip((g[..., 0] - g[..., 2] * 1.25) * 6, 0, 1)[..., None]; l = g[..., :3].max(2, keepdims=True); n = np.power(l, 1.35) * np.float32([.66, .60, .60]) * 1.15; g[..., :3] = g[..., :3] * (1 - b) + n * b; g = g[:, ::-1].copy(); g[..., :3] *= g[..., 3:]; k = .62; return cv2.resize(g, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), (g.shape[1] - 300.) * k, 217.5 * k
GA, GX, GY = _gant()
def gant(t):   # (x, y, rotation) du point de contact
    for i, c in enumerate(T['coups']):
        x = t - c
        if -.17 < x < (.20 if i < 2 else .30):
            k = ent(1 + x / .17) if x < 0 else 1 - .92 * sort((x - .045) / .16) if i < 2 else 1 + .35 * sort(x / .1); return 852 - 640 * (1 - k), 905 + (1 - k) * 900 + 40 * (i == 1), 14 * (1 - k) - 4
    return None
def GANTE(I, t, tf=None):
    I = fissures(I, t).astype(np.float32); Q = [gant(t + k / 9 * .6 / IPS) for k in range(9)]; Q = [q for q in Q if q]
    if not Q: return I
    A = 0
    for x, y, ro in Q: M = cv2.getRotationMatrix2D((GX, GY), ro, 1); M[0, 2] += x - GX; M[1, 2] += y - GY; A = A + cv2.warpAffine(GA, M, (L, H), flags=cv2.INTER_LINEAR)
    A = A / len(Q); o = cv2.GaussianBlur(cv2.warpAffine(A[..., 3], np.float32([[1, 0, 34], [0, 1, 46]]), (L, H)), (0, 0), 20)[..., None]; I = I * (1 - .42 * o) * (1 - A[..., 3:]) + A[..., :3] * 255; return I
def secousse(t): return sum(np.exp(-(t - c) * 17) * np.sin((t - c) * 95) * (9, 13, 26)[i] for i, c in enumerate(T['coups']) if t >= c) + np.exp(-(t - T['slam']) * 20) * np.sin((t - T['slam']) * 80) * 8 * (t >= T['slam'])

# ---------- la barre d'adresse, les étiquettes, les mots ----------
def pol(n, t): return ImageFont.truetype(POL + n + '.ttf', t)
def pilon(I, c, taille):   # vignette ronde prise dans une image
    x, y, r = c; q = cv2.resize(I[y - r:y + r, x - r:x + r], (taille, taille), interpolation=cv2.INTER_AREA); return q
def rond(q): h = q.shape[0]; yy, xx = np.mgrid[0:h, 0:h]; return np.clip(h / 2 - np.hypot(xx - h / 2 + .5, yy - h / 2 + .5) + .5, 0, 1).astype(np.float32)[..., None]
NOMS = {'renfort': ('ARZA Studio', 'on crée des sites'), 'bains': ('Cressane', 'salle de bains'), 'elec': ('Delombre', 'électricien'), 'choco': ('Vesprée', 'chocolatier'), 'tierce': ('Tierce', 'horloger'), 'boxe': ('Salle Bastide', 'boxe'), 'lagrive': ('Lagrive', 'carrossier'), 'fin': ('', '')}
FAV = {'renfort': (40, (250, 960, 190)), 'bains': (150, (300, 420, 120)), 'elec': (160, (180, 112, 34)), 'choco': (245, (575, 868, 300)), 'tierce': (20, (528, 1080, 130)), 'boxe': (60, (930, 420, 90)), 'lagrive': (152, (540, 640, 300))}; TXC, FVC = {}, {}
def LOGO(n): return cv2.resize(cv2.imread(ICI + '/../logo-profil/arza-studio-profil.png'), (n, n), interpolation=cv2.INTER_AREA).astype(np.float32)
def favicon(s):
    if s == 'renfort' and s not in FVC: FVC[s] = LOGO(60)
    if s not in FVC: f, c = FAV[s]; FVC[s] = pilon(jpg(s, f), c, 60).astype(np.float32)
    return FVC[s]
def ligne(s):   # le texte de la barre pour un site : nom gras, métier gris
    if s not in TXC:
        J = Image.new('L', (900, 100), 0); K = Image.new('L', (900, 100), 0); a, b = NOMS[s]; f, g = pol('bri800', 45), pol('bri600', 43); ImageDraw.Draw(J).text((0, 66), a, font=f, fill=255, anchor='ls'); w = f.getlength(a); ImageDraw.Draw(K).text((w + 14, 66), '·  ' + b if b else '', font=g, fill=255, anchor='ls'); TXC[s] = (np.asarray(J, np.float32) / 255, np.asarray(K, np.float32) / 255)
    return TXC[s]
def cadre_rond(w, h, r, x=0., y=0.):   # masque adouci d'un rectangle arrondi placé au sous-pixel
    X, Y_ = max(0, int(x) - 3), max(0, int(y) - 3); X1, Y1 = min(L, int(x + w) + 4), min(H, int(y + h) + 4)
    if X1 <= X or Y1 <= Y_: return None
    yy, xx = np.mgrid[Y_:Y1, X:X1].astype(np.float32) + .5; dx = np.maximum(np.abs(xx - x - w / 2) - (w / 2 - r), 0); dy = np.maximum(np.abs(yy - y - h / 2) - (h / 2 - r), 0); return (Y_, Y1, X, X1), np.clip(r - np.hypot(dx, dy) + .5, 0, 1)
def bloc(I, x, y, w, h, r, coul, a=1.):
    q = cadre_rond(w, h, r, x, y)
    if q is None: return
    (y0, y1, x0, x1), m = q; m = (m * a)[..., None]; Z = I[y0:y1, x0:x1]; Z[:] = Z * (1 - m) + np.float32(coul[::-1]) * m
def ombre(I, x, y, w, h, r, f=.22, s=22, dy=10):
    X, Y_, X1, Y1 = [int(q) for q in (max(0, x - 3 * s), max(0, y - 3 * s), min(L, x + w + 3 * s), min(H, y + h + 3 * s + dy))]; m = np.zeros((Y1 - Y_, X1 - X), np.float32); a, b, c, d = int(max(0, y + dy - Y_)), int(max(0, y + h + dy - Y_)), int(max(0, x - X)), int(max(0, x + w - X)); m[a:b, c:d] = 1; m = cv2.GaussianBlur(m, (0, 0), s)[..., None]; Z = I[Y_:Y1, X:X1]; Z *= 1 - f * m
def encre(I, m, x, y, coul, a=1.):   # masque m posé en (x, y)
    h, w = m.shape; xi, yi = int(np.floor(x)), int(np.floor(y)); m = cv2.warpAffine(m, np.float32([[1, 0, x - xi], [0, 1, y - yi]]), (w + 1, h + 1)); x0, y0, x1, y1 = max(0, xi), max(0, yi), min(L, xi + w + 1), min(H, yi + h + 1)
    if x1 <= x0 or y1 <= y0: return
    m = m[y0 - yi:y1 - yi, x0 - xi:x1 - xi, None] * a; Z = I[y0:y1, x0:x1]; Z[:] = Z * (1 - m) + np.float32(coul[::-1]) * m
def frappe(t):   # ce qui s'écrit à la fin : des métiers, vite
    x = t - T['tape'];
    if x < 0: return ''
    for mot, a in (('fleuriste', 0.), ('plombier', .60), ('garage', 1.14)):
        n = len(mot); y = x - a
        if y < 0: continue
        if a + n * .032 + .20 > x or mot == 'garage': return mot[:int(born(y / .032 + 1, 0, n))]
        if y < n * .032 + .20 + .14: return mot[:max(0, n - int((y - n * .032 - .20) / .14 * n) - 1)]
    return ''
def posbarre(t):   # au repos en haut ; à la fin elle descend au milieu et grandit
    k = ress(t - T['barre'], 1.05, 7.5) if t > T['barre'] else 0; return 40 + 24 * k, 134 + 490 * k, 1000 - 48 * k, 88 + 40 * k, k
def barre(I, t):
    if t >= T['fin']: return I
    x, y, w, h, k = posbarre(t); ombre(I, x, y, w, h, h / 2, .20 + .3 * k, 14 + 14 * k); bloc(I, x - 1.5, y - 1.5, w + 3, h + 3, h / 2 + 1.5, (0, 0, 0), .13); bloc(I, x, y, w, h, h / 2, (255, 255, 255)); i = sum(t >= (a + z) / 2 for a, z in TR[:7]); tm = ([0] + [(a + z) / 2 for a, z in TR[:7]])[i]; v = sort((t - tm) / .20) if i else 1.; cy = y + h / 2
    def une(s, dy, a):
        if s == 'fin' or a <= 0: return
        q = favicon(s); m = rond(q) * a; Y0 = int(round(cy - 30 + dy)); X0 = int(x + 16); Z = I[Y0:Y0 + 60, X0:X0 + 60]; Z[:] = Z * (1 - m) + q * m; A, B = ligne(s); encre(I, A, x + 94, cy - 50 + dy, (16, 20, 28), a); encre(I, B, x + 94, cy - 50 + dy, (106, 112, 122), a)
    une(SITES[i], 44 * (1 - v), v); (une(SITES[i - 1], -44 * v, 1 - v) if i and v < 1 else None)
    if 0 < i < 7:
        a = dou((t - TR[0][1]) / .3) * (1 - dou((t - TR[6][0] - .05) / .2)); f, g_ = pol('bri800', 45), pol('bri600', 43); n_, m_ = NOMS[SITES[i]]; encre(I, petit('démo', 32), x + 94 + f.getlength(n_) + 14 + g_.getlength('·  ' + m_) + 16, cy - 26, (150, 155, 164), a * v)
    a = born((t - T['devine']) / .05) * (1 - dou((t - TR[6][0] - .02) / .12))   # « Devine le prix » : en grand sous l'eau, puis rangé dans la barre jusqu'à la réponse ; tressaute à chaque site
    if a > 0:
        u = dou((t - TR[0][0] - .06) / (TR[0][1] - TR[0][0])); e0 = 1 + .10 * np.exp(-(t - tm) * 9) * np.cos((t - tm) * 26) if i > 1 else 1.; k0 = (.55 + .45 * ress(t - T['devine'], 2.0, 12)); G = petit('Devine le prix', 136, 'bri800'); ec = (k0 * (1 - u) + .2941 * u) * e0; w0 = G.shape[1] * .2941 + 30
        X, Yc = 540 + (x + w - 14 - w0 / 2 - 540) * u, 640 + (cy - 640) * u; ww = (G.shape[1] + 102) * ec; hh = 196 * ec * (1 - u) + 62 * e0 * u if u < 1 else 62 * e0
        if u < 1: ombre(I, X - ww / 2, Yc - hh / 2, ww, hh, 0, .30 * a * (1 - u), 18, 12)
        bloc(I, X - ww / 2, Yc - hh / 2, ww, hh, hh / 2 * u + 40 * (1 - u), JAUNE, a); Q = cv2.resize(G, None, fx=ec, fy=ec, interpolation=cv2.INTER_AREA); encre(I, Q, X - Q.shape[1] / 2, Yc - Q.shape[0] / 2 - 2 - 6 * (1 - u), (16, 16, 16), a)
    for a, z in TR[:7]:   # la page charge : un trait bleu court sous l'adresse
        if a <= t < z + .12: u = born((t - a) / (z - a)); bloc(I, x + 34, y + h - 6, max(6, (w - 68) * sort(u)), 5, 2.5, (38, 132, 255), 1 - born((t - z) / .12))
    if t > TR[6][1] - .1:   # la dernière barre : le rond de mer, puis ce qu'on y écrit
        a = born((t - TR[6][1] + .1) / .15); r = 42; cx = x + 64; S = pilon(page('renfort', 0.), (540, 1040, 235), 2 * r).astype(np.float32); m = rond(S) * a; Y0, X0 = int(round(cy - r)), int(round(cx - r)); Z = I[Y0:Y0 + 2 * r, X0:X0 + 2 * r]; Z[:] = Z * (1 - m) + S * m
        s = frappe(t); g = petit(s or 'Ton métier ?', 62, 'bri800' if s else 'bri600'); encre(I, g, x + 132, cy - 52, (16, 20, 28) if s else (138, 144, 154), a); lw = pol('bri800', 62).getlength(s) if s else 0
        if (t * 1.9) % 1 < .55 or 0 < t - T['tape'] < 1.6: bloc(I, x + 134 + lw + (4 if s else -4), cy - 35, 5, 70, 2, (38, 132, 255), a)
    return I
PT = {}
def petit(s, taille, p='bri600'):
    k = (s, taille, p)
    if k not in PT: f = pol(p, taille); w = int(f.getlength(s)) + 12; J = Image.new('L', (w, int(taille * 1.7)), 0); ImageDraw.Draw(J).text((4, taille * 1.2), s, font=f, fill=255, anchor='ls'); PT[k] = np.asarray(J, np.float32) / 255
    return PT[k]
YE = [(500, 1090, 1090), (506, 862, 862), (506, 1535, 1428), (506, 1500, 1500), (410, 1105, 1105), (506, 1238, 1400)]
ETQ = [('Salle de bains ?', 'Ça se pose.', (52, 92, 214), (255, 255, 255)), ('Électricien ?', 'Ça s’allume.', (255, 200, 44), (24, 20, 10)), ('Chocolatier ?', 'Ça fond.', (122, 58, 22), (255, 240, 222)), ('Horloger ?', 'Ça tourne.', (232, 158, 122), (30, 18, 14)), ('Boxe ?', 'Ça cogne.', (226, 40, 34), (255, 255, 255)), ('Carrossier ?', 'Et ça brille.', (244, 246, 250), (10, 12, 16))]
def label(I, s, t0, t1, t, cx, cy, taille, fo, en, bord=44):
    if not t0 <= t < t1 + .12: return
    x0 = t - t0; g = petit(s, taille, 'bri800'); k = ress(x0, 2.0, 13); sor = 1 - ent((t - t1) / .12); ec = (.62 + .38 * k) * (.7 + .3 * sor); h, w = g.shape; hb, wb = h - bord, w + 76; al = born(x0 / .05) * sor
    ombre(I, cx - wb * ec / 2, cy - hb * ec / 2, wb * ec, hb * ec, 0, .30 * al, 18, 12); bloc(I, cx - wb * ec / 2, cy - hb * ec / 2, wb * ec, hb * ec, 22 * ec, fo, al); G = cv2.resize(g, None, fx=ec, fy=ec, interpolation=cv2.INTER_AREA if ec < 1 else cv2.INTER_LINEAR); encre(I, G, cx - G.shape[1] / 2, cy - G.shape[0] / 2 - 4 * ec, en, al)
def finale(I, t):
    z = TR[7][0] - .12; label(I, 'Et le tien ?', V['F0'], T['prix'] - .04, t, 507, 1308, 150, (255, 255, 255), (12, 16, 24), 40); label(I, 'Ton site complet', T['prix'], z, t, 540, 818, 66, (14, 17, 24), (255, 255, 255), 22); label(I, 'Écris ton métier', T['prix'] + .55, z, t, 506, 1392, 98, JAUNE, (16, 16, 16), 38); label(I, 'en commentaire', T['prix'] + .65, z, t, 506, 1506, 98, JAUNE, (16, 16, 16), 38); enseigne(I, t, z); return I
JAUNE = (255, 213, 32)
def enseigne(I, t, z):   # qui signe : la pastille et le nom, en grand
    x = t - T['barre'] - .22
    if x < 0 or t > z + .12: return
    k = ress(x, 1.9, 12); a = born(x / .05) * (1 - ent((t - z) / .12)); g = petit('ARZA Studio', 96, 'bri800'); w = 104 + 26 + g.shape[1]; X0, Y0 = 540 - w / 2, 474 - 60 * (1 - k); ombre(I, X0 - 22, Y0 - 18, w + 50, 140, 0, .4 * a, 20, 12); bloc(I, X0 - 22, Y0 - 18, w + 50, 140, 34, (14, 17, 24), a); q = cadre_rond(104, 104, 24, X0, Y0); (y0, y1, x0, x1), m = q; Q = cv2.warpAffine(LOGO(104), np.float32([[1, 0, X0 - x0], [0, 1, Y0 - y0]]), (x1 - x0, y1 - y0), borderMode=cv2.BORDER_REPLICATE); m = (m * a)[..., None]; Z = I[y0:y1, x0:x1]; Z[:] = Z * (1 - m) + Q * m; encre(I, g, X0 + 130, Y0 + 52 - 82, (255, 255, 255), a)
def etiquette(I, t):
    if t > TR[6][1]: return finale(I, t)
    for i, (q, r, fo, en) in enumerate(ETQ):
        a, b, z = V[f'M{i}'], V[f'R{i}'], TR[i + 1][0] + (.10 if i != 4 else 0); z = z if i != 5 else TR[6][0] + .08
        if not a - .02 <= t < z + .12: continue
        rep = t >= b; x0 = t - (b if rep else a - .02); s = (r if rep else q); g = petit(s, 118 if rep else 92, 'bri800'); k = ress(x0, 2.0, 13); sor = 1 - ent((t - z) / .12); ec = (.62 + .38 * k) * (.7 + .3 * sor); h, w = g.shape; hb, wb = h - (44 if rep else 34), w + 76; cx, cy = YE[i][0], YE[i][1 + rep]; cy += 172 * dou((t - T['allume'] - .02) / .16) if i == 5 and not rep else 0; al = born(x0 / .05) * sor
        ombre(I, cx - wb * ec / 2, cy - hb * ec / 2, wb * ec, hb * ec, 0, .30 * al, 18, 12); bloc(I, cx - wb * ec / 2, cy - hb * ec / 2, wb * ec, hb * ec, 22 * ec, fo if rep else (14, 17, 24) if i in (0, 3) else (255, 255, 255), al); G = cv2.resize(g, None, fx=ec, fy=ec, interpolation=cv2.INTER_AREA if ec < 1 else cv2.INTER_LINEAR); encre(I, G, cx - G.shape[1] / 2, cy - G.shape[0] / 2 - (4 if rep else 2) * ec, en if rep else (255, 255, 255) if i in (0, 3) else (12, 16, 24), al)
    return I
def titre(I, t):   # « C'est pas la mer. » écrit dans le ciel, puis le site se referme dessus
    x = t - T['slam']
    if x < 0: a = 1 - ent((x + .06) / .06); s, y = 'C’est pas\nla mer.', 330.; al = a
    elif x < .66: s, y = 'C’est un site.', 400; al = born(x / .04) * (1 - ent((x - .54) / .12))
    else: return I
    k = 1 + .18 * (1 - ress(x, 2.0, 12)) if x >= 0 else 1 + .02 * (t / T['slam'])
    for j, l in enumerate(s.split('\n')):
        g = petit(l, 178 if x < 0 else 158, 'bri800'); G = cv2.resize(g, None, fx=k, fy=k, interpolation=cv2.INTER_LINEAR); xx = 540 - G.shape[1] / 2; yy = y + j * 176 - (G.shape[0] - g.shape[0]) / 2; o = cv2.GaussianBlur(cv2.copyMakeBorder(G, 40, 40, 40, 40, cv2.BORDER_CONSTANT), (0, 0), 14); encre(I, o, xx - 40, yy - 32, (0, 12, 34), .55 * al); encre(I, G, xx, yy, (255, 255, 255), al)
    return I
def doigt(I, t):   # le rond du toucher
    for tt, x, y in [(T['carreaux'][0], 150, 1822), (T['carreaux'][1], 683, 1822)] + [(d, 146 + 157 * i, 1100) for i, d in enumerate(T['disj'])] + [(T['plonge'], 540, 1752), (T['allume'], 540, 1500)]:
        u = (t - tt + .07) / .30
        if 0 < u < 1: r = 46 * (.75 + .45 * sort(u)); q = cadre_rond(2 * r, 2 * r, r, x - r, y - r); (y0, y1, x0, x1), m = q; m = m[..., None] * .55 * (1 - ent(u)); Z = I[y0:y1, x0:x1]; Z[:] = Z * (1 - m) + 255 * m
    return I

# ---------- une image ----------
def scene(t):
    t = min(t, TR[7][1] - 1e-4)
    for i, (a, z) in enumerate(TR):
        if a <= t < z:
            if i == 5: return coup(t)
            if i == 6: return neon_hexa(t)
            if i == 7:
                x, y, w, h, k = posbarre(t); PA[7]['A'] = (x + 64, y + h / 2); PA[7]['r0'] = 42; u, e, S, r, c, s = etat(7, t); O = barre(page('fin', a).astype(np.float32), a - .001); O = zoom(np.clip(O, 0, 255).astype(np.uint8), S, PA[7]['A'], c).astype(np.float32); N = zoom(barre(titre(page('renfort', 0.).astype(np.float32), 0.), 0.).astype(np.uint8), s, PA[7]['F'], c).astype(np.float32); m = np.clip((r - np.hypot(XX - c[0], YY - c[1])) / (.02 * r + 1) + .5, 0, 1)[..., None]; return O * (1 - m) + N * m
            return passage(i, t)
    i = sum(t >= z for a, z in TR); s = SITES[min(i, 7)]; I = page(s, t).astype(np.float32)
    return GANTE(I, t) if s == 'boxe' else I
def sous(t):   # nombre de sous-images selon la vitesse
    for i, (a, z) in enumerate(TR):
        if a - .01 <= t < z:
            if i == 5: return 9 if t < z - .15 else 5
            q = etat(i, max(a, t)), etat(i, min(z, t + .55 / IPS)); return int(born(1000 * abs(np.log(q[1][2] / q[0][2])) / 6, 1, 15)) if i != 6 else 12
    return 1
GR = [np.random.default_rng(i).normal(0, 1, (H // 2, L // 2)).astype(np.float32) for i in range(6)]
def rend(t):
    n = sous(t); I = sum(scene(t + k / n * .55 / IPS) for k in range(n)) / n; I = np.ascontiguousarray(I, np.float32); q = secousse(t)
    if abs(q) > .3: I = cv2.warpAffine(I, np.float32([[1.012, 0, q - 6], [0, 1.012, q * .6 - 11]]), (L, H), borderMode=cv2.BORDER_REPLICATE)
    x = t - T['coups'][2]
    if 0 <= x < .05: I = I + (255 - I) * (.55 if x < .017 else .2)
    if t < TR[7][0]: I = barre(titre(doigt(I, t), t), t); I = etiquette(I, t)
    return np.clip(I + cv2.resize(GR[int(t * 30) % 6], (L, H))[..., None] * 1.5, 0, 255).astype(np.uint8)
if __name__ == '__main__':
    o, q = sys.argv[1:3]
    if ':' in q:
        p = q.split(':'); a, b = int(p[0]), int(p[1]); pas = int(p[2]) if len(p) > 2 else 1; F = [i / IPS for i in range(a, b, pas)]
        ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{L}x{H}', '-r', str(IPS / pas), '-i', '-', '-c:v', 'libx264', '-crf', '12', '-preset', 'veryfast', '-threads', '1', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', o], stdin=subprocess.PIPE)
        for t in F: ff.stdin.write(rend(t).tobytes())
        ff.stdin.close(); ff.wait(); print('FIN', o, len(F))
    else:
        os.makedirs(o, exist_ok=True)
        for t in [float(x) for x in q.split(',')]: cv2.imwrite(f'{o}/{round(t * 1000):06d}.jpg', rend(t), [1, 93])
