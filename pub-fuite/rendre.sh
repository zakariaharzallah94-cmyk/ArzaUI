#!/bin/bash
# Rendu sans images sur le disque, en 16 morceaux (4 à la fois) : bash rendre.sh <mp4> [morceaux à refaire, tous sinon]
# Avant : calques.cjs, temps.py, voix-montage.py pose, gestes.py, ecran.cjs, son.py, scene3d/passes.sh puis passes2.sh
cd "$(dirname "$0")"; M=$1; shift; Q=16; export Q W=/home/user/pub3d/fuite/morceaux; mkdir -p "$W" "$(dirname "$M")"; export N=$(python3 -c "import json;print(round(json.load(open('temps.json'))['fin']*60))")
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
un() { nice -n 1 python3 film.py "$W/$1.mp4" $((N*$1/Q)):$((N*($1+1)/Q)) > "$W/$1.log" 2>&1; echo "morceau $1 $(date +%T)"; }; export -f un
printf '%s\n' ${@:-$(seq 0 $((Q-1)))} | xargs -P${P:-4} -I{} bash -c 'un {}'
[ -n "$SANS" ] && { echo MORCEAUX; exit; }   # SANS=1 : les morceaux seulement
for i in $(seq 0 $((Q-1))); do echo "file $W/$i.mp4"; done > "$W/liste.txt"
ffmpeg -y -v error -f concat -safe 0 -i "$W/liste.txt" -i public/son.wav -c:v libx264 -preset slow -crf ${CRF:-17} -pix_fmt yuv420p -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -shortest -movflags +faststart "$M"
ls -la "$M"; ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets,width,height,r_frame_rate -of csv=p=0 "$M"; echo "attendu $N"
