# Films des dix mondes avec un vrai flou de mouvement : une image par image de la vidéo, somme d'instants reconstruits entre deux images du film (flux optique).
# python3 flou.py [monde…] -> /home/user/pub3d/dix/pub/flou/<monde>/<image>.jpg ; lit les temps dans src/contenu.ts et AV dans src/Film.tsx
import re, sys, os, cv2, numpy as np
from functools import lru_cache
cv2.setNumThreads(1); C = open('src/contenu.ts').read(); R = '/home/user/pub3d/dix/'
T = {a: float(b) for a, b in re.findall(r'(\w+): (\d+\.?\d*)', re.search(r'T = \{(.*?)\}', C, re.S).group(1))}
AV = [float(x) for x in re.search(r'AV = \[(.*?)\]', open('src/Film.tsx').read()).group(1).split(',')]
M = [(i, 'lux: true' in l, eval(f)) for l in C.splitlines() for i, f in re.findall(r"\{ id: '(\w+)'.*? f: (\[\[.*?\]\])", l)]
def temps(P, t):
    if t <= P[0][0]: return P[0][1]
    for i in range(1, len(P)):
        if t <= P[i][0]:
            (a, x), (b, y) = P[i - 1], P[i]; v = lambda j: 0 if j <= 0 or j >= len(P) - 1 else (P[j + 1][1] - P[j - 1][1]) / (P[j + 1][0] - P[j - 1][0]); h = b - a; u = (t - a) / h; s = (y - x) / h
            m0, m1 = (s if i == 1 else v(i - 1)), v(i); l = lambda m: 0 if s == 0 else np.sign(s) * min(abs(m), 3 * abs(s)); u2, u3 = u * u, u ** 3
            return (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * h * l(m0) + (3 * u2 - 2 * u3) * y + (u3 - u2) * h * l(m1)
    return P[-1][1]
gx, gy = np.meshgrid(np.arange(1080, dtype=np.float32), np.arange(1920, dtype=np.float32)); dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
def monde(nom, lux, K):
    D = R + ('luxe/' if lux else 'pub/') + nom; der, pas = (115, 2) if lux else (213, 1); O = f'{R}pub/flou/{nom}'; os.makedirs(O, exist_ok=True)
    img = lru_cache(14)(lambda j: cv2.imread(f'{D}/{j * pas:04d}.jpg')); warp = lambda I, F: cv2.remap(I, (gx + F[..., 0]).astype(np.float32), (gy + F[..., 1]).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    @lru_cache(10)
    def flux(j):
        a, b = [cv2.cvtColor(cv2.resize(img(q), (360, 640), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) for q in (j, j + 1)]; f, g = dis.calc(a, b, None), dis.calc(b, a, None)
        x, y = np.meshgrid(np.arange(360, dtype=np.float32), np.arange(640, dtype=np.float32)); w = cv2.remap(b, x + f[..., 0], y + f[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        if np.abs(w.astype(float) - a).mean() > .85 * np.abs(b.astype(float) - a).mean(): f, g = f * 0, g * 0  # fondu entre deux plans : pas de flux
        lisse = 14 if nom == 'lormeau' and j * .75 < 14 else 1.2  # toit mouillé vu de près : mouvement de caméra seul, sinon les gouttes déforment les ardoises
        return [cv2.resize(cv2.GaussianBlur(q, (0, 0), lisse), (1080, 1920)) * 3 for q in (f, g)] + [float(np.percentile(np.hypot(f[..., 0], f[..., 1]), 95)) * 3]
    i = [m[0] for m in M].index(nom); a, p = T['a_' + nom], T['t_' + nom]; fa = lambda t: min(der, max(0, temps(K, t - a) / (2 if lux else .75))); tot = 0
    for n in range(int((a - AV[i]) * 60) - 1, int((p + .52) * 60) + 2):
        if n < 0: continue
        t0, t1 = n / 60, (n + .75) / 60; x0, x1 = fa(t0), fa(t1); J = range(int(min(x0, x1)), min(der - 1, int(max(x0, x1))) + 1); v = max([flux(j)[2] for j in list(J)[:: max(1, len(J) // 3)]] or [0]); N = int(np.clip(np.ceil(abs(x1 - x0) * v / 3.5), 1, 40)); S = np.zeros((1920, 1080, 3), np.float32)
        if nom == 'lormeau' and 100 <= x0 * .75 <= 141: N = 1  # une seule image nette, sinon ardoises fantômes
        for q in range(N):
            x = fa(t0 + (t1 - t0) * (q + .5) / N); j = min(der - 1, int(x)); u = x - j
            if u < .02: S += img(j); continue
            if nom == 'lormeau' and 100 <= x * .75 <= 141: S += img(j + (u > .5)); continue  # ardoises qui volent : images 3D telles quelles
            if u > .98: S += img(j + 1); continue
            f, g, _ = flux(j); S += (1 - u) * warp(img(j), -(1 - u) * u * f + u * u * g).astype(np.float32) + u * warp(img(j + 1), (1 - u) ** 2 * f - u * (1 - u) * g)
        cv2.imwrite(f'{O}/{n:04d}.jpg', np.clip(S / N + .5, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 91]); tot += N
    print(nom, 'fini', tot, 'instants', sum(os.path.getsize(f'{O}/{q}') for q in os.listdir(O)) >> 20, 'Mo', flush=True)
if __name__ == '__main__':
    for nom, lux, K in M:
        if not sys.argv[1:] or nom in sys.argv[1:]: monde(nom, lux, K)
