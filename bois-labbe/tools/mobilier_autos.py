# Fabrique les 7 voitures garées (formes génériques, sans marque) : volumes implicites -> maillage allégé (3 niveaux) + atlas peint.
# python tools/mobilier_autos.py <dossier de travail> [modele,...]   (numpy, opencv, scikit-image, fast-simplification)
import sys, os, json, numpy as np, cv2
from skimage.measure import marching_cubes
import fast_simplification as fs
from scipy.ndimage import gaussian_filter
TRAV = sys.argv[1]; SEUL = sys.argv[2].split(',') if len(sys.argv) > 2 else None
os.makedirs(TRAV, exist_ok=True)
A = 2048; CW, CH = 1024, 512   # atlas, case d'un modèle
F = np.float32
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def chaikin(P, it=3, c=.22):
    P = [(p[0], p[1], len(p) > 2) for p in P]
    for _ in range(it):
        Q = []; n = len(P)
        for i in range(n):
            a, b, d = P[i - 1], P[i], P[(i + 1) % n]
            if b[2]: Q.append(b); continue
            Q.append((b[0] + (a[0] - b[0]) * c, b[1] + (a[1] - b[1]) * c, False)); Q.append((b[0] + (d[0] - b[0]) * c, b[1] + (d[1] - b[1]) * c, False))
        P = Q
    return np.array([(p[0], p[1]) for p in P])
def sdp(P, x, y):  # distance signée à un polygone (négative dedans)
    P = np.asarray(P, float); d2 = np.full(x.shape, 1e9, F); s = np.zeros(x.shape, bool)
    for i in range(len(P)):
        ax, ay = P[i - 1]; bx, by = P[i]; ex, ey = bx - ax, by - ay; wx, wy = x - ax, y - ay
        k = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-12), 0, 1); d2 = np.minimum(d2, (wx - ex * k) ** 2 + (wy - ey * k) ** 2)
        c = (ay > y) != (by > y); s ^= c & (x < (bx - ax) * (y - ay) / (by - ay + 1e-12) + ax)
    return np.where(s, -np.sqrt(d2), np.sqrt(d2)).astype(F)
def sdl(P, x, y):  # distance à une ligne brisée
    d2 = np.full(x.shape, 1e9, F)
    for (ax, ay), (bx, by) in zip(P[:-1], P[1:]):
        ex, ey = bx - ax, by - ay; wx, wy = x - ax, y - ay; k = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-12), 0, 1); d2 = np.minimum(d2, (wx - ex * k) ** 2 + (wy - ey * k) ** 2)
    return np.sqrt(d2)
def boite(x, y, cx, cy, hx, hy, r=.01): qx, qy = np.abs(x - cx) - hx + r, np.abs(y - cy) - hy + r; return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r

