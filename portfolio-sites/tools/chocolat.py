# Film au défilement du site chocolatier « Vesprée ». Tout est modelé ici (aucun modèle téléchargé).
# blender -b --factory-startup -P chocolat.py -- --plan A|C|P --fmt large|haut --images 0-108[:pas] [--boucle 1] --l 1600 --ech 24 --sortie <dossier> [--voir nom]
# A (0-108) : chocolat qui coule, plongée dans le tourbillon. C (90-231) : caramel, puis noisette enrobée et ouverte. P : produits de la boutique.
import bpy, sys, os, math, json, time
import numpy as np
from mathutils import Vector, Matrix
A = sys.argv[sys.argv.index('--') + 1:]; K = {A[i][2:]: A[i + 1] for i in range(0, len(A), 2)}
PLAN, FMT, L, ECH, OUT = K['plan'], K.get('fmt', 'large'), int(K.get('l', 1600)), int(K.get('ech', 24)), K['sortie']
os.makedirs(OUT, exist_ok=True); HAUT = FMT == 'haut'; PI = math.pi
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; rnd = np.random.default_rng(7)
def ss(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def mel(a, b, u): return a + (b - a) * u

# ---------- matières ----------
def mat(nom, base=(.8, .8, .8), ru=.5, **p):
    m = bpy.data.materials.new(nom); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*base, 1); b.inputs['Roughness'].default_value = ru
    for k, v in p.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m, m.node_tree.nodes, m.node_tree.links, b
def attr(N, nom='sw'): n = N.new('ShaderNodeAttribute'); n.attribute_name = nom; return n.outputs['Vector']
def vmul(N, Lk, v, s): n = N.new('ShaderNodeVectorMath'); n.operation = 'MULTIPLY'; Lk.new(v, n.inputs[0]); n.inputs[1].default_value = s; return n.outputs[0]
def bruit(N, Lk, v, ech, det=6, ru=.55, dist=0.):
    n = N.new('ShaderNodeTexNoise'); Lk.new(v, n.inputs['Vector']); n.inputs['Scale'].default_value = ech; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = ru; n.inputs['Distortion'].default_value = dist; return n.outputs[0]
def rampe(N, Lk, x, pts):
    n = N.new('ShaderNodeValToRGB'); Lk.new(x, n.inputs[0]); e = n.color_ramp.elements
    while len(e) < len(pts): e.new(.5)
    for q, (p, c) in zip(e, pts): q.position = p; q.color = (*c, 1)
    return n.outputs[0]
def math_(N, Lk, op, a, b=None):
    n = N.new('ShaderNodeMath'); n.operation = op
    for i, x in enumerate((a, b)):
        if x is None: continue
        if isinstance(x, (int, float)): n.inputs[i].default_value = x
        else: Lk.new(x, n.inputs[i])
    return n.outputs[0]
def relief(N, Lk, b, h, force, dist=.02, suite=None):
    n = N.new('ShaderNodeBump'); n.inputs['Strength'].default_value = force; n.inputs['Distance'].default_value = dist; Lk.new(h, n.inputs['Height'])
    if suite: Lk.new(suite, n.inputs['Normal'])
    Lk.new(n.outputs[0], b.inputs['Normal']); return n.outputs[0]
VOILES = []
def voile(m):  # brume d'ambre du plan C : plus l'objet est loin, plus il se fond dans le caramel
    N, Lk = m.node_tree.nodes, m.node_tree.links; o = N['Material Output']; s = o.inputs['Surface'].links[0].from_socket
    c = N.new('ShaderNodeCameraData'); f = N.new('ShaderNodeMapRange'); Lk.new(c.outputs['View Distance'], f.inputs[0]); f.inputs[1].default_value = 2.5; f.inputs[2].default_value = 15; f.inputs[4].default_value = .74; f.interpolation_type = 'SMOOTHSTEP'
    v = N.new('ShaderNodeValue'); VOILES.append(v); k = math_(N, Lk, 'MULTIPLY', f.outputs[0], v.outputs[0])
    e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (.58, .155, .014, 1); x = N.new('ShaderNodeMixShader'); Lk.new(k, x.inputs[0]); Lk.new(s, x.inputs[1]); Lk.new(e.outputs[0], x.inputs[2]); Lk.new(x.outputs[0], o.inputs['Surface'])

def choco(nom='choco', base=(.026, .0088, .0042), ru=.17, onde=.35):
    m, N, Lk, b = mat(nom, base, ru, Coat_Weight=.35, Coat_Roughness=.07, Specular_IOR_Level=.62)
    g = N.new('ShaderNodeTexCoord').outputs['Object']; n = relief(N, Lk, b, bruit(N, Lk, g, 2.6, 3), onde, .05); relief(N, Lk, b, bruit(N, Lk, g, 7.5, 3), onde * .55, .03, n) if onde else None; return m
def or_():
    m, N, Lk, b = mat('or', (1., .60, .17), .34, Metallic=.86); g = N.new('ShaderNodeTexCoord').outputs['Object']; relief(N, Lk, b, bruit(N, Lk, g, 9, 5, .65), .9, .05); return m
def noisette(clair=0.):
    m, N, Lk, b = mat('noisette', ru=.42, Coat_Weight=.12, Coat_Roughness=.35, Specular_IOR_Level=.4); v = attr(N)
    s = bruit(N, Lk, vmul(N, Lk, v, (4.6, 4.6, .85)), 1.25, 9, .62, .5); g = bruit(N, Lk, vmul(N, Lk, v, (1, 1, 1.2)), 2.1, 4)
    x = math_(N, Lk, 'ADD', math_(N, Lk, 'ADD', math_(N, Lk, 'MULTIPLY', s, .72), math_(N, Lk, 'MULTIPLY', g, .36)), clair)
    c = rampe(N, Lk, x, [(.34, (.030, .0095, .0035)), (.47, (.115, .036, .012)), (.56, (.235, .085, .028)), (.63, (.52, .27, .105)), (.74, (.74, .50, .25))])
    z = N.new('ShaderNodeSeparateXYZ'); Lk.new(v, z.inputs[0]); k = N.new('ShaderNodeMapRange'); k.interpolation_type = 'SMOOTHSTEP'; Lk.new(z.outputs[2], k.inputs[0]); k.inputs[1].default_value = -.80; k.inputs[2].default_value = -.93
    f = bruit(N, Lk, v, 14, 4); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; Lk.new(k.outputs[0], mx.inputs[0]); Lk.new(c, mx.inputs[6]); Lk.new(rampe(N, Lk, f, [(.3, (.20, .10, .045)), (.7, (.50, .32, .16))]), mx.inputs[7]); Lk.new(mx.outputs[2], b.inputs['Base Color'])
    fin = bruit(N, Lk, vmul(N, Lk, v, (9, 9, 1.6)), 2.4, 9, .7); n = relief(N, Lk, b, s, .75, .05); relief(N, Lk, b, fin, .5, .03, n); return m
def feve():
    m, N, Lk, b = mat('feve', ru=.58, Specular_IOR_Level=.18); v = attr(N)
    s = bruit(N, Lk, vmul(N, Lk, v, (1.1, 5, 5)), 1.5, 9, .66, .8)
    Lk.new(rampe(N, Lk, s, [(.32, (.016, .0050, .0024)), (.5, (.11, .030, .011)), (.66, (.27, .092, .034)), (.78, (.44, .21, .095))]), b.inputs['Base Color']); relief(N, Lk, b, s, 1., .09); return m
def praline():
    m, N, Lk, b = mat('praline', ru=.40, Coat_Weight=.15, Coat_Roughness=.25); g = N.new('ShaderNodeTexCoord').outputs['Object']; s = bruit(N, Lk, g, 13, 8, .72)
    Lk.new(rampe(N, Lk, s, [(.33, (.10, .037, .012)), (.46, (.26, .115, .040)), (.6, (.37, .185, .070)), (.72, (.62, .40, .19))]), b.inputs['Base Color'])
    n = relief(N, Lk, b, bruit(N, Lk, g, 3.2, 3), .35, .06); relief(N, Lk, b, s, .55, .035, n); return m
