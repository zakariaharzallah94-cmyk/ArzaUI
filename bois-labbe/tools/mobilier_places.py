# Placement du mobilier : OSM + zones + tracés du sol + points relevés sur les photos de rue -> public/assets/data/mobilier-places.json
import json, os, re, numpy as np, cv2, sys
ICI = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(ICI, '../public/assets/data/'); B = '/home/user/pub3d/boislabbe/'
rng = np.random.RandomState(94); Z = np.fromfile(D + 'zones.bin', np.uint8).reshape(1400, 1400); R = json.load(open(D + 'routes.json')); OSM = json.load(open(B + 'osm_local.json')); PH = json.load(open(B + 'photos.json'))
g = {}; src = open(os.path.join(ICI, 'sol_trace.py')).read()
for n in ('ZEBRES', 'PLACES'): a = src.index('\n' + n + '=') + 1; exec(src[a:src.index(']\n', a) + 1], g)
def zone(x, z): i, j = int(np.floor(x + 700)), int(np.floor(z + 700)); return Z[j, i] if 0 <= i < 1400 and 0 <= j < 1400 else 0
RO = cv2.GaussianBlur(np.isin(Z, (1, 3)).astype(np.float32), (0, 0), .7)
def route(x, z): return cv2.getRectSubPix(RO, (1, 1), (float(x + 699.5), float(z + 699.5)))[0, 0]
def coeur(x, z, m=0): return -520 - m < x < 380 + m and -440 - m < z < 400 + m
yaw = lambda dx, dz: float(np.degrees(np.arctan2(-dz, dx)))      # axe local +X vers (dx,dz)
face = lambda dx, dz: float(np.degrees(np.arctan2(dx, dz)))      # axe local +Z vers (dx,dz)
def pt(i, u, v, w=480., h=1.6, f=2048 / 122.):  # pixel d'une photo (largeur w) -> sol ; h=1,6 calé sur les photos 1064 et 1091
    k = 2048 / w; a, b = np.radians((u * k - 1024) / f), np.radians((v * k - 768) / f); r = np.hypot(a, b); s = np.sin(r) / r; q = np.radians(PH[i][2]); t = h / (b * s); F, L = np.cos(r) * t, a * s * t
    return np.array([PH[i][0] + np.sin(q) * F + np.cos(q) * L, -(PH[i][1] + np.cos(q) * F - np.sin(q) * L)])
J, P = np.array([34., 73]), np.array([27.4, 63.6])
def libre(x, z, r=2.6):  # rien autour du départ et de MUWWEIZ
    e = P - J; k = np.clip(((x - J[0]) * e[0] + (z - J[1]) * e[1]) / (e @ e), 0, 1); return np.hypot(*(np.array([x, z]) - J - e * k)) > r
O = {k: [] for k in 'autos barrieres potelets gros cones spheres lampes panneaux plaques abribus arrets bacs bancs corbeilles tri postes armoires feux affiches arceaux jeux clotures portails'.split()}
def loin(l, x, z, d): return all((o[0] - x) ** 2 + (o[1] - z) ** 2 > d * d for o in l)

