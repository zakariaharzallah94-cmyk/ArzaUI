#!/bin/bash
# filmer.sh <file 1|2> : filme les six sites (écran sous la barre d'adresse : 405×631), deux files en parallèle
cd "$(dirname "$0")"; export HAUT=631 SCENES=$PWD/scenes.cjs SEQ=/home/user/pub3d/mer/seq/; F="node ../pub-portfolio/filme.cjs"
if [ "$1" = 1 ]; then $F bains 0 162; $F choco 0 250; else $F elec 0 168; $F boxe 0 142; $F lagrive 0 200; fi; echo FIN
