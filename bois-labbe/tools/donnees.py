import json, sys, requests, numpy as np, cv2, tifffile, io
from pyproj import Transformer
from concurrent.futures import ThreadPoolExecutor
T = Transformer.from_crs(4326, 2154, always_xy=True); cx, cy = T.transform(2.5519057, 48.8047831)
cx, cy = round(cx), round(cy); R = float(sys.argv[1]) if len(sys.argv) > 1 else 700
S = requests.Session(); S.headers['User-Agent'] = 'carte-3d/1.0'
B = (cx - R, cy - R, cx + R, cy + R); print('centre', cx, cy, 'emprise', B)
def wms(couche, px, fmt, nom, base='https://data.geopf.fr/wms-r/wms'):
    r = S.get(base, params=dict(SERVICE='WMS', VERSION='1.3.0', REQUEST='GetMap', LAYERS=couche, STYLES='', CRS='EPSG:2154', BBOX=','.join(map(str, B)), WIDTH=px, HEIGHT=px, FORMAT=fmt), timeout=90)
    open(nom, 'wb').write(r.content); print(couche[:40], r.status_code, r.headers.get('content-type'), len(r.content))
def wfs(couche, nom):
    F, i = [], 0
    while True:
        r = S.get('https://data.geopf.fr/wfs/ows', params=dict(SERVICE='WFS', VERSION='2.0.0', REQUEST='GetFeature', TYPENAMES=couche, OUTPUTFORMAT='application/json', SRSNAME='EPSG:2154', BBOX=','.join(map(str, B)) + ',EPSG:2154', COUNT=1000, STARTINDEX=i), timeout=90)
        f = r.json()['features'] if r.ok else []; F += f; i += 1000
        if len(f) < 1000: break
    json.dump(F, open(nom, 'w')); print(couche, r.status_code, len(F))
n = int(2 * R)
J = [lambda: wms('HR.ORTHOIMAGERY.ORTHOPHOTOS', 1400, 'image/jpeg', 'ortho_apercu.jpg'),
     lambda: wms('IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93', n, 'image/geotiff', 'mnt.tif'),
     lambda: wms('IGNF_LIDAR-HD_MNS_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93', 2 * n, 'image/geotiff', 'mns.tif'),
     lambda: wfs('BDTOPO_V3:batiment', 'batiments.json'), lambda: wfs('BDTOPO_V3:troncon_de_route', 'routes.json'),
     lambda: wfs('BDTOPO_V3:terrain_de_sport', 'sport.json'), lambda: wfs('BDTOPO_V3:zone_d_activite_ou_d_interet', 'interet.json')]
with ThreadPoolExecutor(4) as e: list(e.map(lambda f: f(), J))
json.dump(dict(cx=cx, cy=cy, R=R), open('centre.json', 'w'))
