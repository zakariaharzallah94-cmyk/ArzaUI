# vignettes du mur et de la phrase : film, page, image large (python3 mini.py)
import os, cv2
R = '/home/user/pub3d/dix/'; os.makedirs(R + 'pub/mini', exist_ok=True); J = [cv2.IMWRITE_JPEG_QUALITY, 88]
F = dict(cape=206, lunettes=180, trattoria=206, vauquelot=206, lormeau=210, lagrive=196, altana=205, piscine=118, choco=206, tierce=24)
C = dict(cape=.38, lunettes=.45, trattoria=.5, vauquelot=.45, lormeau=.42, lagrive=.66, altana=.62, piscine=.5, choco=.42, tierce=.72)
for s, k in F.items():
    p = f'{R}luxe/{s}/{k:04d}.jpg' if s in ('choco', 'tierce') else f'{R}pub/{s}/{k:04d}.jpg'; i = cv2.imread(p); h, w = i.shape[:2]
    c = f'{R}pub/page/{s}.jpg'; a = cv2.imread(c) if os.path.exists(c) else i
    cv2.imwrite(f'{R}pub/mini/{s}-0.jpg', cv2.resize(a, (405, 720), interpolation=cv2.INTER_AREA), J)
    q = f'{R}seq/{s}/0096.jpg'; b = cv2.imread(q) if os.path.exists(q) else i
    cv2.imwrite(f'{R}pub/mini/{s}-1.jpg', cv2.resize(b, (405, 720), interpolation=cv2.INTER_AREA), J)
    hh = round(w * 250 / 440); y = int(min(h - hh, max(0, C[s] * h - hh / 2))); cv2.imwrite(f'{R}pub/mini/{s}-r.jpg', cv2.resize(i[y:y + hh], (880, 500), interpolation=cv2.INTER_AREA), J)
print('mini ok')
