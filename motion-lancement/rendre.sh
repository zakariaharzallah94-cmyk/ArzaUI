#!/bin/bash
# ./rendre.sh <Vertical|Paysage> <sortie.mp4>
# Vrai flou de mouvement : 4 sous-images par image (8 pendant le mur 3D, 16 pendant le fouet), moyenne des 3/4 (obturateur 270°), grain ajouté après.
set -e
cd "$(dirname "$0")"
ID=$1; T=out/r-$ID; mkdir -p "$T"
partie() { # nom début fin sous-images
  [ -s "$T/$1.mp4" ] && return
  npx remotion render src/index.ts "$ID" "$T/$1-brut.mp4" --props="{\"sous\":$4}" --frames=$(($2 * $4))-$(($3 * $4 - 1)) --concurrency=4 --jpeg-quality=95 --crf=8 --x264-preset=ultrafast --log=error \
    --browser-executable=/opt/pw-browsers/chromium_headless_shell 2>&1 | grep -v 'emor\|docker\|Detected' || true
  local n=$(($4 * 3 / 4))
  ffmpeg -v error -y -i "$T/$1-brut.mp4" -vf "tmix=frames=$n,select='eq(mod(n,$4),$((n - 1)))',setpts=N/60/TB" -r 60 -c:v libx264 -crf 8 -preset ultrafast "$T/$1-tmp.mp4"
  mv "$T/$1-tmp.mp4" "$T/$1.mp4"; rm "$T/$1-brut.mp4"
}
partie a 0 180 4
partie b1 180 210 16
partie b2 210 404 8
partie c 404 672 4
printf "file 'a.mp4'\nfile 'b1.mp4'\nfile 'b2.mp4'\nfile 'c.mp4'\n" > "$T/liste.txt"
ffmpeg -v error -y -f concat -i "$T/liste.txt" -i public/son.wav -vf "noise=alls=5:allf=t,format=yuv420p" -c:v libx264 -crf 17 -preset slow -c:a aac -b:a 256k -movflags +faststart -shortest "$2"
