---
name: videos-arza
description: Vidéos TikTok ARZA (métacognition, biais cognitifs) en 3D pâte à modeler avec Remotion + React Three Fiber, style studio premium, voix calée mot par mot, rendu par morceaux sans GPU. À charger avant TOUTE vidéo ARZA ou toute vidéo 3D avec personnages (récit, histoire avec des humains).
---

# Vidéos ARZA

Règles à appliquer à chaque vidéo, sans qu'on ait à les redemander. Lire aussi, selon le besoin :
- `references/lecons.md` : défauts déjà rencontrés (lumière, cadrage, flou, images noires, pluie, objets en main…) — **à relire avant chaque planche** ;
- `references/studio-premium-et-outils.md` : style studio premium, palettes, projets modèles, crash test de rétention, bruitages, kit vidéo, musique ;
- `references/projets-humains.md` : personnages « presque humains » (`human.tsx`), récits MONDE ABSURDE et Temps d'écran.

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
