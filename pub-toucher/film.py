"""Montage image par image de « C'est un site. Cogne. » : un vrai téléphone posé devant un vrai mur ; ce qu'on touche sur l'écran arrive dans la pièce.
film.py <dossier> [k:N:4 | t1,t2,…] ; images 1080×1920, 60 i/s. Décor : scene3d/decor.py (une image par lumière), pages : filme.cjs, sac : sac-film.cjs, textes : textes.cjs, temps : temps.py"""
import json, os, sys
import cv2, numpy as np
sys.path.insert(0, '/home/user/ArzaUI/portfolio-sites/tools'); from circuits import lis
import subprocess
cv2.setNumThreads(2); ICI = os.path.dirname(os.path.abspath(__file__)); R = '/home/user/pub3d/toucher/'; Q = R + 'seq/'; L, H, IPS = 1080, 1920, 60; SW, SH = 1296, 2304
T = json.load(open(ICI + '/temps.json')); N = round(T['fin'] * IPS); rnd = np.random.default_rng(3)
born = lambda x, a=0., b=1.: min(b, max(a, x)); dou = lambda x: (lambda u: u * u * (3 - 2 * u))(born(x)); sort = lambda x: 1 - (1 - born(x)) ** 3; ent = lambda x: born(x) ** 3
lin = lambda x: np.power(np.maximum(x, 0), 2.2); aff = lambda x: np.power(np.clip(x, 0, 1), 1 / 2.2)
def ress(x, f=2.2, a=5.5): return 0. if x <= 0 else 1 - np.exp(-a * x) * np.cos(f * 6.283 * x)
def courbe(x): x = np.maximum(x, 0); x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); return np.power(np.clip(x, 0, 1), 1 / 2.2)
def exr(n):
    p = f'{R}{n}.npy'
    if not os.path.exists(p): np.save(p, np.nan_to_num(lis(f'{R}{n}.exr')).astype(np.float16))
    return np.load(p).astype(np.float32)
