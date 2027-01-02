# Emblème original du quartier : feuille de chêne rouge sang dans un anneau brisé, au pinceau.  venv/bin/python tools/decor-embleme.py
import os, numpy as np, cv2
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
ici = os.path.dirname(os.path.abspath(__file__)); N = 1536; rng = np.random.default_rng(7)
Y, X = np.mgrid[0:N, 0:N].astype(np.float32); X = (X + .5) / N * 2 - 1; Y = 1 - (Y + .5) / N * 2
def bruit(sx, sy, g=0):
    b = gaussian_filter(np.random.default_rng(g).normal(size=(N, N)), (sy, sx)); return ((b - b.min()) / np.ptp(b)).astype(np.float32)
fin, gros = bruit(3, 3, 1), bruit(40, 40, 2)
ox = X + (gros - .5) * .05 + (fin - .5) * .012; oy = Y + (bruit(40, 40, 3) - .5) * .05 + (bruit(3, 3, 4) - .5) * .012
def trait(pts, larg, sec0, sec1, graine, poils=46):
    """Coup de pinceau : pts (n,2), larg(s) demi-largeur ; plus sec vers la fin (poils séparés)."""
    pts = np.asarray(pts, np.float32); d = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]; s = d / d[-1]
    t = np.gradient(pts, axis=0); t /= np.hypot(*t.T)[:, None] + 1e-9
    _, i = cKDTree(pts).query(np.c_[ox.ravel(), oy.ravel()], workers=-1); i = i.reshape(N, N)
    v = ((ox - pts[i, 0]) * -t[i, 1] + (oy - pts[i, 1]) * t[i, 0]); al = (ox - pts[i, 0]) * t[i, 0] + (oy - pts[i, 1]) * t[i, 1]
    w = larg(s)[i]; u = v / (w + 1e-6); r = np.random.default_rng(graine)
    p = np.repeat(gaussian_filter(r.normal(size=(poils * 8, 40)), (2.2, 3.0))[None], 1, 0)[0]; p = (p - p.mean()) / p.std()
    P = map_coordinates(p, [(np.clip(u, -1, 1) * .5 + .5) * (poils * 8 - 1), s[i] * 39], order=1)
    sec = (sec0 + (sec1 - sec0) * s ** 1.6)[i]
    bord = 1 - np.sqrt(u * u + (al / (w + 1e-6)) ** 2)
    a = np.clip(bord * w * N * .22, 0, 1) * np.clip((P + 2.6 - sec * 3.4 + (fin - .5) * 2.2) * 2.4, 0, 1)
    return a.astype(np.float32)
def arc(a0, a1, r0, r1, n=700):
    a = np.radians(np.linspace(a0, a1, n)); r = np.linspace(r0, r1, n); return np.c_[np.cos(a) * r, np.sin(a) * r]
# anneau : deux coups de pinceau, deux brisures (en bas à droite et en haut à gauche)
A = np.zeros((N, N), np.float32)
A = np.maximum(A, trait(arc(-58, 118, .83, .80), lambda s: .078 * (np.clip(s * 14, .35, 1)) * (1 - .45 * s), .25, 1.25, 11))
A = np.maximum(A, trait(arc(138, 283, .81, .85), lambda s: .062 * (np.clip(s * 14, .4, 1)) * (1 - .25 * s), .2, 1.15, 12))
# éclats autour des brisures
for k in range(26):
    an = np.radians(rng.choice([128, 292]) + rng.normal(0, 7)); r = .82 + rng.normal(0, .05); q = rng.uniform(.004, .013)
    A = np.maximum(A, np.clip((q - np.hypot(ox - np.cos(an) * r, oy - np.sin(an) * r)) * N * .3, 0, 1))
