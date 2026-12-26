"""blender -b --factory-startup <atelier.blend> -P maquette.py -- <dossier> <pct> <images>   : la même scène en maquette grise avec ses arêtes (version « coulisses »)"""
import bpy, os, sys
D, pct, L = sys.argv[sys.argv.index('--') + 1:][:3]; os.makedirs(D, exist_ok=True); S = bpy.context.scene; I = []
for q in L.split(','):
    a, _, b = q.partition('-'); I += range(int(a), int(b or a) + 1)
m = bpy.data.materials.new('maquette'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); o = next(x for x in n if x.type == 'OUTPUT_MATERIAL')
b.inputs['Base Color'].default_value = (.085, .095, .115, 1); b.inputs['Roughness'].default_value = .75
w = n.new('ShaderNodeWireframe'); w.use_pixel_size = True; w.inputs[0].default_value = 1.1; e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = (1, .30, .06, 1); e.inputs[1].default_value = .9
x = n.new('ShaderNodeMixShader'); k = n.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = .8; l.new(w.outputs[0], k.inputs[0]); l.new(k.outputs[0], x.inputs[0]); l.new(b.outputs[0], x.inputs[1]); l.new(e.outputs[0], x.inputs[2]); l.new(x.outputs[0], o.inputs['Surface'])
for v in S.view_layers: v.material_override = m
S.render.resolution_percentage = int(pct); S.cycles.samples = 6
for f in I:
    p = f'{D}/{f:04d}.webp'
    if os.path.exists(p): continue
    S.frame_set(f); S.render.filepath = p; bpy.ops.render.render(write_still=True); print('IMG', f, flush=True)
