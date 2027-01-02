#!/bin/bash
# Assemble les images Blender (720×1280) en vidéo 1080×1920 : agrandissement lanczos, netteté légère,
# halo lumineux (bloom) doux, grain fin ; puis la bande-son normalisée à −14 LUFS. -> out/pub-arza.mp4 (+ copie légère)
set -euo pipefail
cd "$(dirname "$0")"
N=$(ls frames/f_*.png | wc -l)
[ "$N" -ge 510 ] || { echo "il manque des images ($N/510)"; exit 1; }
ffmpeg -v error -y -framerate 30 -i frames/f_%04d.png -i audio/mix.wav -filter_complex \
  "[0:v]scale=1080:1920:flags=lanczos,unsharp=5:5:0.5:5:5:0.0,format=gbrp,split[a][b];[b]curves=all='0/0 0.6/0 1/1',gblur=sigma=28[glow];[a][glow]blend=all_mode=screen:all_opacity=0.35,noise=c0s=4:c0f=t+u:all_seed=7,fade=t=out:st=16.75:d=0.25,format=yuv420p[v]" \
  -map "[v]" -map 1:a -c:v libx264 -crf 15 -maxrate 30M -bufsize 60M -preset slow -tune film -profile:v high -c:a pcm_s16le -shortest out/brut.mov
LUFS=$(ffmpeg -hide_banner -i out/brut.mov -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1 | awk '{print $2}')
GAIN=$(python3 -c "print(round(-14 - ($LUFS), 2))")
ffmpeg -v error -y -i out/brut.mov -c:v copy -af "volume=${GAIN}dB,alimiter=limit=0.89:level=false" -c:a aac -b:a 192k -ar 48000 -movflags +faststart out/pub-arza.mp4
ffmpeg -v error -y -i out/pub-arza.mp4 -c:v libx264 -crf 19 -maxrate 12M -bufsize 24M -preset slow -pix_fmt yuv420p -c:a copy -movflags +faststart out/pub-arza-tiktok.mp4
rm -f out/brut.mov
ffmpeg -i out/pub-arza.mp4 -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1
i=0; for s in 0.5 3.2 5.8 8.0 10.3 12.6 14.5 16.4; do ffmpeg -v error -y -ss $s -i out/pub-arza.mp4 -frames:v 1 -vf scale=270:480 out/k$i.png; i=$((i+1)); done
ffmpeg -v error -y -i out/k%d.png -vf tile=8x1 out/planche.png && rm -f out/k*.png
ls -la out/pub-arza.mp4 out/pub-arza-tiktok.mp4
