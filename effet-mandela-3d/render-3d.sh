#!/bin/bash
# Rendu de la couche 3D en deux moitiés (une tâche de fond est coupée au bout de 2 h ;
# une moitié prend ~1 h en pleine résolution sans GPU). Usage : ./render-3d.sh 1   puis   ./render-3d.sh 2
# Une moitié déjà rendue et complète n'est pas refaite.
set -euo pipefail
ID=$(grep -o 'id="[^"]*"' src/Root.tsx | head -1 | cut -d'"' -f2)
DUR=$(python3 -c "import json;print(json.load(open('src/voice.json'))['duration'])")
HALF=300  # coupure fixe (≈ milieu d'une vidéo de 20 s)
if [ "$1" = 1 ]; then RANGE="0-$((HALF - 1))"; N=$HALF; else RANGE="$HALF-$((DUR - 1))"; N=$((DUR - HALF)); fi
OUT=out/part$1.mp4
if [ -f "$OUT" ] && [ "$(ffprobe -v error -count_frames -show_entries stream=nb_read_frames -of csv=p=0 "$OUT" | tr -d ,)" = "$N" ]; then
  echo "$OUT déjà complet ($N images)"; exit 0
fi
REMOTION_LAYER=3d npx remotion render src/index.ts "$ID" "$OUT" --frames="$RANGE" --muted --scale=1 --gl=swangle \
  --concurrency=4 --timeout=240000 --crf=12 --browser-executable="${CHROME:-/opt/pw-browsers/chromium}" --log=error
echo "ok $OUT ($RANGE)"
