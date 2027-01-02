# Écriture au crayon, trait par trait, calée sur la voix (src/crayon.json) → <travail>/trace.npz (trajet de la mine à 60 i/s, cartes « instant du trait ») + src/crayon-gestes.json (sons)
# python3 scene3d/crayon-trace.py <travail>
import json, math, os, sys, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.interpolate import CubicSpline
from scipy.ndimage import distance_transform_edt, gaussian_filter1d, gaussian_filter
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); TR = sys.argv[1]; rng = np.random.default_rng(4)
L = json.load(open(f'{R}/src/crayon.json'))['lignes']; s = lambda i, k: L[i][k] / 60
PX, LA, HA = 16, 148, 210  # pixels par mm, bloc A5
# chiffres : traits passant par des points, unité = hauteur du chiffre
C = {'1': [[(.10, .70), (.36, 1.0)], [(.36, 1.0), (.33, .5), (.31, 0)]],
     '8': [[(.50, .84), (.30, 1.0), (.10, .80), (.28, .54), (.50, .27), (.27, .0), (.05, .22), (.29, .52), (.50, .76), (.47, .90)]],
     '0': [[(.34, 1.0), (.12, .80), (.05, .40), (.22, .0), (.46, .22), (.52, .64), (.37, .97), (.26, .99)]],
     '6': [[(.46, .99), (.20, .72), (.06, .30), (.20, .01), (.44, .12), (.45, .38), (.25, .47), (.08, .30)]],
     '4': [[(.30, 1.0), (.16, .62), (.04, .34)], [(.04, .34), (.32, .35), (.58, .37)], None, [(.42, .62), (.39, .25), (.37, -.10)]],
     '2': [[(.07, .77), (.25, 1.0), (.46, .80), (.32, .44), (.03, .02)], [(.03, .02), (.24, .07), (.54, .02)]],
     '€': [[(.56, .84), (.34, 1.0), (.14, .72), (.12, .30), (.33, .0), (.58, .13)], None, [(-.02, .61), (.22, .62), (.45, .64)], None, [(-.02, .40), (.20, .41), (.41, .42)]]}
H, X0, Y0, PAS = 12.5, -29, 26, 20  # hauteur des chiffres, départ, première ligne, écart (mm)
LISTE = ['1800', '1600', '1400', '1200']


def traits(mot, x, y):  # → liste de traits (points en mm), crayon levé entre deux
    S, cur = [], []
    for k, c in enumerate(mot + '€'):
        if k == 1: x += 2.2
        if c == '€': x += 3.4
        h = H * (.94 if c == '€' else 1 + rng.uniform(-.05, .05)); dy, pen = rng.uniform(-.5, .5), rng.uniform(-.04, .06)
        for seg in C[c] + [None]:
            if seg is None:
                if cur: S.append(np.concatenate(cur)); cur = []
                continue
            p = np.array(seg, float) + rng.normal(0, .012, (len(seg), 2)) * (len(seg) > 2); u = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T) ** .5)]
            q = CubicSpline(u, p)(np.linspace(0, u[-1], 60)) if len(p) > 2 else p[0] + (p[1] - p[0]) * np.linspace(0, 1, 30)[:, None]
            cur.append(np.c_[x + (q[:, 0] + pen * q[:, 1]) * h, y + dy + q[:, 1] * h])
        x += h * (.66 if c != '1' else .56)
    return S, x


def rature(x0, x1, y):  # deux grands traits nerveux, sans lever
    u = np.linspace(0, 1, 90); a = np.c_[x0 - 3 + (x1 - x0 + 5) * u, y + 4.6 + 2.6 * u + .5 * np.sin(u * 5)]; b = np.c_[x1 + 2 - (x1 - x0 + 4) * u, y + 7.2 - 1.6 * u - .5 * np.sin(u * 4)]
    return np.concatenate([a, b])


