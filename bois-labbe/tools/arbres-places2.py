# Étape 2 : tri, espèce, teinte d'octobre et taille de chaque arbre → public/assets/data/arbres-places.bin (12 octets par arbre)
# i2 x×20, i2 z×20, u1 h×6, u1 r×16, u1 modèle, u1 rotation, u1×3 teinte (racine carrée du linéaire), u1 0
import json, numpy as np, os, colorsys, math, struct
from scipy.spatial import cKDTree
from scipy import ndimage as nd
import cv2
B='/home/user/pub3d/boislabbe/'; I=os.path.dirname(os.path.abspath(__file__))+'/..'; O=I+'/raw/arbres/'; D=I+'/public/assets/data/'; g=np.random.default_rng(3)
A=dict(np.load(O+'arbres.npz')); C={int(k):v for k,v in json.load(open(O+'couleurs.json')).items()}; Z=np.fromfile(D+'zones.bin',np.uint8).reshape(1400,1400); bat=np.load(B+'masque_bat.npy')>0; dbat=nd.distance_transform_edt(~bat)*.5
dm=nd.distance_transform_edt(np.isin(Z,(1,7)),return_indices=True)[1]
zo=lambda x,z:Z[min(max(int(z+700),0),1399),min(max(int(x+700),0),1399)]; db=lambda x,z:dbat[min(max(int((z+700)*2),0),2799),min(max(int((x+700)*2),0),2799)]
NOMS=['erable0','erable1','erable2','erable3','liquid0','liquid1','platane0','platane1','platane2','peuplier0','peuplier1','feuillu0','feuillu1','feuillu2','cedre0','cedre1','cedre2','pin0','pin1','sapin0','sapin1','aligne0','aligne1','buisson','vieux0','vieux1','vieux2','sacre']; K={n:i for i,n in enumerate(NOMS)}
PAL=[(-15,(.27,.022,.05)),(2,(.42,.035,.03)),(14,(.52,.10,.025)),(27,(.56,.21,.03)),(40,(.55,.33,.045)),(52,(.38,.33,.055)),(70,(.22,.25,.06)),(110,(.13,.18,.06))]
def teinte(h):
    h=h-360 if h>200 else h; h=min(max(h,-15),110); return np.array([np.interp(h,[p[0] for p in PAL],[p[1][k] for p in PAL]) for k in range(3)])
n=len(A['x']); lum=(A['b']+A['g']+A['rv'])/3; bn=(A['b']-A['g'])/lum; T=[]; jet=dict(petit=0,bat=0,route=0,vue=0)
hue={}
for i,v in C.items():
    v=np.array([q[:12] for q in v]); w=1/(4+v[:,0])*np.minimum(v[:,2],400); c=(v[:,3:6]*w[:,None]).sum(0)/w.sum(); f=(v[:,7:12]*w[:,None]).sum(0)/w.sum(); h,l,s=colorsys.rgb_to_hls(*(c[::-1]/255)); hue[i]=(h*360,s,l,f,len(v))
dep,pnj,tour=np.array([34,73.]),np.array([27.4,63.6]),np.array([-99,-126.]); L=[]
for i in range(n):
    x,z,h,r=A['x'][i],A['z'][i],float(A['h'][i]),float(A['r'][i])
    if not np.isfinite(x) or A['aire'][i]<1.2 or h<2.4 or abs(x)>690 or abs(z)>690: jet['petit']+=1; continue
    x,z=(x+A['px'][i])/2,(z+A['pz'][i])/2; d=db(x,z)
    if d<.6 or (d<2.5 and r<1.4 and h>7) or (r<1.0 and h>11): jet['bat']+=1; continue
    if zo(x,z) in(1,7):
        jz,jx=dm[:,int(z+700),int(x+700)]; e=math.hypot(jx+.5-700-x,jz+.5-700-z)
        if e>min(max(r*.8,1.5),4.5): jet['route']+=1; continue
        k=(e+.35)/max(e,.1); x,z=x+(jx+.5-700-x)*k,z+(jz+.5-700-z)*k
    H=hue.get(i); ph=H and H[4]>=2 and H[1]>.10
    con=bn[i]>-.05 and A['ndvi'][i]<.19 and lum[i]>58
    if ph:
        chaud=H[3][0]+H[3][1]+H[3][2]
        if chaud>.30: con=False
        elif H[1]<.14 and chaud<.12 and bn[i]>-.09 and lum[i]>50: con=True
    if H and H[4]>=2 and h>6 and H[3][0]+H[3][1]+H[3][2]<.05 and H[1]<.17 and A['ndvi'][i]<.23: con=True # gris-vert sombre en octobre
    if h<3.3 and con: con=False
    L.append([x,z,h,r,con,bn[i],i])
