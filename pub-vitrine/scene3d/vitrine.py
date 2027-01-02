# Devanture de boutique la nuit, rue mouillée : une image par lumière (lumière blanche ou teintée), additionnées ensuite par ../film.py
# blender -b --factory-startup -P vitrine.py -- --fmt haut --l 1296 --ech 40 --sortie <dossier> --circuits rue,enseigne,vitrine,boutique,ardoise,neon [--mot "TA BOÎTE"] [--cadre x0,x1,y0,y1]
import os
D_ = '/home/user/ArzaUI/portfolio-sites/tools/'; exec(open(D_ + 'atelier.py').read()); exec(open(D_ + 'films/ph_modele.py').read())
ICI = os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('-P') + 1])) if '-P' in sys.argv else '.'
CIRC, EM = {}, {}
def allume(c, o): CIRC.setdefault(c, []).append(o); return o
def lampe(c, p, w, ray=.04, cible=None, ang=None, fondu=.5, coul=(1, .76, .5)):
    li = bpy.data.lights.new(c, 'SPOT' if ang else 'POINT'); li.energy = w; li.shadow_soft_size = ray; li.color = coul
    if ang: li.spot_size = math.radians(ang); li.spot_blend = fondu
    o = bpy.data.objects.new(c, li); sc.collection.objects.link(o); o.location = p
    if cible: o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = visee(p, cible)
    return allume(c, o)
def luit(c, f, coul=(1, .74, .46)): m = lueur('em-' + c + str(len(EM)), coul, f); EM[m.name] = (c, f); return m
def tuyau(P, ray, m, n=14, k=60): P = np.array(P, float); t = np.linspace(0, len(P) - 1, k); f = [courbe(range(len(P)), P[:, i]) for i in range(3)]; V, Fa = ruban(np.array([[h(x) for h in f] for x in t]), rond(ray, n)); return objet('tuyau', V, Fa, m)
# ---------- matières ----------
peint = mat('peint', (.012, .055, .068), .30, Coat_Weight=.35, Coat_Roughness=.12); N, Lk, b = nl(peint); q = bruit(N, Lk, coord(N), 9, 6, .6); relief(N, Lk, b, q, .10, .004)
creme = mat('creme', (.80, .72, .55), .34, Coat_Weight=.3); laiton = mat('laiton', (.80, .56, .26), .25, Metallic=1.); noir = mat('noir', (.015, .015, .017), .42); chene = matiere('chene', 'oak_veneer_01', 1.1, .12, .002, ru=(.35, .6), teinte=(.95, .72, .5), val=.95)
mur = matiere('murH', 'plastered_stone_wall', .42, .75, .03, teinte=(1., .93, .84), val=.9); pierre = matiere('pierre', 'white_plaster_rough_01', .8, .5, .012, teinte=(.95, .88, .78), val=.8); volet = mat('volet', (.10, .15, .15), .5)
interieur = matiere('interieur', 'white_plaster_02', .8, .2, .004, teinte=(1., .80, .62), val=1.2); parquet = matiere('parquet', 'herringbone_parquet', .7, .12, .002, ru=(.2, .5), teinte=(.95, .8, .64), val=.9); vitre = mat('vitre', (1, 1, 1), .0, Transmission_Weight=1., IOR=1.45)
# pavés mouillés : creux remplis d'eau, dos des pavés humides
pave = matiere('pave', 'cobblestone_floor_04', .42, .0, .0, val=.42, sat=.7); N, Lk, b = nl(pave); v = vmul(N, Lk, coord(N, 'Object'), .42); hh = image_(N, Lk, v, ph('cobblestone_floor_04', 'Displacement'), True); fl = bruit(N, Lk, coord(N, 'Object'), .55, 3, .5); eau = plage(N, Lk, ma(N, Lk, 'SUBTRACT', ma(N, Lk, 'MULTIPLY', fl, 1.6), hh), .06, .22)
b.inputs['Coat Weight'].default_value = 0; Lk.new(ma(N, Lk, 'ADD', ma(N, Lk, 'MULTIPLY', ma(N, Lk, 'SUBTRACT', 1., eau), .27), .035), b.inputs['Roughness']); b.inputs['IOR'].default_value = 1.6
rl = N.new('ShaderNodeBump'); rl.inputs['Distance'].default_value = .05; Lk.new(hh, rl.inputs['Height']); Lk.new(ma(N, Lk, 'MULTIPLY', ma(N, Lk, 'SUBTRACT', 1., eau), .75), rl.inputs['Strength']); Lk.new(rl.outputs[0], b.inputs['Normal'])
# ---------- rue ----------
boite('rue', (12, 9, .1), pave, 0, pos=(0, -4.5 - .55, -.17)); boite('trottoir', (12, .62, .16), matiere('bord', 'white_plaster_rough_02', .7, .5, .01, ru=(.12, .4), val=.42), .02, 3, (0, -.31, -.09))
# ---------- façade ----------
XA, XB, HF = -1.62, 1.62, 3.12
boite('haut', (9, .4, 4.4), mur, 0, pos=(0, .20, HF + 2.2))
for s_ in (-1, 1): boite('cote', (.28, .4, HF), mur, 0, pos=(s_ * (1.62 + .14), .2, HF / 2)); boite('pilastre', (.22, .16, 2.62), peint, .012, 3, (s_ * 1.51, -.06, 1.31)); boite('panp', (.12, .02, 2.0), peint, .006, 2, (s_ * 1.51, -.145, 1.42)); boite('base', (.25, .19, .42), peint, .012, 3, (s_ * 1.51, -.065, .21))
boite('bandeau', (3.24, .16, .56), peint, .010, 3, (0, -.06, 2.76)); boite('corniche', (3.46, .34, .07), peint, .016, 3, (0, -.10, 3.085)); boite('corn2', (3.36, .24, .05), peint, .012, 3, (0, -.08, 3.03)); boite('corn3', (3.30, .20, .035), peint, .008, 2, (0, -.075, 2.485)); boite('zinc', (3.50, .38, .012), mat('zinc', (.25, .27, .28), .35, Metallic=1.), .003, 2, (0, -.10, 3.126))
def cadre(x0, x1, z0, z1, e=.055, y=.02, p=.07, m=peint):
    boite('c', (x1 - x0, p, e), m, .006, 2, ((x0 + x1) / 2, y, z0 + e / 2)); boite('c', (x1 - x0, p, e), m, .006, 2, ((x0 + x1) / 2, y, z1 - e / 2))
    for x in (x0 + e / 2, x1 - e / 2): boite('c', (e, p, z1 - z0), m, .006, 2, (x, y, (z0 + z1) / 2))
