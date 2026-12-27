"""Les deux passants, de vrais personnages 3D (Microsoft Rocketbox, MIT) éclairés par les vitrines : un cycle de marche en N images, une image par lumière.
blender -b -t 3 --factory-startup -P passants.py -- <sortie> [images | arret] ; reprend seul. arret : la passante ralentit, se tourne vers la vitrine et regarde.
 Lumières : g = vitrine derrière à gauche, d = derrière à droite, a = ciel de nuit"""
import bpy, sys, os, math, json
from mathutils import Matrix, Vector
A = sys.argv[sys.argv.index('--') + 1:]; S = A[0]; ARR = 'arret' in A; SEL = [int(x) for x in A[1].split(',')] if len(A) > 1 and A[1][0].isdigit() else None; os.makedirs(S, exist_ok=True); N = 48; T = '/home/user/pub3d/vitrine/rb/'; RB = '/home/user/pub3d/agence/rb/'
def texture(m, pre):
    k = 'opacity' if 'opacity' in m.name.lower() else 'head' if 'head' in m.name.lower() else 'body'; m.use_nodes = True; n = m.node_tree; n.nodes.clear(); o = n.nodes.new('ShaderNodeOutputMaterial'); b = n.nodes.new('ShaderNodeBsdfPrincipled'); n.links.new(b.outputs[0], o.inputs[0]); i = n.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f'{T}{pre}_{k}_color.tga'); n.links.new(i.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .62 if k == 'body' else .5
    if k == 'opacity': n.links.new(i.outputs[1], b.inputs['Alpha'])
    else: j = n.nodes.new('ShaderNodeTexImage'); j.image = bpy.data.images.load(f'{T}{pre}_{k}_normal.tga'); j.image.colorspace_settings.name = 'Non-Color'; q = n.nodes.new('ShaderNodeNormalMap'); n.links.new(j.outputs[0], q.inputs['Color']); n.links.new(q.outputs[0], b.inputs['Normal'])
for k, (av, pre, an) in enumerate([(T + 'Male_Adult_07', 'm013', 'm_walk_neutral_01'), (RB + 'Business_Female_01', 'f014', 'f_walk_neutral_01')]):
    if ARR and k == 0: continue
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=av + '.fbx', use_anim=False); arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); ms = [o for o in bpy.data.objects if o.type == 'MESH']; av_ = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=RB + an + '.fbx'); src = next(o for o in set(bpy.data.objects) - av_ if o.type == 'ARMATURE')
    for o in set(bpy.data.objects) - av_:
        if o.type == 'MESH': o.hide_render = True
    noms = {b.name for b in src.pose.bones}
    for b in arm.pose.bones:
        if b.name in noms: c = b.constraints.new('COPY_TRANSFORMS'); c.target = src; c.subtarget = b.name
    for m in {s.material for o in ms for s in o.material_slots if s.material}: texture(m, pre)
    r = src.animation_data.action.frame_range; sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.render.use_persistent_data = True; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
    ref = bpy.data.objects.new('ref', None); sc.collection.objects.link(ref); L = {}
    for n, y, ro in (('g', -1.5, 50), ('d', 1.5, -50)):   # la caméra est en +x et regarde -x : les vitrines sont derrière (-x)
        l = bpy.data.lights.new(n, 'AREA'); l.shape = 'RECTANGLE'; l.size = 1.5; l.size_y = 1.5; l.energy = 100; l.color = (1., .62, .30); o = bpy.data.objects.new(n, l); o.parent = ref; o.location = (-1.25, y, 1.25); d = bpy.data.objects.new(n + 'c', None); d.parent = ref; d.location = (0, 0, 1.05); sc.collection.objects.link(d); c = o.constraints.new('TRACK_TO'); c.target = d; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'; sc.collection.objects.link(o); L[n] = o
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 2.0; co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); sc.camera = co; co.parent = ref; co.location = (6, 0, .97); co.rotation_euler = (math.pi / 2, 0, math.pi / 2)
    R = sc.render; R.resolution_x = 408; R.resolution_y = 680; R.film_transparent = True; f = R.image_settings; f.file_format = 'OPEN_EXR'; f.color_mode = 'RGBA'; f.color_depth = '16'
    if ARR:
        T_ = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/../temps.json')); _, a0, b0, x0, v, prof, sens, arr = next(p for p in T_['passants'] if p[7]); pas = T_['pas'][1]; av_ = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=RB + 'f_idle_neutral_01.fbx'); idl = next(o for o in set(bpy.data.objects) - av_ if o.type == 'ARMATURE'); sc.frame_set(1); M0 = idl.matrix_world.copy(); pv = bpy.data.objects.new('pivot', None); sc.collection.objects.link(pv); idl.parent = pv   # l'animation bouge aussi l'objet : c'est son parent qu'on tourne
        for o in set(bpy.data.objects) - av_:
            if o.type == 'MESH': o.hide_render = True
        C2 = []; n2 = {b.name for b in idl.pose.bones}
        for b in arm.pose.bones:
            if b.name in n2: c = b.constraints.new('COPY_TRANSFORMS'); c.target = idl; c.subtarget = b.name; C2.append(c)
        dep = lambda x: v * x if x < arr else v * arr + v * .28 * (1 - math.exp(-(x - arr) / .28)); fin = v * (arr + .28); X = [arr - .1 + i / 30 for i in range(25)] + [arr + .7 + .22 * (i + 1) for i in range(6)]; json.dump([round(x, 4) for x in X], open(f'{S}/arret.json', 'w'))
        for j in range(24): sc.frame_set(int(r[0] + (r[1] - r[0]) * j / 24)); print('pied', j, *(round((src.matrix_world @ src.pose.bones[f'Bip01 {z} Foot'].head).z, 3) for z in 'LR'))
        for j, x in enumerate(X):
            if SEL and j not in SEL: continue
            ph = dep(x) / pas; fr = r[0] + (r[1] - r[0]) * (ph % 1); u = min(1, max(0, (x - arr + .05) / .65)); u = u * u * (3 - 2 * u)
            pv.matrix_world = Matrix(); sc.frame_set(int(fr), subframe=fr % 1); bpy.context.view_layer.update(); p = src.matrix_world @ src.pose.bones['Bip01 Pelvis'].head; q0 = idl.matrix_world @ idl.pose.bones['Bip01 Pelvis'].head; ref.location = (p.x, p.y, 0)
            pv.matrix_world = Matrix.Translation(Vector((p.x, p.y - (fin - dep(x)), 0))) @ Matrix.Rotation(math.radians(-64), 4, 'Z') @ Matrix.Translation(Vector((-q0.x, -q0.y, 0)))
            for c in C2: c.influence = u
            bpy.context.view_layer.update()
            for q in 'gda':
                out = f'{S}/a-{j:02d}-{q}.exr'
                if os.path.exists(out): continue
                for n in L: L[n].hide_render = n != q
                bg.inputs[0].default_value = (.32, .42, .62, 1); bg.inputs[1].default_value = 1. if q == 'a' else 0.; R.filepath = out; bpy.ops.render.render(write_still=True)
        continue
    for j in (SEL or range(N)):
        x = r[0] + (r[1] - r[0]) * j / N; sc.frame_set(int(x), subframe=x % 1); p = src.matrix_world @ src.pose.bones['Bip01 Pelvis'].head; ref.location = (p.x, p.y, 0)
        for q in 'gda':
            out = f'{S}/{k}-{j:02d}-{q}.exr'
            if os.path.exists(out): continue
            for n in L: L[n].hide_render = n != q
            bg.inputs[0].default_value = (.32, .42, .62, 1); bg.inputs[1].default_value = 1. if q == 'a' else 0.; R.filepath = out; bpy.ops.render.render(write_still=True)
