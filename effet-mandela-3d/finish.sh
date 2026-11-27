#!/bin/bash
# Assemble les deux moitiés, puis la couche textes + audio (assemble.sh), et fabrique une planche de contrôle.
set -euo pipefail
DUR=$(python3 -c "import json;print(json.load(open('src/voice.json'))['duration'])")
for p in out/part1.mp4 out/part2.mp4; do [ -f "$p" ] || { echo "manque $p"; exit 1; }; done
printf "file 'part1.mp4'\nfile 'part2.mp4'\n" > out/parts.txt
ffmpeg -v error -y -f concat -safe 0 -i out/parts.txt -c copy out/couche-3d.mp4
GOT=$(ffprobe -v error -count_frames -show_entries stream=nb_read_frames -of csv=p=0 out/couche-3d.mp4 | tr -d ,)
[ "$GOT" = "$DUR" ] || { echo "couche 3D : $GOT images au lieu de $DUR"; exit 1; }
./assemble.sh
FINAL=$(ls -t out/*.mp4 | grep -v 'couche\|part' | head -1)
mkdir -p out/planche
i=0; for t in 0.3 2.5 4.5 6.5 8.5 10 11.5 13 15.5 $(python3 -c "print(round($DUR/30-0.3,2))"); do
  ffmpeg -v error -y -ss "$t" -i "$FINAL" -frames:v 1 -vf scale=270:480 out/planche/k$i.png; i=$((i+1)); done
ffmpeg -v error -y -i out/planche/k%d.png -vf tile=5x2 out/planche.png
ffmpeg -i "$FINAL" -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1
echo "vidéo : $FINAL  planche : out/planche.png"
