# Images des films agrandies en 1080x1920 (nettes), réduites pour le mur : python3 prep.py [site…]
import sys, os, glob, cv2, numpy as np
R = '/home/user/pub3d/dix/'
for s in sys.argv[1:] or 'cape lunettes trattoria vauquelot lormeau lagrive altana piscine'.split():
    D = R + 'pub/' + s; os.makedirs(D, exist_ok=True); n = 0
    L = sorted(glob.glob(f'{R}rendus/{s}/flu-haut/????.webp')); brut = not L
    L = L or sorted(glob.glob(f'{R}rendus/{s}/haut_????.webp')) or sorted(glob.glob(f'{R}essai/{s}/haut_????.webp'))
    if brut:  # film pas encore monté : l'image rendue la plus proche, pour les essais seulement
        N = [(int(p[-9:-5]), p) for p in L]; L = [min(N, key=lambda q: abs(q[0] - k * .75))[1] for k in range(214)]
    for k, p in enumerate(L):
        o = f'{D}/{k:04d}.jpg'
        if not brut and os.path.exists(o) and os.path.getmtime(o) > os.path.getmtime(p): continue
        i = cv2.resize(cv2.imread(p), (1080, 1920), interpolation=cv2.INTER_LANCZOS4).astype(np.float32); i += (i - cv2.GaussianBlur(i, (0, 0), 1.6)) * .45
        cv2.imwrite(o, np.clip(i, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90]); n += 1
    print(s, len(L), 'images', n, 'faites', '(ESSAI)' if brut else '', sum(os.path.getsize(p) for p in glob.glob(D + '/*.jpg')) >> 20, 'Mo', flush=True)
