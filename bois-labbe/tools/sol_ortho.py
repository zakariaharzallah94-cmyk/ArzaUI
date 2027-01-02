"""Orthophoto IGN 20 cm (HR.ORTHOIMAGERY.ORTHOPHOTOS, Licence Ouverte) par tuiles -> /home/user/pub3d/boislabbe/sol/ortho20.npy. A lancer depuis pub3d/boislabbe."""
import json, requests, numpy as np, cv2, os
from concurrent.futures import ThreadPoolExecutor
C=json.load(open('centre.json')); cx,cy,R=C['cx'],C['cy'],C['R']
S=requests.Session(); S.headers['User-Agent']='carte-3d/1.0'
P=350; n=int(2*R/P); K=P*5; os.makedirs('sol/tuiles',exist_ok=True)
def t(a):
    i,j=a; f=f'sol/tuiles/{i}_{j}.jpg'
    if not (os.path.exists(f) and os.path.getsize(f)>20000):
        b=(cx-R+i*P, cy+R-(j+1)*P, cx-R+(i+1)*P, cy+R-j*P)
        for _ in range(4):
            r=S.get('https://data.geopf.fr/wms-r/wms',params=dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',LAYERS='HR.ORTHOIMAGERY.ORTHOPHOTOS',STYLES='',CRS='EPSG:2154',BBOX=','.join(map(str,b)),WIDTH=K,HEIGHT=K,FORMAT='image/jpeg'),timeout=90)
            if r.ok and 'image' in r.headers.get('content-type',''): open(f,'wb').write(r.content); break
    return i,j,cv2.imread(f)
A=np.zeros((n*K,n*K,3),np.uint8)
with ThreadPoolExecutor(4) as e:
    for i,j,im in e.map(t,[(i,j) for j in range(n) for i in range(n)]): A[j*K:(j+1)*K,i*K:(i+1)*K]=im
np.save('sol/ortho20.npy',A); print(A.shape,A.mean())
