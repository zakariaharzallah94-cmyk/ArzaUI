"""Modèles du décor (bois, fer, pierre, tuiles) construits par code + statues sculptées -> public/assets/data/decor-modeles.{bin,json} et textures en bande.
venv/bin/python tools/decor-modeles.py   (après decor-matieres.py et decor-sculpt.py)"""
import os, sys, json, numpy as np, trimesh, cv2, fast_simplification
from scipy.spatial import cKDTree
ICI = os.path.dirname(os.path.abspath(__file__)); D = '/home/user/pub3d/boislabbe/decor/'; RAW = ICI + '/../raw/decor/'; OUT = ICI + '/../public/assets/'
SCULPT = ['renard', 'toro', 'gardien', 'stele']; Z = np.load(D + 'couches.npz'); NOMS = [str(n) for n in Z['noms']] + ['plaque'] + SCULPT; CO = {n: i for i, n in enumerate(NOMS)}
rng = np.random.default_rng(3); pi = np.pi; v3 = lambda *a: np.array(a, float); un = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)
TUILE = dict(laque_rouge=1.1, laque_noire=1.1, vieux_bois=.9, granite=1.1, tuile=.6, fer=.45, corde=1, crepi=1.6, mur_pierre=1.5, papier=.7, plaque=1)
class Modele:
    def __init__(s, fin): s.fin, s.L, s.nv = fin, [], 0; s.T = np.eye(4)
    def ajoute(s, P, N, UV, T, couche, teinte=1., mousse=0., emi=0.):
        P, N, UV, T = np.asarray(P, float), np.asarray(N, float), np.asarray(UV, float), np.asarray(T, int); n = len(P)
        P = P @ s.T[:3, :3].T + s.T[:3, 3]; N = un(N @ np.linalg.inv(s.T[:3, :3]))
        g = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); k = (g * N[T].sum(1)).sum(1) < 0; T = T.copy(); T[k] = T[k][:, ::-1]
        t = np.asarray(teinte, float); t = t if t.ndim == 2 else np.broadcast_to(t if t.ndim else np.full(3, t), (n, 3)); s.L.append((P, N, UV, T + s.nv, np.full(n, CO[couche]), np.array(t), np.broadcast_to(mousse, n).astype(float), np.broadcast_to(emi, n).astype(float))); s.nv += n
    def tr(s, t=(0, 0, 0), ry=0., rx=0., rz=0.):
        m = trimesh.transformations; a = m.translation_matrix(t) @ m.rotation_matrix(ry, [0, 1, 0]) @ m.rotation_matrix(rx, [1, 0, 0]) @ m.rotation_matrix(rz, [0, 0, 1]); ancien = s.T; s.T = s.T @ a
        class C:
            def __enter__(_): return s
            def __exit__(_, *a): s.T = ancien
        return C()
    def balaye(s, ch, pr, nr, couche, ech=1., bouts=(1, 1), bis=0., haut=(0, 1, 0), teinte=1., mousse=0., emi=0., tuile=None, uc=None, ouvert=False):
        """profil fermé (points et normales 2D) le long d'un chemin"""
        ch = np.asarray(ch, float); m = len(ch); pr, nr = np.asarray(pr, float), np.asarray(nr, float); e = np.ones(m) * np.asarray(ech, float); t = tuile or TUILE[couche]
        ta = un(np.gradient(ch, axis=0)); x = un(np.cross(np.broadcast_to(v3(*haut), ta.shape), ta)); y = np.cross(ta, x); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ch, axis=0), axis=1))]; biz = bool(bis and s.fin)
        if biz: r = np.abs(pr).max(0).min(); j = np.r_[0, 0, np.arange(1, m - 1), m - 1, m - 1]; ch = np.vstack([ch[:1], ch[:1] + ta[:1] * bis, ch[1:-1], ch[-1:] - ta[-1:] * bis, ch[-1:]]); k = 1 - min(bis / (r * e.min()), .6); e = np.r_[e[0] * k, e[0], e[1:-1], e[-1], e[-1] * k]; x, y, ta = x[j], y[j], ta[j]; d = np.r_[0, bis, d[1:-1], d[-1] - bis, d[-1]]; m = len(ch)
        k = len(pr); fer = pr if ouvert else np.vstack([pr, pr[:1]]); nf = nr if ouvert else np.vstack([nr, nr[:1]]); kk = len(fer); pe = np.r_[0, np.cumsum(np.linalg.norm(np.diff(fer, axis=0), axis=1))] * (np.mean(e) if not uc else 1)
        P = ch[:, None] + (x[:, None] * fer[None, :, :1] + y[:, None] * fer[None, :, 1:]) * e[:, None, None]; N = x[:, None] * nf[None, :, :1] + y[:, None] * nf[None, :, 1:]
        if biz: N[0] = N[0] * .3 - ta[0]; N[-1] = N[-1] * .3 + ta[-1]
        o = rng.random(2) * 5; U = pe / pe[-1] * uc if uc else pe / t + o[0]; uv = np.stack(np.broadcast_arrays(U[None], d[:, None] / t + o[1]), -1)
        i, j = np.meshgrid(np.arange(m - 1), np.arange(kk - 1), indexing='ij'); a = (i * kk + j).ravel(); T = np.r_[np.c_[a, a + 1, a + kk], np.c_[a + 1, a + kk + 1, a + kk]]; s.ajoute(P.reshape(-1, 3), N.reshape(-1, 3), uv.reshape(-1, 2), T, couche, teinte, mousse, emi)
        for b, q in ((0, bouts[0]), (-1, bouts[1])):
            if q and not ouvert and e[b] > 1e-3: s.ajoute(P[b][:k], np.tile((-1 if b == 0 else 1) * ta[b], (k, 1)), pr * e[b] / t + o, [[0, a, a + 1] for a in range(1, k - 1)], couche, teinte, mousse, emi)
    def poutre(s, a, b, l, h, couche, bis=.012, seg=1, cour=None, **k):
        a, b = v3(*a), v3(*b); L = np.linalg.norm(b - a); u = lin(0, 1, seg + 1) if seg < 4 else np.r_[0, lin(.06, .94, seg - 1), 1]; ch = a + (b - a) * u[:, None]; ch = np.array([cour(p) for p in ch]) if cour else ch; l, h, c = l / 2, h / 2, bis
        if s.fin and bis: pr = [(l, -h + c), (l, h - c), (l - c, h), (-l + c, h), (-l, h - c), (-l, -h + c), (-l + c, -h), (l - c, -h)]
        else: pr = [(l, -h), (l, h), (l, h), (-l, h), (-l, h), (-l, -h), (-l, -h), (l, -h)]
        s.balaye(ch, pr, [(1, 0), (1, 0), (0, 1), (0, 1), (-1, 0), (-1, 0), (0, -1), (0, -1)], couche, bis=bis, haut=k.pop('haut', None) or ((0, 0, 1) if abs(un(b - a)[1]) > .9 else (0, 1, 0)), **k)
    def rond(s, ch, r, couche, n=12, **k):
        n = n if s.fin else max(3, n // 2); a = np.arange(n) / n * 2 * pi; c = np.c_[np.cos(a), np.sin(a)]; ch = np.asarray(ch, float); s.balaye(ch, c, c, couche, ech=r, haut=k.pop('haut', None) or ((0, 0, 1) if abs(un(ch[-1] - ch[0])[1]) > .8 else (0, 1, 0)), **k)
    def tour(s, pro, couche, n=16, teinte=1., mousse=0., emi=0., tuile=None, faces=False, dec=0.):
        n = n if s.fin else (n if faces else max(5, n // 2)); pro = np.asarray(pro, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pro, axis=0), axis=1))]; t = tuile or TUILE[couche]; o = rng.random(2) * 4; a = np.arange(n + 1) / n * 2 * pi + dec; c, q = np.cos(a), np.sin(a); j = np.arange(n); T = np.r_[np.c_[j, j + 1, j + n + 1], np.c_[j + 1, j + n + 2, j + n + 1]]
        for i in range(len(pro) - 1):
            (r0, y0), (r1, y1) = pro[i], pro[i + 1]; nn = un(v3(y1 - y0, r0 - r1, 0)); rm = max(r0, r1); P = np.r_[np.c_[c * r0, 0 * a + y0, q * r0], np.c_[c * r1, 0 * a + y1, q * r1]]; uv = np.r_[np.c_[a * rm / t, 0 * a + d[i] / t], np.c_[a * rm / t, 0 * a + d[i + 1] / t]] + o
            if faces: b = np.r_[j, j] / n * 2 * pi + pi / n + dec; s.ajoute(P[T].reshape(-1, 3), np.repeat(np.c_[np.cos(b) * nn[0], 0 * b + nn[1], np.sin(b) * nn[0]], 3, 0), uv[T].reshape(-1, 2), np.arange(6 * n).reshape(-1, 3), couche, teinte, mousse, emi)
            else: s.ajoute(P, np.tile(np.c_[c * nn[0], 0 * a + nn[1], q * nn[0]], (2, 1)), uv, T, couche, teinte, mousse, emi)
    def anneau(s, c, R, r, couche, n=20, k=6, axe='y', **q):
        n = n if s.fin else 7; a = lin(0, 2 * pi, n + 1); s.rond(np.array({'y': (np.cos(a) * R, 0 * a, np.sin(a) * R), 'z': (np.cos(a) * R, np.sin(a) * R, 0 * a)}[axe]).T + v3(*c), r, couche, n=k, bouts=(0, 0), haut=dict(y=(0, 1, 0), z=(0, 0, 1))[axe], **q)
    def plaque(s, c, l, h, couche, **q): x, y, z = c; s.ajoute([(x + a * l / 2, y + b * h / 2, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 0, 1)] * 4, [(0, 0), (1, 0), (1, 1), (0, 1)], [[0, 1, 2], [0, 2, 3]], couche, **q)
    def shide(s, p, h=.42, l=.13, ry=0.):   # papier plié en zigzag
        with s.tr(p, ry):
            y, x, q = 0., -l / 2, h / 4
            for i in range(4 if s.fin else 1):
                g = i % 2 * 2 - 1; z = .02 * g; hh = q * 1.2 if s.fin else h * .9; P = [(x, y, z), (x + l, y, -z), (x + l + l * .16 * g, y - hh, -z), (x + l * .16 * g, y - hh, z)]
                for sg in (1, -1): s.ajoute(P, [(0, .2, sg)] * 4, [(0, 0), (.2, 0), (.2, .2), (0, .2)], [[0, 1, 2], [0, 2, 3]], 'papier', .93)
                y -= q * .94; x -= l * .3 * g
    def corde(s, ch, r, n=8, **k): s.rond(ch, r, 'corde', n=n, uc=1, tuile=max(np.max(r) * 9, .05), **k)
    def pan(s, l, p, y0, y1, ry=0., pas=.2, cb=0., ep=.05):   # pan de toit à tuiles rondes, de la faîtière (0, y1) à l'égout (p, y0)
        with s.tr((0, 0, 0), ry):
            u = lin(0, 1, 5 if s.fin and cb else 2); ch = np.c_[0 * u, y1 + (y0 - y1) * u - cb * np.sin(pi * u) + cb * .5 * u ** 4, p * u]; l2 = l / 2
            s.balaye(ch, [(l2, -ep), (l2, 0), (l2, 0), (-l2, 0), (-l2, 0), (-l2, -ep), (-l2, -ep), (l2, -ep)], [(1, 0), (1, 0), (0, 1), (0, 1), (-1, 0), (-1, 0), (0, -1), (0, -1)], 'tuile', mousse=.5)
            if not s.fin: return
            k = max(2, int(round(l / pas))); a = lin(0, pi, 5); c = np.c_[np.cos(a), np.sin(a)]
            for i in range(k + 1): x = -l2 + l * i / k; s.balaye(ch + v3(x, -.004, .012), c, c, 'tuile', ech=.036, mousse=.45, teinte=.85 + .3 * rng.random(), ouvert=True); f = ch[-1] + v3(x, .008, .018); s.ajoute([f] + [f + v3(np.cos(b) * .046, np.sin(b) * .046, 0) for b in lin(0, 2 * pi, 8)[:-1]], [(0, 0, 1)] * 8, [(0, 0)] * 8, [[0, j + 1, (j + 1) % 7 + 1] for j in range(7)], 'tuile')
    def fini(s, ao=True, R=.45, k=56, sol=True, mini=.3):
        P, N, UV, T, C, Te, Mo, Em = (np.concatenate(q) for q in zip(*s.L)); o = np.ones(len(P))
        if ao and s.fin:
            ri = trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(P, T, process=False)); r = np.random.default_rng(1); a = np.zeros(len(P))
            for _ in range(k):
                d = un(un(r.normal(size=(len(P), 3))) + N); p = P + N * .006; b = (p[:, 1] + d[:, 1] * R < 0) & (p[:, 1] >= -.01) & sol; h, q, _ = ri.intersects_location(p, d, multiple_hits=False); t = np.zeros(len(p), bool); t[q] = np.linalg.norm(h - p[q], axis=1) < R; a += np.where(b, .35, 1) * ~t
            o = mini + (1 - mini) * np.clip(a / k * 1.15, 0, 1)
        return dict(P=P, N=N, UV=UV, T=T, C=C, Te=np.where(Em[:, None] > 0, Te, Te * o[:, None]), Mo=Mo, Em=Em)
lin = np.linspace

def torii(M, a, H, grand):
    f = M.fin; r = .31 if grand else .125; inc = .045; k = 1. if grand else .42; hn = H * (.70 if grand else .72); hs = H - .72 * k
    for c in (-1, 1):
        x = lambda y: c * (a - inc * y); y = lin(0, hs + .05, 9 if f else 3); M.rond(np.c_[x(y), y, 0 * y], r * (1 - .13 * y / hs), 'laque_rouge', n=20 if grand else 12, bouts=(0, 0))
        M.rond([(x(-.2), -.2, 0), (x(.2 * k), .2 * k, 0), (x(1.15 * k), 1.15 * k, 0)], r * 1.09, 'laque_noire', n=20 if grand else 12, bis=.012 * k + .003)
        with M.tr((x(0), 0, 0)): M.tour([(r * 1.75, -3 if grand else -1.2), (r * 1.75, .12 * k), (r * 1.66, .2 * k), (r * 1.4, .27 * k), (r * 1.02, .3 * k)], 'granite', n=16, mousse=.8)
        if grand:
            for yy in (1.62, hn - .55): M.anneau((x(yy), yy, 0), r * .985, .028, 'fer', n=22, k=6)
            for z in (-1, 1):      # piliers d'appui
                X, zz = c * (a + .02), z * 1.5; M.poutre((X, -3, zz), (X, .16, zz), .46, .46, 'granite', .03, mousse=.8); M.poutre((X, .16, zz), (X - c * .1, 3.35, zz * .97), .25, .25, 'laque_rouge', .025, seg=5); M.poutre((X, .12, zz), (X - c * .01, .72, zz), .29, .29, 'laque_noire', .02)
                with M.tr((X - c * .1, 3.36, zz * .97)):
                    M.poutre((-.33, .05, 0), (.33, .05, 0), .3, .1, 'laque_noire', .015); M.rond([(-.43, .33, 0), (.43, .33, 0)], .05, 'tuile', n=8, bis=.01)
                    for ry in (0, pi): M.pan(.8, .3, .1, .3, ry=ry, pas=.2)
            for yy, h in ((1.02, .24), (2.72, .26)):
                X = c * (a - .03 * yy); M.poutre((X, yy, -1.85), (X, yy, 1.85), .15, h, 'laque_rouge', .018, seg=6)
                for z in (-1, 1): M.poutre((X, yy + h / 2 + .03, z * .42), (X, yy + h / 2 + .03, z * .30), .2, .07, 'laque_noire', .008)
    ln = a + (1.05 if grand else .42); M.poutre((-ln, hn, 0), (ln, hn, 0), .2 * k + .02, .42 * k, 'laque_rouge', .02 * k + .003, seg=8)
    for c in (-1, 1):
        for q in (-1, 1): X = c * (a - inc * hn); M.poutre((X + q * (r + .02 * k), hn + .25 * k, 0), (X + q * (r + .24 * k), hn + .25 * k, 0), .26 * k, .1 * k, 'laque_noire', .008)
    Ls = a + (1.35 if grand else .55); e = .42 * k; sori = lambda p: v3(p[0], p[1] + e * (abs(p[0]) / Ls) ** 2.6, p[2])
    M.poutre((-Ls, hs + .2 * k, 0), (Ls, hs + .2 * k, 0), .44 * k, .34 * k, 'laque_rouge', .025 * k, seg=14 if f else 6, cour=sori); Lk = Ls + .4 * k; M.poutre((-Lk, hs + .56 * k, 0), (Lk, hs + .56 * k, 0), .6 * k, .34 * k, 'laque_noire', .03 * k, seg=16 if f else 6, cour=sori)
    u = lin(-Lk - .06, Lk + .06, 17 if f else 7); ar = np.array([sori(v3(x, hs + .74 * k, 0)) for x in u]); w = .46 * k; h = .2 * k; q = un(v3(h, w))     # petit toit de tuiles qui suit la courbe
    M.balaye(ar, [(w, -.03 * k), (w, .03 * k), (w, .03 * k), (0, h), (0, h), (-w, .03 * k), (-w, .03 * k), (-w, -.03 * k), (-w, -.03 * k), (w, -.03 * k)], [(1, 0), (1, 0), q, q, (-q[0], q[1]), (-q[0], q[1]), (-1, 0), (-1, 0), (0, -1), (0, -1)], 'tuile', mousse=.5); M.rond(ar + v3(0, h + .01, 0), .055 * k + .012, 'tuile', n=8, bis=.02 * k)
    if f:
        nb = int(2 * Lk / (.24 if grand else .2))
        for i in range(nb + 1):
            x = -Lk + 2 * Lk * i / nb
            for z in (-1, 1): M.rond([sori(v3(x, hs + .74 * k + h, 0)), sori(v3(x, hs + .78 * k, z * w * 1.04))], .038 * k + .008, 'tuile', n=6, bouts=(0, 1), teinte=.85 + .3 * rng.random(), mousse=.4)
    y0, y1 = hn + .2 * k, hs + .04 * k; M.poutre((0, y0, 0), (0, y1, 0), .3 * k, .22 * k, 'laque_rouge', .012); pl, ph = (1.12, 1.24) if grand else (.44, .5)
    with M.tr((0, (y0 + y1) / 2 - .02 * k, .2 * k + .03), rx=.12):
        M.poutre((0, -ph / 2, 0), (0, ph / 2, 0), pl, .06 * k + .01, 'laque_noire', .01); M.plaque((0, 0, .035 * k + .007), pl * .88, pl * .88, 'plaque')
        for c in (-1, 1): M.poutre((c * pl / 2, -ph / 2 - .06 * k, .01), (c * pl / 2, ph / 2 + .06 * k, .01), .1 * k, .13 * k, 'laque_rouge', .012 * k); M.poutre((-pl / 2 - .09 * k, c * ph / 2, .015), (pl / 2 + .09 * k, c * ph / 2, .015), .13 * k, .1 * k, 'laque_rouge', .012 * k)
    an = a - inc * hn - r * .6; u = lin(-1, 1, 25 if f else 9); yc = lambda u: hn - .42 * k - (.62 if grand else .3) * (1 - u * u); zc = r * .25 + .1 * k      # corde sacrée
    M.corde(np.c_[u * an, yc(u), 0 * u + zc], (.17 if grand else .062) * (1 - .55 * np.abs(u) ** 1.5), n=10)
    for u in ((-.62, -.22, .22, .62) if grand else (-.42, .42)): y = yc(u) - .1 * k; M.rond([(u * an, y, zc), (u * an, y - .14 * k, zc), (u * an, y - .62 * k, zc)], v3(.05, .075, .15) * k, 'corde', n=9, tuile=.5, teinte=.92)
    for u in ((-.8, -.42, 0, .42, .8) if grand else (-.72, 0, .72)): M.shide((u * an, yc(u) - .1 * k, zc + .02), .8 * k + .06, .26 * k + .03)
def brasero(M):
    f = M.fin
    for i in range(3):
        with M.tr(ry=i * 2 * pi / 3):
            t = lin(0, 1, 9 if f else 4); M.balaye(np.c_[.4 - .3 * np.sin(pi * t * .9) ** 1.1 + .06 * t, t, 0 * t], [(.016, -.02), (.016, .02), (-.016, .02), (-.016, -.02)], [(1, -1), (1, 1), (-1, 1), (-1, -1)], 'fer', haut=(0, 0, 1))
            if f: b = lin(0, 5.4, 11); q = .065 * (1 - b / 7.5); M.rond(np.c_[.44 + np.sin(b) * q, .065 - np.cos(b) * q, 0 * b], .011, 'fer', n=5, haut=(0, 0, 1))
    for y, R, r in ((.74, .175, .015), (.97, .30, .014), (1.2, .375, .02), (.34, .16, .011)): M.anneau((0, y, 0), R, r, 'fer', n=24, k=6)
    n = 14 if f else 7
    for i in range(n):
        with M.tr(ry=i * 2 * pi / n):
            t = lin(0, 1, 5 if f else 2); M.balaye(np.c_[.17 + .205 * t ** .8, .72 + .5 * t, 0 * t], [(.012, -.005), (.012, .005), (-.012, .005), (-.012, -.005)], [(1, -1), (1, 1), (-1, 1), (-1, -1)], 'fer', haut=(0, 0, 1))
            if f: M.rond([(.375, 1.2, 0), (.41, 1.27, 0), (.425, 1.36, 0)], [.012, .02, .002], 'fer', n=4, haut=(0, 0, 1))
    M.tour([(0, .7), (.16, .71), (.21, .8), (.295, .98), (.27, .98), (0, .94)], 'fer', n=16)
    for i in range(26 if f else 7):   # braises et bûches
        a, R = rng.random() * 6.3, .25 * rng.random() ** .5; ic = trimesh.creation.icosphere(0); g = rng.random(); M.ajoute(ic.vertices * rng.uniform(.045, .085) * rng.uniform(.7, 1.25, (12, 3)) + v3(np.cos(a) * R, 1.0 + rng.random() * .06 + .05 * (1 - R / .25), np.sin(a) * R), ic.vertices, ic.vertices[:, :2], ic.faces, 'fer', v3(1, .24 + .2 * g, .05 + .05 * g), 0, .35 + .6 * rng.random())
    for i in range(5 if f else 3): a = i * 1.35 + .3; M.rond([(np.cos(a) * .3, .98, np.sin(a) * .3), (np.cos(a) * .12, 1.13, np.sin(a) * .12), (-np.cos(a) * .05, 1.27, -np.sin(a) * .05)], [.05, .048, .035], 'vieux_bois', n=7, teinte=.16)
def mat(M, H):
    M.poutre((0, -1.2, 0), (0, .3, 0), .42, .42, 'granite', .03, mousse=.7); M.poutre((0, .3, 0), (0, .38, 0), .34, .34, 'granite', .02, mousse=.7); y = lin(.3, H, 7 if M.fin else 2); M.rond(np.c_[0 * y, y, 0 * y], lin(.088, .066, len(y)), 'laque_noire', n=10); M.rond([(0, 1.9, 0), (0, 2.5, 0)], .09, 'laque_rouge', n=10)
    for y in (.44, 1.86, 2.54, H - .5) if M.fin else (): M.anneau((0, y, 0), .085, .012, 'fer', n=12, k=5)
    M.tour([(0, H + .3), (.012, H + .26), (.05, H + .14), (.035, H + .08), (.1, H + .03), (.1, H - .01), (.06, H - .02)], 'fer', n=10); M.poutre((-.5, H - .28, 0), (.5, H - .28, 0), .07, .09, 'laque_rouge', .008, seg=4, cour=lambda p: v3(p[0], p[1] + .16 * (abs(p[0]) / .5) ** 2, p[2]))
    for c in (-1, 1): M.rond([(c * .07, H - .8, 0), (c * .36, H - .28, 0)], .014, 'fer', n=5)
def hampe(M):
    M.poutre((0, -1, 0), (0, .26, 0), .5, .5, 'granite', .035, mousse=.8); M.poutre((0, .26, 0), (0, .36, 0), .36, .36, 'granite', .02, mousse=.7); y = lin(.3, 5.75, 6 if M.fin else 2); M.rond(np.c_[0 * y, y, 0 * y], lin(.058, .04, len(y)), 'laque_noire', n=9); M.tour([(0, 6.15), (.03, 6.02), (.048, 5.92), (.02, 5.82), (.06, 5.78), (.06, 5.72), (.03, 5.7)], 'fer', n=9)
    M.rond([(-.12, 5.42, .05), (1.02, 5.42, .05)], .022, 'fer', n=7); M.rond([(0, 5.05, 0), (.42, 5.4, .05)], .012, 'fer', n=5); M.rond([(0, 1.92, 0), (.16, 1.92, .05)], .012, 'fer', n=5)
    for y, R in ((5.42, .052), (.9, .062), (1.92, .06)) if M.fin else (): M.anneau((0, y, 0), R, .013, 'fer', n=10, k=5)
def potence(M):   # barre murale : le mur est en z = 0
    for c in (-1, 1): M.poutre((c * .55, -.12, .012), (c * .55, .16, .012), .1, .024, 'fer', .006); M.rond([(c * .55, 0, 0), (c * .55, 0, .3)], .015, 'fer', n=6); M.rond([(c * .55, -.1, .01), (c * .55, -.08, .16), (c * .55, 0, .27)], .01, 'fer', n=5); M.rond([(c * .72, 0, .3), (c * .77, 0, .3), (c * .84, 0, .3)], [.02, .036, .003], 'fer', n=6)
    M.rond([(-.72, 0, .3), (.72, 0, .3)], .02, 'fer', n=7)
BOUGIES = [(0, 0, .19, .034), (.1, .05, .12, .03), (-.09, .06, .15, .028), (.03, -.1, .09, .036), (-.13, -.06, .07, .03), (.17, -.06, .2, .026)]
def bougie(M, x, y, z, h, r):
    with M.tr((x, y, z)): M.tour([(r * 1.5, -.02), (r * 1.35, .006), (r, .02), (r * .96, h), (r * .8, h + .005), (r * .35, h - .008), (0, h - .01)] if M.fin else [(r, -.02), (r, h), (0, h)], 'papier', n=10, teinte=v3(1, .55, .26), emi=.09, tuile=.3); M.rond([(0, h - .01, 0), (.002, h + .018, 0)], .0025, 'fer', n=4)
def bougies(M): [bougie(M, x, 0, z, h, r) for x, z, h, r in BOUGIES]
def andon(M):   # lanterne posée, bois laqué et papier
    f = M.fin; h, l = .62, .15; M.poutre((0, 0, 0), (0, .05, 0), .38, .38, 'laque_noire', .012); M.poutre((0, .05, 0), (0, .08, 0), .33, .33, 'laque_noire', .01)
    for c in (-1, 1):
        for d in (-1, 1): M.poutre((c * l, .07, d * l), (c * l, h + .06, d * l), .026, .026, 'laque_noire', .004)
    for i in range(4):
        with M.tr(ry=i * pi / 2):
            M.plaque((0, .07 + h / 2, l - .004), l * 2, h - .02, 'papier', teinte=v3(1, .5, .18), emi=.62)
            for y in ((.14, .3, .46, .62) if f else (.3,)): M.poutre((-l, y, l), (l, y, l), .012, .012, 'laque_noire', 0)
            M.poutre((0, .08, l), (0, h + .04, l), .012, .012, 'laque_noire', 0)
    M.poutre((0, h + .07, 0), (0, h + .105, 0), .39, .39, 'laque_noire', .01); M.poutre((0, h + .105, 0), (0, h + .14, 0), .3, .3, 'laque_noire', .01)
    if f: M.rond([(-.1, h + .13, 0), (-.09, h + .24, 0), (0, h + .28, 0), (.09, h + .24, 0), (.1, h + .13, 0)], .007, 'fer', n=5, haut=(0, 0, 1))
def muret(M):
    M.poutre((-1, .16, 0), (1, .16, 0), .46, .92, 'mur_pierre', .03, mousse=.7, seg=3); M.poutre((-1, .98, 0), (1, .98, 0), .3, .74, 'crepi', .01, seg=4); M.poutre((-1, 1.36, 0), (1, 1.36, 0), .42, .09, 'vieux_bois', .01, teinte=.6)
    for x in (-1., 0): M.poutre((x, .6, 0), (x, 1.34, 0), .13, .335, 'vieux_bois', .01, teinte=.62)
    for ry in (0, pi): M.pan(2.0, .37, 1.4, 1.64, ry=ry)
    M.poutre((-1, 1.655, 0), (1, 1.655, 0), .13, .07, 'tuile', .01, mousse=.5); M.rond([(-1, 1.71, 0), (1, 1.71, 0)], .058, 'tuile', n=9, mousse=.5)
def hokora(M):
    f = M.fin; M.poutre((0, -.6, 0), (0, .34, 0), 1.9, 1.7, 'mur_pierre', .03, mousse=.8); M.poutre((0, .34, 0), (0, .46, 0), 1.7, 1.5, 'granite', .03, mousse=.8); M.poutre((0, -.4, .98), (0, .16, .98), .9, .5, 'granite', .03, mousse=.8)
    for c in (-1, 1):
        for d in (-1, 1): M.poutre((c * .58, .46, d * .5 - .06), (c * .58, 1.86, d * .5 - .06), .13, .13, 'laque_rouge', .014, seg=4)
        M.poutre((c * .58, .72, -.72), (c * .58, .72, .66), .08, .12, 'laque_rouge', .01); M.poutre((c * .58, 1.72, -.8), (c * .58, 1.72, .72), .09, .13, 'laque_noire', .01); M.poutre((c * .58, 1.24, -.56), (c * .58, 1.24, .4), .03, .92, 'vieux_bois', 0, teinte=.55)
    for z, y in ((.46, 1.78), (-.56, 1.78), (.46, .74), (-.56, .74)): M.poutre((-.74, y, z), (.74, y, z), .1, .13, 'laque_rouge', .012, seg=3)
    M.poutre((-.6, 1.24, -.56), (.6, 1.24, -.56), .03, .96, 'vieux_bois', 0, teinte=.55); M.poutre((0, .66, -.06), (0, .7, -.06), 1.3, 1.1, 'vieux_bois', .01, teinte=.7); M.plaque((0, 1.26, .36), 1.04, .9, 'papier', teinte=v3(1, .42, .12), emi=.5)
    for x in lin(-.52, .52, 11) if f else (0,): M.poutre((x, .8, .38), (x, 1.72, .38), .022, .03, 'laque_noire', 0)
    for y in (.86, 1.1, 1.34, 1.58) if f else (1.2,): M.poutre((-.53, y, .385), (.53, y, .385), .03, .03, 'laque_noire', 0)
    for ry in (0, pi): M.pan(2.0, 1.06, 1.74, 2.52, ry=ry, pas=.17, cb=.09, ep=.07)
    for c in (-1, 1):
        for d in (-1, 1): M.poutre((c * .93, 1.8, d * .9), (c * .93, 2.4, d * .02), .06, .14, 'laque_rouge', .01); M.poutre((c * .98, 2.3, -d * .22), (c * .98, 3.02, d * .3), .05, .11, 'laque_rouge', .008)
        M.ajoute([(c * .8, 1.84, -.6), (c * .8, 1.84, .6), (c * .8, 2.42, 0)], [(c, 0, 0)] * 3, [(0, 0), (1, 0), (.5, .6)], [[0, 1, 2]], 'vieux_bois', .5)
    M.poutre((-1.06, 2.54, 0), (1.06, 2.54, 0), .2, .12, 'tuile', .02, mousse=.4); M.rond([(-1.08, 2.63, 0), (1.08, 2.63, 0)], .075, 'tuile', n=9, mousse=.4)
    for x in (-.6, 0, .6): M.rond([(x, 2.72, -.26), (x, 2.72, .26)], .06, 'laque_noire', n=8, bis=.012)
    u = lin(-1, 1, 15 if f else 6); M.corde(np.c_[u * .7, 1.62 - .1 * (1 - u * u), 0 * u + .58], .06 * (1 - .5 * np.abs(u) ** 1.6)); [M.shide((x, 1.5 + .05 * abs(x), .6), .36, .12) for x in (-.42, 0, .42)]
def autel(M):
    f = M.fin; M.poutre((0, -.6, 0), (0, .2, 0), 2.5, 1.7, 'granite', .03, mousse=.8); M.poutre((0, .2, -.1), (0, .36, -.1), 2.0, 1.2, 'granite', .03, mousse=.7); M.poutre((0, .86, -.1), (0, 1.0, -.1), 1.75, .86, 'granite', .03, mousse=.6)
    for x in (-.62, .62): M.poutre((x, .36, -.1), (x, .86, -.1), .26, .62, 'granite', .025, mousse=.5, seg=2)
    for x in (-.7, .72):
        with M.tr((x, 1.0, 0)): M.tour([(.07, 0), (.075, .02), (.03, .05), (.022, .16), (.05, .2), (.07, .22), (.04, .23), (0, .23)], 'fer', n=12)
        bougie(M, x, 1.23, 0, .13, .028)
    with M.tr((0, 1.0, -.1)): M.tour([(.09, 0), (.1, .02), (.16, .1), (.2, .13), (.185, .135), (.12, .07), (0, .06)], 'fer', n=16); M.tour([(.13, .085), (.06, .12), (0, .125)], 'fer', n=10, teinte=v3(1, .22, .05), emi=.5)
    for x, q in ((-.42, 'laque_noire'), (.4, 'laque_rouge')):
        with M.tr((x, 1.0, -.2)): M.tour([(.05, 0), (.075, .04), (.08, .1), (.045, .16), (.022, .2), (.03, .235), (.018, .24)], q, n=12, tuile=.4)
    x = lin(-.87, .87, 13 if f else 5); M.corde(np.c_[x, .93 - .03 * np.cos(x * 7), 0 * x + .345], .035, n=7); [M.shide((x, .89, .36), .26, .09) for x in (-.55, -.18, .18, .55)]
def poteau(M): M.poutre((0, -.8, 0), (0, .72, 0), .2, .2, 'granite', .02, mousse=.7, seg=2); M.tour([(.145, .72), (.145, .76), (0, .9)], 'granite', n=4, mousse=.7, faces=True, dec=pi / 4); M.anneau((0, .6, 0), .14, .013, 'fer', n=12, k=5)
def chaine(M):   # portée 2,4 m entre deux poteaux
    yc = lambda x: .58 - .3 * (1 - (x / 1.1) ** 2)
    if not M.fin: x = lin(-1.1, 1.1, 6); M.rond(np.c_[x, yc(x), 0 * x], .016, 'fer', n=6); return
    for i, x in enumerate(lin(-1.08, 1.08, 27)):
        a = lin(0, 2 * pi, 8)
        with M.tr((x, yc(x), 0), rz=np.arctan2(yc(x + .01) - yc(x - .01), .02)): M.rond(np.c_[np.cos(a) * .056, np.sin(a) * .03 * (i % 2), np.sin(a) * .03 * (1 - i % 2)], .0105, 'fer', n=4, bouts=(0, 0), haut=(0, 0, 1) if i % 2 else (0, 1, 0))
def corde_arbre(M):   # rayon 1, mis à l'échelle du tronc
    a = lin(0, 2 * pi, 21 if M.fin else 9); M.corde(np.c_[np.cos(a), 1.62 + .05 * np.sin(a * 2), np.sin(a)], .13, bouts=(0, 0), haut=(0, 1, 0)); [M.rond([(np.sin(b) * 1.06, 1.5, np.cos(b) * 1.06), (np.sin(b) * 1.12, 1.1, np.cos(b) * 1.12)], [.07, .14], 'corde', n=7, tuile=.6) for b in (.3, 2.4, 4.4)]; [M.shide((np.sin(b) * 1.12, 1.52, np.cos(b) * 1.12), .55, .24, ry=b) for b in (0, .9, 1.9, 3.1, 4.0, 5.2)]
def gltf(n, k):
    g = json.load(open(RAW + f'{n}/{n}.gltf')); b = open(RAW + f"{n}/" + g['buffers'][0]['uri'], 'rb').read(); p = g['meshes'][k]['primitives'][0]
    def acc(i): a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; q = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; ty = {5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]; assert v.get('byteStride', 0) in (0, np.dtype(ty).itemsize * q); return np.frombuffer(b, ty, a['count'] * q, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, q)
    return acc(p['attributes']['POSITION']), acc(p['attributes']['NORMAL']), acc(p['attributes']['TEXCOORD_0']), acc(p['indices']).reshape(-1, 3)
def simplif(P, T, n): return (P, T) if n >= len(T) else fast_simplification.simplify(np.asarray(P, np.float32), np.asarray(T, np.int64), target_count=n, agg=7)
def sabre(M):   # Poly Haven, planté lame en bas ; repère d'origine : lame vers +y
    P, N, UV, T = gltf('antique_katana_01', 0); V, F = simplif(P, T, 1500 if M.fin else 70); j = cKDTree(P).query(V)[1]; M.ajoute(v3(1, -1, 1) * 1.2 * (V - v3(0, .5, 0)), N[j] * v3(1, -1, 1), np.c_[UV[j][:, 0], 1 - UV[j][:, 1]], F, 'sabre')
def rocher(M, k):
    P, _, _, T = gltf('rock_moss_set_01', k); q = trimesh.Trimesh(P, T, process=True); V, F = simplif(q.vertices, q.faces, 420 if M.fin else 70); q = trimesh.Trimesh(V * .42, F, process=True); cubique(M, np.asarray(q.vertices), q.vertex_normals, q.faces, 'granite', mousse=1.)
def cubique(M, V, N, F, couche, teinte=1., mousse=0.):   # dépliage par projection sur l'axe dominant
    g = np.abs(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])).argmax(1)
    for ax, ij in enumerate([(2, 1), (0, 2), (0, 1)]):
        f = F[g == ax]
        if len(f): u, i = np.unique(f, return_inverse=True); M.ajoute(V[u], N[u], V[u][:, ij] / TUILE[couche], i.reshape(-1, 3), couche, np.asarray(teinte)[u] if np.ndim(teinte) == 2 else teinte, mousse)
