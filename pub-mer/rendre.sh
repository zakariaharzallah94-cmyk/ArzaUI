#!/bin/bash
# ./rendre.sh <mp4> : quatre morceaux en parallèle (film.py), puis la bande-son ; reprend les morceaux déjà faits dans /home/user/pub3d/mer/m4/
set -e; cd "$(dirname "$0")"; M=/home/user/pub3d/mer/${LOT:-m4}; mkdir -p $M; N=1095
C=(0 57 90 123 158 189 234 267 309 354 389 432 489 522 559 600 633 661 692 739 809 844 875 899 949 999 1049 $N)
seq 0 $((${#C[@]}-2)) | xargs -P 4 -I{} bash -c 'C=('"${C[*]}"'); i={}; o='$M'/$(printf %02d $i).mp4; [ -f $o ] || { python3 film.py $o.tmp.mp4 ${C[$i]}:${C[$((i+1))]} > $o.log 2>&1 && mv $o.tmp.mp4 $o; }'
for i in $(seq 0 $((${#C[@]}-2))); do echo "file '$M/$(printf %02d $i).mp4'"; done > $M/liste.txt
ffmpeg -v error -y -f concat -safe 0 -i $M/liste.txt -i public/son.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf ${CRF:-17} -profile:v high -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -ar 48000 -movflags +faststart -t 18.25 "$1"
ffprobe -v error -show_entries format=duration,size:stream=codec_type,width,height,avg_frame_rate,nb_frames -of compact "$1"
