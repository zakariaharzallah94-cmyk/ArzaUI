# Textures de MUWWEIZ : peau + cheveux noirs, survêtement indigo-noir à liserés rouges, yeux inventés, tissu, mèches
# /home/user/pub3d/boislabbe/venv/bin/python tools/pnj_textures.py
import cv2, numpy as np, os
from scipy.ndimage import gaussian_filter as G
R = '/home/user/pub3d/boislabbe/pnj/raw/m10/'; T = '/home/user/ArzaUI/bois-labbe/public/assets/tex/'; os.makedirs(T, exist_ok=True); rng = np.random.default_rng(7)
lire = lambda n: cv2.imread(R + n + '.png', -1).astype(np.float32) / 255
def ecrire(n, im, q=88): cv2.imwrite(T + n, (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q]); print(n, im.shape, os.path.getsize(T + n) // 1024, 'Ko')
hsv = lambda im: cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
lum = lambda im: im @ np.float32([.114, .587, .299])
yy, xx = np.mgrid[0:2048, 0:2048].astype(np.float32) / 2048

# --- tête : cheveux noirs à reflet bleuté, peau moins orange, cernes ---
c, no = lire('head_color'), lire('head_normal'); L = lum(c); h = hsv(c)
haut = (yy < .60) | ((xx > .20) & (yy < .73))
cheveu = np.clip((.30 - L) / .12, 0, 1) * haut; cheveu = G(cheveu, 1.2) * (1 - np.clip(1 - np.hypot((xx - .505) / .20, (yy - .33) / .185) ** 6, 0, 1) * (yy > .20))  # pas le visage
noir = (L[..., None] ** 1.15) * np.float32([1.02, .90, .86]) * .80 + np.float32([.010, .006, .005])
peau = c.copy(); g = L[..., None]; peau = g + (peau - g) * .74; peau *= np.float32([1.10, 1.0, .945]); peau = np.clip(peau, 0, 1) ** 1.06
# creux des yeux et des joues un peu plus sombres
def tache(x, y, a, b): return np.exp(-(((xx - x) / a) ** 2 + ((yy - y) / b) ** 2))
omb = .20 * (tache(.434, .283, .042, .026) + tache(.566, .283, .042, .026)) + .10 * (tache(.37, .42, .05, .05) + tache(.63, .42, .05, .05)); peau *= (1 - omb)[..., None] * (1 - omb[..., None] * np.float32([.05, .25, .10]))
# barbe naissante
b_ = np.clip(tache(.5, .475, .15, .035) + tache(.5, .37, .055, .014) * .8 + tache(.36, .43, .03, .06) * .5 + tache(.64, .43, .03, .06) * .5, 0, 1) * (1 - tache(.5, .405, .055, .018))
gr = np.clip(rng.random((2048, 2048)) - .55, 0, 1) * 2; gr = G(gr.astype(np.float32), .8); peau *= (1 - b_ * (.10 + .30 * gr))[..., None] ** np.float32([.9, 1.0, 1.02])
sourcil = np.clip((.42 - L) / .2, 0, 1) * ((yy > .225) & (yy < .275) & (xx > .38) & (xx < .62)); peau *= 1 - .35 * sourcil[..., None]
tete = np.where(haut[..., None], peau * (1 - cheveu[..., None]) + noir * cheveu[..., None], c * np.float32([.95, .9, .9]))
# mains déplacées dans la place libre de la planche
bc, bn = lire('body_color'), lire('body_normal')
def peau2(m): g = lum(m)[..., None]; m = g + (m - g) * .74; return np.clip(m * np.float32([1.10, 1.0, .945]), 0, 1) ** 1.06
Y0 = 1690
for x0, x1, dx in ((0, 520, 800), (1560, 2048, 1360)):
    tete[1500:1500 + 2048 - Y0, dx:dx + x1 - x0] = peau2(bc[Y0:, x0:x1]) * .97; no[1500:1500 + 2048 - Y0, dx:dx + x1 - x0] = bn[Y0:, x0:x1]
ecrire('pnj-peau.webp', tete, 90); ecrire('pnj-peau-n.webp', cv2.resize(no, (1024, 1024), interpolation=cv2.INTER_AREA), 90)

# --- survêtement ---
L = lum(bc); s = hsv(bc); rouge = (s[..., 1] > .45) & (s[..., 0] < 20 / 1) & (yy < .84) | (s[..., 1] > .45) & (s[..., 0] > 340) & (yy < .84); rouge = G(rouge.astype(np.float32), 1)[..., None]
clair = G(((L > .50) & (s[..., 1] < .25) & (yy < .84)).astype(np.float32), .8)[..., None]; g = L[..., None]
base = g * np.float32([1.25, .92, .85]) * .50 + np.float32([.014, .008, .007])
veste = np.clip(g / .27, 0, 1.8) * np.float32([.125, .075, .066]); lis = np.clip(g * 1.1, 0, 1) * np.float32([.075, .055, .60])
hab = base * (1 - rouge) + veste * rouge; hab = hab * (1 - clair) + lis * clair
bas_ = (yy > .815)[..., None] & (((xx > .21) & (xx < .40)) | ((xx > .60) & (xx < .79)))[..., None]; hab = np.where(bas_, g * np.float32([.24, .19, .19]) + (s[..., 1:2] > .5) * np.float32([.02, .02, .22]) * (g < .5), hab)
ecrire('pnj-habits.webp', cv2.resize(hab, (1024, 1024), interpolation=cv2.INTER_AREA), 86); ecrire('pnj-habits-n.webp', cv2.resize(bn, (1024, 1024), interpolation=cv2.INTER_AREA), 86)

# --- mèches ---
o = lire('opacity_color'); l = lum(o[..., :3])[..., None]; ecrire('pnj-meches.webp', np.dstack([l ** 1.1 * np.float32([1.05, .92, .88]) * .85 + np.float32([.012, .008, .007]), np.clip(o[..., 3] * 1.12, 0, 1)]), 90)

# --- œil : blanc d'origine agrandi, iris repeint (feuille verticale + anneau brisé) ---
E = 1024; x0, y0, k = 380, 1700, 348; src = c[y0:y0 + k, x0:x0 + k]; oeil = cv2.resize(src, (E, E), interpolation=cv2.INTER_CUBIC); cx = (.2633 * 2048 - x0) / k * E; cy = (.9322 * 2048 - y0) / k * E
print('centre iris', cx / E, cy / E)
Yy, Xx = np.mgrid[0:E, 0:E].astype(np.float32); dx, dy = (Xx - cx), (Yy - cy); r = np.hypot(dx, dy); a = np.arctan2(dy, dx); RI = 36.5 / k * E * 1.04
gris = lum(oeil)[..., None]; oeil = gris + (oeil - gris) * .55; oeil = oeil * np.float32([.80, .78, .84]); oeil *= (1 - .30 * np.clip(r / (RI * 3.2), 0, 1) ** 2)[..., None]
t = r / RI; fib = np.zeros_like(r)
for n_, am in ((61, .5), (97, .35), (171, .3)):
    ph = rng.random() * 6.28; fib += am * np.sin(a * n_ + ph + 2.2 * np.sin(a * 5 + ph) + 3 * t)
bruit = G(rng.standard_normal((E, E)).astype(np.float32), 3); bruit /= bruit.std(); fib = fib * .5 + .22 * bruit
prof = np.interp(t, [0, .25, .45, .7, .9, 1.0, 1.06], [.62, .75, 1.0, .82, .50, .16, .08]).astype(np.float32); inten = np.clip(prof * (1 + .38 * fib), 0, 1.6)
iris = inten[..., None] * np.float32([.055, .045, .86]) + (np.clip(inten - .72, 0, 1) ** 1.4)[..., None] * np.float32([.10, .42, .35])
# anneau brisé (trois ruptures inégales)
aa = (a + np.pi) / (2 * np.pi); ouv = np.ones_like(aa)
for ce, la in ((.17, .055), (.46, .025), (.79, .075)): d = np.abs((aa - ce + .5) % 1 - .5); ouv *= np.clip((d - la / 2) / .006, 0, 1)
ann = np.exp(-((t - .70) / .030) ** 2) * ouv; iris = iris * (1 - .55 * np.exp(-((t - .70) / .07) ** 2) * ouv)[..., None] + ann[..., None] * np.float32([.22, .50, 1.05])
# pupille : feuille (deux arcs, pointe effilée en haut, pédoncule en bas, légère dentelure), nervure à peine rouge
v = dy / RI / .56; dem = np.where(np.abs(v) < 1, (1 - np.abs(v) ** 1.7) * (1 - .16 * v), 0) * .205 * (1 + .10 * np.cos(v * 17) * (1 - np.abs(v))); u = np.abs(dx) / RI
pup = np.clip((dem - u) / .018, 0, 1); ped = np.clip((.016 - np.abs(dx / RI - .02 * (v - 1))) / .01, 0, 1) * (v > .95) * (v < 1.28); pup = np.maximum(pup, ped)
iris = iris * (1 - pup)[..., None] + pup[..., None] * np.float32([.012, .008, .022]); ner = np.exp(-(u / .010) ** 2) * (np.abs(v) < .72) * pup; iris += ner[..., None] * np.float32([.01, .02, .16])
m = np.clip((1.05 - t) / .07, 0, 1); m = m * m * (3 - 2 * m); oeil = oeil * (1 - m[..., None]) + iris * m[..., None]; lim = np.exp(-((t - 1.04) / .10) ** 2); oeil *= (1 - .5 * lim)[..., None]
ecrire('pnj-oeil.webp', cv2.resize(oeil, (512, 512), interpolation=cv2.INTER_AREA), 95); cv2.imwrite('/tmp/claude-0/s/901197260382/scratchpad/pnj/oeil.png', np.clip(oeil, 0, 1) * 255)

# --- tissu : sergé de laine usé, raccordable (0,40 m) ; rouge = relief clair/foncé, + normale ---
N = 1024; Y, X = np.mgrid[0:N, 0:N].astype(np.float32)
def br(s): z = rng.standard_normal((N, N)).astype(np.float32); z = G(z, s, mode='wrap'); return z / z.std()
u, v = X + 1.2 * br(9), Y + 1.2 * br(9); P = 256  # 256 côtes par tuile
cot = np.sin(2 * np.pi * (u + v) * P / N * .5); tr = np.sin(2 * np.pi * (u - 3 * v) * P / N * .25); H = .6 * cot + .3 * tr * (cot > 0) + .22 * br(.8) + .20 * br(2.5)
pli = br(26) * 1.0 + br(11) * .45; pli = np.abs(pli) ** .8 * np.sign(pli); Ht = H * .55 + pli * 3.2
gx = (np.roll(Ht, -1, 1) - np.roll(Ht, 1, 1)) * .5; gy = (np.roll(Ht, -1, 0) - np.roll(Ht, 1, 0)) * .5; n = np.dstack([gy * 1.0, -gx, np.ones_like(gx)]); n = np.dstack([np.ones_like(gx), gy, -gx]); n /= np.linalg.norm(n, axis=2, keepdims=True); ecrire('pnj-tissu-n.webp', n * .5 + .5, 82)
al = .70 + .13 * H + .06 * br(18) + .05 * br(5); pel = np.clip(br(1.0) - 2.7, 0, 1); al = al + .35 * pel; use = np.clip(br(40) * .5 + .5, 0, 1); ecrire('pnj-tissu.webp', np.dstack([np.clip(br(3) * .16 + .5, 0, 1), use, np.clip(al, 0, 1)]), 82)  # R = teinte, V = usure, B = grain
