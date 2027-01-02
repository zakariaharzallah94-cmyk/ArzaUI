# Animation 2D rétro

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