def cuivre():
    m, N, Lk, b = mat('cuivre', (.95, .46, .20), .20, Metallic=1.); g = N.new('ShaderNodeTexCoord').outputs['Object']
    v = N.new('ShaderNodeTexVoronoi'); v.feature = 'SMOOTH_F1'; Lk.new(g, v.inputs['Vector']); v.inputs['Scale'].default_value = 8.5; n = relief(N, Lk, b, v.outputs['Distance'], .55, .05)
    r = bruit(N, Lk, g, 5, 7, .7); Lk.new(rampe(N, Lk, r, [(.3, (.17,) * 3), (.7, (.34,) * 3)]), b.inputs['Roughness']); return m
def marbre():
    m, N, Lk, b = mat('marbre', ru=.13, Coat_Weight=.3); g = N.new('ShaderNodeTexCoord').outputs['Object']; d = bruit(N, Lk, g, 1.1, 8, .6, 1.4)
    q = math_(N, Lk, 'ABSOLUTE', math_(N, Lk, 'SUBTRACT', d, .5)); Lk.new(rampe(N, Lk, q, [(0, (.55, .36, .17)), (.006, (.16, .10, .05)), (.02, (.014, .010, .008)), (1, (.007, .005, .0045))]), b.inputs['Base Color']); return m

# ---------- formes ----------
def objet(nom, V, F, m, sw=None, lisse=True):
    me = bpy.data.meshes.new(nom); V = np.asarray(V, np.float32); F = np.asarray(F, np.int32); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())
    me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, F.shape[1])); me.polygons.foreach_set('loop_total', np.full(len(F), F.shape[1]))
    me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.full(len(F), lisse))
    if sw is not None: a = me.attributes.new('sw', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.asarray(sw, np.float32).ravel())
    if m: me.materials.append(m)
    o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); return o
def grille(ni, nj, ferme=True):
    i, j = np.meshgrid(np.arange(ni - 1), np.arange(nj if ferme else nj - 1), indexing='ij'); k = (j + 1) % nj
    return np.stack([i * nj + j, (i + 1) * nj + j, (i + 1) * nj + k, i * nj + k], -1).reshape(-1, 4)
def tour(profil, n=160):  # solide de révolution autour de z
    P = np.array(profil); t = np.arange(n) / n * 2 * PI; return np.stack([P[:, :1] * np.cos(t), P[:, :1] * np.sin(t), np.repeat(P[:, 1:], n, 1)], -1).reshape(-1, 3), grille(len(P), n)
NP, NT = 200, 320; PH = np.linspace(.004, PI - .004, NP)[:, None]; TH = (np.arange(NT) / NT * 2 * PI)[None]
DIR = np.stack([np.sin(PH) * np.cos(TH), np.sin(PH) * np.sin(TH), np.cos(PH) * np.ones_like(TH)], -1); FS = grille(NP, NT)[:, ::-1]
def ondes(seed, n=5, k=(1, 5)):
    g = np.random.default_rng(seed); s = 0
    for _ in range(n): s = s + np.cos(g.integers(*k) * TH + g.uniform(0, 6.28) + g.uniform(-1.6, 1.6) * PH)
    return s / n
def r_noix(seed): return 1 + .115 * np.exp(-(PH / .40) ** 2) - .075 * np.exp(-((PH - PI) / .62) ** 2) + .022 * ondes(seed, 4, (1, 4)) + .007 * ondes(seed + 50, 7, (7, 19))
def noix(nom, seed, m): r = r_noix(seed); return objet(nom, (DIR * r[..., None] * (.97, .97, 1.03)).reshape(-1, 3), FS, m, DIR.reshape(-1, 3))
def bean(nom, seed, m):
    r = 1 + .05 * ondes(seed, 6, (1, 5)) + .012 * ondes(seed + 9, 8, (5, 14)); D = DIR[..., [2, 0, 1]]; P = D * r[..., None]
    P = P * (1.12, .66 - .10 * D[..., 0], .47) if False else np.stack([P[..., 0] * 1.12, P[..., 1] * (.66 - .10 * D[..., 0]), P[..., 2] * .47 + .06 * D[..., 0] ** 2], -1)
    return objet(nom, P.reshape(-1, 3), FS, m, D.reshape(-1, 3))
def eclat(nom, seed, m):  # morceau de tablette cassé
    g = np.random.default_rng(seed); n = 9; t = np.sort(g.uniform(0, 2 * PI, n)); r = g.uniform(.62, 1.05, n); P = np.stack([r * np.cos(t), r * np.sin(t)], -1); c = P.mean(0)
    V = [(*p, .10) for p in P] + [(*(p + (p - c) * g.uniform(-.05, .10)), -.10) for p in P]; me = bpy.data.meshes.new(nom); me.from_pydata(V, [], [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, i + n, (i + 1) % n + n, (i + 1) % n] for i in range(n)])
    me.materials.append(m); o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); b = o.modifiers.new('b', 'BEVEL'); b.width = .022; b.segments = 3; return o
def paillette(nom, seed, m, n=16):
    g = np.random.default_rng(seed); u = np.linspace(-1, 1, n); X, Y = np.meshgrid(u, u, indexing='ij'); an = np.arctan2(Y, X); r = 1 + sum(g.uniform(.05, .2) * np.sin(k * an + g.uniform(0, 6)) for k in (2, 3, 5, 8)) * np.hypot(X, Y); Z = sum(g.uniform(.05, .16) * np.sin(g.uniform(1, 4) * X + g.uniform(1, 4) * Y + g.uniform(0, 6)) for _ in range(5))
    return objet(nom, np.stack([X * r, Y * r * .8, Z], -1).reshape(-1, 3), grille(n, n, False), m)
def copie(o, nom=None): c = o.copy(); c.name = nom or o.name; sc.collection.objects.link(c); return c
def pose(o, p, e, rot): o.location = p; o.scale = (e,) * 3 if np.isscalar(e) else e; o.rotation_euler = rot

