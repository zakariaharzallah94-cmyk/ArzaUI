#!/bin/bash
# essai rapide : essai.sh <vue> <circuits> [largeur] [ech] [options…] → /home/user/pub3d/fuite/e/<vue>-<circuits>.jpg
cd "$(dirname "$0")"; O=/home/user/pub3d/fuite/e; mkdir -p $O; v=$1; c=$2; l=${3:-432}; e=${4:-10}; shift 4
FILS=${FILS:-3} timeout 58 blender -b --factory-startup -P scene.py -- --fmt haut --l $l --ech $e --sortie $O --vue $v --circuits $c --webp 1 "$@" 2>&1 | grep "CIRCUIT\|Error\|error\|File\|rror:" | tail -8
for x in ${c//,/ }; do ffmpeg -y -v error -i $O/$v-$x.webp -vf scale=720:-2 -q:v 3 $O/$v-$x.jpg; done
