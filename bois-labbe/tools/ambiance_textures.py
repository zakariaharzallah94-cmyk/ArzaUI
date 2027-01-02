# Textures du ciel : lune (carte LRO/NASA, domaine public) et nuages (bruit périodique). venv/bin/python tools/ambiance_textures.py
import numpy as np, cv2, os
R = os.path.join(os.path.dirname(__file__), '..'); S = R + '/public/assets/tex/'
alb = cv2.imread(R + '/raw/ambiance/g/lroc_color_poles_4k.jpg')[:, :, 1].astype(np.float32) / 255
h = cv2.GaussianBlur(cv2.imread(R + '/raw/ambiance/g/ldem_16_uint.jpg')[:, :, 1].astype(np.float32) / 255, (0, 0), 1.6)

def lune(n=1024, roul=-38, lon0=14, lat0=-6):
    v, u = np.mgrid[0:n, 0:n].astype(np.float32); x = (u + .5) / n * 2 - 1; y = 1 - (v + .5) / n * 2; r2 = x * x + y * y
    z = np.sqrt(np.clip(1 - r2, 0, 1)); a = np.radians(roul); X = x * np.cos(a) - y * np.sin(a); Y = x * np.sin(a) + y * np.cos(a)
    b = np.radians(lat0); Y2 = Y * np.cos(b) + z * np.sin(b); Z2 = -Y * np.sin(b) + z * np.cos(b)
    lat = np.arcsin(np.clip(Y2, -1, 1)); lon = np.arctan2(X, Z2) + np.radians(lon0)
    H, W = alb.shape; mx = ((lon / (2 * np.pi) + .5) * W % W).astype(np.float32); my = np.clip((.5 - lat / np.pi) * H, 0, H - 1).astype(np.float32)
    s = lambda im: cv2.remap(im, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_WRAP)
    A, D = s(alb), cv2.GaussianBlur(s(h), (0, 0), .8)
    gx, gy = cv2.Sobel(D, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(D, cv2.CV_32F, 0, 1, ksize=3)
    rel = np.tanh((-gx * .55 - gy * .85) * 9) * .5          # relief éclairé d'en haut à gauche
    A = np.clip((A - .16) / (.72 - .16), 0, 1); A = .30 + .70 * A ** .85
    I = A * (1 + .75 * rel) * (.52 + .48 * np.clip(z, 0, 1) ** .55)
    I[r2 > 1] = I[(r2 > .97) & (r2 < 1)].mean()
    # léger grain de surface pour tenir de près
    g = np.random.default_rng(3).normal(0, 1, (n, n)).astype(np.float32); g = cv2.GaussianBlur(g, (0, 0), 1.1) - cv2.GaussianBlur(g, (0, 0), 4)
    I = np.clip(I * (1 + .05 * g), 0, 1); return I
L = lune(); cv2.imwrite(S + 'ambiance-lune.webp', np.dstack([L * 255] * 3).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])

n = 1024; rng = np.random.default_rng(11)
fy, fx = np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n, indexing='ij')
def bruit(pente, fmin, fmax, etire=1., ang=0.):
    a = np.radians(ang); u = fx * np.cos(a) + fy * np.sin(a); w = -fx * np.sin(a) + fy * np.cos(a); f = np.sqrt((u * etire) ** 2 + (w / etire) ** 2) + 1e-6
    k = f ** (-pente) * np.exp(-(fmin / f) ** 4) * np.exp(-(f / fmax) ** 2); s = np.fft.ifft2(np.fft.fft2(rng.normal(size=(n, n))) * k).real; return ((s - s.mean()) / s.std()).astype(np.float32)
wx, wy = bruit(2.6, 2, 14) * 12, bruit(2.6, 2, 14) * 12
yy, xx = np.mgrid[0:n, 0:n].astype(np.float32); w = lambda im: cv2.remap(np.tile(im, (3, 3)), xx + wx + n, yy + wy + n, cv2.INTER_LINEAR)
sig = lambda x: 1 / (1 + np.exp(-x))
b = w(bruit(2.15, 1.8, 420, 1.3, 25)); d = w(bruit(1.55, 7, 460, 1.25, 25)); trou = w(bruit(2.0, 3, 300, 1.2, 25))
dens = sig((b + d * .34 + .25 * trou - .38) * 2.6) * (.62 + .38 * sig(d * 1.5 + 1))   # R : nappe déchirée
voile = sig((w(bruit(2.0, 2, 300, 2.3, 25)) + .22 * d - .25) * 1.5)                    # G : voile haut étiré
bas = sig(bruit(1.7, 3, 260) * 1.1)                                    # B : bruit isotrope (brume, flaques)
cv2.imwrite(S + 'ambiance-nuages.webp', (np.dstack([bas, voile, dens]) * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82])
cv2.imwrite(R + '/raw/ambiance/apercu.jpg', np.hstack([cv2.resize(L, (600, 600)) * 255, cv2.resize(dens, (600, 600)) * 255, cv2.resize(voile, (600, 600)) * 255, cv2.resize(bas, (600, 600)) * 255]))
