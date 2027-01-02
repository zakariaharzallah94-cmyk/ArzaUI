#!/usr/bin/env python3
"""python3 intercale.py [S1c:0-146 S5 …] : images 3D manquantes (une sur deux dans les mouvements lents) intercalées ; « =moy » : simple moyenne, pour un objet presque immobile ; par RIFE 4.9 : couleur prémultipliée et transparence à part."""
import os, sys, numpy as np
from PIL import Image
sys.path.insert(0, '/home/user/pub3d/rife'); import rife
R = '/home/user/pub3d/flonflon/final/'; FIN = {'S1c': 252, 'S1s': 576, 'S2': 87, 'S3': 186, 'S4': 126, 'S5': 396}
lis = lambda p: np.asarray(Image.open(p).convert('RGBA'), np.float32) / 255
n = 0
for arg in sys.argv[1:] or FIN:
    arg, _, moy = arg.partition('='); s, _, z = arg.partition(':'); z0, z1 = map(int, (z or '0-9999').split('-'))
    L = sorted(int(f[:4]) for f in os.listdir(R + s) if f.endswith('.webp'))
    for a, b in zip(L, L[1:]):
        if b - a != 2 or a < z0 or b > z1: continue
        A, B = lis(f'{R}{s}/{a:04d}.webp'), lis(f'{R}{s}/{b:04d}.webp'); c = [(A[..., :3] * A[..., 3:] + B[..., :3] * B[..., 3:]) / 2, (A[..., 3:] + B[..., 3:]) / 2] if moy else [np.clip(rife.entre(*(x[..., :3] * x[..., 3:] for x in (A, B)), .5), 0, 1), np.clip(rife.entre(*(np.repeat(x[..., 3:], 3, 2) for x in (A, B)), .5), 0, 1).mean(2, keepdims=True)]
        rgb = np.clip(c[0] / np.maximum(c[1], 1 / 255), 0, 1); Image.fromarray((np.concatenate([rgb, c[1]], 2) * 255 + .5).astype(np.uint8), 'RGBA').save(f'{R}{s}/{a + 1:04d}.webp', quality=92); n += 1
print(n, 'images intercalées')
