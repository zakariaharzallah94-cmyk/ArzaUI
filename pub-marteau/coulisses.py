"""Version « coulisses » (60 i/s) : l'image réelle d'abord, le temps se fige sur le coup de marteau, une onde la change en maquette et la caméra tourne autour, puis le coup part et tout redevient réel.
Deux bandes « rayon X » rappellent la maquette quand il n'y a rien à lire. La fin (tout tombe) enchaîne sur le début : boucle exacte, en images réelles.
python3 coulisses.py <images réelles> <images maquette> <dossier> [images a:b]   puis IMAGES=<nombre> SON=public/son-coulisses.wav ./montage.sh <dossier> <mp4>"""
import json, os, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
R, M, O = sys.argv[1:4]; os.makedirs(O, exist_ok=True); T = json.load(open('src/temps.json')); IPS = 60; N0 = round(T['fin'] * IPS); CHUTE, ONDE, ARRET = 25, 15, 84; INTRO = CHUTE + ONDE + ARRET; N = INTRO + N0 - CHUTE; W, H = 1080, 1920
if len(sys.argv) < 5: print(N, N / IPS); sys.exit()
A, B = [int(x) for x in sys.argv[4].split(':')]
POL = '/home/user/pub3d/marteau/polices/ba800.ttf'; T1, DUR = T['h'][0], .30; SCANS = ((400, 445), (806, 847)); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); ORG = np.float32([36, 120, 255])
def lis(d, i):
    a = cv2.imread(f'{d}/{i:04d}.webp'); return (cv2.resize(a, (W, H), interpolation=cv2.INTER_LANCZOS4) if a.shape[0] != H else a).astype(np.float32)
maq = lambda i: lis(M, i)
def titre():
    C = Image.new('L', (W, H)); d = ImageDraw.Draw(C)
    for t, cy, px in (("RIEN N’EST", 1130, 196), ("FILMÉ, ICI.", 1310, 196)):
        d.text((60, cy), t, font=ImageFont.truetype(POL, px), fill=255, anchor='lm')
    return np.asarray(C.rotate(1.2, center=(60, 1220), resample=Image.BICUBIC), np.float32) / 255
def plaques():   # sur le vrai mur, le titre est posé sur deux bandes sombres : il se lit par-dessus les pancartes
    P = np.zeros((H, W), np.uint8); D = cv2.warpAffine(TIT, cv2.getRotationMatrix2D((60, 1220), -1.2, 1), (W, H))
    for a, b in ((1000, 1218), (1218, 1440)):
        y, x = np.nonzero(D[a:b] > .5); P[max(0, a + y.min() - 26):a + y.max() + 26, max(0, x.min() - 34):x.max() + 34] = 255
    return cv2.warpAffine(P, cv2.getRotationMatrix2D((60, 1220), 1.2, 1), (W, H), flags=cv2.INTER_CUBIC).astype(np.float32) / 255
TIT = titre(); PLQ = plaques(); OMB = cv2.GaussianBlur(np.roll(TIT, 14, 0), (0, 0), 16)
def texte(I, u=1., k=0.):   # u : part visible du titre (nombre ou masque), k : part des bandes
    q = (TIT * u)[..., None]; b = (PLQ * k)[..., None]; I = I * (1 - .72 * (OMB * u)[..., None]) * (1 - b) + b * np.float32([26, 24, 16]); return I * (1 - q) + q * np.float32([226, 244, 255])
def onde(c, u):
    r = np.hypot(xx - c[0] * W, yy - c[1] * H); R_ = (1 - (1 - u) ** 2.2) * 1.12 * H; m = np.clip((R_ - r) / 4, 0, 1); a = np.exp(-((r - R_) / 8) ** 2) + .35 * np.exp(-np.clip(R_ - r, 0, None) / 100) * (r < R_); return m[..., None], (a * (1 - .7 * u))[..., None]
def cadre(j):
    if j < CHUTE: return texte(lis(R, N0 - CHUTE + j), 1, 1)   # tout tombe, la vieille pancarte se repose, le marteau arrive
    if j < CHUTE + ONDE: m, a = onde((.62, .33), (j - CHUTE + .5) / ONDE); return texte(lis(R, 0) * (1 - m) + maq(0) * m, 1, (1 - m)[..., 0]) + a * ORG
    if j < INTRO: return texte(maq(700 + j - CHUTE - ONDE))
    i = j - INTRO; t = (i + .5) / IPS
    if t < T1: return texte(maq(i))
    if t < T1 + DUR: m, a = onde((.35, .33), (t - T1) / DUR); return texte(maq(i), 1) * (1 - m) + lis(R, i) * m + a * ORG   # l'onde efface le titre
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