def sculpture(M, nom):
    q = np.load(D + f'sculpt-{nom}.npz')
    if M.fin: M.ajoute(q['v'], q['n'], q['uv'], q['i'], nom)
    else: cubique(M, q['v0'], q['n0'], q['i0'], 'granite', q['t0'] * (.35 + .65 * q['ao0'][:, None]) * v3(1.25, 1.25, 1.3), .6)
    if nom == 'toro': M.tour([(.13, 1.23), (.13, 1.465)], 'papier', n=6, teinte=v3(1, .47, .15), emi=.8)
MODELES = dict(torii_grand=lambda M: torii(M, 3.0, 7.6, True), torii_petit=lambda M: torii(M, 1.45, 3.7, False), brasero=brasero, mat5=lambda M: mat(M, 5.3), mat7=lambda M: mat(M, 7.6), hampe=hampe, potence=potence, bougies=bougies, andon=andon, muret=muret, hokora=hokora, autel=autel, poteau=poteau, chaine=chaine,
    corde_arbre=corde_arbre, sabre=sabre, roc0=lambda M: rocher(M, 0), roc1=lambda M: rocher(M, 3), roc2=lambda M: rocher(M, 4), **{s: (lambda M, s=s: sculpture(M, s)) for s in SCULPT if os.path.exists(D + f'sculpt-{s}.npz')})
