"""planche.py <dossier> <sortie.jpg> [colonnes] : planche des images rendues, avec leur seconde"""
import sys, glob, cv2, numpy as np
F = [f for f in sorted(glob.glob(sys.argv[1] + '/*.webp')) if __import__('os').path.getsize(f)]; c = int(sys.argv[3]) if len(sys.argv) > 3 else 7; V = []
for f in F: i = cv2.resize(cv2.imread(f), (270, 480), interpolation=cv2.INTER_AREA); cv2.putText(i, f"{int(f[-9:-5]) / 30:.2f}", (6, 474), 0, .5, (255, 255, 255), 3); cv2.putText(i, f"{int(f[-9:-5]) / 30:.2f}", (6, 474), 0, .5, (0, 0, 0), 1); V.append(i)
while len(V) % c: V.append(np.zeros((480, 270, 3), np.uint8))
cv2.imwrite(sys.argv[2], np.vstack([np.hstack(V[k:k + c]) for k in range(0, len(V), c)]), [1, 90])
