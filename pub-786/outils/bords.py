"""Bords des détourages : bouche les encoches étroites (fermeture du profil) et refait un contour doux."""
import cv2, numpy as np, glob, sys
from scipy.ndimage import maximum_filter1d, minimum_filter1d
from multiprocessing import Pool
def un(f):
    im = cv2.imread(f, cv2.IMREAD_UNCHANGED); a = im[..., 3] > 127; H = a.shape[0]; h = np.where(a.any(0), H - a.argmax(0), 0).astype(np.float32)
    k = 91; p = np.pad(h, k, mode='edge'); q = minimum_filter1d(maximum_filter1d(p, k), k); q = maximum_filter1d(minimum_filter1d(q, 13), 13)[k:-k]
    y = np.arange(H)[:, None]; m = (y >= H - q[None]).astype(np.float32); m = np.clip((cv2.GaussianBlur(m, (0, 0), 2.0) - .42) / .4, 0, 1)
    im[..., 3] = (m * 255).astype(np.uint8); cv2.imwrite(f, im, [cv2.IMWRITE_WEBP_QUALITY, 92])
if __name__ == '__main__':
    F = [f for n in sys.argv[1:] for f in sorted(glob.glob(f'/home/user/ArzaUI/pub-786/public/coupe/{n}/*.webp'))]
    with Pool(2) as P: P.map(un, F, chunksize=4)
    print(len(F))
