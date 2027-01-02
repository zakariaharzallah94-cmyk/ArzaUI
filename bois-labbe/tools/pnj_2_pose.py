# Étape 2 : squelette en mètres, calcul des matrices de l'animation de repos, pose cible (bras un peu écartés pour le manteau)
import sys; sys.path.insert(0, '/home/user/ArzaUI/bois-labbe/tools')
from pnj_commun import *
import numpy as np
ouvrir('1_brut'); bpy.context.view_layer.update()
arm, corps = bpy.data.objects['os'], bpy.data.objects['corps']; src = bpy.data.objects['m_idle_neutral_01']; S = bpy.context.scene
A = lambda m: np.array(m)
noms = [b.name for b in arm.data.bones]; par = {b.name: b.parent.name if b.parent else None for b in arm.data.bones}
# repos de la source = repos de l'avatar (même squelette) ; D = déplacement monde de chaque os
Rs = {n: A(src.matrix_world @ src.data.bones[n].matrix_local) for n in noms if n in src.data.bones}
manque = [n for n in noms if n not in Rs]; print('os absents de l’animation', manque)
Rw = {n: A(arm.matrix_world @ arm.data.bones[n].matrix_local) for n in noms}
print('écart de repos max (cm)', max(np.abs(Rs[n][:3, 3] - Rw[n][:3, 3]).max() for n in Rs) * 100)
def rot(axe, deg, p):
    M = A(Matrix.Rotation(math.radians(deg), 4, axe)); T = np.eye(4); T[:3, 3] = p; U = np.eye(4); U[:3, 3] = -np.array(p); return T @ M @ U
def desc(n): return [m for m in noms if m == n or any(True for _ in [0] if _anc(m, n))]
def _anc(m, n):
    while m: 
        if m == n: return True
        m = par[m]
    return False
ECART, AVANT = 9, 5
Ds = []; f0, f1 = map(int, bpy.data.actions[src.animation_data.action.name].frame_range); print('images', f0, f1)
for f in range(f0, f1 + 1, 2):
    S.frame_set(f); D = {}
    for n in noms:
        D[n] = A(src.matrix_world @ src.pose.bones[n].matrix) @ np.linalg.inv(Rw[n])
    for c, s in (('L', -1), ('R', 1)):
        n = f'Bip01 {c} UpperArm'; p = (D[n] @ np.append(Rw[n][:3, 3], 1))[:3]; Q = rot('Y', s * ECART, p) @ rot('X', -AVANT, p)
        for m in noms:
            if _anc(m, n): D[m] = Q @ D[m]
    Ds.append(np.stack([D[n] for n in noms]))
Ds = np.array(Ds); np.savez(ET + '/anim.npz', D=Ds, noms=noms, fps=15); print('anim', Ds.shape)
# tout en mètres, axes du monde
for o in list(bpy.data.objects):
    if o.name.startswith('m_idle') or o.type == 'EMPTY': bpy.data.objects.remove(o, do_unlink=True)
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
mw = corps.matrix_world.copy(); corps.parent = None; corps.matrix_world = mw
bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); corps.select_set(True); bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
corps.parent = arm; bpy.context.view_layer.update()
print('repos appliqué, écart cm', max(np.abs(A(arm.data.bones[n].matrix_local)[:3, 3] - Rw[n][:3, 3]).max() for n in noms) * 100, corps.matrix_world)
R = {n: A(arm.data.bones[n].matrix_local) for n in noms}
def poser(D, f=None):
    P = {n: D[i] @ R[n] for i, n in enumerate(noms)}
    for n in noms:
        p = par[n]; B = np.linalg.inv(R[n]) @ P[n] if p is None else np.linalg.inv(np.linalg.inv(R[p]) @ R[n]) @ np.linalg.inv(P[p]) @ P[n]
        b = arm.pose.bones[n]; b.rotation_mode = 'QUATERNION'; b.matrix_basis = Matrix(B.tolist())
        if f is not None: b.keyframe_insert('location', frame=f); b.keyframe_insert('rotation_quaternion', frame=f)
I = np.repeat(np.eye(4)[None], len(noms), 0); poser(I, 5); poser(Ds[0], 45)
S.frame_start, S.frame_end = 1, 120; S.render.fps = 24
garder('2_pose')
S.frame_set(60); print('main', arm.pose.bones['Bip01 L Hand'].head, arm.pose.bones['Bip01 R Hand'].head)
rendre([VUES[0], VUES[2]], TMP + '/pose2.png', 300, 540, 8)