class Auto:
    def __init__(s, sp):
        s.__dict__.update(sp); s.P = chaikin(s.haut + [(s.haut[-1][0] - .06, s.garde), (s.haut[0][0] + .06, s.garde)], 3, .2)
        s.gx0, s.gy0, s.gp = -.4, -.2, .006; nx, ny = int((s.L + .8) / s.gp), int(2.6 / s.gp)
        X, Y = np.meshgrid(s.gx0 + np.arange(nx) * s.gp, s.gy0 + np.arange(ny) * s.gp); g = sdp(s.P, X.astype(F), Y.astype(F)); s.G = cv2.GaussianBlur(g, (0, 0), 2.2)
        s.bx, s.by = np.array(s.ceinture).T
    def ds(s, x, y):
        u = np.clip((x - s.gx0) / s.gp, 0, s.G.shape[1] - 1.001); v = np.clip((y - s.gy0) / s.gp, 0, s.G.shape[0] - 1.001); i, j = u.astype(np.int32), v.astype(np.int32); a, b = u - i, v - j; G = s.G
        return (G[j, i] * (1 - a) + G[j, i + 1] * a) * (1 - b) + (G[j + 1, i] * (1 - a) + G[j + 1, i + 1] * a) * b
    def belt(s, x): return np.interp(x, s.bx, s.by)
    def larg(s, x, y):
        b = s.belt(x); w = s.W - s.af * np.clip((s.xa - x) / s.xa, 0, 1) ** 2.2 - s.ar * np.clip((x - s.xb) / (s.L - s.xb), 0, 1) ** 2.2
        t = np.clip((s.ym - y) / (s.ym - s.garde), 0, 1); w = w - s.rentre * t ** 2.2
        u = np.clip((y - s.ym) / (b - s.ym), 0, 1); w = w - .022 * u ** 2
        w = w + s.nervure * (np.exp(-((y - (b - .115 - .03 * (s.L - x) / s.L)) / .022) ** 2) * ss(.9, 1.5, x) * (1 - ss(s.L - .7, s.L - .2, x)))   # ligne d'épaule
        w = w - .012 * np.exp(-((y - .42) / .07) ** 2) * ss(s.xr[0] + .45, s.xr[0] + .6, x) * (1 - ss(s.xr[1] - .6, s.xr[1] - .45, x))
        v = np.maximum(y - b, 0); w = w - s.gradin * ss(0, .035, v) - s.incl * v - s.incl2 * v * v
        for xw in s.xr: r = np.hypot(x - xw, y - s.Rr); w = w + s.aile * (1 - ss(s.Ra + .012, s.Ra + .11, r)) * ss(s.Rr - .2, s.Rr, y)
        return w
    def cis(s, x, y, z):
        q = np.abs(z) / s.W; b2, b6 = q * q, q ** 6
        x1 = x - (s.cav * b2 + s.coinav * b6) * (1 - ss(s.xpb, s.xpb + .9, x)) + (s.car * b2 + s.coinar * b6) * ss(s.xlu - .9, s.xlu, x)
        return x1, y + s.bombe * b2
    def d0(s, x, y, z):
        x1, y1 = s.cis(x, y, z); a = s.ds(x1, y1); w = (np.abs(z) - s.larg(x, y)) * .95; r = s.ray + .035 * (1 - ss(0, .5, x)) + .03 * ss(s.L - .4, s.L, x)
        r = r * (1 - .35 * ss(s.H - .3, s.H - .1, y))
        return np.minimum(np.maximum(a, w), -r) + np.hypot(np.maximum(a + r, 0), np.maximum(w + r, 0))
    def d(s, x, y, z):
        o = s.d0(x, y, z)
        for xw in s.xr:
            c = np.maximum(np.hypot(x - xw, (y - s.Rr) * np.where(y > s.Rr, 1, .8)) - s.Ra, .52 - np.abs(z)); o = np.maximum(o, -c)
        return o
    def grad(s, f, p, e=.012):
        g = np.stack([f(*(p + np.eye(3, dtype=F)[i] * e).T) - f(*(p - np.eye(3, dtype=F)[i] * e).T) for i in range(3)], 1); return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)

    # --- peinture : couleur, masque de carrosserie, rugosité, relief en mètres, évalués en 3D (raccords parfaits entre vues)
    def peindre(s, p, px):
        x, y, z = p.T; z = np.abs(z); n = len(x); C = np.ones((n, 3), F); M = np.ones(n, F); R = np.full(n, .27, F); H = np.zeros(n, F)
        w = s.larg(x, y); e = w - z; xs, ys = s.cis(x, y, z); sd = s.ds(xs, ys); cote = (-e > sd)   # côté / dessus-avant-arrière
        def pose(d, coul, m=0, r=.5, h=0., bord=0.):
            a = np.clip(.5 - d / px, 0, 1)
            for i in range(3): C[:, i] = C[:, i] * (1 - a) + (coul[i] if not hasattr(coul[i], 'shape') else coul[i]) * a
            M[:] = M * (1 - a) + m * a; R[:] = R * (1 - a) + r * a
            if h: H[:] = H + h * np.clip(-d / .006, 0, 1)
        def trait(d, l=.0035, f=.12, h=-.004): a = np.clip(.5 - (d - l) / px, 0, 1); C[:] = C * (1 - a[:, None] * (1 - f)); R[:] = R * (1 - a) + .8 * a; H[:] = H + h * np.exp(-(d / (l * 1.3)) ** 2)
        gd = lambda c, k: np.where(c, k, 9.)
        NOIR = (.055, .056, .06); VERRE = (.075, .088, .1); CH = (.62, .64, .66)
        lat = z > w - .16
        # bas de caisse, protections
        if s.bas: pose(np.maximum(y - s.bas - .012 * np.sin(x * 1.3), np.where(cote | (x < .25) | (x > s.L - .3), -1, 1.)), NOIR, r=.62, h=-.004)
        if s.archesnoires:
            for xw in s.xr: rr = np.hypot(x - xw, y - s.Rr); pose(np.where(lat, rr - s.Ra - .055, 9.), NOIR, r=.62, h=.006)
        if s.baguette: y0 = s.baguette; pose(np.where(cote & (x > s.xr[0] + .5) & (x < s.xr[1] - s.Ra - .06), np.abs(y - y0) - .026, 9.), NOIR if s.bagnoire else (1, 1, 1), m=0 if s.bagnoire else 1, r=.5, h=.006)
        # joints : capot, ailes, pare-chocs, portes
        cap = s.capot; xc = s.xcowl
        trait(gd(~cote & (x > cap[0]) & (x < xc + .03), np.abs(e - .075 - .05 * (1 - (x / xc)))))
        trait(gd(~cote & (e > .07) & (y > .5), np.abs(xs - cap[0]) * .9))
        trait(gd((x < s.xr[0] - s.Ra + .03) & (x > .1) & lat, sdl([(s.xr[0] - s.Ra + .02, .57), (s.xr[0] - s.Ra - .12, .6), (.12, .66)], x, y)))
        trait(gd((x > s.xr[1] + s.Ra - .03) & lat, sdl([(s.xr[1] + s.Ra - .02, .56), (s.L - .12, .6)], x, y)))
        for L_ in s.joints: trait(gd(cote, sdl(L_, x, y)))
        for (hx, hy) in s.poignees: pose(gd(cote, boite(x, y, hx, hy - .012, .062, .022, .02)), (.35, .35, .36), m=1, r=.5, h=-.008); pose(gd(cote, boite(x, y, hx, hy, .085, .013, .012)), (1, 1, 1) if not s.bagnoire else NOIR, m=1 if not s.bagnoire else 0, r=.35, h=.014)
        tx, ty = s.trappe; trait(gd(cote, np.abs(np.hypot(x - tx, y - ty) - .075)), .003)
        # vitres latérales
        for i, Q in enumerate(s.vitres):
            Q = chaikin(Q, 2, .13); dv = gd(cote | (z > w - .03), sdp(Q, x, y)); pose(dv - .024, NOIR, r=.38, h=0)
            if not s.tole or i not in s.tole:
                k = np.clip((y - s.belt(x)) / .35, 0, 1); g = .75 + .5 * k; tete = np.exp(-(((x - Q[:, 0].mean() - .12) / .1) ** 2 + ((y - s.belt(x) - .1) / .09) ** 2) * 1.2) * .5
                pose(dv, [c * g * (1 - tete) for c in VERRE], r=.07, h=-.006)
            else: pose(dv, (1, 1, 1), m=1, r=.3, h=-.006)
        # pare-brise et lunette
        pb = np.maximum(np.maximum(s.xcowl - xs, xs - s.xpb), .062 - e); pose(gd(~cote & (y > .8), pb - .012), NOIR, r=.3)
        rr = boite(xs, e, (s.xcowl + s.xpb) / 2, 1.062, (s.xpb - s.xcowl) / 2 - .02, 1.0 - .012, .07); k = np.clip((xs - s.xcowl) / (s.xpb - s.xcowl), 0, 1)
        vol = np.exp(-(((z - .34) / .17) ** 2 + ((k - .3) / .22) ** 2)); pose(gd(~cote & (y > .8), rr), [c * (.55 + .7 * k) * (1 - .35 * vol) for c in VERRE], r=.06, h=-.002)
        essuie = sdl([(s.xcowl + .03, .05), (s.xcowl + .1, .62)], xs, z); pose(gd(~cote & (y > .8), essuie - .009), (.03, .03, .032), r=.6, h=.008)
        axe, a, b, m0 = s.lunette; ql = ys if axe == 'y' else xs; lu = boite(ql, e, (a + b) / 2, 1.0 + m0, (b - a) / 2, 1.0, .06)
        pose(gd(~cote & (x > s.L * .6), lu - .014), NOIR, r=.3); k = np.clip((ql - a) / (b - a), 0, 1); k = 1 - k if axe == 'y' else k; deg = .85 + .15 * (np.sin(k * 60) > .6)
        pose(gd(~cote & (x > s.L * .6), lu), [c * (1.2 - .6 * k) * deg for c in VERRE], r=.07, h=-.003)
        if s.deuxportes: pose(gd(~cote & (x > s.L * .6), z - .022), (1, 1, 1), m=1, r=.3); trait(gd(~cote & (x > s.L * .6) & (y > .45), z), .004)
        # face avant (z, y)
        fr = x < s.xr[0] - s.Ra - .02
        for Q, c, r in s.bouches: Q = chaikin(Q, 2, .15); d = gd(fr & ~(cote & (x > .5)), sdp(Q, z, y)); lam = .55 + .45 * (np.sin(y * 2 * np.pi / .032) > -.2); pose(d - .008, (.16, .16, .17), r=.4, h=.004); pose(d, [v * lam for v in c], r=r, h=-.02)
        if s.jonc: d = gd(fr & ~cote, sdl(s.jonc, z, y) - .011); pose(d, CH, r=.16, h=.008)
        # antibrouillards
        ax, ay = s.anti; d = gd(fr, np.hypot(z - ax, y - ay)); pose(d - .055, NOIR, r=.5, h=-.01); pose(d - .04, (.5, .52, .54), r=.12); pose(np.abs(d - .036) - .004, (.8, .82, .84), r=.1)
        # phares : enveloppe avant + aile
        Q = chaikin(s.phare, 2, .16); d = np.maximum(gd(fr | (x < s.phx), sdp(Q, z, y)), x - s.phx - (y - s.phare[0][1]) * .5)
        pose(d - .007, NOIR, r=.5, h=-.004); cx, cy = Q.mean(0); pose(d, (.33, .35, .38), r=.09, h=.006)
        for (ox, oy, rr_) in s.optiques:
            q = np.hypot(z - ox, (y - oy) * 1.05); pose(np.maximum(d + .006, q - rr_), (.16, .165, .18), r=.08); pose(np.maximum(d + .006, np.abs(q - rr_ * .93) - .005), (.86, .88, .9), r=.07); g = np.exp(-(q / (rr_ * .5)) ** 2); pose(np.maximum(d + .006, q - rr_ * .72), [.42 + .5 * g, .44 + .5 * g, .47 + .5 * g], r=.06)
        pose(np.maximum(d + .008, s.clig[0] - z if s.clig[1] > 0 else z - s.clig[0]), (.62, .3, .06), r=.12)
        # feux arrière (z, y)
        ar = x > s.xr[1] + s.Ra + .02
        Q = chaikin(s.feu, 2, .14); d = np.maximum(gd(ar, sdp(Q, z, y)), s.fex - x); pose(d - .006, NOIR, r=.5, h=-.004)
        lam = .8 + .2 * np.sin(y * 2 * np.pi / .014); pose(d, (.4 * lam, .018 * lam, .022 * lam), r=.1, h=.007)
        y0, y1 = s.feublanc; pose(np.maximum(d + .01, np.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2), (.55, .5, .5), r=.1); y0, y1 = s.feuorange; pose(np.maximum(d + .01, np.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2), (.55, .2, .04), r=.1)
        # hayon / malle, poignée, pare-chocs arrière
        for L_ in s.hayon: trait(gd(ar & ~cote, sdl(L_, z, y)), .004)
        pose(gd(ar & ~cote, boite(z, y, 0, s.yplaque, .3, .085, .03)), (.6, .6, .6), m=1, r=.4, h=-.012); pose(gd(ar & ~cote, boite(z, y, 0, s.yplaque + .085, .2, .012, .01)), CH if s.chrome else NOIR, r=.2, h=.01)
        pose(gd(ar, boite(z, y, .62, .43, .085, .02, .015)), (.42, .02, .025), r=.15, h=.003); pose(gd(ar & ~cote, boite(z, y, 0, s.garde + .05, .62, .06, .04)), NOIR, r=.6, h=-.004)
        # saleté : bas de caisse, coulures
        rng = np.random.RandomState(7); T = gaussian_filter(rng.rand(256, 256).astype(F), 1.5, mode='wrap'); T = (T - T.mean()) / T.std(); T2 = gaussian_filter(rng.rand(256, 256).astype(F), 7, mode='wrap'); T2 = (T2 - T2.mean()) / T2.std()
        t = T[(y * 60).astype(int) % 256, ((x + z) * 60).astype(int) % 256]; t2 = T2[(y * 90).astype(int) % 256, ((x + z * 1.7) * 90).astype(int) % 256]
        sal = np.clip(.95 - (y - s.garde) / .42 + .1 * t2, 0, 1) ** 1.6 * .5; C[:] = C * (1 - sal[:, None]) + np.array([.17, .15, .13], F) * sal[:, None]; M[:] *= 1 - sal * .75; R[:] = R + sal * .4 + .012 * t + .03 * np.maximum(t2, 0)
        return np.clip(C, 0, 1), np.clip(M, 0, 1), np.clip(R, .04, .97), H

    # --- vues (cases de l'atlas) : origine en px, échelle px/m
    def cartes(s):
        k = min((CW - 8) / (s.L + s.H + .22), 230.); k = min(k, (CH - 10) / (s.H + .02 + .97)); s.k = k; hc = int((s.H + .02 - .12) * k)
        l = int((s.L + .06) * k); s.v = {'cote': (2, 2, l, hc), 'haut': (2, hc + 6, l, int(.96 * k)), 'av': (l + 6, 2, int(.96 * k), int((s.H - .1) * k)), 'ar': (l + 6 + 0, int((s.H - .1) * k) + 6, 0, 0)}
        # l'avant ne va que jusqu'au capot : on range l'arrière dessous
        ha = int(1.05 * k); hr = int((s.H - .08) * k); la = int(.96 * k); y2 = ha + 6
        if y2 + hr > CH - 2: s.v['ar'] = (l + 10 + la, 2, la, hr)
        else: s.v['ar'] = (l + 6, y2, la, hr)
        s.v['av'] = (l + 6, 2, la, ha); assert max(v[0] + v[2] for v in s.v.values()) <= CW and max(v[1] + v[3] for v in s.v.values()) <= CH, (s.nom, s.v)
    def uvpx(s, vue, p):
        x0, y0, l, h = s.v[vue]; k = s.k; x, y, z = p.T; z = np.abs(z); yb = .12
        if vue == 'cote': return np.stack([x0 + (x + .03) * k, y0 + h - (y - yb) * k], 1)
        if vue == 'haut': return np.stack([x0 + (x + .03) * k, y0 + z * k + 1], 1)
        return np.stack([x0 + z * k + 1, y0 + h - (y - yb) * k], 1)
    def texels(s, vue):
        x0, y0, l, h = s.v[vue]; k = s.k; J, I = np.mgrid[0:h, 0:l]; a, b = (I.ravel() + .5) / k, (J.ravel() + .5) / k; n = len(a); yb = .12
        if vue == 'cote': o = np.stack([a - .03, h / k - b + yb, np.full(n, s.W + .12)], 1); v = np.array([0, 0, -1.])
        elif vue == 'haut': o = np.stack([a - .03, np.full(n, s.H + .1), b - 1 / k], 1); v = np.array([0, -1., 0])
        elif vue == 'av': o = np.stack([np.full(n, -.1), h / k - b + yb, a - 1 / k], 1); v = np.array([1., 0, 0])
        else: o = np.stack([np.full(n, s.L + .1), h / k - b + yb, a - 1 / k], 1); v = np.array([-1., 0, 0])
        o = o.astype(F); t = np.zeros(n, F)
        for _ in range(70): t += np.clip(s.d0(*(o + v * t[:, None]).astype(F).T), -.02, 1) * .75
        p = (o + v * t[:, None]).astype(F); ok = (np.abs(s.d0(*p.T)) < .012) & (t < (1.0 if vue == 'cote' else 3))
        return p, ok, (h, l), (x0, y0)

