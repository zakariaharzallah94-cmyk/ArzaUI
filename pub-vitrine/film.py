"""Montage image par image de « La seule vitrine éteinte de la rue » : lumières additionnées, caméra à parallaxe, passants, tableau, téléphone.
film.py <dossier> [de:à:pas | liste] ; images 1080×1920, 60 i/s. Les images 3D viennent de scene3d/passes.sh (/home/user/pub3d/vitrine), les textes de calques.cjs, les temps de temps.py"""
import json, os, sys
import cv2, numpy as np
sys.path.insert(0, '/home/user/ArzaUI/portfolio-sites/tools'); from circuits import lis
cv2.setNumThreads(2); ICI = os.path.dirname(os.path.abspath(__file__)); R = os.environ.get('PASSES', '/home/user/pub3d/vitrine/'); L, H, IPS = 1080, 1920, 60; rnd = np.random.default_rng(5)
T = json.load(open(ICI + '/temps.json')); C = 3; SW, SH = 1440, 2560
def exr(n):
    p = f'{R}{n}.npy'
    if not os.path.exists(p): np.save(p, cv2.resize(np.nan_to_num(lis(f'{R}{n}.exr')), (SW, SH), interpolation=cv2.INTER_AREA).astype(np.float16))
    return np.load(p).astype(np.float32)
def png(n): a = cv2.imread(f'{ICI}/public/{n}.png', -1).astype(np.float32) / 255; a = a if a.shape[2] == 4 else np.dstack([a, np.ones(a.shape[:2], np.float32)]); return a[..., [2, 1, 0, 3]]
born = lambda x, a=0., b=1.: min(b, max(a, x)); dou = lambda x: (lambda u: u * u * (3 - 2 * u))(born(x)); sort = lambda x: 1 - (1 - born(x)) ** 3; ent = lambda x: born(x) ** 3
def ress(x, f=2.2, a=5.5): return 0. if x <= 0 else 1 - np.exp(-a * x) * np.cos(f * 6.283 * x)
lin = lambda x: np.power(np.maximum(x, 0), 2.2)
# ---------- lumières : (circuit, allumage) ; petit raté d'allumage puis stabilisation, extinction nette à la fin ----------
NOMS = ['rue', 'enseigne', 'vitrine', 'boutique', 'ardoise', 'neon']; P = {n: exr(n) for n in NOMS}; PX = {n: exr(n + '-prix') for n in ('rue', 'enseigne')}
PR = np.load(R + 'prof.npy')[..., 0] if os.path.exists(R + 'prof.npy') else lis(R + 'prof.exr')[..., 0]; D = 1 / np.maximum(cv2.resize(PR, (SW, SH), interpolation=cv2.INTER_NEAREST), 1e-3); D = np.clip(D, 2.2, 14); D = cv2.GaussianBlur(cv2.erode(D, np.ones((9, 9))), (0, 0), 3)
def niv(n, t):
    q = T['coupure']; u = t - q
    if n == 'rue': return 1. - .12 * np.exp(-(u / .08) ** 2)
    if u < 0 or t >= T['noir']: return .06 if n == 'enseigne' and 0 <= t - T['noir'] < .075 else 1.   # avant la coupure et au retour : tout est allumé
    a = {'enseigne': 'c1', 'vitrine': 'c2', 'boutique': 'c2', 'ardoise': 'c3', 'neon': 'c4'}[n]; x = t - T[a]
    if x < 0: return float(np.exp(-u * 24) + .22 * (.13 < u < .17) * (n in ('enseigne', 'vitrine')))
    if n == 'enseigne' and abs(t - T['prix']) < .075: return .06
    if n == 'neon': return [1., .1, .85, .05, .3, 1.][min(5, int(x / .055))] * (1 - .05 * (np.sin(t * 71) > .86))
    if n == 'boutique': x -= .16
    return 0. if x < 0 else float(1.0 + .55 * np.exp(-x * 9) - .8 * (.045 < x < .075))
