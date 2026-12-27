"""python3 pieces.py <dossier des rendus de pub-marteau/scene3d/web.py>   → img/*.webp"""
import os, sys
from PIL import Image
D = sys.argv[1]; Q = dict(mur=(900, 80), titre=(1000, 88), voient=(1000, 88), barre=(1100, 88), planche=(780, 84), rail=(1150, 84), rabot=(620, 86), marteau=(560, 86), lettres=(2700, 86)); Q.update({'mur-large': (1900, 78), 'rail-large': (2000, 82), 'plaque-bleue': (760, 86), 'plaque-creme': (760, 86), 'plaque-jaune': (760, 86)})
for n, (l, q) in Q.items():
    f = f'{D}/{n}.png'
    if not os.path.exists(f): print('manque', n); continue
    im = Image.open(f)
    if im.width > l: im = im.resize((l, round(im.height * l / im.width)), Image.LANCZOS)
    o = f'img/{n}.webp'; im.save(o, quality=q, method=6, alpha_quality=92); print(n, im.size, os.path.getsize(o) // 1000, 'Ko')
