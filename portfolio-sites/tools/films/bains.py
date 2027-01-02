# Salle de bains à carreler en direct dans la page : pour jour et soir, trois calculs (b : carreaux noirs, e : carreaux blancs mats, g : carreaux noirs brillants) + masque.
# La page additionne : image = b + couleur du carreau * (e - b)/0.8 + brillance * (g - b). Les coordonnées des carreaux se déduisent de la caméra (camera.json).
# blender -b --factory-startup -P bains.py -- --fmt large --l 1600 --ech 40 --sortie <dossier> --passes masque,jour-b,jour-e,jour-g,soir-b,soir-e,soir-g
import os
D_ = '/home/user/ArzaUI/portfolio-sites/tools/'; exec(open(D_ + 'atelier.py').read()); exec(open(D_ + 'films/ph_modele.py').read())
zM, zS = mat('zoneMur', (0, 0, 0), .1), mat('zoneSol', (0, 0, 0), .1)
platre = mat('platre', (.79, .76, .70), .85); Np, Lp, bp = nl(platre); qp = bruit(Np, Lp, coord(Np), 3.2, 8, .6); Lp.new(rampe(Np, Lp, qp, [(.3, (.74, .71, .65)), (.7, (.83, .80, .74))]), bp.inputs['Base Color']); relief(Np, Lp, bp, qp, .25, .012); plafond = mat('plafond', (.84, .83, .80), .9); chene = matiere('chene', 'oak_veneer_01', 1.2, .12, .002, ru=(.32, .6), teinte=(1., .80, .58), val=1.05)
email = mat('email', (.86, .86, .84), .12, Coat_Weight=.6, Coat_Roughness=.04); laiton = mat('laiton', (.80, .57, .27), .23, Metallic=1.); miroir = mat('miroir', (.93, .94, .94), .005, Metallic=1.); noir = mat('noir', (.02, .021, .022), .4); pierre = matiere('plan', 'marble_01', .9, .05, .001, ru=(.12, .3), sat=.35, val=1.25)
eponge = matiere('eponge', 'curly_teddy_natural', 2.6, .9, .010, sat=.1, val=1.5, teinte=(.98, .95, .90)); eponge2 = matiere('eponge2', 'curly_teddy_natural', 2.6, .9, .010, sat=.1, val=1.3, teinte=(.80, .42, .26))
X0, X1, H, Y, F = -2.2, 2.2, 2.6, 2., -3.5
def rect(nom, P, m): return objet(nom, P, [[0, 1, 2, 3]], m, lisse=False)
rect('murC', [(X0, Y, 0), (X1, Y, 0), (X1, Y, H), (X0, Y, H)], zM); rect('solC', [(X0, F, 0), (X1, F, 0), (X1, Y, 0), (X0, Y, 0)], zS)
boite('mD', (.2, Y - F + .4, H), platre, 0, pos=(X1 + .1, (Y + F) / 2, H / 2)); boite('mA', (X1 - X0 + .4, .2, H), platre, 0, pos=(0, F - .1, H / 2)); boite('pl', (X1 - X0 + .4, Y - F + .4, .1), plafond, 0, pos=(0, (Y + F) / 2, H + .05)); boite('derr', (X1 - X0 + .4, .1, H), noir, 0, pos=(0, Y + .12, H / 2))
W0, W1, WB, WH = .15, 1.42, .92, 2.28
for a, b, z0, z1 in ((F, W0, 0, H), (W1, Y + .2, 0, H), (W0, W1, 0, WB), (W0, W1, WH, H)): boite('mG', (.2, b - a, z1 - z0), platre, 0, pos=(X0 - .1, (a + b) / 2, (z0 + z1) / 2))
for y in (W0 + .02, (W0 + W1) / 2, W1 - .02): boite('men', (.05, .04, WH - WB), noir, .004, pos=(X0 - .08, y, (WB + WH) / 2))
for z in (WB + .02, 1.82, WH - .02): boite('tra', (.05, W1 - W0, .035), noir, .004, pos=(X0 - .08, (W0 + W1) / 2, z))
boite('appui', (.26, W1 - W0 + .06, .03), chene, .004, pos=(X0 - .02, (W0 + W1) / 2, WB))
# ---------- meuble, vasque, robinet, miroir ----------
xm = 1.06; boite('meuble', (1.36, .46, .34), chene, .006, 3, (xm, Y - .235, .66)); boite('fente', (1.362, .012, .008), noir, 0, pos=(xm, Y - .466, .665)); boite('ombre', (.008, .012, .33), noir, 0, pos=(xm, Y - .466, .66)); boite('plan', (1.40, .48, .028), pierre, .004, 3, (xm, Y - .242, .845))
V, Fa = tour([(1e-4, .010), (.09, .010), (.17, .030), (.212, .085), (.222, .136), (.219, .1405), (.213, .1395), (.203, .086), (.160, .040), (.05, .022), (1e-4, .021)], 128); v = objet('vasque', V, Fa, email); v.scale = (1.12, .86, 1); v.location = (xm, Y - .25, .855); cyl('bonde', .021, .006, laiton, 40, .002, (xm, Y - .25, .879))
def tuyau(P, ray, m=laiton, n=20, k=80): P = np.array(P, float); t = np.linspace(0, len(P) - 1, k); f = [courbe(range(len(P)), P[:, i]) for i in range(3)]; V, Fa = ruban(np.array([[h(x) for h in f] for x in t]), rond(ray, n)); return objet('tuyau', V, Fa, m)
def rosace(x, z, ra=.03, y=Y): o = cyl('ros', ra, .012, laiton, 56, .004); pose(o, (x, y - .006, z), (PI / 2, 0, 0))
rosace(xm, 1.13); tuyau([(xm, Y, 1.13), (xm, Y - .10, 1.131), (xm, Y - .19, 1.128), (xm, Y - .215, 1.108), (xm, Y - .217, 1.085)], .0115)
for s_ in (-1, 1): rosace(xm + s_ * .115, 1.13, .026); o = cyl('cr', .015, .05, laiton, 40, .004); pose(o, (xm + s_ * .115, Y - .035, 1.13), (PI / 2, 0, 0)); o = cyl('cr2', .0055, .085, laiton, 24, .003); pose(o, (xm + s_ * .115, Y - .052, 1.13), (0, PI / 2 + .3 * s_, 0))
o = cyl('miroir', .40, .010, miroir, 160, .001); pose(o, (xm, Y - .030, 1.70), (PI / 2, 0, 0)); a = np.linspace(0, 2 * PI, 161)[:-1]; V, Fa = tour([(.40 + .011 * math.cos(q), .018 * math.sin(q)) for q in np.linspace(0, 2 * PI, 18)], 160); o = objet('cadreM', V, Fa, laiton); pose(o, (xm, Y - .024, 1.70), (PI / 2, 0, 0))
EMS = lueur('globe', (1., .74, .46), 0.); OPA = mat('opale', (.88, .87, .84), .25)
G = []
for x in (xm - .60, xm + .60): rosace(x, 1.72, .042); tuyau([(x, Y, 1.72), (x, Y - .05, 1.72), (x, Y - .085, 1.735)], .008, k=30); G.append(sphere('globe', .075, OPA, 64, (x, Y - .115, 1.79)))
V, Fa = tour([(1e-4, .004), (.034, .004), (.038, .012), (.038, .120), (.034, .126), (.029, .121), (.029, .03), (1e-4, .026)], 72); go = objet('gobelet', V, Fa, eponge2.copy() and mat('gres', (.66, .34, .20), .5)); go.location = (xm + .43, Y - .2, .859); boite('savon', (.085, .055, .024), mat('savon', (.76, .72, .55), .45, Subsurface_Weight=.4), .010, 4, (xm - .42, Y - .24, .872))
# ---------- baignoire îlot ----------
def anneau(ax, by, z, n=120, k=2.5): t = np.arange(n) / n * 2 * PI; c, s = np.cos(t), np.sin(t); return np.stack([ax * np.sign(c) * np.abs(c) ** (2 / k), by * np.sign(s) * np.abs(s) ** (2 / k), np.full(n, z)], -1)
R_ = [(1e-3, 1e-3, .0), (.55, .235, .0), (.60, .275, .012), (.64, .305, .10), (.70, .345, .30), (.755, .378, .50), (.785, .398, .572), (.790, .402, .586), (.785, .398, .596), (.770, .385, .598), (.752, .368, .592), (.742, .358, .575), (.715, .335, .45), (.665, .295, .27), (.60, .245, .17), (.48, .17, .135), (.2, .07, .125), (1e-3, 1e-3, .124)]
V = np.concatenate([anneau(*q) for q in R_]); ba = objet('baignoire', V, grille(len(R_), 120), email); m = ba.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1; ba.location = (-1.06, 1.12, 0); ba.rotation_euler.z = .0
xr, yr = -.17, 1.18; cyl('pied', .045, .014, laiton, 56, .004, (xr, yr, .007)); tuyau([(xr, yr, 0), (xr, yr, .5), (xr, yr, .86), (xr - .03, yr, .945), (xr - .11, yr, .975), (xr - .20, yr, .955), (xr - .235, yr, .90), (xr - .237, yr, .86)], .0135, k=120); o = cyl('mel', .024, .09, laiton, 48, .006); pose(o, (xr, yr, .70), (0, PI / 2, 0)); o = cyl('man', .006, .09, laiton, 24, .003); pose(o, (xr + .05, yr, .745), (0, .25, 0))
se = boite('serv', (.34, .035, .42), eponge2, .016, 5, (-1.42, .704, .42)); se.rotation_euler = (-.11, 0, 0); boite('serv2', (.34, .13, .03), eponge2, .014, 5, (-1.42, .765, .615)); se2 = boite('serv3', (.34, .026, .20), eponge2, .012, 5, (-1.42, .838, .52)); se2.rotation_euler = (.12, 0, 0)
charge('wooden_stool_01', (.02, 1.62, 0), .4, .82)
print('TABOURET', max((o.matrix_world @ Vector(c)).z for o in bpy.data.objects if o.type == 'MESH' and 'stool' in o.name.lower() for c in o.bound_box) if any('stool' in o.name.lower() for o in bpy.data.objects) else '?', flush=True)
charge('potted_plant_02', (-1.86, 1.70, 0), .9, 1.02); charge('ceramic_vase_01', (-1.98, .5, WB + .015), .3, .5)
for i, (z, q) in enumerate(((.0, eponge), (.055, eponge2), (.11, eponge))): o = boite('pile' + str(i), (.30 - .01 * i, .22, .052), q, .022, 6, (.02, 1.62, float(K.get('tab', .40)) + .028 + z)); o.rotation_euler.z = .10 - .07 * i
tap = boite('tapis', (.95, .55, .018), eponge, .008, 4, (.98, .98, .010)); tap.rotation_euler.z = -.04
# ---------- lumières ----------
JOUR = [soleil((-.80, -.40, .47), 9.5, (1, .87, .68), .02), aire((X0 - .25, (W0 + W1) / 2, 1.62), (1.5, .8, .9), 1.25, 1.35, 105, (.78, .89, 1), brille=True), aire((.3, F + .3, 2.2), (0, 2, 1), 3, 1.4, 34, (1, .97, .92), brille=False)]
SOIR = [aire((X0 - .25, (W0 + W1) / 2, 1.62), (1.5, .8, .9), 1.25, 1.35, 9, (.30, .48, 1), brille=True), aire((.3, F + .3, 2.2), (0, 2, 1), 3, 1.4, 4, (1, .80, .58), brille=False)]
for x in (xm - .60, xm + .60): li = bpy.data.lights.new('gl', 'POINT'); li.energy = 18; li.shadow_soft_size = .076; li.color = (1, .73, .45); o = bpy.data.objects.new('gl', li); sc.collection.objects.link(o); o.location = (x, Y - .115, 1.79); SOIR.append(o)
for x in (-1.5, -.62): li = bpy.data.lights.new('sp', 'SPOT'); li.energy = 78; li.shadow_soft_size = .02; li.color = (1, .75, .49); li.spot_size = math.radians(64); li.spot_blend = .4; o = bpy.data.objects.new('sp', li); sc.collection.objects.link(o); o.location = (x, Y - .34, H - .03); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = visee(o.location, (x, Y - .16, 0)); SOIR.append(o); cyl('spot', .04, .02, noir, 32, pos=(x, Y - .34, H - .004))
CO.location = (.10, -3.15, 1.38); CO.rotation_quaternion = visee(CO.location, (.03, 2, 1.04)); CA.lens = 33.5; CA.sensor_width = 36; CA.sensor_fit = 'HORIZONTAL'; CA.dof.use_dof = False
cy.max_bounces = 8; cy.diffuse_bounces = 5; cy.glossy_bounces = 4; cy.sample_clamp_indirect = 5; cy.seed = 4
bpy.context.view_layer.update(); M_ = CO.matrix_world; json.dump({'pos': [round(x, 5) for x in CO.location], 'x': [round(M_[i][0], 6) for i in range(3)], 'y': [round(M_[i][1], 6) for i in range(3)], 'z': [round(M_[i][2], 6) for i in range(3)], 'th': round(18 / CA.lens, 6), 'mur': Y, 'salle': [X0, X1, H]}, open(f'{OUT}/camera.json', 'w'))
def zones(k):
    for m in (zM, zS): b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.8, .8, .8, 1) if k == 'e' else (0, 0, 0, 1); b.inputs['Roughness'].default_value = .075 if k == 'g' else .9; b.inputs['Specular IOR Level'].default_value = .5 if k == 'g' else 0
