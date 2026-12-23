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

## 23/12 : « Depuis lundi » (PubPeintre, 41,4 s)
- Histoire : Alain, peintre, perd une cliente parce que son devis attend depuis lundi. Ses messages arrivent un à un (lundi, mardi, aujourd'hui), puis l'ordi
  fermé le soir sous les pense-bêtes. À la fin : mur fini, « Devis signé ».
- Mieux : vrai décor de chantier (`scene3d/chantier.py` : mur peint à moitié, bac, rouleau, pot, soleil par la fenêtre, patine), contraste jour / soir, cliente
  présente par ses messages, nouvelles couleurs et nouveau logo dans `Histoire.tsx`, message « voici votre devis » avant la signature, adresse du site à la fin.
- Technique : 296 images à 15 i/s en échelle 0,667 / 12 échantillons ≈ 1 h 50 (20 à 28 s par image) ; le conteneur peut redémarrer, `lance.sh` + `--reprise` reprend seul.
  Un nouveau métier = un exemple dans `devis-express-apercu/main.tsx` (`lignesDemo`), puis `node build.mjs` avant les captures.
- « J'ouvre même pas l'ordi » est mal prononcé par la voix : préférer « J'allume même pas l'ordi ».
- Demain : autre problème que le devis en retard (erreur de calcul, prix au hasard, paperasse du dimanche), autre métier (carreleur, menuisier, jardinier), et un
  geste filmé dans la 1re seconde (objet qui bouge) plutôt qu'un travelling seul.
