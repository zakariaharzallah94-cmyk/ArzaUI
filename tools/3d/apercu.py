"""Aperçu Cycles d'un modèle : apercu.py <modele> <sortie.png> [angle° d'os à tourner]"""
import sys, bpy, math
from mathutils import Vector
f, s = sys.argv[1:3]
bpy.ops.wm.read_factory_settings(use_empty=True)
(bpy.ops.import_scene.fbx if f.endswith('fbx') else bpy.ops.import_scene.gltf)(filepath=f)
M = [o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('Icosphere')]; A = [o for o in bpy.data.objects if o.type == 'ARMATURE']
for o in M:
    if not o.data.materials or not o.data.materials[0].use_nodes or o.data.color_attributes:
        m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .6
        if o.data.color_attributes:
            c = m.node_tree.nodes.new('ShaderNodeVertexColor'); c.layer_name = o.data.color_attributes[0].name; m.node_tree.links.new(c.outputs[0], b.inputs[0])
        else: b.inputs[0].default_value = (.8, .35, .1, 1)
        o.data.materials.clear(); o.data.materials.append(m)
P = [o.matrix_world @ Vector(c) for o in M for c in o.bound_box]
lo = Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)]); c = (lo + hi) / 2; r = (hi - lo).length
for a in A: print('os', len(a.data.bones), [round(max(sum(g.weight for g in v.groups) for v in o.data.vertices), 2) for o in M if o.vertex_groups], 'groupes', [len(o.vertex_groups) for o in M])
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.resolution_x = sc.render.resolution_y = 420
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; sc.view_settings.view_transform = 'Standard'; w.node_tree.nodes['Background'].inputs[1].default_value = .6; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .8, .85, 1)
l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = 2; l.rotation_euler = (.7, .3, .5); sc.collection.objects.link(l)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.clip_end = r * 10; cam.data.clip_start = r / 1000
def rendre(nom, ang):
    a = math.radians(ang); d = Vector((math.sin(a), -math.cos(a), .35)).normalized(); cam.location = c + d * r * 1.75; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = nom; bpy.ops.render.render(write_still=True)
b = s[:-4]
if A and len(sys.argv) > 3:
    rendre(b + '_0.png', 60)
    for p in A[0].pose.bones:
        p.rotation_mode = 'XYZ'; p.rotation_euler = (math.radians(float(sys.argv[3])), 0, 0)
    rendre(b + '_1.png', 60)
else:
    for i, g in enumerate((35, 150, 270)): rendre(f'{b}_{i}.png', g)
