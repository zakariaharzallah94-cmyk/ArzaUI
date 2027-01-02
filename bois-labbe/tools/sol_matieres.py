"""Matières du sol : Poly Haven (CC0) recolorées + pavés procéduraux -> tex/sol-c<i>.webp (couleur), sol-n<i>.webp (normale xy + rugosité), sol-h<i>.webp (hauteur). Lancer depuis pub3d/boislabbe."""
import requests, os, numpy as np, cv2
from concurrent.futures import ThreadPoolExecutor
O='/home/user/ArzaUI/bois-labbe/public/assets/tex/'; S=requests.Session(); S.headers['User-Agent']='carte-3d/1.0'; n=1024
SRC={0:'asphalt_02',2:'gravel_concrete',3:'concrete_floor_worn_001',4:'leafy_grass',5:'brown_mud_leaves_01',6:'monastery_stone_floor',7:'mossy_stone_wall'}
def dl(a):
    i,k=a; os.makedirs('sol/tex',exist_ok=True); J=S.get(f'https://api.polyhaven.com/files/{k}',timeout=60).json(); r={}
    for c,s in (('Diffuse','d'),('nor_gl','n'),('Rough','r'),('Displacement','h')):
        if c not in J: continue
        f=f'sol/tex/{k}_{s}.jpg'
        if not os.path.exists(f): open(f,'wb').write(S.get(J[c]['1k']['jpg']['url'],timeout=120).content)
        r[s]=f
    return i,k,r
def ecrire(i,c,nr,ru,h):
    # c : BGR 0..1 ; nr : nx, ny (texture, y vers le haut) ; ru, h : 0..1
    b=lambda a:(np.clip(a,0,1)*255+.5).astype(np.uint8)
    cv2.imwrite(O+f'sol-c{i}.webp',b(c),[cv2.IMWRITE_WEBP_QUALITY,82]); cv2.imwrite(O+f'sol-n{i}.webp',b(np.dstack([ru,nr[...,1]*.5+.5,nr[...,0]*.5+.5])),[cv2.IMWRITE_WEBP_QUALITY,84]); cv2.imwrite(O+f'sol-h{i}.webp',cv2.resize(b(h),(512,512),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,84])
    print(i,'moyenne sRGB',(c.mean((0,1))[::-1]*255).round(),'rug',round(float(ru.mean()),2))
def norm(h): lo,hi=np.percentile(h,[1,99]); return np.clip((h-lo)/(hi-lo+1e-6),0,1)
CIBLE={0:(78,77,78,.55),2:(176,160,134,.8),3:(158,150,138,.8),4:(66,74,42,1.0),5:(92,72,54,.95),6:(74,70,74,.8),7:(92,88,84,.8)} # couleur moyenne voulue, part de contraste gardée
def rec(c,m,k,sat=.7):
    g=c.mean(2,keepdims=True); d=(c-c.mean((0,1)))*k; d=d.mean(2,keepdims=True)*(1-sat)+d*sat; return np.array(m[::-1])/255.+d
if __name__=='__main__':
    with ThreadPoolExecutor(4) as e: L=list(e.map(dl,SRC.items()))
    for i,k,r in L:
        I=lambda s,f=1: cv2.resize(cv2.imread(r[s],f),(n,n),interpolation=cv2.INTER_AREA).astype(np.float32)/255.
        c=I('d'); N_=I('n'); ru=I('r',0) if 'r' in r else np.full((n,n),.9,np.float32); h=norm(I('h',0)) if 'h' in r else norm(cv2.GaussianBlur(c.mean(2),(0,0),2))
        *m,kk=CIBLE[i]; c=rec(c,m,kk,1.0 if i in(4,5) else .6); nr=np.dstack([N_[...,2]*2-1,N_[...,1]*2-1])
        if i==4: # herbe de fin d'octobre : verts sourds, feuilles brunes et rousses gardées
            f=np.clip((c[...,2]-c[...,1])*9,0,1)[...,None]; c=c*(1-f)+c*np.array([.75,.86,1.32],np.float32)*f
        ecrire(i,c.astype(np.float32),nr,np.clip(ru*1.0,.35,1),h)
    # 1 : pavés autobloquants rectangulaires 20 x 14,3 cm, joint 8 mm, appareil à joints décalés (parking du bas, carrefour)
    rng=np.random.default_rng(7); K=2; m=n*K; nx,ny=10,14; pw,ph=m/nx,m/ny; Y,X=np.mgrid[0:m,0:m].astype(np.float32); row=(Y//ph).astype(int); xs=(X+(row%2)*pw/2)%m; col=(xs//pw).astype(int); fx=(xs%pw)-pw/2; fy=(Y%ph)-ph/2
    px_=m/2000.; jx=pw/2-4*px_; jy=ph/2-4*px_; br=cv2.GaussianBlur(rng.normal(size=(m,m)).astype(np.float32),(0,0),6)*22*px_; rr=7*px_
    qx=np.abs(fx)-(jx-rr); qy=np.abs(fy)-(jy-rr); sd=np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-rr+br*.16
    H=1/(1+np.exp((sd+4*px_)/(2.4*px_))); id_=row*nx+col; t=rng.normal(size=nx*ny); tx,ty=rng.normal(size=(2,nx*ny))*.013; niv=rng.uniform(-.09,.09,nx*ny); absent=np.zeros(nx*ny); 
    bruit=lambda s:cv2.GaussianBlur(rng.normal(size=(m,m)).astype(np.float32),(0,0),s)*s*2
    gr=bruit(1.4)*.5+bruit(.7)*.5; gros=bruit(5)
    hh=H*(1+niv[id_])+(gr*.035+gros*.02)*H+tx[id_]*fx/px_*.05*H+ty[id_]*fy/px_*.05*H
    base=np.dstack([(118+7*t[id_]),(121+7*t[id_]),(124+7.5*t[id_])]).astype(np.float32)/255.; base*= (1+gr*.17+gros*.07)[...,None]; ecl=(gr>1.05)[...,None]; base=np.where(ecl,base*1.22,base)
    joint=np.array([46,50,54],np.float32)/255*(1+bruit(2)[...,None]*.2); c=base*H[...,None]+joint*(1-H[...,None]); usure=np.clip(1-np.abs(sd+7*px_)/(6*px_),0,1)*.10; c*=(1+usure*H)[...,None]
    gx=cv2.Sobel(hh,cv2.CV_32F,1,0,ksize=3,borderType=cv2.BORDER_WRAP)/8 if False else (np.roll(hh,-1,1)-np.roll(hh,1,1))/2; gy=(np.roll(hh,-1,0)-np.roll(hh,1,0))/2; f=5.2*px_*2
    N_=np.dstack([-gx*f,gy*f,np.ones_like(gx)]); N_/=np.linalg.norm(N_,axis=2,keepdims=True); red=lambda a:cv2.resize(a.astype(np.float32),(n,n),interpolation=cv2.INTER_AREA)
    ecrire(1,red(c),red(N_[...,:2]),red(.95-.2*H+gr*.03),red(np.clip(hh/1.15,0,1)))
    v=[cv2.resize(cv2.imread(O+f'sol-c{i}.webp'),(480,480)) for i in range(8)]; cv2.imwrite('sol/v/mat.jpg',np.vstack([np.hstack(v[:4]),np.hstack(v[4:])]))
