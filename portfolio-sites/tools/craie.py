# Roncière : tracé de patron à la craie (axes, repères, cercles en pointillés) posé sur les images intermédiaires, avant la coupe.
# python3 craie.py <rendus/cape> haut [essai]
import sys, os, shutil, numpy as np, cv2
from scipy.interpolate import PchipInterpolator
R, FMT = sys.argv[1:3]; ESSAI = len(sys.argv) > 3; D = f'{R}/flu-{FMT}'; O = f'{R}/sans-craie-{FMT}'; os.makedirs(O, exist_ok=True); PAS = .75; RI, RC = .088, 1.02
T = [48, 51, 54, 57, 60, 63, 66]; M = []
for n in T:
    g = cv2.GaussianBlur(cv2.imread(f'{R}/{FMT}_{n:04d}.webp').astype(np.float32).sum(2), (0, 0), 1.2); gx, gy = cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1); a = np.linspace(0, 2 * np.pi, 240, endpoint=False); c, s = np.cos(a), np.sin(a); h, w = g.shape; b = (0,)
    for cy in np.arange(h / 2 - 24, h / 2 + 24, 1.):
        for cx in ([w / 2] if FMT == 'haut' else np.arange(w * .42, w * .7, 1.5)):
            for r in np.arange(28, 92, .75):
                x, y = (cx + r * c).round().astype(int), (cy + r * s).round().astype(int); v = np.abs(gx[y, x] * c + gy[y, x] * s).mean()
                if v > b[0]: b = (v, cx, cy, r)
    M.append(b[1:]); print(n, [round(float(q), 1) for q in b], flush=True)
M = np.array(M); u = np.array(T) - 57.; M = np.stack([np.polyval(np.polyfit(u, M[:, j], 3 if j == 2 else 1), u) for j in range(3)], -1); P = PchipInterpolator(T, M); rg = np.random.default_rng(4); S = 3
def trait(p, q, tirets):  # segments en coordonnées du tissu
    n = max(2, int(np.hypot(*(np.array(q) - p)) / .012)); L = np.array(p) + np.linspace(0, 1, n)[:, None] * (np.array(q) - p) + rg.normal(0, .0006, (n, 2)); return [L[k:k + (3 if tirets else n)] for k in range(0, n - 1, 5 if tirets else n)]
def arc(r, a0, a1, tirets): n = max(3, int(abs(a1 - a0) * r / .012)); a = np.linspace(a0, a1, n); L = np.stack([r * np.cos(a), r * np.sin(a)], -1) + rg.normal(0, .0006, (n, 2)); return [L[k:k + (3 if tirets else n)] for k in range(0, n - 1, 5 if tirets else n)]
TR = []
for k in range(8):
    a = np.pi / 8 * (2 * k); d = np.array([np.cos(a), np.sin(a)])
    if k != 2: TR += [(l, .8) for l in trait(d * .13, d * 1.0, True)]
for r in (.36, .70): TR += [(l, .8) for l in arc(r, 0, 2 * np.pi, True)]
for k in range(48):
    a = 2 * np.pi * k / 48; d = np.array([np.cos(a), np.sin(a)]); TR += [(l, 1.) for l in trait(d * .36, d * (.385 if k % 2 else .41), False)]
TR += [(l, 1.) for l in arc(RI, 0, 2 * np.pi, False)] + [(l, 1.) for l in trait((0, .1), (0, 1.02), False)]
for a in (np.pi * .25, np.pi * .75, np.pi * 1.25, np.pi * 1.75):  # croix d'aplomb
    d = np.array([np.cos(a), np.sin(a)]) * .54; TR += [(l, 1.) for l in trait(d + (-.03, 0), d + (.03, 0), False) + trait(d + (0, -.03), d + (0, .03), False)]
gr = cv2.GaussianBlur(np.random.default_rng(9).random((1400, 1400)).astype(np.float32), (0, 0), .9); gr = np.clip((gr - gr.mean()) / gr.std() * .33 + .72, .12, 1)
for k in range(int(48 / PAS), int(69 / PAS) + 1):
    t = k * PAS; q = f'{D}/{k:04d}.webp'; o = f'{O}/{k:04d}.webp'
    if not os.path.exists(o): shutil.copy2(q, o)
    f = min(1, max(0, (t - 47.5) / 3)) * min(1, max(0, (67.2 - t) / 2.6))
    if f <= 0 or ESSAI and k % 6: continue
    i = cv2.imread(o).astype(np.float32) / 255; h, w = i.shape[:2]; cx, cy, r = P(min(66, max(48, t))); e = r / RI; m = np.zeros((h * S, w * S), np.uint8)
    for L, v in TR: cv2.polylines(m, [np.round((L * e + (cx, cy)) * S * 8).astype(np.int32)], False, int(255 * v), max(1, round(e * .0052 * S)), cv2.LINE_AA, 3)
    m = cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; y, x = np.mgrid[:h, :w].astype(np.float32); m *= cv2.remap(gr, ((x - cx) / e * 640 % 1390).astype(np.float32), ((y - cy) / e * 640 % 1390).astype(np.float32), cv2.INTER_LINEAR); m *= 1 - .84 * (np.clip((y / h - .53) / .1, 0, 1) if FMT == 'haut' else np.clip((.44 - x / w) / .1, 0, 1) * np.clip((y / h - .4) / .12, 0, 1)); m = (m * f * .9)[..., None]  # plus léger sous le texte
    i = i * (1 - m) + np.array([.80, .86, .92], np.float32) * m; z = f'{D}/essai-{k:04d}.jpg' if ESSAI else q
    cv2.imwrite(z, (np.clip(i, 0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92] if ESSAI else [cv2.IMWRITE_WEBP_QUALITY, 95])
print('CRAIE', FMT)
