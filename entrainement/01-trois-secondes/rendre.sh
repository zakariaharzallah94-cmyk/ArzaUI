#!/bin/bash
# bash rendre.sh <dossier des morceaux> <mp4> : reprend seul (vider le dossier après un changement d'image)
cd "$(dirname "$0")"; D=$1; mkdir -p "$D" out; N=$(python3 -c "import json;print(round(json.load(open('temps.json'))['fin']*60))"); P=${PAR:-4}
for ((i=0;i<P;i++)); do nice -n 2 python3 film.py "$D" $i:$N:$P > "$D.$i.log" 2>&1 & done; wait
(for ((m=0;m<N;m+=40)); do printf "file '%s/%04d.mp4'\n" "$D" $m; done) > "$D.txt"
ffmpeg -y -v error -f concat -safe 0 -i "$D.txt" -i public/son.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 320k -movflags +faststart "$2"; ls -la "$2"
