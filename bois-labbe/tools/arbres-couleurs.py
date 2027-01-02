# Couleur d'octobre de chaque arbre, lue dans les photos de rue (projection du houppier, visibilité par le relevé laser, médiane sur plusieurs photos).
import json, numpy as np, cv2, os, sys
B='/home/user/pub3d/boislabbe/'; O=os.path.dirname(os.path.abspath(__file__))+'/../raw/arbres/'
P=json.load(open(B+'photos.json')); A=np.load(O+'arbres.npz'); mnh=np.load(B+'mnh.npy'); R=700
T=np.fromfile(O+'../../public/assets/data/terrain.bin','<i2').reshape(701,701)*.01
from scipy.ndimage import map_coordinates
ter=lambda x,z:(lambda r:r if np.ndim(x) else float(r[0]))(map_coordinates(T,[(np.atleast_1d(z)+R)/2,(np.atleast_1d(x)+R)/2],order=1,mode='nearest'))
X,Z,H,Ra=A['x'],A['z'],A['h'],np.maximum(A['r'],1.2); bon=np.isfinite(X); Y=np.zeros_like(X); Y[bon]=ter(X[bon],Z[bon])
HC=2.1; F=.483
def proj(p,i):
    dx,dz=X[i]-p[0],Z[i]+p[1]; a=np.radians(p[2]); av=dx*np.sin(a)-dz*np.cos(a); la=dx*np.cos(a)+dz*np.sin(a); return av,la
def visible(p,yc,i,hy,frac=1):
    x0,z0=p[0],-p[1]; d=np.hypot(X[i]-x0,Z[i]-z0); n=int(d/.7)
    t=np.linspace(.8/d,max(1-(Ra[i]*frac+.6)/d,.01),max(n,2)); xs=x0+(X[i]-x0)*t; zs=z0+(Z[i]-z0)*t; h=yc+HC+(Y[i]+hy-yc-HC)*t
    s=ter(xs,zs)+mnh[np.clip(((zs+R)*2).astype(int),0,2799),np.clip(((xs+R)*2).astype(int),0,2799)]
    return (s>h).mean()<.09
if __name__=='__main__':
    S={}; vs=[int(f[:-4]) for f in os.listdir(O+'v')]
    for k,q in enumerate(vs):
        im=cv2.imread(O+f'v/{q}.jpg'); p=P[q]
        if im is None: continue
        w,h=im.shape[1],im.shape[0]; yc=float(ter(p[0],-p[1])); hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); 
        d=np.hypot(X-p[0],Z+p[1]); av,la=proj(p,slice(None)); C=np.nonzero(bon&(d<55)&(d>5)&(av>3)&(np.abs(la)<av*.95)&(H>3))[0]
        for i in C:
            u=w*(.5+F*la[i]/av[i]); dy=Y[i]-yc-HC; v0=h*.47-w*F*(dy+H[i]*.92)/av[i]; v1=h*.47-w*F*(dy+H[i]*.5)/av[i]; ru=w*F*Ra[i]*.65/av[i]
            if ru*(v1-v0)<60 or v1<8: continue
            hv=min(H[i]*.72,(h*.47-4)/(w*F)*av[i]+HC-Y[i]+yc)
            if not visible(p,yc,i,hv): continue
            a,b,c,e=int(max(u-ru,0)),int(min(u+ru,w)),int(max(v0,0)),int(min(v1,h))
            if b-a<4 or e-c<4: continue
            m=im[c:e,a:b].reshape(-1,3); hs=hsv[c:e,a:b].reshape(-1,3); ciel=(hs[:,2]>150)&(hs[:,1]<38); f=~ciel&(hs[:,2]>18)
            if f.sum()<25: continue
            S.setdefault(int(i),[]).append((float(d[i]),float(ciel.mean()),int(f.sum()),*np.median(m[f],0).tolist(),*np.percentile(m[f][:,2],[80]).tolist(),float(np.mean((hs[f][:,1]>110)&((hs[f][:,0]<9)|(hs[f][:,0]>168)))),float(np.mean((hs[f][:,1]>110)&(hs[f][:,0]>=9)&(hs[f][:,0]<19))),float(np.mean((hs[f][:,1]>90)&(hs[f][:,0]>=19)&(hs[f][:,0]<31))),float(np.mean((hs[f][:,1]>50)&(hs[f][:,0]>=31)&(hs[f][:,0]<85))),float(np.mean(hs[f][:,1]<60)),q))
    json.dump(S,open(O+'couleurs.json','w')); print('arbres vus',len(S),'photos',len(vs))
