#!/bin/bash
# Prépare public/ (polices, grain, bande-son) avant un rendu.
set -e
cd "$(dirname "$0")"
mkdir -p public/fonts
cp ../assets/fonts/Outfit-*.ttf ../assets/fonts/Anton-400.ttf public/fonts/
python3 - <<'PY'
import numpy as np
from PIL import Image
rng = np.random.default_rng(7)
for i in range(6):
    Image.fromarray(rng.normal(128, 40, (960, 540)).clip(0, 255).astype(np.uint8), 'L').save(f'public/grain{i}.png', optimize=True)
PY
python3 make-audio.py
[ -e node_modules ] || cp -al ../temps-ecran-3d/node_modules node_modules
