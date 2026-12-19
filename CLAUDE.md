# ArzaUI — vidéos TikTok ARZA (métacognition)

Règles à appliquer à CHAQUE nouvelle vidéo, sans qu'on ait à les redemander.
Bilan tiré des vidéos déjà faites (conformisme → effet Mandela) : voir « Leçons » plus bas.

## Rythme TikTok (le plus important)
- **La voix donne le tempo.** Pas de durée fixe imposée si elle crée des blancs : les phrases s'enchaînent
  (≈ 5 frames entre deux phrases), et l'animation est calée sur la voix (horloge `warp()`).
  Si le brief impose une durée, on remplit avec la voix (`TEMPO` 0,94–1,07 dans `align-dyn.py`), jamais avec du silence.
- **Hook dès la frame 0** : action déjà en cours, texte à l'écran à la frame 2–3, voix à la frame 3.
  Le visage du héros (ou l'objet du hook) doit être lisible dès la 1re image : rien devant lui, pas de flou au premier plan.
- **Un plan toutes les ~0,8 à 1,5 s.** Coupe franche à chaque groupe de mots (≥ 22 frames d'écart) **et à chaque
  début de phrase**, avec un autre angle à chaque coupe (orbite, rapprochement, plongée).
  Tout changement de plan « de base » (`cameraAt`) doit tomber pile sur une coupe (vérifier avec `unwarp`).
- **Coups de zoom** brefs sur chaque mot-clé, **petit « snap »** d'entrée de plan ; atténués (×0,15–0,25) sur les plans
  à lire (bulles, boutons) pour ne pas couper le texte.
- **Sous-titres mot par mot** : 1 à 3 mots à la fois, gros (Montserrat 900, majuscules, contour noir),
  qui claquent pile sur le mot prononcé (spring damping 200, 5 frames). Mots-clés en couleur de marque.
  Beaucoup regardent sans le son : le texte doit raconter l'histoire à lui seul.
- **Son sur chaque coupe** (souffle très léger) et sur chaque temps fort. Voix + bande-son à **-14 LUFS**.
- Vérifier une planche d'images clés avant chaque rendu complet ; corriger cadrage et lisibilité.

## Identité ARZA
- **Depuis le 30/11 : style « studio premium »** (section plus bas). Palette **selon le sujet** (choix de l'utilisateur) :
  **Indigo Pop** par défaut, **Nuit & Or** pour les sujets sombres ou dramatiques. Mots-clés sur une pastille de la
  couleur d'accent de la palette. (Jusqu'au 29/11 : rouge `#FF2B2B` et noir `#0D0D0D` — ne plus l'utiliser.)
- **Fin en boucle** : les dernières images se fondent dans la couleur d'accent d'où part l'ouverture en cercle (TikTok rejoue sans couture).
- Jauge **ROAD TO 1000** (version « verre » aux couleurs de la palette), avec le nombre d'abonnés actuel : **178** (à mettre à jour quand l'utilisateur le donne).
- Fin standard : 2 boutons `<Html>` (1 = rouge, 2 = blanc), bannière rouge avec reflet (texte donné par le brief,
  par défaut « ABONNE-TOI POUR PIRATER TON CERVEAU 🧠 »), jauge qui démarre ~1 s après « Et toi ? ».
- Pas de glitch, pas de flash agressif, pas de violence montrée. **Exception** : si le brief demande un glitch,
  il reste propre et local (tranches décalées, léger décalage rouge/cyan, scintillement) — jamais plein écran.
- Personnages : pâte à modeler lisse (`components/Clay.tsx`, matière satinée), ambiance « Cali » sombre et cinéma.

## Qualité d'image (acquise, à garder)
- Couche 3D en **pleine résolution** (`--scale=1`), `--crf=12`.
- Ombres douces (`ThreeCanvas shadows` + `<Shadowed>`), projecteur zénithal `castShadow` 2048.
- Post-traitement : N8AO (occlusion), DepthOfField, Bloom, ToneMapping ACES, SMAA, Vignette.
- Grain de film léger ajouté dans ffmpeg (graine fixe), export final ~35 Mb/s (`-crf 14 -maxrate 35M -preset slow -tune film`).
- Pas de flou de mouvement (rendu ×3 plus long sans GPU).

## Technique (machine sans GPU)
- Remotion 4 + React Three Fiber. Animation 100 % déterministe (`useCurrentFrame`, `interpolate` borné,
  `spring` damping 200, `random(seed)` de Remotion ou `hash()` entier ; jamais `Math.random`, jamais d'animation CSS).
- Textures dessinées (bruit de télé, texte de bulles, ballon…) : canvas/DataTexture calculés depuis la frame, police
  système `Inter` 900 (toujours disponible, contrairement à Montserrat dans le canvas 3D).
- `<Html>` de drei : toujours via `GatedHtml` (`common.tsx`) — montage différé + `delayRender` par frame.
  Il abandonne l'attente au bout de ~240 rAF : un `<Html>` hors champ ne doit plus jamais bloquer le rendu.
  Masquer soi-même un `<Html>` qui sort du champ à une coupe (`visible={… && frame < KEY.x}`).
- **Rendu** (une tâche de fond est coupée au bout de 2 h ; ~6,5 s par image, soit ~16 min pour 150 images) :
  1. **Morceaux de 150 images** (depuis le 03/12 : la machine a redémarré en plein rendu) — une seule tâche de fond,
     `timeout` 7 200 000 ms : `export CHUNK=150 && (for k in 1 2 3 4 5; do ./render-3d.sh $k || exit 1; done) > out/render.log 2>&1`
     (un morceau = `ok out/partK.mp4` dans le log). Après un redémarrage, relancer la même commande : les morceaux
     complets sont sautés, on ne perd qu'un morceau (~16 min). Au-delà de ~1 000 images, deux tâches de fond.
  2. `CHUNK=150 ./finish.sh` (**même** `CHUNK`) : assemble les morceaux (réencodés, robuste), alerte si image figée, rend
     la couche textes + audio (ProRes 4444) via `assemble.sh`, fabrique `out/planche.png` et mesure le LUFS. Vérifier la planche **avant** d'envoyer.
  Sur une machine avec GPU : `npm run render`.
- **Navigateur de rendu** (11/12, nouvelle machine) : le Chrome complet (`/opt/pw-browsers/chromium`, Chrome for Testing 158)
  sortait ~10 % d'images en mosaïque (un bloc de l'image répété) ou vides → rendre avec
  `/opt/pw-browsers/chromium_headless_shell` (défaut de `render-3d.sh`, `assemble.sh`, `stills.mjs` dans `temps-ecran-3d/`),
  2× plus rapide. Il ne fait pas confiance au proxy HTTPS : pas de police Google téléchargée (`loadFont`) dans les rendus
  par couches, Montserrat installée sur la machine à la place (`Overlay.tsx`). Repérer les images en mosaïque :
  écart minimal entre l'image et elle-même décalée de 40–240 lignes, divisé par son écart-type (< 0,12 = mosaïque).
- Si un rendu échoue, lire la fin du log (souvent un `delayRender` : `<Html>` hors champ) et ne refaire que le morceau fautif
  (supprimer `out/partK.mp4` puis relancer la boucle).
- **Livraison** : la vidéo finale est envoyée dans le chat (`SendUserFile`, affichage `render`), **plus la copie légère
  `*-tiktok.mp4`** (~20 Mo, faite par `finish.sh`) en pièce jointe (`display: attach`) pour que l'utilisateur l'enregistre. Ensuite commit + `git push` de la branche
  (le dépôt est sauvegardé sur GitHub ; les vidéos de `out/` ne sont pas versionnées).
- Voix : ElevenLabs (voix « Paul » RAFNgKBJ8SavtpwF6uUV, `eleven_v4`, **1 seule prise**), alignée mot par mot avec
  faster-whisper (`align-dyn.py`). Si ElevenLabs est saturé : relance programmée 1–2 min plus tard (`send_later`) ;
  en dernier recours voix locale (piper `fr_FR-tom-medium`), remplacée dès que possible.
- `align-dyn.py` : la ponctuation isolée (« , : , ? ») ne décale plus le calage ; ancres `[frame vidéo, frame d'animation]`
  sur chaque début/fin de phrase et sur les mots-clés (`at("c3", "mot")`). La phrase CTA « Et toi ? » s'appelle
  `CTA_FROM` dans `timeline.ts` (son id dépend du nombre de phrases : penser à `Mandela.tsx`/jauge).
- Projet modèle le plus récent : **`biais-optimisme-3d/`** (style studio premium, voir plus bas ; ancien style rouge et noir :
  `effet-mandela-3d/`). Copier `align-dyn.py`, `assemble.sh`, `render-3d.sh`, `finish.sh`, `check-cams.ts`, `stills.mjs`,
  `src/`, puis réécrire `script.json`, `timeline.ts`, `Scene.tsx`, `Overlay.tsx`, `Composition.tsx`.
  `node_modules` : lien dur `cp -al ../biais-optimisme-3d/node_modules node_modules`.

## Blender (installé le 28/11, à la demande de l'utilisateur)
- Blender 5.2.5 LTS dans `/opt/blender` (`blender` dans le PATH). Si absent (machine neuve) : `tools/install-blender.sh`.
- Sans GPU : **Cycles sur CPU** (vraie lumière volumétrique, ombres douces, matière argile avec subsurface).
  Mesures (`tools/blender-test.py`) : 1080×1920 à 32 échantillons ≈ 50 s/image ; **720×1280 à 16 échantillons +
  débruiteur ≈ 11 s/image**, puis agrandi en 1080×1920 (lanczos) quasi identique → ~2 h pour 600 images, comme le
  pipeline actuel. Rendre par morceaux (tâches de fond ≤ 2 h).
- EEVEE fonctionne via Mesa logiciel (~28 s/image) mais avec du grain en damier : à éviter.
- Autre usage : modéliser de meilleurs décors / objets dans Blender (Python `bpy`) et les exporter en `.glb`
  (`bpy.ops.export_scene.gltf`) pour les charger dans les scènes React Three Fiber (aucun coût de rendu en plus).

## Autres logiciels 3D (demandés le 28/11)
- **Godot 4.7.2** installé (`godot`, script `tools/install-godot.sh`) : moteur de jeu libre ; utile pour des prototypes
  interactifs, pas meilleur que Blender pour nos vidéos.
- **Unreal Engine** : impossible ici (téléchargement Linux derrière un compte Epic, 40–100 Go alors que le disque
  n'a que quelques Go libres, rendu qui exige une vraie carte graphique). À installer sur le PC de l'utilisateur.
- **Roblox Studio** : uniquement Windows / macOS (Linux non supporté officiellement), compte Roblox requis : impossible ici.

## Production quotidienne (demandée par l'utilisateur)
- **Arrêtée le 07/12 à la demande de l'utilisateur** (« Fait plus de vidéo fait que le jeu ») : plus de vidéos, seulement
  le jeu Roblox (section suivante). La tâche programmée « Vidéo ARZA du jour » (`trig_01VcUYVaNbQTz7Cqakb7ws9E`) est
  **en pause**, pas supprimée : ne la réactiver que si l'utilisateur redemande des vidéos. Le reste de cette section ne vaut
  que dans ce cas.
- Une nouvelle vidéo **chaque jour avant 17h50 (heure de Paris)**, du même style et **meilleure que la précédente**.
  Une tâche programmée relance cette session à 13h14 (Paris) : il faut ~4 h (scène + planche ~1 h, rendu ~2,5–3 h).
- Sujet : brief de l'utilisateur s'il y en a un, sinon le premier sujet non fait de `SUJETS.md`.
- `JOURNAL.md` : après chaque vidéo, noter ce qui est mieux, les défauts restants et l'objectif du lendemain ;
  la vidéo suivante corrige d'abord ces défauts.
- Agents d'aide (`.claude/agents/`) : `scenariste-arza` (sujet + script + mise en scène) et `critique-planche`
  (relit la planche d'images et liste les défauts avec corrections). Toujours faire critiquer la planche avant le rendu.

## Jeu Roblox « Néon Simulator » (priorité unique depuis le 07/12) — projet `roblox-neon-simulator/`
- Demande : jeu Roblox complet et fonctionnel ; simulateur, style néon, multijoueur (10 joueurs), PC + mobile.
- Règles de l'utilisateur, dans chaque fichier : Luau moderne ; séparation client/serveur (le serveur valide tout,
  RemoteEvents dans ReplicatedStorage) ; map, objets et interface créés en code (`Instance.new`) ; DataStoreService dans des
  `pcall`, sauvegarde à `PlayerRemoving` et `BindToClose` ; boutons mobiles ; code complet, jamais « ... » ; commentaires en français.
- Format : pour chaque fichier, nom, type, emplacement et code complet ; puis arborescence Explorer, réglages Studio, étapes
  de test, erreurs fréquentes et corrections.
- Méthode : une étape à la fois, **attendre le retour de l'utilisateur avant d'ajouter des fonctionnalités** ; une erreur de
  la fenêtre Output → corriger le fichier entier et le renvoyer complet.
- Pas de Roblox Studio ici (Linux) : le jeu ne peut pas être lancé, le code se relit à la main.
- Étape 1 (MVP) livrée le 07/12 : miner les cristaux → vendre l'énergie sur la zone verte → acheter Puissance et Sac →
  rebirth (gains ×2, ×3…).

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

## Leçons (défauts déjà rencontrés — à vérifier sur chaque planche)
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

## Nouveau style « studio premium » (demandé le 29/11 : fin du rouge et noir)
- La vidéo « coûts irrécupérables » (29/11) est la dernière en rouge et noir. Ensuite : style « studio premium »,
  projet d'essai `studio-premium/` (à copier comme modèle pour la 3D : `src/Studio.tsx`, `src/theme.ts`, `src/components/ClayV2.tsx`).
- Studio : fond arrondi (cyclo, pas d'horizon), halo peint derrière le personnage, softbox chaude qui projette des
  ombres douces, grand panneau de face (RectAreaLight), contre-jours colorés, ombres de contact (`ContactShadows`),
  tone mapping NEUTRAL (couleurs fidèles), bloom léger, formes 3D brillantes qui flottent (motion design).
- Personnage v2 (`ClayV2`) : cheveux, oreilles, nez, joues, yeux avec reflet, sweat à capuche (cordons, écusson), mains
  avec pouce, baskets. Même cinématique inverse que `Clay`.
- Motion design 2D : police Outfit 800/900, titre qui monte derrière un masque + soulignement tracé à la main,
  sous-titres mot par mot avec mot-clé sur une pastille de la couleur d'accent, jauge « verre » (dégradé, compteur,
  bouton qui se valide), ouverture en cercle.
- Trois palettes (`theme.ts`) : Crème & Corail, Nuit & Or, Indigo Pop. **Choix de l'utilisateur (29/11) : selon le
  sujet — Indigo Pop par défaut, Nuit & Or pour les sujets sombres ou dramatiques** (Crème & Corail en réserve).
- **En copiant un projet modèle** : renommer la composition partout (`src/Root.tsx`, `stills.mjs`, `assemble.sh`,
  `package.json`) sinon `finish.sh` échoue (« Could not find composition »). Projet le plus récent : `biais-optimisme-3d/`
  (21,8 s : nuage-personnage avec badge « 90 % » (`src/weather.tsx` : `Cloud`, `Rain` instanciée, `Umbrella`, `Puddle`),
  parapluies tenus à pleine main (`lGrip`/`rGrip`), lumières d'histoire, bulles de pensée 2D, sons qui suivent l'averse ;
  avant : `effet-barnum-3d/`, ticket dont le texte est une texture canvas **redessinée à chaque image** (mots surlignés
  au rythme de la voix avec `W()`, lettres qui ondulent), pluie de 26 tickets balistiques, trois personnages, main ouverte ;
  `aversion-perte-3d/`, pièce géante + balance qui tombe du plafond ; `effet-ancrage-3d/`, prix via `pxPerM`).
- **Projet modèle du style premium : `biais-optimisme-3d/`** pour une vidéo courte (mêmes fichiers) ; pour un récit d'1 min : `biais-survivant-3d/` (1 min en récit : caméras `aim()`/`face()`/`obj()` + `check-cams.ts`, temps forts lus mot à mot avec `W("c4", "ailes")` (warp = identité), objets Kenney, musique `make-music.py`, polaroïd, tableau 2D ; avant : `effet-zeigarnik-3d/`, `effet-halo-3d/`) (copier tout sauf `out/`, `public/voix*`, `src/voice.json`,
  puis réécrire `script.json`, `timeline.ts` (KEY, SHOTS, shotCam), `Scene.tsx` (poses, décor), `Overlay.tsx` (éléments 2D),
  `Composition.tsx` (sons), `make-audio.py`). `node_modules` : `cp -al ../biais-survivant-3d/node_modules node_modules`.
- Motion design 2D accroché à la 3D : `project(point3D, frameVidéo)` (timeline.ts) donne la position écran ; `Anchored`
  (Overlay.tsx) place l'élément, l'agrandit selon la distance et le garde à 36 px des bords (`w` = largeur estimée).
  Vérifier les positions avant le rendu (script de projection) : rien dans les 25 % du haut (sous-titres) ni sous 75 %.
- Sous-titres : un mot-clé de plusieurs mots (*EFFET DE HALO*) reste en un seul groupe et une seule pastille ;
  la ponctuation finale orpheline (« : », « . ») est retirée ; le mot reste blanc à contour tant que la pastille s'ouvre.
  Un groupe qui resterait < 10 images à l'écran (« C'EST », « SUR ») est rattaché au suivant (`align-dyn.py`, ≤ 4 mots).
- Deux personnages côte à côte en vertical : à ~0,8 m l'un de l'autre, caméra à 3,7–4 m (fov 44), bras écartés ≤ 0,32 m.
- Les décors restent possibles (posés dans le studio, aux couleurs de la palette).

## Boîte à outils (installée le 30/11, à la demande de l'utilisateur : « utilise tout, installe tout »)
- **Crash test de rétention** : `python3 tools/audit-retention.py out/<video>.mp4 <dossier-projet>` → note /100 + défauts
  + graphique `<video>-audit.png` (accroche, coupes, zones mortes, blancs de voix, sous-titres trop brefs, longueur de la
  fin, LUFS). **À lancer sur chaque vidéo avant l'envoi** ; viser ≥ 90. Notes : biais d'optimisme 92, Barnum 90, effet d'ancrage 91, biais du survivant 97 (1 min), Zeigarnik 96, halo 83, coûts irrécupérables 70, Mandela 82.
- **Voix sans blancs** (`align-dyn.py`) : une pause > 0,26 s à l'intérieur d'une phrase est raccourcie (`MAX_PAUSE`) ;
  les « … » restent (silences voulus). Fin courte : `CTA_HOLD = 50` (l'appel à l'action ≤ 18 % de la vidéo).
- **Bruitages réels CC0** : `assets/sfx-kenney/` (packs Kenney, domaine public, usage commercial OK) : pluck/drop (pop),
  glass (boucle qui se ferme), confirmation (succès), question (« ??? »), tick (horloge), handleCoins (paiement),
  impactPunch (tampon), cloth (couette), bookFlip (papier), jingles PIZZI/STEEL (dénouement). Copier ceux qu'on utilise
  dans `public/sfx-k/` et les jouer avec `<At name="k:nom" />` (Composition.tsx). Ne pas utiliser le dossier `wow/` de
  soundcn (sons d'un jeu commercial, sous droits).
- **Skills Remotion officiels** dans `.claude/skills/` (remotion-best-practices, remotion-markup : light leaks
  `@remotion/effects`, surlignages dessinés `@remotion/rough-notation`, transitions, Lottie, sfx…). Les lire avant
  d'ajouter un effet.
- **Connecteurs** (état au 30/11) : ElevenLabs = à reconnecter par l'utilisateur (droits) + recharger des crédits (voix
  Paul) ; OpusClip = offre gratuite, pas d'accès API (pas de score de viralité) ; Composio/YouTube = connecté (recherche
  de la niche, stats des Shorts) ; Composio/TikTok = demande une appli développeur TikTok côté utilisateur ; musique
  générée (vidIQ, ElevenLabs Music) = à connecter ; Adobe Enhance Speech = demande une fenêtre interactive.
