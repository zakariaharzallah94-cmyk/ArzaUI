"""jeu-titre.py : lettres du titre (Zen Antique, OFL, retaillée à la lame et au pinceau sec) et traits de pinceau -> public/assets/tex/interface-*.webp"""
import pathlib, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter, zoom, distance_transform_edt as edt, map_coordinates
R = pathlib.Path(__file__).resolve().parent; O = R.parent / 'public/assets/tex'; rng = np.random.default_rng(94)
def bruit(h, w, ey, ex, octaves=4, p=.55):
    s, a, y = np.zeros((h, w)), 1., 0
    for o in range(octaves):
        gh, gw = max(2, int(h / ey * 2 ** o) + 3), max(2, int(w / ex * 2 ** o) + 3); g = rng.random((gh, gw))
        z = zoom(g, ((h + 2) / (gh - 1), (w + 2) / (gw - 1)), order=1 if min(gh, gw) < 4 else 3)[:h, :w]; s += a * (z - .5); a *= p
    return s / .9
def pas(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
T = 640; police = ImageFont.truetype(str(R / 'jeu-polices/ZenAntique-latin.ttf'), T); PAPIER = np.array([233, 220, 195.])
def mot(txt, chasse=.012, extra=None):
    W = int(sum(police.getlength(c) + chasse * T for c in txt)) + 260; H = int(T * 1.30)
    im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); x = 130; bas = int(T * 1.0); X = []
    for i, c in enumerate(txt):
        if i: x += police.getlength(txt[i - 1] + c) - police.getlength(txt[i - 1]) - police.getlength(c)
        X.append(x)
        if c == '’': lame(d, (x + T * .235, bas - T * .80), (x + T * .06, bas - T * .52), T * .105, 2, T * .012)   # apostrophe : un coup de lame
        else: d.text((x, bas), c, font=police, fill=255, anchor='ls'); x += police.getlength(c) + chasse * T + {'L': .03, '’': .045}.get(c, 0) * T
    if extra: extra(d, X, bas, W)
    return np.asarray(im, float) / 255
def lame(d, p, q, e0, e1, courbe=0):
    """trait effilé de p vers q : épaisseur e0 -> e1, léger arc"""
    p, q = np.array(p, float), np.array(q, float); u = (q - p) / np.linalg.norm(q - p); n = np.array([-u[1], u[0]]); L = []; M = []
    for t in np.linspace(0, 1, 40):
        c = p + (q - p) * t + n * courbe * np.sin(np.pi * t); e = (e0 + (e1 - e0) * t) * (1 - .0 * t); L.append(tuple(c - n * e / 2)); M.append(tuple(c + n * e / 2))
    d.polygon(L + M[::-1], fill=255)
def taille(a):
    h, w = a.shape; m = a > .5; s = edt(m) - edt(~m)
    gy, gx = bruit(h, w, 90, 90, 3), bruit(h, w, 90, 90, 3); yy, xx = np.mgrid[0:h, 0:w]
    s = map_coordinates(s, [yy + gy * 3, xx + gx * 3], order=1, mode='nearest')
    eclats = bruit(h, w, 26, 34, 3); usure = pas(-.12, .3, bruit(h, w, 260, 300, 2))
    fil = bruit(h, w, 12, 60, 2); s = s + 3.2 + fil * 2.2 + np.minimum(0, eclats + .10) * 34 * usure
    # pinceau sec : stries penchées, surtout vers le bas des lettres
    ang = np.deg2rad(-9); u = xx * np.cos(ang) + yy * np.sin(ang); v = -xx * np.sin(ang) + yy * np.cos(ang)
    base = bruit(1500, 700, 5.5, 260, 3, .7); st = map_coordinates(base, [np.mod(v, 1498), np.mod(u * .22, 698)], order=1)
    sec = pas(.52, 1., yy / (T * 1.02)) * .55 + pas(.05, .45, bruit(h, w, 200, 420, 2)) * .6
    al = pas(-1.4, 1.4, s) * (1 - np.clip(pas(.13, .34, st) * sec * 1.5, 0, 1) * (.35 + .65 * pas(2, 16, 46 - s)))
    grain = bruit(h, w, 7, 9, 2); lum = .90 + .13 * bruit(h, w, 60, 160, 3) + .05 * grain - .10 * pas(.45, 1, yy / h)
    lum *= .82 + .18 * pas(0, 9, s)                         # arête un peu plus sombre : lettre taillée
    return np.dstack([np.clip(PAPIER * lum[..., None], 0, 255), np.clip(al, 0, 1) * 255])