# ---------- lumière, caméra ----------
def aire(p, cible, sx, sy, w, co=(1, .86, .68), cam=False, brille=True):
    li = bpy.data.lights.new('l', 'AREA'); li.shape = 'RECTANGLE'; li.size, li.size_y, li.energy, li.color = sx, sy, w, co; o = bpy.data.objects.new('l', li); sc.collection.objects.link(o); o.visible_glossy = brille
    o.location = p; o.rotation_euler = (Vector(cible) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = cam; return li
W = bpy.data.worlds.new('w'); sc.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
CA = bpy.data.cameras.new('c'); CO = bpy.data.objects.new('c', CA); sc.collection.objects.link(CO); sc.camera = CO; CA.sensor_fit = 'HORIZONTAL'; CO.rotation_mode = 'QUATERNION'; CA.clip_start = .01; CA.dof.use_dof = True
def spline(cles, f):  # Catmull-Rom sur des clés (image, valeurs)
    T = [c[0] for c in cles]; P = [np.array(c[1], float) for c in cles]; i = int(np.clip(np.searchsorted(T, f, 'right') - 1, 0, len(T) - 2)); h = T[i + 1] - T[i]; u = np.clip((f - T[i]) / h, 0, 1)
    d = lambda j: np.zeros_like(P[0]) if j in (0, len(T) - 1) else (P[j + 1] - P[j - 1]) / (T[j + 1] - T[j - 1])
    return (2 * u ** 3 - 3 * u ** 2 + 1) * P[i] + (u ** 3 - 2 * u ** 2 + u) * h * d(i) + (3 * u ** 2 - 2 * u ** 3) * P[i + 1] + (u ** 3 - u ** 2) * h * d(i + 1)
def visee(p, c, roulis=0):
    p, c = Vector(p), Vector(c); q = (c - p).to_track_quat('-Z', 'Y'); z = (p - c).normalized(); y = Vector((0, 1e-4, 1)); y = (y - z * y.dot(z)).normalized(); x = y.cross(z)
    q = Matrix((x, y, z)).transposed().to_quaternion(); return q @ Matrix.Rotation(roulis, 3, 'Z').to_quaternion()
def cle_cam(f, etat):  # trois clés autour de l'image : flou de mouvement réel
    for k in (-1, 0, 1):
        p, c, ro, sx, sy, foc, dia = etat(f + k); CO.location = p; CO.rotation_quaternion = visee(p, c, ro)
        if k: q0 = CO.rotation_quaternion.copy()
        CO.keyframe_insert('location', frame=100 + k); CO.keyframe_insert('rotation_quaternion', frame=100 + k)
    p, c, ro, sx, sy, foc, dia = etat(f); CA.shift_x, CA.shift_y = sx, sy; CA.dof.focus_distance = foc; CA.dof.aperture_fstop = dia
def cle_obj(o, f, etat):
    for k in (-1, 0, 1):
        p, r = etat(f + k); o.location = p; o.rotation_euler = r; o.keyframe_insert('location', frame=100 + k); o.keyframe_insert('rotation_euler', frame=100 + k)
def lineaire():
    for a in bpy.data.actions:
        try: cs = a.fcurves
        except AttributeError: cs = [c for l in a.layers for s in l.strips for b in s.channelbags for c in b.fcurves]
        for c in cs:
            for q in c.keyframe_points: q.interpolation = 'LINEAR'
PROJ = {}
def projeter(f, pts):
    from bpy_extras.object_utils import world_to_camera_view as w2c
    bpy.context.view_layer.update(); PROJ[str(f)] = {k: [round(c, 4) for c in (lambda q: (q.x, 1 - q.y))(w2c(sc, CO, Vector(p)))] for k, p in pts.items()}

# ---------- plan A ----------
def plan_a():
    CHO = choco('coule', ru=.15, onde=.0); NOI, FEV, OR = noisette(), feve(), or_()
    # nappe : le tourbillon de lait et de caramel est dessiné par l'attribut « sw »
    m, N, Lk, b = mat('nappe', ru=.17, Coat_Weight=.4, Coat_Roughness=.06, Specular_IOR_Level=.62); v = attr(N); tw = bruit(N, Lk, vmul(N, Lk, v, (1, 1, 1)), 1.55, 7, .58, .35); fi = bruit(N, Lk, vmul(N, Lk, v, (4, 4, 1.3)), 2.2, 8, .62, .6)
    x = math_(N, Lk, 'ADD', math_(N, Lk, 'MULTIPLY', tw, .74), math_(N, Lk, 'MULTIPLY', fi, .30)); lait = N.new('ShaderNodeValue'); lait.name = 'lait'
    sombre = rampe(N, Lk, x, [(.40, (.020, .0066, .0032)), (.66, (.040, .0135, .0062))]); riche = rampe(N, Lk, x, [(.40, (.020, .0062, .0028)), (.485, (.075, .024, .0095)), (.525, (.33, .135, .046)), (.56, (.66, .335, .115)), (.60, (.155, .052, .018)), (.70, (.030, .0095, .0044))])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; Lk.new(lait.outputs[0], mx.inputs[0]); Lk.new(sombre, mx.inputs[6]); Lk.new(riche, mx.inputs[7]); Lk.new(mx.outputs[2], b.inputs['Base Color']); bu = relief(N, Lk, b, x, .4, .03); NB = bu.node
    NR, NQ = 460, 760; RA = (.0015 + (.952 - .0015) * np.linspace(0, 1, NR) ** 1.55)[:, None]; TQ = (np.arange(NQ) / NQ * 2 * PI)[None]
    nap = objet('nappe', np.zeros((NR * NQ, 3)), grille(NR, NQ), m, np.zeros((NR * NQ, 3)))
    NZ, NC = 260, 40; TC = (np.arange(NC) / NC * 2 * PI)[None]; jet = objet('jet', np.zeros((NZ * NC, 3)), grille(NZ, NC), CHO)
    bol, F = tour([(.001, -.57), (.40, -.57), (.47, -.55), (.62, -.49), (.80, -.35), (.93, -.14), (1.005, .08), (1.03, .19), (1.052, .215), (1.055, .24), (1.035, .258), (1.008, .25), (.992, .215), (.968, .08), (.90, -.13), (.77, -.32), (.60, -.45), (.4, -.52), (.001, -.53)])
    o = bolo = objet('bol', bol, F[:, ::-1], cuivre()); s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 2
    # le tourbillon descend sous le fond du bol : ce fond est noir, sinon le cuivre brille au centre
    N_ = o.data.materials[0].node_tree; so = next(n for n in N_.nodes if n.type == 'OUTPUT_MATERIAL'); avant = so.inputs[0].links[0].from_socket; ge = N_.nodes.new('ShaderNodeNewGeometry'); pl = N_.nodes.new('ShaderNodeVectorMath'); pl.operation = 'MULTIPLY'; pl.inputs[1].default_value = (1, 1, 0); lg = N_.nodes.new('ShaderNodeVectorMath'); lg.operation = 'LENGTH'; inf = N_.nodes.new('ShaderNodeMath'); inf.operation = 'LESS_THAN'; inf.inputs[1].default_value = .5; nr = N_.nodes.new('ShaderNodeBsdfDiffuse'); nr.inputs[0].default_value = (.010, .004, .002, 1); mx = N_.nodes.new('ShaderNodeMixShader')
    N_.links.new(ge.outputs['Position'], pl.inputs[0]); N_.links.new(pl.outputs[0], lg.inputs[0]); N_.links.new(lg.outputs['Value'], inf.inputs[0]); N_.links.new(inf.outputs[0], mx.inputs[0]); N_.links.new(avant, mx.inputs[1]); N_.links.new(nr.outputs[0], mx.inputs[2]); N_.links.new(mx.outputs[0], so.inputs[0])
    bpy.ops.mesh.primitive_cube_add(size=1); d = bpy.context.object; d.scale = (2.9, 2.1, .16); d.location = (.06, .12, -.655); bpy.ops.object.transform_apply(location=False); d.data.materials.append(marbre()); q = d.modifiers.new('b', 'BEVEL'); q.width = .018; q.segments = 3
    # coulure sur le bord du bol
    # halo doré derrière
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 5.2, .55), rotation=(PI / 2, 0, 0)); h = bpy.context.object; h.scale = (15, 11, 1); fond = h; hm = bpy.data.materials.new('halo'); hm.use_nodes = True; N, Lk = hm.node_tree.nodes, hm.node_tree.links; N.remove(N['Principled BSDF']); e = N.new('ShaderNodeEmission'); g = N.new('ShaderNodeTexGradient'); g.gradient_type = 'SPHERICAL'; tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.vector_type = 'POINT'; mp.inputs['Scale'].default_value = (2.9, 2.5, 1); Lk.new(tc.outputs['Object'], mp.inputs[0]); Lk.new(mp.outputs[0], g.inputs[0])
    Lk.new(rampe(N, Lk, g.outputs[1], [(0, (0, 0, 0)), (.18, (.010, .0022, .0002)), (.42, (.075, .018, .0018)), (.72, (.36, .112, .011)), (1, (.92, .38, .050))]), e.inputs[0]); e.inputs[1].default_value = 1.15; Lk.new(e.outputs[0], N['Material Output'].inputs[0]); h.data.materials.append(hm); h.visible_diffuse = False
    cle = aire((0, 3.4, 3.1), (0, 0, .1), 4.6, 1.3, 330, (1, .80, .55)); aire((-3.6, -.9, 1.7), (0, 0, .1), .7, 3.2, 120, (1, .70, .40)); aire((3.7, .2, 1.5), (0, 0, .2), .6, 3.4, 170, (1, .84, .62)); aire((-1.2, -5.2, 3.6), (0, 0, .2), 2.4, 1.4, 90, (1, .92, .82)); haut = aire((0, -.4, 5.2), (0, 0, 0), 2.6, 1.0, 0, (1, .74, .46))
    # en l'air : (x, y, z, taille, sorte, graine)
    base = [noix(f'n{i}', 11 + i, NOI) for i in range(3)] + [bean(f'f{i}', 31 + i, FEV) for i in range(3)] + [eclat(f'e{i}', 51 + i, choco('ec', ru=.24)) for i in range(2)]
    for o in base: o.hide_render = True
    AIR = [(1.55, .3, .95, .155, 0), (-1.42, .5, 1.18, .15, 1), (1.98, -.6, .42, .16, 2), (-1.62, -.3, .38, .145, 0), (.92, .9, 1.62, .13, 1), (-.72, 1.0, 1.72, .14, 2), (2.35, .8, 1.55, .15, 0), (1.18, -1.0, 1.52, .12, 4), (-1.95, .9, 1.92, .15, 3), (2.6, 0, .98, .16, 5), (-1.05, -.9, .92, .12, 4), (1.75, 1.2, 2.1, .15, 3), (.55, -.5, 1.95, .12, 5), (-2.25, .2, .85, .15, 5), (1.25, -1.6, .05, .17, 3), (-.45, -.6, 2.15, .12, 0), (2.2, -1.2, 1.9, .15, 6), (-1.28, 1.4, .62, .15, 7), (.42, 1.5, 1.02, .13, 6), (2.95, 1.0, .35, .16, 1), (1.72, -3.3, 1.15, .20, 0), (-.78, -3.5, .62, .20, 4), (1.05, -2.9, .32, .14, 5)]
    if HAUT: AIR = [(x * (.78 if y > -2 else .5), y, z * 1.22, t, k) for x, y, z, t, k in AIR]
    else: AIR = [(x * (.86 if x < 0 else 1), y, z, t, k) for x, y, z, t, k in AIR if not (y < -3.4)]
    air = []
    for i, (x, y, z, t, k) in enumerate(AIR):
        o = copie(base[k], f'air{i}'); o.hide_render = False; o.scale = (t,) * 3; ph, r0, w = rnd.uniform(0, 6.28), rnd.uniform(0, 6.28, 3), rnd.uniform(-1, 1, 3)
        air.append((o, lambda T, x=x, y=y, z=z, ph=ph, r0=r0, w=w: ((x + .02 * math.sin(2 * PI * T / 48 + ph), y, z + .035 * math.sin(2 * PI * T / 48 + ph * 1.7)), tuple(r0[j] + .16 * w[j] * math.sin(2 * PI * T / 48 + ph + j) + (w[j] * .012 * max(0, T - 6) if ph > 0 else 0) for j in range(3)))))
    pb = [paillette(f'p{i}', 70 + i, OR) for i in range(4)]
    for o in pb: o.hide_render = True
    for i in range(46):
        o = copie(pb[i % 4], f'pa{i}'); o.hide_render = False; t = rnd.uniform(.012, .034); o.scale = (t,) * 3; x, y, z = rnd.uniform(-2.2, 2.6), rnd.uniform(-1.8, 1.8), rnd.uniform(.35, 2.4); ph, r0 = rnd.uniform(0, 6.28), rnd.uniform(0, 6.28, 3)
        if math.hypot(x, y) < .4: x += .7
        air.append((o, lambda T, x=x, y=y, z=z, ph=ph, r0=r0: ((x, y, z + .05 * math.sin(2 * PI * T / 48 + ph)), tuple(r0 + .5 * math.sin(2 * PI * T / 48 + ph)))))
    def cam(f):
        # position (3), cible (3), roulis, décalages, focale de mise au point, ouverture
        c = spline([(0, (0, -6.1, 2.05, 0, 0, .30)), (26, (0, -4.9, 2.35, 0, 0, .22)), (56, (0, -2.35, 3.0, 0, 0, .0)), (82, (0, -.42, 2.15, 0, 0, -.2)), (108, (0, -.012, .40, 0, 0, -.6))], max(0, f)); u = ss(8, 58, f)
        if HAUT: c[1] *= 1.0
        sx, sy = ((0, -.10 * (1 - u)) if HAUT else (-.185 * (1 - u), -.012 * (1 - u))); p, q = c[:3], c[3:]
        return tuple(p), tuple(q), -1.15 * ss(40, 108, f), sx, sy, float(np.linalg.norm(p - np.array((0, -.55 * (1 - u), .1 - .25 * ss(60, 108, f))))), mel(1.7, 5.6, ss(20, 80, f)) * (1.4 if HAUT else 1)
    CA.lens = 66 if HAUT else 50
    def image(f, tau=0):
        T = f + tau; v = float(ss(30, 80, f)); coule = 1 - float(ss(44, 56, f)); lait.outputs[0].default_value = float(.12 + .88 * ss(22, 62, f)); haut.energy = 46 * float(ss(36, 74, f)); cle.energy = mel(330, 34, float(ss(22, 52, f))); bolo.hide_render = d.hide_render = f >= 84; NB.inputs['Strength'].default_value = mel(.12, .55, v)
        lr = np.log(RA + .02); tour_ = .02 * f + 3.4 * v * v + .055 * max(0, f - 55); a = TQ + (1.1 + 2.35 * v) * lr + tour_
        ph = 34 * RA - 2 * PI * 3 * T / 48 + TQ + .5 * np.sin(2 * TQ + 1); rid = (.5 + .5 * np.cos(ph)) ** 1.5 * np.exp(-RA / .20) * ss(.045, .12, RA)
        Z = coule * (.085 * np.exp(-(RA / .075) ** 2) + .020 * rid) + (1 - v) * .006 * np.cos(7 * RA + 2 * TQ + .6) * ss(.05, .3, RA) * (1 - ss(.85, .95, RA)) - v * .78 / (1 + (RA / .15) ** 2) ** .85 + v * .010 * np.cos(5 * a) * ss(.03, .2, RA) * (1 - ss(.7, .95, RA)) + .02 * ss(.90, .952, RA)
        V = np.stack([RA * np.cos(TQ), RA * np.sin(TQ), Z], -1).astype(np.float32); nap.data.vertices.foreach_set('co', V.ravel()); F_ = 1.65
        sw = np.stack([F_ * np.cos(a), F_ * np.sin(a), np.broadcast_to(lr * .55 + 3, a.shape)], -1).astype(np.float32); nap.data.attributes['sw'].data.foreach_set('vector', sw.ravel()); nap.data.update()
        # le jet, puis sa queue qui tombe
        zt = 4.2 - .0125 * max(0, f - 30) ** 2; jet.hide_render = zt < .25
        if not jet.hide_render:
            z = np.linspace(0, 1, NZ)[:, None] ** 1.35 * zt; q = 2 * PI * T / 48; fin = np.clip((zt - z) / .35, 0, 1) ** .5 if zt < 4 else 1
            r = (.046 + .010 * np.exp(-z / .5) + .070 * min(1, zt / 1.6) * np.exp(-(z / .055) ** 1.4)) * (1 + .055 * np.sin(5 * z + 3 * q) + .05 * np.sin(2 * TC + 3 * z + 2 * q) + .03 * np.sin(11 * z + 5 * q)) * fin
            cx = .012 * np.sin(2.6 * z + 2 * q) * ss(0, .6, z); V = np.stack([cx + r * np.cos(TC), .010 * np.cos(3.1 * z + 2 * q) * ss(0, .6, z) + r * np.sin(TC) * .82, np.broadcast_to(z, r.shape) + .02], -1).astype(np.float32); jet.data.vertices.foreach_set('co', V.ravel()); jet.data.update()
        cle_cam(f, cam); [cle_obj(o, f, lambda t, e=e: e(t + tau)) for o, e in air]
    return image