def main():
    global rng; idx, bl = {}, {k: [] for k in ('P', 'N', 'UV', 'C', 'M', 'I')}; nv = ni = 0
    for nom, f in MODELES.items():
        idx[nom] = {}
        for lod in ('pres', 'loin'):
            rng = np.random.default_rng(3); M = Modele(lod == 'pres'); f(M); r = M.fini(ao=nom not in SCULPT, sol=nom != 'potence'); n = len(r['P']); T = r['T']; assert n < 65536 and np.isfinite(r['P']).all() and np.isfinite(r['N']).all(), nom
            bl['P'].append(np.clip(np.round(r['P'] * 2048), -32767, 32767).astype('<i2')); bl['N'].append(np.round(un(r['N']) * 127).astype('i1')); bl['UV'].append(np.clip(np.round(r['UV'] * 1024), -32767, 32767).astype('<i2')); bl['C'].append(np.round(np.clip(np.c_[r['Te'] * .8, r['Em']], 0, 1) * 255).astype('u1')); bl['M'].append(np.c_[r['C'], np.round(np.clip(r['Mo'], 0, 1) * 255)].astype('u1')); bl['I'].append(T.astype('<u2').ravel())
            idx[nom][lod] = [nv, n, ni, T.size]; nv += n; ni += T.size
        idx[nom]['b'] = [round(float(x), 2) for x in (*r['P'].min(0), *r['P'].max(0))]; print(f"{nom:13s} près {idx[nom]['pres'][3] // 3:5d}  loin {idx[nom]['loin'][3] // 3:4d}", idx[nom]['b'])
    brut = b''.join(np.concatenate(bl[k]).tobytes() for k in ('P', 'UV', 'I', 'N', 'C', 'M')); open(OUT + 'data/decor-modeles.bin', 'wb').write(brut)
    json.dump(dict(nv=nv, ni=ni, couches=NOMS, bougies=[(x, round(h + .015, 3), z) for x, z, h, _ in BOUGIES], modeles=idx), open(OUT + 'data/decor-modeles.json', 'w'), separators=(',', ':')); print('sommets', nv, 'triangles', ni // 3, len(brut) // 1024, 'Ko')
def textures():
    C, N = list(Z['c']), list(Z['n']); e = cv2.imread(OUT + 'tex/embleme.webp', -1).astype(np.float32) / 255; a = e[..., 3:][::-1]; c = np.clip(e[..., 2::-1] * v3(1.25, 1.3, 1.2), 0, 1)[::-1]; k = cv2.GaussianBlur(a, (0, 0), 1.2); C.append(C[1][:, ::-1] * .75 * (1 - a) + c * a)
    n = N[1].copy(); n[..., 0] += (np.roll(k, 1, 1) - np.roll(k, -1, 1)) * .5; n[..., 1] += (np.roll(k, 1, 0) - np.roll(k, -1, 0)) * .5; n[..., 2] = n[..., 2] * (1 - a[..., 0]) + .5 * a[..., 0]; N.append(np.clip(n, -.95, .99))
    for s in SCULPT:
        f = D + f'sculpt-{s}.npz'; q = np.load(f) if os.path.exists(f) else dict(c=C[3], m=N[3]); C.append(q['c']); N.append(q['m'])
    c = np.clip(np.vstack(C) * 255 + .5, 0, 255).astype(np.uint8)[..., ::-1]; cv2.imwrite(OUT + 'tex/decor-couleurs.webp', c, [cv2.IMWRITE_WEBP_QUALITY, 84])
    n = np.vstack(N); g = np.clip(np.hstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, n[..., 2]]) * 255 + .5, 0, 255).astype(np.uint8); cv2.imwrite(OUT + 'tex/decor-reliefs.webp', np.dstack([g] * 3), [cv2.IMWRITE_WEBP_QUALITY, 80]); print('textures', c.shape, [os.path.getsize(OUT + 'tex/decor-' + x + '.webp') // 1024 for x in ('couleurs', 'reliefs')], 'Ko')
if __name__ == '__main__': main(); textures()