- **Leçons de la niche** (49 Shorts FR « psychologie / biais » les plus vus depuis juin 2025) : les situations vécues à la
  2e personne marchent le mieux (« Quand ton crush te dit salut », « Pourquoi tu bâilles quand ton pote bâille »), les
  tests interactifs retiennent (« Dis la couleur, pas le mot », « Ne pense surtout pas à un ours blanc »), et les formats
  très courts (6–16 s) sont les plus vus. → Accroche = une situation vécue ou un mini-test ; viser 18–25 s.

## Kit vidéo (installé le 01/12, à la demande de l'utilisateur : « installe tout ce qui est favorable »)
- **Machine neuve** : `bash tools/install-video-kit.sh` réinstalle tout (outils système, Python, Node, polices, voix piper,
  node_modules du modèle), en ~3 min, relançable sans risque. Blender / Godot : leurs propres scripts.
- **Effets 2D prêts** (`effet-zeigarnik-3d/src/kit.tsx`, démo `npm run kit` → `out/kit-*.png`) : `LottieEmoji` (emoji
  animés Noto, copier `assets/lottie-noto/<code>.json` dans `public/lottie/`, créditer « Google Noto, CC BY 4.0 »),
  `Surligne` / `Souligne` / `Entoure` (feutre dessiné à la main, `@remotion/rough-notation`), `FlecheDessinee`
  (`@remotion/paths`), `Rayons` (`@remotion/starburst`), `FlashLumiere` (light leak chaud), `flotte` (bruit de Perlin).
  Aussi installés à la même version (4.0.543) : transitions (`TransitionSeries`, fade/slide/wipe), shapes, layout-utils
  (`fitText`), animation-utils, captions, media-utils, gif, fonts, motion-blur, effects. Tout est piloté par la frame.
