"""Étape 2 : relief adouci à 0,5 m (rues, parkings et places lisses ; talus, buttes et rampe gardés) puis terrain.bin (2 m) et zones.bin (1 m)."""
import sys, json, os, shutil, numpy as np, cv2, pickle, tifffile
from scipy import ndimage as nd
from shapely.geometry import Point, LineString, Polygon
sys.path.insert(0,__file__.rsplit('/',1)[0]); import sol_trace as T
from sol_classe_outils import masque, remplir, R, k, N
O='/home/user/ArzaUI/bois-labbe/public/assets/data/'
for n in ('terrain','zones'):
    if not os.path.exists(f'sol/{n}0.bin'): shutil.copy(O+n+'.bin',f'sol/{n}0.bin')
mnt=tifffile.imread('mnt.tif').astype(np.float32); z0=json.load(open(O+'terrain.json'))['altitude_base']; mnt-=z0
H=cv2.resize(mnt,(N,N),interpolation=cv2.INTER_LINEAR); H0=H.copy()
M=np.load('sol/matiere.npy'); bas=np.load('sol/bas.npy'); bat=np.load('masque_bat.npy')>0
rampe=masque(T.RAMPE); d3=lambda m,n: cv2.dilate(m.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n)))>0
dur=(bas|np.isin(M,[0,1,2,3,4,7]))&~bat
G=lambda a,s:cv2.GaussianBlur(a.astype(np.float32),(0,0),s*k)
def lisse(H,m,s): # moyenne limitée au masque m
    p=G(m,s); return np.where(m,G(np.where(m,H,0),s)/np.maximum(p,1e-4),H)
# 1. restes de guérites, autos, murets dans le MNT : bosses étroites sur sol dur
fond=lisse(H,dur,12); D=np.where(dur,H-fond,0); ouv=cv2.morphologyEx(D,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(27,27)))
gy,gx=np.gradient(H0,1/k); pente=np.hypot(gx,gy)
bosse=dur&(D-ouv>.2)&~d3(rampe,21); lab,n=nd.label(bosse); t=np.bincount(lab.ravel()); h=nd.maximum(D-ouv,lab,range(n+1)); garde=(t<220*k*k)&(h>.38); garde[0]=False; bosse=d3(garde[lab],5)
print('bosses retirées',int(garde.sum()),'surface m2',bosse.sum()/k/k)
def boucher(H,trou):
    i=nd.distance_transform_edt(trou,return_distances=False,return_indices=True); F=H[i[0],i[1]]
    for s in (6,3,1.5,.8): F=np.where(trou,G(F,s),H)
    return F
