#!/bin/bash
# ./rendre.sh <mp4> : deux navigateurs à la fois, morceaux de 60 images gardés dans /home/user/pub3d/p397/film/ (vider ce dossier après un changement), puis la bande-son
set -e; cd "$(dirname "$0")"; M=/home/user/pub3d/p397/film; mkdir -p $M; N=$(python3 -c "import json;print(round(json.load(open('temps.json'))['fin']*60))"); P=60
seq 0 $P $((N-1)) | xargs -P ${PAR:-2} -I{} bash -c 'a={}; z=$((a+'$P')); [ $z -gt '$N' ] && z='$N'; o='$M'/$(printf %04d $a).mp4; [ -f $o ] || { node film.cjs $o.tmp.mp4 $a:$z > $o.log 2>&1 && mv $o.tmp.mp4 $o; }'
for a in $(seq 0 $P $((N-1))); do echo "file '$M/$(printf %04d $a).mp4'"; done > $M/liste.txt
ffmpeg -v error -y -f concat -safe 0 -i $M/liste.txt -i public/son.wav -map 0:v -map 1:a -vf "noise=alls=3:allf=t" -c:v libx264 -preset slow -crf ${CRF:-17} -profile:v high -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -ar 48000 -movflags +faststart "$1"
ffprobe -v error -show_entries format=duration,size:stream=codec_type,width,height,avg_frame_rate,nb_frames -of compact "$1"
