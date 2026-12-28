# Le « A » d'ARZA en bloc de laque noire, fendu par la diagonale du logo. Une image par lumière (niveaux de gris), assemblées par le navigateur.
# blender -b --factory-startup -P bloc.py -- <dossier> [largeur] [échantillons] [circuits]
import bpy, sys, math, os
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]
OUT, L, ECH = A[0], int(A[1]) if len(A) > 1 else 300, int(A[2]) if len(A) > 2 else 24
CIRC = (A[3] if len(A) > 3 else 'fente,gauche,droite,haut').split(',')
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
# contour relevé sur le logo (pixels de l'image de profil, y vers le bas), ramené à une hauteur de 2
P = [(1460, 231), (1659, 231), (1901, 732), (1709, 732), (1679, 666), (1433, 666), (1404, 732), (1218, 732)]
T = [(1557, 372), (1623, 541), (1488, 541)]
f = lambda p: ((p[0] - 1559.5) / 250.5, (732 - p[1]) / 250.5)
P, T = [f(p) for p in P], [f(p) for p in T]
D0, D1 = f((1600, 100)), f((1520, 860))  # la diagonale du logo
nx, ny = D1[1] - D0[1], -(D1[0] - D0[0]); n_ = math.hypot(nx, ny); nx, ny = nx / n_, ny / n_
cote = lambda p, e: (p[0] - D0[0]) * nx + (p[1] - D0[1]) * ny - e
EP, FENTE = .62, .030


def coupe(poly, s):
    # garde le côté s de la diagonale, décalé d'une demi-fente
    r = []
    for i, a in enumerate(poly):
        b = poly[(i + 1) % len(poly)]; da, db = s * cote(a, s * FENTE), s * cote(b, s * FENTE)
        if da >= 0: r.append(a)
        if da * db < 0: t = da / (da - db); r.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return r


def mat(nom, base, rug, **k):
    m = bpy.data.materials.new(nom); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*base, 1); b.inputs['Roughness'].default_value = rug
    for c, v in k.items(): b.inputs[c.replace('_', ' ')].default_value = v
    return m


laque = mat('laque', (.012, .012, .012), .22, Coat_Weight=1., Coat_Roughness=.045)
N = laque.node_tree.nodes; K = laque.node_tree.links; t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1.7; t.inputs['Detail'].default_value = 5; g = N.new('ShaderNodeBump'); g.inputs['Strength'].default_value = .10; g.inputs['Distance'].default_value = .05
co = N.new('ShaderNodeTexCoord'); K.new(co.outputs['Object'], t.inputs[0]); K.new(t.outputs[0], g.inputs['Height']); K.new(g.outputs[0], N['Principled BSDF'].inputs['Normal']); K.new(g.outputs[0], N['Principled BSDF'].inputs['Coat Normal'])
r2 = N.new('ShaderNodeTexNoise'); r2.inputs['Scale'].default_value = 9; r2.inputs['Detail'].default_value = 8; mr = N.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .02; mr.inputs[4].default_value = .13; K.new(co.outputs['Object'], r2.inputs[0]); K.new(r2.outputs[0], mr.inputs[0]); K.new(mr.outputs[0], N['Principled BSDF'].inputs['Coat Roughness'])
BL = []
for s in (-1, 1):
    ex, tr = coupe(P, s), coupe(T, s)
    cu = bpy.data.curves.new('b', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = EP / 2; cu.bevel_depth = .016; cu.bevel_resolution = 3
    # le trou touche la fente : on retire le triangle par une opération booléenne plutôt que par un second contour
    sp = cu.splines.new('POLY'); sp.points.add(len(ex) - 1); sp.use_cyclic_u = True
    for q, p in zip(sp.points, ex): q.co = (p[0], p[1], 0, 1)
    o = bpy.data.objects.new('bloc', cu); sc.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o = bpy.context.object
    me = bpy.data.meshes.new('t'); V = [(x, y, z) for z in (-1, 1) for x, y in tr_] if (tr_ := [(p[0], p[1]) for p in tr]) else []; n = len(tr_)
    me.from_pydata(V, [], [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]); me.update(); c = bpy.data.objects.new('trou', me); sc.collection.objects.link(c); c.hide_render = True; c.display_type = 'WIRE'; BL.append(c)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me);
    # élargit légèrement vers la fente pour que la coupe traverse
    for v in bm.verts:
        if abs(cote((v.co.x, v.co.y), s * FENTE)) < 1e-4: v.co.x -= s * nx * .05; v.co.y -= s * ny * .05
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    m = o.modifiers.new('b', 'BOOLEAN'); m.object = c; m.operation = 'DIFFERENCE'; m.solver = 'EXACT'
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(28)); o.data.materials.append(laque); BL.append(o); o.select_set(False)
R = bpy.data.objects.new('racine', None); sc.collection.objects.link(R)
for o in BL: o.parent = R
R.rotation_euler = (math.radians(90), 0, math.radians(-17))


