#!/bin/bash
# Rendu Cycles par morceaux (une tâche de fond est coupée au bout de 2 h). Usage : ./render.sh 1|2|3
# Les images déjà rendues sont sautées (use_overwrite = False, use_placeholder = True).
set -euo pipefail
cd "$(dirname "$0")"
case "$1" in 1) S=1; E=170 ;; 2) S=171; E=340 ;; 3) S=341; E=510 ;; esac
blender -b arza.blend -s "$S" -e "$E" -a 2>&1 | grep -E "Fra:[0-9]+ .*Finished|Error" | tail -3
echo "ok morceau $1 ($S-$E)"
