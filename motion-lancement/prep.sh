#!/bin/bash
# Outils Remotion et images. Police Inter : installée sur le système.
set -e
cd "$(dirname "$0")"
mkdir -p public out
ln -sfn ../images public/images
[ -e node_modules ] || cp -al ../temps-ecran-3d/node_modules node_modules
python3 son.py