W0, W1 = -1.40, .52; D0, D1 = .60, 1.40
boite('soub', (W1 - W0, .12, .46), peint, .008, 2, ((W0 + W1) / 2, .0, .23)); boite('soub2', (W1 - W0 - .24, .02, .24), peint, .008, 2, ((W0 + W1) / 2, -.066, .24)); boite('appui', (W1 - W0 + .06, .20, .05), peint, .012, 3, ((W0 + W1) / 2, -.04, .485)); cadre(W0, W1, .50, 2.47); boite('gl', (W1 - W0 - .1, .008, 1.88), vitre, 0, pos=((W0 + W1) / 2, .02, 1.485)).visible_shadow = False
boite('poteau', (.09, .14, 2.48), peint, .010, 3, (.56, -.02, 1.24)); cadre(D0, D1, .02, 2.05, .10, .03, .05); cadre(D0, D1, 2.07, 2.47, .05, .03); boite('soubP', (D1 - D0 - .18, .04, .62), peint, .008, 2, ((D0 + D1) / 2, .03, .42)); boite('soubP2', (D1 - D0 - .30, .02, .44), peint, .008, 2, ((D0 + D1) / 2, .005, .42))
for z0, z1 in ((.74, 1.95), (2.12, 2.42)): boite('gl2', (D1 - D0 - .18, .008, z1 - z0), vitre, 0, pos=((D0 + D1) / 2, .03, (z0 + z1) / 2)).visible_shadow = False
tuyau([(D0 + .05, -.03, .98), (D0 + .05, -.075, 1.0), (D0 + .05, -.08, 1.12), (D0 + .05, -.075, 1.24), (D0 + .05, -.03, 1.26)], .011, laiton); boite('seuil', (.9, .34, .05), pierre, .01, 2, ((D0 + D1) / 2, -.12, .015)); cyl('cloche', .035, .05, laiton, 40, .012, (D0 + .16, .16, 1.93))
# étage : fenêtre et volets, montés de 1,35 m pour laisser un mur nu au texte du film
AV = set(bpy.data.objects)
for x in (-.98, .98): boite('vol', (.46, .05, 1.62), volet, .006, 2, (x, -.035, 4.62)); [boite('lame', (.36, .012, .034), volet, .003, 1, (x, -.062, 3.92 + .062 * i)) for i in range(24)]
boite('encadre', (1.52, .10, .10), pierre, .010, 2, (0, -.02, 3.80)); boite('linteau', (1.52, .06, .16), pierre, .010, 2, (0, -.01, 5.50)); boite('trou', (1.30, .02, 1.60), mat('noirF', (.004, .005, .008), .05), 0, pos=(0, -.004, 4.63)); cadre(-.66, .66, 3.84, 5.43, .05, -.012, .03, pierre); boite('croisee', (.05, .035, 1.6), pierre, .004, 2, (0, -.016, 4.63)); boite('croisee', (1.3, .03, .035), pierre, .004, 2, (0, -.016, 4.98))
for o in set(bpy.data.objects) - AV:
    if not o.parent: o.location.z += 1.35
