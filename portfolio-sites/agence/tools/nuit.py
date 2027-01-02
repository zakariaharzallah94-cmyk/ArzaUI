"""Paysages gravés de nuit : relief 3D, lune rasante, vraies ombres, traits clairs sur fond bleu. ECH=.5 python3 nuit.py <pourquoi|pourquoi-h|equipe|equipe-h|equipe-m|marche|cercle|puits> <L> <H> <sortie.webp>. cercle : GENS=<npz de debout.py>"""
import sys, os, cv2, numpy as np
f32 = np.float32; MODE = sys.argv[1]; E = float(os.environ.get('ECH', 1)); W, H = int(int(sys.argv[2]) * E), int(int(sys.argv[3]) * E); PX = H / 1000
G = 2600; X0, X1, Z0, Z1 = -60., 60., 0., 120.; gx, gz = np.meshgrid(np.linspace(X0, X1, G, dtype=f32), np.linspace(Z0, Z1, G, dtype=f32))
def bruit(x, z, s):
    n = np.random.default_rng(s).random((256, 256), f32); n = cv2.copyMakeBorder(n, 2, 2, 2, 2, cv2.BORDER_WRAP); return cv2.remap(n, (x % 256 + 2).astype(f32), (z % 256 + 2).astype(f32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
def dune(zc, haut, av, ar):
    d = gz - zc; u = np.where(d < 0, -d / av, d / ar); return haut * np.exp(-(np.sqrt(u * u + .012) - .11) * 1.05)
lune = None; centre = None; AS = W / H; hy, L = .66, np.array([.42, .20, .62]); oeil = np.array([0., 4.2, -3.]); fo = 1.12
# lune = (x en fraction de la largeur, hauteur au-dessus de l'horizon, rayon)
CAD = {'pourquoi': (21, .74, (.905, .60, .062)), 'pourquoi-h': (24, .74, (.76, .105, .075)), 'equipe': (27, .80, (.385, .635, .062)), 'equipe-m': (35, .80, (.80, .52, .085)), 'marche': (21, .655, (.5, .035, -.02)), 'equipe-h': (33, .70, (.80, .110, .070))}
if MODE in CAD:
    sd, hy, (lx, ly, lr_) = CAD[MODE]; lune = ((lx - .5) * AS, ly, lr_); b1 = bruit(gx * .035, gx * 0 + 3, sd) - .5; b2 = bruit(gx * .05, gx * 0 + 9, sd + 1) - .5; q = sd * .37; ax = lune[0] / fo; L = np.array([ax * .75 + (.22 if ax >= 0 else -.22), .19 + max(0, ly - .11) * .28, .62])
    h = dune(13 + 3 * np.sin(gx * .10 + q) + b1 * 5, 1.7 + .035 * gx * np.cos(q), 7, 3.4); h = np.maximum(h, dune(31 + 6 * np.sin(gx * .08 + q * 2) + b2 * 9, 3.9 * np.exp(-((gx + 13 * np.cos(q)) / 13) ** 2) + 1.2, 11, 7))
    h = np.maximum(h, dune(54 + 7 * np.sin(gx * .06 + q), 4.4 * np.exp(-((gx + 34) / 17) ** 2) + 3.8 * np.exp(-((gx - 38) / 13) ** 2) + .8, 13, 8)); h = np.maximum(h, dune(86 + 8 * np.sin(gx * .05), 3.2, 15, 10))
if MODE == 'marche': h = np.maximum(dune(13 + .5 * np.sin(gx * .10 + q) + b1 * 1.2, 1.7 + .02 * gx, 7, 3.4), dune(40 + 5 * np.sin(gx * .07), 1.5, 14, 9)); oeil[1] = 2.9; L = np.array([.30, .20, .62])
if MODE not in CAD:      # le puits : le tourbillon creusé dans la matière, éclairé de l'intérieur
    cx, cz = (0., 27.); dx_, dz_ = gx - cx, gz - cz; r = np.hypot(dx_, dz_) + 1e-3; th = np.arctan2(dz_, dx_); lr = np.log(r + 1.1); f = (th * 3 + 5.7 * lr) / 6.28318 + (bruit(gx * .06, gz * .06, 41) - .5) * .9; k = f - np.floor(f)
    prof = np.where(k < .74, (k / .74) ** 1.4, (1 - (k - .74) / .26) ** 1.4); h = prof * 1.75 * np.clip((r - 1.4) / 7, 0, 1) ** .8 * np.exp(-r / 60) - 5.2 * np.exp(-(r / 5.2) ** 1.5); oeil = np.array([0., 9.2, -5.]); fo, hy = 1.5, -.02; L = np.array([-.55, .30, .42]); centre = (cx, cz)
    if MODE == 'cercle':  # l'équipe autour d'une lumière posée au milieu : anneaux doux, vue de haut
        rb = r + (bruit(gx * .08, gz * .08, 17) - .5) * 1.6; kk = (rb / 3.1) % 1; oeil[1] = 15.; hy = .015; h = np.where(kk < .7, (kk / .7) ** 1.5, (1 - (kk - .7) / .3) ** 1.5) * .62 * np.clip((r - 2.2) / 4, 0, 1) * np.exp(-r / 40) - 1.5 * np.exp(-(r / 3.4) ** 2)
h = h + (bruit(gx * .42 + gz * .2, gz * .3, 6) - .5) * .05; h = cv2.GaussianBlur(h.astype(f32), (0, 0), 2.6); L = L / np.linalg.norm(L)
pas = (X1 - X0) / G; dx = cv2.Sobel(h, cv2.CV_32F, 1, 0, scale=.125) / pas; dz = cv2.Sobel(h, cv2.CV_32F, 0, 1, scale=.125) / pas; n = 1 / np.sqrt(dx * dx + dz * dz + 1)
lam = np.clip((-dx * L[0] + L[1] - dz * L[2]) * n, 0, 1).astype(f32); omb = np.ones_like(h)
for k in range(1, 110):
    s = k * 3.2; T = np.float32([[1, 0, -L[0] * s], [0, 1, -L[2] * s]]); hh = cv2.warpAffine(h, T, (G, G), borderMode=cv2.BORDER_REPLICATE); omb = np.minimum(omb, np.clip(1 - (hh - h - L[1] * s * pas) * 4, 0, 1))
lum = lam * (.10 + .90 * cv2.GaussianBlur(omb, (0, 0), 1.8))
if MODE == 'cercle': vx, vy, vz = centre[0] - gx, 4.2 - h, centre[1] - gz; rr = np.sqrt(vx * vx + vy * vy + vz * vz); lum = (np.clip((-dx * vx + vy - dz * vz) * n / rr, 0, 1) * (.42 + .62 * np.exp(-((rr - 7.5) / 6) ** 2)) * np.clip(1.25 - rr / 27, .04, 1) ** 1.8).astype(f32)
elif centre: rr = np.hypot(gx - centre[0], gz - centre[1]); lum = lum * .85 * np.clip(1.2 - rr / 40, .12, 1) + np.clip(1.25 - rr / 9, 0, 1) ** 2 * .52 * np.clip((dx * (centre[0] - gx) + dz * (centre[1] - gz)) / (rr + .4) * -n * .9 + .55, 0, 1)
px, py = np.meshgrid((np.arange(W, dtype=f32) - W / 2) / H, (H * hy - np.arange(H, dtype=f32)) / H); rx, ry = px / fo, py / fo
S = lambda g, x, z: cv2.remap(g, ((x - X0) / (X1 - X0) * (G - 1)).astype(f32), ((z - Z0) / (Z1 - Z0) * (G - 1)).astype(f32), 1, borderMode=cv2.BORDER_REPLICATE)
t = np.full((H, W), 4., f32); fini = np.zeros((H, W), bool); prev = t.copy()
for i in range(400):
    x, y, z = oeil[0] + rx * t, oeil[1] + ry * t, oeil[2] + t; bas = y < S(h, x, z); fini |= bas; prev = np.where(fini, prev, t); t = np.where(fini, t, t * 1.008 + .012)
    if t[~fini].size == 0 or t[~fini].min() > 118: break
a, b = prev, t.copy()
for _ in range(9): m = (a + b) / 2; bas = oeil[1] + ry * m < S(h, oeil[0] + rx * m, oeil[2] + m); b = np.where(bas, m, b); a = np.where(bas, a, m)
t = b; x, z = oeil[0] + rx * t, oeil[2] + t; y = S(h, x, z); l = S(lum, x, z); vis = fini & (t < 116)
# les personnes : silhouette posée sur le relief, ombre vraie lancée depuis la lumière (lune ou coeur du puits)
GENS = []
if MODE == 'marche':
    pl = cv2.imread(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../img/marche.webp'), -1)[..., 3] / 255.
    for X, r_, j in ((-3.9, 0, 3), (-1.45, 1, 9), (.95, 2, 15), (3.5, 4, 20)): GENS.append((pl[r_ * 200:r_ * 200 + 200, j * 120:j * 120 + 120].astype(f32), X, None, 1.2, 2.0, .985))
if MODE == 'cercle':
    d = np.load(os.environ['GENS'])
    for k_, (a_, e_) in enumerate(((121, 0), (61, 3), (189, 2), (-9, 1))):
        m_ = np.zeros((1060, 700), np.uint8); P_ = np.column_stack([d[f'x{e_}'] * 1000 + 350, 1030 - d[f'z{e_}'] * 1000]); [cv2.fillConvexPoly(m_, q_, 255) for q_ in P_[d[f'f{e_}']].round().astype(np.int32)]; m_ = cv2.resize(cv2.GaussianBlur(cv2.morphologyEx(m_, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)), (0, 0), 1.5), (350, 530), interpolation=cv2.INTER_AREA) / 255.
        a_ = np.radians(a_); GENS.append((m_.astype(f32), centre[0] + 7.6 * np.cos(a_), centre[1] + 7.6 * np.sin(a_), 3.2 * .7, 3.2 * 1.06, 1030 / 1060))
def sprite(m, u, v): return cv2.remap(m, (u * m.shape[1] - .5).astype(f32), (v * m.shape[0] - .5).astype(f32), 1, borderValue=0)
pose = []
for m, X, Zp, lw, lh, pied in GENS:
    if Zp is None: zz = np.linspace(8, 19, 400); Zp = float(zz[np.argmax([S(h, np.full((1, 1), X, f32), np.full((1, 1), q_, f32))[0, 0] for q_ in zz])])
    Y = float(S(h, np.full((1, 1), X, f32), np.full((1, 1), Zp, f32))[0, 0]) - .03; pose.append((m, X, Y, Zp, lw, lh, pied))
    if centre:
        rx_, rz_ = X - centre[0], Zp - centre[1]; rp_ = np.hypot(rx_, rz_); ux_, uz_ = rx_ / rp_, rz_ / rp_; a_ = (x - centre[0]) * ux_ + (z - centre[1]) * uz_; b_ = (x - centre[0]) * -uz_ + (z - centre[1]) * ux_; ok = a_ > rp_ - .15; a_ = np.maximum(a_, .1); om = sprite(m, b_ * rp_ / a_ / lw + .5, pied - 5. * (1 - rp_ / a_) / lh) * ok; fl = np.clip((a_ - rp_) / 10, 0, 1)
    else: s_ = (Zp - z) / L[2]; om = sprite(m, (x + L[0] * s_ - X) / lw + .5, pied - (y + L[1] * s_ - Y) / lh) * (s_ > -.1); fl = np.clip(s_ / 14, 0, 1)
    l = l * (1 - cv2.GaussianBlur(om.astype(f32), (0, 0), 1.6 * PX) * (.94 - .5 * fl))
def hachures(phi, esp, ep):
    phi = phi.astype(np.float64); gx_, gy_ = np.gradient(phi)[::-1]; g = np.minimum(np.hypot(gx_, gy_), 5); g = cv2.GaussianBlur(cv2.medianBlur(g.astype(f32), 5), (0, 0), 5); lv = np.log2(1 / (esp * np.maximum(g, 1e-6))); n0 = np.floor(lv); fr = lv - n0; p = phi * 2. ** n0; e = 1 / (g * 2. ** n0)
    d = np.abs(p - np.round(p)) * e; q = p + .5; d2 = np.abs(q - np.round(q)) * e; w1 = ep * esp * .5 * (1 + fr * .7); w2 = ep * esp * .5 * np.clip(fr * 2 - .35, 0, 1.2); return np.maximum(np.clip(w1 - d + .5, 0, 1) * (w1 > .2), np.clip(w2 - d2 + .5, 0, 1) * (w2 > .2))
br = bruit(x * 2.2, z * 2.2, 8); br2 = bruit(x * .3 + 5, z * .22, 9); casse = bruit((px - py * .6) * 1000 / 26, (py + px * .16) * 1000 / 7, 10); loin = np.clip((t - 40) / 70, 0, 1); esp = float(os.environ.get('ESP', 6)) * PX
phi = (x * .62 + y * 1.9 + z * .55 + (br2 - .5) * 1.5) if not centre else (np.log(np.hypot(x - centre[0], z - centre[1]) + 1.1) * 9 + y * 1.5 + np.arctan2(z - centre[1], x - centre[0]) * 0)
ep = np.clip(l * 1.25 - .02 + (br - .5) * .05 + (casse - .5) * .20 * np.clip(l * 3, 0, 1), 0, .86) * (1 - .25 * loin); ink = hachures(phi, esp, ep)[..., None]
C = lambda s: np.array([int(s[i:i + 2], 16) for i in (4, 2, 0)], f32); mx = lambda a, b, k: a * (1 - k) + b * k; q = np.clip(l * 1.3, 0, 1)[..., None]; lo = loin[..., None]
sol = mx(C('04193a'), C('0a5f95'), q ** .9); trait = mx(C('2f9fc6'), C('f4fcff'), np.clip(q * 1.35 - .1, 0, 1)); im = sol * (1 - ink) + trait * ink; im = mx(im, C('2d86b4'), lo * .42)
if centre: rp = np.hypot(x - centre[0], z - centre[1]); g_ = np.exp(-(rp / 5.5) ** 1.6)[..., None]; im = mx(im, C('8fe3f4'), g_ * (.62 if MODE == 'cercle' else .42))
if MODE == 'cercle': im = mx(im, C('04193a'), np.clip((t - 40) / 26, 0, 1)[..., None])
if lune:                 # ciel gravé : lignes horizontales qui s'épaississent autour de la lune
    mxp, myp, mr = lune; dl = np.hypot(px - mxp, py - myp); hz = np.exp(-np.clip(py, 0, 9) / .16) * np.exp(-((px - mxp) / .75) ** 2); ha = np.exp(-np.clip(dl - mr, 0, 9) / .13)
    c = mx(C('041a3c'), C('075086'), np.clip(1 - py / .55, 0, 1)[..., None] ** 1.6); c = mx(c, C('0f8fbb'), np.clip(hz * .55 + ha * .5, 0, .8)[..., None])
    e_ = np.clip(.05 + ha * .75 + hz * .22 + (casse - .5) * .10, 0, .72); li = hachures(py * H / esp + 0 * px, esp, e_)[..., None]; c = c * (1 - li * .8) + mx(C('2a94bd'), C('dff7fd'), np.clip(ha * 1.1, 0, 1)[..., None]) * li * .8
    dis = np.clip((mr - dl) * H + .5, 0, 1)[..., None]; tache = bruit((px - mxp) * 60 + 90, (py - myp) * 60 + 90, 12)[..., None]; c = mx(c, mx(C('ffffff'), C('cdeef7'), np.clip(tache * 1.3 - .45, 0, 1) * .8), dis)
else: c = np.zeros_like(im) + C('04193a')
al = cv2.GaussianBlur((vis * 1.).astype(f32), (0, 0), .7)[..., None]; im = im * al + c * (1 - al); 
for m, X, Y, Zp, lw, lh, pied in sorted(pose, key=lambda p: -p[3]):
    D = Zp - oeil[2]; k_ = fo / D; cx_, cy_ = (X - oeil[0]) * k_, (Y - oeil[1]) * k_; al_ = np.clip(sprite(m, (px - cx_) / (lw * k_) + .5, pied - (py - cy_) / (lh * k_)), 0, 1); al_ = cv2.GaussianBlur(al_, (0, 0), .8 * PX)
    if centre: gx0 = (centre[0] - X) / 7.6; bord = np.clip(al_ - cv2.warpAffine(al_, np.float32([[1, 0, -gx0 * 3.2 * PX], [0, 1, 0]]), (W, H)), 0, 1) * abs(gx0)
    else: bord = np.clip(al_ - cv2.erode(al_, np.ones((3, 3), np.uint8), iterations=max(1, round(1.4 * PX))), 0, 1) * np.clip((py - cy_) / (lh * k_) * 1.3, 0, 1) * .8
    im = mx(im, C('020c1e'), al_[..., None]); im = mx(im, C('bdeefa'), cv2.GaussianBlur(bord, (0, 0), .7 * PX)[..., None] * .85)
if MODE == 'puits':      # le puits se fond dans la page : bords et devant transparents
    X, Y, Z = centre[0] - oeil[0], -5.2 - oeil[1], centre[1] - oeil[2]; ux, uy = X / Z * fo, Y / Z * fo; ex, ey = (px - ux) / (.5 * AS), (py - uy); k = np.sqrt(ex ** 2 + np.where(ey > 0, ey / .42, ey / .34) ** 2); k = np.clip((1 - k) / .72, 0, 1); k = k * k * (3 - 2 * k) * vis
    print('coeur', round(float(ux / AS + .5), 3), round(float(hy - uy), 3)); im = np.dstack([im, k * 255])
cv2.imwrite(sys.argv[4], im.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 78])