- **Objets 3D** : `assets/models-kenney/` (CC0 : 140 meubles, 200 aliments) via `KenneyProp` (`src/kit-3d.tsx`,
  démo `npm run kit3d`) : taille en mètres, recentré, finition pâte satinée, `recolor` par matière. **Jamais de
  `<Suspense>` à soi dans `<ThreeCanvas>`** (le sien attend le chargement ; sinon image vide). HDRI de studio CC0 :
  `assets/hdri/` (`<Environment files=… environmentIntensity={0.4} />`, reflets). Outils : `gltfjsx`, `gltf-transform`.
- **Musique à vrais instruments** : `python3 tools/make-music.py public/sfx/music.wav --duree 25 --parties
  "doux@0,nuit@10.3,dore@18.4"` (fluidsynth + soundfont General MIDI FluidR3 ; humeurs doux / nuit / dore / tension,
  changement calé sur la mesure, −20 LUFS). À préférer à la musique synthétique de `make-audio.py`.
- **Polices** : `assets/fonts/` (21 TTF libres : Outfit, TikTok Sans, Fredoka, Poppins, Rubik, Baloo 2, Titan One,
  Lilita One, Luckiest Guy, Bebas Neue, Anton, Archivo Black) installées sur la machine → utilisables dans le canvas 3D.
