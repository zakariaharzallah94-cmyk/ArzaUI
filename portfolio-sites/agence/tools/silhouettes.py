"""Silhouettes humaines (Microsoft Rocketbox, MIT) : maillage de l'homme au repos + planches de marche.
blender -b --factory-startup -P silhouettes.py -- repos|marche <sortie>"""
import bpy, sys, json, base64, math, os
import numpy as np
RB = '/home/user/pub3d/agence/rb/'; mode, S = sys.argv[sys.argv.index('--') + 1:][:2]
def vide():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def perso(nom, anim):
    bpy.ops.import_scene.fbx(filepath=RB + nom + '.fbx', use_anim=False)
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); ms = [o for o in bpy.data.objects if o.type == 'MESH']
    av = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=RB + anim + '.fbx')
    src = next(o for o in set(bpy.data.objects) - av if o.type == 'ARMATURE')
    for o in set(bpy.data.objects) - av:
        if o.type == 'MESH': o.hide_render = True
    noms = {b.name for b in src.pose.bones}
    for b in arm.pose.bones:
        if b.name in noms: c = b.constraints.new('COPY_TRANSFORMS'); c.target = src; c.subtarget = b.name
    a = src.animation_data.action; return arm, ms, src, a.frame_range
def geo(ms):
    d = bpy.context.evaluated_depsgraph_get(); V, F, n = [], [], 0
    for m in ms:
        e = m.evaluated_get(d); me = e.to_mesh(); me.calc_loop_triangles(); v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
        M = np.array(m.matrix_world); v = v @ M[:3, :3].T + M[:3, 3]; f = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', f); V.append(v); F.append(f.reshape(-1, 3) + n); n += len(v); e.to_mesh_clear()
    return np.vstack(V), np.vstack(F)
if mode == 'repos':
    out = {}
    for nom, anim, cle, fr in [('Business_Male_01', 'm_idle_neutral_01', 'homme', 40), ('Business_Female_01', 'f_idle_neutral_01', 'femme', 40)]:
        vide(); arm, ms, src, r = perso(nom, anim); bpy.context.scene.frame_set(fr); bpy.context.view_layer.update(); v, f = geo(ms)
        me = bpy.data.meshes.new('x'); me.from_pydata(v.tolist(), [], f.tolist()); o = bpy.data.objects.new('x', me); bpy.context.collection.objects.link(o)
        bpy.context.view_layer.objects.active = o; o.select_set(True)
        w = o.modifiers.new('w', 'WELD'); w.merge_threshold = .002
        q = o.modifiers.new('q', 'DECIMATE'); q.ratio = min(1, 4200 / len(f)); d = bpy.context.evaluated_depsgraph_get(); m2 = o.evaluated_get(d).to_mesh(); m2.calc_loop_triangles()
        V = np.array([p.co[:] for p in m2.vertices]); N = np.array([p.normal[:] for p in m2.vertices]); T = np.array([t.vertices[:] for t in m2.loop_triangles])
        V[:, 2] -= V[:, 2].min(); V[:, :2] -= (V[:, :2].min(0) + V[:, :2].max(0)) / 2; h = V[:, 2].max(); V /= h; print(cle, len(V), len(T), 'taille', h, 'x', np.ptp(V[:, 0]), 'y', np.ptp(V[:, 1]))
        P = np.column_stack([V[:, 0], V[:, 2], -V[:, 1]]); Q = np.column_stack([N[:, 0], N[:, 2], -N[:, 1]])
        out[cle] = dict(p=base64.b64encode((P * 30000).astype('<i2').tobytes()).decode(), n=base64.b64encode((Q * 127).astype('i1').tobytes()).decode(), i=base64.b64encode(T.astype('<u2').tobytes()).decode())
    json.dump(out, open(S, 'w')); print(os.path.getsize(S))
else:
    N = 24; os.makedirs(S, exist_ok=True)
    for k, (nom, anim) in enumerate([('Business_Male_01', 'm_walk_neutral_01'), ('Business_Female_01', 'f_walk_neutral_01'), ('Business_Male_03', 'm_walk_neutral_02'), ('Business_Female_02', 'f_walk_neutral_02'), ('Business_Male_05', 'm_walk_neutral_01'), ('Business_Female_04', 'f_walk_neutral_01')]):
        if os.path.exists(f'{S}/{k}-{N - 1:02d}.png'): continue
        vide(); arm, ms, src, r = perso(nom, anim); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.use_denoising = False
        pied = []
        for f in range(int(r[0]), int(r[1]) + 1):
            sc.frame_set(f); pied.append([*(src.matrix_world @ src.pose.bones['Bip01 L Foot'].head), *(src.matrix_world @ src.pose.bones['Bip01 Pelvis'].head)])
        pied = np.array(pied); print(nom, r[:], 'bassin', pied[0, 3:].round(2), pied[-1, 3:].round(2), 'pied amplitude', np.ptp(pied[:, :3], 0).round(2))
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
        mt = bpy.data.materials.new('g'); mt.use_nodes = True; b = mt.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.8, .8, .8, 1); b.inputs['Roughness'].default_value = .8
        for m in ms: m.data.materials.clear(); m.data.materials.append(mt)
        L = bpy.data.lights.new('s', 'SUN'); L.energy = 3; L.angle = .1; lo = bpy.data.objects.new('s', L); lo.rotation_euler = (math.radians(50), 0, math.radians(-60)); sc.collection.objects.link(lo)
        c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 2.0; co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); sc.camera = co
        sc.render.resolution_x = 240; sc.render.resolution_y = 400; sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'
        for j in range(N):
            f = r[0] + (r[1] - r[0]) * j / N; sc.frame_set(int(f), subframe=f % 1); p = src.matrix_world @ src.pose.bones['Bip01 Pelvis'].head
            co.location = (p.x + 6, p.y, .97); co.rotation_euler = (math.pi / 2, 0, math.pi / 2); sc.render.filepath = f'{S}/{k}-{j:02d}.png'; bpy.ops.render.render(write_still=True)
