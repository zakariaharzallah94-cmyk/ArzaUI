# Salon la nuit, un calcul par circuit électrique (lumière blanche : la page choisit la teinte et additionne)
# blender -b --factory-startup -P salon.py -- --fmt large --l 1920 --ech 48 --sortie <dossier> --circuits lune,entree,spots,lecture,niche,table,terrasse
import os
D_ = '/home/user/ArzaUI/portfolio-sites/tools/'; exec(open(D_ + 'atelier.py').read()); exec(open(D_ + 'films/ph_modele.py').read())
CIRC = {}; EM = {}
def allume(c, o): CIRC.setdefault(c, []).append(o); return o
def lampe(c, p, w, ray=.04, cible=None, ang=None, fondu=.5):
    li = bpy.data.lights.new(c, 'SPOT' if ang else 'POINT'); li.energy = w; li.shadow_soft_size = ray
    if ang: li.spot_size = math.radians(ang); li.spot_blend = fondu
    o = bpy.data.objects.new(c, li); sc.collection.objects.link(o); o.location = p
    if cible: o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = visee(p, cible)
    return allume(c, o)
def luit(c, f): m = lueur('em-' + c + str(len(EM)), (1, 1, 1), f); EM[m.name] = (c, f); return m
# ---------- matières ----------
mur = matiere('mur', 'white_plaster_02', .8, .22, .004, teinte=(1., .95, .86), val=1.35); sol = matiere('sol', 'herringbone_parquet', .62, .12, .002, ru=(.16, .5), teinte=(.92, .8, .68), val=.85)
plaf = mat('plaf', (.78, .76, .72), .85); boisM = matiere('chene', 'oak_veneer_01', 1.1, .1, .002, ru=(.3, .6), teinte=(.8, .62, .46), val=.8)
blanc = mat('blanc', (.8, .79, .76), .32); laiton = mat('laiton', (.83, .6, .28), .24, Metallic=1.); noir = mat('noir', (.02, .02, .022), .38); porc = mat('porc', (.86, .85, .81), .12, Coat_Weight=.6)
lin_ = matiere('lin', 'rough_linen', 2.4, .3, .004, teinte=(.86, .78, .66)); lin_.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = 0
tapisM = matiere('tapis', 'curly_teddy_natural', 1.4, .9, .012, teinte=(.62, .3, .16)); vertM = mat('vert', (.035, .075, .05), .6)
# ---------- pièce ----------
X0, X1, H, F = -3.55, 3.75, 2.72, -7.2
boite('sol', (X1 - X0, -F + .2, .1), sol, 0, pos=((X0 + X1) / 2, F / 2, -.05)); boite('plafond', (X1 - X0, -F + .2, .1), plaf, 0, pos=((X0 + X1) / 2, F / 2, H + .05))
def pan(a, b, z0, z1, m=mur, ep=.18, y=0): boite('mur', (b - a, ep, z1 - z0), m, 0, pos=((a + b) / 2, y + ep / 2, (z0 + z1) / 2))
P0, P1, PH_ = -2.92, -2.0, 2.12; N0, N1, NB, NH = 1.24, 1.98, .42, 2.24; V0, V1, VH = 2.3, 3.5, 2.24
pan(X0, P0, 0, H); pan(P0, P1, PH_, H); pan(P1, N0, 0, H); pan(N0, N1, 0, NB); pan(N0, N1, NH, H); pan(N1, V0, 0, H); pan(V0, V1, VH, H); pan(V1, X1, 0, H)
boite('murG', (.18, -F + .4, H), mur, 0, pos=(X0 - .09, F / 2, H / 2)); boite('murD', (.18, -F + .4, H), mur, 0, pos=(X1 + .09, F / 2, H / 2)); boite('murA', (X1 - X0, .18, H), mur, 0, pos=((X0 + X1) / 2, F - .09, H / 2))
for a, b in ((X0, P0 - .07), (P1 + .07, V0 - .06), (V1 + .06, X1)): boite('plinthe', (b - a, .016, .1), blanc, .004, pos=((a + b) / 2, -.008, .05))
for x in (P0 - .035, P1 + .035): boite('cadre', (.07, .04, PH_ + .07), blanc, .006, pos=(x, -.02, (PH_ + .07) / 2))
boite('cadre', (P1 - P0 + .14, .04, .07), blanc, .006, pos=((P0 + P1) / 2, -.02, PH_ + .035))
# niche à livres : quatre tablettes, un ruban lumineux sous chacune
boite('fondN', (N1 - N0, .02, NH - NB), boisM, 0, pos=((N0 + N1) / 2, .3, (NB + NH) / 2))
for x in (N0, N1): boite('joueN', (.022, .3, NH - NB), boisM, 0, pos=(x, .15, (NB + NH) / 2))
ZT = [NB, .88, 1.33, 1.78, NH]
for i, z in enumerate(ZT):
    boite('tab', (N1 - N0, .3, .028), boisM, .003, pos=((N0 + N1) / 2, .15, z))
    if i: boite('ruban', (N1 - N0 - .06, .012, .006), luit('niche', 14), 0, pos=((N0 + N1) / 2, .262, z - .018)); o = aire(((N0 + N1) / 2, .235, z - .022), ((N0 + N1) / 2, .2, z - 1), N1 - N0 - .08, .02, 5.5, brille=False); allume('niche', o)
