# Générateur d'arbres (colonisation de l'espace pour les feuillus, étages pour les conifères) → public/assets/models/arbres-modeles.bin
# Sommet : position i2×3 (× k), normale i1×3, uv u2×2 (feuille /65535, bois /2048 - 1), extra u1×4 (lumière intérieure, matière 0 feuille / 1-4 écorce, battement, phase)
import numpy as np, math, json, os, sys, struct
from scipy.spatial import cKDTree
I=os.path.dirname(os.path.abspath(__file__))+'/..'; AT=np.load(I+'/raw/arbres/atlas.npy')
V3=lambda *a:np.array(a,float); nz=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
# cadre utile de chaque tuile (sans la tige nue du bas)
def cadre(k):
    a=AT[(k//4)*512:(k//4+1)*512,(k%4)*512:(k%4+1)*512,3]>110; c=a.mean(0); l=a.mean(1); xs=np.nonzero(c>.02)[0]; ys=np.nonzero(l>.06)[0]; x0,x1,y0,y1=xs[0]-2,xs[-1]+3,np.nonzero(l>.01)[0][0]-2,ys[-1]+3
    x0,x1,y0,y1=[min(max(v,1),511) for v in(x0,x1,y0,y1)]; return x0/512,y0/512,x1/512,y1/512,float(a[y0:y1,x0:x1].mean())
CAD=[cadre(k) for k in range(16)]
class Arbre:
    def __init__(s,nom,H,R,graine,ecorce,hb):
        s.nom,s.H,s.R,s.ec,s.hb=nom,H,R,ecorce,hb; s.g=np.random.default_rng(graine); s.P=[];s.par=[];s.r=None; s.ch=[]; s.car=[]; s.extra=[]
    # --- squelette
    def noeud(s,p,par): s.P.append(np.asarray(p,float)); s.par.append(par); return len(s.P)-1
    def tronc(s,h,pas,courbe=.03,pencher=0.,vrille=0.):
        a=s.g.random()*6.28; k=s.noeud([0,-.5,0],-1); n=max(int(h/pas),2); w=s.g.normal(0,1,(2,3))
        for i in range(n+1): t=i/n; k=s.noeud([math.cos(a)*pencher*h*t**1.5+courbe*h*sum(w[0,j]*math.sin((j+1)*2.1*t+vrille*t*(j+1)) for j in range(3))*t**.7,h*t,math.sin(a)*pencher*h*t**1.5+courbe*h*sum(w[1,j]*math.sin((j+1)*2.1*t+vrille*t*(j+1)) for j in range(3))*t**.7],k)
        return k
    def colonise(s,env,n,pas,di,dk,trop=(0,.12,0),noueux=0.,bord=.5,iters=140,maxi=2600):
        L=[]
        while len(L)<n:
            y=s.g.random(4*n); a=s.g.random(4*n)*6.283; q=s.g.random(4*n)**bord; e=np.array([env(v) for v in y]); f=s.g.random(4*n)<(e/ max(e.max(),1e-6))**1.6
            L+=[(q[i]*e[i]*s.R*math.cos(a[i]),s.hb+(s.H-s.hb)*y[i],q[i]*e[i]*s.R*math.sin(a[i])) for i in np.nonzero(f)[0]]
        A=np.array(L[:n]); viv=np.ones(n,bool); trop=np.array(trop,float); nv={}
        for it in range(iters):
            if not viv.any() or len(s.P)>maxi: break
            P=np.array(s.P); t=cKDTree(P[1:]); d,i=t.query(A[viv]); ok=d<di
            if not ok.any():
                j=1+int(i[np.argmin(d)]); q=A[viv][np.argmin(d)]; s.noeud(P[j]+nz(q-P[j])*pas,j); continue
            D={}
            for q,j in zip(A[viv][ok],i[ok]): D.setdefault(int(j)+1,[]).append(nz(q-P[j+1]))
            aj=0
            for j,v in D.items():
                m=np.mean(v,0); 
                if np.linalg.norm(m)<.12: m=v[0]
                pr=s.P[s.par[j]] if s.par[j]>=0 else s.P[j]-V3(0,1,0); inert=nz(s.P[j]-pr); w=nz(nz(m)+.35*inert+trop+noueux*s.g.normal(0,1,3)); q=s.P[j]+w*pas
                if nv.get(j,0)<3: s.noeud(q,j); nv[j]=nv.get(j,0)+1; aj+=1
            P=np.array(s.P); d,_=cKDTree(P).query(A); viv&=d>dk
            if not aj: break
    def rayons(s,rt,expo=2.3,bout=.35):
        n=len(s.P); s.enf=[[] for _ in range(n)]
        for i,p in enumerate(s.par):
            if p>=0: s.enf[p].append(i)
        r=np.zeros(n); long=np.zeros(n)
        for i in range(n-1,-1,-1):
            r[i]=sum(r[c]**expo for c in s.enf[i])**(1/expo) if s.enf[i] else 1; r[i]=(r[i]**expo+bout*.25)**(1/expo); long[i]=max([long[c]+np.linalg.norm(s.P[c]-s.P[i]) for c in s.enf[i]],default=0)
        s.r=r/r[0]*rt; s.long=long
    def chaines(s):
        L=[]; pile=[(0,-1)]
        while pile:
            i,p=pile.pop(); c=[p] if p>=0 else []; 
            while True:
                c.append(i); e=sorted(s.enf[i],key=lambda k:-s.r[k]-.002*s.long[k]); 
                for k in e[1:]: pile.append((k,i))
                if not e: break
                i=e[0]
            P=np.array([s.P[k] for k in c]); r=np.array([s.r[k] for k in c]); 
            if p>=0: r[0]=min(r[0]*.92,r[1]*1.5) if len(r)>1 else r[0]
            L.append((P,r))
        return L+s.extra
    # --- rameaux : carte = base, direction, normale, longueur, tuile
    def carte(s,p,d,n,L,k,cl=1.): s.car.append((np.asarray(p,float),nz(np.asarray(d,float)),nz(np.asarray(n,float)),L,k,cl))
    def feuillage(s,tuiles,L,nb,rmax,disp=.75,tombe=.15,ymin=None):
        P=np.array(s.P); rmax=max(rmax,np.quantile(s.r,.6)*1.01); c=[i for i in range(2,len(P)) if s.r[i]<=rmax and (ymin is None or P[i][1]>ymin)]; w=np.array([1.6 if not s.enf[i] else 1. for i in c]); q=s.g.choice(c,nb,p=w/w.sum())
        cen=V3(0,s.hb+(s.H-s.hb)*.42,0)
        for i in q:
            b=nz(P[i]-P[s.par[i]]); o=nz(P[i]-cen); d=nz(b*.55+o*.35+disp*s.g.normal(0,1,3)*.8+V3(0,-tombe,0)); n=nz(np.cross(d,s.g.normal(0,1,3))); n=n if n[1]>0 else -n; n=nz(n+V3(0,.35,0)-d*np.dot(n+V3(0,.35,0),d)); s.carte(P[i]+(P[s.par[i]]-P[i])*s.g.random()-d*L*.06,d,n,L*s.g.uniform(.78,1.2),int(s.g.choice(tuiles)))
    # --- maillage
    def tube(s,P,r,cotes,ec,eps,evase=0.,lobes=0,vr=0.):
        keep=[0]; i=0
        while i<len(P)-1: # simplification
            j=i+1
            while j+1<len(P):
                a,b=P[i],P[j+1]; m=P[i+1:j+1]; t=np.clip(((m-a)@(b-a))/max((b-a)@(b-a),1e-9),0,1); 
                if np.linalg.norm(m-(a+(b-a)*t[:,None]),axis=1).max()>eps or abs(r[i]-r[j+1])>.45*r[i]: break
                j+=1
            keep.append(j); i=j
        P,r=P[keep],r[keep]
        if evase: # empattement : anneaux supplémentaires au pied
            y=[-.5,-.05,.12,.3,.6,1.1]; m=P[:,1]>1.5; q=np.array([[np.interp(v,P[:,1],P[:,0]),v,np.interp(v,P[:,1],P[:,2])] for v in y]); rr=np.interp(y,P[:,1],r); P=np.vstack([q,P[m]]); r=np.r_[rr,r[m]]
        T=nz(np.gradient(P,axis=0)) if len(P)>2 else nz(np.repeat((P[-1]-P[0])[None],len(P),0)); u=nz(np.cross(T[0],V3(.31,.2,.93))); U=[]
        for t in T: u=nz(u-t*np.dot(u,t)); U.append(u)
        U=np.array(U); W=np.cross(T,U); th=np.arange(cotes+1)/cotes*2*np.pi; circ=2*np.pi*max(np.median(r),.02); rep=max(1,round(circ/1.1)); lg=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]
        rr=np.repeat(r[:,None],cotes+1,1)
        if evase: rr*=1+evase*np.exp(-np.maximum(P[:,1:2],0)/.32)*(1+.55*np.cos(lobes*th[None]+1.3)*(lobes>0))
        if lobes: rr*=1+.10*np.cos(lobes*th[None]+vr*lg[:,None])+.05*np.cos((2*lobes+1)*th[None]-vr*1.4*lg[:,None])
        N=U[:,None]*np.cos(th)[None,:,None]+W[:,None]*np.sin(th)[None,:,None]; X=P[:,None]+N*rr[...,None]; uv=np.dstack([np.repeat(th[None]/6.2832*rep,len(P),0),np.repeat((lg/(circ/rep))[:,None],cotes+1,1)])
        if lobes: # normales recalculées
            a=np.gradient(X,axis=1); a[:,0]=a[:,-1]=(X[:,1]-X[:,-2])/2; b=np.gradient(X,axis=0); N=nz(np.cross(b,a)); N*=np.sign((N*(X-P[:,None])).sum(-1,keepdims=True).mean())
        k=cotes+1; F=[]
        for i in range(len(P)-1):
            for j in range(cotes): a,b,c,d=i*k+j,i*k+j+1,(i+1)*k+j,(i+1)*k+j+1; F+=[a,c,b,b,c,d]
        return X.reshape(-1,3),N.reshape(-1,3),uv.reshape(-1,2),np.array(F),ec
    def lumiere(s):
        """transparence moyenne vers le ciel, par lancer dans une grille de densité de feuilles"""
        v=max(s.H/34,.28); o=V3(-s.R*1.5,-1,-s.R*1.5); n=(np.array([s.R*3,s.H*1.15+2,s.R*3])/v).astype(int)+1; D=np.zeros(n)
        for p,d,nn,L,k,cl in s.car:
            c=CAD[k]; ar=L*L*(c[2]-c[0])*(c[3]-c[1])*c[4]
            for t in(.25,.55,.85): q=((p+d*L*.8*t-o)/v).astype(int); q=np.clip(q,0,n-1); D[tuple(q)]+=ar/3
        D/=v**3; from scipy.ndimage import gaussian_filter, map_coordinates; D=gaussian_filter(D,.8); dirs=[]
        for el,k in((12,8),(38,7),(68,4)): dirs+=[(math.cos(math.radians(el))*math.cos(a),math.sin(math.radians(el)),math.cos(math.radians(el))*math.sin(a)) for a in np.arange(k)/k*6.283+el]
        dirs+=[(math.cos(a)*.95,-.3,math.sin(a)*.95) for a in np.arange(5)/5*6.283]
        def f(X):
            S=np.zeros(len(X))
            for d in dirs:
                od=np.zeros(len(X))
                for t in np.arange(.8,26,1.6): od+=map_coordinates(D,((X+np.array(d)*t*v-o)/v-.5).T,order=1,mode='constant')*v*1.6
                S+=np.exp(-.42*od)
            return S/len(dirs)
        return f
    def maille(s,niv,lum):
        G=[]; ge=s.H/9; 
        for n,(P,r) in enumerate(s.chaines()):
            rb=r[0] if n else 9; lg=np.linalg.norm(np.diff(P,axis=0),axis=1).sum(); st=getattr(s,'style',{})
            if niv==0:
                if rb<st.get('mini',.0165*ge) or (n and lg<.045*s.H and rb<.05): continue
                c=(12 if r[0]>.3 else 9) if n==0 else 7 if rb>.09 else 5 if rb>.035 else 3
                if n==0 and st.get('lobes'): c=26
                if n and st.get('lobes'): c=6 if rb>.12 else 4
                e=(.02 if n==0 and st.get('lobes') else .045)*ge if rb>.06 else .09*ge
            else:
                if rb<st.get('mini1',.05*ge) or (n and lg<.12*s.H): continue
                c=5 if n==0 else 3; e=.15*ge
                if n==0 and st.get('lobes'): c=12
            G.append(s.tube(P,r,c,s.ec,e,evase=st.get('evase',.45) if n==0 else 0,lobes=st.get('lobes',4 if niv==0 else 0) if n==0 else 0,vr=st.get('vr',0)))
        X=[];N=[];U=[];F=[];E=[];o=0
        for x,n,u,f,ec in G:
            l=lum(x); X.append(x);N.append(n);U.append(u);F.append(f+o);o+=len(x); E.append(np.c_[np.clip(l*1.0+.08,0,1)*255,np.full(len(x),ec),np.zeros(len(x)),np.zeros(len(x))])
        C=s.car
        if niv: 
            k=getattr(s,'n1',max(int(len(C)*.24),40)); ii=s.g.permutation(len(C))[:k]; C=[C[i] for i in ii]; ag=getattr(s,'ag',1.75)
        cen=V3(0,s.hb+(s.H-s.hb)*.45,0); ell=V3(s.R,max((s.H-s.hb)*.5,.5),s.R); T0=o
        for p,d,n,L,k,cl in C:
            if niv: L=L*ag; p=p-d*L*.12
            c=CAD[k]; w=(c[2]-c[0])*L; h=(c[3]-c[1])*L; b=nz(np.cross(d,n)); m=(.5-(c[0]+c[2])/2)*-L; q=np.array([p+b*(m-w/2),p+b*(m+w/2),p+d*h+b*(m-w/2),p+d*h+b*(m+w/2)]); nn=nz((q-cen)/ell/ell*ell.min()); lo=nz(q-(p-d*L*.35)); up=V3(0,1,0)
            nn=nz(.62*nn+.42*lo+.18*up+.25*(n if np.dot(n,nn.mean(0))>0 else -n)); X.append(q); N.append(nn); tx,ty=(k%4)*.25,(k//4)*.25; mir=s.g.random()<.5; a,z=(c[2],c[0]) if mir else (c[0],c[2]); U.append(np.array([[tx+a*.25,ty+c[3]*.25],[tx+z*.25,ty+c[3]*.25],[tx+a*.25,ty+c[1]*.25],[tx+z*.25,ty+c[1]*.25]])); F.append(np.array([0,1,2,2,1,3])+o); o+=4; ph=s.g.random()*255; E.append(np.array([[cl,0,60,ph],[cl,0,60,ph],[cl,0,255,ph],[cl,0,255,ph]],float))
        X,N,U,F,E=map(np.concatenate,(X,N,U,F,E))
        if len(C): l=lum(X[T0:]); E[T0:,0]=np.clip(l*E[T0:,0]*1.12+.03,0,1)*255
        return X.astype('<f4'),np.c_[np.round(nz(N)*127),np.zeros(len(N))].astype('i1'),U.astype('<f4'),E.clip(0,255).astype('u1'),F.astype('<u2')
def feuillu(nom,H,R,g,ec,hb,env,tuiles,L,nb,natt=620,pas=None,rt=None,fl=None,**o):
    s=Arbre(nom,H,R,g,ec,hb); pas=pas or H*.034; ht=o.get('ht',hb*1.02); s.tronc(ht,pas,o.get('courbe',.012),o.get('pencher',.015))
    if o.get('fleche'): # axe central qui continue
        k=len(s.P)-1; n=int((H*o['fleche']-ht)/pas)
        for i in range(n): k=s.noeud(s.P[k]+nz(V3(0,1,0)+s.g.normal(0,.10,3))*pas,k)
    s.colonise(env,natt,pas,pas*o.get('di',7.5),pas*o.get('dk',1.7),o.get('trop',(0,.14,0)),o.get('noueux',.10),o.get('bord',.5)); s.rayons(rt or H*.021,o.get('expo',2.35)); s.style=o.get('style',{}); s.feuillage(tuiles,L,nb,o.get('rfeu',H*.0042),o.get('disp',.75),o.get('tombe',.12),o.get('ymin')); return s
def etage(s,z,prof,nb,L,tuiles,rel,plat,ouv,dens,penche=0.,bas=.12,pend=.3):
    """conifère à étages : charpentières presque horizontales garnies de palmes"""
    k0=s.tronc(s.H*.985,s.H/26,.006,penche); T=np.array(s.P[1:]); idx=list(range(1,len(s.P))); a=s.g.random()*6; ys=[]
    y=s.H*bas
    while y<s.H*.97: ys.append(y); y+=z*(1-.45*(y/s.H))*s.g.uniform(.7,1.3)
    for y in ys:
        t=y/s.H; m=nb if t<.85 else 3
        for j in range(m):
            a+=2.399+s.g.normal(0,.35); Lb=s.R*prof(t)*s.g.uniform(.62,1.12)
            if Lb<.25: continue
            k=int(np.argmin(abs(T[:,1]-y-s.g.normal(0,z*.25))))+1; b=k; n=max(int(Lb/(s.H/26)),2); pas=Lb/n; el=math.radians(rel(t)+s.g.normal(0,5)); az=a; pts=[]
            for i in range(n):
                u=(i+1)/n; e=el-(math.radians(plat)*u*u); az+=s.g.normal(0,.07); q=s.P[b]+V3(math.cos(az)*math.cos(e),math.sin(e),math.sin(az)*math.cos(e))*pas; b=s.noeud(q,b); pts.append((q,az,e,u))
            nc=max(int(Lb*dens),2)
            for c in range(nc):
                u=.22+.80*(c+s.g.random())/nc; f=min(max(u*n-1,0),n-1); i=int(f); q0=s.P[k] if i==0 else pts[i-1][0]; q=pts[i][0]*(f-i+.0)+q0*(1-f+i) if i else pts[0][0]*max(u*n,.3)+s.P[k]*(1-max(u*n,.3)) if u*n<1 else pts[0][0]; q=np.asarray(q); _,az2,e2,_=pts[min(i,n-1)]
                bout=c==nc-1; ya=az2+(0 if bout else (1 if c%2 else -1)*math.radians(s.g.uniform(ouv-18,ouv+18))); e3=e2-math.radians(s.g.uniform(0,22)); d=V3(math.cos(ya)*math.cos(e3),math.sin(e3),math.sin(ya)*math.cos(e3)); lat=V3(-math.sin(ya),0,math.cos(ya)); up=np.cross(lat,d); up=up if up[1]>0 else -up; ro=math.radians(s.g.normal(0,24)+(s.g.choice([-1,1])*58 if s.g.random()<pend else 0)); s.carte(q-d*L*.08,d,up*math.cos(ro)+lat*math.sin(ro),L*(1.05-.38*t)*s.g.uniform(.8,1.15)*(.75 if Lb<s.R*.35 else 1),int(s.g.choice(tuiles)))
def cedre(nom,H,R,g,prof,z,nb,L,dens,rel=lambda t:8+22*t,plat=20,**o):
    s=Arbre(nom,H,R,g,4,H*.1); etage(s,z,prof,nb,L,o.get('tuiles',[8,9,10]),rel,plat,o.get('ouv',46),dens,o.get('penche',.01),o.get('bas',.12),o.get('pend',.3)); s.rayons(H*.024,2.2); s.style=dict(mini=H*.0016,mini1=H*.0052,evase=.35); s.ag=o.get('ag',1.6); return s
def pin(nom,H,R,g,hb,nbr,L,**o):
    s=Arbre(nom,H,R,g,3,hb); s.tronc(H*.9,H/24,.016,.03); T=len(s.P); a=s.g.random()*6
    for i in range(nbr):
        t=(i+.5)/nbr; y=hb+(H*.93-hb)*t**.9; a+=2.399+s.g.normal(0,.4); Lb=R*(1.05-.55*t**1.7)*s.g.uniform(.62,1.1)*(.7 if t<.12 else 1); k=1+int(np.argmin([abs(p[1]-y) for p in s.P[1:T]])); el=math.radians(5+38*t+s.g.normal(0,8)); az=a; b=k; n=max(int(Lb/(H/24)),2)
        def branche(b,az,el,Lb,n,niv):
            for j in range(n):
                az+=s.g.normal(0,.13); el+=math.radians(4)+s.g.normal(0,.08); b=s.noeud(s.P[b]+V3(math.cos(az)*math.cos(el),math.sin(el),math.sin(az)*math.cos(el))*Lb/n,b)
                if niv<2 and j>=n*.35 and s.g.random()<.75: branche(b,az+s.g.choice([-1,1])*s.g.uniform(.5,1.),el+s.g.uniform(-.05,.35),Lb*(1-(j+1)/n*.55)*.5,max(n//2,2),niv+1)
            m=o.get('parb',8)
            for q in range(m): d=nz(V3(math.cos(az)*math.cos(el),math.sin(el)+.25,math.sin(az)*math.cos(el))+s.g.normal(0,.72,3)); nn=np.cross(d,s.g.normal(0,1,3)); s.carte(s.P[b]-d*L*.18+s.g.normal(0,1,3)*V3(.42,.16,.42)*L,d,nn if nn[1]>0 else -nn,L*s.g.uniform(.8,1.15),int(s.g.choice([12,13])))
        branche(b,az,el,Lb,n,0)
    s.rayons(H*.019,2.25); s.style=dict(mini=H*.0014,mini1=H*.0045,evase=.3); s.ag=1.65; return s
def racines(s,n,lg,r,h=.35):
    for i in range(n):
        a=i/n*6.283+s.g.normal(0,.22); P=[V3(0,.55*h*2,0)+V3(math.cos(a),0,math.sin(a))*r*.45]; L=lg*s.g.uniform(.6,1.15); m=11; az=a; ph=s.g.random()*6
        for j in range(1,m): u=j/(m-1); az+=s.g.normal(0,.17); P.append(P[-1]*V3(1,0,1)+V3(math.cos(az),0,math.sin(az))*L/m+V3(0,max(h*1.1*(1-u)**2.6+.10*h*math.sin(u*9+ph)*(1-u)+.02,0)-.10*u*u-.02,0))
        P=np.array(P); R_=r*s.g.uniform(.30,.46)*(1-np.linspace(0,1,m)**1.2*.86); s.extra.append((P,R_))
dome=lambda y:max(math.sin(math.pi*min(y*.92+.10,1))**.62,0)
oval=lambda y:max((1-(abs(y-.40)/.62)**2.2),0)**.6
pyra=lambda y:max(min(y/.14,1)*(1-y*.93)**.72,0)
fus=lambda y:max(min((y+.05)/.25,1)*(1-y*.95)**.45,0)
large=lambda y:max(math.sin(math.pi*min(y*.80+.20,1))**.55,0)
L=lambda f,*a,**o:(a[0],lambda:f(*a,**o))
def tous():
    M=[]
    # érables rouges
    M+=[L(feuillu,'erable0',8,2.9,3,1,1.9,oval,[0,1,1],.92,760,560),L(feuillu,'erable1',7.5,2.5,11,1,1.8,fus,[0,1],.88,680,520,trop=(0,.26,0)),L(feuillu,'erable2',9.5,3.9,21,1,2.1,dome,[0,1,2],1.05,980,640),L(feuillu,'erable3',6,1.7,31,1,1.9,oval,[1,2],.8,380,380,trop=(0,.2,0))]
    # liquidambars
    M+=[L(feuillu,'liquid0',10,2.6,41,1,1.9,pyra,[3,0],.98,820,560,fleche=.9,trop=(0,.05,0)),L(feuillu,'liquid1',12,3.2,47,1,2.3,pyra,[3,3,1],1.08,980,600,fleche=.9,trop=(0,.05,0))]
    # platanes et grands érables planes
    M+=[L(feuillu,'platane0',20,7.6,51,2,3.4,dome,[4,5],1.75,1650,800,style=dict(mini=.05),pas=.72,tombe=.3),L(feuillu,'platane1',22,6.6,57,2,3.6,oval,[4,5],1.75,1600,800,style=dict(mini=.05),pas=.75,tombe=.3),L(feuillu,'platane2',15,6.2,63,2,2.4,large,[4,5,4],1.45,1450,760,style=dict(mini=.036),pas=.55,tombe=.25)]
    # peupliers
    M+=[L(feuillu,'peuplier0',21,4.0,71,2,3.6,fus,[6,7],1.45,1150,760,pas=.7,trop=(0,.55,0),fleche=.88,tombe=.05),L(feuillu,'peuplier1',19,3.3,77,2,3.0,oval,[6,6,7],1.35,850,700,pas=.65,trop=(0,.6,0),fleche=.9,tombe=.05)]
    # feuillus communs (tilleuls, charmes, robiniers)
    M+=[L(feuillu,'feuillu0',11,3.9,81,1,2.2,oval,[7],1.15,1050,620),L(feuillu,'feuillu1',14,4.8,87,1,2.8,dome,[7,6],1.35,1250,680),L(feuillu,'feuillu2',8,3.2,93,1,1.5,dome,[7,6],.98,820,560)]
    # cèdres
    M+=[L(cedre,'cedre0',15,5.6,101,lambda t:(1-t)**.62*min(t/.16+.35,1),1.0,4,1.95,3.9),L(cedre,'cedre1',17,6.4,107,lambda t:min((1-t)**.5*1.05,1)*min(t/.3+.25,1),1.35,4,2.15,3.7,rel=lambda t:4+16*t,plat=14,bas=.16),L(cedre,'cedre2',13,4.0,113,lambda t:(1-t)**.85,.85,4,1.7,4.2,rel=lambda t:2+24*t,plat=30)]
    # pins noirs
    M+=[L(pin,'pin0',16,4.4,121,5.2,22,1.6),L(pin,'pin1',18,4.0,127,7.6,20,1.55,parb=10)]
    # sapins et jeunes conifères
    M+=[L(cedre,'sapin0',9,2.0,131,lambda t:(1-t)**.92,.46,5,1.15,4.6,rel=lambda t:-4+34*t,plat=12,bas=.05,ouv=40,tuiles=[9,10]),L(cedre,'sapin1',12,2.6,137,lambda t:(1-t)**.85,.6,5,1.4,4.2,rel=lambda t:-8+38*t,plat=10,bas=.06,ouv=40,tuiles=[8,10])]
    # arbres d'alignement clairsemés
    M+=[L(feuillu,'aligne0',7.5,2.2,141,1,2.3,oval,[2,0],.85,260,360,trop=(0,.32,0),rfeu=.024),L(feuillu,'aligne1',8.5,2.5,149,1,2.4,fus,[2,3],.9,330,380,trop=(0,.32,0),rfeu=.026)]
    # arbrisseau
    M+=[L(feuillu,'buisson',3.2,1.7,157,1,.25,large,[14,7],.8,420,300,pas=.17,rt=.05,courbe=.05)]
    # fantastique : vieux arbres noirs, arbre sacré
    def vieux(nom,H,R,g):
        s=feuillu(nom,H,R,g,4,H*.26,large,[2,1],.8,46,230,pas=.36,rt=.62,noueux=.55,courbe=.075,pencher=.10,expo=1.95,di=12,dk=2.6,trop=(0,.0,0),rfeu=.05,style=dict(lobes=5,vr=1.1,evase=1.1,mini=.045,mini1=.10)); racines(s,9,3.6,.75,.55); s.n1=30; s.ag=1.4; return s
    def sacre(nom):
        s=feuillu(nom,15.5,8.6,223,1,4.2,large,[0,1,1],1.25,2900,950,pas=.5,rt=.95,noueux=.26,courbe=.03,pencher=.03,expo=2.1,rfeu=.05,trop=(0,.06,0),tombe=.28,style=dict(lobes=6,vr=.5,evase=.85,mini=.075,mini1=.13)); racines(s,11,5.2,1.1,.5); s.n1=900; s.ag=1.7; return s
    M+=[L(vieux,'vieux0',11,5.2,201),L(vieux,'vieux1',9,5.8,207),L(vieux,'vieux2',13,4.8,213),L(sacre,'sacre')]
    return M
if __name__=='__main__':
    # les arbres nommés en argument sont recalculés, les autres repris de raw/arbres/m
    import pickle; os.makedirs(I+'/raw/arbres/m',exist_ok=True); B=bytearray(); J=[]; faire=sys.argv[1:]
    for nom,f in tous():
        c=I+f'/raw/arbres/m/{nom}.pk'
        if os.path.exists(c) and not any(nom.startswith(x) for x in faire): e,G=pickle.load(open(c,'rb'))
        else:
            s=f(); lum=s.lumiere(); e=dict(nom=s.nom,H=s.H,R=s.R); G=[s.maille(n,lum) for n in(0,1)]; X,E=G[0][0],G[0][3]; q=E[:,1]==0; e['boite']=[float(v) for v in(np.abs(X[:,[0,2]]).max(),np.percentile(X[:,1],99.95),np.percentile(np.hypot(X[q][:,0],X[q][:,2]),96))]; pickle.dump((e,G),open(c,'wb'))
            b=[int((g[3][:,1][g[4][::3]]>0).sum()) for g in G]; print(nom,'nœuds',len(s.P),'cartes',len(s.car),'LOD0',len(G[0][4])//3,'bois',b[0],'LOD1',len(G[1][4])//3,'bois',b[1],'boite',np.round(e['boite'],1),flush=True)
        for niv,g in enumerate(G):
            o=[]; X,N,U,E,F=g; k=float(np.abs(X).max())/32767; f=E[:,1:2]==0; e['k%d'%niv]=k
            for a in (np.round(X/k).astype('<i2'),N[:,:3],np.round(np.where(f,U*65535,(U+1)*2048)).clip(0,65535).astype('<u2'),E,F):
                while len(B)%4: B.append(0)
                o.append(len(B)); B+=a.tobytes()
            e['n%d'%niv]=dict(o=o,v=len(g[0]),i=len(g[4]))
        J.append(e)
    os.makedirs(I+'/public/assets/models',exist_ok=True); h=json.dumps(J).encode(); h+=b' '*(-(len(h)+4)%4); open(I+'/public/assets/models/arbres-modeles.bin','wb').write(struct.pack('<I',len(h))+h+bytes(B)); print('total Mo',(len(B)+len(h))/1e6)
