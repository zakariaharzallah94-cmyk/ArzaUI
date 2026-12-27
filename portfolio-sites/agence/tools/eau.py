"""Matière de la mer, raccordable. python3 eau.py <dossier img> : eau.webp (R, V = pentes des vagues, B = hauteur), frange.webp (bord d'écume de la page), ecume.webp (R = dentelle d'écume, V = bulles, B = grandes taches)."""
import sys, cv2, numpy as np
N = 512; g = np.random.default_rng(23); out = sys.argv[1] + '/'
k = np.fft.fftfreq(N) * N; kx, kz = np.meshgrid(k, k); K = np.hypot(kx, kz); K[0, 0] = 1; w = np.array([.86, .5]); al = (kx * w[0] + kz * w[1]) / K
P = np.exp(-(3.2 / K) ** 2) / K ** 3.55 * (.22 + .78 * np.abs(al) ** 2.4) * np.exp(-(K / 120) ** 2); P[0, 0] = 0
F = np.sqrt(P) * (g.normal(size=(N, N)) + 1j * g.normal(size=(N, N))); h = np.fft.ifft2(F).real; Fx = np.fft.fft2(h)
# crêtes pincées : chaque point glisse vers la crête (vagues de Gerstner)
dx, dz = (np.fft.ifft2(1j * q / K * Fx).real for q in (kx, kz)); s = 1 / h.std(); L = N * .0105 * 1.25; X, Z = np.meshgrid(np.arange(N), np.arange(N)); h2 = h * s
mp = lambda a, x, y: cv2.remap(cv2.copyMakeBorder(a.astype(np.float32), 32, 32, 32, 32, cv2.BORDER_WRAP), (x % N + 32).astype(np.float32), (y % N + 32).astype(np.float32), cv2.INTER_CUBIC)
hp = mp(h2, X + dx * s * L, Z + dz * s * L) * -1; Hf = np.fft.fft2(hp); px, pz = (np.fft.ifft2(1j * q * 2 * np.pi / N * Hf).real for q in (kx, kz)); e = np.percentile(np.hypot(px, pz), 99.5); print('pente', e)
u8 = lambda a: np.clip(a * 255, 0, 255).astype(np.uint8); cv2.imwrite(out + 'eau.webp', np.dstack([u8(hp / 6 + .5), u8(pz / e * .5 + .5), u8(px / e * .5 + .5)]), [cv2.IMWRITE_WEBP_QUALITY, 88])
def bruit(f, s, o=4):
    r = np.random.default_rng(s); a = np.zeros((N, N)); 
    for i in range(o): n = f * 2 ** i; q = r.random((n, n), np.float32); q = np.tile(q, (3, 3)); q = cv2.resize(q, (3 * N, 3 * N), interpolation=cv2.INTER_CUBIC)[N:2 * N, N:2 * N]; a += (q - .5) * .55 ** i
    return a / a.std()
def cellules(n, s, wx, wz):          # distances aux deux graines les plus proches, raccordables
    r = np.random.default_rng(s); c = N / n; jx, jz = r.random((n, n)) * .9 + .05, r.random((n, n)) * .9 + .05; x, z = (X + wx) % N / c, (Z + wz) % N / c; ix, iz = np.floor(x).astype(int), np.floor(z).astype(int); d1 = np.full((N, N), 9.); d2 = d1.copy(); t = np.zeros((N, N)); ox, oz = t.copy(), t.copy(); alea = r.random((n, n))
    for a in (-2, -1, 0, 1, 2):
        for b in (-2, -1, 0, 1, 2): i, j = (ix + a) % n, (iz + b) % n; ex, ez = x - ix - a - jx[j, i], z - iz - b - jz[j, i]; d = np.hypot(ex, ez); p = d < d1; ox, oz = np.where(p, ex, ox), np.where(p, ez, oz); t = np.where(p, alea[j, i], t); d2 = np.where(p, d1, np.minimum(d2, d)); d1 = np.where(p, d, d1)
    cellules.o = ox, oz; return d1, d2, t
wx, wz = bruit(4, 1) * 11, bruit(4, 2) * 11; fx, fz = bruit(14, 3) * 3.2, bruit(14, 4) * 3.2; de = np.zeros((N, N))
for n, p, l in ((9, 1., .20), (19, .85, .24), (40, .62, .30), (84, .42, .34)): a, b, _ = cellules(n, n, wx + fx, wz + fz); de = np.maximum(de, p * np.clip(1 - (b - a) / l, 0, 1) ** 1.35 * np.clip(.75 + .32 * bruit(8, n + 50), .15, 1.25))
de = de * .82 + .18 * np.clip(.5 + bruit(48, 9) * .22, 0, 1); de = np.argsort(np.argsort(de.ravel())).reshape(N, N) / N / N      # répartition égale : un seuil = une surface couverte
bu = np.zeros((N, N))
for n, p in ((13, 1.), (27, .8), (56, .6)):
    a, _, t = cellules(n, n + 5, fx * .12, fz * .12); R = .05 + .17 * t ** 2; m = t > .52; ox, oz = cellules.o; cote = (ox + oz) / (a + 1e-3) * .7071; an = np.exp(-((a - R) / (.012 + .16 * R)) ** 2) * (.30 + .55 * np.clip(cote, 0, 1) ** 1.5 + .22 * np.clip(-cote, 0, 1)) + np.exp(-(np.hypot(ox + R * .42, oz + R * .42) / (.20 * R + .012)) ** 2) + (a < R) * .10; bu = np.maximum(bu, an * p * m)
cv2.imwrite(out + 'ecume.webp', np.dstack([u8(.5 + bruit(3, 21, 5) * .20), u8(bu), u8(de)]), [cv2.IMWRITE_WEBP_QUALITY, 86])
de2 = np.tile(de, (1, 2)); yy = np.linspace(0, 1, 200)[:, None]; q = np.maximum(de2[120:320], np.roll(cv2.resize(de, (N, 256), interpolation=cv2.INTER_AREA), 90, 1)[20:220][:, np.arange(2 * N) % N] * .92); gt = np.tile(bruit(3, 21, 5) * .10, (1, 2))[100:300]
cv = np.clip((yy - .10) * 1.42 + gt * (1 - yy) * 1.3, 0, 1.3); al = np.clip((q - (1 - cv)) / .20, 0, 1) * np.clip(cv / .10, 0, 1); al = np.maximum(al, np.clip((yy - .86) / .10, 0, 1)); im = np.dstack([np.full_like(al, 1.)] * 3 + [al]); cv2.imwrite(out + 'frange.webp', u8(im), [cv2.IMWRITE_WEBP_QUALITY, 84])