- **Son et analyse** : sox, rubberband (étirement sans changer la hauteur), pedalboard (EQ, compression, réverbération
  de qualité), pyloudnorm, mediainfo, OpenCV + PySceneDetect ; yt-dlp (vidéos de référence) ; potrace (dessin → SVG).
- Le crash test signale aussi le **plan le plus sombre** (téléphone en plein jour : < 60/255 = trop sombre ; la nuit de
  Zeigarnik descend à 69).

## Clips de live (vidéos de l'utilisateur, style comptes de clips de streamers FR) — projet `clip-live/`
- Ce n'est pas le style ARZA : **pas de bruitages ajoutés** (ni boom, ni whoosh, ni pop, ni mèmes), pas d'emojis qui surgissent,
  pas de secousses. L'utilisateur a trouvé la version « pleine d'effets sonores » nulle.
- Son d'origine seul (compressé puis normalisé à −14 LUFS), blancs coupés (`prep.py`, liste `KEEP`), passage en 1080×1920.
- Quelques zooms **doux** sur la facecam pendant les vraies réactions (fou rire, « oh non »), entrée/sortie lissées.
- Sous-titres sobres par petites phrases (2 à 5 mots), Montserrat 900 blanc contour noir, centrés à la jonction
  facecam / jeu, un seul mot-clé en jaune au maximum ; petit titre en haut les 2–3 premières secondes, en minuscules.
