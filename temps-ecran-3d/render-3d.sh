#!/bin/bash
# Rendu de la couche 3D par morceaux de 300 images (une tâche de fond est coupée au bout de 2 h ;
# un morceau prend ~1 h en pleine résolution sans GPU). Usage : ./render-3d.sh 1, puis 2, (puis 3 au-delà de 600 images).
# Un morceau déjà rendu et complet n'est pas refait.
set -euo pipefail
ID=$(grep -o 'id="[^"]*"' src/Root.tsx | head -1 | cut -d'"' -f2)
DUR=$(python3 -c "import json;print(json.load(open('src/voice.json'))['duration'])")
CHUNK=${CHUNK:-300}  # CHUNK=150 : morceaux plus courts (moins de perte si la machine redémarre)
K=$1
START=$(((K - 1) * CHUNK))
END=$((K * CHUNK < DUR ? K * CHUNK : DUR))
[ "$START" -lt "$DUR" ] || { echo "rien à rendre : la vidéo n'a que $DUR images"; exit 0; }
N=$((END - START))
OUT=out/part$K.mp4
if [ -f "$OUT" ] && [ "$(ffprobe -v error -count_frames -show_entries stream=nb_read_frames -of csv=p=0 "$OUT" | tr -d ,)" = "$N" ]; then
  echo "$OUT déjà complet ($N images)"; exit 0
fi
REMOTION_LAYER=3d npx remotion render src/index.ts "$ID" "$OUT" --frames="$START-$((END - 1))" --muted --scale=1 --gl=swangle \
  --concurrency=4 --timeout=240000 --crf=12 --browser-executable="${CHROME:-/opt/pw-browsers/chromium_headless_shell}" --log=error
echo "ok $OUT ($START-$((END - 1)))"