xc = (N0 + N1) / 2
charge('book_encyclopedia_set_01', (N0 + .1, .16, ZT[1] + .014), 0, .92); charge('book_encyclopedia_set_01', (N0 + .06, .16, ZT[3] + .014), 0, .86); charge('ceramic_vase_01', (xc - .16, .15, ZT[2] + .014), .4, .86); charge('ceramic_vase_03', (xc + .06, .16, ZT[2] + .014), .4, .8); charge('antique_ceramic_vase_01', (xc + .17, .15, NB + .014), .4, .8); charge('book_encyclopedia_set_01', (xc + .02, .16, NB + .014), 0, .55); charge('ceramic_vase_03', (xc + .26, .15, ZT[3] + .014), 1, .62)
# entrée derrière la porte
boite('solE', (2.4, 2.9, .1), sol, 0, pos=(-2.6, 1.6, -.05)); boite('plE', (2.4, 2.9, .1), plaf, 0, pos=(-2.6, 1.6, H - .1)); pan(-3.8, -1.4, 0, H, matiere('murE', 'white_plaster_02', .8, .2, .004, teinte=(.5, .28, .17)), y=2.9); boite('mE1', (.1, 2.9, H), mur, 0, pos=(-3.72, 1.62, H / 2)); boite('mE2', (.1, 2.9, H), mur, 0, pos=(-1.5, 1.62, H / 2))
charge('side_table_01', (-2.55, 2.62, 0), 0, 1.15); charge('ceramic_vase_01', (-2.63, 2.62, .635), 0, .9); charge('hanging_picture_frame_02', (-2.5, 2.88, 1.62), 0, 1.0); sphere('globe', .13, luit('entree', 11), pos=(-2.46, 1.5, 2.22)); cyl('tige', .008, .36, laiton, 12, pos=(-2.46, 1.5, 2.5)); lampe('entree', (-2.46, 1.5, 2.05), 105, .13)
porte = boite('porte', (.9, .04, 2.09), blanc, .004); pose(porte, (P0 + .03 - .0, .55, 1.05), (0, 0, math.radians(82)))
# fenêtre et terrasse
for x in (V0, V1, (V0 + V1) / 2): boite('mont', (.055 if x != (V0 + V1) / 2 else .07, .07, VH), noir, .006, pos=(x, .06, VH / 2))
for z in (.03, VH - .03): boite('trav', (V1 - V0, .07, .06), noir, .006, pos=((V0 + V1) / 2, .06, z))
verre = mat('verre', (1, 1, 1), .0, Transmission_Weight=1., IOR=1.02); boite('vitre', (V1 - V0, .006, VH), verre, 0, pos=((V0 + V1) / 2, .06, VH / 2)).visible_shadow = False
boite('deck', (4.4, 3.4, .06), matiere('deck', 'wood_floor_deck', .7, .4, .006, val=.6), 0, pos=(3.2, 1.9, -.05)); boite('garde', (4.6, .05, .05), noir, .01, pos=(3.2, 3.5, 1.0))
for i in range(34): cyl('b', .008, 1.0, noir, 8, pos=(1.0 + i * .135, 3.5, .5))
charge('potted_plant_01', (2.62, 2.5, 0), .4, 1.0); charge('potted_plant_02', (3.55, 2.2, 0), 1.5, 1.05); boite('haie', (9, .3, 2.0), vertM, .1, pos=(3, 6.5, 0))
BU = luit('terrasse', 60); fil = []
for r_, (xa, xb, y, z, n) in enumerate(((1.7, 4.3, 1.5, 2.3, 9), (1.4, 4.7, 2.6, 2.15, 11), (1.2, 5.0, 3.4, 2.35, 12))):
    t = np.linspace(0, 1, 60); P = np.stack([xa + (xb - xa) * t, np.full(60, y), z - .42 * 4 * t * (1 - t)], -1); V, Fa = ruban(P, rond(.006, 6)); objet('fil', V, Fa, noir)
    for k in range(n): u = (k + .5) / n; q = (xa + (xb - xa) * u, y, z - .42 * 4 * u * (1 - u) - .05); sphere('amp', .021, BU, 12, q); (k % 3 == 1) and lampe('terrasse', (q[0], q[1], q[2] - .05), 5, .05)
