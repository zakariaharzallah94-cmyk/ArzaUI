# Atlas de rameaux (R = clarté, G = mélange des deux teintes, B = 1 feuille / 0 bois, A = découpe), écorces, herbe.
import numpy as np, cv2, os, math
I=os.path.dirname(os.path.abspath(__file__))+'/..'; O=I+'/raw/arbres/'; D=I+'/public/assets/tex/'
rng=np.random.default_rng(7); T=1024
def feuilles(n,rot=0,mini=15000):
    im=cv2.imread(O+f'acg/{n}/{n}_2K-JPG_Color.jpg'); a=cv2.imread(O+f'acg/{n}/{n}_2K-JPG_Opacity.jpg',0); m=(a>90).astype(np.uint8); k,lab,st,_=cv2.connectedComponentsWithStats(m); L=[]
    for i in range(1,k):
        x,y,w,h,s=st[i]
        if s<mini: continue
        x0,y0=max(x-6,0),max(y-6,0); c=im[y0:y+h+6,x0:x+w+6].astype(np.float32); al=a[y0:y+h+6,x0:x+w+6]*(cv2.dilate((lab[y0:y+h+6,x0:x+w+6]==i).astype(np.uint8),np.ones((5,5)))); L.append(code(c,al,rot))
    return L
def code(c,al,rot,cible=.60,bois=None):
    f=al>120; hsv=cv2.cvtColor(np.clip(c,0,255).astype(np.uint8),cv2.COLOR_BGR2HSV).astype(np.float32); lum=(c@np.array([.114,.587,.299],np.float32))/255; moy=lum[f].mean()
    l=np.clip(.6*lum/moy+.4*(lum/moy)**1.8,0,2.2)*cible*.92; hh=np.where(hsv[...,0]>150,0,hsv[...,0]); g=np.clip((hh-3)/30,0,1); b=np.ones_like(l) if bois is None else bois(hsv,lum)
    r=np.dstack([np.clip(l,0,1),g,b,al/255.]).astype(np.float32); return np.rot90(r,rot).copy() if rot else r
