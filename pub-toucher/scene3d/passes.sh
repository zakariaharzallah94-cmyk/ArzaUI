#!/bin/bash
# Toutes les images 3D définitives : le décor par lumière (plâtre puis carreaux), le téléphone seul, la main
cd "$(dirname "$0")"; O=${1:-/home/user/pub3d/toucher}; G=/home/user/pub3d/crayon/main/package/dist/profiles/generic-hand/right.glb; B="nice -n 3 blender -b -t 3 --factory-startup -P"
$B decor.py -- --fmt haut --l 1296 --ech 20 --sortie $O --seul tel --suf -tel --circuits fenetre,ampoule
$B decor.py -- --fmt haut --l 1296 --ech 20 --sortie $O --seul fond --circuits fenetre,ampoule,ecran
$B decor.py -- --fmt haut --l 1296 --ech 20 --sortie $O --seul fond --mur carreaux --suf -c --circuits fenetre,ampoule
$B main.py -- --pose poing --inc 32 --glb $G --l 900 --ech 40 --sortie $O
$B main.py -- --pose index --glb $G --l 900 --ech 40 --sortie $O
$B main.py -- --pose gant --inc 32 --glb $G --l 900 --ech 40 --sortie $O
