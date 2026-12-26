#!/bin/bash
# ./rendre-suivant.sh <sortie.mp4> : avant, voix-suivant.py, suivant.py, son-suivant.py ; serveur 8126 sur /home/user/pub3d/message (seq/dix = lien vers ../dix/seq).
# Le film à 60 i/s, plus les mouvements rapides recalculés à 480 i/s et moyennés (vrai flou, obturateur 270°), en parallèle.
set -e; cd "$(dirname "$0")"; mkdir -p out/s; rm -f out/s/*.mp4; B=out/s/paquet; NAV=--browser-executable=/opt/pw-browsers/chromium_headless_shell
npx remotion bundle src/index.ts --out-dir=$B --log=error
SEG=$(python3 -c "
import json; T=json.load(open('src/suivant.json'))['T']; m=T['mots']
for a,b in [(T['part']-.02,T['part']+.36),(T['part']+.46,T['choc1']+.04),(T['rembob'],T['rembob']+.16),(T['tap']+.08,T['tap']+.68)]+[(x-.13,x+.05) for x in m]+[(T['prix']-.12,T['prix']+.07),(T['ecris']-.17,T['ecris']+.11),(T['fin']-.28,T['fin']-.03)]: print(f'{round(a*60)}:{round(b*60)}',end=' ')")
npx remotion render $B Suivant out/s/v.mp4 --muted --concurrency=2 --jpeg-quality=95 --crf=10 --x264-preset=veryfast --log=error $NAV & P=$!
E=(-i out/s/v.mp4); F=''; L='[0:v]'; i=0
for s in $SEG; do a=${s%:*}; b=${s#*:}; i=$((i+1))
  npx remotion render $B SuivantFlou out/s/f$i.mp4 --frames=$((a*8))-$((b*8+7)) --muted --concurrency=2 --jpeg-quality=95 --crf=10 --x264-preset=veryfast --log=error $NAV
  E+=(-i out/s/f$i.mp4); F+="[$i:v]tmix=frames=6,select='eq(mod(n,8),5)',setpts=(N+$a)/60/TB,fps=60[s$i];$L[s$i]overlay=enable='between(n,$a,$b)':eof_action=pass[o$i];"; L="[o$i]"; done
wait $P; n=$((i+1))
ffmpeg -v error -y "${E[@]}" -i public/son-suivant.wav -filter_complex "$F${L}noise=alls=3:allf=t,format=yuv420p[v]" -map '[v]' -map $n:a -r 60 -c:v libx264 -crf ${CRF:-18} -preset medium -af aresample=192000,alimiter=limit=0.63:level=false:attack=2:release=60,aresample=48000 -c:a aac -b:a 256k -movflags +faststart -shortest "$1"
