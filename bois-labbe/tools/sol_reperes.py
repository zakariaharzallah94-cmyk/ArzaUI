"""Marquages au sol, bordures arasées, plaques -> public/assets/data/sol-reperes.json"""
import sys, json, numpy as np
from shapely.geometry import LineString
sys.path.insert(0,__file__.rsplit('/',1)[0]); import sol_trace as T, pickle
C=pickle.load(open('sol/chaussee.pkl','rb')); osm=json.load(open('osm_local.json')); r=lambda p:[round(float(v),2) for v in p]; rng=np.random.default_rng(3)
Z=[[*r(a),*r(b),l] for a,b,l in T.ZEBRES]; D=[]; K=[[33.2,60.4,0],[44.5,78,0],[39.5,63.6,1],[29.4,67.2,1],[48,64,0],[104,12,1],[20,-101,0],[56,-176,0],[-64,-190,1]]
for o in osm:
    t=o['t']; l=o.get('l')
    if not l: continue
    L=LineString(l)
    if t.get('footway')=='crossing' and not L.intersects(T.HERO):
        i=L.intersection(C.buffer(.3)); i=max(i.geoms,key=lambda g:g.length) if hasattr(i,'geoms') and len(i.geoms) else i
        if i.geom_type=='LineString' and 3<i.length<18: Z.append([*r(i.coords[0]),*r(i.coords[-1]),2.8])
    if t.get('highway') in('secondary','tertiary') and t.get('oneway')!='yes' and t.get('junction') is None:
        for s in np.arange(4,L.length-4,9):
            a,b=L.interpolate(s),L.interpolate(s+3); D.append([*r(a.coords[0]),*r(b.coords[0])])
    if t.get('highway') in('secondary','tertiary','residential','service'):
        for s in np.arange(rng.uniform(5,30),L.length,38): p=L.interpolate(s); K.append([round(p.x+rng.uniform(-1.2,1.2),2),round(p.y+rng.uniform(-1.2,1.2),2),int(rng.random()<.25)])
D=[d for d in D if not any(LineString([z[:2],z[2:4]]).distance(LineString([d[:2],d[2:]]))<4 for z in Z)]
P=[[*a,*b,(q or (-4.6 if a==(-138.4,-206.6) else 4.6)),w,s] for a,b,q,w,s in T.PLACES]
json.dump(dict(zebres=Z,tirets=D,places=P,plaques=K,arases=T.ARASES,dalles=T.DALLES_BORD),open('/home/user/ArzaUI/bois-labbe/public/assets/data/sol-reperes.json','w'),separators=(',',':')); print(len(Z),len(D),len(P),len(K))
