#!/bin/bash
# après passes.sh : ton camion de près, puis les mains
cd "$(dirname "$0")"; export FILS=4
while pgrep -f scene3d/passes.sh > /dev/null; do sleep 3; done
blender -b --factory-startup -P scene.py -- --fmt haut --vue enface --l 1188 --ech 40 --circuits jour --map .56 --suf -tasse2 --cadre .50,1.0,.22,.50 --sortie /home/user/pub3d/fuite/f 2>&1 | grep --line-buffered "CIRCUIT\|rror:"
blender -b --factory-startup -P scene.py -- --fmt haut --l 1134 --ech 28 --sortie /home/user/pub3d/fuite/f --vue flanc --circuits jour 2>&1 | grep --line-buffered "CIRCUIT\|rror:"
blender -b --factory-startup -P scene.py -- --fmt haut --l 1134 --ech 24 --sortie /home/user/pub3d/fuite/f --vue flanc --circuits soir 2>&1 | grep --line-buffered "CIRCUIT\|rror:"
blender -b --factory-startup -P mains.py -- --echelle .667 --ech 7 --sortie /home/user/pub3d/fuite/mains --reprise 2>&1 | grep --line-buffered "IMAGE\|rror"
echo FINI2
