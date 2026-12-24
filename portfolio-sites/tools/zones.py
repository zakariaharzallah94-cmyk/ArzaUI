# python zones.py <dossier du rendu appret.py> <garage/img/cote> : pièces de carrosserie -> tracés SVG (repère 1000 de large), image recadrée, ombre fondue aux bords
import sys, json
import cv2, numpy as np
from exr import lire
D,S=sys.argv[1],sys.argv[2]; L=lambda n: lire(f'{D}/masques/{n}.exr')
i=L('id'); i=np.rint(i if i.ndim==2 else i[...,0]).astype(int); p=L('pos'); n=L('nor'); y,z=p[...,1],p[...,2]; nz=n[...,2]
h,w=i.shape; k=1000/w
Z={ 'parechoc-av':(i==1)&(y<-1.93)&(z<.62)|(i==5)&(y<-1.9), 'aile-av':(i==1)&~((y<-1.93)&(z<.62))&(nz<.80)|(i==3)&(y<-.55)&(z<.80), 'capot':(i==1)&~((y<-1.93)&(z<.62))&(nz>=.80),
 'porte':i==2, 'pavillon':(i==3)&~((y<-.55)&(z<.80))&(z>.5), 'aile-ar':(i==4)&(y<1.50), 'parechoc-ar':(i==4)&(y>=1.50)|(i==5)&(y>1.5), 'bas':(i==5)&(y>=-1.9)&(y<=1.5)|(i==3)&(z<=.5)&(y>=-.55),
 'vitre':i==6, 'parebrise':(i==7)|(i==13), 'retro':i==8, 'phare':i==9, 'feu':i==10, 'jante-av':(i==11), 'jante-ar':(i==12) }
R={}
for nom,m in Z.items():
    m=m.astype(np.uint8)*255; f=max(1,round(w/900)); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((3*f,)*2,np.uint8)); 
    if nom.startswith('jante'): m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(25*f,)*2))
    c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); c=[q for q in c if cv2.contourArea(q)>w*w*2.2e-5]
    if not c: print('vide',nom); continue
    d='';A=0;cx=cy=0
    for q in c:
        a=cv2.contourArea(q); M=cv2.moments(q); cx+=M['m10'];cy+=M['m01'];A+=M['m00']
        e=cv2.approxPolyDP(q,.0009*w,True)[:,0]; d+='M'+'L'.join(f'{x*k:.1f} {v*k:.1f}' for x,v in e)+'Z'
    R[nom]=dict(d=d,c=[round(cx/A*k,1),round(cy/A*k,1)],a=round(A*k*k))
a=cv2.imread(D+'/cote.png',cv2.IMREAD_UNCHANGED).astype(np.float32); y0,y1=int(h*.17),int(h*.97); X,Y=np.arange(w)/w,(np.arange(h)-y0)/(y1-y0); f=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
v=f(X/.09)*f((1-X)/.09); v=v[None]*f((1-Y)/.20)[:,None]; a[...,3]*=np.where(i>0,1,v); cv2.imwrite(S+'.webp',np.clip(a[y0:y1],0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
json.dump(dict(y=round(y0*k,1),h=round((y1-y0)*k,1),z=R),open(S+'.json','w'),separators=(',',':')); print(w,y1-y0,len(open(S+'.json').read()),list(R))
