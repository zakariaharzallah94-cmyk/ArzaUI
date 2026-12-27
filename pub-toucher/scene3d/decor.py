# Le téléphone debout sur l'établi, devant un vrai mur : une image par lumière (fenêtre, ampoule, écran), additionnées ensuite par ../film.py
# blender -b --factory-startup -P decor.py -- --fmt haut --l 1440 --ech 40 --sortie <dossier> [--mur platre|carreaux] [--circuits fenetre,ampoule,ecran] [--suf -c]
import os
D_ = '/home/user/ArzaUI/portfolio-sites/tools/'; exec(open(D_ + 'atelier.py').read()); exec(open(D_ + 'films/ph_modele.py').read())
MODELES = '/home/user/pub3d/toucher/ph'; CIRC, EM = {}, {}
def allume(c, o): CIRC.setdefault(c, []).append(o); return o
def luit(c, f, coul): m = lueur('em-' + c + str(len(EM)), coul, f); EM[m.name] = (c, f); return m
MUR = K.get('mur', 'platre'); YM = .15
# ---------- établi et mur ----------
bois = matiere('bois', 'oak_veneer_01', 2.2, .30, .0008, ru=(.34, .60), teinte=(.92, .74, .55), val=.72); boite('etabli', (1.6, 1.0, .04), bois, .003, 3, (0, -.30, -.02))
if MUR == 'platre': m = matiere('mur', 'painted_plaster_wall', 1.7, .55, .0022, ru=(.55, .85), teinte=(1., .95, .88), val=1.15); boite('mur', (2.4, .04, 1.6), m, 0, pos=(0, YM + .02, .7))
else:   # carreaux émaillés posés à la main : légers défauts d'aplomb, joints clairs
    boite('mur', (2.4, .04, 1.6), mat('joint', (.62, .60, .55), .85), 0, pos=(0, YM + .02, .7)); P = .0205; em = mat('email', (.014, .085, .058), .10, Coat_Weight=.6, Coat_Roughness=.03); N, Lk, b = nl(em); h = N.new('ShaderNodeHueSaturation'); h.inputs['Color'].default_value = (.014, .085, .058, 1); Lk.new(plage(N, Lk, alea(N), 0, 1, .62, 1.75, False), h.inputs['Value']); Lk.new(plage(N, Lk, alea(N), 0, 1, .47, .53, False), h.inputs['Hue']); Lk.new(h.outputs[0], b.inputs['Base Color']); q = bruit(N, Lk, coord(N), 130, 3, .5); relief(N, Lk, b, q, .30, .0010)
    for i in range(-16, 17):
        for j in range(0, 26): o = boite('car', (P - .0016, .006, P - .0016), em, .0011, 3, (i * P, YM - .002 + rnd.normal(0, .0003), .006 + (j + .5) * P)); o.rotation_euler = (rnd.normal(0, .010), rnd.normal(0, .004), rnd.normal(0, .010))
# ---------- téléphone sur son support en noyer ----------
LT, HT, ET, Z0 = .0716, .1497, .0080, .0125; coque = mat('coque', (.035, .036, .040), .28, Metallic=.9); verre = mat('verre', (.0015, .0015, .002), .045); noyer = matiere('noyer', 'walnut_veneer', 9., .15, .0004, ru=(.35, .55), val=1.1)
def plaque(nom, l, h, e, ray, m, y, bev=.0011):
    a = np.linspace(0, PI / 2, 14); q = np.concatenate([np.stack([cx * (l / 2 - ray) + ray * np.cos(a + k * PI / 2), cz * (h / 2 - ray) + ray * np.sin(a + k * PI / 2)], -1) for k, (cx, cz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1)))]); n = len(q); cu = bpy.data.curves.new(nom, 'CURVE'); cu.dimensions = '2D'; s = cu.splines.new('POLY'); s.points.add(n - 1)
    for p, (x, z) in zip(s.points, q): p.co = (x, z, 0, 1)
    s.use_cyclic_u = True; cu.extrude = e / 2 - bev; cu.bevel_depth = bev; cu.bevel_resolution = 4; cu.fill_mode = 'BOTH'; o = bpy.data.objects.new(nom, cu); sc.collection.objects.link(o); cu.materials.append(m); o.rotation_euler = (PI / 2, 0, 0); o.location = (0, y, Z0 + HT / 2); return o
