# python tunnel-webp.py <rendus final> <garage/img/neon> : une image grise par néon (racine cubique, plafond 8), détails bosselés, repères et image d'attente
import sys, json, os
import numpy as np
from PIL import Image
from exr import lire
D,S=sys.argv[1],sys.argv[2]; os.makedirs(S,exist_ok=True); MAX=8.
G=[f'h{i:02d}' for i in range(18)]+[f'm{i}' for i in range(6)]+['phares','contour','ambiance']
T=dict(phares=(1,.93,.88),contour=(.72,.84,1),ambiance=(1,.93,.84)); lum=lambda a:np.maximum(a[...,:3],0)@np.array([.2126,.7152,.0722],np.float32)
def enc(a,f,q): Image.fromarray((np.cbrt(np.clip(a/MAX,0,1))*255+.5).astype(np.uint8)).save(f,quality=q,method=6)
def cadre(d,v): m,n=(.085,.11) if v=='large' else (.10,.075); x=[p[0] for p in d['bosses']]; y=[p[1] for p in d['bosses']]; return [max(0,min(x)-m),max(0,min(y)-n),min(1,max(x)+m),min(1,max(y)+n)]
R=json.load(open(S+'/neon.json')) if os.path.exists(S+'/neon.json') else {}
for v,zone in(('large',(.08,.42,.86,.90)),('haut',(.05,.46,1,.76))):
    if not os.path.exists(f'{D}/{v}/ambiance.exr'): continue
    d=json.load(open(f'{D}/{v}.json')); os.makedirs(f'{S}/{v}',exist_ok=True); tot=0; som=None; E=[]
    for i,g in enumerate(G):
        a=lire(f'{D}/{v}/{g}.exr'); l=lum(a); h,w=l.shape; enc(l,f'{S}/{v}/{i:02d}.webp',86 if v=='large' else 82)
        t=np.array(T.get(g,(1,.985,.95)),np.float32); som=(0 if som is None else som)+l[...,None]*t*(.34 if g[0] in'hm' else 1)
        x0,y0,x1,y1=[int(q*s) for q,s in zip(zone,(w,h,w,h))]; k=np.sqrt(np.minimum(l[y0:y1,x0:x1],2)); k=np.where(k>np.percentile(k,97),k,0); Y,X=np.mgrid[y0:y1,x0:x1]; s=k.sum()+1e-6
        E.append([round(float((X*k).sum()/s/w),4),round(float((Y*k).sum()/s/h),4),round(float(s/k.size),4)]); tot+=os.path.getsize(f'{S}/{v}/{i:02d}.webp')
        if os.path.exists(f'{D}/{v}-b/ambiance.exr'):
            os.makedirs(f'{S}/{v}-b',exist_ok=True); b=lum(lire(f'{D}/{v}-b/{g}.exr')); enc(b,f'{S}/{v}-b/{i:02d}.webp',88); tot+=os.path.getsize(f'{S}/{v}-b/{i:02d}.webp'); R.setdefault(v,{})['bw'],R[v]['bh']=b.shape[1],b.shape[0]
    c=1-np.exp(-som*1.15); Image.fromarray((np.clip(c,0,1)**(1/2.2)*255).astype(np.uint8)).resize((w*3//4,h*3//4),Image.LANCZOS).save(f'{S}/{v}.webp',quality=72,method=6)
    R.setdefault(v,{}).update(w=w,h=h,hex=d['hex'],bosses=d['bosses'],e=E,cadre=cadre(d,v)); print(v,w,h,round(tot/1024),'Ko')
R['teintes']=[T.get(g,(1,.985,.95)) for g in G]; json.dump(R,open(S+'/neon.json','w'),separators=(',',':'))
import base64  # tout dans un seul fichier par vue : l = voiture entière, b = zones avec bosses
for v in ('large','haut'):
    d=lambda q:[base64.b64encode(open(f'{sys.argv[2]}/{q}/{i:02d}.webp','rb').read()).decode() for i in range(27)]
    if os.path.isdir(f'{sys.argv[2]}/{v}'): json.dump(dict(l=d(v),b=d(v+'-b')),open(f'{sys.argv[2]}/{v}.json','w'),separators=(',',':'))
