#!/usr/bin/env python3
"""comp.py <rendus> <sortie> [--images a-b,c] [--procs n] : halo, traînées des feux, raccords, grain, titres → JPEG 1080×1920"""
import sys, os, numpy as np, cv2
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
from sequence import *
cv2.setNumThreads(1); W, H = 1080, 1920; SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
opt = lambda n, d: sys.argv[sys.argv.index('--' + n) + 1] if '--' + n in sys.argv else d
FIN = dict(PLANS); lis = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
G = dict(ouverture=(1.08, 1.06, 1), capot=(.80, 1.12, 1), roue=(.70, 1.12, 1), flanc=(.88, 1.10, 1), tunnel=(1.02, 1.05, 1), cote=(1.02, 1.04, 1.10), desert=(1.0, 1.06, 1.06), neige=(1.06, 1.05, 1.0), nuit=(1.12, 1.03, 1.05), final=(1.08, 1.04, 1))
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32); RR = np.sqrt(((XX - W / 2) / (W * .62)) ** 2 + ((YY - H / 2) / (H * .62)) ** 2); VIG = (1 - .30 * np.clip(RR - .35, 0, 1) ** 1.6)[..., None]


def lit(n, f):
    f = max(0, min(FIN[n] - 1, f)); im = cv2.imread(f'{SRC}/{n}/{f:04d}.png', -1)
    if im is None: raise SystemExit(f'manque {n} {f}')
    im = cv2.resize(im[..., :3].astype(np.float32) / 65535, (W, H), interpolation=cv2.INTER_CUBIC).clip(0, 1) ** 2.2
    q = f'{SRC}/../masque/{n}/{f:04d}.png'; m = cv2.imread(q, -1) if os.path.exists(q) else None  # peinture : noir mat même en plein soleil
    if m is not None:
        m = cv2.GaussianBlur(cv2.resize(m[..., 1].astype(np.float32) / 65535, (W, H), interpolation=cv2.INTER_LINEAR), (0, 0), 1.6)[..., None]; g = im.mean(2, keepdims=True)
        rouge = np.clip((im[..., 2:] - 2.2 * im[..., 1:2]) * 6, 0, 1); p = (g + (im - g) * .55) * (.30 + .10 * np.clip(g / .5, 0, 1)); im = im + (p - im) * m * (1 - rouge)
    return im