def pose(T_,s,x,y,ang,ech,ex=1.,cl=1.,mix=None,ancre=(.5,1.),ombre=.45):
    """colle le motif s (prémultiplié) : point d'ancrage (fraction) en x,y ; ang 0 = vers le haut, horaire"""
    h,w=s.shape[:2]; e=ech/h; a=math.radians(ang); c,si=math.cos(a),math.sin(a); M=np.array([[c*e*ex,-si*e,0],[si*e*ex,c*e,0]],np.float32); p=M[:,:2]@np.array([w*ancre[0],h*ancre[1]]); M[:,2]=[x-p[0],y-p[1]]
    q=(M[:,:2]@np.array([[0,w,w,0],[0,0,h,h]],np.float32)).T+M[:,2]; x0,y0=np.maximum(np.floor(q.min(0)).astype(int)-14,0); x1,y1=np.minimum(np.ceil(q.max(0)).astype(int)+22,T)
    if x1-x0<3 or y1-y0<3: return
    M[:,2]-=[x0,y0]; e2=max(int(1/e),1)
    if e2>1: s=cv2.resize(s,(max(w//e2,2),max(h//e2,2)),interpolation=cv2.INTER_AREA); M=M@np.array([[w/s.shape[1],0,0],[0,h/s.shape[0],0],[0,0,1]],np.float32)
    k=cv2.warpAffine(s,M,(int(x1-x0),int(y1-y0)),flags=cv2.INTER_LINEAR); al=k[...,3:4]; Z=T_[y0:y1,x0:x1]
    if ombre: o=np.roll(cv2.GaussianBlur(al[...,0],(0,0),7)[...,None],(7,3),(0,1)); Z[...,:1]*=1-ombre*o*(1-al)
    k[...,0]*=cl
    if mix is not None: k[...,1:2]=k[...,1:2]*.55+mix*.45*al
    Z[...,:3]=Z[...,:3]*(1-al)+k[...,:3]; Z[...,3:4]=1-(1-Z[...,3:4])*(1-al)
def trait(T_,p,q,e0,e1,c=.42):
    for k in range(4):
        u,v=k/4,(k+1)/4; P=[tuple(int(8*(p[j]+(q[j]-p[j])*t)) for j in(0,1)) for t in(u,v)]; cv2.line(T_,P[0],P[1],(c*(.8+.35*rng.random()),.5,0.,1.),max(int(round(e0+(e1-e0)*u)),1),cv2.LINE_AA,3)
prem=lambda s:np.dstack([s[...,:3]*s[...,3:],s[...,3]])
def rameau(F,n=16,taille=(210,300),ouv=62,pousses=5,larg=.40,haut=.80,creux=.45,tige=9,derr=.62):
    """rameau de feuillu : tige centrale, pousses latérales, feuilles posées de l'arrière vers l'avant"""
    t=np.zeros((T,T,4),np.float32); b=np.array([T/2,T-6.]); cime=np.array([T/2+rng.normal(0,50),T*(1-haut)]); ax=lambda u:b+(cime-b)*u+np.array([math.sin(u*3.1)*rng.normal(0,1)*0+math.sin(u*2.6)*28,0]); seg=[]; pts=[]
    for i in range(pousses):
        u=.22+.62*(i+.5)/pousses; s=1 if i%2 else -1; p=ax(u); L=T*larg*(1-.35*u)*rng.uniform(.75,1.05); a=math.radians(rng.uniform(ouv-14,ouv+14))*s; q=p+np.array([math.sin(a),-math.cos(a)])*L; seg.append((p,q)); pts+=[(p+(q-p)*v,math.degrees(a)) for v in np.linspace(.35,1,max(n//(pousses+1),2))]
    pts+=[(ax(v),0) for v in np.linspace(.35,1,max(n//(pousses+1),3))]
    def lot(k,cl0,cl1,om):
        o=rng.permutation(len(pts))
        for j in o[:k]:
            p,a=pts[j]; f=F[rng.integers(len(F))]; pose(t,prem(f),p[0]+rng.normal(0,12),p[1]+rng.normal(0,12),a+rng.normal(0,48),rng.uniform(*taille),rng.uniform(creux,1)*rng.choice([-1,1]),rng.uniform(cl0,cl1),rng.random(),(.5,.97),om)
    lot(int(len(pts)*.8),derr*.8,derr*1.1,.3)
    for u in np.linspace(0,.97,40): trait(t,ax(u),ax(min(u+.026,1)),tige*(1-.6*u),tige*(1-.6*u)-.2)
    for p,q in seg: trait(t,p,q,tige*.55,tige*.25)
    lot(len(pts),.85,1.18,.45); return t
fsap=lambda hsv,lum:np.clip((hsv[...,0]-19)/9,0,1).astype(np.float32)
def sprites(n,boites):
    c=cv2.imread(O+f'ph/{n}_diff.png').astype(np.float32); a=cv2.imread(O+f'ph/{n}_alpha.png',0); return [np.ascontiguousarray(np.rot90(code(c[y0:y1,x0:x1],a[y0:y1,x0:x1],0,.52,fsap),k)) for x0,y0,x1,y1,k in boites]
def eventail(F,n=9,larg=.46,haut=.88,ouv=52,ech=(.30,.44),arq=0.,tige=12):
    """palme de conifère : rameaux alternés de part et d'autre d'un axe"""
    t=np.zeros((T,T,4),np.float32); b=np.array([T/2,T-4.]); ax=lambda u:np.array([T/2+math.sin(u*2.2)*arq*T,T-4-u*T*haut])
    for passe,(c0,c1) in enumerate(((.5,.72),(.8,1.15))):
        for i in range(n):
            u=.08+.84*(i+rng.uniform(.2,.8))/n
            for s in(-1,1):
                p=ax(u); L=T*larg*(1-.62*u)*rng.uniform(.8,1.12); a=s*(ouv-18*u+rng.normal(0,7)); q=p+np.array([math.sin(math.radians(a)),-math.cos(math.radians(a))])*L; trait(t,p,p+(q-p)*.72,tige*.45,2,.36)
                for v,k in((.95,1.),(.62,.95),(.3,.85)):
                    r=p+(q-p)*v; f=F[rng.integers(len(F))]; h=T*rng.uniform(*ech)*k*(.75+.25*(1-u)); pose(t,prem(f),r[0],r[1]+h*.0,a*.92+rng.normal(0,14),h,rng.uniform(.75,1.)*rng.choice([-1,1]),rng.uniform(c0,c1),rng.random(),(.5,.62),.35)
        if passe==0:
            for u in np.linspace(0,.95,40): trait(t,ax(u),ax(min(u+.026,1)),tige*(1-.75*u),tige*(1-.75*u)-.2,.36)
    pose(t,prem(F[0]),*ax(.95),0,T*.3,1,1.05,.5,(.5,.8),.3); return t
def touffes(F,G,n=14):
    """bout de branche de pin : bouquets d'aiguilles en étoile"""
    t=np.zeros((T,T,4),np.float32); b=np.array([T/2,T-4.]); C=[(np.array([T/2+rng.normal(0,30),T*.22]),1.0)]; ax=lambda u:b+(C[0][0]-b)*u
    for i in range(15): u=.24+.68*i/15; s=1 if i%2 else -1; p=ax(u); a=math.radians(rng.uniform(42,74)*s); L=T*rng.uniform(.09,.38)*(1.12-.45*u); q=p+np.array([math.sin(a),-math.cos(a)])*L; C.append((q,rng.uniform(.8,1))); trait(t,p,q,9,5,.36)
    trait(t,b,C[0][0],14,6,.36)
    for passe,(c0,c1) in enumerate(((.42,.66),(.8,1.25))):
        for j in rng.permutation(len(C)):
            c,k=C[j]; inc=math.degrees(math.atan2(c[0]-T/2,T*.75-c[1]+60))*.6
            for a in np.linspace(-128,128,n)+rng.normal(0,9,n):
                if rng.random()<.3 and G: f=G[rng.integers(len(G))]; h=T*.15*k*rng.uniform(.8,1.15); pose(t,prem(f),c[0],c[1],inc+a,h,1,rng.uniform(c0,c1),rng.random(),(.5,1.),.12)
                else: f=F[rng.integers(len(F))]; h=T*(.16-.035*abs(a)/128)*k*rng.uniform(.85,1.1); pose(t,prem(f),c[0],c[1],inc+a,h,rng.uniform(.6,1)*rng.choice([-1,1]),rng.uniform(c0,c1),rng.random(),(.5,1.),.22)
    return t
def litiere(F,n=46):
    t=np.zeros((T,T,4),np.float32)
    for i in range(n):
        r=T*.45*rng.random()**.62; a=rng.random()*6.28; f=F[rng.integers(len(F))]; pose(t,prem(f),T/2+r*math.cos(a),T/2+r*math.sin(a),rng.random()*360,rng.uniform(75,115),rng.uniform(.5,1)*rng.choice([-1,1]),rng.uniform(.6,1.1),rng.random(),(.5,.5),.5)
    return t
def fini(t,s=512):
    # marge transparente au bord, puis couleurs étalées sous la découpe
    t[:3,:,3]=0; t[:,:3,3]=0; t[:,-3:,3]=0; t[...,:3]*=(t[...,3:]>0); u=cv2.resize(t,(s,s),interpolation=cv2.INTER_AREA); a=u[...,3:4]; c=u[...,:3]/np.maximum(a,1e-3); c=np.where(a>.02,c,0); w=(a[...,0]>.02).astype(np.float32); acc=c.copy(); 
    for sg in(1.5,4,12,40):
        g=cv2.GaussianBlur(c*w[...,None],(0,0),sg); gw=cv2.GaussianBlur(w,(0,0),sg)[...,None]; vide=(w==0)&(gw[...,0]>1e-3)&(acc.sum(-1)==0); acc[vide]=(g/np.maximum(gw,1e-4))[vide]
    acc[acc.sum(-1)==0]=[.45,.5,1]; return np.dstack([np.clip(acc,0,1),np.clip(a[...,0],0,1)])
if __name__=='__main__':
    from PIL import Image
    A=feuilles('LeafSet027'); B_=feuilles('LeafSet028',-1); C=feuilles('LeafSet021'); E=feuilles('LeafSet006',-1); print('feuilles',len(A),len(B_),len(C),len(E),A[0].shape,B_[0].shape,E[0].shape)
    sap=sprites('fir_tree_01_twig',[(190,40,440,325,0),(660,40,970,380,0),(310,410,665,800,0),(645,460,985,850,0),(500,260,650,415,0)]); pin=sprites('pine_tree_01_twig',[(35,40,235,455,0)]); pin2=sprites('pine_tree_01_twig',[(655,345,960,545,0)]); pin.append(cv2.warpAffine(pin2[0],cv2.getRotationMatrix2D((150,100),62,1.),(305,305)) if False else pin[0][:, ::-1].copy())
    ai=feuilles('PineNeedles001',0,900); ai=[np.ascontiguousarray(np.rot90(a,-1 if a.shape[1]>a.shape[0] else 0)) for a in ai]
    for a in ai: a[...,2]=1; a[...,1]*=.5
    pin=[np.ascontiguousarray(x[:int(x.shape[0]*.74)]) for x in pin]
    tuiles=[rameau(A+B_,84,(125,185),62,7,.40,.82),rameau(B_,92,(120,175),66,8,.41,.83),rameau(A+B_,52,(120,180),58,6,.40,.82,creux=.4),rameau(C+B_,80,(130,185),56,7,.40,.84),
            rameau(C+A,96,(135,200),64,7,.41,.82),rameau(C,64,(140,200),60,6,.41,.82),rameau(E,64,(80,120),50,7,.38,.84,tige=7),rameau(E,120,(85,125),62,8,.42,.84,tige=8),
            eventail(sap,9,.36,.74,50,(.24,.34)),eventail(sap,7,.34,.76,44,(.26,.36),.05),eventail(sap,9,.28,.78,34,(.24,.34),-.04),litiere(A+B_+B_+C,105),
            touffes(pin,ai),touffes(pin,ai,11),rameau(E,170,(75,115),70,9,.45,.86,tige=6),None]
    t=np.zeros((T,T,4),np.float32)
    for k,f in enumerate((B_[1],A[2],C[3],B_[6])): pose(t,prem(f),256+512*(k%2),256+512*(k//2),0,470,1,1,None,(.5,.5),0)
    tuiles[15]=t; at=np.vstack([np.hstack([fini(x) for x in tuiles[k:k+4]]) for k in range(0,16,4)]); np.save(O+'atlas.npy',(at*255).astype(np.uint8))
    im=Image.fromarray((at*255+.5).astype(np.uint8),'RGBA'); im.save(D+'arbres-feuilles.webp',quality=86,method=6,exact=True,alpha_quality=70)
    # écorces : 4 couches carrées empilées (érable gris, platane, pin, cèdre)
    dif,nor=[],[]
    for n,g in(('trident_maple_bark',.55),('bark_platanus',.35),('pine_bark',.75),('japanese_cedar_bark',.35)):
        d=cv2.resize(cv2.imread(O+f'ph/{n}_diff.jpg'),(512,512),interpolation=cv2.INTER_AREA).astype(np.float32); gr=d.mean(-1,keepdims=True); d=gr*(1-g)+d*g; d=np.clip((d/d.mean()-1)*1.25+1,0,3)*82; dif.append(d); nor.append(cv2.resize(cv2.imread(O+f'ph/{n}_nor_gl.jpg'),(512,512),interpolation=cv2.INTER_AREA))
    cv2.imwrite(D+'arbres-ecorce.webp',np.clip(np.vstack(dif),0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84]); cv2.imwrite(D+'arbres-ecorce-n.webp',np.vstack(nor),[cv2.IMWRITE_WEBP_QUALITY,84])
    # contrôle
    f=at[...,3:4]; r,g,b=at[...,:1],at[...,1:2],at[...,2:3]; ca,cb,bo=np.array([.10,.09,.62]),np.array([.12,.45,.92]),np.array([.2,.25,.3]); ap=((ca*(1-g)+cb*g)*b+bo*(1-b))*r*1.7; ap[1024:1536,:1536]=((np.array([.22,.3,.16])*(1-g)+np.array([.2,.4,.3])*g)*b+bo*(1-b))[1024:1536,:1536]*r[1024:1536,:1536]*1.7; ap[1536:,:1024]=ap[1536:,:1024][...,[0,2,1]]*.8
    cv2.imwrite('/tmp/claude-0/s/901197260382/scratchpad/arbres/at.jpg',(np.clip(ap*f+np.array([.35,.25,.22])*(1-f),0,1)*255).astype(np.uint8)); print([ (x,os.path.getsize(D+x)//1024) for x in os.listdir(D) if x.startswith('arbres')], [round(float((x[...,3]>.5).mean()),2) for x in tuiles])
