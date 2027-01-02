import json,numpy as np,cv2
O='/home/user/ArzaUI/bois-labbe/public/assets/data/'; R=700; k=2; N=2*R*k; Z=np.zeros((N,N),np.uint8)
px=lambda P:np.round((np.asarray(P,float)[:,:2]+R)*k).astype(np.int32)
mnh=np.load('mnh.npy'); bat=np.load('masque_bat.npy')
Z[(cv2.GaussianBlur(np.clip(mnh,0,30),(0,0),5)>5)&(bat==0)]=5
osm=json.load(open('osm_local.json')); ligne=lambda l,w,v:cv2.polylines(Z,[px(l)],False,v,max(1,int(round(w*k))))
for o in osm:
    t=o['t']; l=o.get('l')
    if not l: continue
    ferme=l[0]==l[-1] and len(l)>3
    if ferme and (t.get('amenity') in('parking','parking_space')) and t.get('parking')!='underground': cv2.fillPoly(Z,[px(l)],3)
    elif ferme and t.get('leisure') in('pitch','track','playground','fitness_station'): cv2.fillPoly(Z,[px(l)],6)
    elif ferme and (t.get('highway')=='pedestrian' or t.get('place')=='square' or t.get('amenity')=='marketplace'): cv2.fillPoly(Z,[px(l)],4)
for o in osm:
    t=o['t']; h=t.get('highway'); l=o.get('l')
    if l and h in('footway','path','steps','cycleway','pedestrian'): ligne(l,3 if h!='path' else 2,4)
rt=json.load(open(O+'routes.json')); car=[r for r in rt if r['nature'] and not r['nature'].startswith(('Sentier','Escalier','Chemin'))]
W=lambda r:(r['w'] or 4.5)+1
for r in car: ligne(r['l'],W(r)+5,2)
for o in osm:
    if o.get('l') and o['t'].get('highway')=='service': ligne(o['l'],4.5,3)
for r in car: ligne(r['l'],W(r),1)
Z[bat>0]=7; z1=Z[::2,::2]
z1.tofile(O+'zones.bin'); print(z1.shape,np.bincount(z1.ravel()))
K=np.array([[60,110,60],[90,90,90],[150,120,130],[130,90,60],[170,190,190],[40,70,30],[60,60,190],[230,230,230]],np.uint8); cv2.imwrite('zones0.png',K[z1])
