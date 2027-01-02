# Textures procédurales des façades (aucune photo copiée). Bandes de N couches 512² :
#   batiments-couleur.webp : RGB multiplicatif (0,5 = neutre) ; batiments-relief.webp : hauteur en gris
#   batiments-motifs.webp  : atlas 1024² (chiffres, grille, meubles, rideaux) ; batiments-lierre.webp : feuilles (alpha)
import numpy as np, cv2, math, sys, glob
from PIL import Image, ImageDraw, ImageFont
N = 512; OUT = '/home/user/ArzaUI/bois-labbe/public/assets/tex/'
rng = np.random.default_rng(94)
f1 = np.fft.fftfreq(N) * N; FX, FY = np.meshgrid(f1, f1)
def bruit(f0, pente=2., ax=1., ay=1.):
    """bruit raccordable, spectre en 1/f^pente au-dessus de la fréquence f0 (cycles par tuile)"""
    q = np.hypot(FX * ax, FY * ay); a = np.where(q > 0, 1 / (1 + (q / f0) ** pente), 0); a[0, 0] = 0
    s = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * a).real; return s / s.std()
def bande(f0, l=.35):
    q = np.hypot(FX, FY); a = np.exp(-((np.log(q + 1e-6) - math.log(f0)) / l) ** 2); a[0, 0] = 0
    s = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * a).real; return s / s.std()
def liss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
Y, X = np.mgrid[0:N, 0:N] / N; V = 1 - Y - 1 / N
C, Hh = [], []
def couche(nom, rgb, h):
    if rgb.ndim == 2: rgb = np.repeat(rgb[..., None], 3, 2)
    C.append(np.clip(rgb, 0, 1)); Hh.append(np.clip(h, 0, 1)); print(len(C) - 1, nom, 'moy', rgb.mean().round(3), 'h', h.mean().round(2), h.std().round(3))
def teinte(m, chaud=.012): g = bruit(3); return np.stack([m * (1 + chaud * g), m, m * (1 - chaud * g)], -1)
def joints(nx, ny, decal=0):
    ry = np.floor(V * ny); u = (X * nx + (ry % 2) * decal) % 1; v = (V * ny) % 1; du = np.minimum(u, 1 - u) / nx; dv = np.minimum(v, 1 - v) / ny
    return np.minimum(du, dv) * N, (np.floor(X * nx + (ry % 2) * decal) % nx).astype(int), ry.astype(int), u, v

