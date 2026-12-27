#!/bin/bash
# Toutes les images définitives de la pub : une par circuit de lumière, l'enseigne à 1 000 €, la profondeur, le tableau. ~25 min seul
cd "$(dirname "$0")"; O=/home/user/pub3d/vitrine; B="nice -n 4 blender -b --factory-startup -P"
$B vitrine.py -- --fmt haut --l 1440 --ech 28 --sortie $O --circuits rue,enseigne,vitrine,boutique,ardoise,neon
$B vitrine.py -- --fmt haut --l 1440 --ech 28 --sortie $O --circuits enseigne,rue --mot "1 000 €" --suf -prix
$B vitrine.py -- --fmt haut --l 720 --ech 12 --sortie $O --prof 1
$B tableau.py -- --l 1200 --ech 48 --sortie $O
