import json, requests, cv2, numpy as np, sys
from concurrent.futures import ThreadPoolExecutor
from pyproj import Transformer
T=Transformer.from_crs(4326,2154,always_xy=True); c=json.load(open('centre.json'))
S=requests.Session(); F={}
for b in ('2.5445,48.8015,2.5495,48.8075','2.5495,48.8015,2.5535,48.8045','2.5495,48.8045,2.5535,48.8080','2.5535,48.8015,2.5595,48.8075'):
    for f in S.get('https://api.panoramax.xyz/api/search',params=dict(bbox=b,limit=1000),timeout=60).json().get('features',[]): F[f['id']]=f
F=list(F.values()); json.dump(F,open('panoramax.json','w'))
P=[]
for f in F:
    x,y=T.transform(*f['geometry']['coordinates'][:2]); p=f['properties']; P.append((x-c['cx'],y-c['cy'],p.get('view:azimuth'),p.get('pers:interior_orientation',{}).get('field_of_view'),f['assets']['sd']['href'],f['id'],p.get('datetime'),[q.get('name') for q in f.get('providers',[])]))
print(len(P),P[0]); json.dump(P,open('photos.json','w'))
im=cv2.imread('ortho_apercu.jpg')
for x,y,a,*_ in P:
    u,v=int(x+700),int(700-y)
    if a is not None: cv2.arrowedLine(im,(u,v),(int(u+14*np.sin(np.radians(a))),int(v-14*np.cos(np.radians(a)))),(0,0,255),1,tipLength=.4)
cv2.imwrite('photos_carte.jpg',im[250:1100,150:1300])
sel=[]
for p in sorted(P,key=lambda p:p[0]**2+p[1]**2):
    if all((p[0]-q[0])**2+(p[1]-q[1])**2>55**2 or abs((p[2]or 0)-(q[2]or 0))>100 for q in sel): sel.append(p)
    if len(sel)==24: break
def d(p): return cv2.imdecode(np.frombuffer(S.get(p[4],timeout=40).content,np.uint8),1)
with ThreadPoolExecutor(8) as e: I=list(e.map(d,sel))
print(I[0].shape)
t=[]
for p,i in zip(sel,I):
    j=cv2.resize(i,(480,270)) if i.shape[1]/i.shape[0]<1.9 else cv2.resize(i,(480,240)); j=cv2.copyMakeBorder(j,0,270-j.shape[0],0,0,0); cv2.putText(j,f'{P.index(p)} {p[0]:.0f},{p[1]:.0f} az{p[2]}',(6,262),0,.55,(0,255,255),2); t.append(j)
cv2.imwrite('planche1.jpg',np.vstack([np.hstack(t[k:k+4]) for k in range(0,24,4)]))
