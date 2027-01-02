"""python3 planche.py <dossier d'images> <sortie.jpg> [colonnes] [largeur]"""
import glob, os, sys
from PIL import Image, ImageDraw
F = [f for f in sorted(glob.glob(sys.argv[1] + '/*.webp')) if os.path.getsize(f)]; c = int(sys.argv[3]) if len(sys.argv) > 3 else 7; w = int(sys.argv[4]) if len(sys.argv) > 4 else 270
h = w * 16 // 9; P = Image.new('RGB', (c * (w + 6), -(-len(F) // c) * (h + 6)))
for i, f in enumerate(F): im = Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS); n = int(os.path.basename(f)[:4]); ImageDraw.Draw(im).text((5, 4), f'{n}  {n / 30:.2f}s', fill=(255, 230, 60)); P.paste(im, (i % c * (w + 6), i // c * (h + 6)))
P.save(sys.argv[2], quality=88); print(len(F))