P=np.array([l[:2] for l in L]); sur=[k for k,l in enumerate(L) if l[4] and l[2]>9 and l[6] in hue]; tc=cKDTree(P[sur])
for l in L: # voisins sans photo d'un groupe de conifères
    if not l[4] and l[2]>11 and l[6] not in hue and l[5]>-.10 and A['ndvi'][l[6]]<.20 and len(tc.query_ball_point(l[:2],17))>=2: l[4]=True
feu=[k for k,l in enumerate(L) if not l[4] and l[6] in hue and hue[l[6]][4]>=2 and hue[l[6]][1]>.12]; t=cKDTree(P[feu]); S=[]
for k,(x,z,h,r,con,b,i) in enumerate(L):
    al=.5+.5*g.random()
    if con:
        r=min(max(r,h*(.20 if h>10 else .17)),h*.42)
        if h<9.5 and r<2.7: m='sapin0' if h<7.5 or g.random()<.5 else 'sapin1'
        elif b<-.055 and h>11 and r/h<.31: m='pin0' if r/h>.24 else 'pin1'
        else: m='cedre2' if r/h<.26 else 'cedre1' if g.random()<.45 else 'cedre0'
        c=np.array((.085,.155,.125) if m[0]=='c' else (.095,.150,.075) if m[0]=='p' else (.075,.14,.10))*(.8+.5*g.random())
    else:
        r=min(max(r,h*.19),max(h*.5,1.2)); q=hue.get(i); rue=min(zo(x+a,z+e) in(1,2,3) and 1 or 9 for a in(-2.5,0,2.5) for e in(-2.5,0,2.5))==1
        if q and q[4]>=2 and q[1]>.12: H=q[0]
        else:
            d,j=t.query([x,z],k=4); j=[feu[jj] for dd,jj in zip(d,j) if dd<26 and abs(L[feu[jj]][2]-h)<.35*h]
            H=hue[L[j[0]][6]][0]+g.normal(0,6) if j else float(g.choice([75,60,48,40,24,6],p=[.26,.27,.21,.14,.08,.04]))+g.normal(0,5)
        hs=H-360 if H>200 else H
        if h<3.4: m='buisson'
        elif h>=14.5: m='peuplier'+str(int(g.random()<.5)) if r/h<.215 else ('platane1' if r/h<.32 else 'platane0' if h>17 else 'platane2')
        elif h<10.5 and r<1.75 and rue: m='aligne'+str(int(h>8)) if g.random()<.6 or hs>45 else 'erable3'
        elif hs<30: m=('liquid0' if h<11 else 'liquid1') if h>7.5 and r/h<.30 else 'erable2' if r/h>.36 else 'erable1' if r/h<.31 and g.random()<.6 else 'erable0' if h>6 else 'erable3'
        else: m='feuillu1' if h>12.5 else 'feuillu0' if h>9 else 'feuillu2'
        c=teinte(H+g.normal(0,3))*(.82+.36*g.random())
    S.append([x,z,h,r,K[m],c])
# points de vue dégagés
v=tour-dep; lv=np.linalg.norm(v); v/=lv; R=[]
for s in S:
    p=np.array(s[:2]); a=(p-dep)@v; e=abs((p-dep)[0]*v[1]-(p-dep)[1]*v[0])
    if np.linalg.norm(p-dep)<2.5 or np.linalg.norm(p-pnj)<2.5 or (0<a<70 and e<max(s[3]*.7,1.2) and s[2]>a*.10+1.2 and s[2]<14): jet['vue']+=1; print('dégagé',np.round(s[:4],1),NOMS[s[4]]); continue
    R.append(s)
