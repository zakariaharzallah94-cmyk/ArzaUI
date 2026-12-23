"""Statues de pierre sculptées par champs de distance, usées, puis réduites avec cuisson des normales, de l'occlusion et de la mousse.
venv/bin/python tools/decor-sculpt.py [renard toro gardien stele]  -> /home/user/pub3d/boislabbe/decor/sculpt-<nom>.npz"""
import sys, os, numpy as np, cv2, trimesh, xatlas, fast_simplification
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from skimage.measure import marching_cubes
ICI = os.path.dirname(os.path.abspath(__file__)); D = '/home/user/pub3d/boislabbe/decor/'; F = np.float32
def vol(s, g, n=64): b = gaussian_filter(np.random.default_rng(g).normal(size=(n,) * 3), s, mode='wrap'); return ((b - b.mean()) / b.std()).astype(F)
V1, V2, V3 = vol(1.1, 1), vol(1.6, 2), vol(.8, 3)
def br(V, p, f): return map_coordinates(V, (np.asarray(p) * f * 64 % 64).reshape(-1, 3).T, order=1, mode='grid-wrap').reshape(p.shape[:-1])
A = lambda *v: np.array(v, F)
def L(v): return np.sqrt((v * v).sum(-1))
def boule(p, c, r): c, r = A(*c), A(*np.broadcast_to(r, 3)); q = (p - c); k0 = L(q / r); k1 = L(q / (r * r)); return np.where(k0 < 1e-4, -r.min(), k0 * (k0 - 1) / (k1 + 1e-9))
def cone(p, a, b, ra, rb):
    a, b = A(*a), A(*b); d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1); return L(p - a - d * t[..., None]) - (ra + (rb - ra) * t)
