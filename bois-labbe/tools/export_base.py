import json, numpy as np, tifffile, cv2, collections, xml.etree.ElementTree as ET, math
from scipy import ndimage as nd
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union
from pyproj import Transformer
O='/home/user/ArzaUI/bois-labbe/public/assets/data/'
C=json.load(open('centre.json')); cx,cy,R=C['cx'],C['cy'],C['R']; T=Transformer.from_crs(4326,2154,always_xy=True)
L=lambda p:(round(p[0]-cx,2),round(cy-p[1],2))
mnt=tifffile.imread('mnt.tif'); mns=tifffile.imread('mns.tif'); N=mnt.shape[0]
def alt(x,z): return float(nd.map_coordinates(mnt,[[z+R-.5],[x+R-.5]],order=1,mode='nearest')[0])
z0=float(np.floor(mnt.min()))
g=np.arange(0,2*R+1,2); G=nd.map_coordinates(mnt,np.meshgrid(g-.5,g-.5,indexing='ij'),order=1,mode='nearest')
np.round((G-z0)*100).astype('<i2').tofile(O+'terrain.bin'); json.dump(dict(n=len(g),pas=2,x0=-R,z0=-R,unite=.01,altitude_base=z0),open(O+'terrain.json','w'))
mnt2=cv2.resize(mnt,(2*N,2*N),interpolation=cv2.INTER_LINEAR); mnh=mns-mnt2
np.save('mnh.npy',mnh.astype(np.float32))
px=lambda P:np.round((np.asarray(P)+R)*2-.5).astype(np.int32)
# OSM
root=ET.parse('osm.xml').getroot(); nd_={n.get('id'):L(T.transform(float(n.get('lon')),float(n.get('lat')))) for n in root.iter('node')}
tags=lambda e:{t.get('k'):t.get('v') for t in e.findall('tag')}
osm=[]
for n in root.iter('node'):
    t=tags(n)
    if t: osm.append(dict(p=nd_[n.get('id')],t=t))
ways={}
for w in root.iter('way'):
    pts=[nd_[r.get('ref')] for r in w.findall('nd') if r.get('ref') in nd_]; ways[w.get('id')]=pts; t=tags(w)
    if t and len(pts)>1: osm.append(dict(l=pts,t=t))
json.dump(osm,open('osm_local.json','w'))
cles=('highway','amenity','shop','barrier','leisure','landuse','natural','public_transport','building:levels','building:colour','entrance','surface')
cnt=collections.Counter(f'{k}={o["t"][k]}' for o in osm for k in cles if k in o['t']); print('OSM',len(osm),cnt.most_common(70))
# bâtiments
bat=[]; masque=np.zeros(mnh.shape,np.uint8); obat=[(Polygon(o['l']),o['t']) for o in osm if 'building' in o['t'] and 'l' in o and len(o['l'])>3]
for f in json.load(open('batiments.json')):
    p=f['properties']
    for poly in f['geometry']['coordinates']:
        P=Polygon([L(q) for q in poly[0]],[[L(q) for q in h] for h in poly[1:]]).buffer(0).simplify(.2)
        if P.is_empty or P.geom_type!='Polygon' or P.area<6: continue
        m=np.zeros(mnh.shape,np.uint8); x0,y0,x1,y1=[int(v) for v in ((np.array(P.bounds)+R)*2)]; x0=max(x0-2,0); y0=max(y0-2,0); s=(slice(y0,min(y1+3,2*N)),slice(x0,min(x1+3,2*N)))
        if s[0].stop<=s[0].start or s[1].stop<=s[1].start: continue
        loc=np.zeros((s[0].stop-s[0].start,s[1].stop-s[1].start),np.uint8); e=P.buffer(-1); e=e if not e.is_empty else P
        for q in (e.geoms if e.geom_type=='MultiPolygon' else [e]): cv2.fillPoly(loc,[px(q.exterior.coords)-[x0,y0]],1)
        v=mnh[s][loc>0]
        if not len(v): continue
        h=float(np.percentile(v,60)); hmax=float(np.percentile(v,97))
        full=np.zeros_like(loc); cv2.fillPoly(full,[px(P.exterior.coords)-[x0,y0]],1); masque[s]|=full
        if h<1.8: continue
        P2=P if P.exterior.is_ccw else Polygon(P.exterior.coords[::-1],[i.coords for i in P.interiors])
        r=P.minimum_rotated_rectangle; c=np.array(r.exterior.coords); a,b=np.linalg.norm(c[1]-c[0]),np.linalg.norm(c[2]-c[1]); lg,la=max(a,b),min(a,b)
        o=next((t for q,t in obat if q.contains(P.representative_point())),{})
        base=min(alt(*q) for q in P.exterior.coords)-z0
        u=p.get('usage_1') or ''
        cat='tour' if h>26 and lg<40 else 'barre' if h>11 and lg>32 else 'collectif' if h>9.5 else 'grand' if P.area>450 else 'annexe' if (h<3.2 or P.area<35) else 'maison' if P.area<260 else 'bas'
        bat.append(dict(id=p['cleabs'][-9:],r=[[round(x,2),round(y,2)] for x,y in list(P2.exterior.coords)[:-1]],t=[[[round(x,2),round(y,2)] for x,y in list(i.coords)[:-1]] for i in P2.interiors],h=round(h,1),hmax=round(hmax,1),y=round(base,2),cat=cat,usage=u,nature=p.get('nature'),etages=p.get('nombre_d_etages'),surf=round(P.area),lg=round(lg,1),la=round(la,1),nom=o.get('name'),niv=o.get('building:levels')))
json.dump(bat,open(O+'batiments.json','w'),ensure_ascii=False,separators=(',',':')); print('bâtiments',len(bat),collections.Counter(b['cat'] for b in bat)); print(sorted([(b['h'],b['hmax'],b['cat'],b['surf'],b['nom']) for b in bat],key=lambda b:-b[0])[:20])
np.save('masque_bat.npy',masque)
# routes
rt=[]
for f in json.load(open('routes.json')):
    p=f['properties']; g_=f['geometry']['coordinates']; g_=g_ if f['geometry']['type']=='LineString' else g_[0]
    rt.append(dict(l=[L(q) for q in g_],w=p.get('largeur_de_chaussee'),nature=p.get('nature'),nom=p.get('nom_voie_ban_gauche') or p.get('nom_collaboratif_gauche'),sens=p.get('sens_de_circulation'),imp=p.get('importance')))
json.dump(rt,open(O+'routes.json','w'),ensure_ascii=False,separators=(',',':')); print('routes',len(rt),collections.Counter((r['nature'],r['w']) for r in rt).most_common(12))
# arbres
d=nd.binary_dilation(masque>0,iterations=3); H=np.where(d,0,mnh); H=nd.gaussian_filter(np.clip(H,0,40),1.2)
mx=(H==nd.maximum_filter(H,size=9))&(H>3.2); ys,xs=np.nonzero(mx); ar=[]
for y,x in zip(ys,xs):
    h=float(H[y,x]); r=1
    while r<18 and np.mean([H[min(max(int(y+r*math.sin(a)),0),2*N-1),min(max(int(x+r*math.cos(a)),0),2*N-1)] for a in np.linspace(0,6.28,9)[:-1]])>h*.45: r+=1
    ar.append((round((x+.5)/2-R,1),round((y+.5)/2-R,1),round(h,1),round(max(r/2,.8),1)))
json.dump(ar,open('arbres_brut.json','w')); print('arbres',len(ar),np.percentile([a[2] for a in ar],[10,50,90,99]).round(1))