def maille(s, cible, niv=0):
    pas = (.022, .036, .062)[niv]; x = np.arange(-.12, s.L + .12, pas, F); y = np.arange(s.garde - .12, s.H + .1, pas, F); z = np.arange(-1.5 * pas, s.W + .14, pas, F)
    X, Y, Zz = np.meshgrid(x, y, z, indexing='ij'); D = np.maximum(s.d(X.ravel(), Y.ravel(), Zz.ravel()), -Zz.ravel()).reshape(X.shape)   # plan de symétrie fermé, retiré ensuite
    v, f, _, _ = marching_cubes(D, 0); v = v * pas + [x[0], y[0], z[0]]
    v, f = fs.simplify(v.astype(F), f.astype(np.uint32), target_count=cible, agg=4)
    for ag in (7, 9):
        if len(f) > cible * 1.25: v, f = fs.simplify(v.astype(F), f.astype(np.uint32), target_count=cible, agg=ag)
    v = v.astype(F); f = f.astype(int); v[v[:, 2] < 6e-3, 2] = 0; f = f[(v[f][:, :, 2] > 0).any(1)]
    c = v[f].mean(1); nf = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); ar = np.linalg.norm(nf, axis=1); nf /= ar[:, None] + 1e-12
    g = s.grad(s.d, c); 
    if (nf * g).sum(1)[ar > 1e-6].mean() < 0: f = f[:, ::-1]; nf = -nf
    return v, f[ar > 1e-7], nf[ar > 1e-7]