- Vérifier la transcription (voix basse = erreurs) et demander à l'utilisateur les phrases douteuses.

## Animation 2D rétro années 1950 (demandée le 01/12) — projet `gardien-phare-2d/`
- Ce n'est pas le style ARZA (ni 3D, ni pâte à modeler, ni studio). Rôle : directeur artistique + monteur.
- Style, **mot pour mot dans chaque prompt d'image ou de vidéo** : « Nostalgic hand-drawn 2D animation inspired by classic
  1940s–1950s fairy-tale films and traditional Japanese animation. Delicate pencil outlines, hand-painted watercolor
  backgrounds, soft film grain, warm faded colors, expressive characters, poetic atmosphere, fluid animation, vertical 9:16. »
  Interdits : 3D, rendu photo, personnages ou logos existants, texte dans l'image. Une image hors style se refait.
- Outils : ElevenLabs (images clés, animation des plans, voix off française) en **prévenant avant chaque génération
  coûteuse** ; Python + ffmpeg pour le montage (Ken Burns, parallaxe, grain, vignettage, fondus, sous-titres) ;
  **ne rien installer**. Le skill « video-making » demandé n'existe pas dans la session (cherché le 01/12).
- Étapes, **avec l'OK de l'utilisateur entre chacune** : 1 sujet/durée/voix → 2 mini-scénario (accroche en 2 s, twist)
  → 3 fiche perso fixe réutilisée dans chaque prompt → 4 images clés une par une → 5 animation de chaque plan (vidéo
  ElevenLabs ou zoom/pan lent + grain en Python, 24 fps) → 6 voix off puis montage → 7 export MP4 1080×1920 envoyé en fichier.
- Choix de l'utilisateur pour le 1er film : « Le gardien du phare », au moins 60 s avec **30 à 40 plans**, voix off oui.
  Scénario et avancement : `gardien-phare-2d/SCENARIO.md`. Réponses courtes, montrer les résultats.
- Chaîne prête (01/12) : `shots.py` (fiche perso + 35 prompts), `montage.py` (Ken Burns + parallaxe, flamme, faisceau,
  pluie, éclairs doux, brume, vagues, sépia qui garde le rouge, grain « en deux », sous-titres FreeSerif italique),
  `timing.py` (voix → plans + sous-titres, faster-whisper sur un tableau numpy : PyAV refuse `metadata_errors`),
  `son.py` (prep voix, musique `make-music.py` nuit/tension, ambiances synthétisées, −14 LUFS, mux). Rendu ~1,2 s/image
  par processus → 4 parts en parallèle (~8 min pour 67 s).
- ElevenLabs (01/12) : les outils « creative » marchent mais le compte est au forfait gratuit **épuisé** (36 crédits
  restants sur 10 000) ; `estimate_only` est gratuit ; la vidéo IA exige un forfait payant ; `account_get_usage` refuse
  (droits). Toute génération payante attend l'accord explicite de l'utilisateur (refusée sinon).

## Film 3D Blender « Le gardien du phare » (02/12) — projet `gardien-phare-3d/`
- Choix de l'utilisateur (01/12, après le scénario 2D) : **en 3D, avec Blender (« plus réaliste »)** et **voix locale gratuite**
  (piper `fr_FR-tom-medium`, `--length_scale 1.16 --sentence_silence 0.38`, ~72 s). ElevenLabs était à 36 crédits.
