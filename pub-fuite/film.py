"""Montage image par image de « Ta voisine a une fuite » : lumières additionnées, goutte, lettrages posés dans la perspective, téléphone, titres.
film.py <sortie.mp4|dossier> <de:à[:pas] | t1,t2…> ; 1080×1920, 60 i/s. Images 3D : scene3d/passes.sh ; textes : calques.cjs ; écran : ecran.cjs ; temps : temps.py"""
import json, os, subprocess, sys
import cv2, numpy as np, OpenEXR   # DWAA : ffmpeg le lit tout noir
def lis(p): return list(OpenEXR.File(p).channels().values())[0].pixels[..., :3].astype(np.float32)
cv2.setNumThreads(2); ICI = os.path.dirname(os.path.abspath(__file__)); R = os.environ.get('RENDUS', '/home/user/pub3d/fuite/'); L, H, IPS = 1080, 1920, 60
T = json.load(open(ICI + '/temps.json')); V = T['voix']
born = lambda x, a=0., b=1.: min(b, max(a, x)); dou = lambda x: (lambda u: u * u * (3 - 2 * u))(born(x)); sort = lambda x: 1 - (1 - born(x)) ** 3; ent = lambda x: born(x) ** 3
def ress(x, f=1.5, a=8.): return 0. if x <= 0 else 1 - np.exp(-a * x) * np.cos(f * 6.283 * x)
lin = lambda x: np.power(np.maximum(x, 0), 2.2)
CACHE = {}
def exr(n, l=None):
    if n in CACHE: return CACHE[n]
    p = f'{R}f/{n}.exr'
    if not os.path.exists(p):
        print('MANQUE', n, flush=True); CACHE[n] = None; return None
    J = np.nan_to_num(lis(p)).astype(np.float32)
    if n == 'camion-jour':   # dans le ciel, les gouttes de la vitre prennent la couleur des tuiles : on leur rend celle du ciel
        l = J.mean(2, keepdims=True); f = cv2.GaussianBlur(J, (0, 0), 40); k = np.clip((.196 - np.arange(J.shape[0]) / J.shape[0]) / .01, 0, 1)[:, None, None]; J = J * (1 - k) + l * f / (f.mean(2, keepdims=True) + 1e-6) * k
    if n == 'enface-jour-tasse' and os.path.exists(f'{R}f/enface-jour-tasse2.exr'):   # la tasse refaite, inscription en gras
        P = np.nan_to_num(lis(f'{R}f/enface-jour-tasse2.exr')).astype(np.float32); h, w = J.shape[:2]; X, Y = w - P.shape[1], round(.50 * h); m = np.zeros(P.shape[:2], np.float32); m[14:-14, 14:] = 1; m = cv2.GaussianBlur(m, (0, 0), 5)[..., None]; m[:, -20:] = m[:, -21:-20]; z = J[Y:Y + P.shape[0], X:]; z[:] = z * (1 - m) + P * m
    c = {'enface-jour': 'enface-jour-toit', 'enface-jour-tasse': 'enface-jour-toitflou'}.get(n)
    if c and os.path.exists(f'{R}f/{c}.exr'):   # le trou dans le toit refait : liteaux, ardoises glissées
        P = np.nan_to_num(lis(f'{R}f/{c}.exr')).astype(np.float32); h, w = J.shape[:2]; X, Y = round(.40 * w), round(.14 * h); m = np.zeros(P.shape[:2], np.float32); m[12:-12, 12:-12] = 1; m = cv2.GaussianBlur(m, (0, 0), 5)[..., None]; z = J[Y:Y + P.shape[0], X:X + P.shape[1]]; z[:] = z * (1 - m) + P * m
    CACHE[n] = J; return J
