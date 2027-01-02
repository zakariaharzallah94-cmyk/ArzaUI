#!/usr/bin/env python3
"""voiture.py <photo> <texture de rouille> <dossier> : détoure la voiture rouge, sépare sa peinture du reste (couleur changeable dans la page),
répare la portière cabossée, et fabrique l'état « avant » (peinture passée, rouille, poussière). Coordonnées pour une photo de 2156 px de large."""
import sys, cv2, numpy as np
src, rouille, dst = sys.argv[1:4]
L = 2100; x0, y0, x1, y1 = 196, 712, 1990, 1536; K = L / (x1 - x0); H = round((y1 - y0) * K)
im = cv2.imread(src); f = im.shape[1] / 2156
im = cv2.resize(im[int(y0 * f):int(y1 * f), int(x0 * f):int(x1 * f)], (L, H), interpolation=cv2.INTER_AREA)[..., ::-1].astype(np.float32) / 255
S = 3
def poly(*ps, flou=0):
    m = np.zeros((H * S, L * S), np.uint8)
    for p in ps: cv2.fillPoly(m, [np.round((np.array(p, float) - [x0, y0]) * K * S).astype(np.int32)], 255)
    m = cv2.resize(m, (L, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    return cv2.GaussianBlur(m, (0, 0), flou) if flou else m
def rond(cx, cy, rx, ry, n=180): a = np.linspace(0, 2 * np.pi, n); return np.stack([cx + rx * np.cos(a), cy + ry * np.sin(a)], 1)
lis = lambda x, a, b: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1))
R, G, B = im[..., 0], im[..., 1], im[..., 2]

# --- silhouette
tour = [(268, 1086), (264.6, 1109), (262, 1133), (262, 1167), (251, 1167), (241, 1177), (230, 1204), (217, 1236), (211, 1249), (211, 1277), (213, 1287), (224, 1301), (249, 1315), (258, 1320), (257, 1324),
        (258.5, 1363), (263, 1366), (280, 1359), (290, 1355), (294, 1347), (322, 1341), (480, 1341), (480, 1400), (1617, 1400), (1617, 1374), (1796, 1372), (1799, 1357), (1826, 1354), (1832, 1362), (1838, 1363),
        (1853, 1354), (1893, 1346), (1906, 1339), (1942, 1339), (1960, 1327), (1970, 1305), (1973, 1284), (1966, 1269), (1936, 1269), (1928, 1262), (1921, 1235), (1916, 1223), (1908, 1207), (1896, 1186),
        (1884, 1165), (1875, 1149), (1867, 1140), (1869, 1129), (1880, 1136), (1889, 1136), (1890, 1125), (1884, 1116), (1872, 1107), (1842, 1106), (1832, 1098), (1809, 1083), (1801, 1068), (1780, 1047), (1759, 1021),
        (1753, 1007), (1745, 997), (1734, 1001), (1727, 1003), (1640, 890), (1560, 800), (1480, 762), (1400, 746), (1300, 735), (1292, 737), (1280, 727), (905, 727), (895, 744), (871, 754), (856, 762), (843, 763),
        (839, 770), (791, 828), (749, 880), (713, 911), (700, 925), (687, 934), (672, 934), (663, 943), (663, 960), (655, 972), (560, 985), (430, 1010), (350, 1045), (325, 1068), (290, 1080)]
trous = [[(252, 1179), (245, 1197), (230, 1235), (224, 1248), (239, 1253), (240, 1242), (255, 1237), (250, 1229), (247, 1216), (247.5, 1203), (253.6, 1193), (268, 1187), (268.7, 1175), (256, 1177)],
         [(222, 1258), (220.6, 1275), (227, 1290), (249, 1304), (266, 1307), (267, 1284), (249, 1286), (238, 1278), (236.5, 1263), (223, 1259)],
         [(1915, 1321), (1936, 1316), (1948, 1299), (1959, 1290), (1959, 1311), (1948, 1325), (1930, 1330), (1912, 1329)]]
