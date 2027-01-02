#!/usr/bin/env bash
# Une pub par jour : ./pub-du-jour.sh rend la prochaine variante pas encore faite ; ./pub-du-jour.sh 4 rend la variante 4.
# Les variantes sont dans src/variantes.json (textes, ordre des plans « sans », appel à l'action).
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out/pubs
N=$(node -p "require('./src/variantes.json').length")
I=${1:-}
if [ -z "$I" ]; then
  for k in $(seq 1 "$N"); do
    ls out/pubs/*-v"$(printf %02d "$k")"-*.mp4 >/dev/null 2>&1 || { I=$k; break; }
  done
  [ -n "$I" ] || { echo "Les $N variantes sont faites : ajoute-en dans src/variantes.json."; exit 1; }
fi
PROPS=$(mktemp --suffix=.json)
NOM=$(node -e "const fs=require('fs'); const v=require('./src/variantes.json')[$I-1]; if (v.voix && !fs.existsSync('public/voix/'+v.nom+'.wav')) require('child_process').execSync('/home/user/voix/venv/bin/python voix.py $I', {stdio: 'inherit'}); if (fs.existsSync('public/voix/'+v.nom+'.wav')) v.audio='voix/'+v.nom+'.wav'; fs.writeFileSync('$PROPS', JSON.stringify(v)); console.log(v.nom)" | tail -1)
SORTIE=out/pubs/$(date +%F)-v$(printf %02d "$I")-$NOM.mp4
npx remotion render src/index.ts PubOrganiseur "$SORTIE" --props="$PROPS" --crf=18 --concurrency=4 \
  --browser-executable=/opt/pw-browsers/chromium_headless_shell --log=error
rm -f "$PROPS"
echo "$SORTIE"
