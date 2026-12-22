# Journal des pubs (une par jour)

## 21/12 : « 22 h 47 » (PubSoiree, 40 s)
- Mieux : vraie scène 3D (table, lampe, papiers), petite histoire avec un début et une fin, téléphone 3D avec les vrais écrans,
  devis réel qui s'écrit, nouveau nom Aplomb, prises de voix choisies automatiquement.
- Demain : autre métier et autre problème ; scène de jour (camionnette ou atelier) pour changer d'ambiance ; accroche plus tôt.

## 22/12 : « Le tableau oublié » (PubCamion, 40,7 s)
- Histoire : Nico, électricien, a oublié 317 € de matériel dans son devis au crayon, déjà signé. Même montant sur le ticket et dans le devis Aplomb.
- Mieux : scène de jour dans un camion, accroche dès la 1re seconde, le problème se voit (ligne vide entourée en rouge, signature, ticket), ligne
  « Disjoncteurs » entourée dans le vrai devis.
- Modèle réutilisable : `src/Histoire.tsx` (`creerPub`), une histoire = `src/<Nom>.tsx` + `<nom>-src.json` (voix) + `<nom>-app.json` (captures) +
  `scene3d/plans-<nom>.py` et `rendu-<nom>.py` + `make-audio-soiree.py <nom>`. Mesurer les lignes de `document.png` pour `rangs`, `haut`, `signature`.
- Demain : autre décor que la voiture (chantier, atelier ou cuisine en travaux), client visible par ses messages, partie téléphone filmée autrement.
- Dès demain : couleurs du nouveau site (vert sapin, jaune chantier), logo et captures à refaire ; adresse aplombdevis.vercel.app.
- Essai du 22/12 au soir : `scene3d/patine.py` (poussière + brillance irrégulière) rend les surfaces nettement plus réelles ; à appliquer à la prochaine scène (`patine(sauf=('ecran', 'tel', 'feuille', 'ticket', 'pap', 'feutre', 'verre'))` juste avant le rendu), +15 % de temps par image.
