"""Décor de fin : « 1 000 € » dans l'atelier noir aux néons hexagonaux, une image par circuit de lumière (additionnées par ../film.py).
blender -b --factory-startup -P fin.py -- <dossier> <largeur> <échantillons> [circuits…]"""
import bpy, math, sys, random
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; D, L, ECH = A[0], int(A[1]), int(A[2]); CIRC = A[3:] or ['fond', 'milieu', 'avant', 'mot', 'face']; POL = '/home/user/pub3d/mer/polices/'; random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; S.world.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
def mat(n, c, r, coat=0, metal=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .04; b.inputs['Metallic'].default_value = metal; return m, b
def emi(n, c, f):
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*c, 1); e.inputs[1].default_value = f; o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], o.inputs[0]); return e
E = {}
# le sol mouillé : reflets nets par endroits, plus doux ailleurs
sol, b = mat('sol', (.012, .013, .015), .1); t = sol.node_tree; co = t.nodes.new('ShaderNodeTexCoord')
def bruit(e, det): n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = e; n.inputs['Detail'].default_value = det; t.links.new(co.outputs['Object'], n.inputs['Vector']); return n
n1, n2 = bruit(1.1, 6), bruit(38, 3); r = t.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = .40, .68, .025, .15; t.links.new(n1.outputs['Fac'], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Roughness'])
bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .035; bu.inputs['Distance'].default_value = .01; t.links.new(n2.outputs['Fac'], bu.inputs['Height']); t.links.new(bu.outputs[0], b.inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0)); bpy.context.object.data.materials.append(sol)
mur, _ = mat('mur', (.010, .011, .013), .5); bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 14, 0), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(mur)
# les néons : nid d'abeille au plafond, chaque tube une seule fois
R, Z = 1.02, 3.15; vus = {}
for i in range(-4, 5):
    for j in range(-1, 9):
        cx, cy = i * R * 1.5, j * R * math.sqrt(3) + (i % 2) * R * math.sqrt(3) / 2 - 3.2
        if random.random() < .10: continue
        P = [(cx + R * math.cos(k * math.pi / 3), cy + R * math.sin(k * math.pi / 3)) for k in range(6)]
        for k in range(6):
            a, z = P[k], P[(k + 1) % 6]; c = tuple(sorted([(round(a[0], 2), round(a[1], 2)), (round(z[0], 2), round(z[1], 2))])); vus[c] = (a, z)
GR = {n: emi('neon-' + n, (1, .97, .93), 0) for n in ('fond', 'milieu', 'avant')}
for a, z in vus.values():
    y = (a[1] + z[1]) / 2; g = 'avant' if y < 1.2 else 'milieu' if y < 5 else 'fond'; u, v = Vector((*a, Z)), Vector((*z, Z)); d = v - u
    bpy.ops.mesh.primitive_cylinder_add(radius=.022, depth=d.length - .05, vertices=10, location=(u + v) / 2, rotation=d.to_track_quat('Z', 'Y').to_euler()); bpy.context.object.data.materials.append(bpy.data.materials['neon-' + g])
# les lettres : émail blanc épais, tranche plus sombre
em, _ = mat('email', (.86, .87, .88), .22, 1.); tr, _ = mat('tranche', (.045, .05, .06), .28, .6, .2)
def texte(s, pol, larg, y, z, prof, bis, mats):
    c = bpy.data.curves.new(s, 'FONT'); c.body = s; c.font = bpy.data.fonts.load(POL + pol); c.align_x = 'CENTER'; c.extrude = prof; c.bevel_depth = bis; c.bevel_resolution = 4; c.resolution_u = 10; c.space_character = 1.045 if '€' in s else 1.02
    o = bpy.data.objects.new(s, c); S.collection.objects.link(o); bpy.context.view_layer.update(); k = larg / o.dimensions.x; o.scale = (k, k * (1.2 if '€' in s else 1), k); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, y, 0); bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); q = bpy.data.objects.new(s + 'm', me); q.matrix_world = o.matrix_world.copy(); S.collection.objects.link(q); bpy.data.objects.remove(o); q.data.materials.clear(); [q.data.materials.append(m) for m in mats]
    for f in q.data.polygons: f.material_index = 0 if f.normal.z > .5 else 1; f.use_smooth = False
    bpy.context.view_layer.update(); zs = [(q.matrix_world @ v.co) for v in q.data.vertices]; q.location.z += z - min(p.z for p in zs); mx = [(p.x) for p in zs]; q.location.x -= (min(mx) + max(mx)) / 2; return q
texte('1 000 €', 'any60.ttf', 2.94, 0, .0, .07, .012, [em, tr])
GR['mot'] = emi('neon-mot', (.05, .42, 1.), 0); nt, _ = mat('caisson', (.02, .022, .026), .35, .4)
texte('tout compris', 'bri800.ttf', 1.62, -1.55, .0, .045, .006, [bpy.data.materials['neon-mot'], nt])
# la face : une grande boîte à lumière derrière la caméra, et un liseré bleu dans le dos
def aire(n, loc, vers, sx, sy, c): l = bpy.data.lights.new(n, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = sx, sy; l.color = c; l.energy = 0; o = bpy.data.objects.new(n, l); S.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(vers) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = o.visible_glossy = n == 'face' and False; return l
face = aire('face', (-2.6, -5.2, 3.6), (0, 0, .6), 2.6, 1.2, (1, .985, .96)); bord = aire('bord', (2.4, 3.2, 1.6), (0, 0, .5), 1.2, 2.4, (.10, .45, 1.))
def allume(c):
    for n, e in GR.items(): e.inputs[1].default_value = ({'fond': 26, 'milieu': 24, 'avant': 21, 'mot': 5}[n] if n == c else 0)
    face.energy = 210 if c == 'face' else 0; bord.energy = 170 if c == 'mot' else 0
cam = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cam); S.collection.objects.link(o); S.camera = o; o.location = (0, -7.4, 1.30); o.rotation_euler = (Vector((0, 0, .92)) - o.location).to_track_quat('-Z', 'Y').to_euler(); cam.sensor_fit = 'HORIZONTAL'; cam.sensor_width = 24; cam.lens = 51
S.render.engine = 'CYCLES'; C = S.cycles; C.device = 'CPU'; C.samples = ECH; C.use_adaptive_sampling = True; C.adaptive_threshold = .02; C.use_denoising = True; C.denoiser = 'OPENIMAGEDENOISE'; C.max_bounces = 6; C.sample_clamp_indirect = 8; C.caustics_reflective = C.caustics_refractive = False
S.render.resolution_x, S.render.resolution_y = L, round(L * 16 / 9); I = S.render.image_settings; I.file_format = 'OPEN_EXR'; I.exr_codec = 'ZIP'; I.color_depth = '16'; S.view_settings.view_transform = 'Raw'
for c in CIRC: allume(c); S.render.filepath = f'{D}/{c}.exr'; bpy.ops.render.render(write_still=True); print('FAIT', c, flush=True)