# 0 béton préfabriqué lissé (4 m)
g = bruit(4, 2.2); fin = bruit(60, 1.2); st = bruit(40, 1.6, 1, .06); bul = liss(2.6, 3.3, bande(110)); trou = liss(3.1, 3.9, bande(60))
couche('beton', teinte(.5 + .035 * g + .022 * fin + .02 * st - .16 * bul - .12 * trou), .5 + .05 * fin + .02 * g - .35 * bul - .3 * trou)
# 1 béton strié gravillonné (2 m)
k = 46; ph = X * k + .05 * bruit(3, 2.5, 1, .3); can = np.abs(((ph % 1) - .5) * 2); gr = bande(150, .3); g = bruit(5)
couche('beton strie', teinte(.5 + .035 * g + .05 * (can - .5) + .035 * gr), .35 + .3 * liss(.15, .75, can) + .07 * gr)
# 2 plaques de vêture claires (2,94 m) : 4 colonnes x 9 rangs
d, ci, cj, u, v = joints(4, 9); t = rng.normal(0, 1, (9, 4))[cj, ci]; j = 1 - liss(.7, 1.9, d); sal = liss(.75, 1, v)
m = (.5 + .018 * t + .014 * bruit(5) + .012 * bruit(70, 1.2) - .03 * sal * np.clip(bruit(20), 0, 2)) * (1 - .42 * j)
couche('plaques', teinte(m, .008), .62 - .42 * j + .015 * bruit(90, 1.2) + .02 * t)
# 3 ardoises (1,2 m) : 6 colonnes x 10 rangs décalés
d, ci, cj, u, v = joints(6, 10, .5); t = rng.normal(0, 1, (10, 6))[cj, ci]; j = 1 - liss(.4, 2., d)
m = (.5 + .07 * t + .03 * bruit(40, 1.4, 1, .4) + .03 * bruit(5)) * (1 - .55 * j) * (1 - .25 * liss(.82, 1, v))
couche('ardoise', np.stack([m * .97, m, m * 1.05], -1), .25 + .45 * (1 - v) - .22 * j + .03 * t + .02 * bruit(60, 1.2))
# 4 brique orangée à losanges (2,94 m) : 13 briques x 45 assises ; 5 brique rouge (1,3 m)
def brique(nx, ny, noire, var=.06):
    ny2 = ny + ny % 2; d, ci, cj, u, v = joints(nx, ny, .5); t = np.clip(rng.normal(0, 1, (ny, nx)), -1.6, 1.6)[cj, ci]; j = 1 - liss(.5, 1.7, d)
    n = noire(cj, X * nx + (cj % 2) * .5, ci)[..., None]; m = .5 + var * t + .03 * bruit(80, 1.1) + .02 * bruit(4)
    r = np.stack([m, m * (1 + .05 * t), m * (1 + .08 * t)], -1); sombre = np.stack([.13 + .02 * t, .19 + .02 * t, .27 + .02 * t], -1); r = r * (1 - n) + sombre * n
    mor = np.stack([.42 + .02 * t, .6 + .02 * t, .74 + .02 * t], -1); r = r * (1 - j[..., None]) + mor * j[..., None]
    return r, .6 - .42 * j + .05 * bruit(90, 1.2) * (1 - j) + .02 * t
sem = rng.random((45, 13)) < .09
def noire(cj, x, ci):
    n = np.zeros((N, N)); n[(cj == 17) | (cj == 31)] = 1
    for c0 in (3.25, 9.75):
        dy = np.abs(cj - 24); L = np.abs(((np.floor(x) + .5) - (cj % 2) * .5 - c0 + 6.5) % 13 - 6.5)
        n[(dy <= 3) & (L <= (3.4 - dy) * .62) & ~((dy <= 1) & (L < .4 + (1 - dy) * .5))] = 1
    n[((cj < 16) | (cj > 32)) & sem[cj % 45, ci % 13]] = 1; return n
