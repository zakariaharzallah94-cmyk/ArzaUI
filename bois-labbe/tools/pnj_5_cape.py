# Étape 5 : cape courte posée sur les épaules du manteau (simulation), bas irrégulier
import sys; sys.path.insert(0, '/home/user/ArzaUI/bois-labbe/tools')
from pnj_commun import *
import numpy as np, time
ouvrir('4_simu'); arm, corps, mt = (bpy.data.objects[n] for n in ('os', 'corps', 'manteau_pose')); S = bpy.context.scene; S.frame_set(115)
mt.parent = None
for m in list(mt.modifiers): mt.modifiers.remove(m)
# corps figé dans la pose de repos (collision)
dg = bpy.context.evaluated_depsgraph_get(); cb = bpy.data.objects.new('corps_col', bpy.data.meshes.new_from_object(corps.evaluated_get(dg), depsgraph=dg)); S.collection.objects.link(cb)
corps.hide_render = True
C = np.empty(len(mt.data.vertices) * 3); mt.data.vertices.foreach_get('co', C); C = C.reshape(-1, 3)
R0 = np.empty(len(C) * 3); mt.data.attributes['repos'].data.foreach_get('vector', R0); R0 = R0.reshape(-1, 3); col = np.empty(len(C)); mt.data.attributes['col'].data.foreach_get('value', col)
nq = arm.pose.bones['Bip01 Neck'].head; cx, cy = float(nq[0]), float(nq[1]) + .004; base = C[(col > .5)]; print('cou', nq, 'col', base.min(0), base.max(0))
# encolure : suit la base du col du manteau
PAS = .0185; NT = 132; NR = 30; OUV = math.radians(27); ang = np.linspace(OUV, 2 * np.pi - OUV, NT) - np.pi / 2  # 0 = devant
rng = np.random.default_rng(11)
def anneau(t, h):  # rayon du manteau à la hauteur h dans la direction t
    d = np.array([np.cos(t), np.sin(t)]); q = C[(np.abs(C[:, 2] - h) < .012) & (np.abs(C[:, 0]) < .22)]; p = q[:, :2] - [cx, cy]; al = p @ d; tr = np.abs(p @ [-d[1], d[0]]); s = al[(tr < .03) & (al > 0)]; return s.max() if len(s) else .12
bas = base[:, 2].min(); dos = .5 + .5 * np.sin(ang)
zn = bas + .012 + (1 - 0) * .030 * dos; rn = np.array([anneau(t, z) for t, z in zip(ang, zn)]); k = np.ones(9) / 9; rn = np.convolve(np.pad(rn, 4, mode='edge'), k, 'valid') + .012; print('encolure', rn.min(), rn.max(), zn.min(), zn.max())
lon = .33 + .20 * dos ** 1.3 + .05 * np.abs(np.cos(ang)); dech = np.interp(np.arange(NT), np.linspace(0, NT - 1, 34), rng.normal(0, .022, 34)); lon = lon + dech
V, K = [], []
for i in range(NR + 1):
    t = i / NR; r = rn + lon * t; z = zn - .16 * (r - rn) + .012 * (1 - np.exp(-t * 6)); V.append(np.c_[cx + r * np.cos(ang), cy + r * np.sin(ang), z])
    s = .62; r2 = rn + lon * t * s; z2 = zn - lon * t * math.sqrt(1 - s * s); K.append(np.c_[cx + r2 * np.cos(ang), cy + r2 * np.sin(ang), z2])
V, K = np.concatenate(V), np.concatenate(K)
F = [(i * NT + j, i * NT + j + 1, (i + 1) * NT + j + 1, (i + 1) * NT + j) for i in range(NR) for j in range(NT - 1)]
m = bpy.data.meshes.new('cape'); m.from_pydata(V.tolist(), [], [f[::-1] for f in F]); m.update(); ob = bpy.data.objects.new('cape', m); S.collection.objects.link(ob)
ob.shape_key_add(name='Basis'); kb = ob.shape_key_add(name='repos', from_mix=False); kb.data.foreach_set('co', K.ravel()); kb.value = 0
vg = ob.vertex_groups.new(name='epingle')
for i in range(3):
    vg.add(list(range(i * NT, (i + 1) * NT)), (1, .8, .25)[i], 'REPLACE')
for nom, a, fr in (('bord', np.repeat(np.arange(NR + 1), NT), None), ('ang', np.tile(ang, NR + 1), None), ('dbas', (np.repeat(NR - np.arange(NR + 1), NT) / NR) * np.tile(lon, NR + 1), None)): m.attributes.new(nom, 'FLOAT', 'POINT').data.foreach_set('value', a.astype(np.float32))
for o, ep in ((mt, .010), (cb, .012)):
    o.modifiers.new('col', 'COLLISION'); o.collision.thickness_outer = ep; o.collision.thickness_inner = .03; o.collision.cloth_friction = 18; o.collision.damping = .5
md = ob.modifiers.new('tissu', 'CLOTH'); s = md.settings; s.quality = 10; s.mass = .30; s.air_damping = 1.2; s.rest_shape_key = kb
s.tension_stiffness = 35; s.compression_stiffness = 25; s.shear_stiffness = 10; s.bending_stiffness = 1.1; s.tension_damping = 10; s.compression_damping = 10; s.shear_damping = 8; s.bending_damping = 1; s.vertex_group_mass = 'epingle'
c = md.collision_settings; c.collision_quality = 5; c.distance_min = .006; c.use_self_collision = True; c.self_distance_min = .005
FIN = 75; S.frame_start, S.frame_end = 1, FIN; md.point_cache.frame_start = 1; md.point_cache.frame_end = FIN
# le corps animé ne sert plus : on fige l'instant
t0 = time.time()
for f in range(1, FIN + 1):
    S.frame_set(f)
    if f % 15 == 0: print('image', f, round(time.time() - t0), 's', flush=True)
dg = bpy.context.evaluated_depsgraph_get(); fin = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); o2 = bpy.data.objects.new('cape_pose', fin); S.collection.objects.link(o2)
bpy.data.objects.remove(ob, do_unlink=True)
for o in (mt, cb): o.modifiers.clear()
matiere('cape', coul=(.03, .032, .06), rug=.9); fin.materials.append(bpy.data.materials['cape'])
for p in fin.polygons: p.use_smooth = True
garder('5_cape'); rendre(VUES, TMP + '/cape.png', 300, 540, 8)
