# Étape 7 : découpe du corps (peau, yeux, mèches, habits visibles), fusion du tissu, animation, export GLB
import sys; sys.path.insert(0, '/home/user/ArzaUI/bois-labbe/tools')
from pnj_commun import *
import numpy as np, bmesh
from mathutils.bvhtree import BVHTree
ouvrir('6_pieces'); arm, corps, mt, cp, gt = (bpy.data.objects[n] for n in ('os', 'corps', 'manteau_pose', 'cape_pose', 'garniture')); S = bpy.context.scene
for n in ('soleil', 'cam'):
    if n in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[n], do_unlink=True)
A = np.load(ET + '/anim.npz', allow_pickle=True); D, noms = A['D'], [str(n) for n in A['noms']]; ix = {n: i for i, n in enumerate(noms)}
me = corps.data; nv = len(me.vertices); V = np.empty(nv * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
uv = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); gn = [g.name for g in corps.vertex_groups]
wm = np.zeros((nv, len(gn)))
for v in me.vertices:
    for g in v.groups: wm[v.index, g.group] = g.weight
dom = np.array(gn, dtype=object)[wm.argmax(1)]; main_v = np.array([('Hand' in d or 'Finger' in d) for d in dom])
part = np.empty(len(me.polygons), object)
for p in me.polygons:
    u = uv[list(p.loop_indices)]; y = 1 - u[:, 1]; x = u[:, 0]
    if p.material_index == 2: k = 'meches'
    elif p.material_index == 0: k = 'yeux' if (y.min() > .83 and x.min() > .19 and x.max() < .36) else 'peau'
    else: k = 'mains' if y.min() > .824 and (x.max() < .255 or x.min() > .765) and main_v[list(p.vertices)].all() else 'habits'
    part[p.index] = k
print({k: int((part == k).sum()) for k in set(part)})
# visibilité des habits et des mains de manche : rayons vers l'extérieur (le bas déchiré laisse passer)
Vt, F = [], []
for o in (mt, cp):
    o.data.calc_loop_triangles(); k = len(Vt); c = np.empty(len(o.data.vertices) * 4); o.data.color_attributes['infos'].data.foreach_get('color', c); dh = c.reshape(-1, 4)[:, 0]; Vt += [tuple(v.co) for v in o.data.vertices]; F += [tuple(i + k for i in t.vertices) for t in o.data.loop_triangles if dh[list(t.vertices)].min() > .5]
tr = BVHTree.FromPolygons(Vt, F); rng = np.random.default_rng(1); dirs = rng.normal(size=(90, 3)); dirs /= np.linalg.norm(dirs, axis=1, keepdims=True); vis = np.ones(len(part), bool)
for p in me.polygons:
    if part[p.index] in ('habits', 'peau') and (part[p.index] == 'habits' or p.center.z < 1.52):
        n = np.array(p.normal); d = dirs * np.sign(dirs @ n)[:, None]; c = p.center + p.normal * .003; vis[p.index] = sum(tr.ray_cast(c, Vector(x), 3)[0] is None for x in d) > 2
vv = np.zeros(nv, bool)
for p in me.polygons:
    if vis[p.index]: vv[list(p.vertices)] = True
vis = np.array([vis[p.index] or vv[list(p.vertices)].any() for p in me.polygons]); print('faces cachées retirées', int((~vis).sum()))
GARDE = ['AA_VI_01_PP', 'AA_VI_02_FF', 'AA_VI_04_DD', 'AA_VI_08_nn', 'AA_VI_10_aa', 'AA_VI_11_E', 'AA_VI_12_I', 'AA_VI_13_O', 'AA_VI_14_U', 'AK_01_BrowDownLeft', 'AK_02_BrowDownRight', 'AK_03_BrowInnerUp', 'AK_09_EyeBlinkLeft', 'AK_10_EyeBlinkRight', 'AK_11_EyeLookDownLeft', 'AK_12_EyeLookDownRight', 'AK_17_EyeLookUpLeft', 'AK_18_EyeLookUpRight', 'AK_19_EyeSquintLeft', 'AK_20_EyeSquintRight', 'AK_25_JawOpen', 'AK_44_MouthSmileLeft', 'AK_45_MouthSmileRight']
def extraire(nom, ks, cles=False):
    o = corps.copy(); o.data = corps.data.copy(); o.name = nom; S.collection.objects.link(o)
    if not cles: o.shape_key_clear()
    else:
        for k in list(o.data.shape_keys.key_blocks):
            if k.name != 'Basis' and k.name not in GARDE: o.shape_key_remove(k)
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if part[f.index] not in ks or not vis[f.index]], context='FACES'); bm.to_mesh(o.data); bm.free()
    if cles: o.data.update()
    while len(o.data.uv_layers) > 1: o.data.uv_layers.remove(o.data.uv_layers[1])
    m = bpy.data.materials.new(nom); o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.material_index = 0; p.use_smooth = True
    return o
pe = extraire('peau', ('peau', 'mains'), True); ye = extraire('yeux', ('yeux',)); mc = extraire('meches', ('meches',)); hb = extraire('habits', ('habits',))
# mains : uv déplacées dans la planche de la peau
for l in pe.data.uv_layers[0].data:
    x, y = l.uv[0] * 2048, (1 - l.uv[1]) * 2048
    if y > 1690 and (x < 522 and x > -1): pass
