# planche.py <dossier rendu> <sortie.jpg> [hauteur] : toutes les images d'un essai, plan par plan
import sys, glob, os; from PIL import Image, ImageDraw
import cv2, numpy as np
D, S = sys.argv[1], sys.argv[2]; h = int(sys.argv[3]) if len(sys.argv) > 3 else 560; fs = [f for f in sorted(glob.glob(D + '/*/*.png')) if '.tmp' not in f]
if len(sys.argv) > 4: fs = [f for f in fs if f.split('/')[-2] in sys.argv[4].split(',')]
w = h * 9 // 16; n = min(len(fs), 9 if h < 500 else 6); W = Image.new('RGB', (n * (w + 6), ((len(fs) + n - 1) // n) * (h + 20)), '#333'); d = ImageDraw.Draw(W)
for i, f in enumerate(fs): im = Image.fromarray((cv2.imread(f, -1)[..., :3][..., ::-1] / 257).astype('uint8')).resize((w, h), Image.LANCZOS); x, y = (i % n) * (w + 6), (i // n) * (h + 20); W.paste(im, (x, y)); d.text((x + 3, y + h + 3), '/'.join(f.split('/')[-2:])[:-4], fill='white')
W.save(S, quality=88); print(len(fs), W.size)
