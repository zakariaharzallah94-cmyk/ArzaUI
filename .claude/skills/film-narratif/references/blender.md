# Blender et logiciels 3D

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

## Nature morte réaliste (pub « 22 h 47 », `pub-devis/scene3d/`, 21/12)
- Décor sans personnage = le plus réaliste au moindre coût : modèles Poly Haven (glTF, CC0) + textures faites en HTML (Playwright :
  devis manuscrits, écran du téléphone, dessin d'enfant, horloge LED). Lampe chaude (SPOT) + lune bleue (AREA) + f/2,8.
- Rendre à **15 i/s** puis `minterpolate` à 60 i/s (`rendu.py video`) : 4× moins d'images. Une lumière qui s'allume ou s'éteint = deux
  segments interpolés séparément, sinon fondu fantôme. Changer `--total` décale toute la caméra : supprimer les images déjà faites.
- 0,6 × 1080p à 12 échantillons + débruitage ≈ 10–14 s l'image seul sur la machine, 30 s et plus si une voix se génère en même temps.
- Partie appli : téléphone en CSS 3D avec les **vrais** écrans, morceaux d'interface qui se détachent (`Leve`), devis PDF réel qui s'écrit.