u = np.empty(len(pe.data.loops) * 2); pe.data.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2); pl = np.zeros(len(pe.data.loops), bool); ev = [g.name for g in pe.vertex_groups]
pw = np.zeros(len(pe.data.vertices), bool)
for v in pe.data.vertices:
    if v.groups: b = max(v.groups, key=lambda g: g.weight); pw[v.index] = 'Hand' in ev[b.group] or 'Finger' in ev[b.group]
li = np.empty(len(pe.data.loops), int); pe.data.loops.foreach_get('vertex_index', li); m = pw[li]; x, y = u[:, 0] * 2048, (1 - u[:, 1]) * 2048
x = np.where(m, np.where(x < 1024, x + 800, x - 1560 + 1360), x); y = np.where(m, y - 1690 + 1500, y); pe.data.uv_layers[0].data.foreach_set('uv', np.c_[x / 2048, 1 - y / 2048].astype(np.float32).ravel())
u = np.empty(len(ye.data.loops) * 2); ye.data.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2); x, y = u[:, 0] * 2048, (1 - u[:, 1]) * 2048; ye.data.uv_layers[0].data.foreach_set('uv', np.c_[(x - 380) / 348, 1 - (y - 1700) / 348].astype(np.float32).ravel())
# tissu : un seul objet
bpy.ops.object.select_all(action='DESELECT')
for o in (mt, cp, gt):
    for l in list(o.data.uv_layers):
        if l.name not in ('uv', 'type'): o.data.uv_layers.remove(l)
    for a in ('repos', 'col', 'bord', 'ang', 'dbas'):
        if a in o.data.attributes: o.data.attributes.remove(o.data.attributes[a])
    o.data.materials.clear(); o.select_set(True)
bpy.context.view_layer.objects.active = mt; bpy.ops.object.join(); mt.name = 'tissu'; mt.data.materials.append(bpy.data.materials.new('tissu_jeu'))
for p in mt.data.polygons: p.material_index = 0; p.use_smooth = True
mt.data.color_attributes.active_color = mt.data.color_attributes['infos']; print('uv tissu', [l.name for l in mt.data.uv_layers])
bpy.data.objects.remove(corps, do_unlink=True)
# animation : D(f)·D(0)⁻¹ sur la nouvelle pose de repos
N0 = {b.name: np.array(b.matrix_local) for b in arm.data.bones}; par = {b.name: b.parent.name if b.parent else None for b in arm.data.bones}; inv = np.linalg.inv; I0 = np.array([inv(d) for d in D[0]]); S.render.fps = 15; S.frame_start = 0
ordre = list(N0); act = bpy.data.actions.new('repos'); arm.animation_data_create().action = act; K = {b: [] for b in ordre}
nf = len(D); FOND = 14  # fondu fin → début pour boucler
def lisse_(t): return t * t * (3 - 2 * t)
Dl = D[:nf - 1].copy()
for f in range(len(Dl)):
    P = {b: Dl[f, ix[b]] @ I0[ix[b]] @ N0[b] for b in ordre}
    for b in ordre:
        p = par[b]; B = inv(N0[b]) @ P[b] if p is None else inv(inv(N0[p]) @ N0[b]) @ inv(P[p]) @ P[b]; K[b].append(Matrix(B.tolist()).decompose()[:2])
for b in ordre:
    q = np.array([k[1][:] for k in K[b]]); t = np.array([k[0][:] for k in K[b]])
    for i in range(1, len(q)):
        if q[i] @ q[i - 1] < 0: q[i] = -q[i]
    for i in range(FOND):
        k = lisse_((i + 1) / FOND); j = len(q) - FOND + i; a = q[0] if q[0] @ q[j] > 0 else -q[0]; q[j] = q[j] * (1 - k) + a * k; q[j] /= np.linalg.norm(q[j]); t[j] = t[j] * (1 - k) + t[0] * k
    fixe = np.abs(q - q[0]).max() < 2e-3
    ch = [('rotation_quaternion', c, q[:, c]) for c in range(4)] + ([('location', c, t[:, c]) for c in range(3)] if b == 'Bip01 Pelvis' else [])
    arm.pose.bones[b].rotation_mode = 'QUATERNION'
    for path, c, val in ch:
        fc = act.fcurves.new(f'pose.bones["{b}"].{path}', index=c); v_ = val[[0, -1]] if fixe and path[0] == 'r' else val; fr = [0, len(val) - 1] if fixe and path[0] == 'r' else range(len(val)); fc.keyframe_points.add(len(v_)); fc.keyframe_points.foreach_set('co', np.c_[list(fr), v_].astype(np.float32).ravel()); fc.update()
S.frame_end = len(Dl) - 1; S.frame_set(0)
for o in (pe, ye, mc, hb, mt): o.data.calc_loop_triangles(); print(o.name, len(o.data.vertices), 'sommets', len(o.data.loop_triangles), 'triangles')
garder('7_final'); bpy.ops.object.select_all(action='DESELECT')
for o in (arm, pe, ye, mc, hb, mt): o.hide_set(False); o.select_set(True)
bpy.ops.export_scene.gltf(filepath=BASE + '/muwweiz-brut.glb', export_format='GLB', use_selection=True, export_materials='PLACEHOLDER', export_animations=True, export_animation_mode='ACTIVE_ACTIONS', export_frame_step=1, export_force_sampling=False, export_morph=True, export_morph_normal=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_yup=True, export_skins=True, export_influence_nb=4, export_def_bones=False)
import os; print('GLB brut', os.path.getsize(BASE + '/muwweiz-brut.glb') // 1024, 'Ko')
