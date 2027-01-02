#!/bin/bash
# ./rendre-crayon.sh <sortie.mp4> : « Le prix rayé » en trois morceaux (reprend seul). Avant : rendu-crayon.py rendre puis video, make-audio-crayon.py
set -e; cd "$(dirname "$0")"; T=out/crayon; mkdir -p $T; : > $T/l.txt
[ -d $T/b ] || npx remotion bundle src/index.ts --out-dir "$PWD/$T/b" --log=error >/dev/null
for m in "a 0 1378" "b 1379 1930" "c 1931 $(python3 -c "import json;print(json.load(open('src/crayon.json'))['duree']-1)")"; do set -- "$1" $m; echo "file '$2.mp4'" >> $T/l.txt; [ -s $T/$2.mp4 ] && continue
npx remotion render $T/b PubCrayon $T/$2-t.mp4 --muted --frames=$3-$4 --concurrency=${C:-4} --jpeg-quality=95 --crf=10 --x264-preset=veryfast --log=error --browser-executable=/opt/pw-browsers/chromium_headless_shell && mv $T/$2-t.mp4 $T/$2.mp4; echo "$2 $(date +%T)"; done
ffmpeg -v error -y -f concat -i $T/l.txt -i public/mix-crayon.wav -map 0:v -map 1:a -vf "noise=alls=2:allf=t,format=yuv420p" -c:v libx264 -crf ${CRF:-19} -preset medium -af aresample=192000,alimiter=limit=0.63:level=false:attack=2:release=60,aresample=48000 -c:a aac -b:a 256k -movflags +faststart -shortest "$1"; ls -la "$1"