pneus = [rond(481, 1338, 157, 150), rond(1617, 1374, 156, 150)]
rouge = lis(R - np.maximum(G, B * .9), .10, .24); large = cv2.dilate(poly(tour), np.ones((25, 25)))
A = np.maximum.reduce([poly(tour), *[poly(p) for p in pneus], rouge * large]); A = np.minimum(A, 1 - poly(*trous)); A = np.clip((cv2.GaussianBlur(A, (0, 0), .8) - .28) / .62, 0, 1)

# --- vitres : ce qu'on voit à travers devient transparent, l'intérieur sombre reste
v1 = [(803, 962), (870, 838), (905, 808), (950, 797), (1190, 792), (1216, 800), (1224, 830), (1227, 940), (1218, 965), (1190, 975), (958, 972), (940, 966)]
v2 = [(1284, 830), (1300, 806), (1330, 797), (1410, 803), (1470, 822), (1530, 868), (1572, 930), (1584, 975), (1570, 990), (1300, 985), (1286, 960)]
gl = poly(v1, v2, flou=1.2); lum = im @ np.array([.3, .59, .11], np.float32); fond = cv2.GaussianBlur(lum, (0, 0), 5)
montant = poly([(944, 795), (958, 795), (958, 972), (944, 968)])
gl *= 1 - montant

# --- peinture : couleur unie x ombrage (d) + reflets (reste)
hors = 1 - np.maximum.reduce([poly(rond(339, 1100, 15, 14)), poly([(1838, 1143), (1852, 1143), (1880, 1155), (1920, 1225), (1925, 1262), (1885, 1262)]), gl, *[poly(rond(c, y, 122, 122)) for c, y in ((481, 1338), (1617, 1374))]])
C = np.array([.80, .12, .085], np.float32); d = np.clip((R - G) / (C[0] - C[1]), 0, 1.6) * hors * A
reste = np.clip(im - d[..., None] * C, 0, 1)

# --- portière : on redresse la tôle (profil vertical pris sur l'aile arrière et le bord avant, sans la bosse)
X = lambda x: int((x - x0) * K); Y = lambda y: int((y - y0) * K)
def redresse(c):
    ya, yb = Y(1078), Y(1330); o = c.copy(); g = np.median(c[ya:yb, X(696):X(706)], 1); dr = np.median(c[ya:yb, X(1276):X(1330)], 1)
    g, dr = cv2.GaussianBlur(g.astype(np.float32).reshape(-1, 1), (0, 0), 9)[:, 0], cv2.GaussianBlur(dr.astype(np.float32).reshape(-1, 1), (0, 0), 9)[:, 0]
    u = np.linspace(0, 1, X(1262) - X(694))[None]; g = .35 * g + .65 * dr; o[ya:yb, X(694):X(1262)] = g[:, None] * (1 - u) + dr[:, None] * u; return o
porte = poly([(698, 1096), (1256, 1096), (1257, 1290), (1235, 1318), (725, 1318), (699, 1290)], flou=9); bruit = np.random.default_rng(2).normal(0, .010, d.shape).astype(np.float32)
d2 = d * (1 - porte) + porte * (redresse(d) + bruit); r2 = reste.copy()
for i in range(3): r2[..., i] = reste[..., i] * (1 - porte) + porte * redresse(reste[..., i])
# gouttes de pluie lissées, carrosserie lustrée
def lisse_(x):
    x = cv2.medianBlur(x.astype(np.float32), 5)
    for _ in range(3): x = cv2.bilateralFilter(x, 15, .085, 9)
    return x