# --- voitures : places tracées, détections de l'orthophoto, files le long des rues
V = []; T_L = [3.99, 4.32, 4.68, 4.29, 4.33, 4.22, 4.82]; T_P = np.array([.25, .22, .13, .13, .11, .09, .07])
def boite(v): return cv2.boxPoints(((v[0], v[1]), (T_L[v[3]] + .25, 1.95), v[2])).astype(np.float32)
def seg(x, z, a, b): a, b = np.array(a, float), np.array(b, float); e = b - a; k = np.clip(((x - a[0]) * e[0] + (z - a[1]) * e[1]) / (e @ e), 0, 1); return np.hypot(x - a[0] - e[0] * k, z - a[1] - e[1] * k)
def auto(x, z, a, t=None, etat=0, col=None):  # a : cap (degrés, repère x,z) vers l'avant
    if not libre(x, z, 4.6): return False
    t = int(rng.choice(7, p=T_P)) if t is None else t; v = [x, z, a, t]; b = boite(v)
    if any(zone(*p) == 7 for p in b): return False
    if col is None and (sum(zone(*p) in (0, 2, 4, 5) for p in b) > 2 or any(seg(x, z, i, j) < 4.2 for i, j, _ in g['ZEBRES'])): return False  # ni trottoir, ni îlot, ni passage piéton
    for w in V:
        if (w[0] - x) ** 2 + (w[1] - z) ** 2 < 36 and cv2.intersectConvexConvex(b, boite(w))[0] > .05: return False
    V.append(v); c = int(rng.choice(10, p=[.2, .17, .17, .16, .08, .06, .05, .04, .04, .03])) if col is None else col; r = np.radians(a); O['autos'].append([x, z, yaw(-np.cos(r), -np.sin(r)), t, c, etat]); return True
for i, u, v, cap, t, c in ((1064, 143, 157, 176, 2, 3)  ,): auto(*pt(i, u, v), cap - 90, t, 0, c)   # voiture visible sur la photo du départ
for r in g['PLACES']:
    a, b, pr, la = np.array(r[0]), np.array(r[1]), r[2], r[3]
    if not pr: continue
    L = np.hypot(*(b - a)); d = (b - a) / L; n = np.array([-d[1], d[0]]) * np.sign(pr)
    for k in range(int(L / la + .1)):
        c = a + d * (k + .5) * la + n * (2.4 + rng.uniform(-.2, .25))
        if rng.rand() < .84: s = 1 if rng.rand() < .7 else -1; auto(c[0], c[1], np.degrees(np.arctan2(n[1] * s, n[0] * s)) + rng.uniform(-2.5, 2.5), etat=int(rng.rand() < .035))
K = np.load(sys.argv[1]) if len(sys.argv) > 1 else []
for x, z, w, h, a, cl, s in K:
    x, z = x / 5 - 560, z / 5 - 460; a = np.degrees(a) + (90 if h > w else 0); l = max(w, h) / 5
    if s < .2 or l > 7.2 or l < 3 or zone(x, z) in (7, 6): continue
    if zone(x, z) == 1:  # au milieu de la chaussée : elle roulait
        if min(route(x + np.cos(q) * 2.1, z + np.sin(q) * 2.1) for q in np.arange(0, 6.28, .4)) > .5: continue
    auto(x, z, a + 180 * (rng.rand() < .5), 6 if l > 5.7 else None, int(rng.rand() < .03))
Zb = [(np.array(a), np.array(b)) for a, b, _ in g['ZEBRES']]; Xs = [e for e in OSM if e['t'].get('highway') == 'crossing' and 'p' in e]
noeuds = {}
for r in R:
    if (r['nature'] or '').startswith(('Route', 'Rond')):
        for q in (r['l'][0], r['l'][-1]): noeuds.setdefault((round(q[0]), round(q[1])), []).append(r)
JN = np.array([k for k, v in noeuds.items() if len(v) > 2])
def pas_carrefour(p, d): return np.hypot(*(JN - p).T).min() > d and all(np.hypot(*(np.array(e['p']) - p)) > d * .7 for e in Xs)
def marche(r, pas):  # points réguliers le long d'une route : (point, direction)
    l = np.array(r['l'], float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(l, axis=0).T))]
    for t in np.arange(pas / 2, s[-1], pas): i = min(np.searchsorted(s, t) - 1, len(l) - 2); d = (l[i + 1] - l[i]) / (s[i + 1] - s[i] + 1e-9); yield l[i] + d * (t - s[i]), d
def bord(p, n, mx=14.):  # distance du milieu de la rue au bord de chaussée
    for t in np.arange(.5, mx, .25):
        if route(*(p + n * t)) < .5: return t
    return None
