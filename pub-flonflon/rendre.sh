#!/bin/bash
# ./rendre.sh <sortie.mp4> [Court] : film (ou version courte) par morceaux, vrai flou de mouvement (N sous-images par image, moyenne des 3/4). P="p00 p01" : seulement ces morceaux.
# Avant : file.sh (images 3D), intercale.py, seq.py final, son.py ; serveur 8127 sur /home/user/pub3d/flonflon
set -e
cd "$(dirname "$0")"; F=${2:-Vertical}; T=${R:-out/r-$F}; mkdir -p "$T"
[ -d "$T/bundle" ] || npx remotion bundle src/index.ts --out-dir "$PWD/$T/bundle" --log=error > /dev/null
partie() { # nom début fin (images) sous-images
  [ -s "$T/$1.mp4" ] && return 0; [[ -n "$P" && " $P " != *" $1 "* ]] && return 0
  npx remotion render "$T/bundle" $F "$T/$1-brut.mp4" --props="{\"sous\":$4}" --frames=$(($2 * $4))-$(($3 * $4 - 1)) --muted --concurrency=${C:-4} --jpeg-quality=95 --crf=11 --x264-preset=veryfast --log=error \
    --browser-executable=/opt/pw-browsers/chromium_headless_shell 2>&1 | grep -v 'emor\|docker\|Detected' || true
  [ -s "$T/$1-brut.mp4" ] || { echo "ÉCHEC $1 (disque : $(df -h --output=avail "$T" | tail -1))"; exit 1; }
  local n=$(($4 > 1 ? $4 * 3 / 4 : 1))
  ffmpeg -v error -y -i "$T/$1-brut.mp4" -vf "$([ $4 -gt 1 ] && echo "tmix=frames=$n,select='eq(mod(n,$4),$((n - 1)))',")setpts=N/60/TB" -r 60 -c:v libx264 -crf 11 -preset veryfast -an "$T/$1-tmp.mp4"
  mv "$T/$1-tmp.mp4" "$T/$1.mp4"; rm "$T/$1-brut.mp4"; echo "$1 $(date +%T)"
}
B=(0:4 144:8 234:6 281:1 349:4 408:1 550:4 645:6 705:4 742:8 782:4 870:6 910:4 984:4 1024:8 1086:4 1146:12 1356:4 1430:2 1640:4 1700:2 1752:4 1836:0); S=son
[ $F = Court ] && { B=(0:6 36:4 80:12 124:4 136:12 168:4 175:12 207:4 318:12 518:4 654:2 732:4 936:0); S=son-court; }
: > "$T/liste.txt"
for ((i = 0; i < ${#B[@]} - 1; i++)); do a=${B[i]%:*}; z=${B[i + 1]%:*}; n=$(printf p%02d $i); partie $n $a $z ${B[i]#*:}; echo "file '$n.mp4'" >> "$T/liste.txt"; done
[ -n "$P" ] && exit 0
ffmpeg -v error -y -f concat -i "$T/liste.txt" -i public/$S.wav -vf "noise=alls=${GRAIN:-2}:allf=t,format=yuv420p" -c:v libx264 -crf ${CRF:-19} -preset medium -af aresample=192000,alimiter=limit=0.63:level=false:attack=2:release=60,aresample=48000 -c:a aac -b:a 320k -movflags +faststart -shortest "$1"
