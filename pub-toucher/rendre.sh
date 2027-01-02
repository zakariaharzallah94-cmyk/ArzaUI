#!/bin/bash
# Rendu complet : bash rendre.sh <dossier d'images> <mp4> ; reprend seul. Lancer avant : textes.cjs, temps.py, sac-film.cjs, filme.cjs fumee, voix-montage.py pose, son.py
cd "$(dirname "$0")"; D=$1; M=$2; mkdir -p "$D" "$(dirname "$M")"; N=$(python3 -c "import json;print(round(json.load(open('temps.json'))['fin']*60))")
nice -n ${PRIO:-1} python3 film.py "$D" 0:$N:2 > "$D-1.log" 2>&1 & nice -n ${PRIO:-1} python3 film.py "$D" 1:$N:2 > "$D-2.log" 2>&1 & wait
echo "$(ls "$D" | wc -l) / $N"; ffmpeg -y -v error -framerate 60 -i "$D/%04d.jpg" -i public/son.wav -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -shortest -movflags +faststart "$M"; ls -la "$M"
