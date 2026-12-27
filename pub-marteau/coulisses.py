"""Version « coulisses » (60 i/s). L'image est coupée en deux : le vrai mur en haut, sa maquette en bas, le marteau traverse la ligne. Le temps se fige sur le dernier coup, la caméra tourne autour de la maquette, le coup part et tout redevient réel.
À la fin, la ligne remonte pendant que tout tombe : boucle exacte.
python3 coulisses.py <images réelles> <images maquette> <dossier> [images a:b]   puis IMAGES=<nombre> SON=public/son-coulisses.wav ./montage.sh <dossier> <mp4>"""
import json, os, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
R, M, O = sys.argv[1:4]; os.makedirs(O, exist_ok=True); T = json.load(open('src/temps.json')); IPS = 60; N0 = round(T['fin'] * IPS); FIGE, ARRET = 56, 72; N = N0 + ARRET; W, H = 1080, 1920
if len(sys.argv) < 5: print(N, N / IPS); sys.exit()
A, B = [int(x) for x in sys.argv[4].split(':')]
POL = '/home/user/pub3d/marteau/polices/ba800.ttf'; T1, DUR = T['h'][-1], .30; SCANS = ((446, 481),); L0, MONTE, TOMBE = 790, 46, 853; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); ORG = np.float32([36, 120, 255])
def lis(d, i):
    a = cv2.imread(f'{d}/{i:04d}.webp'); return (cv2.resize(a, (W, H), interpolation=cv2.INTER_LANCZOS4) if a.shape[0] != H else a).astype(np.float32)
maq = lambda i: lis(M, i)
def titre():
    C = Image.new('L', (W, H)); d = ImageDraw.Draw(C)
    for t, cy, px in (("RIEN N’EST", 1062, 214), ("FILMÉ, ICI.", 1262, 214)):
        d.text((60, cy), t, font=ImageFont.truetype(POL, px), fill=255, anchor='lm')
    return np.asarray(C.rotate(1.2, center=(60, 1160), resample=Image.BICUBIC), np.float32) / 255
TIT = titre(); OMB = cv2.GaussianBlur(np.roll(TIT, 14, 0), (0, 0), 16)
def texte(I, u=1.):   # u : part visible du titre (nombre ou masque)
    q = (TIT * u)[..., None]; return I * (1 - .72 * (OMB * u)[..., None]) * (1 - q) + q * np.float32([226, 244, 255])
def coupe(i, y0, vif=0.):   # réel au-dessus de la ligne, maquette et titre au-dessous
    d = yy + .05 * (xx - W / 2) - y0; m = np.clip(d / 2, 0, 1); g = np.exp(-(d / 5) ** 2) + (.36 + vif) * np.exp(-np.abs(d) / 42); return texte(lis(R, i) * (1 - m[..., None]) + maq(i) * m[..., None], m) + g[..., None] * ORG
def onde(c, u):
    r = np.hypot(xx - c[0] * W, yy - c[1] * H); R_ = (1 - (1 - u) ** 2.2) * 1.12 * H; m = np.clip((R_ - r) / 4, 0, 1); a = np.exp(-((r - R_) / 8) ** 2) + .35 * np.exp(-np.clip(R_ - r, 0, None) / 100) * (r < R_); return m[..., None], (a * (1 - .7 * u))[..., None]
def cadre(j):
    if j < FIGE:   # chaque coup de marteau ravive la ligne, puis elle monte et tout devient maquette
        t = (j + .5) / IPS; u = max(0, (j - MONTE + .5) / (FIGE - MONTE)); return coupe(j, L0 - (L0 + 90) * u * u, .5 * sum(np.exp(-(t - h) / .07) for h in T['h'] if t >= h))
    if j < FIGE + ARRET: return texte(maq(700 + j - FIGE))
    i = j - ARRET; t = (i + .5) / IPS
    if t < T1 + DUR: m, a = onde((.82, .34), max(0, t - T1) / DUR); return texte(maq(i)) * (1 - m) + lis(R, i) * m + a * ORG   # l'onde efface le titre
    if i >= TOMBE: u = min(1, (i - TOMBE + .5) / 20); return coupe(i, L0 + (H + 90 - L0) * (1 - u) ** 2.2)   # tout tombe à travers la ligne
    for a_, b_ in SCANS:   # bande inclinée qui descend
        if a_ <= i < b_:
            u = (i - a_ + .5) / (b_ - a_); y = yy + .10 * (xx - W / 2); c = -.30 * H + u * 1.60 * H; h = .21 * H; m = np.clip((h - np.abs(y - c)) / 2, 0, 1)[..., None]; g = np.exp(-((np.abs(y - c) - h) / 4) ** 2) + .30 * np.exp(-np.abs(np.abs(y - c) - h) / 46); return lis(R, i) * (1 - m) + maq(i) * m + g[..., None] * ORG
    return None
for j in range(A, B):
    p = f'{O}/{j:04d}.webp'
    if os.path.lexists(p): os.remove(p)
    I = cadre(j)
    if I is None: os.symlink(os.path.abspath(f'{R}/{j - ARRET:04d}.webp'), p)
    else: cv2.imwrite(p, np.clip(I, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 95])