S=R; osm=[o for o in json.load(open(B+'osm_local.json')) if o['t'].get('natural')=='tree' and 'p' in o]; t=cKDTree([s[:2] for s in S]); aj=0
for o in osm:
    x,z=o['p']
    if t.query([x,z])[0]>3.2 and db(x,z)>1.5 and zo(x,z) not in(1,7) and math.hypot(x-34,z-73)>3: S.append([x,z,6.5+g.random()*1.5,1.7,K['aligne0'],teinte(float(g.choice([5,25,45])))]); aj+=1
# arbres fantastiques : plus grands vides des parcs
osmp={o['t'].get('name'):o['l'] for o in json.load(open(B+'osm_local.json')) if o['t'].get('leisure')=='park' and 'l' in o}
def vides(nom,nb,mini,ecart,arbres=1.):
    m=np.zeros((1400,1400),np.uint8); cv2.fillPoly(m,[np.round(np.array(osmp[nom])+700).astype(np.int32)],1); l=(m>0)&np.isin(Z,(0,5,4) if nom=='Place Rodin' else (0,5)); 
    for s in S: cv2.circle(q:=l.view(np.uint8),(int(s[0]+700),int(s[1]+700)),int(s[3]*arbres+1),0,-1)
    d=nd.distance_transform_edt(np.pad(l,1))[1:-1,1:-1]; d=np.minimum(d,(dbat[::2,::2]-2)); out=[]
    for _ in range(nb):
        j=np.unravel_index(d.argmax(),d.shape)
        if d[j]<mini: break
        out.append((j[1]+.5-700,j[0]+.5-700,float(d[j]))); yy,xx=np.ogrid[:1400,:1400]; d[(yy-j[0])**2+(xx-j[1])**2<ecart**2]=0
    return out
print('parcs',{k:(np.round(np.mean(v,0)).tolist(),len(v)) for k,v in osmp.items()}); sa=vides('Place Rodin',3,1,12); co=vides("Colline du Bois l'Abbé",5,3,26); sq=vides('Square Rodin',4,3,24); print('sacré',np.round(sa,1),'colline',np.round(co,1),'square',np.round(sq,1))
for k,(x,z,d) in enumerate(co+sq): S.append([x,z,[11,9.5,13][k%3]*(.9+.25*g.random()),[5.2,5.8,4.8][k%3],K['vieux%d'%(k%3)],np.array((.30,.02,.025))])
x,z,d=sa[0]; S.append([x,z,15.5,8.6,K['sacre'],np.array((.46,.030,.026))])
cnt=np.bincount([s[4] for s in S],minlength=len(NOMS)); print(len(S),'arbres ; écartés',jet,'ajoutés OSM',aj); print(dict(zip(NOMS,cnt.tolist()))); print('rouges <200 m du départ',sum(1 for s in S if s[4]<6 and math.hypot(s[0]-34,s[1]-73)<200))
S.sort(key=lambda s:(s[4]<24,)); b=b''.join(struct.pack('<hhBBBBBBBB',round(s[0]*20),round(s[1]*20),min(round(s[2]*6),255),min(round(s[3]*16),255),s[4],int(g.integers(256)),*[int(np.clip(math.sqrt(max(v,0))*255,0,255)) for v in s[5]],0) for s in S); open(D+'arbres-places.bin','wb').write(b); print(len(b))
if os.environ.get('VOIR'):
    x0,z0=map(float,os.environ['VOIR'].split(','))
    for l in sorted(L,key=lambda l:math.hypot(l[0]-x0,l[1]-z0))[:26]: i=l[6]; q=hue.get(i); print(np.round(l[:4],1),'con' if l[4] else 'feu','bn %.3f ndvi %.2f lum %.0f'%(bn[i],A['ndvi'][i],lum[i]),q and (round(q[0]),round(q[1],2),np.round(q[3],2).tolist(),q[4]))
