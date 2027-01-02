"""16 matières 512 px (Poly Haven CC0 + procédural) → maisons-couches.webp (couleur) et maisons-relief.webp (normale RG, rugosité B), grille 4×4.
Lancer avec /home/user/pub3d/boislabbe/venv/bin/python. Bruts dans raw/maisons/."""
import os, sys, requests, numpy as np, cv2
J = os.path.dirname(os.path.abspath(__file__)) + '/../'; RAW = J + 'raw/maisons/'; os.makedirs(RAW, exist_ok=True); OUT = J + 'public/assets/tex/'
S = requests.Session(); S.headers['User-Agent'] = 'carte-3d/1.0'; N = 512; rng = np.random.default_rng(7)
def ph(nom):
    r = {}
    info = None
    for k, s in (('Diffuse', 'diff'), ('nor_gl', 'nor'), ('Rough', 'rough')):
        f = f'{RAW}{nom}_{s}.jpg'
        if not os.path.exists(f):
            info = info or S.get(f'https://api.polyhaven.com/files/{nom}', timeout=60).json(); open(f, 'wb').write(S.get(info[k]['1k']['jpg']['url'], timeout=120).content)
        r[s] = cv2.imread(f)[:, :, ::-1].astype(np.float32) / 255
    d = f'{RAW}{nom}_dim.txt'
    if not os.path.exists(d): open(d, 'w').write(str(S.get(f'https://api.polyhaven.com/info/{nom}', timeout=60).json().get('dimensions')))
    r['dim'] = open(d).read(); return r
def bruit(oct=5, b=4, g=.5):
    a = np.zeros((N, N), np.float32); A = 1
    for o in range(oct):
        k = b * 2 ** o
        if k > N: break
        q = rng.random((k, k)).astype(np.float32); q = np.pad(q, 2, mode='wrap'); f = N // k
        im = cv2.resize(q, None, fx=f, fy=f, interpolation=cv2.INTER_CUBIC)[2 * f:2 * f + N, 2 * f:2 * f + N]; a += A * im; A *= g
    return (a - a.min()) / (a.max() - a.min())
def nor(h, force):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * force; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * force; z = np.ones_like(h); l = np.sqrt(gx ** 2 + gy ** 2 + 1)
    return np.dstack([-gx / l * .5 + .5, gy / l * .5 + .5, z / l * .5 + .5])
r_ = lambda im: cv2.resize(im, (N, N), interpolation=cv2.INTER_AREA)
lum = lambda c: c @ np.array([.3, .59, .11], np.float32)
def neutre(c, sat, moy):
    l = lum(c)[..., None]; c = l + (c - l) * sat; lin = np.power(np.clip(c, 0, 1), 2.2); return np.clip(np.power(lin * (moy ** 2.2) / max(1e-4, np.power(np.clip(l, 0, 1), 2.2).mean()), 1 / 2.2), 0, 1)
def depuis(nom, sat, moy, fn=1, contraste=1, coupe=None):
    p = ph(nom); d, n, r = p['diff'], p['nor'], p['rough'][:, :, 0]
    if coupe: k = int(1024 * coupe); d, n, r = d[:k, :k], n[:k, :k], r[:k, :k]
    d, n, r = r_(d), r_(n), r_(r); d = np.clip((d - d.mean((0, 1))) * contraste + d.mean((0, 1)), 0, 1); n = n.copy(); n[:, :, :2] = np.clip((n[:, :, :2] - .5) * fn + .5, 0, 1)
    print(nom, p['dim']); return neutre(d, sat, moy), n, r
L = []
def add(c, n, r): L.append((np.clip(c, 0, 1), np.dstack([n[:, :, 0], n[:, :, 1], np.clip(r, 0, 1)])))
g3 = lambda h: np.dstack([h, h, h])
add(*depuis('white_stucco', 0, .78, 1.6, 1.4))                       # 0 enduit
add(*depuis('roof_09', .55, .62, 1.2))                               # 1 tuile mécanique
# 2 tuile plate / ardoise : 16 rangs × 12 tuiles sur 2 m, décalées
R0, C0 = 16, 12; hh = np.zeros((N, N), np.float32); cc = np.zeros((N, N), np.float32); f = bruit(6, 8, .6); y_, x_ = np.mgrid[0:N, 0:N].astype(np.float32); rg = np.floor(y_ / N * R0); fy = y_ / N * R0 - rg; xs = (x_ / N * C0 + .5 * (rg % 2)) % C0; cl = np.floor(xs); fx = xs - cl
al = rng.random((R0, C0)).astype(np.float32)[rg.astype(int), cl.astype(int)]; al2 = rng.random((R0, C0)).astype(np.float32)[rg.astype(int), cl.astype(int)]; bord = np.minimum(fx, 1 - fx) * 18; bas = np.clip((1 - fy) * 9, 0, 1)
hh = (fy * .9 + al2 * .25) * np.clip(bord, 0, 1); ombre = np.clip(fy * 5 + .25, 0, 1) * np.clip(bord + .25, 0, 1); cc = (.5 + (al - .5) * .3 + (f - .5) * .28) * (.4 + .6 * ombre); add(g3(cc), nor(cv2.GaussianBlur(hh, (0, 0), .9), 3.2), .72 + f * .15)
add(*depuis('grey_roof_tiles', .15, .42, 1.3))                       # 3 tuile japonaise
add(*depuis('brushed_concrete', .3, .62, 1.2, 1.5))                  # 4 béton
# 5 panneaux composites (joints creux 1,3 × 0,65 m sur 2,6 m)
yy, xx = np.mgrid[0:N, 0:N]; b = bruit(5, 4); h = np.ones((N, N), np.float32); px = N / 2.6
for k in (0, 256): h[:, max(0, k - 2):k + 3] = 0; h[(yy + 0) % 128 < 4] = 0
h[:, -2:] = 0; teinte = np.repeat(np.repeat(rng.random((4, 2)).astype(np.float32), 128, 0), 256, 1)
add(g3(.74 + (b - .5) * .06 + (teinte - .5) * .05 - (1 - h) * .5), nor(cv2.GaussianBlur(h, (0, 0), 1.1), 2.5), .42 + b * .15 + (1 - h) * .3)
add(*depuis('box_profile_metal_sheet', 0, .72, 1.1, .8))             # 6 bardage nervuré
add(*depuis('painted_metal_shutter', .1, .66, 1.2))                  # 7 rideau de fer
# 8 parpaing fendu (blocs 0,4 × 0,2 m sur 1,6 m)
h = np.zeros((N, N), np.float32); c = np.zeros((N, N), np.float32); f = bruit(6, 8, .62)
for j in range(8):
    for i in range(-1, 5):
        x0 = i * 128 + (64 if j % 2 else 0); v = rng.random(); Y = slice(j * 64 + 3, j * 64 + 62)
        for a, z in ((max(0, x0 + 3), min(N, x0 + 126)),):
            if z > a: h[Y, a:z] = .55 + .2 * v; c[Y, a:z] = (v - .5) * .16
