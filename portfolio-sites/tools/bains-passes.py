"""Passes de films/bains.py vers les images de la page : python3 bains-passes.py <dossier exr> <site/img> [M]"""
import sys, json, shutil, numpy as np
from PIL import Image
sys.path.insert(0, __file__.rsplit('/', 1)[0]); from circuits import lis
d, s = sys.argv[1:3]; M = float(sys.argv[3]) if len(sys.argv) > 3 else 4.
def garde(x, n, q=86): Image.fromarray((np.clip(np.nan_to_num(x) / M, 0, 1) ** (1 / 2.4) * 255 + .5).astype(np.uint8)).save(f'{s}/{n}.webp', quality=q, method=6)
m = np.clip(lis(f'{d}/masque.exr'), 0, 1); z = np.clip(m[..., 0] + m[..., 1], 0, 1)[..., None]
Image.fromarray((np.dstack([m[..., 0], m[..., 1], 0 * m[..., 0]]) * 255 + .5).astype(np.uint8)).save(f'{s}/masque.webp', quality=100, lossless=True)
for h in ('jour', 'soir'):
    b, e, g = (lis(f'{d}/{h}-{k}.exr') for k in 'beg'); garde(b, h + '-b'); garde(np.maximum(0, e - b) / .8, h + '-e'); garde(np.maximum(0, g - b), h + '-g', 84); print(h, b.shape, float((e - b).mean()), float((g - b).mean()))
shutil.copy(f'{d}/camera.json', f'{s}/../camera.json'); print(open(f'{d}/camera.json').read())
