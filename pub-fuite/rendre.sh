#!/bin/bash
# Rendu complet sans images sur le disque : bash rendre.sh <mp4> [morceaux]. Avant : calques.cjs, temps.py, voix-montage.py pose, gestes.py, ecran.cjs, son.py, scene3d/passes.sh puis passes2.sh
cd "$(dirname "$0")"; M=$1; Q=${2:-3}; W=/home/user/pub3d/fuite/morceaux; mkdir -p "$W" "$(dirname "$M")"; N=$(python3 -c "import json;print(round(json.load(open('temps.json'))['fin']*60))")
for i in $(seq 0 $((Q-1))); do nice -n 1 python3 film.py "$W/$i.mp4" $((N*i/Q)):$((N*(i+1)/Q)) > "$W/$i.log" 2>&1 & done; wait
for i in $(seq 0 $((Q-1))); do echo "file $W/$i.mp4"; done > "$W/liste.txt"
ffmpeg -y -v error -f concat -safe 0 -i "$W/liste.txt" -i public/son.wav -c:v libx264 -preset slow -crf ${CRF:-17} -pix_fmt yuv420p -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -shortest -movflags +faststart "$M"
ls -la "$M"; ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets,width,height,r_frame_rate -of csv=p=0 "$M"; echo "attendu $N"
