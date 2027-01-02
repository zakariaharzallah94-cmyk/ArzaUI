import sys,os,math,numpy as np,cv2
from multiprocessing import Pool
D='/home/user/pub3d/portfolio/terre/'; OUT='/home/user/pub3d/portfolio/brut/terre/'
W,H,F=1080,1920,2400.; R=6371000.; RM=6378137.; LAT,LON=43.84560,10.50612; FPS=60; FIN=6.7
T0,T1=2.55,6.15; H0,H1=4.75*R,395.
os.makedirs(OUT,exist_ok=True); cv2.setNumThreads(1)
f32=lambda n:cv2.imread(D+n).astype(np.float32)/255
def mips(im,n=2):
    l=[im]
    for _ in range(n): l.append(cv2.resize(l[-1],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
    return l
def ton(im,g,c=1.,sat=1.):
    im=np.clip(im,0,1)**g*c
    if sat!=1: l=im.mean(2,keepdims=True); im=l+(im-l)*sat
    return np.clip(im,0,1)
def mer(im):
    b,g,r=cv2.split(cv2.GaussianBlur(im,(0,0),2)); m=np.clip((b-r*1.25-.015)*22,0,1)*np.clip((.34-r)*12,0,1)*np.clip((b-g*1.02)*30,0,1); return m[...,None]
def charge():
    G={}
    bm=f32('bm.jpg'); m=mer(bm); prof=np.array([.27,.115,.028],np.float32); bm=ton(bm,.86,1.04,1.08)*(1-m)+(bm*.42+prof*.58)*m
    nu=f32('nu.jpg'); mn=nu.min(2); s=nu.max(2)-mn; c=np.clip((mn-.36-s*.9)/.5,0,1)**1.1
    G['globe']=bm; G['nuages']=cv2.GaussianBlur(c,(0,0),.7); G['ocean']=cv2.GaussianBlur(m[...,0],(0,0),1.2)
    b8=f32('b8.jpg'); b6=f32('b6.jpg'); L=[]
    for n,r,g in [('b6',2445.985,.86),('s8',611.496,.8),('s10',152.874,.78),('s12',38.2185,.78),('s14',9.55463,.78),('ph48',4.8,1.),('ph12',1.2,1.),('ph03',.3,1.)]:
        im=f32(n+'.jpg'); 
        if n[0] in 'sb':
            m=mer(im)
            if n in('s8','s10'): 
                q=611.496/r; k=int(3072/q); a=1536-k//2; ref=cv2.resize(b8[a:a+k,a:a+k],(3072,3072),interpolation=cv2.INTER_CUBIC); im=im*(1-m)+ref*m
            im=ton(im*np.array([.9,.99,1.06],np.float32),g*1.06,1.05,1.24)*(1-m)+(im*.42+prof*.58)*m if n!='s12' and n!='s14' else ton(im,g,1.05,1.12)*(1-m)+(im*.6+prof*.4)*m
        else: im=ton(im,{'ph48':.92,'ph12':1.05,'ph03':1.12}[n],1.04,{'ph48':1.15,'ph12':1.22,'ph03':1.28}[n]); im=im*np.array([.93,.985,1.05],np.float32)
        if n=='ph03': im=im+(im-cv2.GaussianBlur(im,(0,0),1.6))*.55
        L.append((r,mips(np.clip(im,0,1).astype(np.float32),2)))
    G['niv']=L
    v=np.ones((3072,3072),np.float32); q=360; ramp=np.clip(np.minimum(np.arange(3072),3071-np.arange(3072))/q,0,1); ramp=ramp*ramp*(3-2*ramp); G['bord']=np.minimum.outer(ramp,ramp)
    rs=np.random.RandomState(5); n=1024; fx=np.fft.fftfreq(n)[:,None]; fy=np.fft.fftfreq(n)[None]; k=np.hypot(fx,fy); k[0,0]=1
    t=np.fft.ifft2(np.fft.fft2(rs.randn(n,n))*k**-1.75*(k>2/n)).real; t=(t-t.mean())/t.std(); G['puff']=np.clip((t-.55)/1.1,0,1).astype(np.float32)**.8
    st=np.zeros((H,W),np.float32); 
    for _ in range(900): st[rs.randint(H),rs.randint(W)]=rs.rand()**5*1.2+.05
    G['etoiles']=np.clip(cv2.GaussianBlur(st,(0,0),.75)*4.2,0,1)
    return G
ss=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def sm5(x): x=min(max(x,0),1); return x*x*x*(x*(6*x-15)+10)
def cam(t):
    x=min(max((t-T0)/(T1-T0),0),1); s=sm5(x)*.55+(1-(1-x)**2.6 if x>0 else 0)*.0+.45*(x**1.6*(1-(1-x)**2.2)/(1) if x<1 else 1)
    s=min(s,1); h=math.exp(math.log(H0)*(1-s)+math.log(H1)*s)*(1+.05*(1-min(t/T0,1)))
    if t>T1: h*=1-.05*ss((t-T1)/(FIN-T1))
    a=1-(1-min(t/3.95,1))**2.7; lon=LON+128*(1-a); lat=LAT+(6-LAT)*(1-sm5((t-.9)/3.0))
    return h,lat,lon,math.radians(-58)*(1-sm5((t-2.6)/3.3))
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); xx=xx-W/2+.5; yy=yy-H/2+.5
def plat(G,h,rol):
    r=h/F/math.cos(math.radians(LAT))*RM/R; c,s=math.cos(rol),math.sin(rol); out=None
    A=np.array([[c,-s],[s,c]])
    for i,(rn,ms) in enumerate(G['niv']):
        k=r/rn
        if k<.10 and i<len(G['niv'])-1 and out is None: continue
        if k*W*.5>3072*1.3: continue
        if k>7: break
        j=0 if k<1.6 else 1 if k<3.4 else 2; e=k/2**j; n=3072/2**j
        M=np.hstack([A*e,((A@np.array([-W/2+.5,-H/2+.5]))*e+n/2-.5)[:,None]])
        im=cv2.warpAffine(ms[j],M,(W,H),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
        if out is None: out=im; continue
        M2=np.hstack([A*k,((A@np.array([-W/2+.5,-H/2+.5]))*k+1535.5)[:,None]]); a=cv2.warpAffine(G['bord'],M2,(W,H),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP)
        a=a*float(ss((5.5-k)/2.5)); a=a[...,None]; out=out*(1-a)+im*a
    return out
SOL=np.array([-.52,-.42,.74]); SOL/=np.linalg.norm(SOL)
def globe(G,h,lat,lon,rol):
    d=(R+h)/R; rho=np.hypot(xx,yy); th=np.arctan(rho/F); sn=np.sin(th)*d; dans=sn<1; g=np.arcsin(np.minimum(sn,1).astype(np.float64))-th
    n=np.stack([np.sin(g)*xx/np.maximum(rho,1e-6),np.sin(g)*yy/np.maximum(rho,1e-6),np.cos(g)],-1).astype(np.float32)
    c,s=math.cos(rol),math.sin(rol); ex=n[...,0]*c-n[...,1]*s; no=-(n[...,0]*s+n[...,1]*c); z=n[...,2]
    la,lo=math.radians(lat),math.radians(lon); X=z*math.cos(la)-no*math.sin(la); Z=z*math.sin(la)+no*math.cos(la)
    la2=np.arcsin(np.clip(Z,-1,1)); lo2=(lo+np.arctan2(ex,X))
    u=((np.degrees(lo2)+180)%360)*8192/360-.5; v=(90-np.degrees(la2))*4096/180-.5; u=u.astype(np.float32); v=v.astype(np.float32)
    sa=lambda im:cv2.remap(im,u,v,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
    col=sa(G['globe']); r=h/F*RM/R/math.cos(math.radians(LAT))
    # détail régional autour de Lucques
    if h<2.2e7:
        mx=RM*lo2; my=RM*np.log(np.tan(np.pi/4+np.clip(la2,-1.4,1.4)/2)); X0=RM*math.radians(LON); Y0=RM*math.log(math.tan(math.pi/4+math.radians(LAT)/2))
        for rn,ms in G['niv'][:3]:
            k=r/rn
            if k>9: break
            j=0 if k<1.6 else 1 if k<3.4 else 2
            U=((mx-X0)/rn+1536).astype(np.float32); V=((Y0-my)/rn+1536).astype(np.float32); a=cv2.remap(G['bord'],U,V,cv2.INTER_LINEAR)*float(ss((8-k)/4)); im=cv2.remap(ms[j],(U+.5)/2**j-.5,(V+.5)/2**j-.5,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); col=col*(1-a[...,None])+im*a[...,None]
    prox=float(ss(math.log(3e7/h)/math.log(30))); L=SOL*(1-prox)+np.array([-.25,-.2,.95])*prox; L/=np.linalg.norm(L)
    nl=n@L.astype(np.float32); jour=np.clip(nl*1.5+.12,0,1.12)**.85
    nua=sa(G['nuages'])*float(ss(math.log(h/4.5e5)/math.log(9))); om=np.clip(cv2.GaussianBlur(nua,(0,0),2.5),0,1); om=np.roll(om,(3,4),(0,1))
    Hv=L+np.array([0,0,1]); Hv/=np.linalg.norm(Hv); spec=np.clip(n@Hv.astype(np.float32),0,1)**42*sa(G['ocean'])*.55*(1-prox)
    col=col*(1-.45*om[...,None])*jour[...,None]*1.12+spec[...,None]*np.array([.82,.93,1.],np.float32); a=(nua*.97)[...,None]; col=col*(1-a)+(np.clip(nl*1.25+.16,0,1)**.8)[...,None]*a*np.array([1.,.985,.965],np.float32)
    lim=np.clip(1-n[...,2],0,1); br=(lim**2.6*.85+.05)*np.clip(nl*1.6+.35,0,1)*(1-.6*prox); col=col*(1-br[...,None]*.8)+br[...,None]*np.array([1.,.62,.24],np.float32)
    # halo
    rb=F/math.sqrt(d*d-1); e=np.maximum(rho-rb,0)/rb; dirL=(xx*L[0]+yy*L[1])/np.maximum(rho,1); ha=np.exp(-e*26)*.95+np.exp(-e*7)*.16; ha=ha*np.clip(dirL*.75+.62,0,1)**1.4
    fond=(G['etoiles']*(1-np.clip(ha*2,0,1)))[...,None]*np.array([1.,.96,.92],np.float32)*float(ss(math.log(h/2e7)/.3+.6))+ha[...,None]*np.array([1.,.55,.2],np.float32)
    m=np.clip(rb-rho+.5,0,1)[...,None]; return col*m+fond*(1-m)
def rendu(G,t):
    h,lat,lon,rol=cam(t)
    if h>4.0e5: im=globe(G,h,lat,lon,rol)
    else:
        im=plat(G,h,rol)
    hc=2600.
    for hc,al,ec,dx in((9000.,.8,9.,.13),(2600.,.95,3.4,.55)):
        d=h-hc
        if 60<d<hc*26:
            k=d/F/ec; c,s=math.cos(rol),math.sin(rol); M=np.array([[c*k,-s*k,1024*dx+512],[s*k,c*k,1024*dx+300]]); M[:,2]+=M[:,:2]@np.array([-W/2,-H/2])
            a=cv2.warpAffine(G['puff'],M,(W,H),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_WRAP); a=a*al*float(ss((hc*26-d)/(hc*18)))*float(ss((d-60)/(hc*.12))); a=a[...,None]; im=im*(1-a)+a*np.array([1.,.985,.965],np.float32)
    v=1-.28*np.clip((xx/W)**2*1.6+(yy/H)**2*1.6,0,1); return np.clip(im*v[...,None],0,1)
G=None
def image(i):
    t=i/FPS; h0=cam(t)[0]; h1=cam(t+.75/FPS)[0]; v=abs(math.log(h0/h1)); n=int(min(26,max(2 if t<4.2 else 1,math.ceil(v*190)))); 
    if t>6.2:n=1
    im=sum(rendu(G,t+.75/FPS*j/n) for j in range(n))/n; cv2.imwrite(f'{OUT}{i:04d}.jpg',(im*255+np.random.rand(H,W,1)*.9).clip(0,255).astype(np.uint8),[1,94]); return i
if __name__=='__main__':
    G=charge(); A=sys.argv[1:]
    if A[0]=='planche':
        l=[int(float(x)*60) for x in A[2:]]
        with Pool(4) as p: p.map(image,l,1)
        r=[cv2.resize(cv2.imread(f'{OUT}{i:04d}.jpg'),(360,640),interpolation=cv2.INTER_AREA) for i in l]; k=8; r+=[r[0]*0]*(-len(r)%k); cv2.imwrite(A[1],np.vstack([np.hstack(r[a:a+k]) for a in range(0,len(r),k)]))
    else:
        a,b=int(A[0]),int(A[1]); l=[i for i in range(a,b) if not os.path.exists(f'{OUT}{i:04d}.jpg')]
        with Pool(4) as p:
            for i in p.imap_unordered(image,l,1): pass
        print('ok',a,b)