pe = lis(d, .35, .6); q = cv2.GaussianBlur(cv2.erode(lis(d, .42, .55), np.ones((5, 5))), (0, 0), 1.5) * .95
d2 = d2 * (1 - q) + q * lisse_(d2); r2 = r2 * (1 - q[..., None]) + q[..., None] * np.dstack([lisse_(r2[..., i]) for i in range(3)])
n = np.percentile(d2[pe > .9], 90); d2 = np.clip(d2 / n, 0, 1.15); bas_ = cv2.GaussianBlur(d2, (0, 0), 5); eclat = lis(bas_, .84, 1.12) * q; d2 = np.clip(d2, 0, 1) ** 1.04
gris = r2 @ np.array([.3, .59, .11], np.float32); r2 = r2 * (1 - pe[..., None]) + pe[..., None] * (gris[..., None] * np.array([.98, 1, 1.03], np.float32))
r2 = np.clip((r2 - .055) * 1.10, 0, 1) ** 1.02 + (eclat * .20)[..., None]
vitre = np.clip(.20 + .75 * (1 - lis(fond, .30, .62)), 0, 1); r2 = r2 * (1 - gl[..., None]) + gl[..., None] * (np.clip(lum - fond, 0, 1) * .9 + .045 + .10 * lis(fond, .25, .6))[..., None] * np.array([.92, 1, 1.04], np.float32)
A2 = A * (1 - gl) + gl * vitre

# --- avant : peinture passée, rouille, poussière
T = cv2.imread(rouille)[..., ::-1].astype(np.float32) / 255; T = np.tile(T, (2, 3, 1))[:H, :L] if T.shape[1] < L else T[:H, :L]
rng = np.random.default_rng(11)
def nuage(e, o=5):
    s = np.zeros((H, L), np.float32); a = 1.
    for _ in range(o): g = rng.random((max(2, int(H / e) + 2), max(2, int(L / e) + 2))).astype(np.float32); s += a * cv2.resize(g, (L, H), interpolation=cv2.INTER_CUBIC); a *= .55; e /= 2
    return (s - s.min()) / (s.max() - s.min())
yy, xx = np.mgrid[0:H, 0:L].astype(np.float32); dy = yy / K + y0; dx = xx / K + x0
arc = lambda cx, cy, r: np.exp(-((np.hypot(dx - cx, dy - cy) - r) / 26) ** 2)
joint = cv2.GaussianBlur(((d < .28) & (A > .9)).astype(np.float32) * (1 - gl), (0, 0), 7)
biais = .50 * lis(dy, 1230, 1385) + .30 * arc(481, 1338, 196) + .30 * arc(1617, 1374, 196) + .42 * joint + .30 * np.exp(-((dx - 960) / 260) ** 2 - ((dy - 1185) / 48) ** 2) + .24 * lis(dx, 1650, 1850) * lis(dy, 1000, 1100) + .24 * np.exp(-((dx - 420) / 110) ** 2 - ((dy - 1040) / 40) ** 2)
gr = nuage(190); fin = nuage(26, 4); m = gr * .62 + fin * .42 + biais * .62
ro = lis(m, .705, .765) * pe; halo = lis(cv2.GaussianBlur(m, (0, 0), 6), .57, .75) * pe
coul = cv2.GaussianBlur(np.maximum(ro, 0), (1, 0), 1) if False else ro
kc = np.zeros((161, 1), np.float32); kc[80:, 0] = np.linspace(1, 0, 81) ** 1.4; kc /= kc.sum(); traine = cv2.filter2D(ro * lis(fin, .45, .7), -1, kc[::-1]) * pe
dn = np.clip(d / n, 0, 1.1); vieux = np.array([.60, .625, .57], np.float32) * (1 + .16 * (nuage(300, 3) - .5))[..., None]
av = vieux * dn[..., None] + reste * .55
av = av * (1 - (halo * .42)[..., None] * (1 - np.array([.80, .52, .32], np.float32))); av = av * (1 - np.clip(traine * 2.4, 0, .62)[..., None] * (1 - np.array([.62, .36, .20], np.float32)))
rt = T * np.array([1.02, .92, .84], np.float32) * (np.clip(dn * 1.12, .12, 1.15))[..., None]; lev = np.clip(cv2.GaussianBlur(ro, (0, 0), 1.2) - np.roll(cv2.GaussianBlur(ro, (0, 0), 1.2), 3, 0), -1, 1)
av = av * (1 - ro[..., None]) + rt * ro[..., None]; av = av * (1 - .45 * np.clip(lev, 0, 1) * pe)[..., None]
pous = .20 + .32 * nuage(220) + .20 * lis(dy, 1100, 1400); pous = pous * (1 - gl) * (1 - .35 * pe) + gl * (.55 + .30 * nuage(140)); gv = av @ np.array([.3, .59, .11], np.float32)
dust = np.array([.66, .61, .53], np.float32); av = av * (1 - pous[..., None]) + pous[..., None] * dust * (.30 + .85 * np.clip(gv * (1 - gl) + gl * .62, 0, 1))[..., None]
roue = np.maximum(poly(rond(481, 1338, 103, 103), flou=1), poly(rond(1617, 1374, 103, 103), flou=1)); rr = lis(nuage(60) * .7 + fin * .45, .52, .66) * roue * .85; av = av * (1 - rr[..., None]) + rr[..., None] * T * (.30 + .95 * gv)[..., None]
A1 = A * (1 - gl) + gl * .93

