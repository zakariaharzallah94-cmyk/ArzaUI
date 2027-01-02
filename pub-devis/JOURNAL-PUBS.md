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

## 24/12 : « La place vide » (PubReveillon, 43,4 s)
- Histoire : Bruno, menuisier, finit un devis à l'atelier le soir du réveillon ; sa fille écrit (« On a mis ta place à table », « On commence sans toi ? »), son assiette attend
  avec un carton « Papa ». À la fin : devis signé, téléphone posé à côté de l'assiette.
- Mieux : sujet du jour même (24 décembre), geste dans la 1re seconde (la bougie fond en accéléré), émotion avant le produit, contraste table en fête / atelier silencieux au son aussi
  (rumeur et couverts BigSoundBank CC0), crayon qui roule sur le devis raturé.
- Technique : `scene3d/reveillon.py` (reprend les outils de `chantier.py`) ; 302 images en échelle 0,667 / 12 échantillons, 15 à 25 s par image seul sur la machine (2 fois plus lent avec un autre calcul).
  `envoi: [nom du devis, heure]` règle le message dans `Histoire.tsx`.
- Pubs quotidiennes arrêtées par l'utilisateur le 24/12 ; celle-ci a été reprise à sa demande pour ce jour seulement. Pour la suivante, s'il en redemande : un sujet de jour, et une version plus courte (30 s).
- Contrôle : −14,1 LUFS, pic −1,1 dB, aucun flash. Corrigé après le rendu : une image presque noire avant le carton vert (`coupeCarton: true`) et l'heure du message (20:47 comme la signature).
  Pour corriger un passage sans tout refaire : `remotion render --frames=a-b --muted`, puis assembler avec `trim` + `concat` (ffmpeg).

## 26/12 : « Le prix rayé » (PubCrayon, ~43 s)
- Histoire : Karim, carreleur, écrit 1 800 € au crayon, se raconte que c'est trop cher et descend tout seul à 1 200 €. La cliente écrit : elle avait prévu 2 000 €. « Elle n'avait encore rien dit. T'as négocié tout seul. »
- Mieux : le personnage écrit dès l'image 0 et on lit son prix baisser (on reste pour voir où il s'arrête), accroche écrite qui promet la perte, vrai son de crayon sur papier, dernier plan = premier plan (boucle).
- Technique : `scene3d/crayon.py` (main WebXR posée par moindres carrés, tracé des chiffres synchronisé avec les gestes, `--reperes` = positions à l'écran pour accrocher du texte au papier) ; 405 images à 15 i/s,
  échelle .667, 9 échantillons, ~25 s par image ; `rendu-crayon.py rendre` puis `video` (RIFE, ~15 min). L'appli est posée sur le vrai téléphone 3D éteint (plan V3, une seule image) par homographie, avec 3 px de marge transparente sinon les bords crénellent.
- Son : `make-audio-crayon.py` (traits de crayon BigSoundBank 3233 à 3235 et 0221, CC0, un extrait par geste choisi selon sa durée).
- Erreurs évitées : étiquettes à droite coupées et cachées par les boutons TikTok → à gauche ; sous-titre sur le message de la cliente → en haut ; voix qui ne disait pas « 60 × 60 » alors que l'écran l'écrit.
- Relecteur : 7,5 puis 5/10. Erreur bloquante trouvée au 2e passage : la voix disait « tes vrais prix », alors qu'Aplomb ne connaît que le taux horaire et le déplacement ; les prix au m² sont des **estimations du marché, à vérifier**.
  **Ne plus jamais dire « tes prix » ou « tes vrais prix » dans une pub Aplomb** tant que l'appli n'a pas de liste de prix de l'artisan. Relire `lib/types.ts` et la FAQ de `app/page.tsx` avant d'écrire une promesse.
- Zone libre TikTok : textes entre x 100 et 920, y 170 et 1480. Dernière scène : quelque chose doit encore se passer (ici, il réécrit son prix en entier), et couper dans la seconde qui suit la dernière phrase.
- Mouvement de caméra rapide : vraies images calculées (`rendu-crayon.py milieux`) puis flou en cloche et léger flou général, jamais RIFE seul (texte dédoublé).
- Livrée le 26/12, 45,5 s. 3e avis : 8/10 ; corrigés ensuite sans nouvelle note : devis entier à l'écran, formulaire qui ne se remplit plus seul, dernière réplique plus posée. Reste : l'écouter sur un vrai téléphone.