routes = [r for r in R if (r['nature'] or '').startswith('Route') and any(coeur(*q) for q in r['l'])]
for r in routes:
    if (r['w'] or 0) < 3: continue
    for p, d in marche(r, 5.7):
        for s in (1, -1):
            n = np.array([-d[1], d[0]]) * s; b = bord(p, n)
            if b is None or b < 3.1 or rng.rand() > .55 or not pas_carrefour(p, 13): continue
            c = p + n * (b - 1.15); h = d * s
            if zone(*c) != 3 and zone(*c) != 1: continue
            auto(c[0], c[1], np.degrees(np.arctan2(h[1], h[0])) + rng.uniform(-1.5, 1.5), etat=int(rng.rand() < .03))
def surauto(x, z, m=.3): return any((w[0] - x) ** 2 + (w[1] - z) ** 2 < 12 and cv2.pointPolygonTest(cv2.boxPoints(((w[0], w[1]), (T_L[w[3]] + 2 * m, 1.9 + 2 * m), w[2])).astype(np.float32), (float(x), float(z)), False) >= 0 for w in V)

# --- barrières à croix : panneaux de 1,9 m posés le long d'une ligne
def barrieres(pts, style=0, abime=0, force=False):
    pts = [np.array(p, float) for p in pts]; s = 0
    for a, b in zip(pts[:-1], pts[1:]):
        L = np.hypot(*(b - a)); n = max(1, int(round(L / 1.95))); d = (b - a) / (L + 1e-9)
        for k in range(n):
            c = a + d * (k + .5) * L / n
            if not libre(*c) or (not force and (zone(*c) in (1, 3, 7) or surauto(*c))) or not loin(O['barrieres'], c[0], c[1], 1.35): continue
            O['barrieres'].append([c[0], c[1], yaw(*d), style, abime or int(rng.rand() < .05)])
def potelet(x, z, blanc=0, force=False):
    if libre(x, z, 1.6) and (force or zone(x, z) not in (1, 3, 7)) and loin(O['potelets'] + O['gros'], x, z, 1.0): O['potelets'].append([x, z, blanc])
q = lambda i, w, *l: [pt(i, u, v, w) for u, v in l]
barrieres(q(989, 480, (20, 232), (96, 247), (172, 250), (274, 248), (356, 243), (410, 238), (460, 231)), 0, force=True)
barrieres(q(884, 480, (20, 234), (65, 239), (112, 245), (165, 248), (247, 250), (326, 245), (372, 232)), 1, force=True)
barrieres(q(2412, 480, (30, 230), (85, 235), (180, 238), (285, 237)), 0, force=True); barrieres(q(2412, 480, (398, 222), (465, 210)), 0, force=True)
barrieres(q(693, 963, (318, 458), (463, 462), (620, 457), (740, 450), (835, 440), (960, 425)), 0, force=True); barrieres(q(693, 963, (45, 425), (90, 445)), 0, force=True)
barrieres(q(1064, 1500, (200, 790), (455, 792)), 1, 1, force=True); barrieres(q(1091, 908.5, (137, 461), (244, 466)), 1, force=True); barrieres(q(1091, 908.5, (627, 481), (752, 463)), 1, force=True); barrieres(q(1711, 480, (190, 243), (243, 241)), 1, force=True)
for i, w, l in ((1006, 908.5, ((812, 630), (714, 520), (707, 455), (17, 470), (42, 437), (54, 420), (72, 408), (92, 392))), (1020, 908.5, ((730, 634), (855, 569), (772, 484), (678, 451), (585, 432), (507, 424))), (1022, 908.5, ((412, 680), (662, 609), (104, 472), (782, 426), (752, 441))),
                (995, 908.5, ((367, 453), (497, 476), (625, 481), (880, 463))), (1091, 908.5, ((277, 593), (567, 616), (807, 451), (842, 438))), (693, 963, ((137, 460), (238, 468))), (884, 480, ((438, 203), (474, 203))), (1827, 480, ((22, 232), (55, 240), (103, 246), (172, 250), (245, 252))), (1000, 480, ((305, 222), (323, 228), (344, 233), (368, 238)))):
    for u, v in l: c = pt(i, u, v, w); potelet(c[0], c[1], int(i in (1006, 1020, 1022, 1091, 693)), True)
