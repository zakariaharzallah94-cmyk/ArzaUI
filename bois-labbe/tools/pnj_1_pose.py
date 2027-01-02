# Étape 1 : avatar Rocketbox Male_Adult_10 + animation de repos ; aperçu de la pose
import sys; sys.path.insert(0, '/home/user/ArzaUI/bois-labbe/tools')
from pnj_commun import *
vide()
bpy.ops.import_scene.fbx(filepath=RAW + '/m10/Male_Adult_10_facial.fbx', use_anim=False)
corps = next(o for o in bpy.data.objects if o.type == 'MESH'); arm = corps.parent; arm.name = 'os'; corps.name = 'corps'
R = RAW + '/m10/'
for m in corps.data.materials:
    k = m.name.split('_')[1].split('.')[0]
    if k == 'opacity': matiere(m.name, tex=R + 'opacity_color.png', alpha=True)
    else: matiere(m.name, tex=f'{R}{k}_color.png', normal=f'{R}{k}_normal.png')
for a in ['m_idle_neutral_01', 'm_idle_breathe_01']:
    avant = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=f'{RAW}/anim/{a}.fbx')
    for o in set(bpy.data.objects) - avant:
        if o.type == 'ARMATURE': o.name = a; o.data.name = a
garder('1_brut')
bpy.context.view_layer.update()
def pos(o, b): return tuple(round(x, 3) for x in (o.matrix_world @ o.pose.bones[b].head))
for b in ['Bip01 Head', 'Bip01 LEye', 'Bip01 REye', 'Bip01 L Hand', 'Bip01 L Foot', 'Bip01 L Toe0', 'Bip01 Pelvis']: print(b, pos(arm, b), pos(bpy.data.objects['m_idle_neutral_01'], b))
src = bpy.data.objects['m_idle_neutral_01']
rendre([VUES[1]], TMP + '/apose.png', 300, 540, 8)
for b in arm.pose.bones:
    c = b.constraints.new('COPY_TRANSFORMS'); c.target = src; c.subtarget = b.name
out = []
for f in (1, 120, 240):
    bpy.context.scene.frame_set(f); rendre([(f'f{f}', *VUES[0][1:])], f'{TMP}/idle{f}.png', 300, 540, 8); out.append(f'{TMP}/idle{f}.png')
    print(f, 'pieds', pos(arm, 'Bip01 L Foot'), pos(arm, 'Bip01 R Foot'), 'mains', pos(arm, 'Bip01 L Hand'), pos(arm, 'Bip01 R Hand'), 'bassin', pos(arm, 'Bip01 Pelvis'))
os.system(f'ffmpeg -v error -y -i {TMP}/apose.png -i {out[0]} -i {out[1]} -i {out[2]} -filter_complex hstack=inputs=4 {TMP}/pose.png')