o = tuyau([(1.77, -.06, 7.2), (1.77, -.06, 3.0), (1.77, -.06, .1)], .045, mat('zinc2', (.2, .21, .22), .4, Metallic=1.)); charge('planter_box_01', (0, -.10, 5.21), 0, .62)
# ---------- enseigne : lettres en relief, trois lampes col de cygne ----------
MOT = K.get('mot', 'TA BOÎTE'); po = bpy.data.fonts.load(ICI + '/Rammetto.ttf'); cu = bpy.data.curves.new('mot', 'FONT'); cu.font = po; cu.body = MOT; cu.align_x = 'CENTER'; cu.align_y = 'BOTTOM_BASELINE'; cu.extrude = .016; cu.bevel_depth = .004; cu.bevel_resolution = 2; cu.size = float(K.get('taille', .60)); lo = bpy.data.objects.new('mot', cu); sc.collection.objects.link(lo); lo.data.materials.append(creme); lo.rotation_euler = (PI / 2, 0, 0); lo.location = (0, -.160, 2.555); bpy.context.view_layer.update(); lw = lo.dimensions.x; print('MOT', MOT, round(lw, 2), flush=True)
if lw > 2.72: lo.scale = (2.72 / lw,) * 3
for x in (-1.0, 0, 1.0):
    cyl('ros', .035, .02, laiton, 40, .004, (0, 0, 0)).name = f'ros{x}'; pose(bpy.data.objects[f'ros{x}'], (x, -.22, 3.17), (0, 0, 0)); tuyau([(x, -.22, 3.17), (x, -.24, 3.36), (x, -.40, 3.44), (x, -.56, 3.36), (x, -.60, 3.24)], .011, laiton)
    V, Fa = tour([(.022, .13), (.030, .125), (.045, .09), (.105, .02), (.118, .0), (.113, .0), (.098, .02), (.040, .085), (.02, .10)], 64); a = objet('abat', V, Fa[:, ::-1], laiton); pose(a, (x, -.605, 3.12), (-.50, 0, 0)); sphere('amp', .032, luit('enseigne', 70), 24, (x, -.592, 3.15)); lampe('enseigne', (x, -.585, 3.12), 13, .03, (x, -.10, 2.62), 150, .5)
