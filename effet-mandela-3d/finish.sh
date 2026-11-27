#!/bin/bash
# Assemble les deux moitiés, puis la couche textes + audio (assemble.sh), et fabrique une planche de contrôle.
set -euo pipefail
DUR=$(python3 -c "import json;print(json.load(open('src/voice.json'))['duration'])")
for p in out/part1.mp4 out/part2.mp4; do [ -f "$p" ] || { echo "manque $p"; exit 1; }; done
# Les deux moitiés sont décodées puis réencodées (presque sans perte) : robuste même si leurs encodages diffèrent.
ffmpeg -v error -y -i out/part1.mp4 -i out/part2.mp4 -filter_complex "[0:v][1:v]concat=n=2:v=1:a=0[v]" -map "[v]" \
  -c:v libx264 -crf 8 -preset medium -pix_fmt yuv420p out/couche-3d.mp4
GOT=$(ffprobe -v error -count_frames -show_entries stream=nb_read_frames -of csv=p=0 out/couche-3d.mp4 | tr -d ,)
[ "$GOT" = "$DUR" ] || { echo "couche 3D : $GOT images au lieu de $DUR"; exit 1; }
# Image figée plus d'1,5 s dans la couche 3D = assemblage raté (ou plan vraiment immobile) : on prévient.
FREEZE=$(ffmpeg -i out/couche-3d.mp4 -vf freezedetect=n=0.0005:d=1.5 -map 0:v -f null - 2>&1 | grep -c freeze_start || true)
[ "$FREEZE" = 0 ] || echo "ATTENTION : $FREEZE passage(s) figé(s) > 1,5 s dans la couche 3D, vérifier la planche"
./assemble.sh
FINAL=$(ls -t out/*.mp4 | grep -v 'couche\|part' | head -1)
mkdir -p out/planche
i=0; for t in 0.3 2.5 4.5 6.5 8.5 10 11.5 13 15.5 $(python3 -c "print(round($DUR/30-0.3,2))"); do
  ffmpeg -v error -y -ss "$t" -i "$FINAL" -frames:v 1 -vf scale=270:480 out/planche/k$i.png; i=$((i+1)); done
ffmpeg -v error -y -i out/planche/k%d.png -vf tile=5x2 out/planche.png
ffmpeg -i "$FINAL" -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1
echo "vidéo : $FINAL  planche : out/planche.png"
