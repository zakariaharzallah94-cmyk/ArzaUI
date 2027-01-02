"""jeu-lieux.py : contours des lieux nommés -> public/assets/data/interface-lieux.json
Lancer avec /home/user/pub3d/boislabbe/venv/bin/python (données OSM, ODbL)."""
import json, pathlib
from shapely.geometry import Polygon, LineString
from shapely.ops import unary_union
R = pathlib.Path(__file__).resolve().parent.parent
osm = json.load(open('/home/user/pub3d/boislabbe/osm_local.json'))
bats = json.load(open(R / 'public/assets/data/batiments.json'))
routes = json.load(open(R / 'public/assets/data/routes.json'))
def osm_poly(nom, **t):
    return unary_union([Polygon(e['l']).buffer(0) for e in osm if len(e.get('l') or []) > 3 and e['t'].get('name') == nom and all(e['t'].get(k) == v for k, v in t.items())])
def bat(nom): return unary_union([Polygon(b['r']).buffer(.1) for b in bats if b['nom'] == nom])
L = []
def lieu(nom, g, rang):
    g = g.simplify(1.2)
    for p in (g.geoms if g.geom_type == 'MultiPolygon' else [g]):
        L.append({'nom': nom, 'rang': rang, 'p': [[round(x, 1), round(z, 1)] for x, z in list(p.exterior.coords)[:-1]]})
lieu('Tour Rodin', bat('Tour Rodin').buffer(9), 0)
lieu('Église Jean-XXIII', bat('Église Jean-XXIII').buffer(13), 0)
lieu('Maison pour tous', bat('Maison pour tous Joséphine Baker').buffer(7), 0)
lieu('Mail Rodin', unary_union([LineString(r['l']).buffer(5) for r in routes if r['nom'] == 'Mail Rodin' and len(r['l']) > 1]).buffer(3).buffer(-3), 1)
lieu('Place Rodin', osm_poly('Place Rodin', leisure='park').buffer(9), 2)
lieu('Centre commercial', Polygon([[-58, -112], [-12, -108], [52, -32], [72, -14], [32, 22], [-12, 2], [-84, -78]]), 2)
lieu('Square Rodin', osm_poly('Square Rodin', leisure='park'), 3)
lieu("Colline du Bois-l’Abbé", osm_poly("Colline du Bois l'Abbé", leisure='park').buffer(2), 3)
for n in ('Square Rameau', 'Square Ronsard'): lieu(n, osm_poly(n, leisure='garden'), 3)
lieu('Square Carpeaux', osm_poly('Square Carpeaux', leisure='park'), 3)
o = R / 'public/assets/data/interface-lieux.json'; o.write_text(json.dumps(L, ensure_ascii=False, separators=(',', ':')))
for l in L: print(l['nom'], l['rang'], len(l['p']), round(Polygon(l['p']).area), [round(v) for v in Polygon(l['p']).bounds])
print(o.stat().st_size)
