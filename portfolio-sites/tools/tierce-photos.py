# Étalonne les photos fixes de « Tierce » : python3 tierce-photos.py <dossier des photos> <rendus du film> <site>
import sys, os, runpy
import numpy as np, cv2
D, R, S = sys.argv[1:4]; T = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tierce-film.py'), run_name='outil'); etalonne = T['etalonne']
def ecrit(src, nom, w, q=86):
    if not os.path.exists(src): print('manque', src); return
    i = cv2.imread(src, -1).astype(np.float32) / 255; a = i[..., 3:] if i.shape[2] == 4 else None; b = etalonne(i[..., :3])
    if a is not None: b = np.concatenate([b, a], 2)
    if b.shape[1] != w: b = cv2.resize(b, (w, round(b.shape[0] * w / b.shape[1])), interpolation=cv2.INTER_AREA if b.shape[1] > w else cv2.INTER_CUBIC)
    cv2.imwrite(f'{S}/img/{nom}', (np.clip(b, 0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q]); print(nom, b.shape[:2], round(os.path.getsize(f'{S}/img/{nom}') / 1e3), 'Ko')
ecrit(f'{D}/loupe.png', 'loupe.webp', 2200, 84); ecrit(f'{D}/pieces.png', 'pieces.webp', 3000, 84); ecrit(f'{D}/fond.png', 'fond.webp', 1200)
for c in ('saumon', 'nuit', 'celadon'): ecrit(f'{D}/{c}/montre.png', f'{c}.webp', 1000)
ecrit(f'{R}/C_large_0140.webp', 'mouvement.webp', 1600, 86)
