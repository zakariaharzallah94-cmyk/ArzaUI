#!/bin/bash
# plans serrés du début (deux fois plus de détails) : fenêtre, casserole, deuxième goutte, éclair
cd "$(dirname "$0")"; O=/home/user/pub3d/fuite; export FILS=${FILS:-4}; mkdir -p $O/gros $O/goutte2
while pgrep -f "voix.py" > /dev/null; do sleep 2; done
B() { blender -b --factory-startup -P scene.py -- --fmt haut "$@" 2>&1 | grep --line-buffered "CIRCUIT\|IMAGE\|rror:"; }
fixe() { [ -s "$O/gros/$1.exr" ] || B "${@:2}" --sortie $O/gros; }
B --vue salon --l 2160 --ech 18 --circuits lampe+rue --seq goutte --images 0-26 --cadre .26,.67,.235,.375 --sortie $O/goutte2
fixe salon-rue --vue salon --l 2160 --ech 20 --circuits rue
fixe salon-lampe --vue salon --l 2160 --ech 24 --circuits lampe
fixe salon-eclair --vue salon --l 2160 --ech 14 --circuits eclair
echo FINI3
