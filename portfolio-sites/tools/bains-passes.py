"""Passes de films/bains.py vers les images de la page : python3 bains-passes.py <dossier exr> <site/img> [M]"""
import sys, json, shutil, numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, __file__.rsplit('/', 1)[0]); from circuits import lis
d, s = sys.argv[1:3]; M = float(sys.argv[3]) if len(sys.argv) > 3 else 4.
def garde(x, n, q=86): Image.fromarray((np.clip(np.nan_to_num(x) / M, 0, 1) ** (1 / 2.4) * 255 + .5).astype(np.uint8)).save(f'{s}/{n}.webp', quality=q, method=6)
m = np.clip(lis(f'{d}/masque.exr'), 0, 1); z = np.clip(m[..., 0] + m[..., 1], 0, 1)[..., None]
Image.fromarray((np.dstack([m[..., 0], m[..., 1], 0 * m[..., 0]]) * 255 + .5).astype(np.uint8)).save(f'{s}/masque.webp', quality=100, lossless=True)
def comble(x):  # prolonge le reflet derrière les objets : un carreau qui regarde à côté ne tombe jamais sur un trou
    o = np.zeros_like(x); P = np.zeros(x.shape[:2] + (1,), np.float32); w = (z > .985).astype(np.float32); f = lambda a, r: np.dstack([np.asarray(Image.fromarray(a[..., i].astype(np.float32), 'F').filter(ImageFilter.BoxBlur(r)).filter(ImageFilter.BoxBlur(r))) for i in range(a.shape[-1])])
    for r in (3, 8, 20, 50, 120): n = f(w, r); v = f(x * w, r) / np.maximum(n, 1e-6); q = np.clip(n * 12, 0, 1) * (1 - P); o += v * q; P += q
    return x * w + o * (1 - w)
for h in ('jour', 'soir'):
    b, e, g = (lis(f'{d}/{h}-{k}.exr') for k in 'beg'); garde(b, h + '-b'); garde(np.maximum(0, e - b) / .8, h + '-e'); garde(comble(np.maximum(0, g - b)), h + '-g', 84); print(h, b.shape, float((e - b).mean()), float((g - b).mean()))
shutil.copy(f'{d}/camera.json', f'{s}/../camera.json'); print(open(f'{d}/camera.json').read())
