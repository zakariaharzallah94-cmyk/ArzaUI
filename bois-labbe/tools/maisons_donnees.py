"""Toits (LiDAR HD + orthophoto IGN) et clôtures (cadastre) → public/assets/data/maisons-bati.json
Lancer avec /home/user/pub3d/boislabbe/venv/bin/python ; entrées dans /home/user/pub3d/boislabbe/ (maisons/parcelles.json, maisons/ortho05.jpg)."""
import json, math, os, numpy as np, cv2
from shapely.geometry import Polygon, LineString, Point, shape, box
from shapely.affinity import rotate
from shapely.strtree import STRtree
from shapely.ops import linemerge, unary_union
D = '/home/user/pub3d/boislabbe/'; J = os.path.dirname(os.path.abspath(__file__)) + '/../'
B = json.load(open(J + 'public/assets/data/batiments.json')); c = json.load(open(D + 'centre.json'))
H = np.load(D + 'mnh.npy'); tj = json.load(open(J + 'public/assets/data/terrain.json')); n = tj['n']
T = np.fromfile(J + 'public/assets/data/terrain.bin', np.int16).reshape(n, n) * tj['unite']
O = cv2.cvtColor(cv2.imread(D + 'maisons/ortho05.jpg'), cv2.COLOR_BGR2RGB)
def terr(x, z):
    u, v = (x + 700) / tj['pas'], (z + 700) / tj['pas']; i, j = int(min(max(u, 0), n - 2)), int(min(max(v, 0), n - 2)); a, b = u - i, v - j
    return (T[j, i] * (1 - a) + T[j, i + 1] * a) * (1 - b) + (T[j + 1, i] * (1 - a) + T[j + 1, i + 1] * a) * b

def plus_grand(M, N):
    """plus grand rectangle dans M (dedans) qui couvre le plus de N (nouveau)"""
    h, w = M.shape; S = np.zeros((h + 1, w + 1), int); S[1:, 1:] = N.cumsum(0).cumsum(1); best = (0, None); up = np.zeros(w, int)
    for j in range(h):
        up = np.where(M[j], up + 1, 0); st = []
        for i in range(w + 1):
            k = up[i] if i < w else 0; s = i
            while st and st[-1][1] >= k:
                s, hh = st.pop(); a = S[j + 1, i] - S[j + 1 - hh, i] - S[j + 1, s] + S[j + 1 - hh, s]; a -= .02 * ((i - s) + hh)
                if a > best[0] and min(i - s, hh) >= 5: best = (a, (s, j + 1 - hh, i, j + 1))
            if k: st.append((s, k))
    return best

def modele(R, th, cx, cz, by):
    u0, v0, u1, v1 = R; L, W = u1 - u0, v1 - v0; mu, mv = (u0 + u1) / 2, (v0 + v1) / 2; ct, sn = math.cos(th), math.sin(th); P, V, C = [], [], []
    for u in np.arange(u0 + .75, u1 - .7, .5):
        for v in np.arange(v0 + .75, v1 - .7, .5):
            x, z = cx + u * ct - v * sn, cz + u * sn + v * ct; i, j = int((x + 700) * 2), int((z + 700) * 2)
            if 0 <= i < 2800 and 0 <= j < 2800: P.append((u - mu, v - mv)); V.append(H[j, i] + terr(x, z) - by); C.append(O[j, i])
    if len(P) < 6: return None
    P, V, C = np.array(P), np.array(V), np.array(C, float); a, b = L / 2, W / 2; m = min(a, b)
    au, av = abs(P[:, 0]), abs(P[:, 1])
    F = {'u': av / b, 'v': au / a, 'h': np.maximum(0, np.maximum((av - (b - m)) / m, (au - (a - m)) / m)), 'p': np.zeros(len(P)), 'su': P[:, 1] / b, 'sv': P[:, 0] / a}
    for o in (-2.2, -1.4, -.7, .7, 1.4, 2.2):  # contour BD TOPO décalé par rapport au toit réel
        if abs(o) < b * .5: F[f'u{o}'] = abs(P[:, 1] - o) / b
        if abs(o) < a * .5: F[f'v{o}'] = abs(P[:, 0] - o) / a
    res = {}
    for k, f in F.items():
        w = np.ones(len(V), bool)
        for _ in range(4):
            A = np.c_[np.ones(w.sum()), f[w]] if k != 'p' else np.ones((w.sum(), 1)); s = np.linalg.lstsq(A, V[w], rcond=None)[0]; r = V - (s[0] + (s[1] * f if k != 'p' else 0)); t = max(.25, 1.8 * np.median(abs(r))); w = abs(r) < t
            if w.sum() < 5: break
        res[k] = (np.median(abs(r)) + .35 * np.mean(np.minimum(abs(r), 2)), s, w)
    lum = C.sum(1); q = C[lum >= np.percentile(lum, 45)]; col = np.median(q, 0)
    return res, col, L, W, V