for u in (359, 499): O['gros'].append([*pt(1091, u, 495, 908.5)])
O['cones'].append([*pt(1711, 388, 322)])
# demi-sphères du parking de l'avenue Boileau
for a, b in (((61.5, 66), (112.5, 24.5)),):
    a, b = np.array(a), np.array(b); L = np.hypot(*(b - a)); n = int(L / 1.75)
    for k in range(n + 1):
        c = a + (b - a) * k / n; nn = np.array([-(b - a)[1], (b - a)[0]]) / L
        for t in np.arange(-3.5, 3.6, .25):  # recale sur la limite parking / trottoir
            if zone(*(c + nn * (t - .5))) != 3 and zone(*(c + nn * (t + .5))) == 3 or zone(*(c - nn * (-t - .5))) == 3 and zone(*(c - nn * (-t + .5))) != 3: c = c + nn * t; break
        if zone(*c) != 1: O['spheres'].append([*c])
# passages piétons : potelets blancs au bord, barrières de part et d'autre
PP = [(a, b) for a, b in Zb]
for e in Xs:
    c = np.array(e['p'])
    if not coeur(*c) or any(np.hypot(*((a + b) / 2 - c)) < 7 for a, b in Zb): continue
    best = min(((np.hypot(*(p - c)), p, d) for r in routes for p, d in marche(r, 1.5)), key=lambda t: t[0])
    if best[0] > 4: continue
    n = np.array([-best[2][1], best[2][0]]); b1, b2 = bord(c, n), bord(c, -n)
    if b1 and b2 and b1 + b2 < 16: PP.append((c + n * b1, c - n * b2))
ecoles = [np.mean(e['l'], 0) if 'l' in e else np.array(e['p']) for e in OSM if e['t'].get('amenity') in ('school', 'kindergarten')]
for a, b in PP:
    d = (b - a) / np.hypot(*(b - a)); t = np.array([-d[1], d[0]]); pres = min(np.hypot(*(np.array(s) - a)) for s in ecoles) < 110; grand = np.hypot(*(b - a)) > 7
    for p, s in ((a, -1), (b, 1)):
        p0 = p
        for k in np.arange(-2, 3, .25):  # premier point hors chaussée vers le trottoir
            if route(*(p + d * s * k)) < .5: p0 = p + d * s * (k + .45); break
        if zone(*(p0 + d * s)) in (1, 3, 7): continue
        for k in (-1.15, 1.15): potelet(*(p0 + t * k), 1)
        if pres or grand:
            for sg in (-1, 1):
                L = [p0 + t * sg * 2.2]
                for k in range(1, 4 if pres else 3):  # suit la bordure
                    c = p0 + t * sg * (2.2 + 1.95 * k); o = next((v for v in np.arange(-2.5, 2.6, .25) if route(*(c + d * s * v)) < .5), None)
                    if o is None: break
                    L.append(c + d * s * (o + .45))
                if len(L) > 1: barrieres(L, 1 if np.hypot(*(p0 - [20, 40])) < 170 and rng.rand() < .6 else 0)
        else:
            for k in (-2.6, -4.1, 2.6, 4.1): potelet(*(p0 + t * k), 0)

# --- lampadaires
def lampe(x, z, vers, t, et=None):
    if not libre(x, z, 1.8) or zone(x, z) in (1, 7) or not loin(O['lampes'], x, z, 15) or surauto(x, z, .15): return
    O['lampes'].append([x, z, yaw(*vers), t, int(rng.choice(3, p=[.36, .44, .2])) if et is None else et])
