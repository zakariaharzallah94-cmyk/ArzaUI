"""Aperçu des lumières additionnées : voir.py <dossier> <jpg> fenetre=1,ampoule=1,ecran=.3 [suffixe]"""
import sys, numpy as np, cv2
sys.path.insert(0, '/home/user/ArzaUI/portfolio-sites/tools'); from circuits import lis
d, o, q = sys.argv[1:4]; suf = sys.argv[4] if len(sys.argv) > 4 else ''; x = 0
for k in q.split(','): n, v = k.split('='); x = x + np.nan_to_num(lis(f'{d}/{n}{suf}.exr')) * float(v)
x = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); cv2.imwrite(o, (np.clip(x, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)[..., ::-1])
