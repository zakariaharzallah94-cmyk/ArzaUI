# Atelier commun des films 3D au défilement. En tête de chaque film : exec(open('<…>/atelier.py').read())
# blender -b --factory-startup -P films/<nom>.py -- --fmt haut|large --images 0-160:2 [--l 810] [--ech 14] --sortie <dossier> [--voir <photo>]
import bpy, bmesh, sys, os, math, json, time, urllib.request
import numpy as np
from mathutils import Vector, Matrix, Euler, Quaternion
A = sys.argv[sys.argv.index('--') + 1:]; K = {A[i][2:]: A[i + 1] for i in range(0, len(A), 2)}
FMT = K.get('fmt', 'haut'); HAUT = FMT == 'haut'; L = int(K.get('l', 810 if HAUT else 1440)); ECH = int(K.get('ech', 14)); OUT = K['sortie']; VOIR = K.get('voir'); PI = math.pi
os.makedirs(OUT, exist_ok=True); PH = '/home/user/pub3d/dix/ph'; os.makedirs(PH, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; rnd = np.random.default_rng(7)
def ss(a, b, x): u = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); r = u * u * (3 - 2 * u); return float(r) if r.ndim == 0 else r
def lin(a, b, x): return float(np.clip((x - a) / (b - a), 0, 1))
def mel(a, b, u): return a + (b - a) * u
def sortie(u): return 1 - (1 - min(1, max(0, u))) ** 3
# ---------- matières ----------
def entree(b, k, v):
    s = b.inputs[k.replace('_', ' ')]; s.default_value = (*v, 1) if isinstance(v, tuple) and len(v) == 3 and s.type == 'RGBA' else v
def mat(nom, base=(.8, .8, .8), ru=.5, **p):
    m = bpy.data.materials.new(nom); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; entree(b, 'Base Color', base); entree(b, 'Roughness', ru)
    for k, v in p.items(): entree(b, k, v)
    return m
def nl(m): return m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']
def coord(N, k='Object'): return N.new('ShaderNodeTexCoord').outputs[k]
def attr(N, nom='sw', k='Vector'): n = N.new('ShaderNodeAttribute'); n.attribute_name = nom; return n.outputs[k]
def alea(N): return N.new('ShaderNodeObjectInfo').outputs['Random']
def vmul(N, Lk, v, s): n = N.new('ShaderNodeVectorMath'); n.operation = 'MULTIPLY'; Lk.new(v, n.inputs[0]); n.inputs[1].default_value = s if isinstance(s, tuple) else (s, s, s); return n.outputs[0]
def vadd(N, Lk, v, x):
    n = N.new('ShaderNodeVectorMath'); n.operation = 'ADD'; Lk.new(v, n.inputs[0]); Lk.new(x, n.inputs[1]); return n.outputs[0]
def bruit(N, Lk, v, ech, det=6, ru=.55, dist=0.):
    n = N.new('ShaderNodeTexNoise'); Lk.new(v, n.inputs['Vector']); n.inputs['Scale'].default_value = ech; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = ru; n.inputs['Distortion'].default_value = dist; return n.outputs[0]
def voro(N, Lk, v, ech, feat='F1', k='Distance', al=1.):
    n = N.new('ShaderNodeTexVoronoi'); n.feature = feat; Lk.new(v, n.inputs['Vector']); n.inputs['Scale'].default_value = ech; n.inputs['Randomness'].default_value = al; return n.outputs[k]
def rampe(N, Lk, x, pts):
    n = N.new('ShaderNodeValToRGB'); Lk.new(x, n.inputs[0]); e = n.color_ramp.elements
    while len(e) < len(pts): e.new(.5)
    for q, (p, c) in zip(e, pts): q.position = p; q.color = (*(c if isinstance(c, tuple) else (c, c, c)), 1)
    return n.outputs[0]
def ma(N, Lk, op, a, b=None, borne=False):
    n = N.new('ShaderNodeMath'); n.operation = op; n.use_clamp = borne
    for i, x in enumerate((a, b)):
        if x is None: continue
        if isinstance(x, (int, float)): n.inputs[i].default_value = x
        else: Lk.new(x, n.inputs[i])
    return n.outputs[0]
def plage(N, Lk, x, a, b, c=0., d=1., lisse=True):
    n = N.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP' if lisse else 'LINEAR'; Lk.new(x, n.inputs[0])
    for i, v in enumerate((a, b, c, d)): n.inputs[i + 1].default_value = v
    return n.outputs[0]
