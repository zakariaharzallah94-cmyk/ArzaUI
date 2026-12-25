#!/bin/bash
# filme les manipulations (deux navigateurs au plus) ; reprend seul, ne refait pas les images déjà là
cd "$(dirname "$0")"; export SCENES=$PWD/scenes.cjs SEQ=/home/user/pub3d/dix/seq/; mkdir -p out
for s in ${@:-lunettes trattoria vauquelot choco tierce lormeau lagrive altana piscine}; do node ../pub-portfolio/filme.cjs $s 0 100 2>&1 | cut -c1-160; done
echo FINFILME $(date +%T)