couche('brique losanges', *brique(13, 45, noire))
couche('brique rouge', *brique(6, 20, lambda a, b, c: np.zeros((N, N)), .09))
# 6 bardage métallique à lames horizontales (2,4 m : 8 lames)
k = 8; v = (V * k) % 1; j = np.exp(-((v - .03) / .025) ** 2); jv = np.exp(-(np.minimum(X, 1 - X) * N / 1.3) ** 2)
m = .5 + .018 * bruit(4) + .016 * bruit(30, 1.5, 1, .05) + .012 * rng.normal(0, 1, k)[np.floor(V * k).astype(int) % k]; m = m * (1 - .45 * j) * (1 - .2 * jv) + .05 * np.exp(-((v - .09) / .03) ** 2)
couche('bardage', teinte(m, .006), .5 + .25 * v - .4 * j - .15 * jv)
# 7 enduit fin (2 m)
couche('enduit', teinte(.5 + .028 * bruit(4) + .022 * bruit(100, 1.1) + .015 * bruit(40, 1.6, 1, .08), .01), .5 + .12 * bande(120, .5) + .03 * bruit(8))
# 8 tuiles japonaises (1,2 m : 4 ondes x 4 rangs)
nx, ny = 4, 4; ry = np.floor(V * ny).astype(int) % ny; v = (V * ny) % 1; u = (X * nx) % 1; t = rng.normal(0, 1, (ny, nx))[ry, np.floor(X * nx).astype(int)]
bosse = np.where(u < .32, np.sqrt(np.clip(1 - ((u - .16) / .16) ** 2, 0, 1)), .0); creux = .18 * ((u - .66) / .34) ** 2 * (u > .32); lig = 1 - liss(0, .045, v)
h = .18 + .4 * bosse + creux + .22 * (1 - v) * (v > .02); m = .5 + .05 * t + .04 * bruit(30, 1.3) - .06 * (bosse == 0); m = m * (1 - .6 * lig) * (1 - .35 * np.exp(-((u - .335) / .02) ** 2))
couche('tuile', np.stack([m * .98, m, m * 1.04], -1), h - .15 * lig)
# 9 lames verticales bois / métal ocre (1,2 m : 12 lames)
k = 12; u = (X * k) % 1; j = 1 - liss(.03, .13, np.minimum(u, 1 - u)); t = rng.normal(0, 1, k)[np.floor(X * k).astype(int)]
m = (.5 + .05 * t + .05 * bruit(50, 1.5, 1, .07)) * (1 - .7 * j); couche('lames', teinte(m, .02), .6 - .5 * j + .02 * bruit(60, 1.4, 1, .07))
# 10 métal / PVC peint (1 m)
couche('peint', teinte(.5 + .012 * bruit(3) + .01 * bruit(90, 1.2) - .05 * liss(2.4, 3.2, bruit(50, 1.4, .3, 1)), .01), .5 + .03 * bruit(60, 1.4))
# 11 toiture : étanchéité gravillonnée (4 m), flaques et mousse
g = bruit(3); gr = bande(170, .35); fl = liss(.5, 1.4, g); lz = np.exp(-(np.minimum((X * 4) % 1, 1 - (X * 4) % 1) * N / 4 / 1.4) ** 2)
m = .5 + .07 * gr + .04 * bruit(20) - .17 * fl - .12 * lz; couche('toit', np.stack([m, m * (1 + .05 * fl), m * (1 - .04 * fl)], -1), .45 + .12 * gr * (1 - .7 * fl) - .12 * fl)
Image.fromarray((np.vstack(C) * 255).round().astype(np.uint8)).save(OUT + 'batiments-couleur.webp', quality=86, method=6)
Image.fromarray((np.vstack(Hh) * 255).round().astype(np.uint8)).save(OUT + 'batiments-relief.webp', quality=84, method=6)

# ---- atlas de motifs 1024² (R : masque, V : clarté)
S = 4; A = Image.new('RGB', (1024 * S, 1024 * S), (0, 0, 0)); d = ImageDraw.Draw(A)
pol = next((p for p in sorted(glob.glob('/usr/share/fonts/**/*.ttf', recursive=True)) if 'Bold' in p and 'Italic' not in p and 'Oblique' not in p and any(k in p for k in ('DejaVuSans', 'Liberation', 'Lato'))), None); print('police', pol)
F = ImageFont.truetype(pol, 100 * S) if pol else ImageFont.load_default(100 * S)
px = lambda v: int(v * S)
for i, c in enumerate('0123456789'):  # chiffres : cases 96x128, ligne 0
    b = d.textbbox((0, 0), c, font=F); w, h = b[2] - b[0], b[3] - b[1]; d.text((px(i * 96 + 48) - w / 2 - b[0], px(64) - h / 2 - b[1]), c, font=F, fill=(255, 255, 255))
