# Étape 4 : simulation du manteau (pose A → pose de repos), résultat figé
import sys; sys.path.insert(0, '/home/user/ArzaUI/bois-labbe/tools')
from pnj_commun import *
import numpy as np, time
ouvrir('3_patron'); arm, corps, ob = (bpy.data.objects[n] for n in ('os', 'corps', 'manteau')); S = bpy.context.scene
FIN = 115; S.frame_start, S.frame_end = 1, FIN
c = corps.modifiers.new('col', 'COLLISION'); c = corps.collision; c.thickness_outer = .009; c.thickness_inner = .02; c.cloth_friction = 12; c.damping = .4
m = ob.modifiers.new('tissu', 'CLOTH'); s = m.settings; s.quality = 9; s.mass = .32; s.air_damping = 1.5
s.tension_stiffness = 40; s.compression_stiffness = 30; s.shear_stiffness = 12; s.bending_stiffness = 1.6; s.tension_damping = 8; s.compression_damping = 8; s.shear_damping = 6; s.bending_damping = .8
s.vertex_group_mass = 'epingle'; s.pin_stiffness = 1
k = m.collision_settings; k.use_collision = True; k.collision_quality = 4; k.distance_min = .006; k.use_self_collision = True; k.self_distance_min = .006; k.self_friction = 6
m.point_cache.frame_start = 1; m.point_cache.frame_end = FIN
# léger vent de côté qui retombe : le bas ne pend pas comme un sac
w = bpy.data.objects.new('vent', None); S.collection.objects.link(w); w.location = (-2, 1.2, .5); w.rotation_euler = Vector((1, -.55, .05)).to_track_quat('Z', 'Y').to_euler(); bpy.context.view_layer.objects.active = w
w.select_set(True); bpy.ops.object.forcefield_toggle(); w.field.type = 'WIND'; w.field.noise = 1.5; w.field.seed = 4
for f, v in ((1, 0), (45, 0), (60, 260), (85, 330), (FIN, 230)): w.field.strength = v; w.field.keyframe_insert('strength', frame=f)
t = time.time(); img = []
for f in range(1, FIN + 1):
    S.frame_set(f)
    if f % 10 == 0: print('image', f, round(time.time() - t), 's', flush=True)
    if f in (25, 60): rendre([(f's{f}', *VUES[1][1:])], f'{TMP}/s{f}.png', 300, 540, 8); img.append(f'{TMP}/s{f}.png')
dg = bpy.context.evaluated_depsgraph_get(); e = ob.evaluated_get(dg); fin = bpy.data.meshes.new_from_object(e, preserve_all_data_layers=True, depsgraph=dg)
o2 = bpy.data.objects.new('manteau_pose', fin); S.collection.objects.link(o2)
bpy.data.objects.remove(ob, do_unlink=True); bpy.data.objects.remove(w, do_unlink=True); corps.modifiers.remove(corps.modifiers['col'])
garder('4_simu'); rendre(VUES, TMP + '/simu.png', 300, 540, 8)