def png(n): a = cv2.imread(f'{ICI}/public/{n}.png', -1).astype(np.float32) / 255; a = a if a.shape[2] == 4 else np.dstack([a, np.ones(a.shape[:2], np.float32)]); return a[..., [2, 1, 0, 3]]
REP = {v: json.load(open(f'{R}f/reperes-{v}.json')) for v in ('salon', 'camion', 'camion-c2', 'enface', 'enface-tasse', 'flanc') if os.path.exists(f'{R}f/reperes-{v}.json')}
YY, XX = np.mgrid[0:H, 0:L].astype(np.float32); VI = (1 - .26 * np.clip(np.hypot((XX - L / 2) / 900, (YY - H / 2) / 1350), 0, 1.4) ** 2.6)[..., None]
def courbe(x): x = np.maximum(x, 0); x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); return np.power(np.clip(x, 0, 1), 1 / 2.2)
def halo(I, k=.16): p = cv2.resize(I, (L // 4, H // 4), interpolation=cv2.INTER_AREA); e = np.minimum(np.maximum(p - .75, 0), 5); b = cv2.GaussianBlur(e, (0, 0), 5) * .5 + cv2.GaussianBlur(e, (0, 0), 22) * .5; return I + cv2.resize(b, (L, H)) * k
def mat(S, s, cx=.5, cy=.5, ax=None, ay=None):   # S rempli à l'échelle s, le point (cx, cy) de S posé en (ax, ay) de l'écran
    h, w = S.shape[:2]; k = L / w * s; ax = cx if ax is None else ax; ay = cy if ay is None else ay; return np.float32([[k, 0, ax * L - cx * w * k], [0, k, ay * H - cy * h * k]])
def vue(S, M): return cv2.warpAffine(S, M, (L, H), flags=cv2.INTER_CUBIC if M[0, 0] > .98 else cv2.INTER_AREA, borderMode=cv2.BORDER_REFLECT)
# ---------- lettrages : encre posée sur la tôle, dans sa perspective, éclairée comme elle ----------
TXF = {k: png('c-' + k) for k in ('f0', 'f1', 'f2', 'f3', 'f4', 'a', 'a1', 'a2', 'a3')}
def quad(rep, cle, S, M, dx=0.): h, w = S.shape[:2]; return np.float32([[(x + dx) * w * M[0, 0] + M[0, 2], y * h * M[1, 1] + M[1, 2]] for x, y in rep[cle]])
def nettoie(I, Q, bornes=None, v=0., soir=0, pg=(1.260, .046)):   # efface les joints de porte et la baguette sous le lettrage : la tôle est reprise de part et d'autre du trait (u : 0-1 sur le lettrage, v : hauteur)
    W = cv2.getPerspectiveTransform(np.float32([[0, 0], [1, 0], [1, 1], [0, 1]]), np.float32(Q)); px = abs(Q[1][0] - Q[0][0]); I = I.copy(); x0, y0, x1, y1 = [int(round(z)) for z in (bornes or (0, 0, L, H))]
    x0, y0, x1, y1 = max(0, x0), max(0, y0), min(L, x1), min(H, y1); P = lambda u, w: cv2.perspectiveTransform(np.float32([[[u, w]]]), W)[0, 0]
    for a, b, e in (((-.060, 1.122), (.566, 1.122), .030), ((.540, .016), (1.040, .016), .014), ((.893, pg[0]), (1.012, pg[0]), pg[1]), ((.5476, -.02), (.5476, 1.80), .014)) + ((((1.045, 1.262), (1.115, 1.262), .022),) if soir else ()):   # le soir, le soleil rasant porte l'ombre des joints vers la droite
        p, q = P(*a), P(*b); d = max(3.5, e * px)
        if a[0] == b[0]:
            d += abs(v) * .6; ya, yb = int(max(y0, p[1] - 3)), int(min(y1, q[1] + 3)); xa, xb = int(min(p[0], q[0]) - d), int(max(p[0], q[0]) + d + .085 * px * soir) + 1
            if xa - 4 < x0 or xb + 4 > x1 or yb - ya < 4: continue
            g, h = I[ya:yb, xa - 4:xa].mean(1), I[ya:yb, xb:xb + 4].mean(1); k = np.linspace(0, 1, xb - xa)[None, :, None]; I[ya:yb, xa:xb] = g[:, None] * (1 - k) + h[:, None] * k
        else:
            xa, xb = int(max(x0, p[0] - abs(v))), int(min(x1, q[0] + abs(v))); ya, yb = int(min(p[1], q[1]) - d), int(max(p[1], q[1]) + d) + 1
            if xb - xa < 4 or ya - 4 < y0 or yb + 4 > y1: continue
            g, h = I[ya - 4:ya, xa:xb].mean(0), I[yb:yb + 4, xa:xb].mean(0); k = np.linspace(0, 1, yb - ya)[:, None, None]; I[ya:yb, xa:xb] = g[None] * (1 - k) + h[None] * k
    return I
def noyau(d): w = np.hanning(max(1, int(round(d))) + 2)[1:-1]; return (w / w.sum()).astype(np.float32)   # obturateur doux : un flou carré dédouble les lettres
def poser(I, q, Q, alb, sombre, ombre=0., file=0.):   # file : longueur du flou de mouvement horizontal, en pixels de l'écran
    h, w = q.shape[:2]; W = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), Q); p = np.dstack([lin(q[..., :3]) * q[..., 3:], q[..., 3]]); ec = abs(Q[1][0] - Q[0][0]) / w
    if file > 1.5: p = cv2.filter2D(p, -1, noyau(1.1 * file / ec)[None], borderType=cv2.BORDER_CONSTANT)
    if ec < .75: g = max(.01, .42 / ec - .3); p = cv2.GaussianBlur(p, (0, 0), g)
    r = cv2.warpPerspective(p, W, (L, H), flags=cv2.INTER_LINEAR); a = np.clip(r[..., 3:], 0, 1)
    if sombre: lum = I / np.float32(alb);
    else: lum = I[..., :1] / alb
    if ombre: o = cv2.warpAffine(cv2.GaussianBlur(a[..., 0], (0, 0), 4 + 14 * ombre), np.float32([[1, 0, 5 + 22 * ombre], [0, 1, 7 + 30 * ombre]]), (L, H))[..., None]; I = I * (1 - .55 * o * (1 - a) * (1 - .5 * ombre))
    return I * (1 - a) + r[..., :3] * np.minimum(lum, 1.6) * .82
def sous_quad(Q, u0, v0, u1, v1):   # rectangle (u, v) à l'intérieur d'un quadrilatère
    f = lambda u, v: (Q[0] * (1 - u) + Q[1] * u) * (1 - v) + (Q[3] * (1 - u) + Q[2] * u) * v; return np.float32([f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1)])
