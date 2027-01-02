# Mur en cours de peinture : couleur, relief et rugosité → texp/mur.png, mur-fini.png, mur-h.png (python3 mur-peintre.py)
import cv2, numpy as np
O = '/home/user/pub3d/texp/'; W, H = 4000, 2600; r = np.random.default_rng(5)  # 1000 px = 1 m
def bruit(s, graine):
    g = np.random.default_rng(graine).normal(0, 1, (int(H / s) + 3, int(W / s) + 3)).astype(np.float32); x = cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC); return x / x.std()
nuage = .6 * bruit(420, 1) + .3 * bruit(120, 2) + .15 * bruit(30, 3); grain = bruit(2.2, 4); grain2 = bruit(5, 5)
blanc = np.ones((H, W, 3), np.float32) * np.array([222, 230, 232], np.float32) * (1 + .018 * nuage + .006 * grain)[..., None]
haut = .35 * grain + .5 * grain2
for k in range(26):  # rebouchages : taches d'enduit poncé
    x, y, a, b = r.uniform(1500, 3900), r.uniform(250, 2200), r.uniform(25, 130), r.uniform(18, 60); m = np.zeros((H, W), np.float32); cv2.ellipse(m, ((x, y), (a * 2, b * 2), r.uniform(-50, 50)), 1, -1); m = cv2.GaussianBlur(m, (0, 0), 9) * np.clip(.75 + .25 * bruit(26, 40 + k), 0, 1)
    blanc = blanc * (1 - .8 * m[..., None]) + np.array([244, 247, 248], np.float32) * .8 * m[..., None]; haut = haut * (1 - .8 * m)
def rouleau(lignes, marge):  # passes de rouleau de 180 mm : bord vertical irrégulier, haut et bas en dents
    e = np.zeros((H, W), np.float32)
    for x0, y0, y1 in lignes:
        q = np.zeros((H, W), np.float32); cv2.rectangle(q, (int(x0), int(y0)), (int(x0 + 192), int(y1)), 1, -1); yy = np.arange(H); d = np.interp(yy, np.arange(0, H + 60, 60), np.cumsum(r.normal(0, 2.2, H // 60 + 2)) * .7)
        M = np.float32([[1, 0, 0], [0, 1, 0]]); mx = (np.arange(W, dtype=np.float32)[None] + d[:, None].astype(np.float32)); my = np.repeat(yy[:, None].astype(np.float32), W, 1); q = cv2.remap(q, mx, my, cv2.INTER_LINEAR)
        fin = np.clip((np.minimum(np.abs(my - y0), np.abs(my - y1))) / 210, 0, 1); q = q * np.clip(1.5 * fin + .9 - .55 * (1 - fin) + .32 * (1 - fin) * bruit(7, abs(int(x0))) , 0, 1); e = np.maximum(e, q)
    return np.clip(cv2.GaussianBlur(e, (0, 0), 1.6), 0, 1)
passes = [(x, 60, 2520) for x in range(-40, 1500, 168)] + [(1490, 300, 2380), (1655, 520, 1980), (1820, 830, 1720)]
m = rouleau(passes, 0); vert = np.array([74, 102, 54], np.float32)  # BGR
def couleur(m):
    bande = np.sin(np.arange(W) / 168 * 2 * np.pi)[None] * .012; v = vert * (1 + .022 * nuage + bande + .012 * grain2)[..., None]; e = np.clip((m - .35 - .10 * grain2) / .22, 0, 1)[..., None]; return blanc * (1 - e) + v * e, e[..., 0]
a, e = couleur(m); cv2.imwrite(O + 'mur.png', np.clip(a, 0, 255)); cv2.imwrite(O + 'mur-fini.png', np.clip(couleur(np.ones_like(m))[0], 0, 255))
h = 128 + 16 * haut + 26 * e + 10 * e * grain2; cv2.imwrite(O + 'mur-h.png', np.clip(h, 0, 255)); cv2.imwrite(O + 'mur-r.png', np.clip(205 - 60 * e + 8 * nuage, 0, 255))