sortie, IoU = [], []
for i, b in enumerate(B):
    if b['cat'] in ('tour', 'barre', 'collectif'): sortie.append(0); continue
    P = np.array(b['r']); cx, cz = P.mean(0); e = np.roll(P, -1, 0) - P; l = np.hypot(*e.T); th = np.angle((l ** 1.5 * np.exp(4j * np.arctan2(e[:, 1], e[:, 0]))).sum()) / 4
    ct, sn = math.cos(th), math.sin(th); Q = np.c_[(P[:, 0] - cx) * ct + (P[:, 1] - cz) * sn, -(P[:, 0] - cx) * sn + (P[:, 1] - cz) * ct]
    lo, hi = Q.min(0), Q.max(0)
    if hi[1] - lo[1] > hi[0] - lo[0]: th += math.pi / 2; ct, sn = math.cos(th), math.sin(th); Q = np.c_[(P[:, 0] - cx) * ct + (P[:, 1] - cz) * sn, -(P[:, 0] - cx) * sn + (P[:, 1] - cz) * ct]; lo, hi = Q.min(0), Q.max(0)
    p = .5; w, h = max(1, int(math.ceil((hi[0] - lo[0]) / p))), max(1, int(math.ceil((hi[1] - lo[1]) / p)))
    M = np.zeros((h * 4, w * 4), np.uint8); cv2.fillPoly(M, [np.round((Q - lo) / p * 4 - .5).astype(np.int32)], 1); M = cv2.resize(M.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA) > .5
    N = M.copy(); R = []; tot = M.sum()
    if b['cat'] in ('maison', 'annexe') or (b['usage'] == 'Résidentiel' and b['h'] > 6) or b['cat'] == 'bas':
        for k in range(4):
            a, r = plus_grand(M, N)
            if r is None or (k and (N[r[1]:r[3], r[0]:r[2]].sum() < max(12, .05 * tot))): break
            N[r[1]:r[3], r[0]:r[2]] = 0; R.append(r)
            if N.sum() < .06 * tot: break
    rects = []
    for r in R:
        q = [lo[0] + r[0] * p, lo[1] + r[1] * p, lo[0] + r[2] * p, lo[1] + r[3] * p]
        for k in range(4):
            s = Q[:, k % 2]; d = s[np.argmin(abs(s - q[k]))]
            if abs(d - q[k]) < .55: q[k] = d
        if q[2] - q[0] > 1.5 and q[3] - q[1] > 1.5: rects.append(q)
    pol = Polygon(Q).buffer(0); un = unary_union([box(*q) for q in rects]) if rects else Polygon(); iou = un.intersection(pol).area / max(1e-6, un.union(pol).area)
    IoU.append(iou); L = []; col0 = None
    for q in rects:
        m = modele(q, th, cx, cz, b['y'])
        t, he, hr = 'p', b['h'], b['h']
        if m:
            res, col, LL, WW, V = m; col0 = col if col0 is None else col0
            ok = {}
            for k, (er, s, wi) in res.items():
                if k == 'p': ok[k] = (er * 1.0 + .06, s[0], s[0]); continue
                if k[0] in 'uvh':
                    dem = {'u': WW / 2, 'v': LL / 2, 'h': min(LL, WW) / 2}[k[0]]; pente = -s[1] / dem
                    if .16 < pente < 1.5: ok[k] = (er + (.05 if k[0] == 'v' else 0) + (.02 if len(k) > 1 else 0), s[0] + s[1], s[0])
                else:
                    dem = (WW if k == 'su' else LL); pente = abs(2 * s[1] / dem)
                    if .1 < pente < .8: ok[k] = (er + (.05 if dem < 5.5 or b['cat'] == 'annexe' else .22), s[0] - abs(s[1]), s[0] + abs(s[1]))
            t = min(ok, key=lambda k: ok[k][0]); he, hr = ok[t][1], ok[t][2]
            t = t if t in ('su', 'sv') else t[0]
            if t in ('su', 'sv') and res[t][1][1] < 0: t += '-'
        grand = b['cat'] == 'maison' or b['usage'] == 'Résidentiel'
        d = min(q[2] - q[0], q[3] - q[1])
        if grand and (he < 2.1 or he > b['hmax'] + 1 or hr > b['hmax'] + 2.2 or (t == 'p' and b['hmax'] - b['h'] > 1.3)):
            t = 'u' if t == 'p' or t[0] == 's' else t; he = min(max(b['h'], 2.4), 12); hr = he + max(.8, min(d * .36, max(b['hmax'] - b['h'], d * .28)))
        he = max(2.0, min(he, b['hmax'] + 1)); hr = max(he, min(hr, he + d * .62))
        L.append([round(float(v), 2) for v in q] + [t, round(float(he), 2), round(float(hr), 2)])
    if col0 is None:
        x0, z0 = P.min(0); x1, z1 = P.max(0); m = np.zeros((2800, 2800), np.uint8); cv2.fillPoly(m, [((P + 700) * 2).astype(np.int32)], 1); px = O[m > 0]; col0 = np.median(px, 0) if len(px) else np.array([120, 110, 105])
    sortie.append([round(float(cx), 2), round(float(cz), 2), round(th, 4), '%02x%02x%02x' % tuple(int(v) for v in col0), round(iou, 2), L])