# ---------- plan C ----------
def plan_c():
    NOI, FEV, PRA, CHO, OR = noisette(), feve(), praline(), choco('coque', base=(.043, .0140, .0062), ru=.15, onde=.42), or_()
    N, Lk = W.node_tree.nodes, W.node_tree.links; bg = N['Background']; g = N.new('ShaderNodeTexCoord').outputs['Generated']; s = N.new('ShaderNodeSeparateXYZ'); Lk.new(g, s.inputs[0])
    halo = rampe(N, Lk, s.outputs[1], [(.84, (.040, .0070, .0007)), (.925, (.20, .044, .0036)), (.978, (.66, .185, .017)), (1, (1.35, .50, .070))])
    d = bruit(N, Lk, vmul(N, Lk, g, (1, 1, 1.5)), 2.1, 2.5, .5, 2.6); q = math_(N, Lk, 'ABSOLUTE', math_(N, Lk, 'SUBTRACT', math_(N, Lk, 'FRACT', math_(N, Lk, 'MULTIPLY', d, 5.)), .5)); li = rampe(N, Lk, q, [(0, (1, 1, 1)), (.05, (.40, .40, .40)), (.24, (0, 0, 0))])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'ADD'; mx.inputs[0].default_value = .13; Lk.new(halo, mx.inputs[6]); ml = N.new('ShaderNodeMix'); ml.data_type = 'RGBA'; ml.blend_type = 'MULTIPLY'; ml.inputs[0].default_value = 1; Lk.new(li, ml.inputs[6]); ml.inputs[7].default_value = (1.3, .52, .10, 1); Lk.new(ml.outputs[2], mx.inputs[7]); Lk.new(mx.outputs[2], bg.inputs[0])
    aire((-2.6, .2, 4.2), (0, 3, 0), 3.2, 1.2, 420, (1, .90, .76)); aire((4.2, 1.2, 1.4), (0, 3, 0), .7, 4.2, 260, (1, .72, .40)); aire((-4.2, 4.6, .4), (0, 3, 0), .6, 4, 230, (1, .62, .28)); aire((.5, -4, 1.2), (0, 3, 0), 2.6, 2.0, 80, (1, .95, .88), brille=False); aire((1.5, 6.6, 3.2), (0, 3, .2), 3, .7, 300, (1, .78, .5)); aire((.6, 1.4, -3.6), (0, 3, 0), 4.2, .7, 260, (1, .66, .34), brille=False); aire((-2.6, 3.4, -3.2), (0, 3, 0), .35, 2.6, 60, (1, .60, .28))
    C = np.array((0., 3., 0.)); R0 = .62; g0 = r_noix(3); noi = objet('noisette', (DIR * g0[..., None] * (.97, .97, 1.03) * R0).reshape(-1, 3), FS, NOI, DIR.reshape(-1, 3)); rn = g0 * R0
    e1 = objet('praline', (DIR * .3).reshape(-1, 3), FS, PRA); e2 = objet('coque', (DIR * .3).reshape(-1, 3), FS, CHO); dz = DIR[..., 2]; co1, co2 = .5 * ondes(81, 6, (1, 6)) + .3 * ondes(82, 5, (5, 11)), .6 * ondes(85, 6, (1, 6)) + .35 * ondes(86, 5, (4, 10))
    r1 = 1.0 + .012 * ondes(90, 6, (1, 6)); r2 = 1.10 + .006 * ondes(91, 5, (1, 4))
    def enrobe(o, c, rin, rex, co):
        zb = mel(1.45, -1.35, c) + .22 * co * math.sin(PI * min(1, max(0, c))); k = ss(0, .26, dz - zb); r = mel(rin * .96, rex, np.sqrt(k)) + .055 * np.exp(-((dz - zb - .13) / .085) ** 2) * math.sin(PI * min(1, max(0, c))) ** .5 * (k > 0); o.data.vertices.foreach_set('co', (DIR * r[..., None]).astype(np.float32).ravel()); o.data.update()
    def taches(seed, n, f0, f1): h = np.random.default_rng(seed); q = h.normal(size=(n, 3)); q /= np.linalg.norm(q, axis=1, keepdims=True); return sum(np.sin(h.uniform(f0, f1) * (DIR @ v) + h.uniform(0, 6.28)) for v in q) / math.sqrt(n / 2)
    n1 = np.clip(.5 + .28 * taches(41, 26, 5, 11), 0, 1); grains = np.clip(taches(43, 40, 22, 46), -2, 2)
    def praline_pousse(c):
        k = ss(0, 1, (c * 1.95 - .34 * (1 - dz) - .17 * n1) / 1.05); return mel(rn * .965, r1, k) + .006 * grains * np.sin(PI * k)
    # demi-coques, axe = z local
    def demi(nom, re, ri, m, ep=.012):
        a = np.linspace(0, PI / 2, 60); P = [(max(1e-3, re * math.sin(t)), -re * math.cos(t)) for t in a] + [(re - ep * .3, ep * .7), (re - ep, ep)] + [(ri + ep, ep), (ri + ep * .3, ep * .7)] + [(max(1e-3, ri * math.sin(t)), -ri * math.cos(t)) for t in a[::-1]]; V, F = tour(P, 220); return objet(nom, V, F[:, ::-1], m)
    CO2 = [demi(f'co{i}', 1.10, 1.004, CHO) for i in (0, 1)]; PR2 = [demi(f'pr{i}', .995, .655, PRA) for i in (0, 1)]
    leaf = objet('feuille', np.zeros((34 * 34, 3)), grille(34, 34, False), OR); u = np.linspace(-1, 1, 34); X, Y = np.meshgrid(u, u, indexing='ij'); g = np.random.default_rng(4); an = np.arctan2(Y, X); rr = np.hypot(X, Y); bord = 1 + .22 * np.sin(3 * an + 1) + .14 * np.sin(7 * an + 2) + .08 * np.sin(13 * an)
    fx, fy = X * .30 * bord, Y * .23 * bord; pli = .012 + .020 * np.abs(np.sin(9 * X + 5 * Y + 1)) + .016 * np.abs(np.sin(6 * Y - 10 * X)) + .03 * np.clip(rr - .75, 0, 1); lz = np.sqrt(np.clip(1.10 ** 2 - fx ** 2 - fy ** 2, 0, None)) + pli; leaf.data.vertices.foreach_set('co', np.stack([fx, fy, lz], -1).astype(np.float32).ravel()); leaf.data.update()
    base = [noix(f'n{i}', 11 + i, NOI) for i in range(3)] + [bean(f'f{i}', 31 + i, FEV) for i in range(3)]; pb = [paillette(f'p{i}', 70 + i, OR) for i in range(4)]
    bm, bN, bL, bb = mat('bulle', (1, .86, .60), 0., Transmission_Weight=1., IOR=1.12); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4); bu = bpy.context.object; bpy.ops.object.shade_smooth(); bu.data.materials.append(bm)
    for o in base + pb + [bu]: o.hide_render = True
    for m in (NOI, FEV, OR): voile(m)
    vols = []; g = np.random.default_rng(23); kx, kz = (.62, 1.35) if HAUT else (1.25, .82)
    def sem(o, t, rmin, rmax, y): a = g.uniform(0, 2 * PI); r = g.uniform(rmin, rmax); p = np.array((r * math.cos(a) * kx, y, r * math.sin(a) * kz)); r0, w = g.uniform(0, 6.28, 3), g.uniform(-1, 1, 3); o = copie(o); o.hide_render = False; o.scale = (t,) * 3; vols.append((o, p, r0, w))
    for i in range(30): sem(base[i % 6], g.uniform(.26, .42), .95, 2.7, -4.6 + i * .42)
    for i in range(80): sem(pb[i % 4], g.uniform(.02, .055), .35, 2.6, g.uniform(-5, 7))
    for i in range(70): sem(bu, float(g.uniform(.012, .06) ** 1.0), .3, 2.5, g.uniform(-5, 6))
    axe = Vector((.34, -.52, 1.)).normalized() if HAUT else Vector((1., -.46, .30)).normalized(); QA = axe.to_track_quat('Z', 'Y')
    def cam(f):
        c = spline([(90, (0, -9.6, 0, 0, 3, 0)), (118, (.25, -5.6, .15, 0, 3, 0)), (150, (0, -3.0, .10, 0, 3, 0)), (178, (0, -3.7 if HAUT else -4.2, .30, 0, 3, 0)), (196, (0, -3.8 if HAUT else -4.35, .35, 0, 3, 0)), (222, (0, -6.5 if HAUT else -7.0, .75, 0, 3, 0)), (231, (0, -6.7 if HAUT else -7.2, .8, 0, 3, 0))], f); u = ss(126, 156, f) * (1 - ss(196, 220, f)); p, q = c[:3], c[3:]
        sx, sy = ((0, -.17 * u - .10 * ss(196, 220, f)) if HAUT else (-.205 * u, .012 * ss(150, 178, f))); return tuple(p), tuple(q), .5 * (1 - ss(90, 150, f)), sx, sy, float(np.linalg.norm(p - C)) - .55, mel(2.4, 5.6, ss(130, 160, f)) * (1.3 if HAUT else 1)
    CA.lens = 62 if HAUT else 50
    def image(f, tau=0):
        amb = 1 - float(ss(132, 154, f)); bg.inputs[1].default_value = max(amb, .030); [setattr(v.outputs[0], 'default_value', amb) for v in VOILES]
        # la noisette tourne, puis reçoit deux couches
        tourne = lambda t: (tuple(C), (.42 * math.sin(.03 * (t - 90)) + .25, .15 * math.sin(.05 * t), .055 * (t - 90)))
        c1, c2 = float(ss(150, 171, f)), float(ss(168, 189, f)); ouvre = float(ss(196, 222, f)); casse = f >= 196
        cle_obj(noi, f, tourne); e1.hide_render = c1 <= .02 or casse; e2.hide_render = c2 <= .02 or casse
        for o in (e1, e2): o.location = C
        if not e1.hide_render: e1.data.vertices.foreach_set('co', (DIR * praline_pousse(c1)[..., None]).astype(np.float32).ravel()); e1.data.update()
        if not e2.hide_render: enrobe(e2, c2, np.minimum(r1, 1.) * .985, r2, co2)
        for i in (0, 1):
            s = -1 if i == 0 else 1; q = QA @ Matrix.Rotation(0 if i == 0 else PI, 3, 'X').to_quaternion()
            for o, k in ((CO2[i], 1.42), (PR2[i], .72)): o.hide_render = not casse; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q @ Matrix.Rotation(.5 * ouvre * s, 3, 'Z').to_quaternion(); o.location = Vector(C) + axe * (s * k * ouvre * (1.0 if not HAUT else .92))
        t = float(ss(180, 195, f)); leaf.hide_render = f < 178; leaf.location = Vector(C) + (axe * (1.42 * ouvre * (1.0 if not HAUT else .92))) + Vector((0, -(1 - t) * .5, (1 - t) * 1.7)); leaf.rotation_euler = (.80 + (1 - t) * .9, (1 - t) * -.8 + .42, .4 + (1 - t) * 1.4)
        if casse: leaf.location = Vector(leaf.location) + axe * .012
        loin = float(ss(130, 156, f)); vide = f > 157
        for o, p, r0, w in vols:
            o.hide_render = vide
            if not vide:
                def et(t, p=p, r0=r0, w=w): l = float(ss(128, 158, t)); q = p + np.array((p[0] * 2.2, -1.0, p[2] * 2.2)) * l + np.array((.05 * math.sin(.09 * t + r0[0]), 0, .06 * math.sin(.07 * t + r0[1]))); return tuple(q), tuple(r0 + w * .035 * (t - 90))
                cle_obj(o, f, et)
        cle_cam(f, cam)
        if casse: projeter(f, dict(coque=tuple(np.array(CO2[0].location) - np.array(axe) * .75), praline=tuple(np.array(PR2[0].location) + np.array((0, 0, .83 if not HAUT else 0))), noisette=tuple(C), or_=tuple(np.array(leaf.location) + np.array((.54, -.55, .636)) * 1.12)))
    return image

