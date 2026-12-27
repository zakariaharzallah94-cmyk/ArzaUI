"""Couverture de « coulisses » : le vrai mur en haut, la maquette en bas, le titre sur la pancarte vide. python3 couverture-coulisses.py <réel> <maquette>"""
import sys; A_ = sys.argv[1:3]; S = open('coulisses.py').read(); sys.argv = ['x', *A_, '/tmp', '0:0']; exec(S)
F = 0; y = yy + .085 * (xx - W / 2); d = y - 884; m = np.clip(d / 2, 0, 1)[..., None]; g = np.exp(-(d / 5) ** 2) + .40 * np.exp(-np.abs(d) / 42)
I = np.clip(texte(lis(R, F) * (1 - m) + maq(F) * m + g[..., None] * ORG), 0, 255).astype(np.uint8)
I = cv2.copyMakeBorder(I, 74, 0, 0, 0, cv2.BORDER_REFLECT_101)[:H]   # le titre entre dans le carré 3:4 du profil
cv2.imwrite('out/couverture-coulisses.jpg', I, [1, 94]); cv2.imwrite('../carnet-pubs/v/coulisses.jpg', cv2.resize(I, (540, 960), interpolation=cv2.INTER_AREA), [1, 88])
