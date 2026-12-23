# Données brutes pour les arbres : orthophotos (visible + infrarouge, IGN) et vignettes de rue (Panoramax) du cœur du quartier.
import json, os, sys, time, requests, numpy as np, cv2
from concurrent.futures import ThreadPoolExecutor
B='/home/user/pub3d/boislabbe/'; O=os.path.dirname(os.path.abspath(__file__))+'/../raw/arbres/'; os.makedirs(O+'v',exist_ok=True)
S=requests.Session(); S.headers['User-Agent']='carte-3d/1.0'; cx,cy,R=667089,6856172,700
def tuile(a):
    c,nom,i,j,px=a; k=2*R/4; b=(cx-R+i*k,cy+R-(j+1)*k,cx-R+(i+1)*k,cy+R-j*k)
    for e in range(4):
        r=S.get('https://data.geopf.fr/wms-r/wms',params=dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',LAYERS=c,STYLES='',CRS='EPSG:2154',BBOX=','.join(map(str,b)),WIDTH=px,HEIGHT=px,FORMAT='image/jpeg'),timeout=90)
        im=cv2.imdecode(np.frombuffer(r.content,np.uint8),1) if r.ok else None
        if im is not None: return nom,i,j,im
        time.sleep(2)
    print('échec',a,r.status_code,r.content[:200]); return nom,i,j,np.zeros((px,px,3),np.uint8)
if not os.path.exists(O+'irc.png'):
    n=1400; T={k:np.zeros((4*n,4*n,3),np.uint8) for k in('rvb','irc')}
    J=[(c,k,i,j,n) for c,k in(('HR.ORTHOIMAGERY.ORTHOPHOTOS','rvb'),('ORTHOIMAGERY.ORTHOPHOTOS.IRC','irc')) for i in range(4) for j in range(4)]
    with ThreadPoolExecutor(4) as e:
        for k,i,j,im in e.map(tuile,J): T[k][j*n:(j+1)*n,i*n:(i+1)*n]=im
    for k in T: cv2.imwrite(O+k+'.png',T[k])
P=json.load(open(B+'photos.json'))
def vig(i):
    f=O+f'v/{i}.jpg'
    if os.path.exists(f): return
    for e in range(3):
        try:
            r=S.get(P[i][4].replace('/sd.jpg','/thumb.jpg'),timeout=30)
            if r.ok and len(r.content)>3000: open(f,'wb').write(r.content); return
        except Exception: pass
        time.sleep(1)
# une photo tous les ~4 m par direction
L=[]; vus=set()
for i,p in enumerate(P):
    if not(-540<p[0]<400 and -460<-p[1]<350): continue
    k=(round(p[0]/4),round(p[1]/4),round(p[2]/40))
    if k in vus: continue
    vus.add(k); L.append(i)
print('vignettes',len(L))
with ThreadPoolExecutor(8) as e: list(e.map(vig,L))
print('ok',len(os.listdir(O+'v')))
