# Projets à personnages « presque humains »

## Vidéo « MONDE ABSURDE » (brief de l'utilisateur, 08–09/12) — projet `monde-absurde-3d/`
- Demande ponctuelle de l'utilisateur. La production quotidienne reste arrêtée.
- Le film : 9:16, ~64 s, 56 plans. Chaque mensonge fait rétrécir le menteur (« pouf », fumée, son de ballon qui se
  dégonfle). Twist : Gérard (2,15 m, trench) = 40 minis empilés, Kévin au sommet, clin d'œil puis noir.
- Pas de CTA ARZA ni de jauge (le brief finit sur le noir). Voix locale piper (gratuite), musique sous la voix.
- Personnages « presque humains » (demande de l'utilisateur) : `src/human.tsx`.
- Fichiers : 56 plans dans `shotsA–D.tsx`, `World.tsx`, `props.tsx`, `fonts3d.ts`, `check-cams.ts`.
- Livrables : MP4, projet source, `SCRIPT-VOIX.txt`.

## Histoire « Temps d'écran » (11/12, demande : « une vidéo avec les humains, une histoire », rapide, peu de plans) — `temps-ecran-3d/`
- Copie de `monde-absurde-3d/` (personnages `human.tsx`, rue `ShopFront`, salon `LivingRoom`) : 13 plans, ~22 s, voix piper.
  Twist : chacun voit le compteur des autres, jamais le sien (Kévin, 17 h 32). Fin : pastille 2D « TOI » qui défile.
- Chaîne : `voix.py` (répliques) → `plan.py` (plans, placement, sous-titres ; recolle « d » + « 'écran » de whisper) →
  `son.py` (bruitages + musique `make-music.py`) ; plans dans `src/shotsE.tsx`, compteur 3D dans `src/counter.tsx`.
- Un élément caché jusqu'au twist (compteur au-dessus de la tête) : le monter assez haut (+0,58 à +0,66 m) pour que les
  gros plans (haut de l'image à +0,46 m) ne montrent même pas sa pointe ; vérifier `_kctr` HORS-CHAMP dans `check-cams.ts`.
- `check-cams.ts` ne voit pas les murs : un gros plan dont la caméra finit derrière le mur du décor donne une image vide
  (E8) → toujours une image fixe par plan. Plan par-dessus l'épaule d'un personnage debout : sa tête cache l'autre, ou
  (caméra haute) son compteur entre dans le cadre → ne montrer que sa main qui pointe.
- `pointAt` : `lHand` est du côté −x du modèle, `rHand` du côté +x. Un doigt pointé « vers la caméra » se lit mal (bras
  de côté) : préférer un regard caméra + sourcils levés, et laisser un élément 2D faire le geste.