def boite(p, c, h, r=.02): q = np.abs(p - A(*c)) - A(*h) + r; return L(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
def U(a, b, k=.03): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def moins(a, b, k=.01): return -U(-a, b, k)
def sym(p): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q
def tourne(p, c, axe, an):
    c = A(*c); q = p - c; s, k = np.sin(an), np.cos(an); i, j = [(1, 2), (2, 0), (0, 1)][axe]; o = q.copy(); o[..., i] = q[..., i] * k + q[..., j] * s; o[..., j] = -q[..., i] * s + q[..., j] * k; return o + c

def renard(p):
    q = sym(p); b = p.copy(); b[..., 1] -= .34; q[..., 1] -= .34
    d = boule(b, (0, .26, -.1), (.165, .21, .22)); d = U(d, cone(b, (0, .3, -.06), (0, .62, .1), .15, .1), .1); d = U(d, boule(b, (0, .54, .11), (.115, .15, .1)), .06)
    d = U(d, cone(b, (0, .62, .09), (0, .8, .12), .1, .072), .06)
    d = U(d, boule(q, (.135, .17, -.03), (.07, .155, .175)), .035); d = U(d, cone(q, (.145, .035, -.03), (.14, .032, .19), .04, .034), .03)       # cuisses, pieds arrière
    d = U(d, cone(q, (.062, .46, .15), (.056, .06, .205), .052, .034), .03); d = U(d, boule(q, (.056, .032, .235), (.042, .034, .062)), .02)       # pattes avant
    t = tourne(q, (0, .88, .14), 0, -.08)
    d = U(d, boule(b, (0, .885, .13), (.098, .088, .105)), .045); d = U(d, cone(b, (0, .872, .19), (0, .832, .345), .058, .021), .035); d = U(d, boule(q, (.05, .862, .175), (.048, .045, .06)), .03)
    d = U(d, boule(b, (0, .845, .355), (.018, .015, .014)), .008)
    o = tourne(q, (.062, .95, .115), 2, .2); oreille = cone(o, (.062, .93, .115), (.062, 1.13, .1), .046, .008); oreille = np.maximum(oreille, np.abs(o[..., 2] - .112) - .022); d = U(d, oreille, .02)
    d = moins(d, cone(o, (.062, .965, .142), (.062, 1.08, .128), .024, .004), .01)
    d = moins(d, cone(q, (.042, .898, .212), (.078, .915, .178), .0075, .005), .006); d = moins(d, cone(q, (.0, .838, .345), (.05, .842, .24), .0055, .003), .006)   # yeux, gueule
    # queue dressée, en flamme
    q0 = [(0, .1, -.24, .05), (.0, .16, -.37, .085), (.0, .38, -.47, .125), (.0, .64, -.46, .135), (.0, .86, -.36, .095), (.0, 1.02, -.24, .045), (0, 1.12, -.15, .012)]; tq = None
    for a, c in zip(q0, q0[1:]): e = cone(b, a[:3], c[:3], a[3], c[3]); tq = e if tq is None else U(tq, e, .05)
    an = np.arctan2(b[..., 0], b[..., 2] + .3 + .25 * np.clip(b[..., 1], 0, 1)); tq = tq + .009 * np.sin(an * 9 + b[..., 1] * 7) * np.clip((b[..., 1] - .1) * 5, 0, 1); d = U(d, tq, .03)
    fr = np.clip(1 - np.abs(b[..., 1] - .56) / .13, 0, 1) * np.clip(b[..., 2] * 9, 0, 1); d = d - .007 * fr * np.sin(b[..., 1] * 95 + np.abs(b[..., 0]) * 60)          # poitrail
    # bavoir rouge noué
    col = np.maximum(U(cone(b, (0, .7, .1), (0, .715, .105), .098, .092), boule(b, (0, .6, .165), (.1, .1, .062)), .03), -(b[..., 1] - .5)); col = np.where(b[..., 1] < .755, col, 9); bav = np.maximum(col, -(b[..., 2] - .0 + (b[..., 1] - .7) * 0)); 
    mb = bav - .006 + .003 * np.sin(b[..., 0] * 90)
    d2 = np.minimum(d, mb)
    s = boite(p, (0, .13, -.02), (.29, .13, .43), .018); s = U(s, boite(p, (0, .3, -.02), (.235, .045, .37), .014), .012); s = moins(s, boite(p, (0, .13, .42), (.2, .07, .02), .005), .006)
    return np.minimum(d2, s), dict(tissu=(mb < d) & (mb < s))
def hexa(p, r, y0, y1, arr=.01, tors=0.):
    a = np.stack([p[..., 0], p[..., 0] * .5 + p[..., 2] * .866, p[..., 0] * -.5 + p[..., 2] * .866], -1); d = np.abs(a).max(-1) - r + arr; y = np.maximum(y0 - p[..., 1], p[..., 1] - y1) + arr
    return np.sqrt(np.maximum(d, 0) ** 2 + np.maximum(y, 0) ** 2) + np.minimum(np.maximum(d, y), 0) - arr
def toro(p):
    y = p[..., 1]; r = np.hypot(p[..., 0], p[..., 2]); an = np.arctan2(p[..., 2], p[..., 0])
    d = hexa(p, .36, -.1, .13, .02); pet = .012 * np.abs(np.sin(an * 6)); d = U(d, np.maximum(np.hypot(np.maximum(r - .2, 0), y - .16) - .1 - pet, -(y - .1)), .02)
    fut = np.maximum(np.abs(y - .6) - .47, r - (.105 + .035 * np.exp(-((y - .15) / .12) ** 2) + .03 * np.exp(-((y - 1.05) / .12) ** 2))); an3 = np.maximum(np.abs(y - .62) - .045, r - .138) ; d = U(d, U(fut, an3 - .004, .02), .02)
    pl = np.maximum(np.hypot(np.maximum(r - .19, 0), (y - 1.12) * 1.1) - .1 - pet, y - 1.13); d = U(d, pl, .02); d = np.minimum(d, hexa(p, .285, 1.1, 1.2, .016))
    f = hexa(p, .185, 1.19, 1.5, .01); f = np.maximum(f, -hexa(p, .145, 1.225, 1.47, .004))
    for k in range(3):
        w = k * np.pi / 3 + np.pi / 6 * 0; u = p[..., 0] * np.cos(w) + p[..., 2] * np.sin(w); v = -p[..., 0] * np.sin(w) + p[..., 2] * np.cos(w)
        e = np.maximum(np.abs(v) - .066, np.abs(y - 1.345) - .088); e = np.maximum(e, .06 - np.abs(u)); e = np.maximum(e, -np.minimum(np.abs(v) - .007, np.abs(y - 1.345) - .007)); f = np.maximum(f, -e)
    d = np.minimum(d, f); a = np.stack([p[..., 0], p[..., 0] * .5 + p[..., 2] * .866, p[..., 0] * -.5 + p[..., 2] * .866], -1); hx = np.abs(a).max(-1); coin = np.clip((r / (hx + 1e-5) - 1) / .1547, 0, 1) ** 2
    k = np.clip(hx / .4, 0, 1.2); haut = 1.53 + .27 * np.maximum(1 - k, 0) ** 1.5 + .02 + coin * k ** 3 * .085; bas = 1.485 + coin * k ** 3 * .075 + .02 * (1 - k); to = np.maximum(np.maximum(y - haut, bas - y) * .82, hx - .4); d = np.minimum(d, to - .004)
    d = U(d, np.maximum(r - .085, np.abs(y - 1.79) - .025), .02); b = boule(p, (0, 1.875, 0), (.078, .075, .078)); b = U(b, cone(p, (0, 1.92, 0), (0, 2.0, 0), .04, .006), .04); return U(d, b, .012), {}
def gardien(p):
    y = p[..., 1] - .42; b = p.copy(); b[..., 1] -= .42; q = sym(b); an = np.arctan2(b[..., 0], b[..., 2]); r = np.hypot(b[..., 0] / 1.12, b[..., 2])
    t = np.clip(y / 1.45, 0, 1); pli = (.03 * np.sin(an * 11 + 1.3 * np.sin(y * 2.2)) + .016 * np.sin(an * 23 + y * 3)) * (1 - t) ** .8 * np.clip(y * 6 + .3, 0, 1)
    rob = np.maximum(r - (.40 - .13 * t - .05 * np.sin(t * 3.1) + pli), np.maximum(-y, y - 1.42)) * .75
    ep = cone(q, (.0, 1.42, -.01), (.235, 1.34, 0), .13, .105); d = U(rob, ep, .12)
    br_ = U(cone(q, (.26, 1.32, .0), (.27, 1.05, .13), .105, .09), cone(q, (.27, 1.05, .13), (.055, .97, .3), .095, .062), .05); mch = cone(q, (.27, 1.02, .12), (.2, .72, .12), .1, .06) + .012 * np.sin(b[..., 1] * 38 + b[..., 0] * 20); d = U(d, U(br_, mch, .06), .045)
    cap = boule(b, (0, 1.63, .015), (.165, .215, .19)); cap = U(cap, cone(b, (0, 1.74, -.05), (0, 1.9, -.15), .1, .02), .08); cap = U(cap, cone(q, (.0, 1.47, .02), (.17, 1.42, .03), .13, .08), .06); d = U(d, cap, .05)
    d = moins(d, boule(b, (0, 1.605, .17), (.098, .15, .13)), .025); vis = boule(b, (0, 1.6, .06), (.085, .12, .075)); vis = moins(vis, cone(q, (.03, 1.625, .135), (.062, 1.635, .115), .013, .009), .01); d = np.minimum(d, vis)   # visage dans l'ombre
    d = U(d, boule(q, (.045, .985, .335), (.05, .045, .045)), .02)
    lame = np.maximum(np.abs(b[..., 0]) * .98 + np.abs(b[..., 2] - .335) * 2.2 - .05, np.maximum(.0 - y, y - .87)); pt = .05 * np.clip(y / .1, 0, 1); lame = np.maximum(lame, np.abs(b[..., 0]) - pt) * .5
    garde = boite(b, (0, .885, .335), (.135, .018, .03), .008); poi = cone(b, (0, .9, .335), (0, 1.12, .335), .024, .022); pom = boule(b, (0, 1.14, .335), .036); d = np.minimum(d, U(U(lame, garde, .01), U(poi, pom, .01), .01))
    cor = np.abs(y - 1.0) ; d = np.minimum(d, np.maximum(rob - .012, np.abs(y - .93 + .02 * np.cos(an)) - .028))
    s = boite(p, (0, .15, .02), (.5, .2, .5), .02); s = U(s, boite(p, (0, .385, .02), (.44, .05, .45), .015), .012); return np.minimum(d, s), {}
EMB = cv2.imread(os.path.join(ICI, '../public/assets/tex/embleme.webp'), -1)[..., 3].astype(F) / 255; EMB = gaussian_filter(EMB, 1.2)
def emb(x, y, t): u, v = (x / t + .5) * 511, (.5 - y / t) * 511; return map_coordinates(EMB, [v, u], order=1, mode='constant')
def stele(p):
    y = p[..., 1]; w = .43 - .05 * np.clip(y / 1.9, 0, 1) + .02 * np.sin(y * 5.1) + .014 * np.sin(y * 13 + 1); h = 1.86 - .22 * (np.abs(p[..., 0] + .07) / .4) ** 2.2 - .05 * np.sin(p[..., 0] * 9)
    d = np.maximum(np.maximum(np.abs(p[..., 0]) - w, np.abs(p[..., 2]) - .125 + .02 * np.sin(y * 3 + p[..., 0] * 4)), np.maximum(-y - .1, y - h)); d = d + .02 * br(V2, p, .55)
    e = emb(p[..., 0], y - 1.18, .66) * (p[..., 2] > 0); d = d + .016 * e
    for k, (a, c) in enumerate([(-.2, .2), (-.26, .24), (-.17, .19)]): d = moins(d, cone(p, (a, .7 - k * .1, .135), (c, .7 - k * .1 + .008, .135), .011, .008), .006)
    s = boite(p, (0, .07, 0), (.62, .13, .36), .03); return np.minimum(d, s), dict(grave=e > .35)
N = dict(renard=(renard, (-.34, 0, -.62), (.34, 1.5, .46), .0062, 2500, 380, .0035), toro=(toro, (-.45, -.02, -.45), (.45, 2.02, .45), .0068, 1900, 300, .004),
         gardien=(gardien, (-.56, -.02, -.56), (.56, 2.36, .56), .0082, 3000, 420, .005), stele=(stele, (-.68, -.02, -.42), (.68, 1.95, .42), .0078, 620, 90, .006))
def fait(nom):
    f, a, b, pas, n1, n0, us = N[nom]; a, b = np.array(a), np.array(b)
    def champ(p, fin=True):
        d, m = f(p); d = d + us * br(V1, p, .9) * .8 + us * .55 * br(V3, p, 2.3); ec = br(V2, p, 1.3); d = d + np.clip(ec - 1.35, 0, 1) * us * 3.2      # éclats
        if fin: d = d + us * .22 * br(V1, p, 5.1)
        return d, m
    g = [np.arange(a[i] - .05, b[i] + .05, pas, F) for i in range(3)]; G = np.zeros([len(x) for x in g], F)
    for i in range(0, len(g[0]), 24): G[i:i + 24] = champ(np.stack(np.meshgrid(g[0][i:i + 24], g[1], g[2], indexing='ij'), -1).astype(F), False)[0]
    G[:, :1] = np.maximum(G[:, :1], .01); v, t, _, _ = marching_cubes(G, 0); v = v * pas + np.array([x[0] for x in g]); t = t[:, ::-1] if trimesh.Trimesh(v, t, process=False).volume < 0 else t
    m = trimesh.Trimesh(v, t, process=False); c = m.split(only_watertight=False); m = max(c, key=lambda q: len(q.faces)) if len(c) > 1 else m; H = m; print(nom, 'dense', len(m.faces))
    ray = trimesh.ray.ray_pyembree.RayMeshIntersector(H) if hasattr(trimesh.ray, 'ray_pyembree') else H.ray
    def norm(p, e=.0022):
        o = np.stack([champ(p + A(*(e * (i == k) for i in range(3))))[0] - champ(p - A(*(e * (i == k) for i in range(3))))[0] for k in range(3)], -1); return o / (L(o)[..., None] + 1e-9)
    def ao(p, n, k=26, R=.35):
        r = np.random.default_rng(1); s = np.zeros(len(p), F)
        for _ in range(k): d = r.normal(size=(len(p), 3)); d /= np.linalg.norm(d, axis=1)[:, None]; d = d + n; d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; pt = p + n * .006; bas = (d[:, 1] < 0) & (pt[:, 1] + d[:, 1] * R < 0); s += ~(ray.intersects_any(pt, d) & True) * np.where(bas, .25, 1) if False else np.where(ray.intersects_any(pt, d), 0, np.where(bas, .3, 1))
        return s / k
    def reduit(n): vv, ff = fast_simplification.simplify(H.vertices.astype(F), H.faces, target_count=n, agg=7); q = trimesh.Trimesh(vv, ff, process=True); return q.vertices.astype(F), q.faces, q.vertex_normals.astype(F)
    # près : dépliage et cuisson
    v, t, nv = reduit(n1); at = xatlas.Atlas(); at.add_mesh(v, t.astype(np.uint32), nv); o = xatlas.PackOptions(); o.resolution = 1024; o.padding = 5; o.bilinear = True; at.generate(pack_options=o); mp, ix, uv = at[0]; v, nv = v[mp], nv[mp]; S = 1024
    P, NN, TT, BB = (np.zeros((S, S, 3), F) for _ in range(4)); M = np.zeros((S, S), bool)
    for tr in ix:
        q = uv[tr] * S - .5; x0, y0 = np.floor(q.min(0)).astype(int) - 1; x1, y1 = np.ceil(q.max(0)).astype(int) + 2; x0, y0 = max(x0, 0), max(y0, 0); yy, xx = np.mgrid[y0:min(y1, S), x0:min(x1, S)]; e1, e2 = q[1] - q[0], q[2] - q[0]; de = e1[0] * e2[1] - e1[1] * e2[0]
        if abs(de) < 1e-9: continue
        w1 = ((xx - q[0][0]) * e2[1] - (yy - q[0][1]) * e2[0]) / de; w2 = (e1[0] * (yy - q[0][1]) - e1[1] * (xx - q[0][0])) / de; w0 = 1 - w1 - w2; k = (w0 > -.02) & (w1 > -.02) & (w2 > -.02); w = np.stack([w0, w1, w2], -1)[k]; Y, X = yy[k], xx[k]
        P[Y, X] = w @ v[tr]; NN[Y, X] = w @ nv[tr]; E1, E2 = v[tr[1]] - v[tr[0]], v[tr[2]] - v[tr[0]]; TT[Y, X] = (E1 * e2[1] - E2 * e1[1]) / de; BB[Y, X] = (E2 * e1[0] - E1 * e2[0]) / de; M[Y, X] = True
    p, n = P[M], NN[M]; n /= L(n)[..., None] + 1e-9
    for _ in range(9): p = p - n * np.clip(champ(p, False)[0], -.03, .03)[:, None] * .8
    m2 = champ(p)[1]; h = norm(p); oc = ao(p, h); tg = TT[M] - n * (TT[M] * n).sum(-1)[:, None]; tg /= L(tg)[:, None] + 1e-9; bt = BB[M] - n * (BB[M] * n).sum(-1)[:, None]; bt /= L(bt)[:, None] + 1e-9
    nz = np.maximum((h * n).sum(-1), .15); nx, ny = (h * tg).sum(-1) / nz, (h * bt).sum(-1) / nz; l = np.sqrt(nx * nx + ny * ny + 1); nx, ny = nx / l, ny / l
    cr = np.clip(-champ(p + h * .012)[0] / .012 + 1, -1, 1)      # creux : >0
    creux = np.clip(1 - champ(p + h * .02)[0] / .02, 0, 1); grain = br(V3, p, 6.) * .05 + br(V1, p, 1.7) * .07; mou = np.clip((h[:, 1] * .75 + br(V2, p, 1.1) * .4 + creux * .6 - .25 + br(V3, p, 4) * .16) * 1.6, 0, 1)
    base = A(.47, .475, .5) * (1 + grain)[:, None]; lich = np.clip((br(V2, p, 2.1) + br(V3, p, 5) * .5 - 1.35) * 3, 0, 1)[:, None]; co = base * (1 - lich) + A(.66, .67, .58) * lich * (1 + grain)[:, None]; co = co * (1 - creux * .45)[:, None]; coul = br(V1, p * A(3, .35, 3), 1.); co = co * (1 - .22 * np.clip(coul, 0, 1.5))[:, None]
    co = co * (1 - mou[:, None] * .8) + A(.2, .235, .105) * (1 + 3 * grain)[:, None] * mou[:, None] * .8; ru = .56 + .2 * mou + .1 * lich[:, 0] - .16 * np.clip(coul, 0, 1)
    if 'tissu' in m2: k = m2['tissu'][:, None]; co = np.where(k, A(.42, .05, .05) * (1 + 2.2 * grain)[:, None] * (1 - creux * .5)[:, None], co); ru = np.where(k[:, 0], .85, ru)
    if 'grave' in m2: k = m2['grave'][:, None]; co = np.where(k, A(.5, .06, .05) * (.75 + 2.5 * grain)[:, None], co)
    co = co * (.18 + .82 * oc)[:, None]; T = np.zeros((S, S, 6), F); T[M] = np.concatenate([co, nx[:, None], ny[:, None], ru[:, None]], 1); ii = distance_transform_edt(~M, return_distances=False, return_indices=True); T = T[ii[0], ii[1]]; T = cv2.resize(T[..., :3], (512, 512), interpolation=cv2.INTER_AREA), cv2.resize(T[..., 3:], (512, 512), interpolation=cv2.INTER_AREA)
    # loin : occlusion et teinte par sommet
    v0, t0, n0v = reduit(n0); pp = v0.copy(); 
    for _ in range(6): pp = pp - n0v * np.clip(champ(pp, False)[0], -.03, .03)[:, None] * .8
    m3 = champ(pp)[1]; o0 = ao(pp, norm(pp), 64); teinte = np.ones((len(v0), 3), F)
    if 'tissu' in m3: teinte[m3['tissu']] = (1.0, .1, .1)
    np.savez(D + f'sculpt-{nom}.npz', v=v, n=nv, uv=uv, i=ix, v0=v0, n0=n0v, i0=t0, ao0=o0, t0=teinte, c=np.clip(T[0], 0, 1), m=T[1]); print(nom, 'près', len(ix), 'loin', len(t0), 'plein', M.mean().round(2))
    cv2.imwrite(f'/tmp/claude-0/s/901197260382/scratchpad/decor/sc-{nom}.jpg', np.hstack([T[0][..., ::-1], np.dstack([T[1][..., 2], T[1][..., 1] * .5 + .5, T[1][..., 0] * .5 + .5])]) * 255)
for n in sys.argv[1:] or N: fait(n)
