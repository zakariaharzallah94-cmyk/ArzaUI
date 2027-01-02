"""Étape 1 : classe du sol (0,5 m) et polygone de la chaussée, à partir de l'orthophoto, d'OSM, de la BD TOPO et du relevé sol_trace.py. Lancer depuis pub3d/boislabbe."""
import json, sys, numpy as np, cv2, pickle
from scipy import ndimage as nd
from shapely.geometry import Polygon, LineString, Point, MultiPolygon, box
from shapely.ops import unary_union
from shapely import prepare
sys.path.insert(0,__file__.rsplit('/',1)[0]); import sol_trace as T
O='/home/user/ArzaUI/bois-labbe/public/assets/data/'; R=700; k=2; N=2*R*k
CL=['bitume','rouge','paves','bordeaux','beton','herbe','terre','sport']; ID={n:i for i,n in enumerate(CL)}
from sol_classe_outils import masque, remplir
A=np.load('sol/ortho20.npy'); A=cv2.resize(A,(N,N),interpolation=cv2.INTER_AREA).astype(np.float32)[...,::-1]
A=cv2.medianBlur(A.astype(np.uint8),5).astype(np.float32); mnh=np.load('mnh.npy'); bat=np.load('masque_bat.npy')>0
L=A.mean(2); ombre=(L<78)&(A[...,2]>A[...,0]*.98); A2=A.copy(); A2[ombre]*=np.array([1.42,1.2,1.0],np.float32)*1.75
s=A2.sum(2)+1; r,g,b=[A2[...,i]/s for i in range(3)]
veg=(2*g-r-b)>.035; rou=(r-g>.030)&(r-b>.018)&~veg; pale=(L>158)&~veg&~rou&(A.max(2)-A.min(2)<44); beige=(L>128)&(r-b>.055)&~veg
canop=(mnh>2.6)&~bat
K=np.zeros((N,N),np.uint8); K[pale]=ID['beton']; K[rou]=ID['rouge']; K[beige&~rou]=ID['terre']; K[beige&rou&(L>135)]=ID['terre']; K[veg]=ID['herbe']
# nettoyage : vote majoritaire (3,5 m) puis canopée et bâtiments bouchés par le voisin le plus proche
def vote(K,sig,poids=None):
    V=[]
    for i in range(len(CL)):
        m=(K==i).astype(np.float32); 
        if poids is not None: m*=poids
        V.append(cv2.GaussianBlur(m,(0,0),sig))
    return np.argmax(V,0).astype(np.uint8)
arbre_o=ombre&(cv2.dilate(canop.astype(np.uint8),np.ones((15,15),np.uint8))>0)&~bat; libre=(~canop&~bat&~arbre_o).astype(np.float32); K=vote(K,2.4,libre)
herbe_can=(canop|arbre_o)&(cv2.GaussianBlur(((K==ID['herbe'])&~canop&~bat).astype(np.float32),(0,0),10)>.18*cv2.GaussianBlur(libre,(0,0),10))
trou=canop|bat|arbre_o; idx=nd.distance_transform_edt(trou,return_distances=False,return_indices=True); K=K[idx[0],idx[1]]; K[herbe_can]=ID['herbe']; K=vote(K,2)
np.save('sol/classe_auto.npy',K); K0=K.copy()
# chaussée hors du cœur
osm=json.load(open('osm_local.json')); rt=json.load(open(O+'routes.json'))
car=[q for q in rt if q['nature'] and not q['nature'].startswith(('Sentier','Escalier','Chemin'))]
# la BD TOPO classe certaines allées de parc en « route » : ne garder que ce qu'OSM confirme comme voie carrossable
VOIES=unary_union([LineString(o['l']) for o in osm if 'l' in o and o['t'].get('highway') in('residential','tertiary','secondary','primary','service','unclassified','living_street','busway','tertiary_link','secondary_link','road')]).buffer(6)
ALLEES=unary_union([LineString(o['l']) for o in osm if 'l' in o and o['t'].get('highway') in('footway','path','pedestrian','steps')]).buffer(3)
def carrossable(q):
    l=LineString(q['l'])
    return l.length<1 or not(l.intersection(VOIES).length<.4*l.length and l.intersection(ALLEES).length>.45*l.length)
car=[q for q in car if carrossable(q)]
dur=(K==0)|(K==3)|(bat*0>0); D=cv2.GaussianBlur((K==0).astype(np.float32),(0,0),1.2)
def largeur(l,w):
    L_=LineString(l); n=max(3,int(L_.length/3)); G=[[],[]]; h=w/2
    for t in np.linspace(.05,.95,n):
        p=L_.interpolate(t,normalized=True); q=L_.interpolate(min(1,t+.02),normalized=True); q0=L_.interpolate(max(0,t-.02),normalized=True); d=np.array([q.x-q0.x,q.y-q0.y]); d/=np.linalg.norm(d)+1e-9; nrm=np.array([-d[1],d[0]])
        for c,sg in ((0,-1),(1,1)):
            e=1.5
            while e<7:
                i,j=int((p.y+sg*nrm[1]*e+R)*k),int((p.x+sg*nrm[0]*e+R)*k)
                if not(0<=i<N and 0<=j<N) or D[i,j]<.5 or bat[i,j]: break
                e+=.25
            G[c].append(e)
    f=lambda v: float(np.clip(np.percentile(v,45),max(1.9,h*.9),max(4.6,h+1.6)))
    return f(G[0]),f(G[1])