# spots au plafond, au ras du mur
for x in (-1.28, -.36, .56): cyl('sp', .045, .02, noir, 24, pos=(x, -.42, H - .005)); cyl('spl', .03, .012, luit('spots', 26), 24, pos=(x, -.42, H - .013)); lampe('spots', (x, -.42, H - .03), 120, .018, (x, -.2, 0), 62, .35)
# salon
charge('sofa_02', (-.36, -.66, 0), 0, 1.34); charge('coffee_table_round_01', (-.3, -2.0, 0), .3, .82); boite('tapis', (2.9, 1.95, .02), tapisM, .008, pos=(-.3, -1.85, .01)); charge('ceramic_vase_01', (-.45, -1.95, .41), 1, .72); charge('book_encyclopedia_set_01', (-.18, -2.14, .41), 0, .5)
m = mat('toile', (.9, .86, .78), .8); N, Lk, b = nl(m); u = coord(N, 'Object'); w = bruit(N, Lk, u, 2.2, 3, .5, 1.4); w = w if hasattr(w, 'links') else w[0]
Lk.new(rampe(N, Lk, w, [(0, srgb('#e9dfcb')), (.42, srgb('#e9dfcb')), (.44, srgb('#d8602b')), (.53, srgb('#d8602b')), (.55, srgb('#1d3d4a')), (.63, srgb('#1d3d4a')), (.65, srgb('#e3b04b')), (1, srgb('#e3b04b'))]), b.inputs['Base Color']); boite('toile', (1.3, .03, .86), m, 0, pos=(-.36, -.03, 1.72))
for q in ((-.36, 1.72 + .445, 1.36, .03), (-.36, 1.72 - .445, 1.36, .03)): boite('cadT', (q[2], .055, q[3]), boisM, .003, pos=(q[0], -.03, q[1]))
for x in (-1.025, .305): boite('cadT', (.03, .055, .9), boisM, .003, pos=(x, -.03, 1.72))
charge('mid_century_lounge_chair', (-1.98, -1.75, 0), math.radians(34), .95); charge('potted_plant_01', (.98, -.42, 0), .8, .86)
# lampadaire de lecture : socle, tige courbée, abat-jour
xl, yl = -2.72, -1.15; cyl('soc', .14, .025, noir, 48, .005, pos=(xl, yl, .013)); t = np.linspace(0, 1, 60); P = np.stack([xl + .34 * np.clip((t - .7) / .3, 0, 1) ** 1.6, np.full(60, yl) - .1 * np.clip((t - .7) / .3, 0, 1) ** 1.6, 1.62 * np.sin(t * PI / 2 * .98 + .0) ** .9], -1); V, Fa = ruban(P, rond(.009, 12)); objet('tig', V, Fa, laiton)
xa, ya, za = P[-1]; V, Fa = tour([(.055, .16), (.075, .155), (.155, 0), (.15, 0), (.07, .15), (.05, .152)], 64); a = objet('abat', V, Fa[:, ::-1], noir); a.location = (xa, ya, za - .14); sphere('amL', .038, luit('lecture', 48), 24, (xa, ya, za - .07)); lampe('lecture', (xa, ya, za - .09), 62, .035)
# table et deux suspensions
charge('round_wooden_table_01', (2.2, -1.75, 0), .2, .76); charge('dining_chair_02', (1.42, -1.5, 0), math.radians(-112), 1.0); charge('dining_chair_02', (2.62, -.98, 0), math.radians(165), 1.0); charge('antique_ceramic_vase_01', (2.27, -1.7, .762), 0, .62); charge('ceramic_vase_03', (1.98, -1.9, .762), 0, .45)
for x, y, z in ((1.95, -1.7, 2.93), (2.5, -1.75, 2.75)): charge('hanging_industrial_lamp', (x, y, z), .3, .78); lampe('table', (x, y, z - 1.075), 52, .04, (x, y, 0), 172, .25); lampe('table', (x, y, z - .9), 3, .03)
# interrupteur en porcelaine à côté de la porte
cyl('intA', .05, .014, porc, 64, .004, pos=(0, 0, 0)).name = 'intA'; pose(bpy.data.objects['intA'], (-1.74, -.008, 1.14), (PI / 2, 0, 0)); o = cyl('intB', .02, .02, laiton, 32, .003); pose(o, (-1.74, -.02, 1.14), (PI / 2, 0, 0)); o = cyl('intC', .006, .04, laiton, 16, .003); pose(o, (-1.74, -.04, 1.15), (PI / 2 - .5, 0, 0))
# lune : lumière bleue par la fenêtre, un peu d'air
allume('lune', aire((4.9, 4.4, 4.2), (1.6, -2.4, 0), 1.2, 1.2, 520, (.42, .62, 1.), brille=False)); allume('lune', aire((-.2, -6.6, 2.4), (0, 0, 1), 3, 1.4, 5, (.4, .58, 1.), brille=False))
monde((.012, .02, .045), 1.)
CO.location = (.12, -6.15, 1.36); CO.rotation_quaternion = visee(CO.location, (.12, 0, 1.24)); CA.lens = 31.2; CA.dof.use_dof = False
cy.max_bounces = 7; cy.diffuse_bounces = 4; cy.glossy_bounces = 3; cy.sample_clamp_indirect = 4
GL = [(b.inputs['Emission Strength'], b.inputs['Emission Strength'].default_value) for m in bpy.data.materials if m.use_nodes for b in m.node_tree.nodes if b.type == 'BSDF_PRINCIPLED' and b.inputs['Emission Strength'].default_value and (b.inputs['Emission Color'].is_linked or max(b.inputs['Emission Color'].default_value[:3]) > .01)]; print('lampes allumées dans les modèles', len(GL), [v for _, v in GL], flush=True)
r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '16'; sc.view_settings.look = 'None'
if K.get('blend'): bpy.ops.wm.save_as_mainfile(filepath=K['blend'])
if K.get('prof'):
    m = bpy.data.materials.new('prof'); m.use_nodes = True; N = m.node_tree.nodes; Lk = m.node_tree.links; N.clear(); e = N.new('ShaderNodeEmission'); c = N.new('ShaderNodeCameraData'); d = N.new('ShaderNodeMath'); d.operation = 'DIVIDE'; d.inputs[0].default_value = 1.; Lk.new(c.outputs['View Z Depth'], d.inputs[1]); Lk.new(d.outputs[0], e.inputs[1]); Lk.new(e.outputs[0], N.new('ShaderNodeOutputMaterial').inputs[0])
    sc.view_layers[0].material_override = m; cy.max_bounces = 0; cy.samples = 12; cy.use_denoising = False; BG.inputs[1].default_value = 0; r.filepath = f'{OUT}/prof.exr'; bpy.ops.render.render(write_still=True); print('PROFONDEUR', flush=True); sys.exit()
for g in K.get('circuits', 'lune,entree,spots,lecture,niche,table,terrasse').split(','):
    t = time.time()
    for c, l in CIRC.items():
        for o in l: o.hide_render = c != g and g != 'tout'
    for n, (c, f) in EM.items(): bpy.data.materials[n].node_tree.nodes['Emission'].inputs[1].default_value = f if c == g or g == 'tout' else 0
    for e, v in GL: e.default_value = v if g in ('table', 'tout') else 0
    BG.inputs[1].default_value = 1. if g in ('lune', 'tout') else 0.
    r.filepath = f'{OUT}/{g}.exr'; bpy.ops.render.render(write_still=True); print('CIRCUIT', g, round(time.time() - t, 1), 's', flush=True)
