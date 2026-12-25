#!/bin/bash
# ./rendre.sh <sortie.mp4> : pub par morceaux (coupes.py) avec vrai flou de mouvement. P="p00 p01" : seulement ces morceaux.
# Avant : prep.py, filme-tout.sh, mini.py, son.py, serveurs 8123 (portfolio-sites) et 8126 (/home/user/pub3d/dix)
set -e
cd "$(dirname "$0")"; T=${R:-out/r}; mkdir -p "$T"
[ -d "$T/bundle" ] || npx remotion bundle src/index.ts --out-dir "$PWD/$T/bundle" --log=error > /dev/null
partie() { # nom début fin (images) sous-images
  [ -s "$T/$1.mp4" ] && return 0; [[ -n "$P" && " $P " != *" $1 "* ]] && return 0
  npx remotion render "$T/bundle" Vertical "$T/$1-brut.mp4" --props="{\"sous\":$4}" --frames=$(($2 * $4))-$(($3 * $4 - 1)) --concurrency=${C:-3} --jpeg-quality=95 --crf=8 --x264-preset=ultrafast --log=error \
    --browser-executable=/opt/pw-browsers/chromium_headless_shell 2>&1 | grep -v 'emor\|docker\|Detected' || true
  local n=$(($4 > 1 ? $4 * 3 / 4 : 1))
  ffmpeg -v error -y -i "$T/$1-brut.mp4" -vf "$([ $4 -gt 1 ] && echo "tmix=frames=$n,select='eq(mod(n,$4),$((n - 1)))',")setpts=N/60/TB" -r 60 -c:v libx264 -crf 8 -preset ultrafast -an "$T/$1-tmp.mp4"
  mv "$T/$1-tmp.mp4" "$T/$1.mp4"; mv "$T/$1-brut.mp4" "$T/brut.mp4"; echo "$1 $(date +%T)"
}
B=($(python3 coupes.py)); : > "$T/liste.txt"
for ((i = 0; i < ${#B[@]} - 1; i++)); do a=${B[i]%:*}; z=${B[i + 1]%:*}; n=$(printf p%02d $i); partie $n $a $z ${B[i]#*:}; echo "file '$n.mp4'" >> "$T/liste.txt"; done
[ -n "$P" ] && exit 0
ffmpeg -v error -y -f concat -i "$T/liste.txt" -i public/son.wav -vf "noise=alls=${GRAIN:-2}:allf=t,format=yuv420p" -c:v libx264 -crf ${CRF:-19} -preset medium -af aresample=192000,alimiter=limit=0.63:level=false:attack=2:release=60,aresample=48000 -c:a aac -b:a 320k -movflags +faststart -shortest "$1"
