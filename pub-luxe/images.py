# python3 images.py choco|tierce [rendus] : images des deux films étalonnées, en 1080x1920 -> /home/user/pub3d/luxe/<film>/####.jpg ; une image pas encore calculée prend sa voisine
import sys, os, re, numpy as np, cv2
from concurrent.futures import ThreadPoolExecutor
Q = sys.argv[1]; R = sys.argv[2] if len(sys.argv) > 2 else f'/home/user/pub3d/{Q}/film'; O = f'/home/user/pub3d/luxe/{Q}'; os.makedirs(O, exist_ok=True); T = '../portfolio-sites/tools/'
src = open(T + ('chocolat' if Q == 'choco' else 'tierce') + '-film.py').read().split('\nfor f in FMTS:')[0].split("\nif __name__")[0].replace('SITE = sys.argv[1], sys.argv[2]', "SITE = '" + R + "', '/tmp/x'").replace('FMTS = sys.argv[3:] or', 'FMTS =').replace("os.makedirs(f'{SITE}/film', exist_ok=True); ", '')
src = re.sub(r"ok, b = cv2\.imencode\('\.webp', \((.*) \* 255 \+ \.5\)\.astype.*", r"return \1", src); M = {}; exec(src, M)
def ecrit(i, nom):
    g = cv2.resize(i, (1080, 1920), interpolation=cv2.INTER_CUBIC); g = g + (g - cv2.GaussianBlur(g, (0, 0), 1.3)) * .35; cv2.imwrite(f'{O}/{nom}.jpg', (np.clip(g, 0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 94])
    cv2.imwrite(f'{O}/m{nom}.jpg', (np.clip(cv2.GaussianBlur(cv2.resize(i, (54, 96), interpolation=cv2.INTER_AREA), (0, 0), 3), 0, 1) * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
def une(n):
    for d in range(0, 40):
        for k in (n + d, n - d):
            if 0 <= k < 232 and (Q == 'choco' or (k > 102) == (n > 102)):
                i = M['image']('haut', k)
                if i is not None: ecrit(i, f'{n:04d}'); return n, k
cv2.setNumThreads(1)
with ThreadPoolExecutor(2) as ex: r = list(ex.map(une, range(0, 232, int(os.environ.get('PAS', '2')))))
b = [x for x in (M['lis']('B', 'haut', n) for n in range(48)) if x is not None]
for n, x in enumerate(b): ecrit(M['fini'](x, 0) if Q == 'choco' else M['etalonne'](x), f'b{n:02d}')
print(Q, len(r), 'images, empruntées :', sum(1 for x in r if x and x[0] != x[1]), ', boucle', len(b))