# ---------- plan P : la boutique (vue par --voir) ----------
def boite_arr(nom, dims, biseau, m, seg=6):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.name = nom; o.scale = dims; bpy.ops.object.transform_apply(scale=True); b = o.modifiers.new('b', 'BEVEL'); b.width = biseau; b.segments = seg; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o
def dome(nom, m, h=.62, n=2.3, bosse=0):
    a = np.linspace(0, PI / 2, 70); pr = [(max(1e-3, .5 * math.sin(t) ** (2 / n)), h * math.cos(t) ** (2 / n)) for t in a] + [(.485, -.012), (.001, -.012)]; V, F = tour(pr, 200); return objet(nom, V, F[:, ::-1] if False else F, m)
def feuille(nom, r, R, m, seed=4, n=30):
    u = np.linspace(-1, 1, n); X, Y = np.meshgrid(u, u, indexing='ij'); an = np.arctan2(Y, X); rr = np.hypot(X, Y); g = np.random.default_rng(seed); b = 1 + sum(a * np.sin(k * an + g.uniform(0, 6)) for k, a in ((2, .16), (5, .10), (9, .09), (16, .05))); x, y = X * r * b, Y * r * .8 * b
    return objet(nom, np.stack([x, y, np.sqrt(np.clip(R * R - x * x - y * y, 0, None)) + r * (.03 + .07 * np.abs(np.sin(9 * X + 5 * Y)) + .1 * np.clip(rr - .7, 0, 1))], -1).reshape(-1, 3), grille(n, n, False), m)
