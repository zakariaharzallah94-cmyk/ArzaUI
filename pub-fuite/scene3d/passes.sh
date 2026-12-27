#!/bin/bash
# images définitives : une par lumière, puis les suites (eau, camion, homme sur l'échelle). Reprend seul : ce qui existe est gardé.
cd "$(dirname "$0")"; O=/home/user/pub3d/fuite; export FILS=${FILS:-4}
B() { blender -b --factory-startup -P scene.py -- --fmt haut "$@" 2>&1 | grep --line-buffered "CIRCUIT\|IMAGE\|rror:"; }
fixe() { [ -s "$O/f/$1.exr" ] || B "${@:2}" --sortie $O/f; }
mkdir -p $O/f
fixe salon-lampe --vue salon --l 1242 --ech 44 --circuits lampe
fixe salon-rue --vue salon --l 1242 --ech 32 --circuits rue
fixe salon-prof --vue salon --l 1242 --circuits prof
fixe camion-rue --vue camion --l 1188 --ech 32 --circuits rue
fixe camion-jour --vue camion --l 1188 --ech 32 --circuits jour
fixe camion-jour-c2 --vue camion --l 1188 --ech 32 --circuits jour --camion2 1 --suf -c2
fixe enface-jour-tasse --vue enface --l 1188 --ech 40 --circuits jour --map .56 --suf -tasse
fixe enface-jour --vue enface --l 1188 --ech 32 --circuits jour
fixe salon-eclair --vue salon --l 1242 --ech 20 --circuits eclair
fixe camion-soir --vue camion --l 1188 --ech 24 --circuits soir
B --vue salon --l 1242 --ech 24 --circuits lampe+rue --seq goutte --images 0-41 --cadre .26,.67,.235,.375 --sortie $O/goutte
B --vue camion --l 540 --ech 10 --circuits jour --seq arrive --images 0-77 --T 1.0 --sortie $O/arrive
B --vue enface --l 1080 --ech 14 --circuits jour --seq grimpe --images 0-107 --ips 30 --pas0 4 --duree .55 --cadre .13,.40,.24,.80 --sortie $O/grimpe
echo FINI
