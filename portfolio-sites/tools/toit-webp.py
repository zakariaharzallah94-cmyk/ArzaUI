# python toit-webp.py <rendus final> <couvreur/img/toit> : un jeu d'images par temps (racine cubique, plafond 6), masques (R alpha pluie, V alpha neige, B versant principal), image d'attente
import sys,json,os,cv2,numpy as np
from PIL import Image
from exr import lire
D,S=sys.argv[1:3]; os.makedirs(S,exist_ok=True); MAX=6.; e=lambda a:(np.cbrt(np.clip(a/MAX,0,1))*255+.5).astype(np.uint8); L=lambda v,t,n:lire(f'{D}/{v}-{t}/{n}.exr'); J=json.load(open(S+'/toit.json')) if os.path.exists(S+'/toit.json') else {}
def hom(uv,px):
    A=[];b=[]
    for (u,v),(x,y) in zip(px,uv): A+=[[u,v,1,0,0,0,-u*x,-v*x],[0,0,0,u,v,1,-u*y,-v*y]]; b+=[x,y]
    return [round(float(z),6) for z in np.linalg.solve(np.array(A),np.array(b))]+[1]
for v in('large','haut'):
    if not os.path.exists(f'{D}/{v}-soleil/ciel.exr'): continue
    P={}; un=lambda a,al:np.maximum(a[...,:3],0)/np.maximum(al,.02)[...,None]*(al>.004)[...,None]
    al={t:np.clip(L(v,t,'alpha').reshape(L(v,t,'alpha').shape[:2]) if L(v,t,'alpha').ndim>2 and L(v,t,'alpha').shape[-1]==1 else (lambda q:q if q.ndim==2 else q[...,0])(L(v,t,'alpha')),0,1) for t in('pluie','neige','soleil')}
    for t in('pluie','neige','soleil'):
        c=un(L(v,t,'ciel'),al[t]); f=un(L(v,t,'fenetre'),al[t]); P[t]=(c,f)
        if t=='soleil': c=c+f*.16
        im=e(c)
        if t=='neige': # trou dans la neige au pied de la lucarne : bouché avec la neige autour
            hh,ww=im.shape[:2]; x0,y0,q,k=((.55*ww,.52*hh,ww*.23/480,1) if v=='haut' else (.45*ww,.40*hh,ww*.40/520,.34)); X,Y=np.meshgrid(np.arange(ww),np.arange(hh)); X=(X-x0)/q; Y=(Y-y0)/q
            if v=='haut': z=(X>69+(Y-85)*.721)&(X<395)&(Y>245)&(Y<362)
            else: z=(X>262+(Y-160)*.36)&(X<312)&(Y>170)&(Y<216)
            m=(z&(im.mean(-1)<(np.median(im[z])-9 if z.any() else 0))).astype(np.uint8); m=cv2.dilate(m,np.ones((5,5),np.uint8)); im=cv2.inpaint(im,m,5,cv2.INPAINT_TELEA)
        Image.fromarray(im).save(f'{S}/{v}-{t}.webp',quality=84,method=6)
        if t!='soleil': Image.fromarray(e(f)).save(f'{S}/{v}-{t}-fen.webp',quality=78,method=6)
    k=un(L(v,'pluie','eclair'),al['pluie']).mean(-1); Image.fromarray(e(k)).save(f'{S}/{v}-eclair.webp',quality=80,method=6)
    n=L(v,'pluie','normale')[...,:3]; d=json.load(open(f'{D}/{v}.json')); h,w=k.shape; ref=np.median(n[int(h*.93):,int(w*.10):int(w*.25)].reshape(-1,3),0) if v=='large' else np.median(n[int(h*.62):int(h*.70),int(w*.08):int(w*.22)].reshape(-1,3),0); ref/=np.linalg.norm(ref)
    m=np.clip(((n@ref)-.90)/.07,0,1)*al['pluie']; Image.fromarray((np.dstack([al['pluie'],al['neige'],m])*255+.5).astype(np.uint8)).save(f'{S}/{v}-masque.webp',lossless=True,method=6)
    c=P['pluie'][0]+P['pluie'][1]; c=1-np.exp(-c*1.25); c=np.clip(c,0,1)**(1/2.2); g=np.linspace(0,1,h)[:,None,None]; ciel=np.array([62,77,92])/255*(1-g)+np.array([150,166,178])/255*np.clip(g*1.5,0,1); A=al['pluie'][...,None]
    Image.fromarray(((c*A+ciel*(1-A))*255).clip(0,255).astype(np.uint8)).save(f'{S}/{v}.webp',quality=76,method=6)
    if(v=='large'):
        rg=np.random.default_rng(4); c=P['pluie'][0]*.62+P['pluie'][1]*1.05+k[...,None]*np.array([.80,.88,1.])*.55; c=np.clip(1-np.exp(-c*1.25),0,1)**(1/2.2); c=c*(.7+.3*c*(3-2*c)); g=np.linspace(0,1,h)[:,None,None]; ciel=np.array([30,38,50])/255*(1-g)+np.array([104,120,142])/255*np.clip(g*1.6,0,1); f=c*A+ciel*(1-A)
        for n,l,ep,op in((int(w*h/5200),h//7,1.1,.42),(int(w*h/2200),h//14,.7,.26)):
            r=np.zeros((h,w),np.float32); r[rg.integers(0,h,n),rg.integers(0,w,n)]=1; q=np.zeros((l,l),np.float32); cv2.line(q,(int(l*.62),0),(int(l*.38),l-1),1,1); r=cv2.GaussianBlur(cv2.filter2D(r,-1,q),(0,0),ep*w/1920); f=f+np.clip(r/r.max()*2.2,0,1)[...,None]*op*np.array([.72,.80,.90])
        Image.fromarray((np.clip(f,0,1)*255).astype(np.uint8)).save(f'{S}/{v}-orage.webp',quality=78,method=6)
    J[v]=dict(w=w,h=h,H=hom(d['uv'],d['px']),fumee=d['fumee'],fenetre=d['fenetre']); print(v,w,h,ref,sum(os.path.getsize(f'{S}/{q}') for q in os.listdir(S) if q.startswith(v))//1024,'Ko')
json.dump(J,open(S+'/toit.json','w'),separators=(',',':'))
