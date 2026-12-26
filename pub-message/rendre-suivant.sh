#!/bin/bash
# ./rendre-suivant.sh <sortie.mp4> : avant, voix-suivant.py, suivant.py, son-suivant.py ; serveur 8126 sur /home/user/pub3d/message (seq/dix = lien vers ../dix/seq).
set -e; cd "$(dirname "$0")"; mkdir -p out/s; npx remotion render src/index.ts Suivant out/s/v.mp4 --muted --concurrency=${C:-4} --jpeg-quality=95 --crf=10 --x264-preset=veryfast --log=error --browser-executable=/opt/pw-browsers/chromium_headless_shell
ffmpeg -v error -y -i out/s/v.mp4 -i public/son-suivant.wav -map 0:v -map 1:a -vf "noise=alls=3:allf=t,format=yuv420p" -c:v libx264 -crf ${CRF:-18} -preset medium -af aresample=192000,alimiter=limit=0.63:level=false:attack=2:release=60,aresample=48000 -c:a aac -b:a 256k -movflags +faststart -shortest "$1"
