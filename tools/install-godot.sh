#!/bin/bash
# Installe Godot (moteur de jeu libre) si absent : /opt/godot + /usr/local/bin/godot.
# Note : l'empreinte officielle (SHA512-SUMS sur GitHub) n'est pas joignable depuis cette machine ;
# le binaire vient du site officiel downloads.godotengine.org (HTTPS).
set -euo pipefail
VER=4.7.2
if command -v godot >/dev/null && godot --headless --version 2>/dev/null | grep -q "^$VER"; then echo "Godot $VER déjà installé"; exit 0; fi
TMP=$(mktemp -d)
curl -sSL -o "$TMP/godot.zip" "https://downloads.godotengine.org/?version=$VER&flavor=stable&slug=linux.x86_64.zip&platform=linux.64"
mkdir -p /opt/godot
python3 -c "import zipfile,sys;zipfile.ZipFile(sys.argv[1]).extractall('/opt/godot')" "$TMP/godot.zip"
B=$(ls /opt/godot | grep -i "v$VER.*linux.x86_64" | head -1)
chmod +x "/opt/godot/$B" && ln -sf "/opt/godot/$B" /usr/local/bin/godot
rm -rf "$TMP"
godot --headless --version | tail -1
