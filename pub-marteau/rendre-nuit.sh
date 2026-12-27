#!/bin/bash
# ./rendre-nuit.sh <dossier> : film complet en 1080×1920 à 60 i/s (~880 images, ~4 h 30 sur 4 cœurs), images paires d'abord ; reprend seul, à relancer s'il est coupé
G=/home/user/pub3d/marteau; cd "$(dirname "$0")"; find "$1" -name '*.webp' -size 0 -delete; F=$(python3 -c "import json;print(round(json.load(open('src/temps.json'))['fin']*60)-1)"); B="nice -n 5 blender -b -t 2 --factory-startup $G/atelier60.blend -P scene3d/rendu.py -- $1 100 6"
$B 0-$F:4,1-$F:4 > $1-1.log 2>&1 & $B 2-$F:4,3-$F:4 > $1-2.log 2>&1 & wait; find "$1" -name '*.webp' -size +0 | wc -l
