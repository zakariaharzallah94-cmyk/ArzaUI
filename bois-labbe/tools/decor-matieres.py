"""Matières carrelées du décor (Poly Haven CC0 retravaillées + procédural) -> /home/user/pub3d/boislabbe/decor/couches.npz
Chaque couche : couleur sRGB, normale (x, y), rugosité ; ligne 0 = bas (v = 0)."""
import os, numpy as np, cv2
from scipy.ndimage import gaussian_filter
S = 512; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../raw/decor'); T = R + '/tex/'
def im(n, s=1024): return cv2.resize(cv2.imread(T + n + '.jpg')[..., ::-1], (s, s), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
def nor(n): a = im(n + '_nor') * 2 - 1; return a[..., 0], a[..., 1]
def rug(n): return im(n + '_rough')[..., 0]
def bruit(s, g, n=1024, an=1.):
    b = gaussian_filter(np.random.default_rng(g).normal(size=(n, n)), (s * an, s), mode='wrap'); b -= b.mean(); return (b / b.std()).astype(np.float32)
def pas(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def pente(h, k): return -(np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k   # y vers le haut
def lum(c): return c @ np.array([.3, .59, .11], np.float32)
def mel(a, b, m): return a * (1 - m[..., None]) + b * m[..., None]
C = {}
def pose(nom, c, nx, ny, r):
    f = lambda a: cv2.resize(a.astype(np.float32), (S, S), interpolation=cv2.INTER_AREA)[::-1]
    c = np.asarray(c, np.float32) * np.ones((1024, 1024, 3), np.float32)
    C[nom] = (f(np.clip(c, 0, 1)), f(np.clip(nx, -.95, .95)), f(np.clip(ny, -.95, .95)), f(np.clip(r, .05, 1)))
srgb = lambda *c: np.array(c, np.float32) / 255
# --- laque : la vraie peinture écaillée sert de masque ; fil du bois mis à la verticale
c = np.rot90(im('wood_peeling_paint_weathered_diff')); a, b = nor('wood_peeling_paint_weathered'); nx, ny = -np.rot90(b), np.rot90(a); L = lum(c)
nu = c[..., 0] - c[..., 2]; r0 = np.rot90(rug('wood_peeling_paint_weathered'))
def laque(coul, bois, seuil, dec, rp, clair):
    q = lambda v: np.roll(np.roll(v, dec[0], 0), dec[1], 1); n = q(nu); g = bruit(55, 3 + dec[0]) * .035 + bruit(6, 5, an=5) * .012
    m = pas(seuil, seuil + .05, n + g); l = q(L); k = l / gaussian_filter(l, 30, mode='wrap')
    p = np.array(coul) * (.82 + .16 * bruit(22, 9, an=3)[..., None] * .5 + .18 * (k[..., None] - .4)) + clair * pas(.6, 2.2, bruit(3, 8, an=9))[..., None] * .05
    w = np.array(bois) * np.clip(k, .4, 1.9)[..., None]; h = gaussian_filter(1 - m, 1.1, mode='wrap'); dx, dy = pente(h, 1.0)
    rr = rp + .12 * pas(-.5, 1.5, bruit(12, 11, an=3)) + .06 * bruit(2, 12); return mel(p, w, m), q(nx) * .7 + dx, q(ny) * .7 + dy, rr * (1 - m) + (.72 + .1 * q(r0)) * m
pose('laque_rouge', *laque(srgb(126, 20, 18), srgb(92, 74, 60), .16, (0, 0), .34, srgb(255, 170, 140)))
pose('laque_noire', *laque(srgb(34, 34, 42), srgb(86, 72, 62), .14, (311, 480), .26, srgb(150, 160, 200)))
# --- vieux bois gris
c = im('fine_grained_wood_diff'); a, b = nor('fine_grained_wood'); l = lum(c); k = l / l.mean()
fente = pas(1.9, 2.6, bruit(2.2, 21, an=26)); dx, dy = pente(gaussian_filter(-fente, 1, mode='wrap'), .9)
pose('vieux_bois', srgb(104, 88, 76) * np.clip(k ** 1.25, .3, 1.8)[..., None] * (1 - .75 * fente[..., None]) * (1 + .09 * bruit(26, 22, an=4)[..., None]), a * 1.5 + dx, b * 1.5 + dy, .62 + .12 * bruit(10, 23) * .5)
# --- granite moussu, mouillé par plaques
c = im('mossy_rock_diff'); a, b = nor('mossy_rock'); l = lum(c)[..., None]; g = c * .55 + l * .45; g = g * srgb(236, 240, 255); fl = pas(-.3, 1.4, bruit(38, 31))
pose('granite', g * 1.02, a * 1.1, b * 1.1, (.42 + .42 * rug('mossy_rock')) * (1 - .38 * fl))
# --- tuile kawara : terre cuite fumée bleu-noir, lichens clairs
b1 = bruit(20, 41); li = pas(1.35, 1.9, bruit(5, 42) + b1 * .5); a, b = nor('granular_concrete')
pose('tuile', mel(srgb(58, 63, 76) * (1 + .13 * b1[..., None] + .05 * bruit(2, 43)[..., None]), np.broadcast_to(srgb(118, 124, 108), (1024, 1024, 3)), li * .7), a * .8, b * .8, .36 + .1 * b1 * .5 + li * .35)
# --- fer forgé martelé
rng = np.random.default_rng(5); pts = rng.random((420, 2)) * 1024; yy, xx = np.mgrid[0:1024, 0:1024].astype(np.float32); h = np.zeros((1024, 1024), np.float32)
from scipy.spatial import cKDTree
d = cKDTree(pts, boxsize=1024).query(np.c_[yy.ravel(), xx.ravel()], workers=2)[0].reshape(1024, 1024).astype(np.float32); h = gaussian_filter(-np.clip(d / 26, 0, 1) ** 2, 1.5, mode='wrap'); dx, dy = pente(h, 2.6)
ru = im('rusty_metal_05_diff'); mr = pas(.55, 1.5, bruit(34, 51) + bruit(4, 52) * .45)
pose('fer', mel(srgb(46, 46, 54) * (1 + .12 * bruit(8, 53)[..., None]), ru * srgb(150, 120, 110), mr * .75), dx, dy, .36 + .42 * mr + .04 * bruit(3, 54))
# --- corde de paille torsadée (2 torons par tour)
u, v = xx / 1024, 1 - yy / 1024; ph = (u * 2 + v * 4) % 1; t = np.sin(np.pi * ph); fib = np.zeros_like(u); r1 = np.random.default_rng(6)
for k in range(14): f = int(r1.integers(9, 30)); fib += np.sin(2 * np.pi * (f * (u * 2 + v * 4) - r1.integers(0, 3) * v + r1.random())) / 14 ** .5
fib += bruit(1.6, 61) * .5; h = t ** .6 * 1. + fib * .035; dx, dy = pente(gaussian_filter(h, 1, mode="wrap"), 14.)
pose('corde', srgb(176, 146, 98) * (.3 + .7 * t[..., None] ** .7) * (1 + .16 * fib[..., None]) * (1 + .07 * bruit(30, 62)[..., None]), dx, dy, np.full_like(u, .9))
# --- crépi de terre, sombre ; mur de pierres ; cire/papier
c = im('worn_mossy_plasterwall_diff'); a, b = nor('worn_mossy_plasterwall'); pose('crepi', c * srgb(172, 160, 150), a, b, .45 + .5 * rug('worn_mossy_plasterwall'))
c = im('japanese_stone_wall_diff'); a, b = nor('japanese_stone_wall'); mo = pas(.5, 1.6, bruit(30, 71) + bruit(3, 72) * .35)
pose('mur_pierre', mel(c * srgb(205, 208, 220), c * srgb(120, 140, 80), mo * .7), a * 1.2, b * 1.2, (.35 + .5 * rug('japanese_stone_wall')))
fi = np.zeros((1024, 1024), np.float32)
for k in range(520):
    p = r1.random(2) * 1024; an = r1.random() * 6.3; q = [(int(p[0] + np.cos(an + .25 * s) * s * 9), int(p[1] + np.sin(an + .25 * s) * s * 9)) for s in range(7)]; cv2.polylines(fi, [np.array(q)], False, float(r1.uniform(.3, 1)), 1, cv2.LINE_AA)
dx, dy = pente(fi + bruit(5, 81) * .25, .25); pose('papier', srgb(226, 216, 196) * (1 - .1 * fi[..., None] + .03 * bruit(25, 82)[..., None]), dx, dy, np.full((1024, 1024), .72))
# --- sabre (UV propres du modèle Poly Haven)
K = R + '/antique_katana_01/textures/antique_katana_01_'; f = lambda n: cv2.resize(cv2.imread(K + n + '_1k.jpg')[..., ::-1], (1024, 1024)).astype(np.float32) / 255; n = f('nor_gl') * 2 - 1
pose('sabre', f('diff') * .8, n[..., 0], n[..., 1], np.clip(f('arm')[..., 1] * .9, .18, 1))
os.makedirs('/home/user/pub3d/boislabbe/decor', exist_ok=True)
np.savez('/home/user/pub3d/boislabbe/decor/couches.npz', noms=list(C), c=np.stack([v[0] for v in C.values()]), n=np.stack([np.dstack(v[1:]) for v in C.values()]))
P = [np.vstack([v[0][::-1, :, ::-1], np.dstack([v[3], v[2] * .5 + .5, v[1] * .5 + .5])[::-1]]) for v in C.values()]; P = [cv2.resize(p, (256, 512)) for p in P]
cv2.imwrite('/tmp/claude-0/s/901197260382/scratchpad/decor/couches.jpg', np.vstack([np.hstack(P[:6]), np.hstack(P[6:] + [P[0] * 0] * (12 - len(P)))]) * 255); print(list(C))