def melange(N, Lk, f, a, b, mode='MIX'):
    n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode
    for i, x in ((0, f), (6, a), (7, b)):
        if hasattr(x, 'links') and not isinstance(x, tuple): Lk.new(x, n.inputs[i])
        else: n.inputs[i].default_value = (*x, 1) if isinstance(x, tuple) else x
    return n.outputs[2]
def relief(N, Lk, b, h, force, dist=.02, suite=None, ou='Normal'):
    n = N.new('ShaderNodeBump'); n.inputs['Strength'].default_value = force; n.inputs['Distance'].default_value = dist; Lk.new(h, n.inputs['Height'])
    if suite: Lk.new(suite, n.inputs['Normal'])
    Lk.new(n.outputs[0], b.inputs[ou]); return n.outputs[0]
def valeur(N, v=0.): n = N.new('ShaderNodeValue'); n.outputs[0].default_value = v; return n
def ph(nom, carte='Diffuse', res='2k'):  # texture Poly Haven (CC0), gardée sur le disque
    p = f'{PH}/{nom}_{carte}_{res}.jpg'
    if not os.path.exists(p):
        q = json.load(urllib.request.urlopen(urllib.request.Request(f'https://api.polyhaven.com/files/{nom}', headers={'User-Agent': 'atelier'})));
        c = next(k for k in q if k.lower() == carte.lower()); u = q[c][res]['jpg']['url']; open(p + f'.{os.getpid()}', 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'atelier'})).read()); os.replace(p + f'.{os.getpid()}', p)
    return p
def hdri(nom, res='2k'):
    p = f'{PH}/{nom}_{res}.hdr'
    if not os.path.exists(p): u = f'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/{res}/{nom}_{res}.hdr'; open(p + f'.{os.getpid()}', 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'atelier'})).read()); os.replace(p + f'.{os.getpid()}', p)
    return p
def image_(N, Lk, v, p, gris=False, boite=True, fondu=.25):
    n = N.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(p, check_existing=True); Lk.new(v, n.inputs[0])
    if gris: n.image.colorspace_settings.name = 'Non-Color'
    if boite: n.projection = 'BOX'; n.projection_blend = fondu
    return n.outputs[0]
def matiere(nom, tex, ech=1., bump=.4, dist=.01, ru=None, coo='Object', res='2k', teinte=None, val=1., sat=1., boite=True, hasard=0., **p):  # matière Poly Haven projetée
    m = mat(nom, **p); N, Lk, b = nl(m); v = vmul(N, Lk, coord(N, coo), ech)
    if hasard: q = N.new('ShaderNodeCombineXYZ'); a = alea(N); Lk.new(ma(N, Lk, 'MULTIPLY', a, 37.), q.inputs[0]); Lk.new(ma(N, Lk, 'MULTIPLY', a, 91.), q.inputs[1]); v = vadd(N, Lk, v, q.outputs[0])
    c = image_(N, Lk, v, ph(tex, 'Diffuse', res), boite=boite); h = N.new('ShaderNodeHueSaturation'); Lk.new(c, h.inputs['Color']); h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = val
    if hasard: Lk.new(plage(N, Lk, alea(N), 0, 1, val * (1 - hasard), val * (1 + hasard), False), h.inputs['Value'])
    c = h.outputs[0]
    if teinte: c = melange(N, Lk, 1., c, teinte, 'MULTIPLY')
    Lk.new(c, b.inputs['Base Color']); m['c'] = 1
    if bump: relief(N, Lk, b, image_(N, Lk, v, ph(tex, 'Displacement', res), True, boite=boite), bump, dist)
    if ru: Lk.new(plage(N, Lk, image_(N, Lk, v, ph(tex, 'Rough', res), True, boite=boite), 0, 1, *ru, False), b.inputs['Roughness'])
    return m
def lueur(nom, c, f): m = bpy.data.materials.new(nom); m.use_nodes = True; N = m.node_tree.nodes; N.remove(N['Principled BSDF']); e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (*c, 1); e.inputs[1].default_value = f; m.node_tree.links.new(e.outputs[0], N['Material Output'].inputs[0]); return m
# ---------- formes ----------
def objet(nom, V, F, m=None, sw=None, lisse=True, uv=None):
    me = bpy.data.meshes.new(nom); V = np.asarray(V, np.float32).reshape(-1, 3); F = np.asarray(F, np.int32); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())
    me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, F.shape[1])); me.polygons.foreach_set('loop_total', np.full(len(F), F.shape[1]))
    me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.full(len(F), lisse))
    if sw is not None: a = me.attributes.new('sw', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.asarray(sw, np.float32).ravel())
    if uv is not None: u = me.uv_layers.new(name='uv'); u.data.foreach_set('uv', np.asarray(uv, np.float32)[F.ravel()].ravel())
    if m: me.materials.append(m)
    o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); return o
