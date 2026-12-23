"""Étape 4 : découpe du maillage en pavés de 200 m, bordures profilées, export data/sol-maillage.bin ; marquages et décalques -> data/sol-reperes.json"""
import sys, json, numpy as np, pickle, struct, math
from scipy import ndimage as nd
from scipy.spatial import cKDTree
import shapely; from shapely.geometry import LineString, Polygon, Point, box
sys.path.insert(0,__file__.rsplit('/',1)[0]); import sol_trace as T
from sol_classe_outils import masque, R, k, N
exec(open(__file__.rsplit('/',1)[0]+'/sol_maillage.py').read().split('axe=None')[0].split('"""',2)[2]) # mêmes champs de hauteur
D=pickle.load(open('sol/tin.pkl','rb')); V,Tm,rg=D['V'],D['T'],D['rg']; F=[Hh,Hb-HB,Hb]
Zv=np.stack([bil(f,V) for f in F],1)
# orientation : normale vers le haut (repère x, y haut, z sud) -> sens horaire vu en (x,z)
a,b,c=V[Tm[:,0]],V[Tm[:,1]],V[Tm[:,2]]; s=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(b[:,1]-a[:,1]); Tm=np.where((s>0)[:,None],Tm[:,::-1],Tm)
# sommets dédoublés par région
clef=Tm*3+rg[:,None]; u,inv=np.unique(clef,return_inverse=True); inv=inv.reshape(-1,3); vi,vr=u//3,u%3; P=np.c_[V[vi,0],Zv[vi,vr],V[vi,1]]
n=np.cross(P[inv[:,1]]-P[inv[:,0]],P[inv[:,2]]-P[inv[:,0]]); Nn=np.zeros_like(P)
for i in range(3): np.add.at(Nn,inv[:,i],n)
Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-12; print('normales vers le haut',(Nn[:,1]>0).mean())
PM=[P]; NM=[Nn]; MM=[np.where(vr==2,0,0)]; UM=[np.zeros((len(P),2))]; TI=[inv]; TC=[P[inv][:,:,[0,2]].mean(1)]; base=len(P)
def ajoute(p,nr,m,uv,t):
    global base
    PM.append(p); NM.append(nr); MM.append(np.full(len(p),m) if np.isscalar(m) else m); UM.append(uv); t=np.asarray(t); TI.append(t+base); TC.append(p[t][:,:,[0,2]].mean(1)); base+=len(p)
coeur=box(-540,-440,370,350); shapely.prepare(coeur); shapely.prepare(C); nb=0
for an in D['anneaux']:
    Q=V[an]; Q=Q[:-1] if np.allclose(Q[0],Q[-1]) else Q; m=len(Q)
    if m<3: continue
    e=np.roll(Q,-1,0)-Q; l=np.hypot(*e.T); e/=l[:,None]+1e-9; ne=np.c_[-e[:,1],e[:,0]]; test=(Q+np.roll(Q,-1,0))/2+ne*.02
    if shapely.contains_xy(C,test[:,0],test[:,1]).mean()>.5: ne=-ne; sens=-1
    else: sens=1
    nv=ne+np.roll(ne,1,0); nv/=np.linalg.norm(nv,axis=1,keepdims=True)+1e-9; co=np.clip((nv*ne).sum(1),.62,1); nv=nv/co[:,None]
    Q=np.r_[Q,Q[:1]]; nv=np.r_[nv,nv[:1]]; L=np.r_[0,np.cumsum(l)]; bas_=bil(Hb,Q)-HB; ht=bil(Hh,Q); h=np.maximum(ht-bas_,.004)
    dedans=shapely.contains_xy(coeur,Q[:,0],Q[:,1]).mean()>.5
    # profil (décalage vers le trottoir, hauteur relative à la chaussée, normale (vers la chaussée, haut), matière)
    prof=[(-.34,.004,0,1,3),(-.015,.009,0,1,3),(-.015,.006,1,0,2),(0,'h-',1,.1,2),(0,'h-',.7,.7,2),(.022,'h',.3,.95,2),(.022,'h',0,1,2),(.17,'h+',0,1,2)] if dedans else [(-.01,0,1,0,2),(0,'h',1,.1,2),(0,'h',0,1,2),(.17,'h+',0,1,2)]
    vv=[]; nn=[]; mm=[]; uv=[]
    for (o,y,nh,ny,mt) in prof:
        yy=bas_+(y if not isinstance(y,str) else {'h-':h-.02*np.clip(h/.1,0,1),'h':h+.004,'h+':h+.005}[y]); p=np.c_[Q[:,0]+nv[:,0]*o,yy,Q[:,1]+nv[:,1]*o]; vv.append(p)
        nn.append(np.c_[-nv[:,0]*nh,np.full(len(Q),ny),-nv[:,1]*nh]); mm.append(np.full(len(Q),mt)); uv.append(np.c_[L%600,np.full(len(Q),(o+.5)+(0 if y in(0,.004,.009,'h+') else .02))])
    t=[]; w=len(Q)
    for j in range(0,len(prof),2):
        for i in range(w-1):
            A_,B_=j*w+i,(j+1)*w+i; q=[(A_,B_,A_+1),(B_,B_+1,A_+1)]; t+= q if sens>0 else [x[::-1] for x in q]
    nr=np.vstack(nn); nr/=np.linalg.norm(nr,axis=1,keepdims=True); ajoute(np.vstack(vv),nr,np.concatenate(mm),np.vstack(uv),t); nb+=len(t)