def vers(i, c): q_ = np.array([PH[i][0], -PH[i][1]]) - c; return q_ / np.hypot(*q_)
for i, u, v, w, t, et in ((1064, 222, 700, 1500, 2, 1), (1020, 450, 449, 908.5, 1, 1), (693, 110, 405, 963, 2, 2), (989, 25, 200, 480, 1, 1), (1458, 48, 208, 480, 1, 1), (1288, 16, 232, 480, 0, 1), (1288, 110, 192, 480, 0, 0), (1463, 109, 195, 480, 1, 2), (1711, 415, 196, 480, 1, 0), (1000, 95, 215, 480, 1, 1), (1534, 405, 208, 480, 1, 2)): c = pt(i, u, v, w); lampe(*c, vers(i, c), t, et)
for r in routes:
    n_ = (r['nom'] or ''); av = bool(re.search('Boileau|Allend|Plessis|PLESSIS|Mermoz|Mail', n_)); s = 1
    if (r['w'] or 0) < 3: continue
    for p, d in marche(r, 27 if av else 31):
        s = -s
        for sg in (s, -s):
            n = np.array([-d[1], d[0]]) * sg; b = bord(p, n)
            if b is None: continue
            k = len(O['lampes']); c = p + n * (b + .75)
            if coeur(*c, 40) and np.hypot(*(JN - p).T).min() > 7: lampe(*c, -n, 2 if av and rng.rand() < .3 else 1)
            if len(O['lampes']) > k: break
for e in OSM:
    if e['t'].get('highway') == 'street_lamp': lampe(*e['p'], (1, 0), 1)
for e in OSM:  # lampes basses des places et allées
    if e['t'].get('highway') in ('pedestrian', 'footway') and 'l' in e and e['t'].get('footway') not in ('crossing', 'sidewalk'):
        for p, d in marche({'l': e['l']}, 34):
            c = p + np.array([-d[1], d[0]]) * 1.6
            if coeur(*c) and zone(*c) in (0, 2, 4) and loin(O['lampes'], *c, 24): lampe(*c, (d[1], -d[0]), 0)

# --- plaques de rue
def propre(n):
    n = n.strip(); F = {'Avenue Salvador Allendé': 'Avenue Salvador Allende', "Res du Bois l'Abbé": "Résidence du Bois l'Abbé", 'RTE DU PLESSIS': 'Route du Plessis-Trévise', 'Route du Plessis-Trevise': 'Route du Plessis-Trévise', 'Rue du Plessis Trevise': 'Rue du Plessis-Trévise', 'PAS JEAN MOULIN': 'Passage Jean Moulin', 'ALLEE(S) DE LA GOELETTE': 'Allée de la Goélette', 'Place de la Goelette': 'Place de la Goélette', 'RESIDENCE LA FONTAINE': 'Résidence La Fontaine', "Rue de l'Etang": "Rue de l'Étang", 'Avenue Emile Renaud': 'Avenue Émile Renaud'}
    n = F.get(n, n); n = re.sub('^(Allee|allée|allee)', 'Allée', n); return n[0].upper() + n[1:]
NOMS = []
def nom(n): n = propre(n); NOMS.append(n) if n not in NOMS else 0; return NOMS.index(n)
prio = sorted(noeuds.items(), key=lambda k: (k[0][0] - 20) ** 2 + (k[0][1] - 20) ** 2)
for (x, z), L in prio:
    N = {}; 
    for r in L:
        if r['nom']: l = r['l'] if (round(r['l'][0][0]), round(r['l'][0][1])) == (x, z) else r['l'][::-1]; N.setdefault(propre(r['nom']), np.array(l[1]) - np.array(l[0]))
    if len(N) < 2 or not coeur(x, z) or len(O['plaques']) >= 60: continue
    (n1, d1), (n2, d2) = list(N.items())[:2]
    for ra in (6, 7, 8, 9, 10, 12, 14):
        C = [(x + ra * np.cos(a), z + ra * np.sin(a)) for a in np.arange(.4, 6.6, .5)]; C = [c for c in C if zone(*c) in (2, 4, 0) and min(route(c[0] + np.cos(a) * 1.4, c[1] + np.sin(a) * 1.4) for a in np.arange(0, 6.3, .7)) < .5 and libre(*c) and not surauto(*c) and any(route(c[0] + np.cos(a) * 1.6, c[1] + np.sin(a) * 1.6) > .5 for a in np.arange(0, 6.3, .5))]
        if C: break
    if C and loin(O['plaques'], *C[0], 22): c = C[rng.randint(len(C))]; O['plaques'].append([c[0], c[1], yaw(*d1), nom(n1), yaw(*d2), nom(n2)])