# --- ombre au sol
sol = np.zeros((H + 60, L), np.float32); by = Y(1486)
cv2.fillPoly(sol, [np.array([[X(300), Y(1452)], [X(1800), Y(1470)], [X(1880), Y(1505)], [X(1700), Y(1530)], [X(560), Y(1505)], [X(250), Y(1490)]], np.int32)], 1.)
s1 = cv2.GaussianBlur(sol, (0, 0), 22) * .62
s2 = np.zeros_like(sol)
for cx, cy in ((481, 1484), (1617, 1520)): cv2.ellipse(s2, (X(cx), Y(cy)), (int(120 * K), int(9 * K)), 0, 0, 360, 1., -1)
dess = np.zeros_like(sol); cv2.fillPoly(dess, [np.array([[X(560), Y(1370)], [X(1540), Y(1370)], [X(1540), Y(1500)], [X(560), Y(1478)]], np.int32)], 1.)
om = np.clip(1 - (1 - s1) * (1 - cv2.GaussianBlur(s2, (0, 0), 7) * .85) * (1 - cv2.GaussianBlur(dess, (0, 0), 14) * .70), 0, 1)

def ecrit(nom, rgb, a=None, q=80):
    o = np.clip(rgb, 0, 1) * 255; o = o[..., ::-1] if o.ndim == 3 else np.dstack([o] * 3)
    if a is not None: o = np.dstack([o, np.clip(a, 0, 1) * 255])
    cv2.imwrite(f'{dst}/{nom}.webp', o.round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
bas = lambda x: np.pad(x, [(0, 60), (0, 0)] + ([(0, 0)] if x.ndim == 3 else []))
g3 = np.array([[1, 1, 1]], np.float32)
ecrit('reste', bas(r2), None, 86); ecrit('teinte', bas(np.zeros_like(r2)), bas(d2 * A), 88); ecrit('forme', bas(np.zeros_like(r2)), bas(A2), 90); ecrit('avant', bas(av), bas(A1), 82); ecrit('ombre', np.zeros((H + 60, L, 3), np.float32), om, 70)
# aperçus
for nom, c in (('vert', (.62, .76, .60)), ('bleu', (.20, .45, .60)), ('ivoire', (.93, .88, .77))):
    c = np.array(c, np.float32); bg = c * .9 + .06; o = bas(r2) + bas(d2)[..., None] * c; a = bas(A2)[..., None]; q = bg * (1 - om[..., None]); cv2.imwrite(f'{dst}/_{nom}.jpg', (np.clip(q * (1 - a) + a * o, 0, 1) * 255)[..., ::-1])
bg = np.array([.72, .71, .69], np.float32); a = bas(A1)[..., None]; cv2.imwrite(f'{dst}/_avant.jpg', (np.clip(bg * (1 - om[..., None]) * (1 - a) + a * bas(av), 0, 1) * 255)[..., ::-1])
print(L, H + 60)
