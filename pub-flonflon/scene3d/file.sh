#!/bin/bash
# file de calcul, reprend seule : une image sur deux partout, puis les images impaires des mouvements rapides (le reste est intercalé par RIFE, voir intercale.py)
cd /home/user/pub3d/flonflon
r(){ PERS=1 nice -n 5 blender -b --factory-startup -P film3d.py -- $1 $2 $3 6 final/$4 $5 2>&1 | grep --line-buffered -E "rror:|line |IMAGE" >> file.log; }
r S1 0-252:2 960 S1c citron; r S4 0-126:2 864 S4; r S1 164-504:2 960 S1s sanguine; r S2 0-87:2 960 S2; r S3 0-186:2 864 S3; r S5 0-468:2 960 S5
echo PASSE1 >> file.log
r S3 1-185:2 864 S3; r S4 1-113:2 864 S4; r S2 1-87:2 960 S2; r S1 41-101:2 960 S1c citron; r S1 165-251:2 960 S1c citron; r S1 165-299:2 960 S1s sanguine; r S1 383-441:2 960 S1s sanguine; r S1 449-481:2 960 S1s sanguine; r S5 1-79:2 960 S5; r S5 383-467:2 960 S5
echo FIN >> file.log