def poudre(nom='cacao', c0=(.040, .0125, .0055), c1=(.115, .040, .017)):
    m, N, Lk, b = mat(nom, ru=.95, Specular_IOR_Level=.1); g = N.new('ShaderNodeTexCoord').outputs['Object']; s_ = bruit(N, Lk, g, 22, 9, .75); Lk.new(rampe(N, Lk, s_, [(.35, c0), (.65, c1)]), b.inputs['Base Color']); relief(N, Lk, b, s_, .9, .03); return m
def plan_p():
    v = K['voir']; CHO = choco('noir', base=(.040, .0130, .0058), ru=.20, onde=.25); LAIT = choco('lait', base=(.185, .068, .025), ru=.24, onde=.25); OR = or_(); g = np.random.default_rng(5); r = sc.render; r.use_motion_blur = False; CA.dof.use_dof = False
    if v in ('boite', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6'):
        r.film_transparent = True; r.image_settings.color_mode = 'RGBA'; CA.type = 'ORTHO'; CO.location = (0, -4.2, 11.5); CO.rotation_quaternion = visee(CO.location, (0, 0, .12)); W.node_tree.nodes['Background'].inputs[0].default_value = (.9, .75, .6, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .22
        aire((-5, 5, 6), (0, 0, 0), 5, 1.4, 900, (1, .9, .78)); aire((6, 1.5, 4), (0, 0, 0), .8, 6, 420, (1, .8, .58)); aire((-6, -3, 4), (0, 0, 0), .5, 5, 160, (1, .86, .7))
        if v == 'boite':
            CA.ortho_scale = 5.0; PAP = mat('papier', (.030, .0095, .0060), .55)[0]; INT = mat('fond', (.016, .0052, .0035), .4)[0]; ORB = mat('dore', (1, .60, .20), .26, Metallic=1.)[0]
            boite_arr('fd', (4.16, 4.16, .1), .02, INT).location = (0, 0, -.05)
            for a in range(4):
                lo = 4.36 if a % 2 == 0 else 4.158; o = boite_arr(f'm{a}', (lo, .1, .74), .012, PAP); o.rotation_euler = (0, 0, a * PI / 2); o.location = (2.13 * math.sin(a * PI / 2), -2.13 * math.cos(a * PI / 2), .27); f = boite_arr(f'l{a}', (lo, .1, .022), .006, ORB); f.rotation_euler = o.rotation_euler; f.location = o.location + Vector((0, 0, .381))
            for i in (-1, 1):
                for q in (0, 1):
                    o = boite_arr(f'c{i}{q}', (4.16, .045, .42), .01, PAP); o.rotation_euler = (0, 0, q * PI / 2); o.location = ((0, i * .69, .21), (i * .69, 0, .21))[q]; f = boite_arr(f'd{i}{q}', (4.16, .045, .016), .006, ORB); f.rotation_euler = o.rotation_euler; f.location = o.location + Vector((0, 0, .218))
            projeter(0, {f'{i}{j}': ((j - 1) * 1.383, (1 - i) * 1.383, .22) for i in range(3) for j in range(3)}); return
        CA.ortho_scale = 1.42
        if v == 'b1': dome('d', CHO); feuille('f', .15, .5, OR, 9).location = (0, 0, .125)
        if v == 'b2':
            boite_arr('c', (.96, .96, .46), .09, LAIT).location = (0, 0, .23)
            for i in range(5): o = boite_arr(f'r{i}', (1.02, .035, .034), .016, CHO); o.rotation_euler = (0, 0, .72); o.location = ((i - 2) * .16 * -math.sin(.72), (i - 2) * .16 * math.cos(.72), .468); o.scale.x = 1 - .20 * abs(i - 2)
        if v in ('b3', 'b5'):
            c = [((.62, .20, .012), (.95, .52, .05)), ((.20, .006, .012), (.52, .022, .030))][v == 'b5']; m, N, Lk, b = mat('peint', ru=.12, Coat_Weight=.6, Coat_Roughness=.05); q = N.new('ShaderNodeTexCoord').outputs['Object']; z = N.new('ShaderNodeSeparateXYZ'); Lk.new(q, z.inputs[0]); t = math_(N, Lk, 'ADD', z.outputs[2], math_(N, Lk, 'MULTIPLY', bruit(N, Lk, q, 3, 4), .35)); base = rampe(N, Lk, t, [(.12, (.035, .010, .005)), (.34, c[0]), (.72, c[1])])
            w = N.new('ShaderNodeTexVoronoi'); Lk.new(q, w.inputs['Vector']); w.inputs['Scale'].default_value = 15; w.inputs['Randomness'].default_value = 1; mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; Lk.new(rampe(N, Lk, w.outputs['Distance'], [(.13, (1, 1, 1)), (.17, (0, 0, 0))]), mx.inputs[0]); Lk.new(base, mx.inputs[6]); mx.inputs[7].default_value = (.030, .0085, .0045, 1) if v == 'b3' else (.80, .30, .05, 1); Lk.new(mx.outputs[2], b.inputs['Base Color'])
            if v == 'b3': dome('d', m, .60, 2.0)
            else: a = np.linspace(0, PI / 2, 5); V, F = tour([(max(1e-3, .5 * math.sin(t) ** .85), .60 * math.cos(t) ** .9) for t in a] + [(.001, -.01)], 10); objet('d', V, F, m, lisse=False).modifiers.new('b', 'BEVEL').width = .012
        if v == 'b4':
            boite_arr('c', (1.0, .78, .40), .06, CHO).location = (0, 0, .20); SEL = mat('sel', (.95, .93, .9), .25, Transmission_Weight=.25)[0]
            for i in range(26): o = boite_arr(f's{i}', tuple(g.uniform(.022, .06, 3) * (1, 1, .6)), .004, SEL, 2); o.location = (g.normal(0, .16), g.normal(0, .11), .41); o.rotation_euler = (g.uniform(-.4, .4), g.uniform(-.4, .4), g.uniform(0, 3))
        if v == 'b6':
            rr = 1 + .06 * ondes(3, 6, (1, 5)) + .014 * ondes(4, 8, (6, 16)); objet('t', (DIR * rr[..., None] * (.47, .47, .43)).reshape(-1, 3), FS, poudre()).location = (0, 0, .38)
        return
    if v == 'coulure':
        def lisse(M, s):
            q = np.arange(-12, 13); w = np.exp(-q * q / (2 * s * s)); w /= w.sum()
            for ax in (0, 1):
                P = np.pad(M, [(12, 12) if i == ax else (0, 0) for i in (0, 1)], mode='edge'); n = M.shape[ax]; M = sum(wi * np.take(P, np.arange(i, i + n), axis=ax) for i, wi in enumerate(w))
            return M
        r.film_transparent = True; r.image_settings.color_mode = 'RGBA'; r.resolution_x, r.resolution_y = L, int(L * 4.4 / 18); CA.type = 'ORTHO'; CA.ortho_scale = 18; CO.location = (0, -2.2, 12); CO.rotation_quaternion = visee(CO.location, (0, -2.2, 0)); nx, ny = 1800, 440; X, Y = np.meshgrid(np.linspace(-9.1, 9.1, nx), np.linspace(.1, -4.3, ny), indexing='ij')
        G = [(-8.5, .9, .20), (-7.35, 2.3, .27), (-6.45, 1.25, .17), (-5.2, 3.55, .31), (-4.0, 1.1, .20), (-2.7, 1.9, .25), (-1.55, 2.75, .22), (.2, 1.0, .19), (1.35, 3.0, .30), (2.75, 1.35, .21), (3.4, .95, .16), (5.0, 3.85, .29), (6.05, 1.75, .24), (7.7, 2.6, .27), (8.6, 1.2, .2)]
        bas = -.62 - .16 * np.sin(1.1 * X + .6) - .10 * np.sin(2.7 * X + 2) - .05 * np.sin(5.9 * X + 1); acc = np.exp((Y - bas) / .16)
        for gx, gl, gw in G:
            cx = gx + .035 * np.sin(2.1 * Y + gx * 7); yy = np.clip(Y, -gl, .5); w = gw * (.78 + .34 * ss(-gl + .9, -gl, yy)); acc = acc + np.exp((w - np.hypot(X - cx, Y - yy)) / .16)
        D = np.log(np.maximum(acc, 1e-9)) * .16; k = np.clip(D / .55, 0, 1); Z = .50 * np.sqrt(np.clip(1 - (1 - k) ** 2, 0, None)); Z = lisse(Z, 3.2) + .012 * np.sin(1.7 * X + Y) ; F = grille(nx, ny, False); F = F[(D.ravel()[F] > .004).any(1)]
        gx, gy = np.gradient(D, X[1, 0] - X[0, 0], Y[0, 1] - Y[0, 0]); g2 = np.maximum(gx * gx + gy * gy, .25); hors = D < .004; X = np.where(hors, X - (D - .004) * gx / g2, X); Y = np.where(hors, Y - (D - .004) * gy / g2, Y); Z = np.where(hors, 0, Z)
        o = objet('coulure', np.stack([X, Y, Z], -1).reshape(-1, 3), F[:, ::-1], choco('nappe', base=(.050, .0155, .0068), ru=.13, onde=.30)); W.node_tree.nodes['Background'].inputs[0].default_value = (.9, .72, .55, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .10
        aire((-7, 7, 7), (0, -2, 0), 9, .8, 1500, (1, .93, .84)); aire((9, 1, 6), (0, -2, 0), .7, 7, 700, (1, .80, .60)); aire((0, -9, 5), (0, -2, 0), 14, .5, 260, (1, .72, .48)); return
    # photos de produits, 4:5, sur papier ivoire
    r.resolution_x, r.resolution_y = L, L * 5 // 4; CA.dof.use_dof = True; m, N, Lk, b = mat('papier', (.78, .62, .44), .8); q = N.new('ShaderNodeTexCoord').outputs['Object']; relief(N, Lk, b, bruit(N, Lk, q, 60, 6, .7), .12, .01)
    a = np.linspace(0, PI / 2, 24); pr = [(-30., 0.), (5.5, 0.)] + [(5.5 + 3 * math.sin(t), 3 - 3 * math.cos(t)) for t in a] + [(8.5, 30.)]; V = np.array([[(x, y, z) for x in (-40, 40)] for y, z in pr]).reshape(-1, 3); objet('fond', V, grille(len(pr), 2, False)[:, ::-1], m)
    aire((-4.5, 3.4, 5.2), (0, 0, .4), 3.2, 2.2, 620, (1, .88, .72)); aire((5, 1, 3), (0, 0, .4), .7, 4, 210, (1, .78, .54)); aire((0, -6, 4), (0, 0, .4), 4, 2, 90, (1, .93, .85), brille=False); W.node_tree.nodes['Background'].inputs[0].default_value = (1, .86, .7, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .16
    def vue(p_, c_, foc, dia, mm): CO.location = p_; CO.rotation_quaternion = visee(p_, c_); CA.lens = mm; CA.dof.focus_distance = foc; CA.dof.aperture_fstop = dia
    if v == 'tablette':
        def carre(m_, x, y, par): 
            V = []; e = .46
            for z, k in ((-.10, .5), (.055, .5), (.075, .488), (.165, .405), (.180, .385)): V += [(-k, -k, z), (k, -k, z), (k, k, z), (-k, k, z)]
            F = [(4 * a_ + i, 4 * a_ + (i + 1) % 4, 4 * a_ + 4 + (i + 1) % 4, 4 * a_ + 4 + i) for a_ in range(4) for i in range(4)] + [(16, 17, 18, 19), (3, 2, 1, 0)]; me = bpy.data.meshes.new('c'); me.from_pydata([(p0 * .62, p1 * .86, p2) for p0, p1, p2 in V], [], F); me.materials.append(m_); o = bpy.data.objects.new('c', me); sc.collection.objects.link(o); o.location = (x * .62, y * .86, 0); o.parent = par; bv = o.modifiers.new('b', 'BEVEL'); bv.width = .014; bv.segments = 3; return o
        T1 = bpy.data.objects.new('t1', None); T2 = bpy.data.objects.new('t2', None); sc.collection.objects.link(T1); sc.collection.objects.link(T2)
        for i in range(4):
            for j in range(5): (carre(CHO, i - 1.5, j - 2, T1) if not (j == 0 and i > 1) else None)
        for i in range(2): carre(CHO, i - .5, 0, T2)
        T1.rotation_euler = (0, 0, .32); T1.location = (-.05, .35, .11); T2.rotation_euler = (.10, -.10, -.35); T2.location = (1.05, -1.75, .20)
        for i in range(34): o = eclat(f'e{i}', 100 + i, CHO); t = g.uniform(.02, .085); o.scale = (t, t, t * 1.3); x, y = g.normal(.95, .5), g.normal(-1.35, .35); o.location = (x, y, t * .16); o.rotation_euler = (g.uniform(-.3, .3), g.uniform(-.3, .3), g.uniform(0, 6))
        vue((-.4, -6.6, 5.4), (.12, -.12, 0), 8.3, 4, 60)
    if v == 'truffes':
        PO = poudre(); rr = [1 + .07 * ondes(s_, 6, (1, 5)) + .015 * ondes(s_ + 9, 8, (6, 16)) for s_ in (3, 13, 23)]; T = [objet(f't{i}', (DIR * q_[..., None] * .52).reshape(-1, 3), FS, PO) for i, q_ in enumerate(rr)]
        for i, (x, y, z) in enumerate([(-.62, .1, .48), (.42, .35, .48), (-.1, -.75, .48), (.95, -.55, .48), (-.05, -.05, 1.26), (-1.55, -.95, .48), (.25, 1.4, .48), (-1.15, 1.1, .48)]): o = copie(T[i % 3]); pose(o, (x, y, z), g.uniform(.94, 1.04), tuple(g.uniform(0, 6, 3)))
        for o in T: o.hide_render = True
        n = 220; u = np.linspace(-3.4, 3.4, n); X, Y = np.meshgrid(u, u, indexing='ij'); an = np.arctan2(Y, X); R_ = np.hypot(X * .9, Y) / (1.75 + .22 * np.sin(3 * an + 1) + .12 * np.sin(7 * an)); R_ = R_ + g.normal(0, .035, R_.shape); Z = .085 * np.clip(1.08 - R_, 0, 1) ** .8 * (1 + .3 * np.sin(9 * X) * np.sin(8 * Y + 1)) + g.normal(0, .006, R_.shape) - .012; objet('tas', np.stack([X, Y, Z], -1).reshape(-1, 3), grille(n, n, False), PO)
        for i in range(2600): o = eclat(f'g{i}', i % 7, PO) if i < 7 else copie(bpy.data.objects[f'g{i % 7}']); t = g.uniform(.006, .020); o.scale = (t,) * 3; a_ = g.uniform(0, 6.28); q_ = (1.78 + .22 * math.sin(3 * a_ + 1) + .12 * math.sin(7 * a_)) * (.98 + abs(g.normal(0, .16))); o.location = (q_ * math.cos(a_) / .9, q_ * math.sin(a_), .006)
        vue((.3, -6.8, 4.0), (-.12, 0, .34), 6.7, 2.8, 56)
    if v == 'mendiants':
        NOI = noisette(.07); AM = mat('am', (.42, .20, .085), .55)[0]; PI_ = mat('pis', (.22, .30, .045), .5)[0]; ORG = mat('org', (.85, .25, .018), .3, Coat_Weight=.4)[0]; ns = [noix(f'n{i}', 11 + i, NOI) for i in range(3)]; am = bean('am', 31, AM); pi_ = bean('pi', 33, PI_)
        for o in ns + [am, pi_]: o.hide_render = True
        def disque(x, y, z, rx, m_, gr):
            q_ = np.random.default_rng(gr); P0 = bpy.data.objects.new('p', None); sc.collection.objects.link(P0); P0.location = (x, y, z); P0.rotation_euler = (rx, 0, q_.uniform(0, 6)); a_ = np.linspace(0, PI / 2, 16); V, F = tour([(.001, .15)] + [(.93 + .09 * math.sin(t), .06 + .09 * math.cos(t)) for t in a_] + [(1.0, 0), (.001, 0)], 160); an = np.arctan2(V[:, 1], V[:, 0]); V = V * np.stack([1 + .02 * np.sin(3 * an + gr)] * 2 + [np.ones(len(an))], -1); o = objet('dq', V, F, m_); o.parent = P0
            for k, (o0, t, px, py) in enumerate([(ns[gr % 3], .24, -.32, .28), (am, .30, .34, .24), (pi_, .20, -.42, -.32), (pi_, .19, .10, -.10), (ns[(gr + 1) % 3], .21, .30, -.44), (pi_, .18, -.02, .60)]): c = copie(o0); c.hide_render = False; c.parent = P0; pose(c, (px, py, .15 + t * (.50 if o0 in ns else .26)), t, (q_.uniform(-.3, .3), q_.uniform(-.3, .3), q_.uniform(0, 6)))
            for k in range(2): c = boite_arr('o', (.42, .10, .08), .03, ORG); c.parent = P0; c.location = ((-.08, .60)[k], (-.60, -.02)[k], .19); c.rotation_euler = (0, 0, q_.uniform(0, 3))
        disque(-1.0, .95, 0, 0, CHO, 1); disque(1.12, 1.25, 0, 0, LAIT, 2); disque(-.85, -1.15, 0, 0, LAIT, 3); disque(1.02, -.62, .50, -.40, CHO, 4); disque(1.20, .1, 0, 0, CHO, 5)
        vue((-.2, -6.3, 5.8), (.08, .28, .1), 8.4, 3.6, 56)


r = sc.render; r.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = ECH; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 6; cy.diffuse_bounces = 2; cy.glossy_bounces = 4; cy.transmission_bounces = 5; cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 6
r.resolution_x = L; r.resolution_y = (L if PLAN == 'P' else L * 16 // 9) if HAUT or PLAN == 'P' else L * 9 // 16; r.resolution_y -= r.resolution_y % 2; r.use_motion_blur = True; r.motion_blur_shutter = .5; r.use_persistent_data = PLAN != 'P'; r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('FILS', '4'))
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.compression = 30
image = {'A': plan_a, 'C': plan_c, 'P': plan_p}[PLAN]()
if PLAN == 'P':
    r.filepath = f"{OUT}/{K['voir']}.png"; bpy.ops.render.render(write_still=True); PROJ and json.dump(PROJ, open(f"{OUT}/{K['voir']}.json", 'w')); print('IMAGE', K['voir'], flush=True); sys.exit()
bornes, _, pas = K['images'].partition(':'); a, _, z = bornes.partition('-'); boucle = K.get('boucle') == '1'
for n in (range(int(a), int(z or a) + 1, int(pas or 1))):
    p = f"{OUT}/{'B' if boucle else PLAN}_{FMT}_{n:04d}.png"
    if os.path.exists(p) and K.get('refaire') != '1': continue
    t = time.time(); image(0 if boucle else n, n if boucle else 0); lineaire(); sc.frame_set(100); r.filepath = p; bpy.ops.render.render(write_still=True); print('IMAGE', PLAN, FMT, n, round(time.time() - t, 1), 's', flush=True)
if PROJ:
    q = f'{OUT}/etiquettes-{FMT}.json'; json.dump({**(json.load(open(q)) if os.path.exists(q) else {}), **PROJ}, open(q, 'w'))