def exr4(n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{R}{n}.exr', '-f', 'rawvideo', '-pix_fmt', 'gbrapf32le', '-'], capture_output=True).stdout, np.float32).reshape(4, SH, SW)[[2, 0, 1, 3]].transpose(1, 2, 0).copy()
def png(p):
    a = cv2.imread(p, -1).astype(np.float32) / 255; a = a if a.shape[2] == 4 else np.dstack([a, np.ones(a.shape[:2], np.float32)]); a = a[..., [2, 1, 0, 3]]; a[..., :3] *= a[..., 3:]; return a   # prémultiplié
P = {k: exr(k) for k in ('fenetre', 'ampoule', 'ecran')}; C = {k: exr(k + '-c') for k in ('fenetre', 'ampoule')}; TEL = {k: exr4(k + '-tel') for k in ('fenetre', 'ampoule')}
RP = json.load(open(R + 'reperes.json')); Y, X = np.mgrid[0:SH, 0:SW].astype(np.float32)
# ---------- l'ampoule : filament fin, tenu par deux tiges, à la place de celui de la 3D ----------
BX, BY = RP['ampoule'][0] * SW, RP['ampoule'][1] * SH + 32; _z = 170; _x0, _y0 = int(BX) - _z, max(0, int(BY) - _z); _w, _h = min(SW, _x0 + 2 * _z) - _x0, 2 * _z
def _trait(pts, ep): o = np.zeros((_h * 4, _w * 4), np.uint8); cv2.polylines(o, [np.round((np.float32(pts) - [_x0, _y0]) * 4 * 16).astype(np.int32)], False, 255, max(1, round(ep * 4)), cv2.LINE_AA, 4); return cv2.GaussianBlur(cv2.resize(o, (_w, _h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255, (0, 0), .9)
_u = np.linspace(0, 1, 240); FILA = _trait(np.stack([BX - 40 + 80 * _u, BY + 6 - 30 * np.sin(_u * np.pi) ** .5 * 0 - 26 * np.cos(_u * 2 * np.pi * 3.5)], -1), 1.7); TIGE = np.maximum(_trait([(BX - 12, BY - 150), (BX - 14, BY - 88), (BX - 40, BY - 20)], 2.), _trait([(BX + 12, BY - 150), (BX + 14, BY - 88), (BX + 40, BY + 32)], 2.))
def ampoule_propre(S, allume):
    z = S[_y0:_y0 + _h, _x0:_x0 + _w]; g = z.mean(-1); d = np.hypot(X[_y0:_y0 + _h, _x0:_x0 + _w] - BX, Y[_y0:_y0 + _h, _x0:_x0 + _w] - BY)
    m = ((g > np.percentile(g[d < 130], 60) * 2.2) if allume else (cv2.morphologyEx(g, cv2.MORPH_CLOSE, np.ones((19, 19))) - g > .22 * cv2.morphologyEx(g, cv2.MORPH_CLOSE, np.ones((19, 19))))) & (d < (110 if allume else 88)); m = cv2.dilate(m.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (27, 27) if allume else (9, 9)))
    c = np.clip(z, 0, None); f = (1 - m).astype(np.float32)[..., None]; n = p = 0.   # trou rebouché par la moyenne des bords, du plus proche au plus loin, puis fondu
    for s_, w_ in ((5, 1.), (10, .1), (20, .01), (42, .001)): n = n + w_ * cv2.GaussianBlur(c * f, (0, 0), s_); p = p + w_ * cv2.GaussianBlur(f, (0, 0), s_)[..., None]
    a = np.clip(cv2.GaussianBlur(cv2.dilate(m, np.ones((13, 13))).astype(np.float32), (0, 0), 11 if allume else 5), 0, 1)[..., None]; r = cv2.GaussianBlur(n / np.maximum(p, 1e-6), (0, 0), 7 if allume else 3); z[:] = r * a + (c * f + r * (1 - f)) * (1 - a); return m
for _S in (P['fenetre'], C['fenetre']): ampoule_propre(_S, 0); z = _S[_y0:_y0 + _h, _x0:_x0 + _w]; b_ = z.mean() ; z *= 1 - .74 * np.maximum(FILA, TIGE * .8)[..., None]; z += FILA[..., None] * np.float32([.10, .085, .065]) * b_ * 1.6
for _S in (P['ampoule'], C['ampoule']): ampoule_propre(_S, 1); z = _S[_y0:_y0 + _h, _x0:_x0 + _w]; z *= 1 - .6 * TIGE[..., None]; z += (FILA * 5 + cv2.GaussianBlur(FILA, (0, 0), 4) * 1.8 + cv2.GaussianBlur(FILA, (0, 0), 16) * 2.6 + cv2.GaussianBlur(FILA, (0, 0), 38) * 2.6)[..., None] * np.float32([1., .72, .36])
# ---------- le mur : chaque pixel connaît son carreau ----------
MU = cv2.getPerspectiveTransform(np.float32([[-.10, .30], [.10, .30], [.10, 0], [-.10, 0]]), np.float32(np.float32(RP['mur']) * [SW, SH])).astype(np.float64); INV = np.linalg.inv(MU)
w_ = INV[2, 0] * X + INV[2, 1] * Y + INV[2, 2]; wx = (INV[0, 0] * X + INV[0, 1] * Y + INV[0, 2]) / w_; wz = (INV[1, 0] * X + INV[1, 1] * Y + INV[1, 2]) / w_; PA = .0205; ci = np.floor(wx / PA + .5); cj = np.floor((wz - .006) / PA)
al = rnd.random((90, 90)).astype(np.float32)[(cj.astype(int) + 20) % 90, (ci.astype(int) + 45) % 90]; ARR = np.hypot(ci * PA - 0, cj * PA - .085) / .52 + al * .26; _zt = np.clip((1020 - X) / 90, 0, 1) * np.clip((590 - Y) / 60, 0, 1) * np.clip((Y - 170) / 50, 0, 1); _zc = _zt > .02; ARR = ARR.astype(np.float32); _med = float(np.median(ARR[_zc])); ARR = (ARR * (1 - _zt) + (.03 + (ARR - ARR[_zc].min()) * .16) * _zt).astype(np.float32); MURM = np.clip((wz + .001) / .002, 0, 1).astype(np.float32)[..., None]
# ---------- textes : peints sur le mur, chacun avec les lettres de son site ----------
BL, PR, CR, JA, CH = (.06, .10, .52), (.20, .035, .15), (.93, .89, .80), (1., .60, .06), (1., .74, .40); CL, JL = (1.62, 1.55, 1.40), (1.70, 1.08, .10)
TX = dict(boxe=(BL, 66, 236, .86), parfum=(PR, 66, 190, .92), bains=(CR, 66, 186, .92), elec=(CH, 66, 186, .92), site=(CL, 66, 172, .74), prix=(CL, 66, 226, .68), compris=(JL, 66, 386, .78), toi=(CL, 66, 202, .80), metier=(JL, 66, 288, .78), arza=(CL, 68, 148, .90), cta=(CL, 68, 402, .92), cible=(BL, 68, 180, .92)); IT = {k: png(f'{ICI}/public/t-{k}.png') for k in TX}; DEM = png(f'{ICI}/public/t-demo.png')
HT = 1200
def textes(S, lum, t, carr):
    for n, a, b in T['textes']:
        if not a <= t < b: continue
        c, x0, y0, s = TX[n]; q = IT[n][..., 3]; k = sort((t - a) / .12); z = s * 1.2 * (1 + .05 * (1 - k)); m = cv2.warpAffine(q, np.float32([[z, 0, x0 * 1.2], [0, z, y0 * 1.2 - 10 * (1 - k)]]), (SW, HT), flags=cv2.INTER_AREA)[..., None] * born((t - a) / .05) * born((b - t) / .04)
        g = np.clip(lum[:HT] / (cv2.GaussianBlur(lum[:HT], (0, 0), 14) + 1e-4), .55, 1.5)[..., None]; c = np.float32(c)
        if n in ('elec',): S[:HT] = S[:HT] * (1 - .8 * m) + m * c * .80 * g; h = cv2.GaussianBlur(cv2.resize(m[..., 0], None, fx=.25, fy=.25), (0, 0), 14); S[:HT] += cv2.resize(h, (SW, HT))[..., None] * c * .10
        elif n == 'bains':   # encre sombre sur le plâtre, qui devient claire carreau par carreau
            e = 0. if carr is None else dou((t - T['pose'] - .10) / .05); o = cv2.warpAffine(cv2.GaussianBlur(m[..., 0], (0, 0), 7), np.float32([[1, 0, 4], [0, 1, 7]]), (SW, HT))[..., None]; S[:HT] *= 1 - .5 * e * o; S[:HT] = S[:HT] * (1 - m) + m * (np.minimum(S[:HT], 1.4) * np.float32([.05, .17, .11]) * 1.2 * (1 - e) + e * c * (.62 * np.clip(g, .85, 1.12) + .9 * cv2.GaussianBlur(lum[:HT], (0, 0), 40)[..., None]))
        elif c[0] > .5: o = cv2.warpAffine(cv2.GaussianBlur(m[..., 0], (0, 0), 7), np.float32([[1, 0, 5], [0, 1, 8]]), (SW, HT))[..., None]; S[:HT] *= 1 - .55 * o; S[:HT] = S[:HT] * (1 - m) + m * c * (.80 * np.clip(g, .88, 1.10) + .8 * cv2.GaussianBlur(lum[:HT], (0, 0), 40)[..., None])
        else: S[:HT] = S[:HT] * (1 - m) + m * np.minimum(S[:HT], 1.4) * c * 1.25
# ---------- lumières ----------
def lum_f(t):   # la fenêtre : le jour, un petit nuage, puis la nuit d'un coup
    if t < T['nuit']: return 1.
    if t >= T['plein2'] - .02: return 1.
    return .095 + .905 * np.exp(-(t - T['nuit']) / .055)
def lum_a(t):
    x = t - T['clac']
    y = t - T['faux']   # elle grésille, sans prendre
    if x < 0 and (0 <= y < .05 or .13 <= y < .16): return .20 if y < .05 else .11
    if x < 0 or t >= T['plein2'] - .02: return 0.
    return float([1.25, .15, 1.1][min(2, int(x / .05))] if x < .15 else 1. + .35 * np.exp(-(x - .15) * 7) + sum(g * np.exp(-(t - a) * 9) for a, g in ((T['prix'], .30), (T['compris'], .20)) if t >= a))
# ---------- pages du téléphone ----------
PG = {}
def page(n, f):
    p = f'{Q}{n}/{f:04d}.jpg'
    if p not in PG:
        if len(PG) > 12: PG.pop(next(iter(PG)))
        PG[p] = cv2.cvtColor(cv2.imread(p), cv2.COLOR_BGR2RGB).astype(np.float32) / 255
    return PG[p]
PW, PH = 810, 1750
def glisse(a, b, u):   # on balaie : la page suivante pousse l'autre, avec un filet sombre entre les deux
    x = int(round(PW * u)); o = np.zeros((PH, PW, 3), np.float32) + .05
    if x < PW: o[:, :PW - x] = a[:, x:]
    if x > 14: o[:, PW - x + 14:] = b[:, :x - 14]
    return o
_k = 1296 / 892; _s = cv2.cvtColor(cv2.imread(f'{Q}fumee/0055.jpg'), cv2.COLOR_BGR2RGB).astype(np.float32)[round(422.3 * _k):round(1296.8 * _k), round(243.4 * _k):round(648.6 * _k)] / 255; NOM = page('parfum', 0) * cv2.resize(_s, (PW, PH), interpolation=cv2.INTER_CUBIC)   # à la fin, la page défile avec son nom en fumée
def lisse(o, t):
    for d, w in ((T['glisse1'], .34), (T['nuit'], .30), *((x, .30) for x in T['defile'])):
        if d - .01 < t < d + .33: v = abs(sort(born((t + .55 / IPS - d) / w)) - sort(born((t - d) / w))) * PW / 18; return cv2.GaussianBlur(o, (0, 0), sigmaX=v * .55, sigmaY=.01) if v > .8 else o
    return o
def etat(n, t):
    if n == 'boxe': return page('boxe', 0 if t > T['fin'] / 2 else 1 if t < T['h2'] else 2)
    if n == 'parfum': return page('parfum', 0) if t < T['nuit'] else NOM
    if n == 'bains': return page('bains', int(born((t - T['pose']) * 60 + 1, 0, 63)) if t < T['defile'][0] - .3 else 63)
    return page('elec', int(born((t - T['clac']) * 60 + 1, 0, 45)))
def ecran(t):
    if t < T['plein1'] or t >= T['plein2']: return etat('boxe', t)
    S = [('parfum', T['glisse1'], .34, 'bains'), ('bains', T['nuit'], .30, 'elec')] + [(a, d, .30, b) for (a, b), d in zip((('elec', 'bains'), ('bains', 'parfum'), ('parfum', 'boxe')), T['defile'])]; c = 'parfum'
    for a, d, dur, b in S:
        if t < d: return etat(a, t)
        if t < d + dur: return glisse(etat(a, t), etat(b, t), sort((t - d) / dur))
        c = b
    return etat(c, t)
yy, xx = np.mgrid[0:PH, 0:PW].astype(np.float32); rr = 96; dx = np.maximum(np.abs(xx - PW / 2) - PW / 2 + rr, 0); dy = np.maximum(np.abs(yy - PH / 2) - PH / 2 + rr, 0); ARC = np.clip(rr - np.hypot(dx, dy) + .5, 0, 1); COINS = np.float32(RP['ecran']) * [SW, SH]; REFL = np.clip(1 - np.abs((xx * .8 + yy * .35) - 760) / 260, 0, 1)[..., None] ** 2 * .020
# ---------- caméra : avance douce, coups dans l'image ; repère = image 1080 × 1920 ----------
KZ = [(0, 1.055), (T['h2'], 1.02), (T['charge'], 1.0), (T['plein1'], 1.05), (T['fum'], 1.02), (T['glisse1'], 1.035), (T['pose'], 1.0), (T['nuit'], 1.03), (T['clac'], 1.0), (T['prix'], 1.045), (T['toi'], 1.0), (T['plein2'], 1.04), (T['fin'], 1.055)]; from scipy.interpolate import PchipInterpolator; ZO = PchipInterpolator(*zip(*KZ))
CH_ = [(0, 13, (-.7, -.7)), (T['h2'], 15, (-.6, -.8)), (T['fin'], 13, (-.7, -.7)), (T['cogne'], 15, (-.6, -.8)), (T['clac'], 5, (0, 1)), (T['site'], 4, (0, 1)), (T['prix'], 9, (0, 1)), (T['compris'], 6, (0, 1))] + [(T['pose'] + .05 * i, 3, (rnd.uniform(-1, 1), rnd.uniform(-1, 1))) for i in range(7)]
def cam(t):
    z = float(ZO(born(t, 0, T['fin']))); ex = ey = 0.
    for d, a, v in CH_:
        x = t - d
        if 0 <= x < .5: k = a * np.exp(-x * 11) * np.sin(x * 62 + .9); ex += k * v[0]; ey += k * v[1]
    return np.float64([[z, 0, 200 * (1 - z) + ex], [0, z, 900 * (1 - z) + ey], [0, 0, 1]])
def tel_m(t):   # le téléphone encaisse : il bascule autour de son pied
    g = 0.
    for d, a in ((0, -.020), (T['h2'], -.024), (T['fin'], -.020), (T['cogne'], -.022), (T['clac'], .004), (T['pose'], .004)):
        x = t - d
        if 0 <= x < .9: g += a * np.exp(-x * 6) * np.sin(x * 34 + .5)
    cx, cy = 540 * 1.2, RP['table'][1] * SH; c, s = np.cos(g), np.sin(g); k = 1 - abs(g) * .5; return np.float64([[c * k, -s, cx - c * k * cx + s * cy], [s, c * k, cy - s * cx - c * k * cy], [0, 0, 1]])
AG = np.diag([1 / 1.2, 1 / 1.2, 1.])   # décor (1296 × 2304) → repère image
# ---------- mains ----------
GA, IN = png(R + 'gant-long.png'), png(R + 'index-long.png'); JG, JI = json.load(open(R + 'gant.json')), json.load(open(R + 'index.json')); MAIN = json.load(open(R + 'sac-main.json')) if os.path.exists(R + 'sac-main.json') else {}
def pose_sprite(I, q, j, x, y, s, rot, M, lum, ombre=(16, 22, .34, 13), flou=None):
    """sprite tenu par son point de contact ; flou = [(x, y, rot)…] des sous-images"""
    P_ = flou or [(x, y, rot)]; a = np.zeros((H, L, 4), np.float32)
    for x, y, rot in P_: c, n = np.cos(rot) * s, np.sin(rot) * s; A = np.float64([[c, -n, x - c * j['x'] + n * j['y']], [n, c, y - n * j['x'] - c * j['y']], [0, 0, 1]]); a += cv2.warpAffine(q, (M @ A)[:2], (L, H), flags=cv2.INTER_AREA) / len(P_)
    if ombre: o = cv2.resize(cv2.GaussianBlur(cv2.resize(a[..., 3], (L // 4, H // 4)), (0, 0), ombre[3] / 4 * 1.6), (L, H)); o = cv2.warpAffine(o, np.float32([[1, 0, ombre[0]], [0, 1, ombre[1]]]), (L, H))[..., None]; I = I * (1 - ombre[2] * o)
    return I * (1 - a[..., 3:]) + np.clip(a[..., :3] * lum, 0, 1)
def gant(t):   # (x, y, rot, visible) : arrive d'en bas à droite, touche, repart
    r = None
    for d in (0, T['h2'], T['cogne'], T['fin']):
        x = t - d
        if -.17 <= x < .30:
            f = str(int(born(round((d if d < T['fin'] else 0) * 60), 0, N - 1))); px, py = MAIN.get(f, [600, 900])[:2]
            if x < 0: k = (-x / .17) ** 1.25
            elif x < .035: k = 0.
            else: k = dou((x - .035) / .26) * 1.0
            en = -18 * np.exp(-((x - .015) / .03) ** 2); r = (px + 30 + 560 * k + en * .4, py + 20 + 900 * k + en, .10 + .30 * k)
    return r
def doigt(t):
    """le doigt sur l'écran : fumée (suit T['chemin']), pastille verte, disjoncteur, trois balayages"""
    K = [(T['fum'] - .34, 1000, 2060), (T['fum'], *(np.array(T['chemin'][0]) * [L, H]))]; n = len(T['chemin']); a, b = T['fum'], T['fum'] + (n - 1) / 60
    if a - .34 <= t < a: u = sort((t - a + .34) / .34); return K[0][1] + (K[1][1] - K[0][1]) * u, K[0][2] + (K[1][2] - K[0][2]) * u
    if a <= t <= b: i = (t - a) * 60; k = int(born(i, 0, n - 2)); u = i - k; p = np.array(T['chemin'][k]) * (1 - u) + np.array(T['chemin'][k + 1]) * u; return tuple(p * [L, H])
    P_ = [(b, *(np.array(T['chemin'][-1]) * [L, H])), (T['glisse1'] - .03, 700, 1010), (T['glisse1'] + .16, 380, 990), (T['glisse1'] + .30, 520, 1500), (T['pose'] - .16, 372, 1440), (T['pose'] - .02, 357, 1412), (T['pose'] + .09, 357, 1412), (T['pose'] + .50, 900, 2060)]
    P2 = [(T['nuit'] + .22, 900, 2060), (T['nuit'] + .56, 640, 1360), (T['clac'] - .30, 520, 1330), (T['clac'] - .16, 455, 1290), (T['clac'] - .02, 437, 1212), (T['clac'] + .05, 437, 1190), (T['clac'] + .14, 440, 1200), (T['clac'] + .50, 900, 2060)]
    D3 = T['defile']; P3 = [(D3[0] - .30, 1000, 2060)] + [z for d in D3 for z in ((d - .02, 690, 1120), (d + .16, 400, 1100), (d + .28, 430, 1190))] + [(D3[2] + .46, 900, 2100)]
    for Z in (P_, P2, P3):
        if Z[0][0] <= t <= Z[-1][0]: i = int(np.clip(np.searchsorted([z[0] for z in Z], t) - 1, 0, len(Z) - 2)); u = dou((t - Z[i][0]) / (Z[i + 1][0] - Z[i][0])); return Z[i][1] + (Z[i + 1][1] - Z[i][1]) * u, Z[i][2] + (Z[i + 1][2] - Z[i][2]) * u
    return None
SF = json.load(open('sac.json'))
def comble(d, f, M, n=12):
    """entre deux sous-images du sac, n positions de plus : la couture ne fait plus d'escalier"""
    z = SF.get(str(f)) or []
    if len(z) < 3: return d
    a, b = z[len(z) // 2 - 1], z[len(z) // 2]; pr = lambda q: (lambda k: (k, 540 + k * q['x'], 960 - k * q['y']))(2051.3 / max(.2, 4.66 - q['z']))   # la face visible du sac est 34 cm devant son axe
    (k0, x0, y0), (k1, x1, y1) = pr(a), pr(b); o = np.zeros_like(d); Mi = np.linalg.inv(M)
    if max(abs(x1 - x0), abs(y1 - y0), abs(k1 - k0) * .45) < 1.2: return d
    for i in range(n):
        u = ((i + .5) / n - .5) * 1.25; e = 1 + (k1 / k0 - 1) * u; A = np.float64([[e, 0, x0 + (x1 - x0) * u - e * x0], [0, e, y0 + (y1 - y0) * u - e * y0], [0, 0, 1]]); o += cv2.warpPerspective(d, M @ A @ Mi, (L, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) / n
    rs = min(9., abs(b['a'] - a['a']) * k0 * .30); return cv2.GaussianBlur(o, (0, 0), sigmaX=.4, sigmaY=rs) if rs > .8 else o   # ce que la rotation laisse en escalier
def sac(f):
    p = f'{Q}sac/{f:04d}'
    return (png(p + '-t.png'), png(p + '-d.png')) if os.path.exists(p + '-d.png') else None
GR = [cv2.resize(np.random.default_rng(i).normal(0, .010, (H // 2, L // 2)).astype(np.float32), (L, H))[..., None] for i in range(7)]
VI = (1 - .22 * np.clip(np.hypot((np.arange(L)[None] - L / 2) / 900, (np.arange(H)[:, None] - H / 2) / 1350), 0, 1.4) ** 2.6)[..., None].astype(np.float32)
def image(t):
    f = int(t * IPS + 1e-6) % N; lf, la = lum_f(t), lum_a(t); pg = ecran(t) if not any(d - .01 < t < d + .33 for d in (T['glisse1'], T['nuit'], *T['defile'])) else lisse(sum(ecran(t + k / 18 * .55 / IPS) for k in range(18)) / 18, t); teinte = lin(pg[::25, ::25]).mean((0, 1)); vert = T['pose'] <= t < T['plein2']; M = cam(t); MT = tel_m(t)
    F, A = P['fenetre'], P['ampoule']
    carr = None
    if vert:   # les carreaux se posent en vague depuis le téléphone, chacun avec un petit éclat
        x = t - T['pose']
        if x > 1.6: F, A = C['fenetre'], C['ampoule']; carr = MURM
        else: k = np.clip((x - ARR) / .045, 0, 1)[..., None]; carr = k * MURM; ec = np.exp(-np.maximum(x - ARR, 0) * 16)[..., None] * k; g = MURM * k + (1 - MURM) * dou(x / .9); F = F * (1 - g) + C['fenetre'] * g * (1 + .9 * ec * MURM); A = F
    S = F * (1.05 * lf) * (np.float32([1, 1, 1]) if lf > .5 else np.float32([.55, .72, 1.15]))
    if la > 0: S = S + A * (.95 * la)
    S = S + P['ecran'] * teinte * (.30 + .9 * (1 - lf) * (1 - .7 * min(la, 1))); lum = S.mean(2); textes(S, lum, t, carr)
    # le téléphone : cadre et verre éclairés comme la pièce, page par-dessus
    te = TEL['fenetre'][..., :3] * (1.05 * lf) + TEL['ampoule'][..., :3] * (.95 * la) + .004 * TEL['fenetre'][..., 3:]; te = np.dstack([te, TEL['fenetre'][..., 3]]); te = cv2.warpPerspective(te, MT, (SW, SH), flags=cv2.INTER_LINEAR); S = S * (1 - te[..., 3:]) + te[..., :3]
    I = courbe(S)
    if la > 0: d = np.hypot(X - BX, Y - BY); I = I + (np.exp(-(d / 120) ** 1.3) * .34 + np.exp(-(d / 420)) * .16)[..., None] * np.float32([1., .80, .48]) * min(la, 1.3)
    I = cv2.warpPerspective(I, M @ AG, (L, H), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REFLECT)
    PM = M @ AG @ MT @ cv2.getPerspectiveTransform(np.float32([[0, 0], [PW, 0], [PW, PH], [0, PH]]), COINS.astype(np.float32)); e = np.dstack([(pg + REFL * lf) * ARC[..., None], ARC]); e = cv2.warpPerspective(e, PM, (L, H), flags=cv2.INTER_AREA); I = I * (1 - e[..., 3:]) + e[..., :3]; zone = e[..., 3:]
    # la fumée : elle multiplie toute l'image, sort de l'écran avec le doigt, puis s'en va d'un souffle
    if T['plein1'] <= t < T['glisse1'] + .45:
        i = int(round((t - T['plein1']) * 60)); p = f'{Q}fumee/{i:04d}.jpg'
        if os.path.exists(p): u = born((t - T['glisse1']) / .42); s = cv2.cvtColor(cv2.imread(p), cv2.COLOR_BGR2RGB).astype(np.float32) / 255; z = 1080 / s.shape[1] * (1 + .25 * u); s = cv2.warpAffine(s, (M @ np.float64([[z, 0, 540 * (1 - (1 + .25 * u)) - 520 * u * u], [0, z, 960 * (1 - (1 + .25 * u)) - 90 * u], [0, 0, 1]]))[:2], (L, H), flags=cv2.INTER_LINEAR, borderValue=(1, 1, 1)); k_ = (1 - u) ** 1.2; I = I * (1 - (1 - s) * k_ * zone) if zone.max() > 0 else I; d_ = 1 - s.min(2, keepdims=True); c_ = np.clip((s - 1 + d_) / (d_ + 1e-3), 0, 1); lu = cv2.resize(cv2.GaussianBlur(cv2.resize(I.mean(2), (L // 8, H // 8)), (0, 0), 16), (L, H))[..., None]; pr_ = np.clip(cv2.resize(cv2.GaussianBlur(cv2.resize(zone[..., 0], (L // 8, H // 8)), (0, 0), 8), (L, H))[..., None] * 2.4 - .06, 0, 1); o_ = pr_ * (1 - zone) * k_ * np.clip(d_ * 1.25, 0, 1) ** 1.1 * .74; I = I * (1 - o_) + o_ * (.24 + .76 * c_) * np.clip(lu * 1.35 + .16, 0, .95)
    # le sac : découpé par l'écran tant qu'il est dedans, puis devant tout
    q = sac(f)
    if q is not None:
        x = (t - T['defile'][2]) / .30; G = np.float64([[1, 0, PW * (1 - sort(x)) * .6025 if 0 <= x < 1 else 0], [0, 1, 0], [0, 0, 1]]); a, d = [cv2.warpPerspective(z, M @ G, (L, H), flags=cv2.INTER_LINEAR) for z in q]; d = comble(d, f, M @ G) * (x >= 1 or x < 0); a = comble(a, f, M @ G); I = I * (1 - a[..., 3:] * zone) + a[..., :3] * zone; o = cv2.resize(cv2.GaussianBlur(cv2.resize(d[..., 3], (L // 8, H // 8)), (0, 0), 5), (L, H)); o = cv2.warpAffine(o, np.float32([[1, 0, 34], [0, 1, 40]]), (L, H))[..., None]; I = I * (1 - .42 * o) * (1 - d[..., 3:]) + d[..., :3]
    g = gant(t)
    if g and (abs(t - T['cogne']) < .32 or not (T['charge'] < t < T['plein2'])): I = pose_sprite(I, GA, JG, *g[:2], .62, g[2], M, 1.12, flou=[gant(t + k / 14 * .6 / 60) or g for k in range(14)])
    h = doigt(t)
    if h:
        z = [doigt(t + k / 12 * .5 / 60) or h for k in range(12)]; e_ = .50 + .55 * lf if la == 0 else .92; w = np.float32([1, 1, 1]) if lf > .5 else np.float32([1., .84, .62]) if la > 0 else np.float32([.62, .78, 1.1]) * .9
        I = pose_sprite(I, IN, JI, *h, .60, 0, M, w * e_, ombre=(12, 18, .30, 11), flou=[(*k, .0) for k in z])
    a = cv2.warpAffine(DEM, np.float32([[1, 0, 46], [0, 1, 560]]), (L, H), flags=cv2.INTER_AREA); I = I * (1 - a[..., 3:] * .0 - .92 * a[..., 3:]) + a[..., :3] * .92
    return I * VI
def sous(f): return image(f / IPS)
if __name__ == '__main__':
    d, q = sys.argv[1], sys.argv[2]; os.makedirs(d, exist_ok=True); F = range(*[int(x) for x in q.split(':')]) if ':' in q else [round(float(x) * IPS) for x in q.split(',')]
    for f in F:
        p = f'{d}/{f:04d}.jpg'
        if f >= N or (os.path.exists(p) and ':' in q): continue
        cv2.imwrite(p, cv2.cvtColor((np.clip(sous(f) + GR[f % 7], 0, 1) * 255 + .5).astype(np.uint8), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 97]); print(f, flush=True)
