# Contrat commun — jeu 3D « Bois-l'Abbé » (vrai quartier, version dark fantasy)

## Ce que veut l'utilisateur (mot pour mot)
- « tu fais un vrai jeu. Et ça doit être bien fait… quand je joue au jeu, je me dis : Ah ouais, là vraiment j'y suis. Avec les bonnes rues, les bons détails sur les bâtiments »
- « tu fais tout en 3D » ; « fais le meilleur résultat possible » ; « fais bien attention à la lumière, aux ombres »
- « Fais-le en style dark fantasy », puis « fais un mix entre la dark fantasy et les Uchiwa… le style un peu là ». « pas de symbole ». Un PNJ, **MUWWEIZ**, qui dit seulement « Bienvenue au Bois-l'Abbé ».
- Il n'aime pas les « bonhommes » : il veut presque des humains. Il joue sur iPhone (et PC).

## Direction artistique (à respecter par tous)
Le **vrai** quartier, reconnaissable au premier regard (volumes, façades, rues, arbres réels), une nuit de lune rouge, comme si un clan japonais ancien y vivait depuis des siècles.
Réaliste d'abord (matières, échelles, usure), le fantastique vient de la lumière, de la brume et d'objets posés sur le réel.
- Palette : nuit `#0b1022`, indigo `#1b2547`, lune `#d8352a`, halo `#ff5a3c`, sang `#8f1218`, lanterne `#ff9a3d`, braise `#ff5b1f`, papier `#e9dcc3`, fer noir `#17171d`. Peu de couleurs, contrastes forts, jamais de gris plat ni de noir bouché : on doit toujours lire les formes.
- Lune énorme au nord-ouest derrière la Tour Rodin, lumière rouge rasante, ombres longues, ciel indigo, brume basse, braises, sol humide qui renvoie les lanternes.
- **Interdit** : tout symbole, personnage, nom ou motif de Naruto / Uchiwa (éventail rouge et blanc, Sharingan, virgules « tomoe », nuage rouge…), logos ou noms de marques réelles, plaques et visages des photos. Emblème **original** du quartier : une feuille de chêne stylisée rouge dans un anneau brisé (`public/assets/tex/embleme.webp`, fait par l'agent « decor »).
- Enseignes : génériques (« Pharmacie », « Boulangerie », « Boucherie », « Bar », « Épicerie », « La Poste »→« Poste »). Lieux publics et rues : vrais noms.

## Repère et données
x = est, y = haut, **z = sud** (nord = −z), mètres, centre (0,0) = Lambert-93 667089 / 6856172, monde ±700, jeu limité à ±640. Lacet 0 = nord, positif vers l'ouest.
Départ du joueur (42, 52) regard 38,7° (nord-ouest) vers la Tour Rodin (−99, −126, 86 m). MUWWEIZ à (32.5, 43.5). Cœur = x −520…350, z −430…330 : c'est là que la qualité compte le plus, surtout à moins de 200 m du départ et de la Place Rodin (−64, −178).
- `public/assets/data/` : `terrain.bin/.json` (relief 2 m), `zones.bin` (1 m, voir `ZONES` dans monde.js), `batiments.json` (2 290 : `r` contour CCW en x,z ; `t` trous ; `h` hauteur mur, `hmax` ; `y` sol ; `cat` tour|barre|collectif|grand|bas|maison|annexe ; `nom`, `surf`, `lg`, `la`), `routes.json` (`l`, `w` largeur, `nom`, `nature`).
- Hors dépôt, `/home/user/pub3d/boislabbe/` (Python : `venv/bin/python`, avec numpy, scipy, opencv, shapely, pyproj, tifffile) : `osm_local.json` (3 056 objets OSM en x,z : `p` point ou `l` ligne, `t` étiquettes), `arbres_brut.json` (7 168 arbres : x, z, hauteur, rayon), `mnh.npy` (hauteur au-dessus du sol, 0,5 m, [z,x]), `masque_bat.npy`, `ortho_apercu.jpg` (1 m/px), `centre.json`, `donnees.py` (fonctions `wms`).
- **Photos de rue réelles** (2 983, oct. 2020, Panoramax, CC-BY-SA) : `photos.json` = liste `[x, y_nord, azimut°, champ, url_sd, id…]` (**z = −y_nord**, azimut 0 = nord, sens horaire). `venv/bin/python voir.py sortie.jpg 1681 1458 …` fabrique une planche des photos par numéro (à lancer depuis ce dossier). Ce sont des **références à regarder**, jamais des textures à copier. Déjà vues : 1681 (immeuble beige du centre), 1458 (barre blanche à liserés bordeaux et loggias vitrées), 989 (pignon + soubassement brique), 1711 (centre commercial à bandeau jaune), 1288 (rond-point), 1463 (rue entre deux barres), 529 (grande barre), 1827 (pignon ardoise).

## Technique
- three.js 0.187, ES modules, esbuild. Chaque agent possède **ses** fichiers et n'écrit dans aucun autre : `src/<module>.js` (+ `src/<module>-*.js` si besoin), `tools/<module>*`, `public/assets/*/<module>-*`. Exceptions listées dans ta mission. `main.js`, `monde.js`, `tools/build.mjs`, `tools/vue.mjs`, `CONTRAT.md` : à l'agent principal. Besoin d'un changement → le demander dans le rapport final (ou `SendMessage` à `main` si bloquant).
- Un module exporte `creer(ctx)` (async) et rend `{ maj(dt,t)?, finaliser()?, … }`. Lire `src/main.js` et `src/monde.js` (courts) pour `ctx` : `scene, camera, q` (qualité bas/moyen/haut), `monde` (`hauteur(x,z)`, `zone(x,z)`, `collisions`), `charge` (`texture`, `modele`, `json`, `binaire`), `uniforms` (`uTemps`, `uVent`, `uLune`), `ajouterLumiere({x,y,z,couleur,portee,intensite,vacille})`, `emettre/ecouter`, `depart`, `pnjPlace`, `lune`.
- **Lumières locales** : ne jamais créer de `PointLight` soi-même ; les déclarer par `ctx.ajouterLumiere` pendant `creer`. `ambiance.js` les cuit dans une carte de lumière et anime les plus proches.
- **Matériaux** : `MeshStandardMaterial` (ou Lambert), modifications par `onBeforeCompile` en gardant les `#include` standards (ambiance.js ajoute la carte de lumière et la brume par le même moyen, en chaînant). ≤ 9 textures par matériau. ShaderMaterial seulement pour ciel/effets, avec `userData.sansAmbiance = true`.
- Objets répétés : `InstancedMesh` ou géométries fusionnées par pavés de ~120–200 m (pour l'élagage par la caméra). `castShadow` seulement sur ce qui compte ; `matrixAutoUpdate = false` pour le fixe.
- Budget à l'écran en « moyen » (triangles / appels de dessin) : sol 150 k/15, batiments 300 k/40, maisons 150 k/30, arbres 300 k/30, mobilier 200 k/40, decor 100 k/30, pnj 60 k/10. En « bas » : moitié. Mémoire vidéo totale visée < 250 Mo (iPhone) : textures 1024 par défaut, 2048 si c'est vu partout. Poids : ≤ 6 Mo par module (sol ≤ 10).
- Ressources : images `.webp`, modèles `.glb` (meshopt) et `.bin` (livrés automatiquement en JSON base64 ; charger avec `ctx.charge.modele('models/x.glb')`, `ctx.charge.binaire('data/x.bin')`), sons `.mp3`. Pas d'URL externe, pas de `blob:`, pas de police distante (l'hébergeur bloque tout).
- Libres et gratuits seulement : Poly Haven (CC0, exemple `../phare-tempete/tools/fetch-assets.py`), ambientCG (CC0), textures procédurales (préférées pour ce qui doit coller au quartier). Noter source + licence de tout ce qui est repris dans `CREDITS-<module>.md`. Fichiers bruts dans `raw/` (non versionné), ≤ 300 Mo par agent.

## Vérifier (sans carte graphique : 4 cœurs partagés entre 9 agents)
- `MODS=<tes modules> DEV=1 node tools/build.mjs dist-<nom>` puis `node tools/vue.mjs dist-<nom> vues/<nom> "nom:x,z,h,lacet,tangage;…" taille=960x540 q=moyen`. Les autres modules sont alors des versions simples. `MODS=tout` = tout le jeu réel (d'autres peuvent être en chantier).
- Regarder ses images (outil Read) et **se corriger soi-même** : comparer avec les photos réelles prises au même endroit, noter honnêtement sur 10 (ressemblance, matière, lumière, échelle), corriger les 3 pires défauts, recommencer ; au moins 3 tours, s'arrêter à 8,5/10 ou après 6 tours. Regrouper les vues dans une seule planche pour économiser.
- Pas de commande de plus de 90 s au premier plan (sinon `run_in_background`). Nouveau dossier plutôt que `rm` avec variable. N'arrêter que ses propres programmes.

## Règles
Gratuit uniquement : aucun outil payant ni connecteur (ElevenLabs, Composio, Canva…). Aucune donnée personnelle ni nom de projet dans les requêtes (User-Agent `carte-3d/1.0`). Ne pas contourner un refus. Pas de sous-agent. **Ne pas faire de commit** (l'agent principal s'en charge). Commentaires rares, en français. Rapport final ≤ 15 lignes : fait, note finale et défauts restants, réglages exposés, budget mesuré, chemin de la planche finale.