def arrondir(P): return np.round(np.asarray(P, float), 4)
class Sac:  # accumulateur de triangles (position, normale, uv en px atlas)
    def __init__(s): s.p, s.n, s.t = [], [], []
    def tri(s, p, n, t): s.p.append(np.asarray(p, F).reshape(-1, 3)); s.n.append(np.asarray(n, F).reshape(-1, 3)); s.t.append(np.asarray(t, F).reshape(-1, 2))
    def fin(s):
        p, n, t = np.concatenate(s.p), np.concatenate(s.n), np.concatenate(s.t); q = np.concatenate([np.round(p, 4), np.round(n, 2), np.round(t, 1)], 1); u, ix, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); return p[ix], n[ix], t[ix], inv.reshape(-1)

MX, MY = 1024, 1536   # case « divers » de l'atlas : jantes, plaques, aplats
JANTE = [(MX + 130, MY + 130), (MX + 390, MY + 130)]; APLAT = dict(noir=(MX + 560, MY + 40), peint=(MX + 640, MY + 40), glace=(MX + 720, MY + 40), chrome=(MX + 800, MY + 40), pneu=(MX + 880, MY + 40), plast=(MX + 960, MY + 40)); PLAQUE = [(MX + 530, MY + 90, 236, 50), (MX + 780, MY + 90, 236, 50)]