# ---------- intérieur ----------
boite('solI', (3.6, 3.2, .1), parquet, 0, pos=(0, 1.75, -.03)); boite('fondI', (3.6, .1, 2.8), interieur, 0, pos=(0, 3.3, 1.4)); boite('plI', (3.6, 3.2, .1), interieur, 0, pos=(0, 1.8, 2.75))
for s_ in (-1, 1): boite('muI', (.1, 3.2, 2.8), interieur, 0, pos=(s_ * 1.75, 1.8, 1.4))
for z in (.95, 1.42, 1.89): boite('etag', (2.5, .28, .035), chene, .004, 2, (-.25, 3.12, z))
for i, (n, x, z, e) in enumerate((('ceramic_vase_01', -1.25, .97, .62), ('ceramic_vase_04', -.95, .97, .6), ('book_encyclopedia_set_01', -.6, .97, .8), ('brass_vase_03', .1, .97, .7), ('ceramic_vase_03', .55, .97, .7), ('book_encyclopedia_set_01', -1.3, 1.44, .8), ('ceramic_vase_03', -.7, 1.44, .75), ('ceramic_vase_01', -.35, 1.44, .55), ('wicker_basket_01', .25, 1.44, .7), ('potted_plant_04', .75, 1.44, .5), ('ceramic_vase_04', -1.1, 1.91, .55), ('brass_vase_03', -.5, 1.91, .6), ('book_encyclopedia_set_01', 0, 1.91, .75))): charge(n, (x, 3.12, z), i * .7 if 'book' not in n else 0, e)
boite('comptoir', (1.15, .5, .95), chene, .012, 3, (.35, 2.15, .47)); boite('comptoir2', (1.25, .58, .04), pierre, .008, 3, (.35, 2.15, .97)); charge('potted_plant_01', (-1.35, 2.5, .02), .6, .75)
for x, y in ((-.75, 1.5), (.15, 1.7), (1.0, 1.4)): cyl('fil', .004, .75, noir, 8, pos=(x, y, 2.35)); V, Fa = tour([(.02, .15), (.05, .14), (.13, .02), (.135, 0), (.13, 0), (.045, .125), (.02, .135)], 64); a = objet('susp', V, Fa[:, ::-1], laiton); a.location = (x, y, 1.86); sphere('ampI', .045, luit('boutique', 34), 24, (x, y, 1.89)); lampe('boutique', (x, y, 1.84), 46, .05)
allume('boutique', aire((0, 1.7, 2.65), (0, 1.8, 0), 2.6, 2.2, 34, (1, .78, .54), brille=False))
# vitrine : estrade, trois photos encadrées (nos vraies images), plante
boite('estrade', (1.86, .62, .08), chene, .008, 3, (-.44, .40, .50)); IM = '/home/user/ArzaUI/portfolio-sites/'; PH3 = [('photo-a.png', -1.02, .62, .74), ('photo-b.png', -.40, .56, .92), ('photo-c.png', .20, .56, .72)]
for i, (f, x, w, h) in enumerate(PH3):
    mp = bpy.data.materials.new('photo' + str(i)); mp.use_nodes = True; N = mp.node_tree.nodes; bb = N['Principled BSDF']; t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{ICI}/{f}'); mp.node_tree.links.new(t.outputs[0], bb.inputs['Base Color']); bb.inputs['Roughness'].default_value = .45
    y = .36 + .10 * (i % 2); z = .545 + h / 2 + (.20 if i == 1 else .02); g = vide('g', (x, y, z)); g.rotation_euler = (-.09, 0, (.10, 0, -.12)[i]); pl = objet('photo', [(-w / 2, -.016, -h / 2), (w / 2, -.016, -h / 2), (w / 2, -.016, h / 2), (-w / 2, -.016, h / 2)], [[0, 1, 2, 3]], mp, lisse=False, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); pl.parent = g; cd = boite('cadreP', (w + .05, .025, h + .05), laiton if i == 1 else noir, .004, 2, (0, 0, 0)); cd.parent = g
    if i == 1: boite('socle', (.34, .26, .17), pierre, .008, 2, (x, y + .02, .62))
    lampe('vitrine', (x, .16, 2.36), 40, .02, (x, y, z), 54, .5, (1, .84, .64)); cyl('spotv', .034, .07, noir, 32, .004, (x, .16, 2.42)); sphere('spv', .02, luit('vitrine', 60, (1, .86, .68)), 16, (x, .155, 2.375))
