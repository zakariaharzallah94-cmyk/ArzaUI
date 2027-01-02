"""planche.py <sortie.jpg> <motif…> : planche des images filmées ou montées, une ligne par motif"""
import sys, glob, os, cv2, numpy as np
R = []
for m in sys.argv[2:]:
    V = []
    for f in sorted(glob.glob(m)): i = cv2.resize(cv2.imread(f), (180, 320), interpolation=cv2.INTER_AREA); n = os.path.basename(f).split('.')[0]; cv2.putText(i, n, (4, 314), 0, .45, (0, 0, 0), 3); cv2.putText(i, n, (4, 314), 0, .45, (255, 255, 255), 1); V.append(i)
    R += [V[k:k + 11] for k in range(0, len(V), 11)]
cv2.imwrite(sys.argv[1], np.vstack([np.hstack(r + [np.zeros((320, 180, 3), np.uint8)] * (11 - len(r))) for r in R]), [1, 90])
