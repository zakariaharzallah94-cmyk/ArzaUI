"""Six objets (un par pôle) rendus puis transformés en nuages de points.
blender -b --factory-startup -P objets.py -- <dossier>"""
import bpy, sys, math, os
D = sys.argv[sys.argv.index('--') + 1]; os.makedirs(D, exist_ok=True)
def neuf():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.render.resolution_x = sc.render.resolution_y = 640; sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.045, .045, .045, 1)
    for loc, e, t in [((-3, -3, 4.5), 330, 1.2), ((4, 1.5, 2.5), 260, .7), ((0, -5, -1.5), 26, 3)]:
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = t; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (-o.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 2.5; o = bpy.data.objects.new('c', c); o.location = (0, -6, 1.5); o.rotation_euler = (-o.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); sc.camera = o
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.75, .75, .75, 1); b.inputs['Roughness'].default_value = .38; return m
def fin(m, nom, rot=(0, 0, 0), dec=(0, 0, 0)):
    p = bpy.data.objects.new('p', None); bpy.context.collection.objects.link(p)
    for o in list(bpy.data.objects):
        if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(m); [setattr(f, 'use_smooth', o.get('lisse', 1) == 1) for f in o.data.polygons]; o.parent = p if o.parent is None else o.parent
    p.rotation_euler = [math.radians(a) for a in rot]; p.location = dec; bpy.context.scene.render.filepath = f'{D}/{nom}.png'; bpy.ops.render.render(write_still=True)
def tour(prof, seg=96, loc=(0, 0, 0)):
    v, f = [], []
    for r, z in prof: v += [(r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z) for i in range(seg)]
    for j in range(len(prof) - 1): f += [(j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i) for i in range(seg)]
    me = bpy.data.meshes.new('t'); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new('t', me); o.location = loc; bpy.context.collection.objects.link(o); return o
def cyl(r, h, loc, rot=(0, 0, 0), v=64, plat=0):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, rotation=rot, vertices=v); o = bpy.context.object; b = o.modifiers.new('b', 'BEVEL'); b.width = min(r, h) * .12; b.segments = 3; o['lisse'] = 0 if plat else 1
    if not plat: o.modifiers.new('n', 'WEIGHTED_NORMAL')
    return o
def bille(r, loc): bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=48, ring_count=24); return bpy.context.object
A = [a for a in os.environ.get('SEUL', 'cloche,balance,cavalier,porte-voix,pieces,engrenage').split(',')]
if 'cloche' in A:
    m = neuf(); tour([(.0, .78), (.16, .77), (.30, .70), (.38, .55), (.43, .30), (.49, .02), (.58, -.24), (.74, -.46), (.80, -.52), (.81, -.57), (.78, -.60), (.70, -.56), (.55, -.30), (.40, .2), (.0, .5)]); bpy.ops.mesh.primitive_torus_add(major_radius=.13, minor_radius=.042, location=(0, 0, .90), rotation=(math.pi / 2, 0, 0)); bille(.15, (0, 0, -.68)); tour([(.622, -.29), (.655, -.31), (.66, -.34), (.68, -.38)]); fin(m, 'cloche', (-6, 17, 0), (0, 0, -.06))
if 'balance' in A:
    m = neuf(); cyl(.42, .09, (0, 0, -.98)); cyl(.30, .07, (0, 0, -.90)); tour([(.13, -.87), (.06, -.74), (.045, -.3), (.05, .3), (.07, .42), (.045, .52), (.04, .70)]); bille(.075, (0, 0, .78)); t = .13
    b = cyl(.035, 1.72, (0, 0, .62), (0, math.pi / 2 + t, 0))
    for s in (-1, 1):
        x = s * .84 * math.cos(t); z = .62 - s * .84 * math.sin(t); bille(.05, (x, 0, z)); tour([(.0, -.16), (.18, -.13), (.32, -.05), (.37, .02), (.385, .02), (.33, -.07), (.18, -.155), (.0, -.185)], loc=(x, 0, z - .82))
        for k in range(3): a = k * 2.094 + .5; X, Y, Z = x + .37 * math.cos(a), .37 * math.sin(a), z - .80; L = math.dist((X, Y, Z), (x, 0, z)); o = cyl(.011, L, ((X + x) / 2, Y / 2, (Z + z) / 2)); from mathutils import Vector; o.rotation_euler = Vector((x - X, -Y, z - Z)).to_track_quat('Z', 'Y').to_euler()
    fin(m, 'balance', (0, 0, 0), (0, 0, .08))