def roue(sac, cx, cy, zext, R, sens, seg, jante, niveau):
    rj, l = R * .69, .2; cu, cv = JANTE[jante]; k = 124 / R
    prof = [(rj, -.012), (R - .018, 0), (R, -.03), (R, -l)] if niveau == 0 else [(rj, -.008), (R, -.01), (R, -l)] if niveau == 1 else [(R, 0), (R, -l)]
    a = np.linspace(0, 2 * np.pi, seg + 1) + .1; pt = lambda r, dz, t: np.array([cx + r * np.cos(t), cy + r * np.sin(t), (zext + dz) * sens])
    for i in range(seg):
        t0, t1 = a[i], a[i + 1]
        for j, ((r0, d0), (r1, d1)) in enumerate(zip(prof[:-1], prof[1:])):
            P = [pt(r0, d0, t0), pt(r1, d1, t0), pt(r1, d1, t1), pt(r0, d0, t1)]; flanc = d1 > -l * .5
            N = [[.25 * np.cos(t), .25 * np.sin(t), sens] if flanc else [np.cos(t), np.sin(t), .1 * sens] for t in (t0, t0, t1, t1)]; N = [np.array(n) / np.linalg.norm(n) for n in N]
            U = [(cu + r * k * np.cos(t), cv + r * k * np.sin(t)) if flanc else APLAT['pneu'] for r, t in ((r0, t0), (r1, t0), (r1, t1), (r0, t1))]
            o = [0, 1, 2, 0, 2, 3] if sens > 0 else [0, 2, 1, 0, 3, 2]; sac.tri([P[q] for q in o], [N[q] for q in o], [U[q] for q in o])
        cr = [(rj, -.012), (R * .2, -.045), (0, -.03)] if niveau == 0 else [(prof[0][0], prof[0][1]), (0, -.02 if niveau < 2 else 0)]
        for (r0, d0), (r1, d1) in zip(cr[:-1], cr[1:]):
            P = [pt(r0, d0, t0), pt(r0, d0, t1), pt(r1, d1, t1), pt(r1, d1, t0)]; U = [(cu + r * k * np.cos(t), cv + r * k * np.sin(t)) for r, t in ((r0, t0), (r0, t1), (r1, t1), (r1, t0))]; N = [[0, 0, sens]] * 4
            o = ([0, 1, 2] if r1 == 0 else [0, 1, 2, 0, 2, 3]) if sens > 0 else ([0, 2, 1] if r1 == 0 else [0, 2, 1, 0, 3, 2]); sac.tri([P[q] for q in o], [N[q] for q in o], [U[q] for q in o])

