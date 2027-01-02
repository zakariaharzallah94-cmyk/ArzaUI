#!/bin/bash
# rendu.sh <échelle> <échantillons> <dossier> plan1 plan2 … : reprend où il s'est arrêté (les images déjà faites sont sautées)
E=$1; S=$2; D=$3; shift 3; cd "$(dirname "$0")/scene3d"
for p in "$@"; do blender -b --factory-startup -P film.py -- --plan $p --images 0-999 --ech $E --spp $S --sortie $D 2>&1 | grep --line-buffered -E "IMAGE|Error:|line [0-9]"; done; echo FINI "$@"
