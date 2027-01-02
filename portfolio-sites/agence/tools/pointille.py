"""Rendus gris -> nuages de points répartis selon la lumière (Voronoï pondéré). python3 pointille.py <dossier png> <sortie json>"""
import sys, cv2, json, base64, numpy as np
from scipy.spatial import cKDTree
D, S = sys.argv[1:3]; N = 3000; out = {}; prev = None
for nom in ['cloche', 'balance', 'cavalier', 'porte-voix', 'pieces', 'engrenage']:
    im = cv2.imread(f'{D}/{nom}.png', -1).astype(np.float32) / 255; a = im[..., 3]; g = im[..., :3].mean(2) * a
    fl = cv2.GaussianBlur(g, (0, 0), 1.2); e = np.hypot(cv2.Sobel(fl, 3, 1, 0), cv2.Sobel(fl, 3, 0, 1)); e = np.clip(e / (np.percentile(e[a > .5], 97) + 1e-6), 0, 1)
    v = np.sort(g[a > .9]); lo, hi = v[int(len(v) * .03)], v[int(len(v) * .985)]; t = np.clip((g - lo) / (hi - lo), 0, 1); w = a * (.05 + .95 * t ** 2.1 + .55 * e ** 1.5); w = cv2.resize(w, (400, 400), interpolation=cv2.INTER_AREA); w[w < .012] = 0
    ys, xs = np.nonzero(w); p = w[ys, xs]; rng = np.random.default_rng(3); P = np.column_stack([xs, ys]).astype(float); C = P[rng.choice(len(P), N, False, p / p.sum())] + rng.random((N, 2)) * .5
    for _ in range(45):
        k = cKDTree(C).query(P, workers=2)[1]; m = np.bincount(k, p, N); C2 = np.column_stack([np.bincount(k, p * P[:, i], N) for i in (0, 1)]) / np.maximum(m, 1e-9)[:, None]; C = np.where(m[:, None] > 0, C2, C)
    ton = cv2.remap(w, C[:, 0].astype(np.float32)[None], C[:, 1].astype(np.float32)[None], 1)[0]; ton = np.clip(ton / 1.1, 0, 1)
    if prev is not None:  # chaque point va vers un voisin angulaire : le passage d'un objet à l'autre reste lisible
        f = lambda Q: np.argsort(np.round(np.hypot(Q[:, 0] - 200, Q[:, 1] - 200) / 26) * 100 + np.arctan2(Q[:, 1] - 200, Q[:, 0] - 200)); o = np.empty(N, int); o[f(prev)] = f(C); C, ton = C[o], ton[o]
    prev = C; A = np.column_stack([C[:, 0] / 400 * 255 * 200, C[:, 1] / 400 * 255 * 200]).astype('<u2'); out[nom] = dict(p=base64.b64encode(A.tobytes()).decode(), t=base64.b64encode((ton * 255).astype('u1').tobytes()).decode())
    v = np.zeros((640, 640, 3), np.uint8); v[:] = (102, 55, 9)
    for (x, y), q in zip(C * 1.6, ton): cv2.circle(v, (int(x * 8), int(y * 8)), int((.9 + 1.7 * q) * 8), (255, 250, 235) if q > .35 else (220, 190, 90), -1, cv2.LINE_AA, 3)
    cv2.imwrite(f'{D}/v-{nom}.png', v)
json.dump(out, open(S, 'w'))
cv2.imwrite('/tmp/claude-0/s/901197260382/scratchpad/ptl.jpg', np.vstack([np.hstack([cv2.imread(f'{D}/v-{n}.png') for n in q]) for q in (['cloche', 'balance', 'cavalier'], ['porte-voix', 'pieces', 'engrenage'])]))