r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '16'; sc.view_settings.look = 'None'
for q in K.get('passes', 'jour-e').split(','):
    t = time.time()
    if q == 'masque':
        nm = mat('nm', (0, 0, 0), 1.); nm.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
        for o in list(sc.objects):
            if o.type == 'LIGHT': o.hide_render = True
            elif o.type == 'MESH' and o.name not in ('murC', 'solC'):
                for sl in o.material_slots: sl.link = 'OBJECT'; sl.material = nm
        BG.inputs[1].default_value = 0; BG.inputs[0].default_value = (0, 0, 0, 1); cy.use_denoising = False; cy.samples = 40; cy.use_adaptive_sampling = False
        for m, c in ((zM, (1, 0, 0, 1)), (zS, (0, 1, 0, 1))): b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Specular IOR Level'].default_value = 0; b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = 1
        r.filepath = f'{OUT}/masque.exr'; bpy.ops.render.render(write_still=True)
    else:
        h, k = q.split('-'); zones(k)
        for o in JOUR: o.hide_render = h != 'jour'
        for o in SOIR: o.hide_render = h != 'soir'
        EMS.node_tree.nodes['Emission'].inputs[1].default_value = 9.
        for o in G: o.data.materials.clear(); o.data.materials.append(EMS if h == 'soir' else OPA); o.visible_shadow = h != 'soir'
        monde((.62, .78, 1.) if h == 'jour' else (.02, .035, .09), 2.2 if h == 'jour' else 1.); r.filepath = f'{OUT}/{q}.exr'; bpy.ops.render.render(write_still=True)
    print('PASSE', q, round(time.time() - t, 1), 's', flush=True)
