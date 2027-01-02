---
name: motion-design-2d
description: Vidéo de motion design 2D 100 % code (Remotion, DOM + SVG, 60 i/s, son synthétisé et calé à l'image) façon showreel / CV / présentation de marque. À utiliser quand l'utilisateur demande « du motion design », « un showreel », « une vidéo comme pour un CV », « montre ton niveau en motion design », ou une vidéo typographique sans personnage ni voix.
---

# Motion design 2D en code (modèle : `cv-motion/`)

Projet de référence : `cv-motion/` (showreel « CV », 15 s, livré le 17/12). Le copier plutôt que repartir de zéro.

## Démarrer
1. `mkdir <projet> && cp -r cv-motion/{src,make-audio.py,prep.sh,stills.mjs,planche.py,package.json,tsconfig.json,.gitignore} <projet>/`
2. Renommer la composition (`src/Root.tsx`, `stills.mjs`, `package.json`).
3. `./prep.sh` : polices dans `public/fonts`, grain, bande-son, `node_modules` en lien dur depuis `temps-ecran-3d/`.
4. Réécrire les scènes `src/S*.tsx`, la liste `SCENES` (`CvMotion.tsx`) et les événements sonores (`make-audio.py`).

## Cadre
- 1080×1920, **60 i/s**, tempo musical fixe (120 BPM ⇒ un temps = 30 images, une mesure = 120). Chaque changement de scène,
  chaque apparition importante tombe sur un temps ou un demi-temps.
- Palette courte (noir `#0D0D12`, crème `#F4EFE6`, orange `#FF5B2E`, bleu `#3D5AFE`, lime `#D4FF3A`), Anton (titres) +
  Outfit 700–900 (texte), DejaVu Sans Mono (code, timecode).
- Une scène = un fichier, `<Sequence>` par scène ; chaque scène **finit par la transition** vers le fond de la suivante, qui
  démarre déjà sur ce fond. Jamais deux fois la même transition : cercle qui grossit depuis un objet, stores alternés,
  ligne qui s'élargit, tuiles qui pivotent en diagonale, pastille qui envahit l'écran, cercle qui rétrécit (fin en boucle).
- HUD discret (coins de cadrage, timecode, nom de scène, barre de progression), couleur selon le fond ; grain (6 PNG
  tournants, `overlay` 0,16) + vignette.

## Boîte à outils (`src/lib.ts`, `src/ui.tsx`)
- `lerp(f, a, b, x, y, ease)` borné ; courbes `E.out` (0.16,1,0.3,1), `E.inOut` (0.76,0,0.24,1), `E.in`, `E.back`.
- `spr(f, début, cfg)` : ressort avec dépassement (damping 9–14) pour les « pops » ; 0 avant le début.
- `Reveal` : texte qui monte derrière un masque (marge pour les accents).
- `lettres(mot, taille, interlettrage, cx)` : position de chaque lettre d'Anton (avances réelles) → lettres en SVG
  `<text textAnchor="middle">` posées sur la ligne de base, animables une à une.
- `stretch(v)` : étirement selon la vitesse ; écrasement à l'impact = oscillation amortie `exp(-d/2.2)·cos(0.75d)`.
- Techniques déjà écrites : balle physique (rebonds paraboliques), lettres qui jaillissent avec traînées fantômes,
  fente à mots (largeur mesurée avec `measureText` **après** chargement des polices), courbe de Bézier qui se trace
  (`pathLength={1}` + `strokeDashoffset`) avec poignées et tête de lecture, morphing de polygones (120 points répartis
  par longueur, départ en haut, rotation par symétrie de la forme), cube CSS 3D (`preserve-3d`) ombré par le produit
  scalaire normale × lumière, anneau de points projeté en perspective (devant / derrière le cube), particules qui forment
  un mot en matrice de points 5×7 puis s'effondrent en ligne, compteur à chiffres de largeur fixe, code tapé caractère par
  caractère avec coloration et curseur, cartes de parcours avec nœud + onde + reflet qui balaie.

## Son (`make-audio.py`, numpy + scipy + pedalboard)
- Musique synthétisée : grosse caisse, clap, charleston, basse en croches, nappe désaccordée, arpège en doubles croches,
  pompage sur chaque grosse caisse. Intro calme, « drop » au premier changement de scène, musique coupée avant la fin
  pour reboucler sur l'intro.
- Un bruitage par événement visible, à l'image près (`fr(image)`) : notes de « mallet » sur les rebonds, arpège sur les
  lettres, montée (riser) avant chaque gros changement, impact (boum + cymbale courte), souffles (filtre à état variable
  balayé), sons Kenney (`assets/sfx-kenney/`) pour clics, tics, pops.
- **Ne pas utiliser `Limiter` de pedalboard** (il ajoute 5 à 10 dB) : limiteur maison à anticipation, puis 4 passes
  normalisation −14 LUFS / limite −1 dB.

## Vérifier puis rendre
1. `npx tsc --noEmit -p .`
2. Planches : `node stills.mjs out/s1 0 10 34 …` puis `python3 planche.py out/s1 8` (~1 s par image). Chercher :
   écran vide au début d'une scène, titres qui se chevauchent pendant un défilement, éléments dans les 15 % du haut ou
   sous 78 %, scène suivante qui démarre sur un fond vide.
3. Rendu (~3 min pour 900 images) : `npx remotion render src/index.ts <Compo> out/<nom>.mp4 --concurrency=4 --crf=16
   --x264-preset=slow --browser-executable=/opt/pw-browsers/chromium_headless_shell --log=error`.
4. Contrôles : planche du MP4 (une image toutes les 30 ; renommer les fichiers **sans écraser** : `f%04d` commence à 1),
   luminance par image (`signalstats` : pas de pic isolé), spectre du son, `tools/audit-retention.py` (≈ 80 attendu :
   l'outil voit les volets comme un seul plan et le fond noir comme « sombre »).
5. Livrer : MP4 (`SendUserFile`, `render`) + copie légère `-crf 22` (`attach`), puis commit du projet sans `public/` ni `out/`.

## Pièges rencontrés
- Les mots d'un défilement (fente, titre) se chevauchent si l'entrant arrive pendant que le sortant part : sortie en
  7 images, entrée décalée de 3.
- Écran noir mort après des tuiles : finir la transition ≥ 10 images avant la coupe et faire apparaître la scène
  suivante dès sa 1re image (opacité 1).
- Une fin en boucle réutilise la scène 1 avec un décalage d'images (`<S1Intro fr={f - 120} />`) : la balle doit avoir
  exactement la même position et le même rayon au moment du relais.
- Particules de départ trop dispersées = elles passent sur le titre et la légende : rayon ≤ 400 px autour du centre.
- Ne jamais écrire de nom de modèle dans la vidéo ni le code ; ne jamais inventer de chiffre (seulement des faits vrais).