ecrit = [(s(0, "a") - .72, s(0, 'b') + .10), (s(2, 'a') - .12, s(2, 'b') + .22), (s(4, 'a') + .25, s(4, 'b') + .22), (s(5, 'a') + .22, s(5, 'a') + 1.95)]
barre = [s(1, 'a') + .22, s(3, 'a') + .30, s(5, 'a') - .42]
Fps, fin = 60, s(7, "b") + .8; N = int(fin * Fps) + 1; T = np.arange(N) / Fps
cles, gestes, cartes = [], [], [[], []]  # cles : (t, x, y, z)


def pose(S, a, b, carte):  # répartit la durée selon la longueur, ralentit dans les virages
    lon = [np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))] for q in S]; tot = sum(l[-1] for l in lon) + 7.0 * (len(S) - 1); t = a
    for q, l in zip(S, lon):
        v = np.gradient(q, axis=0); an = np.abs(np.gradient(np.unwrap(np.arctan2(v[:, 1], v[:, 0])))); w = 1 + 5 * gaussian_filter1d(an, 2); dt = np.r_[0, np.cumsum((np.diff(l) + 1e-4) * (w[1:] + w[:-1]) / 2)]; d = (b - a) * l[-1] / tot
        tt = t + dt / dt[-1] * d; cles.append((t - .035, *q[0], 1.2)); cles.extend((x, *p, 0.) for x, p in zip(tt, q)); cles.append((t + d + .035, *q[-1], 1.2)); cartes[carte].append((q, tt)); gestes.append(dict(t=round(t, 3), d=round(d, 3), fort=carte)); t += d + (b - a) * 7.0 / tot


fins = []
for k, mot in enumerate(LISTE):
    y = Y0 - k * PAS; S, x1 = traits(mot, X0 + rng.uniform(-.8, .8), y); fins.append(x1); a, b = ecrit[k]
    cles.append((a - .22, S[0][0][0], S[0][0][1], 5)); pose(S, a, b, 0)
    if k < 3:
        t = barre[k]; q = rature(X0, x1, y); cles.append((min(t - .30, b + .35), x1 + 5, y + 2, 5)); cles.append((t - .10, *q[0], 4)); pose([q], t, t + .42, 1); cles.append((t + .62, x1 + 3, y - 4, 6))
        if k < 2:  # il hésite : la mine tapote le papier
            n = ecrit[k + 1][0] - .55
            for j in range(2):
                if n - .5 + j * .2 > t + .8: cles += [(n - .5 + j * .2, X0 + 2, y - PAS + 9, 3), (n - .42 + j * .2, X0 + 2, y - PAS + 9, .1), (n - .34 + j * .2, X0 + 2, y - PAS + 9, 3)]; gestes.append(dict(t=round(n - .42 + j * .2, 3), d=0, fort=2))
sort = ecrit[3][1] + .75; cles += [(ecrit[3][1] + .3, fins[3] + 5, Y0 - 3 * PAS + 1, 6), (sort, fins[3] + 9, Y0 - 3 * PAS - 2, 9), (sort + .55, 120, -190, 45), (fin + 1, 160, -260, 60)]
cles = sorted(cles); K = np.array([c for i, c in enumerate(cles) if i == 0 or c[0] - cles[i - 1][0] > 1e-4]); mine = np.stack([np.interp(T, K[:, 0], K[:, j]) for j in (1, 2, 3)], 1)
leve = mine[:, 2] > .8; doux = np.stack([gaussian_filter1d(mine[:, j], 3.2) for j in range(3)], 1); w = gaussian_filter1d(leve.astype(float), 2)[:, None]; mine = mine * (1 - w) + doux * w


