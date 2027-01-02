# python teinte-webp.py <rendus final> <garage/img> : vue arrière noire + part de lumière portée par la peinture (racine cubique, plafond 8)
import sys, numpy as np
from PIL import Image
from exr import lire
D,S=sys.argv[1],sys.argv[2]; n=np.maximum(lire(D+'/arriere-noir.exr')[...,:3],0); b=np.maximum(lire(D+'/arriere-blanc.exr')[...,:3],0); d=np.maximum(b-n,0).mean(-1)/.8
e=lambda a:(np.cbrt(np.clip(a/8,0,1))*255+.5).astype(np.uint8)
Image.fromarray(e(n)).save(S+'/teinte-noir.webp',quality=88,method=6); Image.fromarray(e(d)).save(S+'/teinte-blanc.webp',quality=86,method=6); print(n.shape,float(d.max()))
