"""La cheville du rabot sort toute noire du rendu : on y peint du bois de bout, éclairé comme le reste. python3 broche.py <images…>"""
import sys, cv2, numpy as np
for p in sys.argv[1:]:
    i = cv2.imread(p); m = (i.max(2) < 3).astype(np.uint8); n, L, st, _ = cv2.connectedComponentsWithStats(m)
    c = [k for k in range(1, n) if st[k, 4] > 60 and st[k, 4] / (st[k, 2] * st[k, 3]) > .66]
    if not c: print(p[-9:-5], 'rien'); continue
    k = max(c, key=lambda k: st[k, 4]); m = (L == k).astype(np.uint8); g, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); (cx, cy), (a, b), an = cv2.fitEllipse(g[0]); h, w = m.shape
    y, x = np.mgrid[:h, :w].astype(np.float32); t = np.deg2rad(an); u, v = ((x - cx) * np.cos(t) + (y - cy) * np.sin(t)) / (a / 2), (-(x - cx) * np.sin(t) + (y - cy) * np.cos(t)) / (b / 2); r = np.hypot(u, v)
    anneau = cv2.dilate(m, np.ones((15, 15), np.uint8)) - cv2.dilate(m, np.ones((5, 5), np.uint8)); bois = np.median(i[anneau > 0], 0) if anneau.any() else np.array([25, 50, 80.])
    f = 1.62 + .10 * np.sin(np.hypot(u + .25, v - .15) * 15) + .16 * (-(x - cx) / a - (y - cy) / b) - .75 * np.clip((r - .84) / .16, 0, 1) ** 2
    q = cv2.GaussianBlur(cv2.dilate(m, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), .8)[..., None]
    o = i * (1 - q) + np.clip(f, .55, 2)[..., None] * bois * np.array([.92, 1, 1.03]) * q; cv2.imwrite(p, np.clip(o, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 95]); print(p[-9:-5], st[k, 4], end='  ')
