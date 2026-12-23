"""Étape 5 : cartes de poids (sol-p1, sol-p2 : 2048, plus fines dans le cœur), teinte et humidité (1024) -> public/assets/tex"""
import sys, json, numpy as np, cv2, pickle
from scipy import ndimage as nd
from shapely.geometry import Polygon, LineString, Point, box
sys.path.insert(0,__file__.rsplit('/',1)[0]); import sol_trace as T
from sol_classe_outils import masque, remplir, R, k, N
O='/home/user/ArzaUI/bois-labbe/public/assets/tex/'
M=np.load('sol/matiere.npy'); bas=np.load('sol/bas.npy'); bat=np.load('masque_bat.npy')>0; H=np.load('sol/relief.npy'); mnh=np.load('mnh.npy'); C=pickle.load(open('sol/chaussee.pkl','rb'))
G=lambda a,s:cv2.GaussianBlur(a.astype(np.float32),(0,0),s*k)
n=2048; WX=[(-700,0),(-540,.08),(360,.88),(700,1)]; WZ=[(-700,0),(-440,.13),(340,.83),(700,1)] # position (m) -> texture ; mêmes nombres dans src/sol.js
u=(np.arange(n)+.5)/n; ax=np.interp(u,[b for a,b in WX],[a for a,b in WX]); az=np.interp(u,[b for a,b in WZ],[a for a,b in WZ])
ii,jj=np.meshgrid((az+R)*k-.5,(ax+R)*k-.5,indexing='ij'); ech=lambda A:cv2.remap(A.astype(np.float32),jj.astype(np.float32),ii.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
cl=lambda *i:ech(G(np.isin(M,i),.42)); w=dict(rouge=cl(1,3),pave=cl(2,3),beton=cl(4),herbe=cl(5),terre=cl(6))
# vieilles dalles qui percent l'enrobé : Place Rodin, départ, axes piétons
V=np.zeros((N,N),np.float32); yy,xx=np.mgrid[0:N,0:N].astype(np.float32); xx=(xx+.5)/k-R; yy=(yy+.5)/k-R
for x,z,r,f in [(30,62,3.2,.9),(33,79,2.6,.8),(44,82,6,.85),(22,54,4,.7),(8,35,5,.75),(-13,12,6,.7),(-64,-178,13,.95),(-88,-166,8,.9),(-52,-176,7,.9),(-110,-172,8,.6),(-150,-165,11,.9),(-140,-150,9,.8),(-60,-216,12,.85),(-48,-205,9,.8),(11.5,-105,9,.55),(32,-110,8,.8),(5,-122,6,.6),(58,-190,7,.6),(107,7,7,.7),(80,-20,7,.5),(-76,-60,7,.6),(-118,-108,7,.7),(60,30,6,.4),(-160,-100,8,.6),(56,14,5,.7)]:
    d=np.hypot(xx-x,yy-z)/r; V=np.maximum(V,np.clip(1.25-d,0,1)*f)
w['dalle']=ech(V); im=lambda L:(np.clip(np.dstack(L[::-1]),0,1)*255+.5).astype(np.uint8); LL=[cv2.IMWRITE_WEBP_QUALITY,101]
p1=im([w['rouge'],w['pave'],w['beton']]); p2=im([w['herbe'],w['terre'],w['dalle']]); q=lambda a:(np.round(a/8.)*8).clip(0,255).astype(np.uint8); cv2.imwrite(O+'sol-p1.webp',q(p1),LL); cv2.imwrite(O+'sol-p2.webp',q(p2),LL)
# teinte basse fréquence sans ombre ni voiture : écart à la moyenne de sa propre matière
m=1024; A=np.load('sol/ortho20.npy'); A=cv2.resize(A,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32); L_=A.mean(2); net=(mnh<1)&~bat&(L_>82)&(L_<205); Tt=np.ones((N,N,3),np.float32)
for c in range(8):
    s=net&(M==c)
    if s.sum()<50: continue
    moy=A[s].mean(0); p=G(s,3); e=np.dstack([G(np.where(s,A[...,i],0),3) for i in range(3)])/np.maximum(p,1e-3)[...,None]/moy; e=np.where((p>.04)[...,None],e,1); Tt=np.where((M==c)[...,None],np.clip(e,.72,1.3),Tt)
Tt=np.dstack([G(Tt[...,i],1.5) for i in range(3)]); g=Tt.mean(2,keepdims=True); Tt=g+(Tt-g)*.8
sp=(M==7); Tt[sp]=np.array([.98,.72,.66]) # terrains de sport : enrobé bleu passé
pt=cv2.resize(np.clip(Tt/2,0,1),(m,m),interpolation=cv2.INTER_AREA); cv2.imwrite(O+'sol-teinte.webp',(pt*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
# humidité : creux du relief, caniveaux, quelques flaques voulues ; feuilles ; ombre au pied des murs
dur=(M!=5)&(M!=6)&~bat; creux=np.clip((G(H,3.5)-H)/.05,0,1)*.45+np.clip((G(H,9)-G(H,1))/.10,0,1)*.3
db=nd.distance_transform_edt(bas)/k; can=np.exp(-((db-.7)/.7)**2)*bas*.38; hum=.18+creux+can
for x,z,r,f in [(29.5,58.5,2.6,.75),(24,52,3.2,.7),(31.6,66,1.7,.6),(20,45,3,.65),(36.5,71.5,2,.55),(13,37,3,.6),(4,27,3.4,.6),(-8,14,3,.6),(-18,1,3.4,.6),(-31,-12,3.4,.55),(33,77.5,1.3,.5),(44,75,3.6,.6),(50,84,3,.5),(104,10,2.6,.65),(98,1,3,.6),(94,16,2.4,.5),(17,-121,2.4,.6),(20,-105,2.6,.6),(9,-117,2.2,.6),(3,-100,2.4,.5),(22,-95,2,.55),(52,-176,2.6,.6),(44,-168,2.4,.55),(60,-182,2,.6),(-60,-175,2.2,.6),(-66,-170,2,.55),(-150,-160,4,.6),(-170,-162,3.4,.55),(-100,-85,3.6,.5),(-62,-46,3,.5),(-50,-60,4,.45),(-20,-40,4,.45)]: hum+=np.clip(1.3-np.hypot(xx-x,yy-z)/r,0,1)*f
hum=np.where(dur,hum,hum*.35); can_=G((mnh>3)&~bat,2.5); dm=nd.distance_transform_edt(~bat)/k; dk=np.abs(np.where(bas,db,-nd.distance_transform_edt(~bas)/k)); feu=np.clip(can_*1.2,0,1)*(.35+.65*np.exp(-(dk/1.1)**2))+np.exp(-(dm/.9)**2)*can_*.6; ao=1-.62*np.exp(-(dm/1.0)**2)-.25*np.exp(-(dm/3.5)**2)
q3=np.dstack([ao,feu,hum]); q3=cv2.resize(q3.astype(np.float32),(m,m),interpolation=cv2.INTER_AREA); cv2.imwrite(O+'sol-humide.webp',(np.clip(q3,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90])
import os; print({f:os.path.getsize(O+f)//1024 for f in ('sol-p1.webp','sol-p2.webp','sol-teinte.webp','sol-humide.webp')})