charge('ceramic_vase_04', (-.70, .20, .54), .3, .52); charge('brass_vase_03', (-.08, .20, .54), .8, .5)
# ---------- ardoise sur le trottoir, banc et plante ----------
charge('standing_chalkboard_01', (-1.27, -1.55, -.12), float(K.get('tourne', .20)), float(K.get('ard', .84)))
charge('potted_plant_02', (1.52, -.36, -.01), 1.2, .72); lampe('ardoise', (-1.55, -3.0, 3.1), 260, .05, (-1.27, -1.55, .5), 26, .55, (1, .85, .66))
# ---------- néon sur la porte : combiné de téléphone ----------
NE = luit('neon', 5.5, (1, .055, .035)); xn, zn = 1.0, 1.42; TT = np.linspace(0, 1, 40)
def arcn(P, m=NE, r_=.0085): return tuyau([(xn + x, -.012, zn + z) for x, z in P], r_, m, 12, 90)
arcn([(-.19, .16), (-.235, .10), (-.215, .0), (-.13, -.13), (.0, -.22), (.10, -.235), (.165, -.19), (.17, -.165), (.10, -.105), (.065, -.105), (.03, -.13), (-.06, -.065), (-.125, .025), (-.10, .06), (-.105, .10), (-.165, .165), (-.19, .16)]); arcn([(-.02, .06), (.03, .045), (.06, .0)]); arcn([(.0, .14), (.09, .11), (.14, .02)]); arcn([(.02, .22), (.16, .17), (.22, .04)])
allume('neon', aire((xn, -.10, zn), (xn, -2, zn - .3), .4, .4, 9, (1, .10, .06), brille=False)); allume('neon', aire((xn, .10, zn), (xn, 2, zn), .4, .4, 5, (1, .10, .06), brille=False))
# ---------- les voisins, toujours allumés ----------
for s_, teint, fond_, coul in ((-1, (.42, .055, .035), (.95, .62, .34), (1, .72, .42)), (1, (.52, .30, .06), (.92, .74, .52), (1, .80, .56))):
    pv = mat('voisin' + str(s_), teint, .34, Coat_Weight=.3); xa, xb = 1.90, 5.0; X = lambda a: s_ * a
    boite('vb', (xb - xa, .16, .60), pv, .010, 3, (X((xa + xb) / 2), -.06, 2.78)); boite('vc', (xb - xa + .08, .32, .07), pv, .014, 3, (X((xa + xb) / 2), -.10, 3.11)); boite('vs', (xb - xa, .14, .52), pv, .010, 3, (X((xa + xb) / 2), -.02, .26)); boite('vp', (.18, .16, 2.5), pv, .010, 3, (X(xa + .09), -.05, 1.25)); boite('vm', (.06, .08, 1.95), pv, .006, 2, (X(3.35), .0, 1.5)); boite('vh', (xb - xa, .10, .07), pv, .006, 2, (X((xa + xb) / 2), .0, 2.44)); boite('va', (xb - xa, .18, .05), pv, .008, 2, (X((xa + xb) / 2), -.05, .54))
    boite('gv', (xb - xa - .2, .008, 1.86), vitre, 0, pos=(X((xa + xb) / 2 + .1), .01, 1.49)).visible_shadow = False
    fd = mat('fondV' + str(s_), fond_, .8); boite('vf', (xb - xa + .4, .1, 3), fd, 0, pos=(X((xa + xb) / 2), 1.6, 1.4)); boite('vsol', (xb - xa + .4, 1.7, .1), chene, 0, pos=(X((xa + xb) / 2), .85, .45)); boite('vpl', (xb - xa + .4, 1.7, .1), fd, 0, pos=(X((xa + xb) / 2), .85, 2.62)); boite('vj', (.08, 1.6, 2.6), fd, 0, pos=(X(xa + .02), .9, 1.4))
    for z in (1.05, 1.55, 2.05): boite('ve', (xb - xa - .2, .28, .035), chene, .004, 2, (X((xa + xb) / 2 + .1), 1.36, z))
    for i, (n, x, z, e) in enumerate((('wicker_basket_01', 2.45, .5, .95), ('ceramic_vase_01', 2.36, 1.07, .75), ('ceramic_vase_04', 2.72, 1.07, .75), ('brass_vase_03', 2.42, 1.57, .8), ('book_encyclopedia_set_01', 2.62, 1.57, .85), ('ceramic_vase_03', 2.5, 2.07, .7)) if s_ < 0 else (('potted_plant_02', 2.62, .5, .9), ('potted_plant_04', 2.40, 1.07, .55), ('ceramic_vase_03', 2.78, 1.07, .8), ('potted_plant_04', 2.66, 1.57, .5), ('ceramic_vase_01', 2.36, 1.57, .6), ('brass_vase_03', 2.6, 2.07, .8))): charge(n, (X(x), 1.36 if z > .6 else .62, z), i, e)
    lampe('rue', (X(2.75), .62, 2.42), 62, .06, coul=coul); allume('rue', aire((X(3.4), .9, 2.5), (X(3.4), .9, 0), 2.2, 1., 60, coul, brille=False)); cyl('vfil', .004, .3, noir, 8, pos=(X(2.62), .45, 2.42)); sphere('vamp', .075, luit('rue', 9, coul), 32, (X(2.62), .45, 2.22)); lampe('rue', (X(2.62), .3, 2.2), 16, .075, coul=coul)
