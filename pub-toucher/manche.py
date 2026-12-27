"""Allonge la manche des mains rendues sous Blender (gant.png, index.png) pour que le bras sorte toujours du cadre → *-long.png. L'étoffe est étirée le long de l'axe du bras."""
import cv2, numpy as np
R = '/home/user/pub3d/toucher/'
for n, y1, k, HH in (('gant', 860, 3.4, 2700), ('index', 800, 4.2, 2900)):
    q = cv2.imread(R + n + '.png', -1).astype(np.float32); h, w = q.shape[:2]; a = q[..., 3] / 255; q[..., :3] *= a[..., None]; ys = np.arange(y1, h - 8); c = np.array([(np.arange(w) * (a[y] > .5)).sum() / max(1, (a[y] > .5).sum()) for y in ys]); bord = np.array([a[y, -3:].max() for y in ys]) > .5
    ok = ~bord; p = np.polyfit(ys[ok], c[ok], 1); print(n, 'axe', p, 'touche le bord droit:', bord.sum()); W = int(w + max(0, p[0]) * (HH - h) + 60)
    Y, X = np.mgrid[0:HH, 0:W].astype(np.float32); s = np.where(Y < y1, Y, y1 + (Y - y1) / k); s = np.minimum(s, h - 10); xs = X - p[0] * (Y - s); o = cv2.remap(q, xs.astype(np.float32), s.astype(np.float32), cv2.INTER_CUBIC, borderValue=0); al = np.clip(o[..., 3:] / 255, 1e-3, 1); o[..., :3] /= al; cv2.imwrite(R + n + '-long.png', np.clip(o, 0, 255).astype(np.uint8))
