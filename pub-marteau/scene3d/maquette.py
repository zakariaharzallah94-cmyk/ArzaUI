"""blender -b --factory-startup <atelier60.blend> -P maquette.py -- <dossier> <pct> <images>   : la même scène en maquette grise avec ses arêtes (version « coulisses »)
Images négatives : la caméra tourne autour du décor figé et arrive en face à l'image 0 (INTRO images)."""
import bpy, math, os, sys
from mathutils import Matrix, Vector
D, pct, L = sys.argv[sys.argv.index('--') + 1:][:3]; os.makedirs(D, exist_ok=True); S = bpy.context.scene; I = []; INTRO, ARRET, FIGE = 96, 72, 56
for q in L.split(','):
    a, _, r = q.partition('..'); b, _, pas = r.partition(':'); I += range(int(a), int(b or a) + 1, int(pas or 1))
m = bpy.data.materials.new('maquette'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); o = next(x for x in n if x.type == 'OUTPUT_MATERIAL')
b.inputs['Base Color'].default_value = (.16, .18, .22, 1); b.inputs['Roughness'].default_value = .7
w = n.new('ShaderNodeWireframe'); w.use_pixel_size = True; w.inputs[0].default_value = 1.5 * int(pct) / 100; e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = (1, .27, .04, 1); e.inputs[1].default_value = 1.
x = n.new('ShaderNodeMixShader'); k = n.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = .8; l.new(w.outputs[0], k.inputs[0]); l.new(k.outputs[0], x.inputs[0]); l.new(b.outputs[0], x.inputs[1]); l.new(e.outputs[0], x.inputs[2]); l.new(x.outputs[0], o.inputs['Surface'])
for v in S.view_layers: v.material_override = m
# hors du décor, la caméra ne voit qu'un fond sombre ; l'éclairage ne change pas
if S.world and S.world.use_nodes:
    wn, wl = S.world.node_tree.nodes, S.world.node_tree.links; wo = next(x for x in wn if x.type == 'OUTPUT_WORLD'); src = wo.inputs[0].links[0].from_socket
    lp = wn.new('ShaderNodeLightPath'); bg = wn.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.010, .013, .020, 1); mx = wn.new('ShaderNodeMixShader'); wl.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); wl.new(src, mx.inputs[1]); wl.new(bg.outputs[0], mx.inputs[2]); wl.new(mx.outputs[0], wo.inputs[0])
def tour(f):
    if f < -200: g = math.sin(math.pi * max(0, min(1, (f + 300) / ARRET)) ** .8) ** 1.4   # -300… : temps figé à l'image FIGE, la caméra part de côté et revient
    else: g = (1 - max(0, min(1, (f + INTRO) / INTRO))) ** 3
    return Matrix.Translation(PIV) @ Matrix.Rotation(math.radians(-44 * g), 4, 'Z') @ Matrix.Rotation(math.radians(-12 * g), 4, 'X') @ Matrix.Scale(1 + .55 * g, 4) @ Matrix.Translation(-PIV) @ M0
S.render.resolution_percentage = int(pct); S.cycles.samples = 6; C = S.camera; F0 = FIGE if I[0] < -200 else 0; S.frame_set(F0); M0 = C.matrix_world.copy(); PIV = Vector((0, 0, M0.translation.z - .06))
for f in I:
    p = f'{D}/{f + 1000 if f < 0 else f:04d}.webp'
    if os.path.exists(p) and os.path.getsize(p): continue
    S.frame_set(max(f, F0 if f < 0 else 0))
    if f < 0:
        C2 = bpy.data.objects.get('tour') or bpy.data.objects.new('tour', C.data)
        if C2.name not in S.collection.objects: S.collection.objects.link(C2)
        C2.rotation_mode = 'QUATERNION'; C2.animation_data_clear()
        for j in (-1, 0, 1):   # décor figé, caméra en mouvement : le flou de mouvement est réel
            lo, ro, _ = tour(f + j).decompose(); C2.location = lo; C2.rotation_quaternion = ro; [C2.keyframe_insert(c, frame=F0 + j) for c in ('location', 'rotation_quaternion')]
        for o in S.objects:
            if o.type != 'CAMERA': o.cycles.use_motion_blur = F0 == 0   # temps figé : seule la caméra laisse un flou
        S.frame_set(F0); S.camera = C2; C.data.dof.use_dof = False
    else: S.camera = C; C.data.dof.use_dof = True
    S.render.filepath = p; bpy.ops.render.render(write_still=True); print('IMG', f, flush=True)