- **Sans musique** (demande de l'utilisateur, 02/12) : `python3 son.py mix` puis `python3 son.py mux` ne mélangent plus que
  la voix et les ambiances (mer, pluie, vent, tonnerre, allumettes, pas, tic-tac, pellicule) ; `mix --avec-musique` la remet.
- Chaîne : `lib3d.py` (matières, primitives, personnages), `scene.py` (décors + 35 plans, rendu d'images fixes
  `P##.png` + profondeur `D##.png` + `meta.json` des positions à l'écran), `montage.py` (parallaxe par la profondeur,
  faisceau/flamme/vapeur/vagues posés grâce à `meta.json`, sépia qui garde le rouge, sous-titres), `timing.py`, `son.py`.
  `blender -b --factory-startup -P scene.py -- --shots 1-35 --scale 0.25 --samples 10 --out renders/test` = planche
  (~7 min) ; final `--scale 1.0 --samples 20` (1242×2208) ≈ 2,8 min par plan → rendre par moitiés (tâches ≤ 2 h).
- **Personnages en métaballes** (corps d'un seul tenant, style marionnette d'animation en volume) avec cinématique
  directe maison (`Person.set(...)`, poses en degrés) ; tête et visage en maillages (yeux, paupières, sourcils, bouche
  en arc), tête ×1,28 pour la lisibilité. Une ELLIPSOID de métaballe : `size_x/y/z` = facteurs d'échelle (pas des
  longueurs) ; rayon visible ≈ 0,575 × `radius` (seuil 0,6, raideur 2). Les personnages regardent −Y au repos :
  `facing(a, b)` donne l'angle ; `portrait(p, dist, az, el)` cadre dans le repère de la tête (gros plan ≈ 0,9–1,2 m).
- Pièges Blender 5.2 (Cycles CPU) : sans caustiques, **une vitre bloque toute lumière** → matière vitre transparente
  pour les rayons d'ombre (Light Path « Is Shadow Ray ») ; les lampes se voient à travers le verre → `visible_camera`,
  `visible_transmission`, `visible_glossy` à False ; la mer « Ocean » générée part d'un coin (−80…+400 m pour
  160 m × 3) → décaler l'objet ; un ciel maison (dégradé + soleil + étoiles + nuages) évite les noms de paramètres du
  ciel physique qui changent ; profondeur = émission 0,2/distance en vue « Raw », 16 bits, demi-résolution.
- Salle de la lanterne (rayon 1,75 m, lentille 0,5 m au centre) : placer les personnages sur l'anneau libre (`ring()`),
  caméra le long de la tangente ; sinon la lentille ou l'autre personnage bouche le cadre. En gros plan, cacher l'autre.

## Bonnes pratiques Remotion (skill officiel `remotion-best-practices`)
- Mouvement seulement avec `useCurrentFrame()` + `interpolate()`/`spring()` ; jamais de `transition`/`animation` CSS.
- Conversions secondes → frames avec `fps` de `useVideoConfig()` ; fichiers dans `public/` + `staticFile()`.
- Garder `useCurrentFrame()` dans le plus petit composant qui en a besoin (moins de re-rendus).
- Polices Google via `@remotion/google-fonts` (déjà le cas pour Montserrat) ; paquets Remotion à la même version exacte.

## Jeu 3D « PHARE : Nuit de tempête » (12–13/12, demande : « un jeu réaliste… très bons graphismes ») — `phare-tempete/`
- Jeu à la 1re personne dans le navigateur (PC clavier/souris + mobile tactile), three.js 0.187 en un seul `game.js`
  (esbuild). Publié en Artifact : https://claude.ai/artifact/2KL4Dr6VfiHs2q7JTobois — pour garder le lien, republier
  `dist/index.html` avec `files` (`game.js`, `assets/models/*.json`, `assets/tex/*.webp`).
- Scénario : île de Kerlé, 23 h 47, foudre, 5 min avant que le chalutier « Marie-Jeanne » touche le récif. 8 étapes :
  groupe vide → jerrican (hangar à bateaux) → plein → lanceur (mini-jeu de timing) → tour → ampoule de rechange →
  la poser → levier ; fin « Équipage sauvé » (distance, temps, record) ou « Naufrage ».
- Chaîne : `python3 tools/fetch-assets.py` (Poly Haven, CC0 → `raw/`) → `node tools/optimize.mjs` (→ `public/assets` :
  GLB meshopt, textures webp) → `node tools/build.mjs` (→ `dist/`, `DEV=1` = non minifié).
  Test complet : `node tools/probe.mjs tools/partie-test.json <dossier> 960 540 medium` joue toute la partie (8 étapes,
  victoire, puis naufrage) par `window.__phare` et sort une image par étape. Images comparables : éclairs coupés
  (`P.lightning.next = 1e9; P.lightning.pulses = []`) — une image « plus claire » venait d'un éclair.
- Hébergeur Artifact : `.glb` refusé (servis : html, css, js, json, images, polices, médias) → modèles livrés en
  `assets/models/<nom>.json` = `{"glb": base64}` ; images décodées en mémoire (`createImageBitmap`, plugin GLTFLoader),
  aucune URL `blob:` à charger. Vérifié dans le vrai lecteur : fetch, wasm (meshopt), webp, aucune violation de CSP ;
  le WebGL n'y est pas testable (coupé dans la vérification).
- Leçons : lampe torche à 45 cd = n'éclaire rien → 240 cd, `decay` 1,3, atténuée près des murs (rayon contre les
  collisions) + petite lumière de rebond sur la main ; un cylindre fermé ferme la pièce (couvercle du parapet de la
  lanterne à 1 m : « sol rouge », levier caché) → `openEnded` ; verre « transmission » des GLB = noir en main et un rendu
  de scène en plus par image → verre transparent simple au chargement ; reflet de la lune = tache blanche sur la mer
  (bloom) → plafonner le spéculaire direct de l'océan ; HUD masqué pendant les fins (`hud.cinema()`) ; panneau titre
  coupé sur les écrans bas → `margin: auto` + seuil 600 px, tester 960×540, 844×390 et 390×844.
- Reste à voir sur un vrai appareil : son, commandes tactiles, fluidité sur téléphone. Falaises un peu « plateaux ».

