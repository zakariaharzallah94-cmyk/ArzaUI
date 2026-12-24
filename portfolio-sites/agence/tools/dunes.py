"""Paysage gravé du pied de page : vraies dunes 3D, lumière rasante, hachures qui suivent le relief. python3 dunes.py <sortie.webp> <chemin.json>"""
import sys, os, cv2, json, numpy as np
f32 = np.float32; E = float(os.environ.get('ECH', 1)); W, H = int(2600 * E), int(1080 * E); rng = np.random.default_rng(11)
G = 3000; X0, X1, Z0, Z1 = -60., 60., 0., 120.; gx, gz = np.meshgrid(np.linspace(X0, X1, G, dtype=f32), np.linspace(Z0, Z1, G, dtype=f32))
def bruit(x, z, s):
    n = np.random.default_rng(s).random((256, 256), f32); n = cv2.copyMakeBorder(n, 2, 2, 2, 2, cv2.BORDER_WRAP); return cv2.remap(n, (x % 256 + 2).astype(f32), (z % 256 + 2).astype(f32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
def dune(zc, haut, av, ar):  # crête sinueuse zc(x), pente douce devant, raide derrière
    d = gz - zc; u = np.where(d < 0, -d / av, d / ar); return haut * np.exp(-(np.sqrt(u * u + .012) - .11) * 1.05) * np.where(np.abs(u) < 4, 1, 1)
b1 = bruit(gx * .035, gx * 0 + 3, 1) - .5; b2 = bruit(gx * .05, gx * 0 + 9, 2) - .5
h = np.zeros_like(gx)
zc1 = 14.5 + 3.4 * np.sin(gx * .11 + .6) + b1 * 5
h = np.maximum(h, dune(zc1, 2.7 - .030 * (gx + 5) + .55 * np.sin(gx * .21 + .4), 7.5, 3.6))
h = np.maximum(h, dune(33 + 5 * np.sin(gx * .085 + 2.2) + b2 * 9, 6.2 * np.exp(-((gx - 11) / 14) ** 2) + 1.2, 11, 7))
h = np.maximum(h, dune(52 + 7 * np.sin(gx * .06 + .3), 6.4 * np.exp(-((gx - 31) / 17) ** 2) + 3.4 * np.exp(-((gx + 24) / 13) ** 2) + .5, 13, 8))
h = np.maximum(h, dune(80 + 8 * np.sin(gx * .05 + 1.1), 5.2 * np.exp(-((gx + 12) / 26) ** 2) + 2.6, 15, 10))
def bosse(xs, haut, ag, ad): d = gx - xs; u = np.where(d < 0, -d / ag, d / ad); return haut * np.exp(-(np.sqrt(u * u + .012) - .11) * 1.1)
dv = np.clip((zc1 + 1.5 - gz) / 5, 0, 1); dv = dv * dv * (3 - 2 * dv)
h += dv * (bosse(1.5 + 4.2 * np.sin(gz * .30 + .2), 1.25, 1.5, 6.5) + bosse(-10.5 + 3.4 * np.sin(gz * .34 + 1.4), .95, 1.3, 5) + bosse(14 + 3 * np.sin(gz * .3 + 3), 1.0, 1.5, 6))
h += (bruit(gx * .11, gz * .08, 5) - .5) * .8 + (bruit(gx * .42 + gz * .2, gz * .3, 6) - .5) * .05
h = cv2.GaussianBlur(h.astype(f32), (0, 0), 3)
pas = (X1 - X0) / G; dx = cv2.Sobel(h, cv2.CV_32F, 1, 0, scale=.125) / pas; dz = cv2.Sobel(h, cv2.CV_32F, 0, 1, scale=.125) / pas; n = 1 / np.sqrt(dx * dx + dz * dz + 1)
L = np.array([.78, .40, -.06]); L /= np.linalg.norm(L); lam = np.clip((-dx * L[0] + L[1] - dz * L[2]) * n, 0, 1).astype(f32)
omb = np.ones_like(h)
for k in range(1, 130):
    s = k * 3.; T = np.float32([[1, 0, -L[0] * s], [0, 1, -L[2] * s]]); hh = cv2.warpAffine(h, T, (G, G), borderMode=cv2.BORDER_REPLICATE); omb = np.minimum(omb, np.clip(1 - (hh - h - L[1] * s * pas) * 5, 0, 1))
lum = lam * (.12 + .88 * cv2.GaussianBlur(omb, (0, 0), 1.6))
oeil = np.array([0., 4.3, -3.2]); fo = 1.12; hy = .30
px, py = np.meshgrid((np.arange(W, dtype=f32) - W / 2) / H, (H * hy - np.arange(H, dtype=f32)) / H); rx, ry = px / fo, py / fo
S = lambda g, x, z: cv2.remap(g, ((x - X0) / (X1 - X0) * (G - 1)).astype(f32), ((z - Z0) / (Z1 - Z0) * (G - 1)).astype(f32), 1, borderMode=cv2.BORDER_REPLICATE)
t = np.full((H, W), 4., f32); fini = np.zeros((H, W), bool); prev = t.copy()
for i in range(420):
    x, y, z = oeil[0] + rx * t, oeil[1] + ry * t, oeil[2] + t; bas = y < S(h, x, z); nv = bas & ~fini; fini |= bas; prev = np.where(fini, prev, t); t = np.where(fini, t, t * 1.0075 + .012)
    if t[~fini].size == 0 or t[~fini].min() > 118: break
a, b = prev, t.copy()
for _ in range(9): m = (a + b) / 2; bas = oeil[1] + ry * m < S(h, oeil[0] + rx * m, oeil[2] + m); b = np.where(bas, m, b); a = np.where(bas, a, m)
t = b; x, z = oeil[0] + rx * t, oeil[2] + t; y = S(h, x, z); l = S(lum, x, z); vis = fini & (t < 116)
# hachures : intersections du relief avec des plans obliques, espacement constant à l'écran
def hachures(phi, esp, ep):
    phi = phi.astype(np.float64); gx_, gy_ = np.gradient(phi)[::-1]; g = np.hypot(gx_, gy_); g = np.minimum(g, 5); g = cv2.GaussianBlur(cv2.medianBlur(g.astype(f32), 5), (0, 0), 5); lv = np.log2(1 / (esp * np.maximum(g, 1e-6))); n0 = np.floor(lv); fr = lv - n0; p = phi * 2. ** n0; e = 1 / (g * 2. ** n0)  # e : espacement réel en px (esp..2esp)
    d = np.abs(p - np.round(p)) * e; q = p + .5; d2 = np.abs(q - np.round(q)) * e; w1 = ep * esp * .5 * (1 + fr * .7); w2 = ep * esp * .5 * np.clip(fr * 2 - .35, 0, 1.2)
    return np.maximum(np.clip(w1 - d + .5, 0, 1) * (w1 > .22), np.clip(w2 - d2 + .5, 0, 1) * (w2 > .22))
sombre = np.clip(.98 - l * 1.62, 0, 1) ** 1.15; br = bruit(x * 2.2, z * 2.2, 8); br2 = bruit(x * .3 + 5, z * .22, 9); casse = bruit((px - py * .6) * H / E / 26, (py + px * .16) * H / E / 7, 10)
loin = np.clip((t - 40) / 70, 0, 1); ep = np.clip(sombre * .92 + .055 + (br - .5) * .05 + (casse - .5) * .22, 0, .82) * (1 - .35 * loin)
ink = hachures(x * .62 + y * 1.9 + z * .55 + (br2 - .5) * 1.5, 5.4 * E, ep)
ep2 = np.clip((sombre - .74) * 1.6 + (br - .5) * .3, 0, .5); ink = np.maximum(ink, hachures(x * -.5 + y * 2.3 + z * .5, 6.2 * E, ep2) * .9)
c0 = np.array([0x5e, 0x33, 0x08], f32); c1 = np.array([0xa2, 0x70, 0x07], f32); c2 = np.array([0xcf, 0xac, 0x18], f32); m = np.clip((br2 - .5) * .7 + .12 + l * .8, 0, 1)[..., None]; enc = c0 * (1 - m) + c1 * m; k = (np.exp(-((px - .28) / .26) ** 2 - ((py + .02) / .10) ** 2) * .85)[..., None]; enc = enc * (1 - k) + c2 * k
pap = np.array([253, 251, 246], f32) * (1 - .10 * loin[..., None]) + np.array([240, 214, 150], f32) * .10 * loin[..., None]
img = pap * (1 - ink[..., None]) + enc * ink[..., None]; al = cv2.GaussianBlur((vis * 255).astype(f32), (0, 0), .7)
zf = S(zc1.astype(f32), x, z) + .5; crete = np.array([np.argmax(vis[:, i] & (z[:, i] < zf[:, i])) for i in range(W)], f32); crete = cv2.GaussianBlur(crete[None], (0, 0), 7 * E)[0]
cv2.imwrite(sys.argv[1], np.dstack([img, al]).clip(0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82]); json.dump(dict(l=W, h=H, y=[round(float(v) / H, 4) for v in crete[::max(1, int(26 * E))]]), open(sys.argv[2], 'w'))
v = np.full((H, W, 3), (128, 66, 6), np.uint8); q = al[..., None] / 255; v = (v * (1 - q) + img * q).astype(np.uint8); v[np.clip(crete.astype(int), 0, H - 1), np.arange(W)] = (0, 0, 255); cv2.imwrite('/tmp/claude-0/s/901197260382/scratchpad/dunes.jpg', cv2.resize(v, (1900, 789), interpolation=cv2.INTER_AREA))
