"""Atelier de nuit (26/12, « la même qualité d'image ») : mur presque noir, halo chaud sur le sujet, bande bleue à droite, orange à gauche. Lu à la fin de scene.py avec --nuit.
La lumière de face ne se reflète pas (sinon les rouges et le prix pâlissent) ; le métal reçoit deux lumières qui ne servent qu'aux reflets."""
OB = bpy.data.objects; nt = MUR.node_tree
for q in nt.nodes:
    if q.type == 'HUE_SAT': q.inputs['Value'].default_value = .17
    if q.type == 'NORMAL_MAP': q.inputs['Strength'].default_value = .45
    if q.type == 'BSDF_PRINCIPLED': q.inputs['Specular IOR Level'].default_value = .25
S.world.node_tree.nodes['Background'].inputs[1].default_value = .07
def regle(o, p, vers, e, c, w, h, ouv=180, diff=True, refl=True):
    o.location = p; o.rotation_euler = (Vector(vers) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); d = o.data; d.energy, d.color, d.size, d.size_y, d.spread = e, c, w, h, rad(ouv); o.visible_diffuse, o.visible_glossy = diff, refl
for q in ('bande', 'haut'): aire(q, (0, -1, 0), (0, 0, 0), 1, 1, 1, (1, 1, 1))
regle(OB['fenetre'], (-.55, -.95, .60), (0, 0, 0), 3.4, (1, .94, .86), .28, .28, 46, refl=False)
regle(OB['froid'], (.62, -.07, .10), (0, .02, -.05), 44, (.10, .30, 1), .05, 1.1); regle(OB['chaud'], (-.62, -.07, -.35), (0, .02, -.25), 16, (1, .38, .10), .05, .9)
regle(OB['bande'], (-.75, -.45, .25), (0, 0, -.05), 12, (1, .90, .78), .10, .9, diff=False); regle(OB['haut'], (-.35, -1.0, .95), (0, 0, -.05), 18, (1, .95, .88), .9, .45, diff=False)
for q in ORANGE.node_tree.nodes:
    if q.type == 'BSDF_PRINCIPLED' and not q.inputs['Base Color'].is_linked: q.inputs['Base Color'].default_value = (.74, .135, .014, 1)
S.view_settings.exposure = -.22; S.render.motion_blur_shutter = .8
