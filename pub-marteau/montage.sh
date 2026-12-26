#!/bin/bash
# ./montage.sh <dossier d'images webp> <sortie.mp4> [pas] : images 3D → 1080×1920, légère netteté, grain, son. pas=2 pour un brouillon (une image sur deux)
set -e; P=${3:-1}; T=$(mktemp -d); i=0; F=$(python3 -c "import json;print(round(json.load(open('src/temps.json'))['fin']*30))")
for ((f=0; f<F; f+=P)); do ln -s "$(realpath "$1")/$(printf %04d $f).webp" $T/$(printf %04d $i).webp; i=$((i+1)); done
ffmpeg -v error -y -framerate 30/$P -i $T/%04d.webp -i public/son.wav -vf "scale=1080:1920:flags=lanczos,unsharp=5:5:.45,noise=alls=3:allf=t,fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 17 -maxrate 18M -bufsize 30M -c:a aac -b:a 256k -shortest -movflags +faststart "$2"
ffprobe -v error -show_entries format=duration,size -of csv=p=0 "$2"
