"""Étape 3 : maillage adaptatif du sol (bords de chaussée exacts, bordures en relief) -> public/assets/data/sol-maillage.bin"""
import sys, json, numpy as np, cv2, pickle, struct, triangle as tr
from scipy import ndimage as nd
from scipy.spatial import cKDTree
import shapely; from shapely.geometry import LineString, Polygon, MultiPolygon, Point, box
from shapely.ops import unary_union
sys.path.insert(0,__file__.rsplit('/',1)[0]); import sol_trace as T
from sol_classe_outils import masque, R, k, N
O='/home/user/ArzaUI/bois-labbe/public/assets/data/'
C=pickle.load(open('sol/chaussee.pkl','rb')); Hh=np.load('sol/relief_haut.npy'); Hb=np.load('sol/relief.npy'); HB=.13
C=C.difference(T.RAMPE.buffer(.3)); C=MultiPolygon([p for p in C.geoms if p.area>10])
# bateaux : bordure abaissée devant les passages piétons et les entrées
ab=[]
for a,b,l in T.ZEBRES: ab+=[(a[0],a[1],l*.62),(b[0],b[1],l*.62)]
for o in json.load(open('osm_local.json')):
    if o['t'].get('footway')=='crossing' and 'l' in o and not T.HERO.contains(LineString(o['l'])): ab+=[(*o['l'][0],1.9),(*o['l'][-1],1.9)]
    if 'l' in o and o['t'].get('highway')=='service': ab+=[(*q,2.6) for q in (o['l'][0],o['l'][-1])]
ab+=list(T.ABAISSES); ab=np.array(ab); AB=cKDTree(ab[:,:2])
def haut_bord(P): # hauteur de bordure en chaque point
    P=np.atleast_2d(P); d,i=AB.query(P,k=4); e=np.max(np.clip(1-(d-ab[i,2])/1.1,0,1),1); e=e*e*(3-2*e); return HB-(HB-.022)*e
bord_=C.boundary; bas=masque(C); dist=nd.distance_transform_edt(~bas)/k; I,J=np.nonzero((dist<1.6)&~bas); Q=np.c_[(J+.5)/k-R,(I+.5)/k-R]; Hh[I,J]-=(HB-haut_bord(Q))*np.clip(1-dist[I,J]/1.5,0,1)
zone_tol=np.full((N,N),.17,np.float32); zone_tol[masque(box(-520,-430,350,330))]=.07; zone_tol[bas]=np.minimum(zone_tol[bas],.05); zone_tol[masque(T.HERO.buffer(30))]=.03
bat_=np.load('masque_bat.npy')>0; zone_tol[cv2.erode(bat_.astype(np.uint8),np.ones((3,3),np.uint8))>0]=2.5
def bil(H,P): return nd.map_coordinates(H,[(P[:,1]+R)*k-.5,(P[:,0]+R)*k-.5],order=1,mode='nearest')
axe=None
# segments imposés
def dense(l,m=7):
    P=np.array(l.coords)[:,:2]; out=[P[0]]
    for a,b in zip(P[:-1],P[1:]):
        n=max(1,int(np.ceil(np.hypot(*(b-a))/m))); out+=[a+(b-a)*i/n for i in range(1,n+1)]
    return np.array(out)
pts=[]; seg=[]; idx={}
def pt(p):
    q=(round(float(p[0])*200),round(float(p[1])*200)); 
    if q not in idx: idx[q]=len(pts); pts.append((q[0]/200,q[1]/200))
    return idx[q]
def ligne(P): 
    ii=[pt(p) for p in P]; seg.extend((a,b) for a,b in zip(ii[:-1],ii[1:]) if a!=b); return ii
anneaux=[]
for p in C.geoms:
    for r in [p.exterior,*p.interiors]: anneaux.append(ligne(dense(r)))
rampe=T.RAMPE; r_an=ligne(dense(rampe.exterior,4))
g=np.arange(-R,R+1,20.); 
for a,b in ((-R,None),(R,None)):
    ligne(np.c_[np.full(len(g),a),g]); ligne(np.c_[g,np.full(len(g),a)])
kd=cKDTree(np.array(pts))
for x in g[1:-1]:
    for z in g[1:-1]:
        if kd.query((x,z))[0]>4: pt((x,z))
shapely.prepare(C); shapely.prepare(rampe)
def region(P): return np.where(shapely.contains_xy(rampe,P[:,0],P[:,1]),2,np.where(shapely.contains_xy(C,P[:,0],P[:,1]),1,0))
F=[Hh,Hb-HB,Hb]
for it in range(14):
    V=np.array(pts); S=np.array(sorted(set(tuple(sorted(s)) for s in seg)))
    t=tr.triangulate(dict(vertices=V,segments=S),'p'); V2=t['vertices']; Tm=t['triangles']
    if len(V2)>len(V): pts.extend(map(tuple,V2[len(V):])); V=V2
    ce=V[Tm].mean(1); rg=region(ce); Z=np.stack([bil(f,V) for f in F],1); z=np.take_along_axis(Z[Tm],rg[:,None,None].repeat(3,1),2)[...,0]
    a,b,c=V[Tm[:,0]],V[Tm[:,1]],V[Tm[:,2]]; d=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(b[:,1]-a[:,1]); d=np.where(np.abs(d)<1e-9,1e-9,d)
    A=((z[:,1]-z[:,0])*(c[:,1]-a[:,1])-(z[:,2]-z[:,0])*(b[:,1]-a[:,1]))/d; B=((z[:,2]-z[:,0])*(b[:,0]-a[:,0])-(z[:,1]-z[:,0])*(c[:,0]-a[:,0]))/d; D=z[:,0]-A*a[:,0]-B*a[:,1]
    if it==13: break
    im=np.full((N,N),-1,np.int32); q=np.round(((V[Tm]+R)*k-.5)*16).astype(np.int32)
    for i in range(len(Tm)): cv2.fillConvexPoly(im,q[i],int(i),8,4)
    ok=im>=0; ii,jj=np.nonzero(ok); id_=im[ii,jj]; X=(jj+.5)/k-R; Y=(ii+.5)/k-R; H=np.choose(rg[id_],[Hh[ii,jj],Hb[ii,jj]-HB,Hb[ii,jj]])
    e=np.abs(A[id_]*X+B[id_]*Y+D[id_]-H)/zone_tol[ii,jj]
    m=e>1; o=np.lexsort((-e[m],id_[m])); idm=id_[m][o]; prem=np.r_[True,idm[1:]!=idm[:-1]] if len(idm) else np.array([],bool); sel=np.nonzero(m)[0][o][prem]
    P=np.c_[X[sel],Y[sel]]; kd=cKDTree(V); d_=kd.query(P)[0]; P=P[d_>.42]
    # deux points voisins insérés ensemble : n'en garder qu'un
    print(it,'sommets',len(V),'triangles',len(Tm),'à corriger',len(sel),'ajout',len(P),flush=True)
    if len(P)<60: break
    for p in P: pt(p)
pickle.dump(dict(V=V,T=Tm,rg=rg,anneaux=anneaux,rampe=r_an),open('sol/tin.pkl','wb')); print('fin',len(V),len(Tm))
