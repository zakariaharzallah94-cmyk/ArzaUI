"""Version « coulisses » (60 i/s) : la caméra tourne autour du décor en maquette, le dernier coup de marteau le rend réel, deux bandes « rayon X » montrent la maquette sous l'image,
puis tout redevient maquette et la caméra repart de côté (boucle).
python3 coulisses.py <images réelles> <images maquette> <dossier> [images a:b]   puis IMAGES=<nombre> SON=public/son-coulisses.wav ./montage.sh <dossier> <mp4>"""
import json, os, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
R, M, O = sys.argv[1:4]; os.makedirs(O, exist_ok=True); T = json.load(open('src/temps.json')); IPS = 60; N0 = round(T['fin'] * IPS); INTRO, RETOUR = 96, 26; N = INTRO + N0 + RETOUR; W, H = 1080, 1920
if len(sys.argv) < 5: print(N, N / IPS); sys.exit()
A, B = [int(x) for x in sys.argv[4].split(':')]
POL = '/home/user/pub3d/marteau/polices/ba800.ttf'; T1, T2, DUR = T['h'][-1], T['boum'], .30; SCANS = ((309, 364), (621, 661)); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); ORG = np.float32([36, 120, 255])
def lis(d, i):
    a = cv2.imread(f'{d}/{i:04d}.webp'); return (cv2.resize(a, (W, H), interpolation=cv2.INTER_LANCZOS4) if a.shape[0] != H else a).astype(np.float32)
maq = lambda i: lis(M, i + 1000 if i < 0 else i)
def titre():
    C = Image.new('L', (W, H)); d = ImageDraw.Draw(C)
    for t, cy, px in (("RIEN N’EST", 1330, 196), ("FILMÉ, ICI.", 1510, 196)):
        d.text((60, cy), t, font=ImageFont.truetype(POL, px), fill=255, anchor='lm')
    return np.asarray(C.rotate(1.2, center=(60, 1420), resample=Image.BICUBIC), np.float32) / 255
TIT = titre(); OMB = cv2.GaussianBlur(np.roll(TIT, 14, 0), (0, 0), 16)
def texte(I, u):   # chaque ligne se découvre de gauche à droite, puis tient jusqu'au dernier coup
    if u <= 0: return I
    k = np.where(yy < 1420, u / .5, u / .5 - .55); m = np.clip((k * 1150 - xx) / 40, 0, 1)
    I = I * (1 - .72 * (OMB * m)[..., None]); q = (TIT * m)[..., None]; return I * (1 - q) + q * np.float32([226, 244, 255])
def onde(c, u):
    r = np.hypot(xx - c[0] * W, yy - c[1] * H); R_ = (1 - (1 - u) ** 2.2) * 1.12 * H; m = np.clip((R_ - r) / 4, 0, 1); a = np.exp(-((r - R_) / 8) ** 2) + .35 * np.exp(-np.clip(R_ - r, 0, None) / 100) * (r < R_); return m[..., None], (a * (1 - .7 * u))[..., None]
def cadre(j):
    if j < INTRO: return texte(maq(j - INTRO), 9)
    if j >= INTRO + N0: u = (j - INTRO - N0 + 1) / RETOUR; v = u * u * (3 - 2 * u); return texte(maq(-1 - round(v * (INTRO - 1))), u * 1.05)   # le titre se réécrit pendant que la caméra repart : la boucle est exacte
    i = j - INTRO; t = (i + .5) / IPS
    if t < T1: return texte(maq(i), 9)
    if t < T1 + DUR: m, a = onde((.80, .335), (t - T1) / DUR); return texte(maq(i), 9) * (1 - m) + lis(R, i) * m + a * ORG
    if t >= T2:
        if t >= T2 + DUR: return maq(i)
        m, a = onde((.80, .42), (t - T2) / DUR); return lis(R, i) * (1 - m) + maq(i) * m + a * ORG
    for a_, b_ in SCANS:   # bande inclinée qui descend
        if a_ <= i < b_:
            u = (i - a_ + .5) / (b_ - a_); y = yy + .10 * (xx - W / 2); c = -.30 * H + u * 1.60 * H; h = .21 * H; m = np.clip((h - np.abs(y - c)) / 2, 0, 1)[..., None]; g = np.exp(-((np.abs(y - c) - h) / 4) ** 2) + .30 * np.exp(-np.abs(np.abs(y - c) - h) / 46); return lis(R, i) * (1 - m) + maq(i) * m + g[..., None] * ORG
    return None
for j in range(A, B):
    p = f'{O}/{j:04d}.webp'
    if os.path.lexists(p): os.remove(p)
    I = cadre(j)
    if I is None: os.symlink(os.path.abspath(f'{R}/{j - INTRO:04d}.webp'), p)
    else: cv2.imwrite(p, np.clip(I, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 95])