# --- panneaux : 0 sens interdit 1 stop 2 cédez 3 zone 30 4 passage piéton 5 stationnement interdit 6 giratoire 7 parking 8 vélo 9 école 10 sens obligatoire 11 trente
def panneau(x, z, f, code):
    if zone(x, z) not in (1, 3, 7) and libre(x, z, 1.8) and not surauto(x, z) and loin(O['panneaux'], x, z, 2.2): O['panneaux'].append([x, z, face(*f), code])
def cote(p, d, m=.6): n = np.array([-d[1], d[0]]); b = bord(p, n); return None if b is None else p + n * (b + m)   # trottoir de droite pour qui roule selon d
for i, u, v, w, code in ((1064, 268, 735, 1500, 3), (1020, 345, 424, 908.5, 5), (1020, 58, 439, 908.5, 5), (693, 80, 400, 963, 2), (693, 333, 440, 963, 8), (884, 7, 215, 480, 11), (1463, 300, 205, 480, 5)): c = pt(i, u, v, w); O['panneaux'].append([*c, face(*vers(i, c)), code])
O['panneaux'].append([*pt(1288, 364, 218), 0, 10])
for e in OSM:
    k = e['t'].get('highway')
    if k in ('stop', 'give_way') and 'p' in e and coeur(*e['p']):
        p0 = np.array(e['p']); b = min(((np.hypot(*(p - p0)), p, d) for r in routes for p, d in marche(r, 2)), key=lambda t: t[0]); jn = JN[np.hypot(*(JN - p0).T).argmin()]; d = b[2] * np.sign((jn - p0) @ b[2] or 1); c = cote(p0, d)
        if c is not None: panneau(*c, -d, 1 if k == 'stop' else 2)
for a, b in PP[::2]:
    d = (b - a) / np.hypot(*(b - a)); t = np.array([-d[1], d[0]]); c = b + d * .7 + t * 2.1; panneau(*c, t, 4)
for r in routes:
    if r['sens'] in ('Sens direct', 'Sens inverse') and np.hypot(*(np.array(r['l'][0]) - r['l'][-1])) > 18:
        l = np.array(r['l'] if r['sens'] == 'Sens direct' else r['l'][::-1], float); d = l[-1] - l[-2]; d /= np.hypot(*d) + 1e-9; c = cote(l[-1] - d * 7, -d)
        if c is not None and coeur(*c): panneau(*c, d, 0)
for s in ecoles:
    for r in routes:
        for p, d in marche(r, 45):
            if 40 < np.hypot(*(p - s)) < 75 and (np.array(s) - p) @ d > 25 and rng.rand() < .5: c = cote(p, d); panneau(*c, -d, 9) if c is not None else 0