# ---------- pluie, grain ----------
rnd = np.random.default_rng(5); G = rnd.random((240, 5))
def pluie(I, t, cadre, k=1., g=1.):
    x0, y0, x1, y1 = cadre; m = np.zeros((H, L), np.float32)
    for x, y, v, a, z in G:
        s = 1500 + 1500 * v; yy = (y * 2300 + t * s) % 2300 - 200; xx = x * 1180 - 50 - yy * .035; n = int((20 + 52 * v) * k); cv2.line(m, (int(xx * 8), int(yy * 8)), (int((xx - n * .035) * 8), int((yy + n) * 8)), float(.25 + .75 * a), 1 + (v > .8 and k > .8), cv2.LINE_AA, 3)
    m = cv2.GaussianBlur(m, (0, 0), .8); z = np.zeros_like(m); xa, xb, ya, yb = int(born(x0, 0, L)), int(born(x1, 0, L)), int(born(y0, 0, H)), int(born(y1, 0, H)); z[ya:yb, xa:xb] = m[ya:yb, xa:xb]
    f = cv2.resize(cv2.blur(cv2.resize(I, (L // 8, H // 8)), (17, 17)), (L, H)); return I + z[..., None] * (f * .60 + .003) * g
def cadre(rep, S, M): q = quad(rep, 'fenetre', S, M); return q[0][0], q[0][1], q[2][0], q[2][1]
# ---------- 1. le salon : avance dans la profondeur, la goutte, l'éclair ----------
GOU = [f'{R}goutte/{i:04d}.exr' for i in range(42)]; GC = (.26, .67, 1 - .375, 1 - .235)
def prof():
    if 'D' not in CACHE:
        P = exr('salon-prof'); S = exr('salon-lampe'); D = np.full(S.shape[:2], 3., np.float32) if P is None else np.clip(cv2.resize(P[..., 0], S.shape[1::-1], interpolation=cv2.INTER_NEAREST), .5, 14); CACHE['D'] = 1 / cv2.GaussianBlur(cv2.erode(cv2.dilate(1 / D, np.ones((41, 41))), np.ones((15, 15))), (0, 0), 26)
    return CACHE['D']
def cam(t):   # large → la fenêtre (ton camion) → la casserole (la goutte) : zoom et centre visé, dans l'image large
    a = sort((t - T['zoom']) / .17); b = dou((t - T['plonge']) / .19); p = sort(t / .55) * (1 - a); z = 1 + p * (.13 + .03 * t) + a * (.86 + .10 * dou((t - T['zoom']) / 1.1)); z = z * (1 - b) + (1.72 + .10 * max(0, t - T['plonge'])) * b
    return (z, 540 - 22 * p + (446 - 540) * a * (1 - b) + (492 - 540) * b, 960 / (1 + p * (.13 + .03 * t)) + (690 - 960) * a * (1 - b) + (1392 - 960) * b) if 0 < t < T['camion'] + .1 else (1., 540., 960.)
def gros(x):   # le même décor, deux fois plus détaillé, pour les plans serrés
    if 'gsal' not in CACHE: a, b = [np.nan_to_num(lis(f'{R}gros/salon-{n}.exr')).astype(np.float32) for n in ('lampe', 'rue')]; CACHE['gsal'] = a + b
    S = CACHE['gsal']; i = x * IPS
    if 0 <= i < 27:
        k = f'gg{int(i)}'
        if k not in CACHE: CACHE[k] = np.nan_to_num(lis(f'{R}goutte2/{int(i):04d}.exr')).astype(np.float32)
        p = CACHE[k]; h, w = S.shape[:2]; X, Y = min(int(round(GC[0] * w)), w - p.shape[1]), min(int(round(GC[2] * h)), h - p.shape[0])
        u, v = REP['salon']['eau'][0]; yy, xx = np.mgrid[Y:Y + p.shape[0], X:X + p.shape[1]].astype(np.float32); m = np.clip((1 - np.hypot((xx - u * w) / (.188 * w), (yy - (v - .006) * h) / (.058 * h))) / .14, 0, 1)[..., None]
        S = S.copy(); z = S[Y:Y + p.shape[0], X:X + p.shape[1]]; z[:] = np.maximum(z + (p - z) * m * 1.5 * born((27 - i) / 7), 0)
    return S
def base_salon(x):   # x : temps depuis le dernier impact dans la casserole
    if 'sal' not in CACHE: CACHE['sal'] = exr('salon-lampe') * 1.0 + exr('salon-rue') * 1.0
    S = CACHE['sal']; i = x * IPS
    if 0 <= i < 41 and os.path.exists(GOU[41]):
        a = int(i); k = f'g{a}'
        if k not in CACHE: CACHE[k] = np.nan_to_num(lis(GOU[a])).astype(np.float32)
        p = CACHE[k]; h, w = S.shape[:2]; X, Y = int(round(GC[0] * w)), int(round(GC[2] * h)); X = min(X, w - p.shape[1]); Y = min(Y, h - p.shape[0])
        if 'gm' not in CACHE:   # seulement l'eau : un rectangle entier se voyait sur le mur
            u, v = REP['salon']['eau'][0]; yy, xx = np.mgrid[Y:Y + p.shape[0], X:X + p.shape[1]].astype(np.float32); q = np.hypot((xx - u * w) / (.188 * w), (yy - (v - .006) * h) / (.058 * h)); CACHE['gm'] = np.clip((1 - q) / .14, 0, 1)[..., None]
        m = CACHE['gm'] * born((41 - i) / 12); S = S.copy(); z = S[Y:Y + p.shape[0], X:X + p.shape[1]]; z[:] = np.maximum(z + (p - z) * m * 1.75, 0)   # l'onde un peu renforcée : elle doit se lire sur un petit écran
    return S
def goutte(I, x, y, r, vy):   # vraie petite lentille : fond renversé, bord sombre, deux reflets
    n = int(r * 2.2 + abs(vy) / 120 + 6); xa, ya = int(x) - n, int(y) - n
    if ya < 0 or ya + 2 * n >= H or xa < 0 or xa + 2 * n >= L: return I
    Y, X = np.mgrid[0:2 * n, 0:2 * n].astype(np.float32); u = (X - n - (x - int(x))) / r; v = (Y - n - (y - int(y))) / r; et = 1 + abs(vy) / 5200; vv = v / et; q = np.hypot(u * (1 + .42 * np.clip(-vv, 0, 1.2) ** 1.4), vv); a = np.clip((1 - q) * r * .55 + .5, 0, 1); f = I[ya:ya + 2 * n, xa:xa + 2 * n]
    k = int(r * 7); fo = I[max(0, int(y) - k):int(y) + k, max(0, int(x) - k):int(x) + k][::-1, ::-1]; fo = cv2.resize(cv2.GaussianBlur(fo, (0, 0), 3), (2 * n, 2 * n)); c = fo * (.75 + .5 * np.clip(1 - q, 0, 1))[..., None]; c = c * (1 - .80 * np.clip((q - .62) / .38, 0, 1) ** 1.6)[..., None]
    c = c + np.exp(-((u - .34) ** 2 + (vv + .30) ** 2) / .035)[..., None] * np.float32([5.2, 3.9, 2.5]) + np.exp(-((u + .40) ** 2 / .012 + (vv - .02) ** 2 / .16))[..., None] * np.float32([.55, .72, 1.1]) + np.exp(-((u - .1) ** 2 / .12 + (vv - .62) ** 2 / .02))[..., None] * np.float32([1.3, .95, .6])
    I = I.copy(); I[ya:ya + 2 * n, xa:xa + 2 * n] = f * (1 - a[..., None]) + c * a[..., None]; return I
def salon(t, plein=True):
    ZO, cx, cy = cam(t); XX, YY = (globals()['XX'] - L / 2) / ZO + cx, (globals()['YY'] - H / 2) / ZO + cy; fx, fy = (lambda x: (x - cx) * ZO + L / 2), (lambda y: (y - cy) * ZO + H / 2)
    P = [p for p in T['ploc'] if p <= t]; S = base_salon(t - P[-1] if P else 9 + t); tz = float(np.interp(t, [-1, 0, T['eclair'], T['eclair'] + .3], [0, 0, .052, .06])); h, w = S.shape[:2]; D = prof(); k0 = L / w * (1 + 2.3 * tz); X0 = (XX - L / 2) / k0; Y0 = (YY - H * .46) / k0; d = np.full((H, L), .75, np.float32)
    for _ in range(9): k = (d - tz) / d; d = cv2.remap(D, X0 * k + w / 2, Y0 * k + h * .46, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    k = (d - tz) / d; mx, my = X0 * k + w / 2, Y0 * k + h * .46; e = t - T['eclair'] + .03; f = (1. if .0 <= e < .05 else .25 if .05 <= e < .08 else .9 * np.exp(-(e - .08) * 9) if e >= .08 else 0.)
    if f > 0 and exr('salon-eclair') is not None: S = S * (1 + .2 * f) + exr('salon-eclair') * f * .55
    if ZO > 1.04:
        S = gros(t - P[-1] if P else 9 + t); rz = S.shape[1] / w
        if f > 0: S = S * (1 + .2 * f) + cv2.resize(exr('salon-eclair'), S.shape[1::-1]) * f * .55
        mx, my = (mx + .5) * rz - .5, (my + .5) * rz - .5
    I = cv2.remap(S, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT); zf = 3.2 / (3.2 - tz); C = lambda x, y: (fx((x * w - w / 2) * zf * k0 + L / 2), fy((y * h - h * .46) * zf * k0 + H * .46))
    r = REP['salon']; z9 = 8.6 / (8.6 - tz); Q = np.float32([[fx((x * w - w / 2) * z9 * k0 + L / 2), fy((y * h - h * .46) * z9 * k0 + H * .46)] for x, y in r['flanc']]); a, b = C(*r['fenetre'][0]), C(*r['fenetre'][2]); J = poser(nettoie(I, Q, (*a, *b)), TXF['f0'], Q, .78, True); GX, GY = globals()['XX'], globals()['YY']; m = ((GX > a[0]) & (GX < b[0]) & (GY > a[1]) & (GY < b[1]))[..., None]; I = np.where(m, J, I); I = pluie(I, t, (*a, *b), 1.15 * ZO ** .7, 2.6)
    ze = .98 / (.98 - tz); xe = fx((r['eau'][0][0] * w - w / 2) * ze * k0 + L / 2); ye = fy((r['eau'][0][1] * h - h * .46) * ze * k0 + H * .46)
    for p in T['ploc'] + [T['ploc'][0] + T['fin']]:   # la première goutte est au ralenti, déjà sous les yeux à l'image 0
        lent = p != T['ploc'][-1]; mil = p == T['ploc'][1]; x = (p - (t if p < T['fin'] else t + T['fin'])) if p < T['fin'] else 9
        if -.34 < x <= 0:   # éclaboussure : huit gouttelettes en cloche
            y = -x
            for j in range(8): vx, vh, rr = (-250, 190, -110, 330, 60, -330, 120, -40)[j], (560, 640, 820, 470, 930, 430, 700, 760)[j], (5.5, 6.5, 5, 4.5, 6, 4, 4.5, 7)[j]; vh *= 1.35 if lent else 1; vx *= 1.25 if lent else 1; dy = vh * y - 2600 * y * y; I = goutte(I, xe + vx * y * ZO, ye - (14 + dy) * ZO, rr * ZO * (1.9 if lent else 1.1), 500) if dy > -10 else I
        if 0 < x < (.55 if mil else .9): vy = 2300 if mil else 1150 if lent else 4200; I = goutte(I, xe, ye - (vy * x + 10) * ZO, (36 * born((.55 - x) / .07 + .3) if mil else 41 if lent else 24) * ZO, vy * ZO)   # celle du milieu se détache de la tache du plafond
    return I
# ---------- 2. le camion d'en face, vu à travers la vitre ----------
NIV = {'nuit': {'camion-rue': 1.15}, 'jour': {'camion-jour': .92}, 'soir': {'camion-soir': 1.35}}
def camion(t):
    s = 1 + .05 * dou((t - T['camion']) / 2.4) + .9 * np.exp(-max(0, t - T['camion']) * 26); n = 'nuit'
    if t < T['matin'] - .4:
        m = 'nuit'; f = 1.
        for i, a in enumerate(T['jours']):   # les jours passent : jour, soir, nuit, jour (jamais plus de trois bascules par seconde, sinon ça pique les yeux)
            if t >= a: m, n, f = n, ['jour', 'soir', 'nuit', 'jour'][i], dou((t - a) / .10)
    else: m = n = 'jour'; f = 1.; n = 'jour'; s = 1.04 - .04 * dou((t - T['matin']) / 1.2)
    C = lambda n: sum(exr(k) * v for k, v in NIV[n].items()); S = C(n) if f >= 1 else C(n) * f + C(m) * (1 - f); e = t - T['eclair']
    if t < T['matin'] - .4 and e < .5: S = S + exr('camion-eclair') * .50 * (1 if e < .05 else np.exp(-(e - .05) * 9)) if exr('camion-eclair') is not None else S * (1 + 3 * np.exp(-e * 12))
    M = mat(S, s, .36, .42); I = vue(S, M); Q = quad(REP['camion'], 'flanc', S, M); I = poser(nettoie(I, Q, soir=int('soir' in (n, m) and (f < 1 or n == 'soir'))), TXF['f0'], Q, .78, True); g = f if n == 'nuit' else 1 - f if m == 'nuit' else 0
    if g > 0: I = pluie(I, t, cadre(REP['camion'], S, M), 1., g)
    return I
ARR = R + 'arrive/'
def rouge():   # au-dessus du toit du camion rouge, le ciel du plan sans lui : ses gouttes rouges sur la vitre faisaient sang
    if 'c2' not in CACHE: C = exr('camion-jour-c2'); J = exr('camion-jour'); h, w = C.shape[:2]; J = J if J.shape == C.shape else cv2.resize(J, (w, h)); k = np.clip((np.arange(h) / h - .300) / .018, 0, 1)[:, None, None]; CACHE['c2'] = (J * (1 - k) + C * k).astype(np.float32)
    return CACHE['c2']
def arrivee(t):   # le camion rouge entre, freine, se balance, puis l'image fixe nette prend le relais
    f = (t - T['arrive']) * IPS
    if f < 0: return camion(t)
    C2 = rouge(); s = 1.; g = t - T['gare']; dy = 7 * np.exp(-max(0, g) * 9) * np.sin(max(0, g) * 34) if g > 0 else 0
    X = -7.2 * max(0., 1 - f / IPS) ** 2; q = f'{ARR}{min(77, int(f)):04d}.exr'; k = dou((f - 62) / 12); w2 = REP['camion-c2']['flanc2']; dx = X * (w2[1][0] - w2[0][0]) / 2.52
    M = mat(C2, s); M[1, 2] += dy; I = vue(C2, M)
    if k < 1 and os.path.exists(q): S = np.nan_to_num(lis(q)).astype(np.float32); Ma = mat(S, s); Ma[1, 2] += dy; I = I * k + vue(S, Ma) * (1 - k)
    if X < -.02:   # le camion blanc et son lettrage, partout où le rouge ne passe pas encore devant : vraie silhouette, tirée des deux rendus
        Q1 = quad(REP['camion'], 'flanc', C2, M); J = nettoie(vue(exr('camion-jour'), M), Q1); g = lambda z: cv2.GaussianBlur(z[..., 1], (0, 0), 1.6); m = np.clip((g(nettoie(I, Q1)) / (g(J) + .02) - .30) / .55, 0, 1); z = np.zeros((H, L), np.float32); a, b = Q1[0], Q1[2]; e = b[1] - a[1]; z[int(a[1] - .08 * e):int(b[1] + .48 * e), int(max(0, a[0] - .07 * (b[0] - a[0]))):int(a[0] + 1.018 * (b[0] - a[0]))] = 1; m = (m * cv2.GaussianBlur(z, (0, 0), 1.5))[..., None]; I = I * (1 - m) + poser(J, TXF['f0'], Q1, .78, True) * m
    I = I * NIV['jour']['camion-jour']; v = (14.4 * max(0., 1 - f / IPS)) * (w2[1][0] - w2[0][0]) / 2.52 / IPS * .5; v *= .8
    Q = quad(REP['camion-c2'], 'flanc2', C2, M, dx); return poser(nettoie(I, Q, None, v * L, 0, (1.205, .027)), TXF['f4'], Q, .42, False, 0., v * L)
def adresse(t):
    C2 = rouge(); u = t - T['adresse']; q = REP['camion-c2']['flanc2']; cx = (q[0][0] + q[1][0]) / 2; cy = q[0][1] + (q[3][1] - q[0][1]) * .80; s = 1.0 + .42 * sort(u / .22) + .05 * u; M = mat(C2, s, cx, cy, .5, .47); Q = quad(REP['camion-c2'], 'flanc2', C2, M); return poser(nettoie(vue(C2, M) * .92, Q, pg=(1.205, .027)), TXF['f4'], Q, .42, False)
# ---------- 3. ma fenêtre : lui sur l'échelle, ma tasse ----------
def vapeur(I, x, y, t, s, k=1.):   # la vapeur du café : trois rubans mous qui montent
    h = int(440 * s); y0 = int(y) - h; v = 1 - (np.arange(h, dtype=np.float32) + .5) / h; X = np.arange(L, dtype=np.float32)[None]; a = np.zeros((h, L), np.float32)
    for j, (o, w, p) in enumerate(((-46, 1., 0.), (8, 1.25, 2.1), (54, .8, 4.4))): c = x + s * (o * (1 - .3 * v) + (10 + 46 * v) * np.sin(v * (4.2 + j) - t * (1.5 + .3 * j) + p) + 14 * v * np.sin(v * 11 - t * 2.3 + p)); g = s * (13 + 40 * v) * w; a += np.exp(-((X - c[:, None]) / g[:, None]) ** 2) * (np.minimum(v / .10, 1) * (1 - v) ** 1.15 * (.62 + .38 * np.sin(v * 7 - t * 2.6 + p)) * .27 * w)[:, None]
    I = I.copy(); b = max(0, y0); z = I[b:y0 + h]; q = np.clip(a[b - y0:], 0, .5)[..., None] * k; z[:] = z * (1 - q) + q * np.float32([1.02, 1.0, .96]) * .62; return I
GRI = R + 'grimpe2/'; GCA = (.13, .40, 1 - .80, 1 - .24)
def enface(t):
    A, B = exr('enface-jour'), exr('enface-jour-tasse'); u = t - T['enface']; i = int(u * 30); S = A; p = f'{GRI}{min(118, i):04d}.exr'
    if os.path.exists(p):
        P = np.nan_to_num(lis(p)).astype(np.float32); h, w = A.shape[:2]; X0, X1, Y0, Y1 = [int(round(z * d)) for z, d in zip(GCA, (w, w, h, h))]; P = cv2.resize(P, (X1 - X0, Y1 - Y0), interpolation=cv2.INTER_CUBIC); m = np.zeros(P.shape[:2], np.float32); m[12:-12, 12:-12] = 1; m = cv2.GaussianBlur(m, (0, 0), 5)[..., None]; S = A.copy(); z = S[Y0:Y1, X0:X1]; z[:] = z * (1 - m) + P * m
        k = dou((t - T['tasse']) / .30) * (1 - dou((t - T['retour']) / .24))
        if k > 0: fl = cv2.GaussianBlur(P, (0, 0), 1 + 9 * k); B = B.copy(); z = B[Y0:Y1, X0:X1]; z[:] = z * (1 - m) + fl * m
    ret = dou((t - T['retour']) / .24); po = t - T['poing']; k = dou((t - T['tasse']) / .30) * (1 - ret); s = 1.02 + .02 * u + .20 * dou((t - T['tasse'] + .05) / .5); c = dou((t - T['tasse'] + .05) / .5) * (1 - ret); s += (.13 * sort(po / .09) if po > 0 else 0) * (1 - ret) - .20 * ret + .10 * ret * dou((t - T['retour']) / 1.2); M = mat(A, s, .34 + .36 * c, .45 + .13 * c, .34 + .30 * c, .45 + .07 * c); I = (vue(S, M) * (1 - k) + vue(B, M) * k if k < 1 else vue(B, M)) * .95; h, w = A.shape[:2]; I = vapeur(I, .700 * w * M[0, 0] + M[0, 2], .545 * h * M[1, 1] + M[1, 2], t, s, .45 + .55 * k)
    if 0 < po < .75:   # le poing sur la table : tout saute, le café aussi
        x0, y0 = .665 * w * M[0, 0] + M[0, 2], .533 * h * M[1, 1] + M[1, 2]
        for j in range(11):
            vx, vh, rr = (-330, 210, -150, 390, 70, -420, 160, -60, 290, -230, 20)[j], (980, 1120, 1380, 760, 1540, 690, 1260, 1450, 900, 1180, 1000)[j], (13, 9, 11, 8, 14, 7, 10, 8, 12, 9, 7)[j]; dy = vh * po - 3300 * po * po; x, y = x0 + vx * po + (j - 5) * 9, y0 - dy
            if dy > -30: n = 30; xa, ya = int(x) - n, int(y) - n
            else: continue
            if 0 < xa < L - 2 * n and 0 < ya < H - 2 * n: Y, X = np.mgrid[0:2 * n, 0:2 * n].astype(np.float32); q = np.hypot((X - n) / rr, (Y - n) / (rr * (1 + abs(vh - 6600 * po) / 3800))); a = np.clip((1 - q) * rr * .5 + .5, 0, 1)[..., None]; co = np.float32([.060, .026, .012]) * (1 + 1.2 * np.clip(1 - q, 0, 1))[..., None] + np.exp(-(((X - n) / rr + .32) ** 2 + ((Y - n) / rr + .4) ** 2) / .05)[..., None] * np.float32([1.1, 1.05, .95]); I[ya:ya + 2 * n, xa:xa + 2 * n] = I[ya:ya + 2 * n, xa:xa + 2 * n] * (1 - a) + co * a
        e = np.exp(-po * 11); I = cv2.warpAffine(I, np.float32([[1, 0, 7 * e * np.sin(po * 70)], [0, 1, 26 * e * np.cos(po * 58)]]), (L, H), borderMode=cv2.BORDER_REFLECT)
    return I
# ---------- 4. ton camion de près : aimant, métiers ----------
def flanc(t):
    S = exr('flanc-jour') * .80 + exr('flanc-soir') * .30; u = t - T['fin3d']; q = dou((t - T['arza'] + .10) / .42); M = mat(S, 1.0 + .012 * u + .05 * q, .5, .45, .5, .45 - .066 * q); I = vue(S, M); Q = quad(REP['flanc'], 'flanc', S, M); K = T['metiers']; n = 'f0'; d = 1.
    for i, (a, q) in enumerate(zip(K, ('f0', 'f1', 'f2', 'f3'))):
        if t >= a and (i or 1): n = q; d = sort((t - a) / .13) if i else 1.
    q = TXF[n]
    if d < 1:   # la ligne du métier bascule comme un volet
        o = TXF[{'f1': 'f0', 'f2': 'f1', 'f3': 'f2'}[n]]; q = q.copy(); a = 0 if n == 'f3' else 262; h = 504 - a; z = (o if d < .5 else q)[a:]; e = max(.02, abs(1 - 2 * d)); r = cv2.resize(z, (z.shape[1], max(2, int(h * e))), interpolation=cv2.INTER_AREA); q[a:] = 0; y = a + (h - r.shape[0]) // 2; q[y:y + r.shape[0]] = r
    I = poser(nettoie(I, Q), q, Q, .78, True); z = t - T['aimant']
    A = TXF[{'f0': 'a', 'f1': 'a1', 'f2': 'a2', 'f3': 'a3'}[n if d >= .5 else {'f1': 'f0', 'f2': 'f1', 'f3': 'f2'}[n]]]
    if d < 1: e = max(.02, abs(1 - 2 * d)); r = cv2.resize(A, (A.shape[1], max(2, int(A.shape[0] * e))), interpolation=cv2.INTER_AREA); A = np.zeros_like(A); y = (A.shape[0] - r.shape[0]) // 2; A[y:y + r.shape[0]] = r   # l'aimant se retourne avec le métier
    if z > -.12: k = 1 + 1.6 * ent(-z / .12) if z < 0 else 1 + .03 * np.exp(-z * 18) * np.cos(z * 60); c = sous_quad(Q, .155, 1.06, .845, 1.06 + .69 * .189 * 2.52 / .84); m = c.mean(0); c = (c - m) * k + m; I = poser(I, A, np.float32(c), .78, True, ent(-z / .12) if z < 0 else .02)
    return I
# ---------- 5. le téléphone ----------
PO = json.load(open(ICI + '/pouces.json')); TAB = {int(k): v for k, v in PO['table'].items()}; EC = R + 'ecran/'; MA = os.environ.get('MAINS', R + 'mains/'); RX, RY, RW, RH = 184.5, 372.5, 711, 1555
def monte(t, a0, a1): return ress((t - a0) / 1.0, .9, 9) if t < a1 else 1 - ent((t - a1) / .24)
def telephone(A, t, a0, a1):
    u = monte(t, a0, a1)
    if t < a0 or t > a1 + .24: return A
    n = int(round(t * IPS)); E = next((cv2.imread(f'{EC}{i:04d}.jpg') for i in range(n, n - 20, -1) if os.path.exists(f'{EC}{i:04d}.jpg')), None); nd = next((i for i in range(n // 2, n // 2 - 10, -1) if i in TAB), -1); E = np.full((RH, RW, 3), 255, np.uint8) if E is None else E; q = MEMO.get(('m', TAB.get(nd)))
    if q is None and nd in TAB:
        f = f'{MA}{TAB[nd]:04d}.webp'; q = cv2.imread(f, -1) if os.path.exists(f) else None
        if q is not None: q = cv2.resize(q, (L, H), interpolation=cv2.INTER_CUBIC); MEMO.clear(); MEMO[('m', TAB[nd])] = q
    K = np.zeros((H, L, 4), np.float32); ms = np.clip(.5 - (np.hypot(np.maximum(np.abs(XX - RX - RW / 2) - RW / 2 + 100, 0), np.maximum(np.abs(YY - RY - RH / 2) - RH / 2 + 100, 0)) - 100), 0, 1); e = cv2.warpAffine(E, np.float32([[1, 0, RX], [0, 1, RY]]), (L, H)).astype(np.float32)[..., ::-1] / 255; K[..., :3] = e * ms[..., None]; K[..., 3] = ms
    if q is not None and a0 == T['tel2'] and t > T['site1']:   # la page est là : les pouces se posent plus bas et découvrent le bouton (seuls les bords droits du téléphone s'étirent)
        q = cv2.remap(q, XX.astype(np.float32), (YY - 96 * dou((t - T['site1']) / .35) * (lambda u: u * u * (3 - 2 * u))(np.clip((YY - 600) / 240, 0, 1))).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    if q is not None: a = q[..., 3:].astype(np.float32) / 255; c = q[..., 2::-1].astype(np.float32) / 255; K = K * (1 - a) + np.dstack([c, np.ones((H, L), np.float32)]) * a
    else: m2 = np.clip(.5 - (np.hypot(np.maximum(np.abs(XX - 540) - 384 + 120, 0), np.maximum(np.abs(YY - 1150) - 806 + 120, 0)) - 120), 0, 1); K = np.dstack([K[..., :3], np.maximum(K[..., 3], m2)])
    s = 1.022 + .008 * np.sin(t * .9); dy = (1 - u) * 1650 + 44 + 3 * np.sin(t * 1.7); ro = np.deg2rad((1 - u) * 7 + .25 * np.sin(t * 1.1)); c, z = np.cos(ro) * s, np.sin(ro) * s; M = np.float32([[c, -z, 540 - c * 540 + z * 1300], [z, c, 1300 - z * 540 - c * 1300 + dy]]); K = cv2.warpAffine(K, M, (L, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT); vd = abs(monte(t + .5 / IPS, a0, a1) - monte(t - .5 / IPS, a0, a1)) * 1650 * .85
    if vd > 3: K = cv2.filter2D(K.astype(np.float32), -1, noyau(vd)[:, None], borderType=cv2.BORDER_REPLICATE)   # flou de mouvement continu
    f = dou((t - a0) / .30) * (1 - dou((t - a1) / .22)); g = cv2.resize(A, (L // 6, H // 6), interpolation=cv2.INTER_AREA); g = cv2.resize(cv2.GaussianBlur(g, (0, 0), .4 + 6 * f), (L, H)); B = (A * (1 - f) + g * f) * (1 - .42 * f); o = cv2.resize(cv2.GaussianBlur(cv2.resize(K[..., 3], (L // 8, H // 8)), (0, 0), 7), (L, H))[..., None]; B = B * (1 - .45 * o)
    lu = E[60:1000:40, ::40].mean() / 255; B = B + cv2.resize(cv2.GaussianBlur(cv2.resize(K[..., 3], (L // 12, H // 12)), (0, 0), 16), (L, H))[..., None] * np.float32([.045, .055, .075]) * lu; return B * (1 - K[..., 3:]) + K[..., :3]
MEMO = {}
# ---------- titres ----------
TI = {f't{i}': png(f'c-t{i}') for i in range(1, 16)}; TI['z'] = png('c-z'); TI['m'] = png('c-m'); Yt = 262
F2, F4, F7 = V['F2'], V['F4'], V['F7']
TITRES = [('t1', -1, T['eclair'] - .02, 300), ('t2', T['camion'] + .22, T['tel1'], 190), ('t3', T['tel1'] + .12, T['rien'], 200), ('t4', T['rien'] + .16, T['vides'][0] - .06, 206), ('t5', T['efface'] + .04, T['choix'], 200), ('t6', T['choix'] + .06, T['envoyer'] - .06, 124), ('t7', T['envoyer'] - .02, T['matin'], 124),
          ('t8', T['matin'] + .06, T['arrive'] + .30, 230), ('t9', T['gare'] - .02, T['enface'], 170), ('t10', T['enface'], V['A1'] - .06, 150), ('t11', V['A1'] - .04, F7 - .05, 190), ('t12', F7 - .02, T['adresse'], 190), ('t13', T['adresse'], T['tel2'] + .05, 210), ('t14', T['tel2'] + .10, T['site1'], 124), ('t15', T['prix'], T['noir'], 226), ('m', T['prix'] + .12, T['arza'], 158), ('t1', T['noir'], 999, 300)]
def coller(I, q, x, y, a=1., s=1., cx=None):
    h, w = q.shape[:2]; cx = w / 2 if cx is None else cx; M = np.float32([[s, 0, x - cx * s + 0], [0, s, y - h / 2 * (s - 1)]]); r = cv2.warpAffine(q * [1, 1, 1, 1] if 0 else np.dstack([q[..., :3] * q[..., 3:], q[..., 3]]), M, (L, H), flags=cv2.INTER_LINEAR); k = r[..., 3:] * a; return I * (1 - k) + np.clip(r[..., :3], 0, 1) * a
def titres(I, t):
    for n, a, b, y in TITRES:
        if n == 't15': y += 40 * dou((t - T['fin3d'] - .04) / .30) - 84 * dou((t - T['arza'] + .10) / .42)
        if a <= t < b: x = t - a; k = 1. if a < 0 or n == 't1' else sort(x / .10); s = 1. if n == 't1' else 1 + .10 * np.exp(-x * 26) * (1 if n in ('t15', 't13', 't8') else .5); I = coller(I, TI[n], L / 2, y + (1 - k) * 22, k, s)
    if T['arza'] <= t < T['noir']: x = t - T['arza']; I = I * (1 - .55 * sort(x / .25) * np.clip((YY - 1120) / 130, 0, 1) * np.clip((1700 - YY) / 260, 0, 1))[..., None]; I = coller(I, TI['z'], L / 2, 1186 + (1 - sort(x / .16)) * 60, sort(x / .10), .88)
    return I
# ---------- enchaînement ----------
def brut(t):
    t = t % T['fin']
    if t >= T['noir']: return salon(t - T['fin'])
    if t < T['eclair'] - .0: return salon(t)
    if T['tel1'] <= t < T['matin']: return salon(t)   # derrière le téléphone : chez elle
    if t < T['arrive']: return camion(t)
    if t < T['enface']: return arrivee(t)
    if t < T['adresse']: return enface(t)
    if t < T['fin3d']: return adresse(min(t, T['tel2'] + .3))
    return flanc(t)
def image(t):
    t = t % T['fin']
    fige = T['tel1'] + .4 < t < T['matin'] - .02 or T['tel2'] + .4 < t < T['fin3d'] - .02   # derrière le téléphone, le fond flou ne bouge plus
    if fige:
        k = 'nuit' if t < T['matin'] else 'jour'
        if ('f', k) not in FOND: FOND[('f', k)] = courbe(halo(brut(T['tel1'] + .42 if k == 'nuit' else T['tel2'] + .29))) * VI
        A = FOND[('f', k)]
    else: A = courbe(halo(brut(t))) * VI
    if T['tel1'] <= t <= T['matin'] + .24: A = telephone(A, t, T['tel1'], T['matin'])
    if T['tel2'] <= t <= T['fin3d'] + .24: A = telephone(A, t, T['tel2'], T['fin3d'])
    A = titres(A, t); g = np.random.default_rng(int(t * IPS) % 997).normal(0, .0075, (H // 2, L // 2)).astype(np.float32); return A + cv2.resize(g, (L, H))[..., None]
FOND = {}
VITES = [(0., .30, 8), (T['zoom'], .17, 28), (T['plonge'], .20, 34), (T['poing'], .12, 6), (T['retour'], .20, 5), (T['camion'] - .001, .20, 44), (T['aimant'] - .12, .12, 40), (T['adresse'], .16, 28)]
def sous(f):
    t = f / IPS
    n = max([k for a, d, k in VITES if a <= t < a + d], default=1)
    w = noyau(n); return image(t) if n == 1 else sum(lin(np.clip(image(t + ((k + .5) / n - (0 if t == 0 else .5)) * .95 / IPS), 0, 1)) * w[k] for k in range(n)) ** (1 / 2.2)
if __name__ == '__main__':
    d, q = sys.argv[1], sys.argv[2]; N = round(T['fin'] * IPS); F = range(*[int(x) for x in q.split(':')]) if ':' in q else [round(float(x) * IPS) for x in q.split(',')]; os.makedirs(d, exist_ok=True) if not d.endswith('.mp4') else os.makedirs(os.path.dirname(d), exist_ok=True); tube = None
    if d.endswith('.mp4'): pas = F.step if isinstance(F, range) else 1; tube = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{L}x{H}', '-r', str(IPS / pas), '-i', '-', *(['-vf', f'scale={os.environ["LARG"]}:-2'] if os.environ.get('LARG') else []), '-c:v', 'libx264', '-preset', os.environ.get('PRES', 'veryfast'), '-crf', os.environ.get('CRF', '10'), '-pix_fmt', 'yuv420p', d], stdin=subprocess.PIPE)
    for f in F:
        if f >= N: break
        I = (np.clip(sous(f), 0, 1) * 255 + .5).astype(np.uint8)
        if tube: tube.stdin.write(I.tobytes())
        else: cv2.imwrite(f'{d}/{f:04d}.jpg', I[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 94])
        print(f, flush=True)
    if tube: tube.stdin.close(); tube.wait()