if 'cavalier' in A:
    m = neuf(); bpy.ops.import_scene.gltf(filepath=os.environ['ECHECS']); from mathutils import Vector
    k = next(o for o in bpy.data.objects if o.type == 'MESH' and 'knight' in o.name.lower() and 'white' in o.name.lower())
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o != k: bpy.data.objects.remove(o)
    k.parent = None; bb = [Vector(c) for c in k.bound_box]; mi = Vector([min(c[i] for c in bb) for i in range(3)]); ma = Vector([max(c[i] for c in bb) for i in range(3)]); print('cavalier', k.name, mi, ma); e = 2.0 / (ma - mi).length * 1.12
    up = max(range(3), key=lambda i: (ma - mi)[i]); k.rotation_euler = (math.pi / 2, 0, 0) if up == 1 else (0, 0, 0); k.scale = (e,) * 3; bpy.context.view_layer.update(); k.location = -(k.matrix_world.to_3x3() @ ((mi + ma) / 2)); fin(m, 'cavalier', (0, 0, float(os.environ.get('ROT', 60))))
if 'porte-voix' in A:
    m = neuf(); tour([(.60, .82), (.64, .84), (.655, .80), (.60, .74), (.44, .30), (.30, -.10), (.20, -.42), (.17, -.62), (.19, -.66), (.19, -.76), (.0, -.77)]); tour([(.60, .82), (.40, .28), (.14, -.3), (.0, -.3)]); tour([(.355, .03), (.375, .03), (.40, .10), (.38, .10)]); o = cyl(.085, .52, (.42, 0, -.42), (0, math.pi / 2 - .35, 0)); fin(m, 'porte-voix', (0, 62, -32), (-.08, 0, .06))
if 'pieces' in A:
    m = neuf()
    import random; random.seed(4)
    for x, y, n in ((-.52, .1, 5), (.12, .32, 9), (.50, -.22, 3)):
        for i in range(n):
            X, Y, z = x + random.uniform(-.022, .022), y + random.uniform(-.02, .02), -.86 + i * .155; cyl(.39, .135, (X, Y, z)); o = tour([(.30, .0), (.31, .012), (.32, .0)], loc=(X, Y, z + .068))
    fin(m, 'pieces', (0, 0, 0), (0, 0, .12))
if 'engrenage' in A:
    m = neuf()
    def roue(R, n, h, loc, ph=0):
        v, f = [], []; P = []
        for i in range(n):
            for u, q in ((-.30, R), (-.17, R * 1.17), (.17, R * 1.17), (.30, R)): a = 2 * math.pi * (i + u) / n + ph; P.append((q * math.cos(a), q * math.sin(a)))
        N = len(P); I = [(R * .36 * math.cos(math.atan2(y, x)), R * .36 * math.sin(math.atan2(y, x))) for x, y in P]
        for z in (-h / 2, h / 2): v += [(x, y, z) for x, y in P] + [(x, y, z) for x, y in I]
        for i in range(N): j = (i + 1) % N; f += [(i, j, 2 * N + j, 2 * N + i), (N + i, 3 * N + i, 3 * N + j, N + j), (i, N + i, N + j, j), (2 * N + i, 2 * N + j, 3 * N + j, 3 * N + i)]
        me = bpy.data.meshes.new('r'); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new('r', me); o.location = loc; bpy.context.collection.objects.link(o); b = o.modifiers.new('b', 'BEVEL'); b.width = .02; b.segments = 2; b.limit_method = 'ANGLE'; o['lisse'] = 0
    roue(.60, 14, .26, (-.30, .18, 0)); roue(.33, 8, .26, (.62, -.32, 0), .2); fin(m, 'engrenage', (58, 0, 14))