def bouge(o, V): o.data.vertices.foreach_set('co', np.asarray(V, np.float32).ravel()); o.data.update()
def grille(ni, nj, ferme=True):
    i, j = np.meshgrid(np.arange(ni - 1), np.arange(nj if ferme else nj - 1), indexing='ij'); k = (j + 1) % nj
    return np.stack([i * nj + j, (i + 1) * nj + j, (i + 1) * nj + k, i * nj + k], -1).reshape(-1, 4)
def tour(profil, n=128):  # solide de révolution autour de z
    P = np.array(profil, float); t = np.arange(n) / n * 2 * PI; return np.stack([P[:, :1] * np.cos(t), P[:, :1] * np.sin(t), np.repeat(P[:, 1:], n, 1)], -1).reshape(-1, 3), grille(len(P), n)
def boite(nom, d, m, bev=.01, seg=2, pos=(0, 0, 0)):
    k = (nom, m.name if m else '', *[round(x, 4) for x in d]); me = boite.c.get(k)
    if not me:
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=d, verts=bm.verts)
        if bev: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bev, min(d) * .45), segments=seg, affect='EDGES', profile=.5)
        me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free(); me.materials.append(m); boite.c[k] = me; me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), False))
    o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); o.location = pos; return o
boite.c = {}
def sphere(nom, r, m, n=48, pos=(0, 0, 0)):
    a = np.linspace(0, PI, n // 2 + 1); V, F = tour([(max(1e-4, r * math.sin(t)), r * math.cos(t)) for t in a], n); o = objet(nom, V, F[:, ::-1], m); o.location = pos; return o
def cyl(nom, r, h, m, n=48, bev=0., pos=(0, 0, 0)):
    q = [(1e-4, h / 2)] + ([(r - bev, h / 2), (r - bev * .3, h / 2 - bev * .3), (r, h / 2 - bev)] if bev else [(r, h / 2)]) + ([(r, -h / 2 + bev), (r - bev * .3, -h / 2 + bev * .3), (r - bev, -h / 2)] if bev else [(r, -h / 2)]) + [(1e-4, -h / 2)]
    V, F = tour(q, n); o = objet(nom, V, F[:, ::-1], m, lisse=False); lisser(o, 40); o.location = pos; return o
def lisser(o, deg=35):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces: f.smooth = True
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(deg): e.smooth = False
    bm.to_mesh(o.data); bm.free(); return o
def repere_(P):  # repères sans torsion le long d'une ligne (n,3) -> tangentes, normales, binormales
    P = np.asarray(P, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12; n = np.cross(T[0], (0, 0, 1.)); n = n if np.linalg.norm(n) > 1e-3 else np.cross(T[0], (0, 1., 0)); n /= np.linalg.norm(n); Ns = [n]
    for i in range(1, len(P)): n = Ns[-1] - T[i] * np.dot(Ns[-1], T[i]); Ns.append(n / (np.linalg.norm(n) + 1e-12))
    Ns = np.array(Ns); return T, Ns, np.cross(T, Ns)
def ruban(P, sec, ech=None, rot=None, haut_=None):  # section (k,2) promenée le long de P ; ech (n,) ou (n,2), rot (n,)
    T, Nn, B = repere_(P); sec = np.asarray(sec, float); n = len(P)
    if haut_ is not None: B = np.asarray(haut_, float) * np.ones((n, 1)); Nn = np.cross(B, T); Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-12; B = np.cross(T, Nn)
    s = np.ones((n, 2)) if ech is None else np.asarray(ech, float).reshape(n, -1) * np.ones((1, 2)); a = np.zeros(n) if rot is None else np.asarray(rot, float)
    x = sec[None, :, 0] * s[:, :1]; y = sec[None, :, 1] * s[:, 1:]; c, d = np.cos(a)[:, None], np.sin(a)[:, None]; u, v = x * c - y * d, x * d + y * c
    return (np.asarray(P)[:, None] + Nn[:, None] * u[..., None] + B[:, None] * v[..., None]).reshape(-1, 3), grille(n, len(sec))
def rond(r, n=16): a = np.arange(n) / n * 2 * PI; return np.stack([r * np.cos(a), r * np.sin(a)], -1)
def copie(o, m=None): q = o.copy(); q.data = o.data if m is None else o.data.copy(); m and (q.data.materials.clear(), q.data.materials.append(m)); sc.collection.objects.link(q); q.hide_render = False; return q
def pose(o, p, r=(0, 0, 0), s=1.): o.location = p; o.rotation_mode = 'XYZ'; o.rotation_euler = r; o.scale = (s,) * 3 if isinstance(s, (int, float)) else s; return o
def vide(nom='v', pos=(0, 0, 0)): o = bpy.data.objects.new(nom, None); sc.collection.objects.link(o); o.location = pos; return o
def ondes(X, Y, seed, n=6, k=(1, 5)):
    g = np.random.default_rng(seed); s = 0
    for _ in range(n): a = g.uniform(0, 2 * PI); f = g.uniform(*k); s = s + np.sin(f * (X * math.cos(a) + Y * math.sin(a)) + g.uniform(0, 6.3)) / n ** .5
    return s
# ---------- lumière ----------
def visee(p, c): return (Vector(c) - Vector(p)).to_track_quat('-Z', 'Y')
def aire(p, c, sx, sy, w, coul=(1, 1, 1), brille=True, vu=False):
    li = bpy.data.lights.new('a', 'AREA'); li.shape = 'RECTANGLE'; li.size, li.size_y, li.energy, li.color = sx, sy, w, coul; o = bpy.data.objects.new('a', li); sc.collection.objects.link(o); o.location = p; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = visee(p, c); o.visible_glossy = brille; o.visible_camera = vu; return o
def soleil(d, w, coul=(1, .95, .88), ang=.01): li = bpy.data.lights.new('s', 'SUN'); li.energy = w; li.angle = ang; li.color = coul; o = bpy.data.objects.new('s', li); sc.collection.objects.link(o); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (-Vector(d)).to_track_quat('-Z', 'Y'); return o
W = bpy.data.worlds.new('w'); sc.world = W; W.use_nodes = True; WN, WL = W.node_tree.nodes, W.node_tree.links; BG = WN['Background']; BG.inputs[0].default_value = (0, 0, 0, 1)
def monde(c=(1, 1, 1), f=1., hdr=None, rot=0.):
    BG.inputs[1].default_value = f
    if hdr:
        m = WN.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value = (0, 0, rot); WL.new(coord(WN, 'Generated'), m.inputs[0]); e = WN.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(hdr, check_existing=True); WL.new(m.outputs[0], e.inputs[0]); WL.new(e.outputs[0], BG.inputs[0]); return m, e
    BG.inputs[0].default_value = (*c, 1)
def fond(pts):  # dégradé vertical vu par la caméra seulement (0 = bas de l'image, 1 = haut)
    q = WN.new('ShaderNodeBackground'); x = WN.new('ShaderNodeMixShader'); lp = WN.new('ShaderNodeLightPath'); s = WN.new('ShaderNodeSeparateXYZ'); WL.new(coord(WN, 'Window'), s.inputs[0]); r = WN.new('ShaderNodeValToRGB'); WL.new(s.outputs[1], r.inputs[0]); e = r.color_ramp.elements; r.color_ramp.interpolation = 'EASE'
    while len(e) < len(pts): e.new(.5)
    for a, (p, c) in zip(e, pts): a.position = p; a.color = (*c, 1)
    WL.new(r.outputs[0], q.inputs[0]); WL.new(lp.outputs['Is Camera Ray'], x.inputs[0]); WL.new(BG.outputs[0], x.inputs[1]); WL.new(q.outputs[0], x.inputs[2]); WL.new(x.outputs[0], WN['World Output'].inputs[0]); return r, q
def srgb(h): h = h.lstrip('#'); return tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 255 / 12.92 for i in (0, 2, 4))
# ---------- caméra ----------
CA = bpy.data.cameras.new('c'); CO = bpy.data.objects.new('c', CA); sc.collection.objects.link(CO); sc.camera = CO; CO.rotation_mode = 'QUATERNION'; CA.clip_start = .01; CA.clip_end = 1e5; CA.sensor_fit = 'VERTICAL' if HAUT else 'HORIZONTAL'
def courbe(x, y):  # interpolation monotone (Fritsch-Carlson) : aucune oscillation entre les clés
    x = np.asarray(x, float); y = np.asarray(y, float).reshape(len(x), -1); h = np.diff(x)[:, None]; d = np.diff(y, axis=0) / h; m = np.zeros_like(y)
    for i in range(1, len(x) - 1):
        a, b = d[i - 1], d[i]; w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; with_ = np.where(a * b > 0, 1, 0); m[i] = np.where(with_, (w1 + w2) / (w1 / np.where(with_, a, 1) + w2 / np.where(with_, b, 1)), 0)
    if len(x) == 2: m[:] = 0
    def f(t):
        t = min(max(t, x[0]), x[-1]); i = min(len(x) - 2, max(0, int(np.searchsorted(x, t, 'right')) - 1)); u = (t - x[i]) / h[i, 0]; H = h[i]; r = (1 + 2 * u) * (1 - u) ** 2 * y[i] + u * (1 - u) ** 2 * H * m[i] + u * u * (3 - 2 * u) * y[i + 1] + u * u * (u - 1) * H * m[i + 1]; return float(r[0]) if len(r) == 1 else r
    return f
def camera(cles):  # (image, position, cible, focale, [mise au point, ouverture, roulis])
    if len(cles[0]) > 4 and any(c[4] for c in cles): cles = [(*c[:4], c[4] or (Vector(c[2]) - Vector(c[1])).length, *c[5:]) for c in cles]
    X = [c[0] for c in cles]; p = courbe(X, [c[1] for c in cles]); t = courbe(X, [c[2] for c in cles]); l = courbe(X, [math.log(c[3]) for c in cles]); foc = len(cles[0]) > 4; CA.dof.use_dof = foc
    if foc: d = courbe(X, [c[4] for c in cles]); o = courbe(X, [math.log(c[5]) for c in cles]); ro = courbe(X, [c[6] if len(c) > 6 else 0 for c in cles])
    def f(n):
        CO.location = p(n); q = visee(p(n), t(n)); CA.lens = math.exp(l(n))
        if foc: CA.dof.focus_distance = d(n) or (Vector(t(n)) - Vector(p(n))).length; CA.dof.aperture_fstop = math.exp(o(n)); q = q @ Quaternion((0, 0, 1), ro(n))
        CO.rotation_quaternion = q
    return f
PROJ = {}
def projette(nom, n, P):
    from bpy_extras.object_utils import world_to_camera_view as w; bpy.context.view_layer.update(); v = w(sc, CO, Vector(P)); PROJ.setdefault(nom, []).append([n, round(v.x, 4), round(1 - v.y, 4)])
# ---------- rendu ----------
r = sc.render; r.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = ECH; cy.use_adaptive_sampling = True; cy.adaptive_threshold = float(os.environ.get('SEUIL', '.03')); cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_prefilter = 'ACCURATE' if os.environ.get('FIN') else 'FAST'
cy.max_bounces = 6; cy.diffuse_bounces = 2; cy.glossy_bounces = 3; cy.transmission_bounces = 5; cy.transparent_max_bounces = 8; cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 5; cy.use_light_tree = True
r.resolution_x = L; r.resolution_y = L * 16 // 9 if HAUT else L * 9 // 16; r.resolution_y -= r.resolution_y % 2; r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('FILS', '4')); r.use_persistent_data = True
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; r.image_settings.file_format = 'WEBP'; r.image_settings.quality = 96; r.image_settings.color_mode = 'RGB'
def rendu(image, photos=None):
    if VOIR and photos:
        for v in VOIR.split(','):
            t = time.time(); photos[v](); r.filepath = f'{OUT}/{v}.webp'; bpy.ops.render.render(write_still=True); print('PHOTO', v, round(time.time() - t, 1), 's', flush=True)
        return
    for seg in K['images'].split(','):
        bornes, _, pas = seg.partition(':'); a, _, z = bornes.partition('-')
        pas = float(pas or 1); a = float(a); z = float(z or a)  # positions intermédiaires possibles (114-141:0.75) : haut_0114.75.webp
        for n in [a + k * pas for k in range(int((z - a) / pas + 1e-6) + 1)]:
            n = int(n) if n == int(n) else n; p = f'{OUT}/{FMT}_{n:04d}.webp' if n == int(n) else f'{OUT}/{FMT}_{n:07.2f}.webp'
            if os.path.exists(p) and K.get('refaire') != '1': continue
            t = time.time(); image(n); r.filepath = p + '.tmp.webp'; bpy.ops.render.render(write_still=True); os.replace(p + '.tmp.webp', p); print('IMAGE', FMT, n, round(time.time() - t, 1), 's', flush=True)
    if PROJ: q = f'{OUT}/reperes-{FMT}.json'; o = json.load(open(q)) if os.path.exists(q) else {}; [o.setdefault(k, {}).update({str(a): [b, c] for a, b, c in v}) for k, v in PROJ.items()]; json.dump(o, open(q, 'w'))