def halo(L):
    """lueur douce sur les lumières, traînée horizontale rouge sur les feux"""
    p = cv2.resize(L, (W // 2, H // 2), interpolation=cv2.INTER_AREA); m = p.max(2); red = np.clip((p[..., 2] - 3.2 * np.maximum(p[..., 0], p[..., 1]) - .06) * 2.6, 0, 1); zr = np.clip(cv2.GaussianBlur(red, (0, 0), 7) * 3.2, 0, 1); br = np.clip((m - .55) / .4, 0, 1)
    neutre = (p * (br * (1 - zr))[..., None]); feu = br * zr * np.clip((p.mean(2) - .34) * 5, .12, 1); B = np.zeros_like(p)
    for s, k in ((4, .10), (14, .08), (45, .06), (110, .035)): B += k * cv2.GaussianBlur(neutre, (0, 0), s) + (2.6 * k * cv2.GaussianBlur(feu, (0, 0), s))[..., None] * np.float32((.006, .022, 1))
    t = cv2.GaussianBlur(feu, (0, 0), sigmaX=95, sigmaY=1.3) * 1.5 + cv2.GaussianBlur(feu, (0, 0), sigmaX=30, sigmaY=2.2) * .45; B += t[..., None] * np.float32((.008, .028, 1))
    up = lambda x: cv2.resize(x, (W, H), interpolation=cv2.INTER_LINEAR); zz = up(zr * br)[..., None]; L = L * (1 - zz * np.float32((.86, .74, 0))); return L + up(B)


def flou_dir(L, dx, dy):
    k = int(max(abs(dx), abs(dy)))
    if k < 3: return L
    K = np.zeros((k | 1, k | 1), np.float32); c = k // 2; cv2.line(K, (int(c - dx / 2), int(c - dy / 2)), (int(c + dx / 2), int(c + dy / 2)), 1, 1); K *= np.hanning(k | 1 + 2)[:k | 1][:, None] if abs(dy) > abs(dx) else np.hanning(k | 1 + 2)[:k | 1][None]; return cv2.filter2D(L, -1, K / max(K.sum(), 1e-6), borderType=cv2.BORDER_REFLECT)


def zoom(L, z, cx=W / 2, cy=H / 2): return cv2.warpAffine(L, np.float32([[z, 0, cx * (1 - z)], [0, z, cy * (1 - z)]]), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


F1 = ImageFont.truetype('/usr/share/fonts/truetype/montserrat/Montserrat-Light.ttf', 104); F2 = ImageFont.truetype('/usr/share/fonts/truetype/montserrat/Montserrat-Light.ttf', 46)
def ligne(txt, F, esp, y, i, pas, dur):
    l = [F.getlength(c) for c in txt]; x = (W - sum(l) - esp * (len(txt) - 1)) / 2; A = np.zeros((H, W), np.float32); R = np.zeros((H, W), np.float32)
    for k, c in enumerate(txt):
        a = lis(i, k * pas, k * pas + dur)
        if a > 0 and c != ' ':
            im = Image.new('L', (W, H)); ImageDraw.Draw(im).text((x, y), c, font=F, fill=255, anchor='ls'); g = np.asarray(im, np.float32) / 255; A = np.maximum(A, g * a); R = np.maximum(R, g * a * (1 - lis(i, k * pas + dur * .4, k * pas + dur * 2.2)))
        x += l[k] + esp
    return A, R


def image(i):
    s = f'{OUT}/{i:04d}.jpg'
    if os.path.exists(s) and '--refaire' not in sys.argv: return
    n, f = SEQ[i]; k = FIN[n]; L = lit(n, f); e, c, sat = G[n]; r = k - 1 - f; j = i - DEB[n]
    if n == 'nuit':  # traînées rose pâle ramenées au rouge
        v = L[..., :2].max(2); m = np.clip((L[..., 2] - 1.3 * v - .06) * 5, 0, 1); m = cv2.GaussianBlur(m, (0, 0), 1.2)[..., None]; L = L * (1 - m * np.float32((.80, .84, 0)))
    if n == 'final':  # reflet des feux au sol lissé (bruit)
        m = np.clip((YY - 1560) / 90, 0, 1)[..., None]; L = L * (1 - m) + cv2.GaussianBlur(L, (0, 0), sigmaX=9, sigmaY=14) * m
    if n == 'desert':  # points sombres du nuage de sable dans le ciel
        d = cv2.merge([cv2.medianBlur((c_ ** .4545 * 255).astype(np.uint8), 15) for c_ in cv2.split(L)]).astype(np.float32); d = (cv2.GaussianBlur(d, (0, 0), 3) / 255) ** 2.2; q = np.clip((d[..., 0] - 1.25 * d[..., 2]) * 30, 0, 1); q = cv2.erode(q, np.ones((25, 25))); q = cv2.GaussianBlur(q, (0, 0), 6)[..., None]; L = L * (1 - q) + d * q
    if n == 'desert' and f < 5: L = L * (f + 1) / 6 + lit('cote', 89) * (5 - f) / 6
    if n == 'desert' and r < 6: L = flou_dir(L, (6 - r) * 70, 0)
    if n == 'neige' and f < 6: L = flou_dir(L, (6 - f) * 70, 0); L = L * (f + 1.5) / 7 + flou_dir(lit('desert', 81), 420, 0) * (5.5 - f) / 7 if f < 3 else L
    if n == 'neige' and r < 7: a = lis(7 - r, 0, 8); L = L * (1 - a) + lit('nuit', 0) * a * 1.0
    if n == 'nuit' and r < 5: L = zoom(L, 1 + .02 * (5 - r) ** 1.6, cy=H * .5)
    if n == 'final' and f < 14: q = lit('nuit', 83); q = zoom(q, 1.26, cy=H * .5); m = np.clip((q[..., 2] - q[..., 1] - .12) * 4, 0, 1)[..., None]; L = L + q * m * (1 - lis(f, 0, 14)) ** 1.5 * np.float32((.3, .2, 1))
    if (n, f) == ('final', TENUE): t = i - SEQ.index((n, f)); L = zoom(L, 1 - .0006 * t, cy=1050) * (1 + .10 * np.sin(t / NT * 2 * np.pi - .6))
    if n == 'ouverture' and f >= 45:  # reflet au sol lissé (bruit), lumière au bout du tunnel
        m = np.clip((YY - 1262) / 40, 0, 1)[..., None]; L = L * (1 - m) + cv2.GaussianBlur(L, (0, 0), sigmaX=6, sigmaY=8) * m
        d = np.exp(-(((XX - 961) / 40) ** 2 + ((YY - 1068) / 30) ** 2) ** 1.2) + .35 * np.exp(-(((XX - 961) / 130) ** 2 + ((YY - 1068) / 90) ** 2)); L = L + (d * 1.1 * lis(f, 51, 57))[..., None] * np.float32((.95, .97, 1))
    L = halo(L * e)
    if n == 'cote' and f < 10: a = 1 - lis(f, -1, 10); L = L * (1 + 2.2 * a) + a ** 1.6 * np.float32((.80, .92, 1.05))
    if n == 'tunnel' and r < 11: a = lis(11 - r, 0, 11); L = L * (1 + 3 * a) + a ** 2 * 1.2
    if n in ('capot', 'roue', 'flanc', 'tunnel') and f < 3: L = L * (1 + (.9, .4, .15)[f])
    if n == 'ouverture':
        from math import exp
        for t0 in (16, 21, 26, 31, 35, 39, 42, 45, 47, 49, 51):
            if f >= t0: L = L * (1 + .10 * exp(-(f - t0) / 1.3))
    if n == 'final' and i >= TITRE:
        ex = 1 - lis(i, NOIR - 2, NOIR + 4); A, R = ligne('NOCTÈRE', F1, 44, 690, i - TITRE, 3.2, 12); A2, _ = ligne('La nuit avance.', F2, 6, 800, i - SLOGAN, .5, 14); T = (A + .92 * A2) * ex; R = R * ex
        L = L * (1 - T[..., None] * .9) + T[..., None] * np.float32((.90, .92, .95)) * (1 - .9 * R[..., None] * np.float32((1, 1, .1))) ; g = cv2.GaussianBlur(R, (0, 0), 26) * 1.3 + cv2.GaussianBlur(A * ex, (0, 0), 20) * .10; L = L + g[..., None] * np.float32((.02, .04, 1))
    L = L * VIG; x = np.where(L < .8, L, .8 + .2 * (1 - np.exp(-(L - .8) / .2))).clip(0, 1) ** (1 / 2.2)
    x = x + (c - 1) * 2 * (x - .5) * x * (1 - x) * 4; g = x.mean(2, keepdims=True); x = g + (x - g) * sat; ne = x - cv2.GaussianBlur(x, (0, 0), 1.6); x = x + .55 * ne
    rg = np.random.default_rng(i); gr = rg.normal(0, 1, (H // 2, W // 2)).astype(np.float32); gr = cv2.resize(gr, (W, H), interpolation=cv2.INTER_CUBIC) * .6 + rg.normal(0, .55, (H, W)).astype(np.float32); x = x + (gr * (.0085 + .012 * (1 - abs(2 * x.mean(2) - .7)).clip(0, 1) * (x.mean(2) > .015)))[..., None]
    cv2.imwrite(s, (x.clip(0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 97])


if __name__ == '__main__':
    L = []
    for b in opt('images', f'0-{N - 1}').split(','): a = b.split('-'); L += range(int(a[0]), int(a[-1]) + 1)
    if '--pret' in sys.argv: L = [i for i in L if os.path.exists(f'{SRC}/{SEQ[i][0]}/{SEQ[i][1]:04d}.png')]
    with Pool(int(opt('procs', '4'))) as p: list(p.imap_unordered(image, L))
    print(len(L), 'images', N, 'au total')
