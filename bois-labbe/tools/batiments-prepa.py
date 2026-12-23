# Prépare public/assets/data/batiments-parts.json : volumes réels (contour découpé selon les hauteurs du lidar),
# altitude des toits, édicules de toiture et murs mitoyens. À lancer avec le python de /home/user/pub3d/boislabbe/venv.
import json, numpy as np, tifffile, cv2, math
from shapely.geometry import Polygon, Point, box
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely import affinity
H = '/home/user/pub3d/boislabbe/'; D = '/home/user/ArzaUI/bois-labbe/public/assets/data/'
B = json.load(open(D + 'batiments.json'))
S = tifffile.imread(H + 'mns.tif').astype(np.float32) - 94.0
R = 700.0; K = S.shape[0] / (2 * R)
CAT = ('tour', 'barre', 'collectif')
FORCE = {1854: [[26.3, 9.8], [61.4, -20.9], [70.1, -11.5], [34.7, 19.5]]}

def altitudes(poly, marge=.8):
    p = poly.buffer(-marge)
    if p.is_empty: p = poly
    x0, z0, x1, z1 = p.bounds; x0, z0 = max(x0, -R + 1), max(z0, -R + 1); x1, z1 = min(x1, R - 1), min(z1, R - 1)
    if x1 <= x0 or z1 <= z0: return np.array([]), None, None, 0, 0
    i0, j0 = int((x0 + R) * K), int((z0 + R) * K); i1, j1 = int((x1 + R) * K) + 1, int((z1 + R) * K) + 1
    m = np.zeros((j1 - j0 + 1, i1 - i0 + 1), np.uint8)
    for g in getattr(p, 'geoms', [p]): cv2.fillPoly(m, [((np.array(g.exterior.coords) + R) * K - [i0, j0]).astype(np.int32)], 1)
    v = S[j0:j1 + 1, i0:i1 + 1]; m = m[:v.shape[0], :v.shape[1]]
    return v[m > 0], v, m, i0, j0

def axe(r):
    L = [(math.hypot(b[0] - a[0], b[1] - a[1]), math.atan2(b[1] - a[1], b[0] - a[0])) for a, b in zip(r, r[1:] + r[:1])]
    c = sum(l * math.cos(4 * a) for l, a in L); s = sum(l * math.sin(4 * a) for l, a in L); base = math.atan2(s, c) / 4
    return max(((sum(l for l, a in L if abs(math.sin(a - t)) < .3), t) for t in (base, base + math.pi / 2)))[1]

def nettoie(poly, tol=.35):
    p = poly.simplify(tol); r = [list(map(float, c)) for c in p.exterior.coords[:-1]]
    if Polygon(r).exterior.is_ccw is False: r = r[::-1]
    return r

def volumes(i, b):
    P = Polygon(b['r'], b['t']).buffer(0)
    if i in FORCE: return [(Polygon(FORCE[i]), None)]
    v, *_ = altitudes(P)
    if len(v) < 20: return [(P, None)]
    top = np.percentile(v, 70); bas = np.mean(v < top - 2.3)
    if bas < .1 or P.area < 250: return [(P, None)]
    # cellules : lignes passant par les sommets, dans le repère du bâtiment
    a = axe(b['r']); o = P.centroid; Q = affinity.rotate(P, -a, origin=o, use_radians=True)
    def lignes(vals):
        vals = sorted(vals); g = [vals[0]]
        for x in vals[1:]:
            if x - g[-1] > 1.6: g.append(x)
        return g
    xs = lignes([c[0] for c in Q.exterior.coords]); zs = lignes([c[1] for c in Q.exterior.coords]); C = []
    for x0, x1 in zip(xs, xs[1:]):
        for z0, z1 in zip(zs, zs[1:]):
            c = box(x0, z0, x1, z1).intersection(Q)
            if c.area < 4: continue
            m = affinity.rotate(c, a, origin=o, use_radians=True); w, *_ = altitudes(m, .6); C.append([m, float(np.median(w)) if len(w) else top])
    # regroupement par hauteur
    C.sort(key=lambda c: -c[1]); G = []
    for m, h in C:
        for g in G:
            if abs(g[1] - h) < 1.7: g[0].append(m); break
        else: G.append([[m], h])
    out = []
    for ms, h in G:
        u = unary_union([m.buffer(.03, join_style=2) for m in ms]).buffer(-.03, join_style=2)
        for g in getattr(u, 'geoms', [u]):
            if g.area > 15: out.append((g, None))
    return out or [(P, None)]

