#!/bin/bash
# ./montage.sh <dossier d'images webp à 60 i/s> <sortie.mp4> [pas] : étalonnage (etalonnage.txt : halo, contraste, léger voile), grain très fin contre les bandes, son. pas=2 pour un brouillon à 30 i/s
set -e; P=${3:-1}; T=$(mktemp -d); i=0; F=${IMAGES:-$(python3 -c "import json;print(round(json.load(open('src/temps.json'))['fin']*60))")}
for ((f=0; f<F; f+=P)); do ln -s "$(realpath "$1")/$(printf %04d $f).webp" $T/$(printf %04d $i).webp; i=$((i+1)); done
ffmpeg -v error -y -framerate 60/$P -i $T/%04d.webp -i ${SON:-public/son.wav} -filter_complex "[0]$(cat etalonnage.txt),noise=alls=2:allf=t,format=yuv420p[v]" -map "[v]" -map 1:a -c:v libx264 -preset slow -crf 17 -maxrate 24M -bufsize 40M -c:a aac -b:a 256k -shortest -movflags +faststart "$2"
ffprobe -v error -show_entries format=duration,size -of csv=p=0 "$2"
