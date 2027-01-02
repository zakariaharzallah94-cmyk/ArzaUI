# contours de la monture (cm) : python3 lunettes-pieces.py -> /home/user/pub3d/dix/lunettes.json
import json, numpy as np
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
t = np.linspace(0, 2 * np.pi, 240, endpoint=False); n = 2.35; c, s = np.cos(t), np.sin(t); x = 2.38 * np.sign(c) * np.abs(c) ** (2 / n); z = 2.10 * np.sign(s) * np.abs(s) ** (2 / n); x = x * (1 + .055 * z); z = np.where(z > 0, z * .96, z)
V = Polygon(np.stack([x, z], 1)); V = V.buffer(.2).buffer(-.2); D = 3.42
from shapely import affinity as A
d = A.translate(V, D, 0); g = A.scale(d, -1, 1, origin=(0, 0)); f = unary_union([d.buffer(.40), A.translate(d, 0, .07).buffer(.40), g.buffer(.40), A.translate(g, 0, .07).buffer(.40), box(-1.4, .28, 1.4, 1.22), box(5.0, .72, 6.62, 1.66), box(-6.62, .72, -5.0, 1.66)]); f = f.buffer(.42).buffer(-.42).buffer(-.16).buffer(.16)
P = lambda q, pas=.06: [[round(a, 4), round(b, 4)] for a, b in (lambda r: [r.interpolate(i * pas).coords[0] for i in range(int(r.length / pas))])(q)]
pl = box(-8.6, -3.9, 8.6, 3.9).buffer(.12); o = dict(f=P(f.exterior), v=P(d.exterior, .05), plaque=P(pl.exterior, .2), trou=P(Polygon(f.exterior).buffer(.045).exterior), bouchon=P(d.buffer(-.045).exterior), D=D); json.dump(o, open('/home/user/pub3d/dix/lunettes.json', 'w')); print(f.bounds, len(f.interiors), len(o['f']))
