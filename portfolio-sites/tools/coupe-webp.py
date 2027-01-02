# python coupe-webp.py <rendu coupe.py> <couvreur/img/coupe>
import sys,os,json
from PIL import Image
D,S=sys.argv[1:3]; os.makedirs(S,exist_ok=True)
for f in sorted(os.listdir(D)):
    if f[0].isdigit() and f.endswith('.png'): Image.open(f'{D}/{f}').save(f'{S}/{f[:-4]}.webp',quality=82,alpha_quality=90,method=6)
e=json.load(open(D+'/echelle.json')); e['metre']=round(e['metre'],1); json.dump(e,open(S+'/echelle.json','w')); print(sum(os.path.getsize(f'{S}/{f}') for f in os.listdir(S))//1024,'Ko')