def ellips(sac, c, r, uvf, nu=8, nv=5, n=2.6):
    f = lambda a, b: np.array([np.sign(np.cos(b) * np.cos(a)) * abs(np.cos(b) * np.cos(a)) ** (2 / n), np.sign(np.sin(b)) * abs(np.sin(b)) ** (2 / n), np.sign(np.cos(b) * np.sin(a)) * abs(np.cos(b) * np.sin(a)) ** (2 / n)])
    for i in range(nu):
        for j in range(nv):
            a = [2 * np.pi * (i + q) / nu + .3 for q in (0, 1)]; b = [-np.pi / 2 + np.pi * (j + q) / nv for q in (0, 1)]; V = [f(a[0], b[0]), f(a[0], b[1]), f(a[1], b[1]), f(a[1], b[0])]
            for o in ((0, 1, 2), (0, 2, 3)):
                q = [V[k] for k in o]
                if np.linalg.norm(np.cross(q[1] - q[0], q[2] - q[0])) < 1e-6: continue
                m = sum(q) / 3; sac.tri([c + v * r for v in q], [v / r / np.linalg.norm(v / r) for v in q], [uvf(m)] * 3)
def pave(sac, c, h, uv, n0=None):
    c, h = np.array(c, float), np.array(h, float)
    for ax in range(3):
        for sg in (-1, 1):
            n = np.zeros(3); n[ax] = sg; u, v = np.roll([1., 0, 0], ax + 1), np.roll([1., 0, 0], ax + 2); q = [c + n * h + (a * u + b * v) * h for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            o = [0, 1, 2, 0, 2, 3] if sg > 0 else [0, 2, 1, 0, 3, 2]; sac.tri([q[k] for k in o], [n] * 6, [uv] * 6)

def construire(s, case):
    ox, oy = (case % 2) * CW, (case // 2) * CH; s.cartes(); sortie = []
    for niv, cible in enumerate(s.cibles):
        v, f, nf = maille(s, cible, niv)
        if niv < 2:
            for _ in range(3): v = v - s.grad(s.d, v) * s.d(*v.T)[:, None] * np.where(v[:, 2:] == 0, [1, 1, 0], [1, 1, 1])
        v = v.astype(F); c = v[f].mean(1); nf = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); nf /= np.linalg.norm(nf, axis=1)[:, None] + 1e-12
        sombre = (np.abs(s.d0(*c.T.astype(F))) > .03) | (nf[:, 1] < -.55); N = s.grad(s.d0, v)
        sc = np.stack([nf[:, 2] * 1.05, nf[:, 1] * 1.0, -nf[:, 0], nf[:, 0]], 1); vue = sc.argmax(1); vue[(vue == 2) & (c[:, 1] > 1.0)] = 1; vue[(vue == 2) & (c[:, 0] > 1.2)] = 0
        sac = Sac(); noms = ['cote', 'haut', 'av', 'ar']
        for sg in (1, -1):
            for q in range(5):
                m = sombre if q == 4 else ~sombre & (vue == q)
                if not m.any(): continue
                ff = f[m] if sg > 0 else f[m][:, ::-1]; P = v[ff].reshape(-1, 3) * [1, 1, sg]
                if q == 4: sac.tri(P, np.repeat(nf[m] * [1, 1, sg], 3, 0), np.tile(APLAT['noir'], (len(P), 1)))
                else: x0, y0, l, h = s.v[noms[q]]; t = s.uvpx(noms[q], v[ff].reshape(-1, 3)); t = np.clip(t, [x0 + .6, y0 + .6], [x0 + l - .6, y0 + h - .6]); sac.tri(P, N[ff].reshape(-1, 3) * [1, 1, sg], t + [ox, oy])
            for xw in s.xr: roue(sac, xw, s.Rr, float(s.larg(np.array([xw + s.Ra * 0], F), np.array([s.Rr], F))[0]) - .012 - s.aile * .6, s.Rr, sg, [18, 10, 7][niv], s.jante, niv)
            # rétroviseurs
            xm = s.xretro; ym = float(s.belt(xm)) + .07; zm = float(s.larg(np.array([xm], F), np.array([ym], F))[0])
            if niv == 0: ellips(sac, np.array([xm, ym, (zm + .115) * sg]), np.array([.055, .075, .115]), lambda m: APLAT['glace'] if m[0] > .55 else APLAT['noir' if s.bagnoire else 'peint'])
            elif niv == 1: pave(sac, (xm, ym, (zm + .1) * sg), (.05, .065, .1), APLAT['noir' if s.bagnoire else 'peint'])
            if niv < 2 and s.barres:
                a, b, yb, zb = s.barres; pave(sac, ((a + b) / 2, yb, zb * sg), ((b - a) / 2, .013, .016), APLAT['chrome' if s.chrome else 'noir'])
                for q in (a, (a + b) / 2, b): pave(sac, (q, yb - .03, zb * sg), (.03, .03, .014), APLAT['noir'])
        # plaques
        if niv < 2:
            for av in (1, 0):
                yy = s.yplav if av else s.yplaque; o = np.array([[-.2 if av else s.L + .2, yy, 0]], F); 
                for _ in range(60): o[0, 0] += (1 if av else -1) * s.d0(*o.T)[0] * .8
                xx = o[0, 0] + (-.02 if av else .004); u0, v0, lu, lv = PLAQUE[0 if av else 1]; h, l = .055, .26; sx = -1 if av else 1
                q = [(xx, yy - h, l * sx), (xx, yy - h, -l * sx), (xx, yy + h, -l * sx), (xx, yy + h, l * sx)]; t = [(u0 + 1, v0 + lv - 1), (u0 + lu - 1, v0 + lv - 1), (u0 + lu - 1, v0 + 1), (u0 + 1, v0 + 1)]
                g = (np.arange(6) * 0); k = [0, 1, 2, 0, 2, 3]; sac.tri([q[i] for i in k], [(-1 if av else 1, 0, 0)] * 6, [t[i] for i in k])
        p, n, t, ix = sac.fin(); 
        # sens des triangles vérifié par la normale
        T_ = ix.reshape(-1, 3); g = np.cross(p[T_[:, 1]] - p[T_[:, 0]], p[T_[:, 2]] - p[T_[:, 0]]); mau = (g * n[T_].sum(1)).sum(1) < 0; T_[mau] = T_[mau][:, ::-1]
        T_ = T_[(T_[:, 0] != T_[:, 1]) & (T_[:, 1] != T_[:, 2]) & (T_[:, 0] != T_[:, 2])]
        p = p - [s.L / 2, 0, 0]; sortie.append((p, n, t / A, T_)); print(s.nom, 'niveau', niv, len(T_), 'triangles', len(p), 'sommets', flush=True)
    # atlas
    img = np.zeros((CH, CW, 4), F); rn = np.zeros((CH, CW, 3), F); ok_ = np.zeros((CH, CW), np.uint8); rn[..., :2] = .5; rn[..., 2] = .5; SUR = 2
    for vue in s.v:
        p, ok, (h, l), (x0, y0) = s.texels(vue); C = np.zeros((h * l, 4), F); R = np.full(h * l, .5, F); H = np.zeros(h * l, F)
        c, m, r, hh = s.peindre(p[ok], 1 / s.k); C[ok, :3], C[ok, 3], R[ok], H[ok] = c, m, r, hh
        H = H.reshape(h, l); gx = cv2.Sobel(H, cv2.CV_32F, 1, 0, ksize=3) / 8 * s.k; gy = cv2.Sobel(H, cv2.CV_32F, 0, 1, ksize=3) / 8 * s.k; o2 = cv2.erode(ok.reshape(h, l).astype(np.uint8), np.ones((3, 3))); gx, gy = gx * o2, gy * o2
        nn = np.stack([-gx * 1.6, gy * 1.6, np.ones_like(gx)], 2); nn /= np.linalg.norm(nn, axis=2, keepdims=True)
        img[y0:y0 + h, x0:x0 + l] = C.reshape(h, l, 4); rn[y0:y0 + h, x0:x0 + l, 0] = nn[..., 0] * .5 + .5; rn[y0:y0 + h, x0:x0 + l, 1] = nn[..., 1] * .5 + .5; rn[y0:y0 + h, x0:x0 + l, 2] = R.reshape(h, l); ok_[y0:y0 + h, x0:x0 + l] = ok.reshape(h, l)
    # dilatation : remplit le vide avec le texel valide le plus proche
    _, lab = cv2.distanceTransformWithLabels(1 - ok_, cv2.DIST_L2, 3, labelType=cv2.DIST_LABEL_PIXEL); yy, xx = np.nonzero(ok_); idx = np.zeros(lab.max() + 1, int); idx[lab[yy, xx]] = np.arange(len(yy)); q = idx[lab]; img = img[yy[q], xx[q]]; rn = rn[yy[q], xx[q]]
    return sortie, img, rn

def divers():
    img = np.zeros((CH, CW, 4), F); img[..., :3] = .06; rn = np.zeros((CH, CW, 3), F); rn[..., :2] = .5; rn[..., 2] = .8
    Y, X = np.mgrid[0:CH, 0:CW].astype(F)
    for q, (cx, cy) in enumerate(JANTE):
        x, y = (X + .5 - (cx - MX)) / 124, (Y + .5 - (cy - MY)) / 124; r = np.hypot(x, y); a = np.arctan2(y, x); m = r < 1.03; c = np.full((CH, CW), .045, F); ru = np.full((CH, CW), .9, F); H = np.zeros((CH, CW), F)
        c = np.where((r > .74) & (np.abs(np.sin(r * 160)) > .8), .07, c); rj = .69; c = np.where(r < rj, .035, c)
        if q == 0:  # alliage, cinq branches doubles
            b = np.abs(((a * 5 / (2 * np.pi)) % 1) - .5) / 5 * 2 * np.pi * r; fend = np.abs(b) < .018 * (r / .4); ray = (b < .115 - .05 * r) & (r < rj)
            c = np.where(ray, .62 - .12 * (b / .1), c); c = np.where(ray & fend & (r > .3), .12, c); ru = np.where(ray, .3, ru); H = np.where(ray, .02, 0)
        else:  # enjoliveur, huit fentes
            b = ((a * 8 / (2 * np.pi)) % 1); fente = (r > .36) & (r < .58) & (b > .3) & (b < .7); c = np.where(r < rj, .5 - .1 * np.cos(r * 14), c); c = np.where(fente, .05, c); ru = np.where(r < rj, .38, ru); H = np.where((r < rj) & ~fente, .02, 0)
        an = (r > rj - .055) & (r < rj); c = np.where(an, .58, c); ru = np.where(an, .3, ru); H = np.where(an, .025, H); mo = r < .13; c = np.where(mo, .4 + .2 * (r < .1), c)
        for k in range(5): t = 2 * np.pi * (k + .5) / 5; e = np.hypot(x - .19 * np.cos(t), y - .19 * np.sin(t)); c = np.where(e < .025, .15, c)
        c = c * np.where(r < rj, 1 - .25 * (r / rj) ** 3, 1); sal = np.clip((y + .2) * .3, 0, .3) * (r < rj); H = cv2.GaussianBlur(H, (0, 0), 1.2); gx, gy = cv2.Sobel(H, -1, 1, 0) / 8 * 330, cv2.Sobel(H, -1, 0, 1) / 8 * 330
        col = cv2.GaussianBlur(np.stack([c * (1 - sal) + .14 * sal, c * (1 - sal) + .125 * sal, c * (1.02 - sal) + .11 * sal], 2), (0, 0), .6); img[m, :3] = col[m]; nn = np.stack([-gx, gy, np.ones_like(gx)], 2); nn /= np.linalg.norm(nn, axis=2, keepdims=True); rn[m, 0], rn[m, 1], rn[m, 2] = nn[m, 0] * .5 + .5, nn[m, 1] * .5 + .5, ru[m]
    for n, (c, m, r) in dict(noir=((.028, .028, .032), 0, .85), peint=((1, 1, 1), 1, .28), glace=((.3, .34, .4), 0, .05), chrome=((.6, .62, .64), 0, .2), pneu=((.045, .045, .048), 0, .93), plast=((.1, .1, .11), 0, .6)).items():
        x, y = APLAT[n][0] - MX, APLAT[n][1] - MY; img[y - 36:y + 36, x - 38:x + 38, :3] = c; img[y - 36:y + 36, x - 38:x + 38, 3] = m; rn[y - 36:y + 36, x - 38:x + 38, 2] = r
    for i, (x, y, l, h) in enumerate(PLAQUE):
        q = np.full((h * 4, l * 4, 3), (.82, .82, .78), np.float32); cv2.rectangle(q, (0, 0), (l * 4 - 1, h * 4 - 1), (.2, .2, .2), 8); q[8:-8, 8:88] = (.05, .1, .42); q[8:-8, -88:-8] = (.05, .1, .42)
        t = 'BL-94'; (tw, th), _ = cv2.getTextSize(t, cv2.FONT_HERSHEY_DUPLEX, 5.4, 16); cv2.putText(q, t, ((l * 4 - tw) // 2, h * 2 + th // 2), cv2.FONT_HERSHEY_DUPLEX, 5.4, (.07, .07, .08), 16, cv2.LINE_AA); img[y - MY:y - MY + h, x - MX:x - MX + l, :3] = cv2.resize(q, (l, h), interpolation=cv2.INTER_AREA) * .8; rn[y - MY:y - MY + h, x - MX:x - MX + l, 2] = .45
    return img, rn

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mobilier_autos_modeles.py')).read())
if __name__ == '__main__':
    at = os.path.join(TRAV, 'atlas.npz'); img = np.zeros((A, A, 4), F); rn = np.full((A, A, 3), .5, F)
    if os.path.exists(at) and SEUL: q = np.load(at); img, rn = q['img'], q['rn']
    img[MY:, MX:], rn[MY:, MX:] = divers()
    for i, sp in enumerate(MODELES):
        if SEUL and sp['nom'] not in SEUL: continue
        s = Auto(sp); so, im, r = construire(s, i); x, y = (i % 2) * CW, (i // 2) * CH; img[y:y + CH, x:x + CW], rn[y:y + CH, x:x + CW] = im, r
        np.savez(os.path.join(TRAV, sp['nom'] + '.npz'), dims=np.array([s.L, s.W, s.H, s.xr[0] - s.L / 2, s.xr[1] - s.L / 2]), **{f'{k}{n}': a for n, t in enumerate(so) for k, a in zip('pntf', t)})
    np.savez(at, img=img, rn=rn); u = (np.clip(img, 0, 1) * 255).astype(np.uint8); cv2.imwrite(os.path.join(TRAV, 'coul.png'), u[..., [2, 1, 0, 3]]); cv2.imwrite(os.path.join(TRAV, 'coul_rgb.png'), u[..., [2, 1, 0]]); cv2.imwrite(os.path.join(TRAV, 'nr.png'), (np.clip(rn, 0, 1) * 255).astype(np.uint8)[..., [2, 1, 0]])