# --- arrêts de bus
ARR = []
def anom(n): ARR.append(n) if n not in ARR else 0; return ARR.index(n)
c0, c1 = pt(828, 12, 245), pt(828, 84, 216); d = (c1 - c0) / np.hypot(*(c1 - c0)); vb = vers(828, (c0 + c1) / 2); nb = np.array([-d[1], d[0]]); nb *= np.sign(nb @ vb); O['abribus'].append([*(c0 + d * 2.1), face(*nb), anom('Clément Ader - Les Bordes')])
for e in OSM:
    if e['t'].get('highway') != 'bus_stop' or not coeur(*e['p'], 30): continue
    p0 = np.array(e['p']); b = min(((np.hypot(*(p - p0)), p, d) for r in routes for p, d in marche(r, 2)), key=lambda t: t[0]); n = np.array([-b[2][1], b[2][0]]); n = n if (p0 - b[1]) @ n > 0 else -n; w = bord(b[1], n)
    if w is None or not loin(O['abribus'], *p0, 14): continue
    k = anom(e['t'].get('name', 'Rodin'))
    if e['t'].get('shelter') == 'no': c = b[1] + n * (w + .6); O['arrets'].append([*c, face(*b[2]), k]); continue
    c = b[1] + n * (w + 2.3); O['abribus'].append([*c, face(*-n), k]); c = c + b[2] * 3.2 - n * .6; O['corbeilles'].append([*c, 0])
# --- divers
for u, v, t, a in ((80, 245, 0, 150), (180, 243, 0, 138), (150, 236, 0, 128), (157, 262, 1, 140), (212, 232, 0, 120)): c = pt(1711, u, v); O['bacs'].append([*c, a, t, 1])
O['corbeilles'].append([*(pt(1064, 210, 706, 1500) + [-.35, .25]), 0]); O['corbeilles'].append([*pt(693, 318, 398, 963), 1])
for e in OSM:
    k = e['t']
    if 'p' not in e or not coeur(*e['p']): continue
    x, z = e['p']; f = min(((np.hypot(*(p - e['p'])), p) for r in routes for p, d in marche(r, 3)), key=lambda t: t[0])[1] - np.array(e['p'])
    if k.get('amenity') == 'recycling': O['tri'].append([x, z, face(*f), int(rng.randint(3))])
    if k.get('amenity') == 'post_box': O['postes'].append([x, z, face(*f)])
    if k.get('amenity') == 'bench': O['bancs'].append([x, z, face(*f)])
    if k.get('amenity') == 'bicycle_parking' and zone(x, z) != 7: O['arceaux'].append([x, z, yaw(*f)])
    if k.get('leisure') == 'fitness_station': O['jeux'].append([x, z, rng.uniform(0, 360), 4 + int(rng.randint(3))])
    if k.get('highway') == 'traffic_signals': pass
for e in OSM:
    k = e['t']; 
    if k.get('leisure') == 'playground':
        x, z = np.mean(e['l'], 0) if 'l' in e else e['p']
        for j, (a, b) in enumerate(((0, 0), (4.6, 1.5), (-4.2, 2.5), (.5, -4.2))): O['jeux'].append([x + a, z + b, rng.uniform(0, 360), j])
c = pt(1534, 317, 190); O['jeux'].append([*c, 40, 0])
for e in OSM:  # bancs et corbeilles des parcs
    if e['t'].get('highway') in ('footway', 'path', 'pedestrian') and 'l' in e and e['t'].get('footway') not in ('crossing', 'sidewalk'):
        for p, d in marche({'l': e['l']}, 26):
            n = np.array([-d[1], d[0]]) * rng.choice((-1, 1)); c = p + n * 1.9
            if coeur(*c) and zone(*c) in (0, 4, 2) and zone(*(c + n * 1.2)) != 7 and loin(O['bancs'], *c, 22) and len(O['bancs']) < 110 and libre(*c): O['bancs'].append([*c, face(*-n)]); O['corbeilles'].append([*(c + d * 1.5), int(rng.rand() < .3)]) if rng.rand() < .4 else 0