## Site « Zymi » (13/12, demande : restaurant de « pâté » d'origine grecque, « pas trop IA », « très premium ») — `site-zymi/`
- Compris « pâtes » : restaurant fictif de pâtes grecques faites main (Ζύμη = « la pâte »), rue Saint-Maur à Paris. Nom,
  histoire (Eleni, Despina, Olympos de Karpathos), adresse, téléphone (01 99 00 27 14, plage réservée à la fiction) et prix
  inventés, signalés en pied de page : les remplacer dès que l'utilisateur donne les vrais.
- Artifact : https://claude.ai/artifact/TmbWksR92sSfPuMwuZVtAN — republier `site-zymi/index.html` (même chemin) pour garder le lien.
- Version 1 (13/12) : une seule page sans photo, drap brodé et pâtes dessinés en SVG par le script. GFS Didot + Commissioner
  (Google Fonts) ; statut « ouvert / fermé » à l'heure de Paris (`Intl.DateTimeFormat`).
- **Version 2 (14/12, demande : « plus beau, plus pro, tu dois générer les images »)** : 7 photos (mains qui roulent les
  makarounes en plein écran, hilopites qui sèchent, village, salle, makarounes, giouvetsi, mezze), recadrées en WebP dans
  `site-zymi/img/` (2,1 Mo) et publiées avec `files` (`img/…`). En-tête transparent sur la photo d'accueil, lin ensuite
  (IntersectionObserver) ; photo verticale sur téléphone et écran portrait. Pied de page : « les photos sont générées par IA ».
- Génération d'images : **Gemini Nano Banana 3 via Composio** (`GEMINI_GENERATE_IMAGE`, compte instantané payé sur le
  portefeuille Composio : 0,47 $ les 7 ; images carrées seulement, 4K pour l'accueil, 2K pour les autres, puis recadrage).
  Canva génère bien mais refuse l'export en haute définition (« Not allowed to access design ») ; ElevenLabs n'a plus de crédits.
- Vérification locale : Playwright avec les polices Google servies depuis le disque (`page.route`), largeurs 1440, 1024, 700,
  400 et 390, thème clair et sombre. Défaut corrigé : la queue du « η » de Didot touchait le texte sous le titre (marge ≥ 34 px).
  Photos en `loading="lazy"` : dans une capture pleine page, forcer `loading = 'eager'` et `decoding = 'sync'` puis attendre
  `img.decode()`, sinon les cadres sortent vides.

## Rendre un Artifact public (13/12, demande : « rend le jeu public sans besoin de se connecter »)
- Claude ne peut pas changer le partage d'un Artifact : seul le propriétaire le fait, dans un navigateur (pas depuis l'appli
  Claude iOS/Android), avec « Share » en haut de la page → « Who has access » → « Anyone with the link ». Le lien s'ouvre
  alors sans compte Claude. Ensuite, Claude doit demander l'accord de l'utilisateur avant de modifier l'Artifact (une fois par
  conversation). Les Artifacts qui se connectent à d'autres sites ne peuvent pas être partagés ainsi.
- Autre solution : le dépôt GitHub est public. GitHub Pages serait gratuit, mais l'API Pages est bloquée par le proxy :
  l'utilisateur doit l'activer lui-même dans les réglages du dépôt.

## SaaS « Devis Express » (16/12) — dépôt `zakariaharzallah94-cmyk/devis-artisans`, branche `claude/premium-tous-metiers`
- Tous les métiers (bâtiment, auto avec véhicule, services), tarifs de l'artisan, dictée, signature au doigt, relances,
  abonnement Stripe (essai 14 j sans carte, puis 19,99 €/mois ; variables dans `.env.example`), vrai PDF (@react-pdf/renderer).
  Pas encore fusionné dans `main` (attendre l'accord de l'utilisateur). Mode éco demandé : agent unique, réponses courtes.
- Aperçu cliquable : https://claude.ai/artifact/BXbn2Za7ZqvQhGWAnVBAvf — la vraie app regroupée par esbuild avec un chiffrage
  de démonstration (`devis-express-apercu/` : `next build` dans le dépôt pour le CSS, puis `node build.mjs`, test `node smoke.js <dossier>`).
  pdfkit exige `import.meta.url` (défini à `document.baseURI`) ; le bac à sable bloque téléchargement, partage, micro et `confirm`.
- Trois offres (16/12, « fais trois offres, inspire-toi de Dribbble ») : Essentiel 9,99 € (15 devis/mois), Pro 19,99 € (50),
  Illimité 29,99 € — prix proposés par Claude, à confirmer — dans `lib/offre.ts`. Un chiffrage IA = un devis, compté côté serveur
  (`compterDevis`, colonnes `offre`, `mois`, `devis_mois`) ; 3 prix Stripe (`STRIPE_PRICE_ESSENTIEL` / `_PRO` / `_ILLIMITE`), changement
  d'offre par le portail Stripe. Grille façon Dribbble : `components/Offres.tsx` (carte du milieu sombre « Recommandé »).
