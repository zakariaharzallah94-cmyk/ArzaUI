# Leçons des vidéos ARZA (à vérifier sur chaque planche)

- **Lumière** : contre-jour cyan vu de dos = nuque « brûlée » (l'atténuer quand la caméra est derrière) ;
  visage trop blanc si une lumière ponctuelle est à < 1 m (écran, hologramme) ; couleurs « ternes » trop sombres.
- **Cadrage vertical** : à 3 m avec fov 44, on ne voit que ~1,2 m de large. Deux personnages ou deux bulles :
  reculer (fov 46–50, 3,5–4,5 m) et vérifier que rien ne sort du cadre. Zone haute (~0–25 %) = sous-titres :
  pas de visage ni d'étiquette dedans. Zone basse (~80–100 %) = jauge : boutons et bannière au-dessus.
- **Fin (CTA)** : recette qui marche → caméra ~3,3 m, cible y≈1,4, boutons `<Html>` à y≈1,2 juste devant le héros.
  Personnage assis plus bas → abaisser la cible de la caméra, pas les boutons.
- **Objets / câbles** : rien ne doit passer devant le visage au hook ni pendant les plans clés ; un câble ou un fil
  qui traverse le visage se fait passer par derrière / par le sol ; les antennes et objets au premier plan se raccourcissent.
- **Flou** : un objet très proche de la caméra (ballon du hook) devient une tache floue → l'éloigner ou le sortir du focus.
- **Néons** : un matériau émissif rouge avec `toneMapped={false}` et une couleur ×2 ou plus vire à l'orange saumon
  (bloom) ; garder ×1,2–1,4 pour le vrai `#FF2B2B`.
- **Auras / hologrammes** (sphère « fresnel » additive) : les garder discrètes une fois l'émotion passée (sinon le
  personnage a l'air transparent). Changement de couleur d'aura : `interpolate` + `Color.lerp`, jamais de saut.
- **Mouvements** : orbite de caméra autour du sujet plutôt que mélange linéaire de positions (qui traverse le personnage).
- **Durée de rendu** : ~2 h en tout ; prévenir l'utilisateur de l'attente et donner des nouvelles.
- **Visages** : une douce lumière de face (point chaud #ffd2b0 à ~1,2 m devant la tête) évite les visages colorés
  par les néons ; inserts de main : caméra à > 1 m avec focale serrée (de près, le bras devient une grosse forme floue).
- **Disque / git** : il n'y a pas de `node_modules` à versionner — `.gitignore` à la racine (node_modules/, out/) ; ne jamais
  faire `git add` d'un nouveau dossier sans vérifier. Après livraison, supprimer `out/couche-textes.mov` et `out/part*.mp4`.
- **Cadrage calculé** (01/12) : `aim(pos, sujet, yFrac, fov)` place la tête à 40–46 % de la hauteur ; gros plan = caméra à
  ~2 m (fov 32–36), jamais à 1 m (la tête déborde dans les sous-titres) ; deux personnages = caméra dans l'axe ou à 3,5–4 m.
  `npx ts-node -T -O '{"module":"commonjs","moduleResolution":"node","resolveJsonModule":true,"esModuleInterop":true}' check-cams.ts`
  donne la position à l'écran des têtes et des objets pour chaque plan : à lancer avant toute planche. Une caméra « derrière »
  un objet (azimut > 1,3 rad) finit dans le dos d'un personnage.
- **Tore three.js** : vertical par défaut ; un bandeau, une auréole ou un anneau horizontal = `rotation={[Math.PI / 2, 0, 0]}`.
- **Sous-titres** : dans `display`, `mot~` = ne jamais couper après, `mot|` = couper après (align-dyn.py) ; durée imposée :
  `TEMPO=1.035 python3 align-dyn.py public/voix-brute.wav` (0,94–1,07). Si la 3D est déjà rendue, relancer `align-dyn.py`
  réécrit aussi les `punches` (coups de zoom 3D) : remettre les anciens dans `voice.json`, ne garder que les nouveaux `chunks`.
- **Couche 2D** : rendue seulement par `finish.sh` → ses défauts se corrigent pendant le rendu 3D ; la vérifier seule avec
  `LAYER=overlay node stills.mjs out/x <frames…>` (quelques secondes par image). Arrêter un rendu 3D qui vient de démarrer
  plutôt que de garder un défaut 3D. `FMT=png` donne des PNG transparents à poser sur la 3D déjà rendue
  (`ffmpeg -i out/couche-3d.mp4 -i fN.png -filter_complex "[0:v]select=eq(n\,N),scale=540:960[b];[b][1:v]overlay"`).
  Un défaut 2D vu sur la planche finale se corrige en relançant seulement `./finish.sh` (~6–12 min, la 3D ne bouge pas).
- **Élément 2D réduit** (`transform: scale()`) : il rétrécit autour de son propre centre, donc sa place réelle n'est pas
  `left/top` (01/12 : cartes ×0,36 décalées de 218 px → elles passaient devant le visage). Le placer par son centre
  (`translate(-50%, -50%)`) et tester tout son rectangle (pas seulement le centre) contre la tête projetée.
- **Brief ambigu** (ex. « JE SUIS RESTÉ AU CENTRE » alors qu'il a plongé) : choisir l'interprétation la plus claire
  à l'écran (ici : repère cyan là où il était) et le dire en une phrase à la livraison.
- **Têtes et sous-titres** (03/12) : `check-cams.ts` affiche `crane` (haut du crâne = tête + 0,3 m) ; il doit tomber à
  **≥ 30 %** de la hauteur (un sous-titre sur deux lignes descend jusqu'à ~28 %). Gros plan = 2,4–2,5 m (fov 32–34).
- **Objet plat face caméra** (pièce, carte) : il renvoie comme un miroir la lumière de face proche et la softbox → chiffres
  délavés. Lumière de face à > 0,8 m de l'objet et de l'autre côté du héros, émissif des faces ≤ 0,12, et albédo assombri
  (`tint` ×0,6–0,85) seulement dans les plans pris du côté de la lumière principale. Une matière plus rugueuse pâlit encore.
- **Objet tenu en main** : une pièce géante (Ø 0,4 m) tenue à la poitrine sort par le bas des gros plans (sous la légende
  TikTok) et sous les icônes à droite → la réduire (×0,75) dans la main, la ranger hors champ pendant les gros plans de
  visage, la rendre pour la fin. Pièce entière entre 8 et 82 % de la largeur, chiffres au-dessus de 80 % de la hauteur.
- **Révélation** : le décor-clé (balance) n'est pas visible au hook ; il tombe du plafond sur la phrase qui l'introduit
  (gravité « dessin animé » + petit rebond calculés ; un `spring` le ferait passer sous le sol) avec un son d'impact.
- **Plans larges d'un même objet** : pas deux de face à la suite ; orbite de 35–45° ou caméra plus basse/haute. Une
  caméra de trois-quarts « côté héros » le met devant l'objet : vérifier `tete` hors champ dans `check-cams.ts`.
- **Calage voix** (`align-dyn.py`) : `initial_prompt` de whisper = vocabulaire seulement, jamais le texte du script (il le
  recopie et décale les mots) ; autant de mots dans `display` que dans `spoken` (« *15 EUROS* », pas un « € » isolé) ;
  `GAP = 4` et fin de phrase coupée à +0,09 s donnent un débit serré sans blancs.
- **Sous-titres** : `textWrap: 'balance'` (évite « ALORS QUE LE / PARI ») ; dans la question finale, un petit mot final
  (« OU ») passe dans la pastille ; le sous-titre se masque quand le même texte apparaît en grand titre 2D.
- **Images noires** (04/12) : un seul pixel NaN dans la 3D est étalé par le bloom (`mipmapBlur`) sur toute l'image →
  images entièrement noires, par intermittence. Cause : vernis très lisse (`clearcoat` sans `clearcoatRoughness`) près
  d'une lumière ponctuelle forte (socle de la machine sous la boule de cristal). Pour trouver : rendre la 3D sans bloom et
  chercher les pixels noirs. Pour éviter : pas de vernis ou `roughness`/`clearcoatRoughness` ≥ 0,12 près d'une lampe proche.
  `finish.sh` signale maintenant les images noires (`tools/check-black.py`) ; regarder aussi la luminance de chaque image de planche.
- **Main ouverte** (`ClayV2`, 04/12) : `lOpen` / `rOpen` (0–1) dans la pose = paume aplatie, quatre doigts en éventail,
  pouce écarté (« stop », main sur le cœur, salut final).
- **Papier sous projecteur** : un ticket blanc sous le projecteur doré + la lumière de face + le bloom devient rose et
  délavé → papier teinté (`color` ×0,65–0,8), émissif ≤ 0,05, encre très sombre (#1a1248), surligneur saturé (#ffc21f) ;
  un objet qui sort d'une fente juste sous une lumière ponctuelle : baisser cette lumière à ce moment-là.
- **Insert d'un objet tenu devant la poitrine** : caméra de face à 1,25 m = le menton dépasse en haut du cadre → angle de
  trois-quarts (azimut + 0,6 rad) : la tête sort du cadre par le côté (vérifier avec `check-cams.ts`).
- **Plan sur plan** : une enseigne (plan à z 0,252) derrière la face avant de son cadre (boîte 0,249–0,253) est invisible :
  mettre l'image 3–5 mm devant le cadre.
- **Bulles au-dessus de trois têtes** : taille 34 (≈ 220 px) ; elles sont bloquées à x ≤ largeur − 248 (icônes TikTok),
  sinon la bulle de droite recouvre celle du milieu ; emoji à côté d'un visage : rayon de tête projeté
  (`project(tête + 0,25 m)`) + 110 px, jamais un décalage fixe. Un sous-titre de ≤ 16 signes tient sur une ligne
  (taille réduite jusqu'à 88 px) : plus de « À / TOUT LE MONDE » qui descend à 28 % et touche ce qui est dessous.
- **Corrections pendant le rendu** : chaque morceau refait le bundle de `src/` → n'enregistrer un fichier que s'il compile
  (`npx tsc --noEmit -p .`) ; une correction 3D qui change l'image au milieu d'un plan oblige à refaire les morceaux déjà
  rendus (arrêter la boucle entre deux morceaux : tuer le sous-shell `for`, le morceau en cours finit seul).
- **Pluie 3D** (05/12, `weather.tsx`) : gouttes = un `InstancedMesh` créé dans `useMemo`, matrices recalculées **pendant
  le rendu** (dans un `useLayoutEffect`, elles arrivaient après `advance()` de `CameraRig` : une image de retard) ; la
  goutte est raccourcie à la surface qui l'arrête (sinon elle traverse le parapluie) ; ronds d'éclaboussure **seulement au
  sol** (des disques plats sur une tête ou une toile bombée font un « casque de verre ») ; largeur × clamp(distance
  caméra / 5, 0,35, 1) et opacité 0,5 (en gros plan, des barres blanches de 12–15 px traversaient le visage, une semblait
  une larme). Ce qui arrête les gouttes = une fonction `catcher(x, z)` (toiles ouvertes, tête, épaules, sol).
- **Objet tenu à la main devant le corps** (parapluie, canne) : main côté extérieur et objet penché vers l'extérieur
  (0,15 rad ouvert, 0,3 rad fermé), sinon le manche vertical passe devant la joue ; centre de la toile pour la pluie =
  poignée − sin(inclinaison) × longueur du manche. Doigts serrés autour : `lGrip` / `rGrip` (1) de `ClayV2`.
- **Élément au-dessus du héros** (nuage, lampe) coupé en haut des gros plans, dans la zone des sous-titres : le monter
  hors champ plan par plan (`CLOUD_LIFT` dans `cloudPos`) plutôt que de le laisser tronqué ; la pluie entre par le haut.
- **Rire** : `mouthOpen` ≤ 0,05 (au-dessus, `ClayV2` dessine une bouche en « o » : l'air surpris) ; rire = grand sourire
  (0,8–1,3) + yeux plissés (`blink` 0,6) + tête qui sautille. En gros plan, masquer les personnages du fond qui ne
  seraient que des demi-visages collés aux bords.
- **Emoji** : un `LottieEmoji` joue depuis l'image 0 de la composition (le 😎 Noto n'était qu'un point aux images 65–80) →
  dans une bulle qui apparaît tard, emoji texte (police Noto Color Emoji) ou `<Sequence>` ; « ☁️ » en texte sort en
  petit glyphe gris : prendre le Lottie 🌧️ (1f327).
- **Fin (CTA) avec un accessoire** : parapluie ouvert = chevauche le sous-titre de 3 lignes (tout ce qui dépasse ~1,8 m
  dans le plan de la tête à 3,3 m) ; en canne = caché sous la jauge → fermé, tenu debout à côté de la tête (31–43 %).
  Un plan de fin > 2 s : couper au moment où l'action reprend (`cta3` sur `TOSS`).
- **Badge plat éclairé** : une lumière ponctuelle à 0,7 m le délave (gris pâle) → ≥ 1,4 m, `color` ×0,8 sur la texture,
  émissif ≤ 0,03.
- **Nombres dans `spoken`** : « Quatre-vingt-dix-pour-cent » avec des traits d'union = un seul mot, comme « *90%* » dans
  `display` (même nombre de mots) ; le texte lu par piper (`out/texte.txt`) garde l'orthographe naturelle.
- **Images fixes** : trois `stills.mjs` lancés en même temps → l'un plante pendant le bundle (« unsettled top-level
  await ») : les décaler de ~20 s. Committer le projet dès que la scène tourne (session interrompue le 05/12 avant le
  rendu : seul le disque a tout gardé).
- **Éléments 2D et personnages de fond** (06/12) : le polaroïd posé à gauche du héros cachait le visage du voisin →
  tester chaque élément 2D contre **toutes** les têtes projetées (`n1`, `n2` de `check-cams.ts`), pas seulement celle du
  héros. Un tampon sur une carte se pose sur un coin, hors du texte (sinon « DIVORCENT » devient « DIVORC… »).
- **Blancs sous un bruitage** : un temps fort sonore (tampon, impact) dans un silence de 0,8 s reste un blanc pour le crash
  test et pour le spectateur → la phrase suivante démarre ≤ 0,3 s après l'impact.
- **Flou de profondeur différent d'un onglet à l'autre** (09/12) : `DepthOfFieldEffect` (postprocessing) ne recopie
  `near`/`far` de la caméra qu'à sa création. Si `CameraRig` les change à chaque plan, le flou dépend de la première image
  de l'onglet de rendu : la même image sort plus ou moins nette (texte gras ou maigre qui scintille d'une image à l'autre).
  Correction (`World.tsx`) : `dof.current.cocMaterial.adoptCameraSettings(camera)` à chaque image, avant `advance()`.
  `WaitForEffects` fait aussi deux rendus d'échauffement, car le 1er passage d'un onglet sortait plus net.
  Test : rendre `--frames=778-781` puis `--frames=772-781` (`--sequence --image-format=png --concurrency=1`), puis
  comparer les PNG d'une même image : écart nul. `renderStill` (planche) rend la 1re image d'un onglet neuf : elle doit
  donner la même chose que le rendu.
- **Polices des textures canvas** : une police chargée en CSS n'est pas garantie dans le canvas 3D de chaque onglet.
  Certains morceaux sortaient avec la police de secours (texte maigre et espacé) → charger les `FontFace` depuis
  `public/fonts` et attendre (`delayRender`) avant de monter le monde 3D (`fonts3d.ts`).
- **Téléphone en 3D** : `rboxSoft` étiré arrondit les coins bien plus que l'écran, qui semble flotter → géométrie à rayon
  fixe (`rboxPhone`) et coins d'écran arrondis par un masque `destination-in`. Tenu de profil à l'oreille, il ressemble à un
  stylo → le tenir sur la poitrine, écran face caméra, main derrière l'écran.
- **Enfant** : un adulte réduit reste un adulte → proportions et visage d'enfant, plus une caméra en plongée (regard
  d'adulte).
- **Objet tenu en main** : l'orienter le long de l'avant-bras (`setFromUnitVectors`) marche. Le poser en frère du bras
  (même parent, position calculée) se règle plus facilement.
- **Ouverture** (09/12) : pas d'image noire ni d'éclair blanc fort sur les premières images. La 1re image est la
  couverture TikTok par défaut, et le crash test la compte comme un plan noir → visage lisible dès l'image 0, éclair ≤ 0,3.
- **Squash & stretch sur un objet lancé** (curseur de toise) : il peut le projeter jusque dans les sous-titres → amortir
  et vérifier la trajectoire image par image. Clés de texture `useTex` uniques dans tout le projet (une clé partagée par
  deux plans affiche la mauvaise texture).