def lueur(nom, f):
    m = bpy.data.materials.new(nom); m.use_nodes = True; N = m.node_tree.nodes; N.clear(); e = N.new('ShaderNodeEmission'); e.inputs[1].default_value = f; m.node_tree.links.new(e.outputs[0], N.new('ShaderNodeOutputMaterial').inputs[0]); return m


def aire(pos, vers, lx, ly, w):
    li = bpy.data.lights.new('a', 'AREA'); li.shape = 'RECTANGLE'; li.size = lx; li.size_y = ly; li.energy = w; o = bpy.data.objects.new('a', li); sc.collection.objects.link(o); o.location = pos; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (Vector(vers) - Vector(pos)).to_track_quat('-Z', 'Y'); o.visible_camera = False; return o


# lame de lumière au fond de la fente
d = (D1[0] - D0[0], D1[1] - D0[1]); a, b = D0, D1; me = bpy.data.meshes.new('lame'); zz = EP / 2 - .05
me.from_pydata([(a[0], a[1], zz), (b[0], b[1], zz), (b[0], b[1], -EP / 2 - .02), (a[0], a[1], -EP / 2 - .02)], [], [[0, 1, 2, 3]]); lame = bpy.data.objects.new('lame', me); sc.collection.objects.link(lame); lame.parent = R; me.materials.append(lueur('l', 9))
# la lame ne dépasse pas du A : on l'arrête au sommet et à la barre
for v in me.vertices:
    u = ((v.co.x - D0[0]) * d[0] + (v.co.y - D0[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2); y = min(1.985, max(.27, v.co.y)); k = (y - D0[1]) / d[1]; v.co.x = D0[0] + d[0] * k; v.co.y = y
LUM = {'fente': [lame], 'gauche': [aire((-3.4, 2.6, 1.5), (0, 0, 1.0), .5, 4.2, 420), aire((-2.2, 3.4, 3.2), (0, 0, 1.2), 2.4, .5, 120)], 'droite': [aire((3.6, 2.2, 1.3), (0, 0, 1.0), .3, 3.0, 40), aire((2.6, 3.2, 3.0), (0, 0, 1.4), 2.0, .5, 60)],
       'haut': [aire((-1.2, -3.2, 4.4), (0, 0, 1.0), 4.0, .7, 190), aire((-3.6, -2.6, .9), (0, 0, .9), .35, 2.6, 60)]}
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0
ca = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', ca); sc.collection.objects.link(co); sc.camera = co; co.location = (0, -8.4, .42); co.rotation_mode = 'QUATERNION'; co.rotation_quaternion = (Vector((0, 0, 1.03)) - co.location).to_track_quat('-Z', 'Y'); ca.lens = 78; ca.sensor_width = 36; ca.sensor_fit = 'HORIZONTAL'
r = sc.render; r.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = ECH; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 6; cy.sample_clamp_indirect = 6
r.resolution_x, r.resolution_y = L, round(L * .80); r.film_transparent = True; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '16'; sc.view_settings.view_transform = 'Raw'
for g in CIRC:
    for k, l in LUM.items():
        for o in l: o.hide_render = k != g
    r.filepath = os.path.join(OUT, g + '.exr'); bpy.ops.render.render(write_still=True); print('LUMIERE', g, flush=True)