def sort(nom, rgba, larg, q=82):
    a = rgba[..., 3] > 6; ys, xs = np.flatnonzero(a.any(1)), np.flatnonzero(a.any(0)); c = rgba
    if nom.startswith('titre'): c = rgba[:, max(0, xs[0] - 6):xs[-1] + 7]   # même hauteur pour les deux mots
    im = Image.fromarray(c.astype(np.uint8), 'RGBA'); k = larg / im.width if larg else 1; im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    f = O / f'interface-{nom}.webp'; im.save(f, quality=q, method=6, alpha_quality=88); print(f.name, im.size, f.stat().st_size); return im
def ebois(d, X, bas, W):
    cx = X[2] + police.getlength('I') / 2; e = T * .052
    d.polygon([(cx - e, bas - T * .2), (cx + e, bas - T * .2), (cx + e, bas + T * .14), (cx - e * .72, bas + T * .235)], fill=255)      # le I descend comme une lame
    lame(d, (X[0] + T * .12, bas - T * .716), (X[0] - T * .13, bas - T * .700), T * .040, 1, -T * .006)
    y = bas - T * .235; d.rectangle([X[4] - 10, y - T * .08, W, y + T * .08], fill=0); lame(d, (X[4] - T * .0, y - T * .02), (X[4] + T * .33, y + T * .015), T * .075, 3, T * .004)
def elabbe(d, X, bas, W):
    lame(d, (X[0] + T * .30, bas - T * .004), (X[0] + T * 1.10, bas + T * .095), T * .055, 1, T * .012)      # le pied du L file sous le A
    lame(d, (X[5] + T * .44, bas - T * .012), (X[5] + T * .72, bas - T * .045), T * .05, 1, T * .006)
def reduc(a, b):
    k = .46
    A = taille(mot(a, extra=ebois)); B = taille(mot(b, extra=elabbe)); print(A.shape, B.shape)
    ia = sort('titre1', A, None); ib = sort('titre2', B, None)
    for n, i in (('titre1', ia), ('titre2', ib)): j = i.resize((round(i.width * k), round(i.height * k)), Image.LANCZOS); f = O / f'interface-{n}.webp'; j.save(f, quality=84, method=6, alpha_quality=90); print(n, j.size, f.stat().st_size)
reduc('BOIS-', 'L’ABBÉ')
# trait de pinceau (masque) : bouton « Entrer » et filets
def trait(nom, w, h, charge=1., bord=.0):
    yy, xx = np.mgrid[0:h, 0:w]; u = xx / w; v = (yy - h / 2) / (h / 2); v = v + .10 * np.sin(u * 5.1 + .6) - .05
    ep = .80 * pas(0, .035, u + .02 * bruit(h, w, h / 3, w, 2)) * (1 - .30 * pas(.5, 1, u)); st = bruit(h, w, h / 26, w / 1.6, 3, .7); fin = pas(.55, 1.02, u)
    s = ep - np.abs(v) + .16 * bruit(h, w, h / 9, w / 5, 3); al = pas(-.02, .10, s) * (1 - pas(.02, .22, st + .52 * fin - .20) * (.25 + .75 * fin) * charge)
    al *= 1 - pas(.93, .995, u + .10 * bruit(h, w, h / 22, w, 2)); al *= pas(.004, .02, u + .02 * bruit(h, w, h / 20, w, 2))
    sort(nom, np.dstack([np.full((h, w, 3), 255.), np.clip(al, 0, 1) * 255]), None, 60)
trait('pinceau', 760, 170)
def anneau(nom, n):
    yy, xx = np.mgrid[0:n, 0:n] - (n - 1) / 2; r = np.hypot(xx, yy) / (n / 2); t = (np.arctan2(yy, xx) + 2.35) % (2 * np.pi) / (2 * np.pi)
    ep = .040 * (1 - .68 * t) + .006; pol = bruit(200, 1200, 7, 420, 3, .7); st = map_coordinates(pol, [np.clip((r - .8) / .2, 0, 1) * 198, t * 1190], order=1)
    s = ep - np.abs(r - .925 - .012 * np.sin(t * 9)); al = pas(-.003, .007, s + .010 * bruit(n, n, 14, 14, 2)) * (1 - pas(.0, .25, st + .7 * pas(.35, 1, t) - .35)) * pas(0, .012, t) * (1 - pas(.955, .985, t))
    sort(nom, np.dstack([np.full((n, n, 3), 255.), np.clip(al, 0, 1) * 255]), None, 60)
anneau('anneau', 420)
fond = Image.new('RGB', (1500, 1000), (17, 20, 42)); a, b = [Image.open(O / f'interface-titre{i}.webp') for i in (1, 2)]
fond.paste(a, (20, 20), a); fond.paste(b, (20 + a.width - 6, 20), b)
c = Image.open(O / 'interface-pinceau.webp').convert('RGBA'); fond.paste((150, 24, 28), (20, 420), c.split()[3]); an = Image.open(O / 'interface-anneau.webp').convert('RGBA'); fond.paste((233, 220, 195), (850, 420), an.split()[3])
import sys; fond.save(sys.argv[1]) if len(sys.argv) > 1 else None