def ligne(pts, e): d.line([(px(x), px(y)) for x, y in pts], fill=(255, 255, 255), width=px(e), joint='curve')
r2 = np.random.default_rng(5)
for s in (0, 1):  # grille ornementale (x 0..128, y 128..384) : rinceaux végétaux originaux
    for sg in (-1, 1):
        x0 = 64; y0 = 134 + s * 124
        for a0, R0, cx, cy in ((0, 34, 30, 38), (1.2, 24, 36, 88), (2.4, 15, 14, 64)):
            P = []
            for t in np.linspace(0, 4.6, 40): r = R0 * (1 - t / 6.2); P.append((x0 + sg * (cx + r * math.cos(t + a0) * .8), y0 + cy + r * math.sin(t + a0) * (1 if s else -1) * .9))
            ligne(P, 6.5)
        ligne([(x0 + sg * 2, y0), (x0 + sg * 26, y0 + 30), (x0 + sg * 8, y0 + 62), (x0 + sg * 40, y0 + 96), (x0 + sg * 4, y0 + 122)], 7)
        for q in range(5): X0 = x0 + sg * (12 + 38 * r2.random()); Y0 = y0 + 12 + 100 * r2.random(); R1 = 6 + 4 * r2.random(); d.ellipse([px(X0 - R1), px(Y0 - R1 * 1.5), px(X0 + R1), px(Y0 + R1 * 1.5)], fill=(255, 255, 255))
d.rectangle([px(0), px(128), px(128), px(384)], outline=(255, 255, 255), width=px(5))
# meubles en silhouette : 7 cases 128x256 (x 128..1024, y 128..384), sol en bas
def rec(i, x0, y0, x1, y1, v=60): d.rectangle([px(128 + i * 128 + x0), px(384 - y1), px(128 + i * 128 + x1), px(384 - y0)], fill=(255, v, 0))
def ell(i, x, y, a, b, v=60): d.ellipse([px(128 + i * 128 + x - a), px(384 - y - b), px(128 + i * 128 + x + a), px(384 - y + b)], fill=(255, v, 0))
rec(0, 8, 0, 62, 205, 55); [rec(0, 12, 14 + 38 * k, 58, 44 + 38 * k, 95) for k in range(5)]; [rec(0, 14 + 7 * q, 14 + 38 * k, 19 + 7 * q, 36 + 38 * k, int(40 + 150 * r2.random())) for k in range(5) for q in range(6)]; rec(0, 74, 0, 122, 62, 45)
ell(1, 66, 52, 54, 26, 70); rec(1, 12, 0, 120, 44, 60); ell(1, 20, 50, 12, 22, 80); ell(1, 112, 50, 12, 22, 80); rec(1, 40, 130, 100, 176, 150); rec(1, 44, 134, 96, 172, 90)
rec(2, 60, 4, 64, 168, 40); d.polygon([(px(384 + 38), px(384 - 160)), (px(384 + 86), px(384 - 160)), (px(384 + 76), px(384 - 200)), (px(384 + 48), px(384 - 200))], fill=(255, 250, 0)); rec(2, 46, 0, 78, 5, 40); rec(2, 86, 0, 126, 70, 55)
rec(3, 0, 0, 128, 92, 75); rec(3, 0, 92, 128, 98, 160); rec(3, 0, 150, 84, 212, 85); [rec(3, 2 + 28 * k, 152, 26 + 28 * k, 210, 110) for k in range(3)]; rec(3, 96, 98, 118, 128, 40); ell(3, 60, 106, 8, 9, 150)
for k in range(26): a = r2.random() * 6.28; r = 20 + 34 * r2.random(); ell(4, 62 + r * math.cos(a) * .9, 120 + r * math.sin(a) * 1.3, 9, 13, int(40 + 50 * r2.random()))
rec(4, 58, 40, 66, 120, 35); rec(4, 42, 0, 84, 44, 80)
rec(5, 8, 0, 120, 210, 58); rec(5, 12, 6, 62, 204, 82); rec(5, 66, 6, 116, 204, 78); rec(5, 56, 96, 60, 116, 170); rec(5, 68, 96, 72, 116, 170)
rec(6, 6, 58, 122, 66, 50); rec(6, 12, 0, 18, 58, 45); rec(6, 110, 0, 116, 58, 45); rec(6, 30, 66, 92, 104, 35); rec(6, 34, 70, 88, 100, 210); rec(6, 56, 0, 80, 48, 60)
# rideaux : 4 cases 256² (y 384..640) ; R opacité, V clarté
a = np.array(A.resize((1024, 1024), Image.LANCZOS)).astype(np.float32); yy, xx = np.mgrid[0:256, 0:256] / 256.
def onde(k, g): r = np.random.default_rng(g); s = sum(r.uniform(.3, 1) * np.sin(2 * np.pi * (f * xx + r.random()) + .5 * yy * r.uniform(-1, 1)) for f in range(k, k + 6)); return s / np.abs(s).max()
p = onde(9, 1); a[384:640, 0:256, 0] = 215 + 25 * p; a[384:640, 0:256, 1] = 165 + 75 * p
p = onde(13, 2); den = (np.sin(xx * 2 * np.pi * 32) * np.sin(yy * 2 * np.pi * 32) > .1) * 1.; fl = (np.hypot((xx * 4) % 1 - .5, (yy * 4) % 1 - .5) < .3) * 1.; a[384:640, 256:512, 0] = 90 + 40 * den + 70 * fl + 20 * p; a[384:640, 256:512, 1] = 215 + 25 * p
p = onde(7, 3); a[384:640, 512:768, 0] = 250; a[384:640, 512:768, 1] = 120 + 85 * p
l = (yy * 24) % 1; a[384:640, 768:1024, 0] = 255 * (l < .72); a[384:640, 768:1024, 1] = 190 - 70 * l
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(OUT + 'batiments-motifs.webp', quality=90, method=6)