# feuille de chêne : lobes arrondis de part et d'autre d'une nervure un peu courbe, inclinée
an = np.radians(-14); lx, ly = ox * np.cos(an) - oy * np.sin(an), ox * np.sin(an) + oy * np.cos(an)
axe = lambda y: .05 * np.sin((y + .5) * 2.2)
F = np.full((N, N), -1., np.float32)
def capsule(x0, y0, x1, y1, r0, r1):
    dx, dy = x1 - x0, y1 - y0; k = np.clip(((lx - x0) * dx + (ly - y0) * dy) / (dx * dx + dy * dy), 0, 1)
    return (r0 + (r1 - r0) * k) - np.hypot(lx - x0 - dx * k, ly - y0 - dy * k)
def union(a, b, k=.028):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return a * (1 - h) + b * h + k * h * (1 - h)
lobes = [(-.40, .13, .10, .045, .058), (-.22, .30, .15, .055, .083), (.00, .40, .19, .06, .098), (.22, .31, .19, .055, .088), (.39, .18, .15, .05, .068)]
F = capsule(axe(-.52), -.52, axe(.5), .53, .022, .075); veines = []
for i, (y, l, m, r0, r1) in enumerate(lobes):
    for c in (-1, 1):
        yy = y + (.035 if c > 0 else -.02); lg = l * (1.04 if c < 0 else .95); F = union(F, capsule(axe(yy), yy, axe(yy) + c * lg, yy + m, r0, r1)); veines.append((axe(yy), yy, axe(yy) + c * lg * .86, yy + m * .86))
poil = map_coordinates(gaussian_filter(np.random.default_rng(5).normal(size=(420, 90)), (1.4, 5)), [(np.clip(lx + ly * .25, -1, 1) * .5 + .5) * 419, (np.clip(ly, -1, 1) * .5 + .5) * 89], order=1); poil /= poil.std()
feuille = np.clip(F * N * .24, 0, 1) * np.clip((poil + 3.0 + (fin - .5) * 2.4 - np.clip(-ly - .1, 0, 1) * 1.2) * 1.9, 0, 1)
def creux(x0, y0, x1, y1, w0, w1):
    dx, dy = x1 - x0, y1 - y0; k = np.clip(((lx - x0) * dx + (ly - y0) * dy) / (dx * dx + dy * dy), 0, 1); return np.clip((w0 + (w1 - w0) * k - np.hypot(lx - x0 - dx * k, ly - y0 - dy * k)) * N * .26, 0, 1)
nerv = np.clip((np.where((ly > -.5) & (ly < .47), .0125 * (1 - (ly + .5) * .75), 0) - np.abs(lx - axe(ly))) * N * .26, 0, 1)
for v in veines: nerv = np.maximum(nerv, creux(*v, .0095, .002))
feuille *= 1 - nerv * .96
# queue : un coup de pinceau qui coupe presque l'anneau
ty = np.linspace(-.44, -.80, 300); tx = axe(-.5) + .16 * ((-.44 - ty) / .36) ** 1.7; ca, sa = np.cos(-an), np.sin(-an)
queue = trait(np.c_[tx * ca - ty * sa, tx * sa + ty * ca], lambda s: .030 - .012 * s, .2, .8, 21, 14)
B = np.maximum(feuille, queue); alpha = np.maximum(A, B)
c0, c1 = np.array([.34, .035, .045]), np.array([.72, .085, .075]); m = np.clip(gros * .9 + fin * .35 - .05, 0, 1)[..., None]
rgb = c0 + (c1 - c0) * m; im = np.dstack([rgb[..., ::-1], alpha]); im = cv2.resize(im.astype(np.float32), (512, 512), interpolation=cv2.INTER_AREA)
im = np.clip(im * 255 + .5, 0, 255).astype(np.uint8); cv2.imwrite(os.path.join(ici, '../public/assets/tex/embleme.webp'), im, [cv2.IMWRITE_WEBP_QUALITY, 92])
ap = im[..., :3] * (im[..., 3:] / 255.) ; fonds = [ap + (1 - im[..., 3:] / 255.) * np.array(f) for f in ([32, 23, 23], [195, 220, 233])]
cv2.imwrite(os.environ.get('APERCU', '/dev/null') if os.environ.get('APERCU') else '/tmp/claude-0/s/901197260382/scratchpad/decor/embleme.png', np.hstack(fonds).astype(np.uint8))
