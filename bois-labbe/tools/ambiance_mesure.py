# Luminance des vues + planche : venv/bin/python tools/ambiance_mesure.py <dossier> [colonnes] [largeur] [noms…]
import sys, os, numpy as np
from PIL import Image, ImageDraw
d = sys.argv[1]; col = int(sys.argv[2]) if len(sys.argv) > 2 else 3; w = int(sys.argv[3]) if len(sys.argv) > 3 else 640
noms = sys.argv[4:] or sorted(f[:-4] for f in os.listdir(d) if f.endswith('.png')); ims = []
for n in noms:
    im = Image.open(f'{d}/{n}.png').convert('RGB'); a = np.asarray(im).astype(float) / 255; l = a @ [.2126, .7152, .0722]
    t = f'{n}  med {np.median(l)*100:.0f}%  p5 {np.percentile(l,5)*100:.0f}  p95 {np.percentile(l,95)*100:.0f}  <2% {np.mean(l<.02)*100:.1f}  rvb {"/".join(str(int(x*100)) for x in a.mean((0,1)))}'; print(t)
    im = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS); ImageDraw.Draw(im).text((6, 4), t, fill=(255, 255, 160)); ims.append(im)
h = max(i.height for i in ims); r = -(-len(ims) // col); P = Image.new('RGB', (w * col, h * r))
for i, im in enumerate(ims): P.paste(im, ((i % col) * w, (i // col) * h))
P.save(f'{d}/planche.jpg', quality=90)
