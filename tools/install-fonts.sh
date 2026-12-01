#!/bin/bash
# Polices pour les vidéos (toutes libres : SIL OFL, sauf Luckiest Guy en Apache 2.0) :
# 1. télécharge les fichiers TTF statiques depuis Google Fonts dans assets/fonts/ (versionnés dans le dépôt) ;
# 2. les installe sur la machine (/usr/local/share/fonts/arza) pour le canvas 3D, ffmpeg drawtext, ImageMagick, les couvertures.
# Relançable sans risque (ne retélécharge pas ce qui existe déjà). Usage : bash tools/install-fonts.sh
set -u
cd "$(dirname "$0")/.."
DEST=assets/fonts
mkdir -p "$DEST" /usr/local/share/fonts/arza

# famille Google Fonts | graisses | dossier de licence dans github.com/google/fonts
FONTS="Outfit|400;700;800;900|ofl/outfit
TikTok Sans|400;700;900|ofl/tiktoksans
Fredoka|600;700|ofl/fredoka
Poppins|700;800;900|ofl/poppins
Rubik|800;900|ofl/rubik
Baloo 2|800|ofl/baloo2
Bebas Neue|400|ofl/bebasneue
Anton|400|ofl/anton
Archivo Black|400|ofl/archivoblack
Luckiest Guy|400|apache/luckiestguy
Titan One|400|ofl/titanone
Lilita One|400|ofl/lilitaone"

while IFS='|' read -r fam weights lic; do
  base=${fam// /}
  for w in ${weights//;/ }; do
    out="$DEST/$base-$w.ttf"
    [ -s "$out" ] && continue
    url=$(curl -s "https://fonts.googleapis.com/css2?family=${fam// /+}:wght@$w" | grep -oE "https://fonts.gstatic.com/[^)]+\.ttf" | head -1)
    [ -n "$url" ] && curl -s -o "$out" "$url" && echo "police : $out" || echo "ÉCHEC : $fam $w"
  done
  lf="$DEST/LICENSE-$base.txt"
  if [ ! -s "$lf" ]; then
    f=OFL.txt; [[ $lic == apache/* ]] && f=LICENSE.txt
    curl -sf -o "$lf" "https://raw.githubusercontent.com/google/fonts/main/$lic/$f" || echo "licence manquante : $fam"
  fi
done <<< "$FONTS"

cp -f "$DEST"/*.ttf /usr/local/share/fonts/arza/
fc-cache -f >/dev/null 2>&1
echo "$(ls "$DEST"/*.ttf | wc -l) fichiers de police installés"
