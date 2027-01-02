# Prépare les modèles Poly Haven (CC0) : une seule maille allégée par modèle, posée au sol, enregistrée dans biblio_<nom>.blend
import bpy, sys
from mathutils import Vector
D = '/home/user/pub3d/voiture/'
nom, ratio = sys.argv[sys.argv.index('--') + 1], float(sys.argv[sys.argv.index('--') + 2])
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{D}ph/{nom}/m.gltf')
ms = [o for o in bpy.data.objects if o.type == 'MESH']
if nom == 'fir_tree_01':
    print('ARBRES', [(o.name, len(o.data.polygons), tuple(round(v, 1) for v in o.dimensions)) for o in ms])
for i, o in enumerate(ms):
    bpy.context.view_layer.objects.active = o
    for x in ms: x.select_set(x == o)
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if ratio < 1:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; bpy.ops.object.modifier_apply(modifier='d')
    b = [Vector(c) for c in o.bound_box]; c = Vector(((min(v.x for v in b) + max(v.x for v in b)) / 2, (min(v.y for v in b) + max(v.y for v in b)) / 2, min(v.z for v in b)))
    for v in o.data.vertices: v.co -= c
    o.name = f'{nom}_{i}'; print('OK', o.name, len(o.data.polygons), tuple(round(v, 2) for v in o.dimensions))
bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=f'{D}biblio_{nom}.blend')