H=boucher(H,bosse&~bat)
# petites constructions (guérites, abris) : le MNT garde une bosse dessous
lab,n=nd.label(bat); t=np.bincount(lab.ravel()); pt=t<170*k*k; pt[0]=False; petit=d3(pt[lab],7)&~d3(rampe,9); H=boucher(H,petit)
# 2. lissage sans traverser les murs de soutènement (filtre bilatéral guidé par la hauteur)
bilat=lambda H,s,r: cv2.bilateralFilter(H.astype(np.float32),int(2*round(1.5*s*k)+1),r,s*k)
H1=bilat(H,2.2,.22); H2=lisse(H1,dur&(pente<.5),1.4); Hs=bilat(H,.9,.3); w=np.clip(G(dur&~rampe,.8)*1.3-.15,0,1); H=Hs*(1-w)+H2*w
r_=bas&~rampe; w=np.clip(G(r_,.7)*1.4-.2,0,1); H=H*(1-w)+lisse(H,r_&(pente<.6),3.2)*w
jardin=~dur&~bat; w=np.clip(G(jardin,1)*1.4-.2,0,1); hors=~masque(T.HERO.buffer(40)); H=np.where(hors,H*(1-w)+bilat(H,2.2,.4)*w,H)
gy,gx=np.gradient(H,1/k); H=np.where(np.hypot(gx,gy)<1.2,G(H,.45),H)
# 3. rampe du parking souterrain : plancher régulier, bords nets
axe=LineString([(37,59.4),(37.3,54),(37,48),(35.8,43),(33.8,38.2),(31.5,32.7),(28.4,26.2),(25.3,19.8),(22.6,13.5),(20.2,7.6)])
y_=np.array([H0[int((p[1]+R)*k),int((p[0]+R)*k)] for p in axe.coords],float); s_=np.array([axe.project(Point(p)) for p in axe.coords]); y_=np.minimum.accumulate(y_); print('rampe',s_.round(0),y_.round(2))
large=d3(rampe,3); ii,jj=np.nonzero(large); pts=[axe.project(Point((j+.5)/k-R,(i+.5)/k-R)) for i,j in zip(ii,jj)]; bord=d3(rampe,15)&~large&(np.arange(N)[:,None]/k-R<58)
i=nd.distance_transform_edt(bord|large,return_distances=False,return_indices=True); F=H[i[0],i[1]]
for s in (2,1,.6): F=np.where(bord|large,G(F,s),F)
Hh=np.where(bord|large,np.maximum(F,H),H); np.save('sol/relief_haut.npy',Hh.astype(np.float32)); H=Hh.copy(); H[ii,jj]=np.interp(pts,s_,cv2.GaussianBlur(y_.reshape(1,-1),(3,1),.7).ravel())
np.save('sol/relief.npy',H.astype(np.float32))
g=np.arange(0,2*R+1,2); G2=nd.map_coordinates(cv2.GaussianBlur(H,(0,0),1.0),np.meshgrid(g*k-.5,g*k-.5,indexing='ij'),order=1,mode='nearest'); np.round(G2*100).astype('<i2').tofile(O+'terrain.bin')
Z=np.zeros((N//2,N//2),np.uint8); m1=M[::2,::2]; b1=bas[::2,::2]; mnh=np.load('mnh.npy'); bois=(cv2.GaussianBlur(np.clip(mnh,0,30),(0,0),5)>5)[::2,::2]
Z[(m1==5)&bois]=5; Z[m1==6]=4; Z[m1==7]=6; Z[np.isin(m1,[0,1])]=2; Z[np.isin(m1,[2,3,4])]=4; Z[b1]=1
park=np.zeros((N,N),np.uint8)
for o in json.load(open('osm_local.json')):
    l=o.get('l')
    if l and l[0]==l[-1] and len(l)>3 and o['t'].get('amenity')=='parking' and o['t'].get('parking')!='underground': remplir(park,Polygon(l).buffer(0),1)
for n_ in ('parking_n','parking_nn','parking','place_rouge','parking_ne'): remplir(park,T.BAS[n_],1)
Z[b1&(park[::2,::2]>0)]=3; park[:]=0; remplir(park,T.NIVEAU_TROTTOIR['parking_paves'],1); Z[park[::2,::2]>0]=3; Z[bat[::2,::2]]=7; Z.tofile(O+'zones.bin'); print('zones',np.bincount(Z.ravel(),minlength=8))
def ombrage(m,f,x0,x1,z0_,z1,kk):
    s=m[int((z0_+R)*k):int((z1+R)*k),int((x0+R)*k):int((x1+R)*k)]; gy,gx=np.gradient(s,1/k); n=np.dstack([-gx*2,-gy*2,np.ones_like(gx)]); n/=np.linalg.norm(n,axis=2,keepdims=True); L=np.array([-.6,-.6,.5]); h=(np.clip(n@(L/np.linalg.norm(L)),0,1)*255).astype(np.uint8)
    cv2.imwrite(f,cv2.resize(h,None,fx=kk/k,fy=kk/k))
ombrage(H,'sol/v/hs1.jpg',-520,350,-430,330,1.5); ombrage(H,'sol/v/hs2.jpg',-60,160,-60,140,5)
