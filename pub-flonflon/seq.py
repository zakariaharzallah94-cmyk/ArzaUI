#!/usr/bin/env python3
# seq.py <dossier> : liste des images 3D disponibles (brouillon ou final) dans src/seq.json
import json,os,sys
d=sys.argv[1]; r='/home/user/pub3d/flonflon/'+d; m={'dossier':d}
for s in sorted(os.listdir(r)): m[s]=sorted(int(f[:4]) for f in os.listdir(f'{r}/{s}') if f.endswith('.webp') and not os.path.exists(f'{r}/{s}/{f}.t'))
json.dump(m,open(os.path.dirname(os.path.abspath(__file__))+'/src/seq.json','w')); print({a:len(b) for a,b in m.items()})