FORCE = {'rue': 1.42, 'enseigne': 1.25, 'vitrine': 1.0, 'boutique': 1.05, 'ardoise': 1.5, 'neon': 1.25}
# ---------- craie sur l'ardoise : coins relevés sur l'image à 540 px ----------
cr = png('craie')[..., 3]; h, w = cr.shape; K = SW / 540; coins = np.float32(T.get('ardoise', [[26, 531], [107, 531], [109, 645], [27, 646]])) * K
CRAIE = cv2.warpPerspective(cr, cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), coins), (SW, SH), flags=cv2.INTER_AREA); CRAIE = CRAIE * (.72 + .28 * cv2.resize(rnd.random((SH // 2, SW // 2)).astype(np.float32), (SW, SH)))
# ---------- textes éclairés sur le mur ----------
MUR = P['rue'].mean(2); GR = np.clip(MUR / (cv2.GaussianBlur(MUR, (0, 0), 26) + 1e-4), .45, 1.5) ** .8
TX = {f't{i}': png(f't{i}') for i in (0, 2, 3, 4, 5, 6, 7, 71, 72, 73, 8, 81, 82, 83)}; YM = 352
def mur(t, S):
    for n, a, b in T['textes']:
        if not a <= t < b: continue
        q = TX[n]; h, w = q.shape[:2]; z = 9.6 / (9.6 - (max(lisse(cam, q_)[0] for q_ in (max(a, 0) + .15, min(b, T['noir']))) if a < T['noir'] else lisse(cam, 0)[0])); XM = max(0, int(SW / 2 - 474 * SW / L / z)); w = min(w, SW - XM); q = q[:, :w]; y = int(YM + (430 - h) / 2); x = t - a; g = born(x / .05) * (1 + .5 * np.exp(-x * 14)) * (.45 if .07 < x < .10 else 1) * born((b - t) / .05)
        z = S[y:y + h, XM:XM + w]; k = (q[..., 3:] * g) * GR[y:y + h, XM:XM + w, None]; z *= 1 - .8 * q[..., 3:] * g; z += k * lin(q[..., :3]) * np.float32([.86, .80, .70])
        yo, xo = max(0, y - 60), max(0, XM - 60); halo = cv2.GaussianBlur(cv2.resize(cv2.copyMakeBorder(q[..., 3], 60, 60, 60, 60, cv2.BORDER_CONSTANT), None, fx=.25, fy=.25), (0, 0), 10); halo = cv2.resize(halo, (w + 120, h + 120)); zz = S[yo:yo + h + 120, xo:xo + w + 120]; zz *= 1 + .9 * g * halo[:zz.shape[0], :zz.shape[1], None]
def scene(t):
    S = np.zeros((SH, SW, 3), np.float32)
    for n in NOMS:
        v = niv(n, t) * FORCE[n]
        if v > .002: S += (PX[n] if n in PX and T['prix'] < t < T['noir'] + .04 else P[n]) * np.float32(v)
    S += S * CRAIE[..., None] * 16; mur(t, S); return S
# ---------- caméra : avance (mètres), décalage vertical (px) ----------
def cam(t): return float(np.interp(t, T['cam'][0], T['cam'][1])), float(np.interp(t, T['cam'][0], T['cam'][2]))
def lisse(f, t, w=.16): k = np.linspace(-1, 1, 9); g = np.exp(-(k * 1.6) ** 2); return tuple(float(z) for z in np.sum([np.array(f(t + a * w)) * b for a, b in zip(k, g)], 0) / g.sum())
YY, XX = np.mgrid[0:H, 0:L].astype(np.float32); X0 = (XX - L / 2) * SW / L; Y0 = (YY - H / 2) * SW / L
def vue(t):
    tz, sh = lisse(cam, t); S = scene(t); x, y = X0, Y0 - sh * SW / L; d = np.full((H, L), 9.6, np.float32)
    for _ in range(4): k = (d - tz) / d; mx = x * k + SW / 2; my = y * k + SH / 2; d = cv2.remap(D, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    k = (d - tz) / d; return cv2.remap(S, x * k + SW / 2, y * k + SH / 2, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT), tz, sh
# ---------- passants : silhouettes (Rocketbox, MIT), contours lissés par champ de distance ----------
im = cv2.imread('/home/user/ArzaUI/portfolio-sites/agence/img/marche.webp', -1)[..., 3]
def sdf(a): a = cv2.resize(a, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC); a = cv2.GaussianBlur(a, (0, 0), 2.4); b = (a > 127).astype(np.uint8); return cv2.distanceTransform(b, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - b, cv2.DIST_L2, 5)
MA = {l: [sdf(im[l * 200:(l + 1) * 200, i * 120:(i + 1) * 120]) for i in range(24)] for l in (0, 3)}
BRUIT = cv2.GaussianBlur(rnd.random((H, L)).astype(np.float32), (0, 0), 5); BRUIT = np.clip((BRUIT - .5) / BRUIT.std() * .2 + .5, 0, 1); PLI = cv2.GaussianBlur(cv2.resize(np.random.default_rng(9).random((44, 34)).astype(np.float32), (600, 720), interpolation=cv2.INTER_CUBIC), (0, 0), 4) - .5
def passant(I, l, phase, xm, prof, tz, sh, sens, force=1., tel_=0.):
    """xm : position en mètres ; prof : distance à la caméra d'origine ; sens -1 = marche vers la gauche"""
    phase, xm = float(phase), float(xm); i = phase % 24; a, b = int(i) % 24, (int(i) + 1) % 24; s = MA[l][a] * (1 - i % 1) + MA[l][b] * (i % 1); s = s if sens < 0 else s[:, ::-1]
    e = 1994 / (prof - tz); u = 1.74 * e / (177 * 4); cx = L / 2 + xm * e; pied = H / 2 + sh + (1.62 * e) * .985 + e * .02 * 0 - 0.021 * 1994 * 0; M = np.float32([[u, 0, cx - 60 * 4 * u], [0, u, pied - 194 * 4 * u]])
    f = cv2.warpAffine(s, M, (L, H), flags=cv2.INTER_LINEAR, borderValue=-99) * u; m = np.clip(f / 3.4 + .5, 0, 1)[..., None]
    ep = 30 * e / 316; hh_ = cv2.GaussianBlur(np.sqrt(np.maximum(1 - (1 - np.clip(f / ep, 0, 1)) ** 2, 0)) * ep * .9, (0, 0), 1.6); pli = cv2.warpAffine(PLI, np.float32([[e / 316, 0, cx - 300], [0, e / 316, pied - 700]]), (L, H)); hh_ = hh_ + pli * 5.5 * (m[..., 0] > .5)
    nx = -cv2.Sobel(hh_, cv2.CV_32F, 1, 0) / 8; ny = -cv2.Sobel(hh_, cv2.CV_32F, 0, 1) / 8; nn = np.sqrt(nx * nx + ny * ny + 1); nx, ny = nx / nn, ny / nn; dq = born((cx - 160) / 760); chaud = np.float32([.62, .33, .12]); hau = np.clip((pied - YY) / (1.74 * e), 0, 1)[..., None]; teint = np.where(hau > .88, np.float32([.030, .020, .014]), np.where(hau > .47, np.float32([.036, .046, .066]), np.float32([.020, .021, .026])))
    vol = teint * (np.float32([.34, .42, .62]) * (.55 + .45 * np.clip(-ny, 0, 1))[..., None] + chaud * 9 * (np.clip(nx - .15, 0, 1) ** 1.3 * (.10 + dq ** 1.5) + np.clip(-nx - .15, 0, 1) ** 1.3 * (.10 + (1 - dq) ** 1.5))[..., None])
    bord = np.exp(-np.maximum(f, 0) / 2.6)[..., None] * m; gx = cv2.Sobel(cv2.GaussianBlur(f, (0, 0), 2), cv2.CV_32F, 1, 0) / 8; dr = np.clip(-gx, 0, 1)[..., None]; ga = np.clip(gx, 0, 1)[..., None]; pr = born((cx - 250) / 830); fond = cv2.blur(I, (90, 90)); I = I * (1 - m * force) + m * force * (fond * .012 + vol * .13) + bord * (fond * .07 + np.float32([.62, .33, .12]) * force * (dr ** 1.5 * (.03 + .8 * pr ** 2) + ga ** 1.5 * (.03 + .8 * (1 - pr) ** 2)))
    M2 = np.float32([[u, 0, cx - 60 * 4 * u], [0, -u * .92, pied + 194 * 4 * u * .92]]); g = cv2.warpAffine(s, M2, (L, H), flags=cv2.INTER_LINEAR, borderValue=-99) * u; y0 = int(born(pied - 30, 0, H - 2)); y1 = min(H, y0 + 620); yy = YY[y0:y1]; ec = np.maximum(yy - pied, 0); on = np.sin(yy * .21) * 3.2 + np.sin(yy * .083 + 1.3) * 4.5 + (BRUIT[y0:y1] - .5) * 26
    g = cv2.remap(g, XX[y0:y1] + on * np.minimum(ec / 160, 1.4), yy + (BRUIT[y0:y1] - .5) * 18, cv2.INTER_LINEAR, borderValue=-99); g = np.clip(g / (5 + ec * .10) + .5, 0, 1) * np.clip(1 - ec / 560, 0, 1) ** .8 * (yy > pied - 5); co = np.exp(-((XX[y0:y1] - cx) / (.24 * e)) ** 2 - ((yy - pied - .02 * e) / (.045 * e)) ** 2); I = I.copy(); I[y0:y1] *= (1 - force * np.maximum(.86 * g, .72 * co))[..., None]
    if tel_ > 0:   # elle s'arrête et sort son téléphone : un petit écran, sa lueur sur les mains et le visage
        px, py = cx + sens * .19 * e, pied - 1.16 * e; r_ = np.hypot((XX - px) / 1.0, (YY - py + .10 * e) / 1.5) / e; I = I + tel_ * (np.exp(-(r_ / .17) ** 2)[..., None] * m * np.float32([.10, .14, .20]) * 1.1 + np.exp(-(r_ / .16) ** 2)[..., None] * np.float32([.10, .14, .20]) * .10); q_ = np.clip(.5 + .5 * (3.0 - np.abs((XX - px) * .92 - (YY - py) * .38)), 0, 1) * np.clip(.5 + (.055 * e - np.abs((YY - py) * .92 + (XX - px) * .38)), 0, 1); I = I * (1 - tel_ * q_[..., None]) + tel_ * q_[..., None] * np.float32([.75, .9, 1.15])
    return I
# ---------- tableau électrique ----------
TAB = [cv2.cvtColor(cv2.imread(f'{R}tab-{k}.png', -1), cv2.COLOR_BGRA2RGBA).astype(np.float32) / 255 for k in range(7)]; TH, TW = TAB[0].shape[:2]; BORDS = [0, int(TW * .3167), TW // 2, int(TW * .6833), TW]
DO = cv2.imread(R + 'doigt.png', -1)[..., [2, 1, 0, 3]].astype(np.float32) / 255; DO = np.dstack([lin(DO[..., :3]) * DO[..., 3:], DO[..., 3]]); DJ = json.load(open(R + 'doigt.json')); _y = int(np.flatnonzero(DO[..., 3].max(1) > .5)[0]); BOUT = (float(np.flatnonzero(DO[_y + 4, :, 3] > .5).mean()), float(_y))
def main(t, X, y, h, ppm):   # le bout du doigt : sous chaque manette, puis il la pousse
    lx = lambda j: X + (.18 - .0990 + j * .066) * ppm; bas = lambda a: y + h / 2 - (.004 + .0125 * (2 * a - 1) - .0125 - .008) * ppm * 1.03; C = [T[f'c{j + 1}'] for j in range(4)]; P = [(T['tab'] + .05, lx(0) + 190, H + 120)]
    for j, c in enumerate(C): P += [(c - .20, lx(j) + 10, bas(0) + 46), (c - .045, lx(j) + 4, bas(0)), (c + .055, lx(j) + 4, bas(1)), (c + .15, lx(j) + 8, bas(1) + 20)]
    P += [(T['tabfin'] + .05, lx(3) + 60, bas(0) + 110), (T['tabfin'] + .42, lx(3) + 220, H + 200)]; q = [p[0] for p in P]; i = int(np.clip(np.searchsorted(q, t) - 1, 0, len(P) - 2)); u = dou((t - q[i]) / (q[i + 1] - q[i])); return tuple(P[i][k] + (P[i + 1][k] - P[i][k]) * u for k in (1, 2))
def tableau(I, t):
    v = ress((t - T['tab']) * 1.0, 1.0, 6) if t < T['tabfin'] else 1 - ent((t - T['tabfin']) / .32)
    if v <= 0.01: return I
    q = TAB[0].copy()
    for j in range(4):
        x = (t - T[f'c{j + 1}'] + .035) * 60; k = int(born(x, 0, 6)); a, b = BORDS[j], BORDS[j + 1]; q[:, a:b] = TAB[k][:, a:b]
    sec = sum(np.exp(-(t - T[f'c{j + 1}']) * 22) * np.sin((t - T[f'c{j + 1}']) * 120) for j in range(4) if t > T[f'c{j + 1}']); w = 700; X = L - w - 80; s = w / TW; h = TH * s; y = H + 40 - (H + 40 - 1088) * v + 4 * sec; M = np.float32([[s, 0, X], [0, s, y]])
    pw = 58; px = X + w / 2; ya = int(born(y + h * .90, 0, H)); xa = int(px - pw / 2)   # le poteau d'acier qui porte le tableau
    if ya < H - 2: c = np.linspace(-1, 1, pw); pr_ = .020 + .16 * np.exp(-((c + .55) / .22) ** 2) + .05 * np.exp(-((c - .72) / .16) ** 2); pr_ = pr_[None, :, None] * np.float32([1.0, .72, .46]) * (.75 + .5 * BRUIT[ya:H, xa:xa + pw, None]) * np.clip(.12 + (YY[ya:H, xa:xa + pw, None] - y - h * .93) / 150, .12, 1); I = I.copy(); I[ya:H, xa - 34:xa + pw + 34] *= .55; I[ya:H, xa:xa + pw] = pr_
    r = cv2.warpAffine(q, M, (L, H), flags=cv2.INTER_AREA); r = cv2.GaussianBlur(r, (0, 0), .7); o = cv2.warpAffine(q[..., 3], np.float32([[s * 1.05, 0, X - w * .025], [0, s * 1.05, y - 6]]), (L // 1, H)); o = cv2.resize(cv2.GaussianBlur(cv2.resize(o, (L // 8, H // 8)), (0, 0), 5), (L, H))[..., None]
    lum = .52 + .16 * sum(t > T[f'c{j + 1}'] for j in range(4)); I = I * (1 - .72 * o) * (1 - r[..., 3:]) + lin(r[..., :3] / np.maximum(r[..., 3:], 1e-3)) * r[..., 3:] * lum * .8
    ppm = w / .36; k = ppm / DJ['ppm']; mx, my = main(t, X, y, h, ppm); g = cv2.warpAffine(DO, np.float32([[k, 0, mx - BOUT[0] * k], [0, k, my - BOUT[1] * k]]), (L, H), flags=cv2.INTER_AREA if k < 1 else cv2.INTER_LINEAR); om = cv2.warpAffine(cv2.GaussianBlur(g[..., 3], (0, 0), 6), np.float32([[1, 0, 24], [0, 1, 20]]), (L, H))[..., None]; return I * (1 - .74 * om * r[..., 3:]) * (1 - g[..., 3:]) + g[..., :3] * lum * .95
# ---------- pluie fine, halo, courbe ----------
G = rnd.random((260, 5))
def pluie(I, t, allume):
    m = np.zeros((H, L), np.float32)
    for x, y, v, a, z in G:
        s = 1500 + 1500 * v; yy = (y * 2300 + t * s) % 2300 - 200; xx = x * 1180 - 50 - yy * .035; n = int(24 + 60 * v); cv2.line(m, (int(xx * 8), int(yy * 8)), (int((xx - n * .035) * 8), int((yy + n) * 8)), float(.25 + .75 * a), 1 + (v > .8), cv2.LINE_AA, 3)
    m = cv2.GaussianBlur(m, (0, 0), .8)[..., None]; f = cv2.resize(cv2.blur(cv2.resize(I, (L // 8, H // 8)), (17, 17)), (L, H)); return I + m * (f * .55 + .0025)
def courbe(x): x = np.maximum(x, 0); x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); return np.power(np.clip(x, 0, 1), 1 / 2.2)
def halo(I): p = cv2.resize(I, (L // 4, H // 4), interpolation=cv2.INTER_AREA); e = np.maximum(p - .55, 0); e = np.minimum(e, 6); b = cv2.GaussianBlur(e, (0, 0), 5) * .5 + cv2.GaussianBlur(e, (0, 0), 22) * .5; return I + cv2.resize(b, (L, H)) * .16
VI = (1 - .30 * np.clip(np.hypot((XX - L / 2) / 900, (YY - H / 2) / 1350), 0, 1.4) ** 2.6)[..., None]
def rue(t):
    I, tz, sh = vue(t)
    for l, a, b, x0, v, prof, sens, arr in T['passants']:
        if not a <= t <= b: continue
        x = t - a; dx = v * x if arr is None or x < arr else v * arr + v * .28 * (1 - np.exp(-(x - arr) / .28)); ph = dx / T['pas'] * 24
        if arr is not None and x > arr - .1: but = round((v * (arr + .28) / T['pas'] * 24 - 11) / 12) * 12 + 11; q = dou((x - arr + .1) / .7); ph = ph * (1 - q) + but * q
        I = passant(I, l, ph, x0 + sens * dx, prof, tz, sh, sens, 1., 0.)
    I = pluie(I, t, 1); return tableau(halo(I), t)
# ---------- le téléphone ----------
BON, BOF = png('barre-on'), png('barre-off'); TET, BOU, BO2, SUI, DEM, ARZ, T9 = png('tete'), png('bouton'), png('bouton2'), png('suite'), png('demo'), png('arza'), png('t9'); RW, RH, RX, RY = 560, 1150, 250, 384
def coller(I, q, x, y, a=1., s=1.):
    M = np.float32([[s, 0, x], [0, s, y]]); r = cv2.warpAffine(q, M, (I.shape[1], I.shape[0]), flags=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC); k = np.clip(r[..., 3:], 0, 1) * a; c = np.clip(r[..., :3], 0, 1) if s == 1 and x == int(x) and y == int(y) else np.clip(r[..., :3] / np.maximum(r[..., 3:], 1e-3), 0, 1); return I * (1 - k) + c * k
def masque(x, y, w, h, r): dx = np.abs(XX - (x + w / 2)) - w / 2 + r; dy = np.abs(YY - (y + h / 2)) - h / 2 + r; return np.clip(.5 - (np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - r), 0, 1)[..., None]
def telephone(A, t):
    u = dou((t - T['tel']) / .46) if t < T['telfin'] else 1 - dou((t - T['telfin']) / .42)
    if u <= 0: return A
    w = L + (RW - L) * u; s = w / L; x = RX * u; y = RY * u; h = H + (RH - H) * u; r = 62 * u; e = w / RW; dep = float(np.interp(t, T['def'][0], T['def'][1])); dep = lisse(lambda q: (float(np.interp(q, T['def'][0], T['def'][1])),), t, .12)[0]
    E = np.ones((H, L, 3), np.float32) * np.float32([.957, .937, .894]); bas = min(936 * e + 170 * (1 - u) * e, H * s - 30 * u * s - 1 + 12 * (u < .02)); secou = 5 * np.sin((t - T['doigt']) * 95) * np.exp(-max(0, t - T['doigt'] - .30) * 9) * (t > T['doigt'] + .08) * u; x += secou; M = np.float32([[s, 0, x], [0, s, y - dep * e - 30 * u * s]]); a = cv2.warpAffine(A, M, (L, H), flags=cv2.INTER_AREA, borderValue=(0, 0, 0)); m = ((YY >= y - dep * e - 30 * u * s) & (YY < y - dep * e + bas))[..., None]; E = np.where(m, a, E)
    E = coller(E, SUI, x, y - dep * e + bas, 1, e); voile = np.clip(1 - (YY - y) / (150 * e), 0, 1)[..., None] * (YY >= y)[..., None]; E = E * (1 - .55 * voile * u); E = coller(E, TET, x, y + 6 * e, dou((u - .55) / .4), e); yb = y + h - 97 * e + (1 - dou((u - .6) / .4)) * 110 * e
    E = coller(E, BO2 if t > T['doigt'] + .03 else BOU, x, yb, 1, e)
    f = cv2.resize(cv2.GaussianBlur(cv2.resize(A, (L // 6, H // 6)), (0, 0), 7), (L, H)) * (1 - .62 * u); om = masque(x - 30, y + 30, w + 60, h + 50, 90); om = cv2.resize(cv2.GaussianBlur(cv2.resize(om, (L // 8, H // 8)), (0, 0), 6), (L, H))[..., None]; f = f * (1 - .6 * om * u)
    b = 15 * u; co = masque(x - b, y - b, w + 2 * b, h + 2 * b, r + b); c0 = masque(x - b + 2.5, y - b + 2.5, w + 2 * b - 5, h + 2 * b - 5, r + b - 2.5); met = np.float32([.36, .38, .42]) * (1 + .9 * np.exp(-((XX - x - w * .2 - (YY - y) * .25) / 160) ** 2))[..., None]; f = f * (1 - co) + co * (met * (1 - c0) + .012 * c0)
    q = masque(x, y, w, h, r); O = f * (1 - q) + E * q; k = dou((u - .7) / .3); O = coller(O, DEM, RX + (RW - DEM.shape[1]) / 2, RY + RH + 34, k); O = coller(O, T9, 60, 92 - (1 - k) * 30, k); z = t - T['doigt']   # le doigt vient appuyer sur « Appeler »
    if -.42 < z < .50:
        bx, by = RX + RW * .56, RY + RH - 50; v = dou((z + .42) / .40) if z < .12 else 1 - ent((z - .12) / .36); ap = 26 * np.exp(-(z / .06) ** 2); K_ = 1.32; mx, my = bx + 260 * (1 - v), by + 620 * (1 - v) + 34 - ap; g = cv2.warpAffine(DO, np.float32([[K_, 0, mx - BOUT[0] * K_], [0, K_, my - BOUT[1] * K_]]), (L, H), flags=cv2.INTER_LINEAR); om = cv2.warpAffine(cv2.GaussianBlur(g[..., 3], (0, 0), 14), np.float32([[1, 0, 22], [0, 1, 26]]), (L, H))[..., None]; O = O * (1 - .45 * om) * (1 - g[..., 3:]) + np.power(np.clip(g[..., :3] / np.maximum(g[..., 3:], 1e-3) * .95, 0, 1), 1 / 2.2) * g[..., 3:]
    return O
def image(t):
    t = t % T['fin']; A = courbe(rue(t)); A = A * VI; A = telephone(A, t)
    e = 1. if t < T['coupure'] or t >= T['c4'] + .08 else 0.; u = dou((t - T['tel']) / .25) if t < T['telfin'] else 1 - dou((t - T['telfin'] - .2) / .25); s = 1 + .05 * np.exp(-max(0, t - T['c4'] - .08) / .09) * (t >= T['c4'] + .08)
    if u < 1: q = BON if e else BOF; A = coller(A, q, 60 - 450 * (s - 1), 176 - 40 * (s - 1), 1 - u, s)
    if T['signe'] <= t < T['noir']: A = coller(A, ARZ, 690 + (1 - sort((t - T['signe']) / .3)) * -40, 392, dou((t - T['signe']) / .2))
    g = np.random.default_rng(int(t * IPS) % 997).normal(0, .0085, (H // 2, L // 2)).astype(np.float32); return A + cv2.resize(g, (L, H))[..., None]
def sous(f):
    t = f / IPS; vit = any(a - .02 < t < a + d for a, d in ((T['tel'], .5), (T['telfin'], .46)))
    if not vit: return image(t)
    return sum(lin(np.clip(image(t + k / 8 * .7 / IPS), 0, 1)) for k in range(8)) ** (1 / 2.2) / 8 ** (1 / 2.2)
if __name__ == '__main__':
    d, q = sys.argv[1], sys.argv[2]; os.makedirs(d, exist_ok=True); N = round(T['fin'] * IPS); F = range(*[int(x) for x in q.split(':')]) if ':' in q else [round(float(x) * IPS) for x in q.split(',')]
    for f in F:
        p = f'{d}/{f:04d}.jpg'
        if f >= N or (os.path.exists(p) and ':' in q): continue
        cv2.imwrite(p, cv2.cvtColor((np.clip(sous(f), 0, 1) * 255 + .5).astype(np.uint8), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 97]); print(f, flush=True)