def carte(liste, r):  # intensité lissée + instant du trait (étendu au plus proche pour que les bords ne clignotent pas)
    t, inten = np.full((HA * PX, LA * PX), 1e3, np.float32), np.zeros((HA * PX, LA * PX), np.float32)
    for q, tt in liste:
        l = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; n = int(l[-1] * PX / 1.2); u = np.linspace(0, l[-1], n); x, y, z = (np.interp(u, l, v) for v in (q[:, 0], q[:, 1], tt)); pr = np.interp(np.arange(n), np.arange(0, n + 40, 40), rng.uniform(.72, 1.12, len(np.arange(0, n + 40, 40))))
        for a, b, c, p in zip((x + LA / 2) * PX, (HA / 2 - y) * PX, z, pr):
            e = r * PX * (.8 + .3 * p); i0, i1, j0, j1 = int(b - e - 2), int(b + e + 3), int(a - e - 2), int(a + e + 3); jj, ii = np.meshgrid(np.arange(j0, j1), np.arange(i0, i1)); m = np.clip(e - np.hypot(jj - a, ii - b) + .5, 0, 1) * min(1, p); z0 = inten[i0:i1, j0:j1]; tz = t[i0:i1, j0:j1]
            tz[(m > .02) & (tz > c)] = c; np.maximum(z0, m, out=z0)
    j = distance_transform_edt(t > 900, return_distances=False, return_indices=True); return inten, t[tuple(j)]


A, TA = carte(cartes[0], .42); B, TB = carte(cartes[1], .50)
# feuille : quadrillage 5 mm, notes déjà écrites, taches de doigts
im = Image.new('RGB', (LA * PX, HA * PX), (246, 243, 234)); d = ImageDraw.Draw(im); g = (176, 196, 214)
for k in range(1, LA // 5 + 1): d.line([(k * 5 * PX - 32, 0), (k * 5 * PX - 32, HA * PX)], fill=g, width=3)
for k in range(1, HA // 5 + 1): d.line([(0, k * 5 * PX - 8), (LA * PX, k * 5 * PX - 8)], fill=g, width=3)
no = Image.new('L', im.size, 0); d = ImageDraw.Draw(no); F = lambda mm: ImageFont.truetype(f'{TR}/main.ttf', int(mm * PX))
P = lambda x, y: ((x + LA / 2) * PX, (HA / 2 - y) * PX)
d.text(P(-58, 93), 'Mme Perrin', font=F(15), fill=225); d.line([P(-58, 78.5), P(-14, 79.3)], fill=200, width=9)
for k, l in enumerate(['carrelage cuisine', '18 m²,  60 × 60', '+ plinthes']): d.text(P(-57, 75 - k * 9.6), l, font=F(11.5), fill=205)
no = np.asarray(no.rotate(.7, Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.1)), np.float32) / 255
tache = np.clip(gaussian_filter(rng.random((HA, LA)), 9), 0, None); tache = (tache - tache.min()) / np.ptp(tache); tache = np.asarray(Image.fromarray((tache * 255).astype('uint8')).resize(im.size, Image.BICUBIC), np.float32)[..., None] / 255
Image.fromarray(np.clip(np.asarray(im, np.float32) * (1 - .10 * tache ** 2 * np.array([.6, .8, 1])), 0, 255).astype('uint8')).save(f'{TR}/feuille.png')
gestes.append(dict(t=round(sort + .45, 3), d=0, fort=3)); vibre = round(sort + .75, 3)
np.savez(f'{TR}/trace.npz', mine=mine / 1000, note=no, a=A, ta=TA, b=B, tb=TB, fps=Fps)
json.dump(dict(gestes=gestes, vibre=vibre, sort=round(sort, 3), ecrit=[[round(x, 3) for x in e] for e in ecrit], barre=[round(x, 3) for x in barre], fin=round(fin, 3), y=[Y0 - k * PAS for k in range(4)]), open(f'{R}/src/crayon-gestes.json', 'w'), indent=1)
ap = np.clip(1 - (1 - no) * (1 - A) * (1 - B * .9), 0, 1)[..., None]; Image.fromarray((np.asarray(Image.open(f'{TR}/feuille.png'), np.float32) * (1 - .8 * ap)).astype('uint8')).resize((740, 1050)).save(f'{TR}/apercu.png')
print('fin', fin, 'vibre', vibre, 'images', N)