- **En ligne (18/12)** : `main` fusionné (82c8af7), Vercel `devis-express` (team `zakariaharzallah94-cmyks-projects`) →
  https://devis-express-phi.vercel.app (push sur `main` = déploiement). IA via `AI_GATEWAY_API_KEY`. Stripe relié en connecteur
  claude.ai (compte de **test** « SkinEssentiel » seulement) : 3 produits/prix EUR mensuels, webhook `customer.subscription.*`,
  portail par défaut (changement d'offre), `STRIPE_PRICE_*` et `STRIPE_WEBHOOK_SECRET` dans Vercel. Manquent : `STRIPE_SECRET_KEY`
  (l'API ne la donne pas : à coller par l'utilisateur dans Vercel).
- **Supabase (19/12)** : connecteur Composio actif ; projet `devis-express` (ref `yyqtsehcbhitniicvasb`, Paris `eu-west-3`, gratuit),
  `supabase/schema.sql` appliqué (migration `schema_initial` : devis, profils, abonnements), site_url `…/app` + liste de retours
  Vercel ; `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (sensible) dans Vercel.
  E-mails de confirmation = SMTP de Supabase (limité à quelques envois/heure) : brancher un vrai SMTP avant les vrais clients.


## Showreel « CV » en motion design (17/12, demande : « 15 s de motion design comme pour ton CV ») — `cv-motion/`
- Remotion 2D pur (DOM + SVG, pas de 3D WebGL) : 1080×1920, 60 i/s, 900 images, 120 BPM (un temps = 30 images). Rendu ~3 min
  (`npx remotion render src/index.ts CvMotion out/cv-motion.mp4 --concurrency=4 --crf=16 --x264-preset=slow --browser-executable=/opt/pw-browsers/chromium_headless_shell`).
- `./prep.sh` refait `public/` (polices, grain, `make-audio.py`) ; contrôle : `node stills.mjs out/x <images…>` puis `python3 planche.py out/x`.
- 6 scènes : balle qui rebondit → « CLAUDE. » (le point = la balle) ; fente à mots ; 4 compétences (courbe d'easing, morphing
  120 points, cube CSS 3D ombré par calcul, particules « CODE ») ; parcours (vrais projets) ; « 100 % CODE » ; fin qui se referme
  sur la balle (boucle). Chaque fin de scène = une transition différente (cercle, stores, ligne, tuiles, pastille).
- `Limiter` de pedalboard **ajoute du gain** (+5 à +10 dB) : limiteur maison à anticipation dans `make-audio.py`.
- Crash test : 80/100 (l'outil compte les volets comme un seul plan et le fond noir comme « sombre » ; pensé pour les vidéos à voix).

## Outils de gratos.app (18/12, demande : « va sur gratos.app, utilise tout ce qui peut être bien », sans questions)
- gratos.app = bibliothèque de 67 logiciels open source qui remplacent des logiciels payants, chacun avec un prompt d'installation.
- **HeliosGen** (images/vidéos IA via Kie.ai) : clone dans `/home/user/segfault42/heliosgen` (hors dépôt), `pnpm install
  --frozen-lockfile --ignore-scripts`, `NODE_USE_ENV_PROXY=1 pnpm exec next dev -H 127.0.0.1 -p 3017`. Clé Kie.ai = secret
  réseau de l'environnement (proxy, hôte `api.kie.ai`) + `KIE_API_KEY=proxy-injected` dans `.env.local`. Sans
  `NODE_USE_ENV_PROXY=1`, le `fetch` de Node ne passe pas par le proxy → Kie.ai répond « Unauthorized ». Image Nano Banana = 4 crédits.
  Guide débutant + analyse de sécurité : `outils-gratos/HELIOSGEN.md`. L'ordinateur de l'utilisateur n'était pas relié (Remote Control).
- **Hermes Agent** (19/12, l'outil « en H » de gratos.app : NousResearch/hermes-agent, MIT) : agent comme Claude Code, branchable sur
  FreeLLMAPI (`provider: custom`, `base_url: http://localhost:3001/v1`, `model: auto`) pour servir d'ouvrier gratuit
  (`hermes chat -q "…" --oneshot`). Cloné dans `/home/user/nousresearch/hermes-agent`, installé (accord de l'utilisateur, 19/12) dans
  `/home/user/nousresearch/hermes-venv` (`bin/hermes`, Python 3.14, 166 Mo). FreeLLMAPI lancé (`freellmapi/install.sh`, accord de l'utilisateur)
  et Hermes réglé dessus (`~/.hermes/config.yaml`, clé dans `~/.hermes/.env`). **Marche sans clé (19/12)** :
  modèle `nvidia/nemotron-3-ultra-550b-a55b:free` (passerelle Kilo, sans clé, appels d'outils OK, `context_length` 200000) ;
  `auto` (26 k) et `qwen3.8-flash-next` (pas d'outils, HTTP 422) ne vont pas. Kilo refuse une fausse clé : passer par FreeLLMAPI
  (qui n'en envoie pas). Serveur arrêté → `bash freellmapi/install.sh --apply`. Test : Hermes a créé puis relu un fichier. Clé Gemini refusée par l'utilisateur
  le 19/12 : ne pas la redemander. Chaque installation d'agent passe par son accord explicite (« Undermining Oversight »). Projets vidéo libres :
  `outils-gratos/VIDEO-ET-AGENTS.md`.

## Pub « organiseur de console » (18/12, demande : pub sans / avec le produit, pièces qui tombent) — `pub-organiseur-auto/`
- Produit de l'utilisateur (photo `public/img/produit.jpg`) : accoudoir matelassé noir à passepoil rouge, double porte-gobelet,
  fente téléphone, boîte à mouchoirs, poche latérale qui bouche l'espace siège/console. Pas de nom de marque donné.
- Images IA par l'API Kie.ai (`gen.py shots.json <ids>`, clé ajoutée par le proxy) : « galère » en `google/nano-banana` (4 crédits),
  plans produit en `nano-banana-2` (8 crédits) avec la photo du produit en référence (`image_input` = URL publique raw GitHub,
  le dépôt est public) → produit fidèle. Arrêter un lot en cours coûte la tâche déjà lancée (8 crédits perdus le 18/12).
- `prep.py` (1080×1920, logo du volant flouté sur `s4`, fond du packshot 247 → blanc pur pour le `multiply`), `audio.py`
  (musique `make-music.py` tension → doré, pièces synthétisées, Kenney, −14 LUFS), Remotion 2D `src/Pub.tsx`, rendu 50 s.
- Crash test 80/100 (pas de voix : l'outil ne compte pas les titres ; plans sombres voulus : sous le siège, nuit).
