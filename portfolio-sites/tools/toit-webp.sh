#!/bin/bash
# toit-webp.sh <dossier PNG> [dossier PNG prioritaire] : rendus -> couvreur/toit/NNN.webp
D=$(dirname "$0")/../couvreur/toit; mkdir -p $D
for i in $(seq -f %03g 0 55); do s=; for d in "$2" "$1"; do [ -n "$d" ] && [ -s $d/$i.png ] && s=$d/$i.png && break; done; [ -n "$s" ] && echo "$s $D/$i.webp"; done | xargs -P 3 -L 1 sh -c 'convert "$0" -define webp:alpha-quality=90 -quality 80 "$1"'
ls $D | wc -l; du -sh $D