print('triangles de bordure',nb)
# parois de la rampe
Q=V[D['rampe']]; h1=bil(Hh,Q); h0=bil(Hb,Q); c_=np.array(T.RAMPE.centroid.coords[0]); L=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]; vv=[];nn=[];uv=[];t=[]
for i in range(len(Q)-1):
    if max(h1[i]-h0[i],h1[i+1]-h0[i+1])<.03: continue
    e=Q[i+1]-Q[i]; nr=np.array([-e[1],0,e[0]])/np.hypot(*e); mi=(Q[i]+Q[i+1])/2; 
    if not shapely.contains_xy(T.RAMPE,mi[0]+nr[0]*.05,mi[1]+nr[2]*.05): nr=-nr
    j=len(vv); vv+=[(Q[i][0],h0[i],Q[i][1]),(Q[i+1][0],h0[i+1],Q[i+1][1]),(Q[i+1][0],h1[i+1],Q[i+1][1]),(Q[i][0],h1[i],Q[i][1])]; nn+=[nr]*4; uv+=[(L[i],1+h0[i]),(L[i+1],1+h0[i+1]),(L[i+1],1+h1[i+1]),(L[i],1+h1[i])]
    f=np.cross(np.subtract(vv[j+1],vv[j]),np.subtract(vv[j+2],vv[j]))@nr>0; t+=[(j,j+1,j+2),(j,j+2,j+3)] if f else [(j,j+2,j+1),(j,j+3,j+2)]
ajoute(np.array(vv),np.array(nn),4,np.array(uv),t)
P,Nn,Mt,U,Ti,Tc=np.vstack(PM),np.vstack(NM),np.concatenate(MM),np.vstack(UM),np.vstack(TI),np.vstack(TC)
S=200; n_=7; ch=np.clip(((Tc+R)//S).astype(int),0,n_-1); cid=ch[:,1]*n_+ch[:,0]; tete=[]; blocs=[]; off=0
def ajout(arr):
    global off
    b_=arr.tobytes(); b_+=b'\0'*((-len(b_))%4); blocs.append(b_); o=off; off+=len(b_); return o
nT=len(TI[0])
for cc in range(n_*n_):
    sel=np.nonzero(cid==cc)[0]
    if not len(sel): continue
    sel=np.r_[sel[sel<nT],sel[sel>=nT]]; u_,iv=np.unique(Ti[sel],return_inverse=True); iv=iv.reshape(-1,3); assert len(u_)<65536
    x0,z0_=-R+(cc%n_)*S-40,-R+(cc//n_)*S-40; p=P[u_]; q=np.c_[np.round((p[:,0]-x0)/.005),np.round((p[:,1]+5)*1000),np.round((p[:,2]-z0_)/.005)]; assert q.min()>=0 and q.max()<65536,(q.min(0),q.max(0))
    # indices réordonnés pour le cache
    tete.append(dict(x=x0,z=z0_,nv=len(u_),nt=len(sel),sol=int((sel<nT).sum()),p=ajout(q.astype('<u2')),n=ajout(np.round(Nn[u_][:,[0,2]]*127).astype('i1')),m=ajout(Mt[u_].astype('u1')),u=ajout(np.round(np.clip(U[u_],0,650)*100).astype('<u2')),i=ajout(iv.astype('<u2'))))
h=json.dumps(dict(pas=.005,S=S,pavés=tete),separators=(',',':')).encode(); h+=b' '*((-len(h)-4)%4)
open(O+'sol-maillage.bin','wb').write(struct.pack('<I',len(h))+h+b''.join(blocs)); print('pavés',len(tete),'triangles',len(Ti),'max pavé',max(t['nt'] for t in tete),'Mo',round((off+len(h))/1e6,2))
