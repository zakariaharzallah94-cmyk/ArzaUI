#!/bin/bash
# ./rendre.sh <sortie.mp4> : avant, gestes.py, mains.py (rendu 3D), ../pub-portfolio/filme.cjs, son.py ; serveur 8126 sur /home/user/pub3d/message
set -e; cd "$(dirname "$0")"; mkdir -p out/r; [ -s out/r/b.mp4 ] || npx remotion render src/index.ts Vertical out/r/b.mp4 --muted --concurrency=${C:-4} --jpeg-quality=95 --crf=10 --x264-preset=veryfast --log=error --browser-executable=/opt/pw-browsers/chromium_headless_shell
ffmpeg -v error -y -i out/r/b.mp4 -i public/son.wav -map 0:v -map 1:a -vf "noise=alls=3:allf=t,format=yuv420p" -c:v libx264 -crf ${CRF:-19} -preset medium -af aresample=192000,alimiter=limit=0.63:level=false:attack=2:release=60,aresample=48000 -c:a aac -b:a 256k -movflags +faststart -shortest "$1"