print('IoU médian', np.median(IoU), 'sous .8 :', sum(v < .8 for v in IoU))
import collections; print(collections.Counter(r[4] for s in sortie if s for r in s[5]))

# --- clôtures : bords de parcelles de maisons
F = json.load(open(D + 'maisons/parcelles.json')); G = [shape(f['geometry']) for f in F]; G = [g for g in G]
from shapely import affinity
def loc(g):
    ps = list(g.geoms) if g.geom_type == 'MultiPolygon' else [g]
    return [Polygon([(x - c['cx'], c['cy'] - y) for x, y, *_ in p.exterior.coords]) for p in ps]
PC = [p for g in G for p in loc(g) if p.is_valid and p.area > 25]; tr = STRtree(PC)
BP = [Polygon(b['r']).buffer(0) for b in B]; tb = STRtree(BP)
osm = [LineString(o['l']) for o in json.load(open(D + 'osm_local.json')) if 'l' in o and len(o['l']) > 1 and o['t'].get('barrier')]; to = STRtree(osm)
rues, seps, vu = [], [], set(); rng = np.random.default_rng(4)
for k, p in enumerate(PC):
    if p.area > 2600: continue
    m = [j for j in tb.query(p) if B[j]['cat'] == 'maison' and BP[j].intersection(p).area > .5 * BP[j].area and BP[j].area > 35]
    if not m: continue
    x, z = p.centroid.coords[0]
    if max(abs(x), abs(z)) > 655: continue
    C = list(p.simplify(.25).exterior.coords); sens = 1 if p.exterior.is_ccw else -1; st = []
    for a, b_ in zip(C[:-1], C[1:]):
        L = math.dist(a, b_)
        if L < 1.2: continue
        nx, nz = (b_[1] - a[1]) / L * sens, -(b_[0] - a[0]) / L * sens; mid = ((a[0] + b_[0]) / 2, (a[1] + b_[1]) / 2)
        pr = [Point(a[0] + (b_[0] - a[0]) * f + nx * .7, a[1] + (b_[1] - a[1]) * f + nz * .7) for f in (.2, .5, .8)]
        ext = sum(not any(PC[j].contains(q) for j in tr.query(q)) for q in pr) >= 2
        s = LineString([a, b_]); 
        if any(BP[j].distance(s.centroid) < .45 for j in tb.query(s.buffer(1))): continue
        if any(osm[j].distance(Point(mid)) < 1.8 for j in to.query(s.buffer(2))): continue
        q = [round(a[0], 1), round(a[1], 1), round(b_[0], 1), round(b_[1], 1)]
        if ext: st.append((L, q))
        else:
            key = (round(mid[0] * .7), round(mid[1] * .7))
            if key not in vu and L > 3: vu.add(key); seps.append(q)
    st.sort(reverse=True)
    for r, (L, q) in enumerate(st): rues.append(q + [k, 1 if r == 0 and L > 6 else 0])
print('clôtures rue', len(rues), round(sum(math.dist(q[:2], q[2:4]) for q in rues)), 'm ; séparations', len(seps), round(sum(math.dist(q[:2], q[2:]) for q in seps)), 'm')
json.dump({'b': sortie, 'rue': rues, 'sep': seps}, open(J + 'public/assets/data/maisons-bati.json', 'w'), separators=(',', ':')); print(os.path.getsize(J + 'public/assets/data/maisons-bati.json') // 1024, 'Ko')
