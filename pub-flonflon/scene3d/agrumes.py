# Face d'une rondelle d'agrume : quartiers, vésicules de jus, membranes, peau (texture 1400 px + relief)
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
G={'citron':dict(j1=(255,226,96),j2=(246,188,28),pith=(255,247,214),peau=(255,190,10),n=10),
   'sanguine':dict(j1=(255,92,52),j2=(168,12,34),pith=(255,226,196),peau=(255,112,20),n=11),
   'vert':dict(j1=(208,236,108),j2=(130,188,40),pith=(238,250,206),peau=(58,150,34),n=10)}
N=1400
y,x=(np.mgrid[0:N,0:N]-(N-1)/2)/((N-1)/2); r=np.hypot(x,y); a=np.arctan2(y,x)%(2*np.pi)
def lis(e0,e1,v): t=np.clip((v-e0)/(e1-e0),0,1); return t*t*(3-2*t)
for nom,c in G.items():
    g=np.random.default_rng(len(nom)*7); n=c['n']
    b=np.sort((np.arange(n)+g.uniform(-.16,.16,n))/n*2*np.pi)
    i=(np.searchsorted(b,a.ravel())-1)%n; i=i.reshape(a.shape)
    d0=(a-b[i])%(2*np.pi); d1=(b[(i+1)%n]-a)%(2*np.pi); bord=np.minimum(d0,d1)*r
    R1=.865+.012*np.sin(a*3+1)+.008*np.sin(a*7)
    # coins arrondis des quartiers
    dedans=np.minimum(np.minimum(bord-.016,(R1-r)*.9),(r-.10)*.8)
    k=.05; soft=-k*np.log(np.exp(-(bord-.014)/k*2.2)+np.exp(-(R1-r)/k*2.2)+np.exp(-(r-.085)/k*2.2))/2.2
    pulpe=lis(.0,.014,soft)
    # vésicules : cellules étirées vers le centre
    m=5200; pr=np.sqrt(g.uniform(.01,.8,m)); pa=g.uniform(0,2*np.pi,m)
    e=3.2
    def pl(rr,aa): return np.c_[(rr*np.cos(aa)).ravel(),(rr*np.sin(aa)).ravel()]
    # étirement radial : distance anisotrope approchée dans le repère (ln r, a)
    S=lambda rr,aa:np.c_[(np.log(rr+.12)*5.2).ravel(),(np.cos(aa)*16).ravel(),(np.sin(aa)*16).ravel()]
    t=cKDTree(S(pr,pa)); dd,ii=t.query(S(r,a),k=2); f=(dd[:,1]-dd[:,0]).reshape(r.shape); id1=ii[:,0].reshape(r.shape)
    ton=g.uniform(0,1,m)[id1]; paroi=lis(.0,.22,f); 
    j1,j2=[np.array(c[q],float) for q in('j1','j2')]
    prof=np.clip(.25+.55*lis(.25,.85,r)*.6+.5*(ton-.5)+.25*(1-paroi)*-1+.12*gaussian_filter(g.normal(size=r.shape),40)*20,0,1)
    col=j1*(1-prof[...,None])+j2*prof[...,None]
    col=col*(.86+.14*paroi[...,None])+ (1-paroi[...,None])*np.array(c['pith'])*.12
    pith=np.array(c['pith'],float); peau=np.array(c['peau'],float)
    im=pith*(1-pulpe[...,None])+col*pulpe[...,None]
    z=lis(.925,.95,r+.006*np.sin(a*23)); im=im*(1-z[...,None])+peau*z[...,None]
    im+=gaussian_filter(g.normal(size=r.shape),1.2)[...,None]*4
    Image.fromarray(np.clip(im,0,255).astype('uint8')).save(f'tex/rond-{nom}.png')
    h=.45+pulpe*(.18+.3*paroi*(.6+.4*ton)); h=h*(1-z)+.5*z
    Image.fromarray((np.clip(gaussian_filter(h,1.5),0,1)*255).astype('uint8')).save(f'tex/rond-{nom}-h.png')
