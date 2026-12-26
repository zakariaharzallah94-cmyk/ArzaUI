---
name: jeu-web-3d
description: Jeu 3D jouable dans le navigateur (three.js, PC + mobile) publié en Artifact : assets CC0 Poly Haven, GLB meshopt, test automatique d'une partie, pièges d'éclairage et d'hébergement. Modèle : phare-tempete/.
---

# Jeu web 3D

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

## Rendre un Artifact public (13/12, demande : « rend le jeu public sans besoin de se connecter »)
- Claude ne peut pas changer le partage d'un Artifact : seul le propriétaire le fait, dans un navigateur (pas depuis l'appli
  Claude iOS/Android), avec « Share » en haut de la page → « Who has access » → « Anyone with the link ». Le lien s'ouvre
  alors sans compte Claude. Ensuite, Claude doit demander l'accord de l'utilisateur avant de modifier l'Artifact (une fois par
  conversation). Les Artifacts qui se connectent à d'autres sites ne peuvent pas être partagés ainsi.
- Autre solution : le dépôt GitHub est public. GitHub Pages serait gratuit, mais l'API Pages est bloquée par le proxy :
  l'utilisateur doit l'activer lui-même dans les réglages du dépôt.

## Si un jeu doit devenir plus gros : Godot (24/12, vidéo TikTok « 10 dépôts GitHub pour ton jeu » envoyée par l'utilisateur)
- Rester en three.js pour un jeu qui s'ouvre par un lien, surtout sur téléphone. Godot (gratuit, `bash tools/install-godot.sh`, à relancer si `godot` a disparu) pour un vrai jeu PC à télécharger.
- Déjà dans Godot, rien à installer : Jolt (physique, par défaut depuis la 4.6), meshoptimizer (modèles allégés, déjà utilisé dans nos jeux), Recast (les ennemis trouvent leur chemin).
- À ajouter selon le jeu, un seul à la fois : Terrain3D (montagnes), LimboAI (ennemis qui patrouillent, encerclent, attaquent), Effekseer (explosions, magie), Material Maker (textures), Voxel Tools (monde à creuser).
- godot-mcp laisse Claude piloter l'éditeur : à relire et à faire valider par l'utilisateur avant toute installation.

## Téléphone : réglage automatique commun (26/12) — `bois-labbe/src/telephone.js`
- Pourquoi : Bois-l'Abbé donnait la qualité la plus basse à tous les téléphones, et PHARE calculait l'image à 0,85 × sans lissage (flou sur un écran 3 ×).
- `niveau(gl, clé)` : choix du joueur, sinon réglage retenu, sinon épreuve de la puce (~0,2 s, seuil 90, **à recaler sur de vrais appareils**). `cadence()` : écran bloqué à 30 en économie d'énergie.
  `regulateur()` : vise 60 images/s ; si c'est impossible, 30 images/s nettes plutôt que du flou. `suivi()` : monte ou baisse la qualité au lancement suivant. `essai()` : page fermée en plein chargement = « Fluide » la fois d'après.
- Image toujours remontée à la définition de l'écran par la passe « EASU » (dans `ambiance-rendu.js`, reprise dans `GradeShader` de PHARE) ; lissage ×4 partout, presque gratuit sur les puces de téléphone.
- Menu Pause du Bois-l'Abbé : « Sur ce téléphone : …, 58 images par seconde, netteté 1,5 ». Demander une capture à l'utilisateur, c'est la seule vraie mesure (pas de carte graphique ici).
- Tests : `node tools/jeu-telephone.mjs dist-essai` (Bois-l'Abbé), `node tools/telephone.mjs <dossier>` (PHARE) ; environ 1 min et 15 s.
