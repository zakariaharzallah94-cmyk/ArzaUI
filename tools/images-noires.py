# Repère les images 3D ratées (sujet tout noir : matière perdue par Blender au milieu d'un long rendu) : python3 tools/images-noires.py <dossier d'images webp/png détourées>
import glob, sys
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor

def lum(f):
    a = np.asarray(Image.open(f).convert('RGBA').resize((108, 192))).astype(float); k = a[..., 3] > 200
    return f, float(a[k][:, :3].mean()) if k.sum() > 50 else None
r = [x for x in ThreadPoolExecutor(4).map(lum, sorted(f for e in ('webp', 'png') for f in glob.glob(f'{sys.argv[1]}/*.{e}'))) if x[1] is not None]
med = float(np.median([x[1] for x in r])); n = [f for f, v in r if v < .75 * med]
print(len(r), 'images, médiane', round(med, 1)); print('noires', len(n), *n)
sys.exit(bool(n))
