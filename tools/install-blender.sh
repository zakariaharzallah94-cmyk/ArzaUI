#!/bin/bash
# Installe Blender (version officielle, vérifiée par SHA-256) si absent : /opt/blender + /usr/local/bin/blender.
# Sans carte graphique : rendu avec Cycles sur CPU (EEVEE marche via Mesa logiciel mais avec du grain en damier).
set -euo pipefail
VER=5.2.5
if command -v blender >/dev/null && blender -b --version 2>/dev/null | grep -q "Blender $VER"; then echo "Blender $VER déjà installé"; exit 0; fi
TMP=$(mktemp -d)
curl -sSL -o "$TMP/b.tar.xz" "https://download.blender.org/release/Blender${VER%.*}/blender-$VER-linux-x64.tar.xz"
curl -sSL -o "$TMP/sums.txt" "https://download.blender.org/release/Blender${VER%.*}/blender-$VER.sha256"
WANT=$(grep "linux-x64.tar.xz" "$TMP/sums.txt" | awk '{print $1}')
GOT=$(sha256sum "$TMP/b.tar.xz" | awk '{print $1}')
[ "$WANT" = "$GOT" ] || { echo "empreinte SHA-256 incorrecte"; exit 1; }
tar -xf "$TMP/b.tar.xz" -C /opt
ln -sfn "/opt/blender-$VER-linux-x64" /opt/blender
ln -sf /opt/blender/blender /usr/local/bin/blender
rm -rf "$TMP"
# Bibliothèques OpenGL logicielles (utile seulement pour EEVEE).
DEBIAN_FRONTEND=noninteractive apt-get install -y -qq libegl1 libgl1-mesa-dri libgles2 >/dev/null 2>&1 || true
blender -b --version | head -1