TEL = vide('tel'); o1 = plaque('coque', LT, HT, ET, .0108, coque, 0); o2 = plaque('verre', LT - .0022, HT - .0022, .0010, .0098, verre, -ET / 2 - .0001, .0003)
LE, HE = LT - .0052, HT - .0052; ecran = plaque('ecran', LE, HE, .0004, .0086, luit('ecran', 3.2, (1, 1, 1)), -ET / 2 - .00066, .0001)
boite('support', (.052, .036, .0165), noyer, .0022, 4, (0, .006, .00825)); boite('levre', (.052, .0045, .0055), noyer, .0014, 3, (0, -.0095, .0158))
# ---------- ce qui traîne sur l'établi ----------
charge('potted_plant_04', (-.088, .078, 0), .5, .62); charge('pliers', (.070, -.055, .0065), -.55, .62, rx=-PI / 2); charge('measuring_tape_01', (-.066, -.045, 0), .4, .55)
# ampoule à filament pendue à son fil
XA, ZA = .064, .205; laiton = mat('laiton', (.80, .56, .26), .28, Metallic=1.); V, F = ruban(np.array([[XA, .035, z] for z in np.linspace(ZA + .03, .9, 20)]), rond(.0016, 12)); objet('fil', V, F, matiere('fil', 'rough_linen', 60., .4, .0004, teinte=(.35, .06, .05), val=.7)); cyl('douille', .0088, .021, laiton, 48, .002, (XA, .035, ZA + .026))
vit = mat('vit', (1, .97, .92), .0, Transmission_Weight=1., IOR=1.12); pr = np.array([(1e-4, -.0235), (.0085, -.0222), (.0160, -.0168), (.0196, -.0085), (.0204, -.0010), (.0186, .0070), (.0135, .0135), (.0092, .0185), (.0084, .0225)]); cq = courbe(range(9), pr); V, F = tour([tuple(cq(x)) for x in np.linspace(0, 8, 70)], 96); g = objet('bulbe', V, F, vit); g.location = (XA, .035, ZA - .004); g.visible_shadow = False
FI = luit('ampoule', 460, (1, .56, .20)); t = np.linspace(0, 1, 400); V, F = ruban(np.stack([XA + .0078 * np.cos(t * 2 * PI * .9 + .4), .035 + .0078 * np.sin(t * 2 * PI * .9 + .4), ZA - .004 + .0088 * (2 / PI) * np.arcsin(.985 * np.cos(t * 2 * PI * 5))], -1), rond(.00030, 8)); objet('filament', V, F, FI)
li = bpy.data.lights.new('amp', 'POINT'); li.energy = .85; li.shadow_soft_size = .010; li.color = (1, .66, .34); o = bpy.data.objects.new('amp', li); sc.collection.objects.link(o); o.location = (XA, .035, ZA - .004); allume('ampoule', o)
# fenêtre à gauche : soleil bas à travers des croisillons et un feuillage, plus le ciel
s = allume('fenetre', soleil((-.72, -.52, .50), 5.2, (1, .86, .68), .012)); noirP = mat('gobo', (0, 0, 0), 1.)
def cache(o): o.visible_camera = o.visible_glossy = o.visible_diffuse = False; return o
d = Vector((-.72, -.52, .50)).normalized(); C = Vector((0, .08, .12)) + d * .75; q = d.to_track_quat('Z', 'Y')
for x, w, h in ((-.150, .016, .9), (.0, .010, .9), (.150, .016, .9)): o = cache(boite('cr', (w, h, .004), noirP, 0)); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q; o.location = C + q @ Vector((x, 0, 0))
for y in (-.24, -.08, .08, .24): o = cache(boite('cr', (.9, .010, .004), noirP, 0)); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q; o.location = C + q @ Vector((0, y, 0))
for i in range(34):   # feuilles hors champ
    a = np.linspace(0, 1, 9); w = .017 * np.sin(PI * a ** .8); V = np.concatenate([np.stack([w, a * .062, 0 * a], -1), np.stack([-w, a * .062, 0 * a], -1)]); o = cache(objet('fe', V, [[k, k + 1, k + 10, k + 9] for k in range(8)], noirP)); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q @ Euler((rnd.uniform(-.5, .5), rnd.uniform(-.5, .5), rnd.uniform(0, 6.3))).to_quaternion(); o.location = C + d * .1 + q @ Vector((rnd.uniform(-.24, .02), rnd.uniform(-.06, .24), 0))
allume('fenetre', aire((-.75, -.55, .55), (0, 0, .1), .5, .6, 4.2, (.72, .84, 1))); allume('fenetre', aire((.7, -.8, .4), (0, 0, .1), .5, .6, .7, (1, .92, .82), brille=False))
# ---------- caméra ----------
CO.location = (0, -.86, .150); cible = (0, 0, .0985); CO.rotation_quaternion = visee(CO.location, cible); CA.sensor_fit = 'VERTICAL'; CA.lens = CA.sensor_height * .86 / .262; CA.dof.use_dof = True; CA.dof.focus_distance = .862; CA.dof.aperture_fstop = 5.6
from bpy_extras.object_utils import world_to_camera_view as wv
bpy.context.view_layer.update(); y = -ET / 2 - .0008; zc = Z0 + HT / 2; px = lambda p: (lambda v: [round(v.x, 5), round(1 - v.y, 5)])(wv(sc, CO, Vector(p)))
json.dump(dict(ecran=[px((sx * LE / 2, y, zc + sz * HE / 2)) for sx, sz in ((-1, 1), (1, 1), (1, -1), (-1, -1))], ampoule=px((XA, .035, ZA)), mur=[px((x, YM - .005, z)) for x, z in ((-.10, .30), (.10, .30), (.10, .0), (-.10, .0))], table=px((0, -.05, 0))), open(f'{OUT}/reperes.json', 'w'))
SEUL = K.get('seul')   # « fond » : tout sauf le téléphone (son ombre reste) ; « tel » : le téléphone seul, fond transparent
if SEUL:
    for o in list(bpy.data.objects):
        if o.type in ('MESH', 'CURVE') and o.visible_camera: o.visible_camera = (o.name in ('coque', 'verre')) == (SEUL == 'tel')
    if SEUL == 'tel': r.film_transparent = True
r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGBA' if SEUL == 'tel' else 'RGB'; r.image_settings.color_depth = '16'; sc.view_settings.look = 'None'; monde((0, 0, 0), 0)
for g in K.get('circuits', 'fenetre,ampoule,ecran').split(','):
    t = time.time()
    for c, l in CIRC.items():
        for o in l: o.hide_render = c != g
    for n, (c, f) in EM.items(): bpy.data.materials[n].node_tree.nodes['Emission'].inputs[1].default_value = f if c == g else 0
    r.filepath = f'{OUT}/{g}{K.get("suf", "")}.exr'; bpy.ops.render.render(write_still=True); print('CIRCUIT', g, round(time.time() - t, 1), 's', flush=True)
