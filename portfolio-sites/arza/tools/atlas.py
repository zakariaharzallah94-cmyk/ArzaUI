"""Range les lumières du bloc dans une seule image grise : fente | gauche / droite | haut / forme | vide. python3 tools/atlas.py <dossier des .exr>"""
import os, subprocess, sys, numpy as np
from PIL import Image
D = sys.argv[1]; ICI = os.path.dirname(os.path.abspath(__file__))
def exr(p):
    w, h = map(int, subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.strip().split(','))
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'rawvideo', '-pix_fmt', 'gbrapf32le', '-'], capture_output=True).stdout, np.float32).reshape(4, h, w)[[2, 0, 1, 3]].transpose(1, 2, 0)
G = {g: exr(f'{D}/{g}.exr') for g in ('fente', 'gauche', 'droite', 'haut')}; al = G['haut'][..., 3]; ys, xs = np.where(al > .02); h, w = al.shape
b = max(6, w // 90); x0, x1, y0, y1 = xs.min() - b, xs.max() + b, ys.min() - b, ys.max() + 1
print('cadre', x0, x1, y0, y1, 'rapport', (x1 - x0) / (y1 - y0))
K = {'fente': 1 / 7., 'gauche': 1 / 1.6, 'droite': 1 / 3.2, 'haut': 1 / 1.1}; TW, TH = 1024, 768; A = Image.new('L', (TW * 2, TH * 3))
for i, (n, m) in enumerate([(n, np.sqrt(np.clip(G[n][..., :3].mean(-1) * K[n], 0, 1))) for n in ('fente', 'gauche', 'droite', 'haut')] + [('forme', al)]):
    t = Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8)).crop((x0, y0, x1, y1)).resize((TW, TH), Image.LANCZOS); A.paste(t, ((i % 2) * TW, (i // 2) * TH))
# image de secours, sans WebGL
f, g, d, t = (G[n][..., :3].mean(-1)[..., None] for n in ('fente', 'gauche', 'droite', 'haut')); c = np.array([1., .04, .03]) * (f * .35 + g * .8 + d * .8) + np.array([.6, .4, .42]) * t * .5
s = np.dstack([np.clip(c / (1 + c * .4), 0, 1) ** (1 / 2.2), al]); Image.fromarray((np.clip(s, 0, 1) * 255).astype(np.uint8), 'RGBA').crop((x0, y0, x1, y1)).resize((760, 568), Image.LANCZOS).save(ICI + '/../img/a.webp', quality=82, method=6)
A.save(ICI + '/../img/bloc.webp', quality=84, method=6); print(os.path.getsize(ICI + '/../img/bloc.webp'))
