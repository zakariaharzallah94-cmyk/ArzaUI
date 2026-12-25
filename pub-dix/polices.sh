#!/bin/bash
# polices des dix sites (Google Fonts, licence OFL), partie latine seulement
cd "$(dirname "$0")/public/polices"
prend() { [ -s "$1.woff2" ] || curl -s -A 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' "https://fonts.googleapis.com/css2?family=$2" | awk '/\/\* latin \*\//{l=1} l&&/url\(/{match($0,/https:[^)]*/);print substr($0,RSTART,RLENGTH);exit}' | xargs -r curl -s -o "$1.woff2"; }
prend Caprasimo Caprasimo; prend Sofia 'Sofia+Sans+Extra+Condensed:wght@800'; prend Tenor 'Tenor+Sans'; prend Saira 'Saira:wdth,wght@75,600'; prend Besley 'Besley:wght@500'
prend Josefin 'Josefin+Sans:wght@400'; prend Philosopher 'Philosopher:wght@700'; prend Hepta 'Hepta+Slab:wght@600'; ls -la
