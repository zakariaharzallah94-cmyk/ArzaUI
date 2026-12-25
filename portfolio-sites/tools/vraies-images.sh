#!/bin/bash
# vraies images 3D là où l’interpolation bave : vraies-images.sh <site> <images, ex. 114-141:0.75,55.5> <ech> (téléphone ; pour ordinateur, ajouter ces positions à la ligne « large » de file.txt)
cd /home/user/pub3d/dix; T=/home/user/ArzaUI/portfolio-sites/tools; s=$1
touch debut-$s; date +%T > extra-$s.log; FILS=4 blender -b --factory-startup -P $T/films/$s.py -- --fmt haut --images "$2" --l 720 --ech $3 --sortie rendus/$s >> extra-$s.log 2>&1
python3 - "$s" <<'P'
import sys,glob,os
s=sys.argv[1]; D=f'/home/user/pub3d/dix/rendus/{s}/'; debut=os.path.getmtime(f'/home/user/pub3d/dix/debut-{s}'); X=[float(os.path.basename(p)[5:-5]) for p in glob.glob(D+'haut_????.??.webp') if os.path.getctime(p)>debut]; n=0
for k in range(214):
    t=k*.75
    if any(3*int(x//3)<t<3*int(x//3)+3 for x in X):
        for p in (f'{D}flu-haut/{k:04d}.webp',f'{D}sans-craie-haut/{k:04d}.webp'):
            if os.path.exists(p): os.remove(p); n+=1
print('intermédiaires à refaire',n,'images neuves',len(X))
P
python3 $T/film10.py $s haut rendus/$s $T/../$s tout >> extra-$s.log 2>&1
[ $s = cape ] && python3 $T/craie.py rendus/cape haut >> extra-$s.log 2>&1 && python3 $T/film10.py cape haut rendus/cape $T/../cape video >> extra-$s.log 2>&1
echo "PRET $s $(date +%T) $(grep -c '^IMAGE' extra-$s.log) images"; grep -iE "Traceback|Error" extra-$s.log | head -3