j_ = h == 0; h = cv2.GaussianBlur(h, (0, 0), 1.5) + f * .55 * ~j_; add(g3(np.where(j_, .46, .68 + c + (f - .5) * .5)), nor(cv2.GaussianBlur(h, (0, 0), .8), 5), .85 + f * .1)
add(*depuis('factory_brick', .75, .55, 1.1))                         # 9 brique
add(*depuis('gravel_concrete', .4, .52, 1.6, 1.6))                   # 10 toit gravillonné
add(*depuis('bitumen', .2, .4, 1.2))                                 # 11 étanchéité
# 12 dalles gravillonnées 50 cm (2 m)
g = bruit(7, 32, .8); h = np.ones((N, N), np.float32); h[(yy % 128 < 4) | (xx % 128 < 4)] = 0; t = np.repeat(np.repeat(rng.random((4, 4)).astype(np.float32), 128, 0), 128, 1); hb = cv2.GaussianBlur(h, (0, 0), 1.2)
col = np.dstack([.62 + .02 * h, .55 + .02 * h, .47 + 0 * h]) * (.78 + .3 * g + .16 * (t - .5))[..., None] * (.35 + .65 * h)[..., None]; add(col, nor(hb + g * .5, 3.5), .8 + .1 * g - .15 * (1 - h))
# 13 lames de bois horizontales (12 cm sur 1,92 m)
v = (yy % 32) / 32; pro = np.minimum(1, np.minimum(v, 1 - v) * 12); fib = cv2.GaussianBlur(rng.random((N, N)).astype(np.float32), (0, 0), sigmaX=18, sigmaY=.7); fib = (fib - fib.min()) / np.ptp(fib); t = np.repeat(rng.random(16).astype(np.float32), 32)[:, None]
add(np.array([.55, .42, .31], np.float32) * np.ones((N, N, 1), np.float32) * ((.55 + .5 * fib + .3 * (t - .5)) * (.3 + .7 * pro))[..., None], nor(pro * .8 + fib * .25, 3), .6 + .2 * fib)
# 14 haie : feuilles entassées
im = np.zeros((N, N, 3), np.float32); hh = np.zeros((N, N), np.float32); im[:] = (.02, .035, .02)
for k in range(9000):
    x, y = rng.integers(0, N, 2); a = rng.random() * 180; s = rng.uniform(4, 9); p = k / 9000; cc = np.array([.16, .27, .10]) * (.25 + .95 * p) * rng.uniform(.7, 1.3) * np.array([rng.uniform(.8, 1.5), 1, .9])
    for ox in (0, -N, N):
        for oy in (0, -N, N):
            if -10 < x + ox < N + 10 and -10 < y + oy < N + 10:
                cv2.ellipse(im, (int(x + ox), int(y + oy)), (int(s), max(2, int(s * .5))), a, 0, 360, cc.tolist(), -1); cv2.ellipse(hh, (int(x + ox), int(y + oy)), (int(s), max(2, int(s * .5))), a, 0, 360, float(p + rng.random() * .25), -1)
add(np.power(np.clip(im * 1.35, 0, 1), .8), nor(cv2.GaussianBlur(hh, (0, 0), 1), 2.2), np.full((N, N), .75, np.float32))
# 15 zinc à joint debout (0,5 m sur 2 m)
d = np.abs((xx % 128) - 64); jd = np.exp(-(d - 0) ** 2 / 9.); pat = bruit(5, 4, .55); add(g3(.58 + (pat - .5) * .22 + jd * .12), nor(jd * 2 + pat * .15, 3), .38 + pat * .25)
A = np.vstack([np.hstack([L[4 * j + i][0] for i in range(4)]) for j in range(4)]); R = np.vstack([np.hstack([L[4 * j + i][1] for i in range(4)]) for j in range(4)])
w = lambda f, im, q: (cv2.imwrite(f, np.round(im[:, :, ::-1] * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q]), print(f, os.path.getsize(f) // 1024, 'Ko'))
w(OUT + 'maisons-couches.webp', A, 86); w(OUT + 'maisons-relief.webp', R, 90); cv2.imwrite(RAW + 'planche.jpg', np.vstack([A, R])[::2, ::2, ::-1] * 255)
