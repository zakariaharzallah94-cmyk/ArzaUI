# Outils 3D gratuits (installés le 23/12, vidéo TikTok « 5 outils gratuits pour que Claude construise en 3D »)

Installés hors dépôt dans `/home/user/outils3d` (sans carte graphique). Conteneur neuf : `bash tools/3d/install.sh` (~18 Go libres).

| Outil | Sert à | Commande | Temps mesuré |
|---|---|---|---|
| MapAnything (Meta, code et modèle Apache 2.0) | plusieurs photos d'un lieu → nuage de points 3D à l'échelle + positions de caméra | `cd /home/user/outils3d && map-venv/bin/python carte3d.py <sortie> <photo1> <photo2> …` | 68 s pour 4 images |
| TripoSR (MIT), à la place de Hunyuan3D | une photo d'objet → modèle 3D coloré (GLB), fond retiré tout seul (BiRefNet, MIT) | `rig-venv/bin/python photo3d.py <photo> <sortie.glb> [finesse]` | 41 à 67 s |
| UniRig (MIT) | modèle 3D sans squelette → os + poids, prêt à animer dans Blender | `./squelette.sh <modele.glb> <sortie.glb>` | 2 min 53 (4 faisceaux) |
| Poly Haven (CC0) | matières, ciels, objets | déjà utilisé dans `pub-devis/scene3d/` et `pub-voiture/` | — |

- **Hunyuan3D-2 (Tencent) : pas installé.** Sa licence exclut l'Union européenne, le Royaume-Uni et la Corée du Sud (`LICENSE`, lignes 3, 18 et 39, sorties comprises).
- L'outil n° 2 de la vidéo n'était pas sur les captures envoyées.
- MapAnything : utiliser `facebook/map-anything-apache` ; l'autre modèle (`facebook/map-anything`) est interdit en usage commercial (CC-BY-NC).
- Aperçu d'un modèle : `rig-venv/bin/python apercu.py <modele> <sortie.png> [angle]` (3 vues, ou pose de repos / os tournés si un angle est donné).
- Pièges : `rig_cpu.py` remplace `flash_attn` (carte NVIDIA obligatoire) et la convolution processeur de `spconv` (fausse sur ~2 % des points, refaite et vérifiée
  contre une convolution dense) ; `torch.hub` ne télécharge pas via le proxy → `carte3d.py` charge le clone local de `dinov2`.
- Ne pas passer d'image de personne réelle ou de personnage de marque dans une pub : le modèle 3D reste une copie de l'original.
