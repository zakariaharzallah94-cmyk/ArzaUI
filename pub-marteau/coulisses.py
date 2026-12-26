"""Version « coulisses » : la scène commence en maquette (arêtes orange), le dernier coup de marteau la rend réelle ; quand tout tombe, elle redevient maquette et la vidéo reboucle.
python3 coulisses.py <images réelles> <images maquette> <dossier de sortie>   puis ./montage.sh <sortie> <mp4>  avec SON=public/son-coulisses.wav"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
R, M, O = sys.argv[1:4]; os.makedirs(O, exist_ok=True); T = json.load(open('src/temps.json')); N = round(T['fin'] * 30); POL = '/home/user/pub3d/marteau/polices/ba800.ttf'
T1, T2, DUR = T['h'][-1], T['boum'], .30; im = lambda d, i: Image.open(f'{d}/{i:04d}.webp').convert('RGB'); W, H = im(R, 0).size; yy, xx = np.mgrid[0:H, 0:W]
def rond(c, u):   # onde qui part du choc : masque du réel, anneau orange et lueur derrière lui
    r = np.hypot(xx - c[0] * W, yy - c[1] * H); R_ = (1 - (1 - u) ** 2.2) * 1.12 * H; m = np.clip((R_ - r) / 3, 0, 1); a = np.exp(-((r - R_) / 5) ** 2) + .35 * np.exp(-np.clip(R_ - r, 0, None) / 60) * (r < R_); return m, a * (1 - .7 * u)
def texte(I, lignes, a):
    if a <= 0: return I
    S = 3; C = Image.new('L', (W * S, H * S)); d = ImageDraw.Draw(C)
    for t, cx, cy, px, rot in lignes:
        f = ImageFont.truetype(POL, int(px * W * S)); C2 = Image.new('L', (W * S, H * S)); ImageDraw.Draw(C2).text((cx * W * S, cy * H * S), t, font=f, fill=255, anchor='mm'); C.paste(255, (0, 0), C2.rotate(rot, center=(cx * W * S, cy * H * S), resample=Image.BICUBIC))
    C = C.resize((W, H), Image.LANCZOS); return Image.composite(Image.new('RGB', (W, H), (255, 244, 226)), I, C.point(lambda v: int(v * a)))
LIG = [("RIEN N'EST", .49, .132, .176, -1.6), ("FILMÉ ICI", .49, .222, .176, -1.6)]
for i in range(N):
    t = (i + .5) / 30; p = f'{O}/{i:04d}.webp'
    if T1 + DUR <= t < T2:
        if os.path.lexists(p): os.remove(p)
        os.symlink(os.path.abspath(f'{R}/{i:04d}.webp'), p); continue
    if t < T1: I = texte(im(M, i), LIG, 1)
    else:
        deb = t < T1 + DUR; u = min(1, (t - (T1 if deb else T2)) / DUR); m, a = rond((.80, .335) if deb else (.80, .42), u); A = np.asarray(texte(im(M, i), LIG, 1) if deb else im(R, i), float); B = np.asarray(im(R, i) if deb else im(M, i), float)
        X = A * (1 - m[..., None]) + B * m[..., None]; I = Image.fromarray(np.clip(X + a[..., None] * np.array([255, 120, 36]) * .95, 0, 255).astype('uint8'))
    I.save(p, quality=93)
print(N)
