#!/bin/bash
# corrections du relecteur : le toit troué (net et flou), puis l'homme qui monte pied gauche, pied droit
cd "$(dirname "$0")"; O=/home/user/pub3d/fuite; export FILS=${FILS:-4}; mkdir -p $O/grimpe2
B() { blender -b --factory-startup -P scene.py -- --fmt haut "$@" 2>&1 | grep --line-buffered "CIRCUIT \|IMAGE\|rror:"; }
B --vue enface --l 1188 --ech 32 --circuits jour --cadre .40,.78,.60,.86 --suf -toit --sortie $O/f
B --vue enface --l 1188 --ech 32 --circuits jour --map .56 --cadre .40,.78,.60,.86 --suf -toitflou --sortie $O/f
B --vue enface --l 1080 --ech 14 --circuits jour --seq grimpe --images 0-118 --ips 30 --pas0 4 --duree .55 --cadre .13,.40,.24,.80 --sortie $O/grimpe2
echo FINI4
