#!/bin/bash
# Assemble les deux moitiés, puis la couche textes + audio (assemble.sh), et fabrique une planche de contrôle.
set -euo pipefail
DUR=$(python3 -c "import json;print(json.load(open('src/voice.json'))['duration'])")
# Morceaux de 300 images : part1, part2, (part3…), décodés puis réencodés presque sans perte (robuste).
CHUNK=${CHUNK:-300}
NP=$(( (DUR + CHUNK - 1) / CHUNK ))
INPUTS=(); LABELS=""
for k in $(seq 1 "$NP"); do
  [ -f "out/part$k.mp4" ] || { echo "manque out/part$k.mp4 (./render-3d.sh $k)"; exit 1; }
  INPUTS+=(-i "out/part$k.mp4"); LABELS="$LABELS[$((k - 1)):v]"
done
ffmpeg -v error -y "${INPUTS[@]}" -filter_complex "${LABELS}concat=n=$NP:v=1:a=0[v]" -map "[v]" \
  -c:v libx264 -crf 8 -preset medium -pix_fmt yuv420p out/couche-3d.mp4
GOT=$(ffprobe -v error -count_frames -show_entries stream=nb_read_frames -of csv=p=0 out/couche-3d.mp4 | tr -d ,)
[ "$GOT" = "$DUR" ] || { echo "couche 3D : $GOT images au lieu de $DUR"; exit 1; }
# Image figée plus d'1,5 s dans la couche 3D = assemblage raté (ou plan vraiment immobile) : on prévient.
FREEZE=$(ffmpeg -i out/couche-3d.mp4 -vf freezedetect=n=0.0005:d=1.5 -map 0:v -f null - 2>&1 | grep -c freeze_start || true)
[ "$FREEZE" = 0 ] || echo "ATTENTION : $FREEZE passage(s) figé(s) > 1,5 s dans la couche 3D, vérifier la planche"
# Image noire = un pixel NaN de la 3D étalé par le bloom (04/12) : on prévient avec les numéros d'image.
python3 ../tools/check-black.py out/couche-3d.mp4 || echo "ATTENTION : images noires dans la couche 3D (pixel NaN + bloom), voir la liste ci-dessus"
./assemble.sh
FINAL=$(ls -t out/*.mp4 | grep -v 'couche\|part\|tiktok' | head -1)
mkdir -p out/planche
i=0; for t in $(python3 -c "d=$DUR/30;print(' '.join(str(round(0.3+k*(d-0.6)/9,2)) for k in range(10)))"); do
  ffmpeg -v error -y -ss "$t" -i "$FINAL" -frames:v 1 -vf scale=270:480 out/planche/k$i.png; i=$((i+1)); done
ffmpeg -v error -y -i out/planche/k%d.png -vf tile=5x2 out/planche.png
ffmpeg -i "$FINAL" -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1
# Copie légère (~20 Mo) facile à enregistrer sur le téléphone et à poster sur TikTok.
LIGHT="${FINAL%.mp4}-tiktok.mp4"
ffmpeg -v error -y -i "$FINAL" -c:v libx264 -crf 21 -maxrate 8M -bufsize 16M -preset slow -profile:v high -pix_fmt yuv420p \
  -c:a aac -b:a 192k -movflags +faststart "$LIGHT"
echo "vidéo : $FINAL  légère : $LIGHT  planche : out/planche.png"
