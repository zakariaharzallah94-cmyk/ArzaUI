#!/bin/bash
# essai.sh "A1:0.2,1.0 B5:1" [échelle] [ech] → planche /home/user/pub3d/testh/planche.jpg
cd "$(dirname "$0")/.."; O=/home/user/pub3d/testh; mkdir -p $O; mkdir -p $O/vieux; mv $O/*.png $O/vieux/ 2>/dev/null
for p in $1; do timeout 170 blender -b --factory-startup -P scene3d/scene.py -- --plan ${p%%:*} --temps ${p##*:} --echelle ${2:-0.33} --ech ${3:-8} $4 2>&1 | grep -aE "^IMAGE|Traceback|Error:|line [0-9]+" & done; wait
montage $O/*.png -tile 6x -geometry 360x640+4+4 -background '#222' $O/planche.jpg 2>/dev/null || python3 - <<'P'
import glob
from PIL import Image
f=sorted(glob.glob('/home/user/pub3d/testh/*.png')); n=min(6,len(f)); W=Image.new('RGB',(364*n,644*((len(f)+n-1)//n)))
for i,x in enumerate(f): W.paste(Image.open(x).convert('RGB').resize((360,640)),(364*(i%n),644*(i//n)))
W.save('/home/user/pub3d/testh/planche.jpg')
P