# ---------- lumière de la rue ----------
allume('rue', aire((-4.5, -5.5, 7.5), (0, 0, 1.6), 1.6, 1.6, 135, (.45, .60, 1.), brille=True)); lampe('rue', (0, -7.4, 6.4), 150, .12, (0, 0, 2.7), 40, .9, coul=(.62, .74, 1.)).visible_glossy = False
CO.location = (.0, -9.6, 1.62); CO.rotation_quaternion = visee(CO.location, (0, 0, 1.42)); CA.lens = 25.4; CA.sensor_width = 36; CA.dof.use_dof = False
cy.max_bounces = 8; cy.diffuse_bounces = 3; cy.glossy_bounces = 4; cy.transmission_bounces = 6; cy.sample_clamp_indirect = 4; cy.seed = 7; cy.caustics_reflective = False; cy.caustics_refractive = False
r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '16'; sc.view_settings.look = 'None'
if K.get('cadre'): r.use_border = True; r.use_crop_to_border = False; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = [float(x) for x in K['cadre'].split(',')]
monde((.10, .16, .34), .10)
if K.get('blend'): bpy.ops.wm.save_as_mainfile(filepath=K['blend'])
if K.get('prof'):
    m = bpy.data.materials.new('prof'); m.use_nodes = True; N = m.node_tree.nodes; Lk = m.node_tree.links; N.clear(); e = N.new('ShaderNodeEmission'); c = N.new('ShaderNodeCameraData'); d = N.new('ShaderNodeMath'); d.operation = 'DIVIDE'; d.inputs[0].default_value = 1.; Lk.new(c.outputs['View Z Depth'], d.inputs[1]); Lk.new(d.outputs[0], e.inputs[1]); Lk.new(e.outputs[0], N.new('ShaderNodeOutputMaterial').inputs[0])
    sc.view_layers[0].material_override = m; cy.max_bounces = 0; cy.samples = 12; cy.use_denoising = False; BG.inputs[1].default_value = 0; r.filepath = f'{OUT}/prof.exr'; bpy.ops.render.render(write_still=True); print('PROFONDEUR', flush=True); sys.exit()
for g in K.get('circuits', 'rue,enseigne,vitrine,boutique,ardoise,neon').split(','):
    t = time.time()
    for c, l in CIRC.items():
        for o in l: o.hide_render = c != g and g != 'tout'
    for n, (c, f) in EM.items(): bpy.data.materials[n].node_tree.nodes['Emission'].inputs[1].default_value = f if c == g or g == 'tout' else 0
    BG.inputs[1].default_value = .10 if g in ('rue', 'tout') else 0.
    r.filepath = f'{OUT}/{g}{K.get("suf", "")}.exr'; bpy.ops.render.render(write_still=True); print('CIRCUIT', g, round(time.time() - t, 1), 's', flush=True)
