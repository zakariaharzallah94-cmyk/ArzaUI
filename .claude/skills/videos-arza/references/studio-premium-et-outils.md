# Style studio premium, boîte à outils, kit vidéo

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

## Bonnes pratiques Remotion (skill officiel `remotion-best-practices`)
- Mouvement seulement avec `useCurrentFrame()` + `interpolate()`/`spring()` ; jamais de `transition`/`animation` CSS.
- Conversions secondes → frames avec `fps` de `useVideoConfig()` ; fichiers dans `public/` + `staticFile()`.
- Garder `useCurrentFrame()` dans le plus petit composant qui en a besoin (moins de re-rendus).
- Polices Google via `@remotion/google-fonts` (déjà le cas pour Montserrat) ; paquets Remotion à la même version exacte.
