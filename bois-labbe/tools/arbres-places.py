# Détection et classement des arbres : relevé laser (mnh) + orthophotos visible/infrarouge IGN + couleurs des photos de rue d'octobre 2020.
# Sorties : raw/arbres/arbres.npz puis (étape 2) public/assets/data/arbres-places.bin
import json, numpy as np, cv2, os, sys
from scipy import ndimage as nd
B='/home/user/pub3d/boislabbe/'; I=os.path.dirname(os.path.abspath(__file__))+'/..'; O=I+'/raw/arbres/'; D=I+'/public/assets/data/'
R=700; N=2800
mnh=np.load(B+'mnh.npy'); bat=np.load(B+'masque_bat.npy')>0
rvb=cv2.resize(cv2.imread(O+'rvb.png'),(N,N),interpolation=cv2.INTER_AREA).astype(np.float32); irc=cv2.resize(cv2.imread(O+'irc.png'),(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)
pir,rg=irc[...,2],irc[...,1]; ndvi=(pir-rg)/(pir+rg+1)
veg=nd.gaussian_filter(ndvi,1.5)
Z=np.fromfile(D+'zones.bin',np.uint8).reshape(1400,1400); Z2=np.kron(Z,np.ones((2,2),np.uint8))
db=nd.binary_dilation(bat,iterations=2)
v=np.where(db,0,np.clip(mnh,0,38)); v[(veg<.02)&(mnh>0)]=0
# câbles, mâts : disparaissent à l'ouverture morphologique
op=nd.grey_opening(v,size=(3,3)); v=np.minimum(v,op+1.5)
np.save(O+'cano.npy',v.astype(np.float32))
G=nd.gaussian_filter(v,1.3)
# maxima à fenêtre variable : un houppier de rayon ~ .9+.14h
cand=[]
mx=(G==nd.maximum_filter(G,size=5))&(G>2.4)
ys,xs=np.nonzero(mx); o=np.argsort(-G[ys,xs]); ys,xs=ys[o],xs[o]
pris=np.zeros((N,N),bool); garde=[]
from collections import defaultdict
g=defaultdict(list)
for y,x in zip(ys,xs):
    h=G[y,x]; bleu=0
    r=max(3.2,(1.0+.17*h)*2) # en pixels de 0,5 m
    ok=True; c=int(r//8)+1
    for a in range(-2,3):
        for b in range(-2,3):
            for (yy,xx,hh) in g[(y//16+a,x//16+b)]:
                d=np.hypot(yy-y,xx-x)
                if d<r: ok=False; break
                if d<r*2.1: # selle peu marquée = même houppier
                    t=np.linspace(0,1,int(d)+2); s=G[(y+(yy-y)*t).astype(int),(x+(xx-x)*t).astype(int)].min()
                    if s>.9*h and d<r*1.55: ok=False; break
            if not ok: break
        if not ok: break
    if ok: g[(y//16,x//16)].append((y,x,h)); garde.append((y,x,h))
print('maxima',len(ys),'gardés',len(garde))
# partage des eaux pour l'étendue de chaque houppier
mk=np.zeros((N,N),np.int32)
for i,(y,x,h) in enumerate(garde): mk[y,x]=i+2
fond=(G<1.6); mk[fond]=1
im=cv2.cvtColor(np.clip(255-G/38*255,0,255).astype(np.uint8),cv2.COLOR_GRAY2BGR)
im2=np.clip(255-G*6.5,0,255).astype(np.uint8)
lab=cv2.watershed(cv2.cvtColor(im2,cv2.COLOR_GRAY2BGR),mk.copy()); lab[lab<2]=0
n=len(garde); idx=np.arange(2,n+2)
for i,(y,x,h) in enumerate(garde):
    s=(slice(max(y-30,0),y+31),slice(max(x-30,0),x+31)); m=lab[s]==i+2; lab[s][m&(G[s]<.3*h)]=0
aire=nd.sum(np.ones_like(lab),lab,idx)*.25; cy,cx=np.array(nd.center_of_mass(G,lab,idx)).T
hmax=nd.maximum(v,lab,idx); 
gros=nd.gaussian_filter(rvb,(1,1,0)); moy=lambda a:nd.mean(a,lab,idx)
b_,g_,r_=[moy(gros[...,k]) for k in range(3)]; p_=moy(nd.gaussian_filter(pir,1)); nv=moy(ndvi); irr=moy(irc[...,1]); irb=moy(irc[...,0])
sd=nd.standard_deviation(mnh,lab,idx)
x=(cx+.5)/2-R; z=(cy+.5)/2-R; ray=np.sqrt(aire/np.pi)
np.savez(O+'arbres.npz',x=x,z=z,h=hmax,r=ray,aire=aire,b=b_,g=g_,rv=r_,pir=p_,ndvi=nv,irr=irr,irb=irb,sd=sd,px=(np.array([q[1] for q in garde])+.5)/2-R,pz=(np.array([q[0] for q in garde])+.5)/2-R)
np.save(O+'lab.npy',lab)
print('hauteurs',np.nanpercentile(hmax,[5,25,50,75,95,99.5]).round(1),'rayons',np.nanpercentile(ray,[5,25,50,75,95,99.5]).round(1))
