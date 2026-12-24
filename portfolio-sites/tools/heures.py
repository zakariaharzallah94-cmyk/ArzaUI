# python heures.py <photo de montagne> <dossier> : ciel détouré et quatre lumières (aube, jour, rose, nuit)
import sys,cv2,numpy as np
from PIL import Image
im=cv2.imread(sys.argv[1]).astype(np.float32)/255; H,W=im.shape[:2]; W2=2200; H2=round(H*W2/W); im=cv2.resize(im,(W2,H2),interpolation=cv2.INTER_AREA); H,W=H2,W2
im8=(im*255).astype(np.uint8); m=np.zeros((H+2,W+2),np.uint8); g=cv2.GaussianBlur(im8,(0,0),1.2)
for x in range(5,W,60): cv2.floodFill(g.copy(),m,(x,3),0,(4,4,4),(4,4,4),4|cv2.FLOODFILL_MASK_ONLY|(255<<8))
ciel=m[1:-1,1:-1]>0; ciel[int(H*.62):]=False
# teinte du ciel par ligne
lig=np.array([np.median(im[y][ciel[y]],0) if ciel[y].sum()>40 else [np.nan]*3 for y in range(H)]); ok=~np.isnan(lig[:,0]); lig=np.stack([np.interp(np.arange(H),np.where(ok)[0],lig[ok,k]) for k in range(3)],1); lig=cv2.GaussianBlur(lig.astype(np.float32),(1,0+1),0)[:,None,:]
roc=cv2.morphologyEx((~ciel).astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8)).astype(np.float32)
yx=np.array([[1553,398],[1565,396],[1575,384],[1582,364],[1588,330],[1597,310],[1610,309],[1628,316],[1645,325],[1655,350],[1680,365],[1700,390],[1730,408],[1745,408],[1770,430],[1795,455],[1820,490],[1860,530],[1895,560],[1912,580],[1935,610],[1955,625],[1967,655],[1985,662],[1994,641],[2020,645],[2040,641],[2050,632],[2065,640],[2072,660],[2085,645],[2090,621],[2100,610],[2112,610],[2118,640],[2135,655],[2155,662],[2165,680],[2170,710],[2182,730],[2186,772],[2200,776],[2200,H],[1553,H]],np.int32)
droite=np.zeros((H,W),np.float32); cv2.fillPoly(droite,[yx],1.); droite=cv2.GaussianBlur(droite,(0,0),1.6)  # crête sous le nuage, relevée à la main
nuage=np.clip((im[...,2]-im[...,0]+.115)/.50,0,1); nuage=cv2.GaussianBlur(nuage,(0,0),2.2); nuage[:, :1690]=0; nuage*=np.clip((np.arange(W)-1690)/60,0,1)[None]
a=cv2.GaussianBlur(roc,(0,0),1.1); a=np.clip((a-.25)/.6,0,1); a[:,1553:]=(1-(1-droite)*(1-nuage))[:,1553:]; cl=(nuage*(1-droite))[...,None]
F=np.clip((im-lig*(1-a[...,None]))/np.maximum(a[...,None],.06),0,1); F=np.where(a[...,None]>.98,im,F)[...,::-1]
L=(F*[.3,.59,.11]).sum(2,keepdims=True); w=np.clip((F[...,:1]-F[...,2:])/(F[...,:1]+F[...,2:]+.05),0,1); w=cv2.GaussianBlur(np.clip((w-.06)/.3,0,1),(0,0),1.5)[...,None]
det=L-cv2.GaussianBlur(L,(0,0),14)[...,None]
# l'hôtel dans la forêt : murs de bois, toit enneigé, fenêtres qui s'allument le soir (coordonnées pour 1500 px de large)
K=4; s=W/1500; ox,oy,bw,bh=672,628,190,84
def masque(polys):
    m=np.zeros((int(bh*s*K),int(bw*s*K)),np.uint8)
    for p in polys: cv2.fillPoly(m,[np.round((np.array(p,float)-[ox,oy])*s*K).astype(np.int32)],255)
    m=cv2.resize(m,(int(bw*s),int(bh*s)),interpolation=cv2.INTER_AREA).astype(np.float32)/255; M=np.zeros((H,W),np.float32); y,x=int(oy*s),int(ox*s); M[y:y+m.shape[0],x:x+m.shape[1]]=m; return M[...,None]
rect=lambda x,y,w,h:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
mur=masque([[[700,668],[826,668],[826,703],[700,703]],[[736,668],[763,648],[790,668]],rect(826,680,18,23)]); ombre=masque([rect(700,668,126,4),rect(700,680,126,1.6),rect(700,692,126,1.6)])
toit=masque([[[692,669],[706,655],[752,655],[763,646],[774,655],[820,655],[834,669],[791,669],[763,650.5],[735,669]],[[824,681],[828,673],[843,673],[849,681]],rect(716,648,5,8),rect(803,647,5,9)])
rng=np.random.default_rng(3); F1=[rect(706+i*10.4,672.6+j*11.4,4.8,5.4) for j in range(3) for i in range(12) if rng.random()>.2]+[rect(760.5,657,5,6),rect(831,686,4,5),rect(837,686,4,5)]; fen=masque(F1); lampe=masque([rect(716.4,695.4,4.8,5.4)])
def hotel(C0,cm,ct,on,un=0):
    C0=C0*(1-mur)+mur*C(cm); C0=C0*(1-ombre*.45); C0=C0*(1-toit)+toit*C(ct); C0=C0*(1-fen)+fen*(C([.05,.06,.08])*(1-on)+on*C([1.,.77,.45]))
    lu=np.maximum(fen*on,lampe*un); C0=C0*(1-lampe*un)+lampe*un*C([1.,.8,.5]); g=lambda q:cv2.GaussianBlur(lu[...,0],(0,0),q*s)[...,None]
    return C0+(g(4)*1.1+g(20)*1.5+g(60)*1.6)*C([1.,.66,.36])*max(on,un)
C=np.array
def ecrit(n,C,q=80):
    C=np.clip(C,0,1); Image.fromarray((np.dstack([C,a])*255+.5).astype(np.uint8),'RGBA').save(f'{sys.argv[2]}/{n}.webp',quality=q,method=5,alpha_quality=85)
noir=np.clip(1-L/.10,0,1)
jour=(L**.72)*(w*C([1.06,1.0,.91])+(1-w)*C([.86,.97,1.10]))*1.12+det*.5+noir*C([.022,.050,.040]); jour=jour*(1-cl)+cl*np.clip(.62+L*.75,0,1)*C([1.,1.,1.]); ecrit('jour',hotel(jour,[.40,.25,.15],[.95,.97,1.],0))
rose=F*1.04; ecrit('rose',hotel(rose,[.17,.10,.08],[.44,.43,.55],.75))
aube=(L**.80)*(w*C([1.10,.86,.84])+(1-w)*C([.80,.86,1.05]))*.94+.05+det*.25; aube=aube*(1-cl)+cl*np.clip(.60+L*.5,0,1)*C([1.,.88,.87]); ecrit('aube',hotel(aube,[.24,.17,.16],[.72,.68,.78],0,1))
L2=L/(1+1.15*w); nuit=(L2**1.12)*C([.40,.64,.92])*1.25+det*.16*C([.5,.7,1.]); nuit=nuit.astype(np.float32)
ecrit('nuit',hotel(nuit,[.055,.05,.06],[.20,.31,.45],1))