for i, u, v, w in ((1022, 209, 534, 908.5), (1022, 624, 479, 908.5), (995, 770, 458, 908.5), (1091, 804, 538, 908.5)): c = pt(i, u, v, w); O['feux'].append([*c, face(*vers(i, c))])
c = (pt(995, 455, 390, 908.5) + pt(995, 540, 396, 908.5)) / 2; O['affiches'].append([*c, face(*vers(995, c)), 0]); c = pt(693, 740, 375, 963); O['affiches'].append([*c, face(*vers(693, c)), 1]); c = pt(1827, 250, 235); O['affiches'].append([*c, face(*vers(1827, c)), 2])
for r in routes:
    if re.search('Boileau|Allend|Mail|Mermoz', r['nom'] or ''):
        for p, d in marche(r, 95):
            n = np.array([-d[1], d[0]]) * rng.choice((-1, 1)); b = bord(p, n)
            if b and zone(*(p + n * (b + 1.9))) in (0, 2) and loin(O['affiches'], *(p + n * b), 60) and libre(*(p + n * b), 6): O['affiches'].append([*(p + n * (b + 1.9)), face(*(-n + d * .7)), 1 + int(rng.randint(3) == 0)])
for r in routes:
    for p, d in marche(r, 70):
        n = np.array([-d[1], d[0]]) * rng.choice((-1, 1)); b = bord(p, n)
        if b and coeur(*p) and zone(*(p + n * (b + 2.1))) in (0, 2, 5) and zone(*(p + n * (b + 3))) != 1 and libre(*(p + n * b), 5): O['armoires'].append([*(p + n * (b + 2.1)), face(*-n)]) if len(O['armoires']) < 40 else 0
# --- clôtures : écoles, collège, stade, terrains ; type 0 grillage vert, 1 barreaudage, 2 pare-ballons
PORT = [np.array(e['p']) for e in OSM if e['t'].get('barrier') in ('gate', 'lift_gate') and 'p' in e]
def cloture(l, t, trous=True):
    l = [np.array(p, float) for p in l]; dernier = None
    for a, b in zip(l[:-1], l[1:]):
        L = np.hypot(*(b - a)); n = max(1, int(round(L / 2.5))); 
        for k in range(n):
            p0, p1 = a + (b - a) * k / n, a + (b - a) * (k + 1) / n; m = (p0 + p1) / 2
            if any(zone(*(p0 + (p1 - p0) * v)) in (1, 3, 7) for v in (.05, .5, .95)) or any(zone(m[0] + i, m[1] + j) == 7 for i in (-1, 1) for j in (-1, 1)) or not libre(*m, 4) or not coeur(*m, 60): continue
            if trous and any(np.hypot(*(m - g_)) < 2.4 for g_ in PORT): O['portails'].append([*m, yaw(*(p1 - p0))]) if loin(O['portails'], *m, 6) else 0; continue
            if surauto(*m): continue
            O['clotures'].append([*p0, *p1, t])
for e in OSM:
    k = e['t']
    if 'l' not in e: continue
    if k.get('amenity') in ('school', 'kindergarten'): cloture(e['l'], 1 if 'Anatole' in k.get('name', '') or 'Crèche' in k.get('name', '') else 0)
    elif k.get('barrier') == 'fence': cloture(e['l'], 1)
    elif k.get('leisure') == 'sports_centre' and 'Fey' in k.get('name', ''): cloture(e['l'], 0)
    elif k.get('leisure') == 'pitch' and any(s in k.get('sport', '') for s in ('multi', 'basket', 'hand', 'tennis')) and coeur(*e['l'][0], 40): l = np.array(e['l']); c = l[:-1].mean(0); l = c + (l - c) * 1.06; cloture(l, 2, False)
O['clotures'] = [c for i, c in enumerate(O['clotures']) if all(abs(c[0] - o[0]) + abs(c[1] - o[1]) + abs(c[2] - o[2]) + abs(c[3] - o[3]) > 1.2 for o in O['clotures'][max(0, i - 900):i])]
arr = lambda v: int(v) if isinstance(v, (int, np.integer)) else round(float(v), 2)
O = {k: [[arr(v) for v in o] for o in l] for k, l in O.items()}; O['noms'] = NOMS; O['arretsNoms'] = ARR
json.dump(O, open(D + 'mobilier-places.json', 'w'), separators=(',', ':'), ensure_ascii=False); print({k: len(v) for k, v in O.items()}, os.path.getsize(D + 'mobilier-places.json'))