morceaux=[]
for q in car:
    if LineString(q['l']).length<1: continue
    a,b_=largeur(q['l'],q['w'] or 4.5); morceaux.append(T.bande(q['l'],a,b_)); [morceaux.append(Point(p).buffer(min(a,b_),8)) for p in (q['l'][0],q['l'][-1])]
for o in osm:
    t=o['t']; l=o.get('l')
    if not l: continue
    if t.get('highway')=='service' and t.get('tunnel') is None: morceaux.append(LineString(l).buffer(2.3,cap_style='square' if False else 'round'))
    elif t.get('amenity') in('parking',) and l[0]==l[-1] and len(l)>3 and t.get('parking')!='underground' and t.get('covered') is None: morceaux.append(Polygon(l).buffer(.2))
auto=unary_union([m for m in morceaux if not m.is_empty]).buffer(1.6).buffer(-3.2).buffer(1.6)
ilots=[]
coeur=unary_union(list(T.BAS.values())).buffer(.8,join_style='mitre').buffer(-1.6,join_style='mitre').buffer(.8); coeur=coeur.buffer(1).buffer(-1)
C=unary_union([auto.difference(T.HERO),coeur]).buffer(.5).buffer(-.5)
C=C.difference(unary_union(list(T.HAUT.values())))
# giratoires BD TOPO : anneau -> îlot central
# giratoires en plusieurs tronçons
from collections import defaultdict
rp=[q for q in car if q['nature']=='Rond-point']; print('tronçons giratoire',len(rp))
if rp:
    U=unary_union([LineString(q['l']).buffer(.3) for q in rp]); 
    for u in (U.geoms if hasattr(U,'geoms') else [U]):
        for h in u.interiors:
            H=Polygon(h).buffer(-3.2)
            if H.area>3 and not T.HERO.contains(H.centroid): ilots.append(H)
C=C.difference(unary_union(ilots)) if ilots else C
C=C.intersection(box(-R,-R,R,R)).simplify(.12); C=MultiPolygon([p for p in (C.geoms if hasattr(C,'geoms') else [C]) if p.area>14])
C=MultiPolygon([Polygon(p.exterior,[i for i in p.interiors if Polygon(i).area>1.2]) for p in C.geoms]); print('chaussée',len(C.geoms),'ha',C.area/1e4,'bord km',C.length/1000)
bas=masque(C)
# matières définitives
lab,n_=nd.label(K==1); t_=np.bincount(lab.ravel()); petit=(t_<30*k*k); petit[0]=False; K[petit[lab]]=0
K[(K==ID['terre'])&(cv2.GaussianBlur((K==ID['terre']).astype(np.float32),(0,0),6)<.25)]=ID['herbe']
M=K.copy(); M[bas]=np.where(np.isin(K[bas],[ID['herbe'],ID['terre'],ID['beton']]),0,K[bas])
trott=masque(C.buffer(2.1))&~bas; doux=np.isin(M,[ID['herbe'],ID['terre']]); M[trott&doux]=np.where(cv2.GaussianBlur((K==1).astype(np.float32),(0,0),14)[trott&doux]>.12,1,0)
fer=lambda l:l[0]==l[-1] and len(l)>3
for o in osm:
    t=o['t']; l=o.get('l')
    if not l: continue
    h=t.get('highway')
    if fer(l) and t.get('leisure') in('pitch','track','fitness_station','playground') : remplir(M,Polygon(l).buffer(0),ID['sport'])
    elif h in('footway','path','steps','pedestrian','cycleway') and not(fer(l) and h=='pedestrian'):
        if t.get('footway')=='crossing' or t.get('tunnel'): continue
        g_=LineString(l).buffer(1.3 if h!='path' else .8,cap_style='flat'); m=masque(g_)&~bas; m[...]&=np.isin(M,[ID['herbe'],ID['terre']])
        # couleur réelle de l'allée
        v=np.bincount(K0[m],minlength=8) if m.any() else np.zeros(8); v[5]=0; c=int(np.argmax(v)) if v.sum()>.12*m.sum() else (6 if h=='path' else 4)
        M[m]=c
for c,g_,*o in T.MAT[1:]: remplir(M,g_,ID[c])
# dans le cœur, ce qui était inconnu près des chaussées relevées
M[masque(T.RAMPE)]=0; M[masque(T.BAS['voie_service'])]=0
np.save('sol/matiere.npy',M); np.save('sol/bas.npy',bas); pickle.dump(C,open('sol/chaussee.pkl','wb'))
print({c:round(float((M==i).mean()),3) for c,i in ID.items()})
if __name__=='__main__':
    Cc=np.array([[90,90,90],[60,60,170],[150,130,120],[70,50,120],[170,205,220],[70,130,70],[110,160,200],[200,120,60]],np.uint8)
    im=Cc[M]; im[bas]=(im[bas]*.62).astype(np.uint8); im[bat]=(235,235,235); cv2.imwrite('sol/v/classe.png',im)