# ---- lierre noir : quatre grappes de feuilles 512² (couleur + alpha)
I = Image.new('RGBA', (1024, 1024), (10, 12, 12, 0)); d = ImageDraw.Draw(I); r = np.random.default_rng(12)
def feuille(cx, cy, t, a, c):
    P = [(0, -1), (.28, -.45), (.95, -.35), (.5, .1), (.72, .75), (.12, .5), (0, .95), (-.12, .5), (-.72, .75), (-.5, .1), (-.95, -.35), (-.28, -.45)]; ca, sa = math.cos(a), math.sin(a)
    d.polygon([(cx + t * (x * ca - y * sa), cy + t * (x * sa + y * ca)) for x, y in P], fill=c + (255,)); d.line([(cx + t * .8 * sa, cy - t * .8 * ca), (cx - t * .85 * sa, cy + t * .85 * ca)], fill=tuple(int(v * 1.7 + 8) for v in c) + (255,), width=2)
for gx in (0, 1):
    for gy in (0, 1):
        for k in range(120 if gy == 0 else 60):
            u, v = r.random(), r.random()
            if math.hypot(u - .5, v - .5) > .43: continue
            g = r.uniform(.55, 1.35); c = (int(58 * g), int(20 * g), int(20 * g)) if r.random() < .1 else (int(24 * g), int(36 * g), int(28 * g)); feuille(gx * 512 + 30 + u * 452, gy * 512 + 30 + v * 452, r.uniform(20, 40), r.uniform(-.9, .9) + math.pi, c)
I.resize((512, 512), Image.LANCZOS).save(OUT + 'batiments-lierre.webp', quality=88, method=6)
if len(sys.argv) > 1:  # planche de contrôle
    T = [np.hstack([cv2.resize((c * 255).astype(np.uint8), (300, 300)), cv2.resize(np.repeat((h * 255).astype(np.uint8)[..., None], 3, 2), (300, 300))]) for c, h in zip(C, Hh)]
    Image.fromarray(np.vstack([np.hstack(T[k:k + 3]) for k in range(0, 12, 3)])).save(sys.argv[1] + 'tex.jpg')
    f = Image.new('RGB', (1024, 1152), (90, 90, 90)); f.paste(Image.open(OUT + 'batiments-motifs.webp').convert('RGB').crop((0, 0, 1024, 640)), (0, 0)); L = Image.open(OUT + 'batiments-lierre.webp'); f.paste(L, (0, 640), L); f.save(sys.argv[1] + 'motifs.jpg')
