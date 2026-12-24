#!/bin/bash
# ./rendre.sh <sortie.mp4> : film par morceaux, avec vrai flou de mouvement (N sous-images par image, moyenne des 3/4) là où le montage bouge.
# P="p00 p01" : seulement ces morceaux. Avant : scènes filmées (filme.cjs), Terre (terre.py), python3 son.py, et le serveur : cd /home/user/pub3d/portfolio && python3 -m http.server 8124 --bind 127.0.0.1
set -e
cd "$(dirname "$0")"; T=${R:-out/r}; mkdir -p "$T"
[ -d "$T/bundle" ] || npx remotion bundle src/index.ts --out-dir "$PWD/$T/bundle" --log=error > /dev/null
partie() { # nom début fin (images) sous-images
  [ -s "$T/$1.mp4" ] && return 0; [[ -n "$P" && " $P " != *" $1 "* ]] && return 0
  npx remotion render "$T/bundle" Vertical "$T/$1-brut.mp4" --props="{\"sous\":$4}" --frames=$(($2 * $4))-$(($3 * $4 - 1)) --concurrency=4 --jpeg-quality=95 --crf=8 --x264-preset=ultrafast --log=error \
    --browser-executable=/opt/pw-browsers/chromium_headless_shell 2>&1 | grep -v 'emor\|docker\|Detected' || true
  local n=$(($4 > 1 ? $4 * 3 / 4 : 1))
  ffmpeg -v error -y -i "$T/$1-brut.mp4" -vf "$([ $4 -gt 1 ] && echo "tmix=frames=$n,select='eq(mod(n,$4),$((n - 1)))',")setpts=N/60/TB" -r 60 -c:v libx264 -crf 8 -preset ultrafast -an "$T/$1-tmp.mp4"
  mv "$T/$1-tmp.mp4" "$T/$1.mp4"; rm "$T/$1-brut.mp4"; echo "$1 $(date +%T)"
}
B=(0:4 376:8 458:4 602:8 652:1 942:16 1034:1 1466:16 1510:1 1826:28 1858:1 1974:8 2036:4 2144:8 2216:4 2664:8 2715:0); : > "$T/liste.txt"
for ((i = 0; i < ${#B[@]} - 1; i++)); do a=${B[i]%:*}; z=${B[i + 1]%:*}; n=$(printf p%02d $i); partie $n $a $z ${B[i]#*:}; echo "file '$n.mp4'" >> "$T/liste.txt"; done
[ -n "$P" ] && exit 0
ffmpeg -v error -y -f concat -i "$T/liste.txt" -i public/son.wav -vf "noise=alls=${GRAIN:-2}:allf=t,format=yuv420p" -c:v libx264 -crf ${CRF:-20} -preset medium -c:a aac -b:a 256k -movflags +faststart -shortest "$1"