AUTRES = [(Polygon(b['r']).buffer(0), b['y'] + b['h'], i) for i, b in enumerate(B)]
sortie, T = [], []
for i, b in enumerate(B):
    if b['cat'] not in CAT: continue
    for p, _ in volumes(i, b):
        if p.area < 7: continue
        v, V, m, i0, j0 = altitudes(p); vv = v if len(v) else np.array([b['y'] + b['h']])
        # le toit : mode de l'histogramme (évite arbres et édicules)
        h, e = np.histogram(vv, bins=np.arange(vv.min() - .3, vv.max() + .6, .25)); toit = float(e[h.argmax()] + .125)
        if toit < b['y'] + 2.2: continue
        a = axe(nettoie(p)); ed = []
        if V is None: T.append(dict(i=i, poly=p, toit=toit, ed=ed, a=a)); continue
        k = ((V > toit + .9) & (V < toit + 7) & (m > 0)).astype(np.uint8); n, lab, st, ce = cv2.connectedComponentsWithStats(k, connectivity=4)
        for q in range(1, n):
            ar = st[q, 4] / K / K
            if ar < 1.2 or ar > p.area * .35: continue
            jj, ii = np.nonzero(lab == q); X = (ii + i0 + .5) / K - R; Z = (jj + j0 + .5) / K - R; ca, sa = math.cos(a), math.sin(a)
            u, w = X * ca + Z * sa, -X * sa + Z * ca; u0, u1 = np.percentile(u, [4, 96]); w0, w1 = np.percentile(w, [4, 96]); L, l = u1 - u0 + .5, w1 - w0 + .5
            if len(ii) / K / K < .45 * L * l: continue
            cu, cw = (u0 + u1) / 2, (w0 + w1) / 2; ed.append([round(cu * ca - cw * sa, 1), round(cu * sa + cw * ca, 1), round(L, 1), round(l, 1), round(float(np.median(V[lab == q])) - toit, 1)])
        T.append(dict(i=i, poly=p, toit=toit, ed=ed[:24], a=a))
ta = STRtree([g for g, _, _ in AUTRES]); tt = STRtree([w['poly'] for w in T])
for q in T:
    va = [AUTRES[k] for k in ta.query(q['poly'].buffer(1))]; vt = [T[k] for k in tt.query(q['poly'].buffer(1))]
    r = nettoie(q['poly']); mur = []
    for s, (A, C) in enumerate(zip(r, r[1:] + r[:1])):
        L = math.dist(A, C); n = (( C[1] - A[1]) / L, -(C[0] - A[0]) / L); N = max(2, int(L / .5)); seg = []
        for t in range(N):
            f = (t + .5) / N; pt = Point(A[0] + (C[0] - A[0]) * f + n[0] * .5, A[1] + (C[1] - A[1]) * f + n[1] * .5); c = -99.
            if q['poly'].contains(pt): c = 99.
            for w in vt:
                if w is not q and w['poly'].contains(pt): c = max(c, w['toit'])
            for g, h, j in va:
                if j != q['i'] and B[j]['cat'] not in CAT and g.contains(pt): c = max(c, h)
            seg.append(c)
        g = []
        for t, c in enumerate(seg):
            if g and abs(g[-1][2] - c) < .6: g[-1][1] = t + 1
            else: g.append([t, t + 1, c])
        g = [[round(x * L / N, 2), round(y * L / N, 2), round(c, 1)] for x, y, c in g if c > -50 and (y - x) * L / N > .8]
        if g: mur.append([s, g])
    d = dict(i=q['i'], r=[[round(x, 2), round(z, 2)] for x, z in r], toit=round(q['toit'], 2))
    if mur: d['cache'] = mur
    if q['ed']: d['ed'] = q['ed']
    sortie.append(d)
json.dump(sortie, open(D + 'batiments-parts.json', 'w'), separators=(',', ':'))
print(len(sortie), 'volumes')
if __name__ == '__main__':
    for d in sortie:
        if d['i'] in (1673, 1854, 24, 837, 138, 108, 118, 2256, 1481, 1451, 33, 86, 1484, 1674, 1676): print(d['i'], len(d['r']), d['toit'], 'y+h', round(B[d['i']]['y'] + B[d['i']]['h'], 1), 'cache', d.get('cache'), 'ed', d.get('ed'))
