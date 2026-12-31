# Une ardoise de couvreur vue du dessus, un chronomètre chromé, un téléphone : une image par lumière, en « noir » (matières réelles, cadran noir) et en « blanc » (ardoise et cadran blancs) ; film.py peint ensuite la craie et le cadran avec la différence.
# blender -b --factory-startup -P scene.py -- --fmt haut --l 1350 --ech 24 --sortie <dossier> [--circuits lampe,rouge,ciel] [--etats noir,blanc]
import os
D_ = '/home/user/ArzaUI/portfolio-sites/tools/'; exec(open(D_ + 'atelier.py').read()); exec(open(D_ + 'films/ph_modele.py').read())
CIRC = {}; g = np.random.default_rng(5)
def allume(c, o): CIRC.setdefault(c, []).append(o); return o
# ---------- l'ardoise : feuillets clivés, éclats, poussière de craie ----------
AR = mat('ardoise', (.022, .026, .032), .5); N, Lk, b = nl(AR); v = vmul(N, Lk, coord(N), 5.2); im = image_(N, Lk, v, ph('slate_floor_03', 'Displacement', '2k'), True)
f1 = bruit(N, Lk, vmul(N, Lk, coord(N), (9, 5, 1)), 1.6, 9, .62, .6); pal = N.new('ShaderNodeMath'); pal.operation = 'SNAP'; Lk.new(f1, pal.inputs[0]); pal.inputs[1].default_value = .055   # marches des feuillets
q = relief(N, Lk, b, f1, .75, .0036); q = relief(N, Lk, b, pal.outputs[0], .30, .0011, q); q = relief(N, Lk, b, im, .35, .0009, q); relief(N, Lk, b, bruit(N, Lk, coord(N), 900, 4, .6), .22, .00012, q)
Lk.new(rampe(N, Lk, bruit(N, Lk, vmul(N, Lk, coord(N), (14, 7, 1)), 1.4, 8, .66), [(.30, (.016, .018, .022)), (.52, (.034, .037, .044)), (.72, (.060, .063, .070))]), b.inputs['Base Color']); Lk.new(plage(N, Lk, bruit(N, Lk, coord(N), 38, 7, .6), .3, .7, .30, .62), b.inputs['Roughness'])
V, F = grille(2, 2, False) if False else (None, None); bpy.ops.mesh.primitive_plane_add(size=1.2); T_ = bpy.context.object; T_.name = 'table'; T_.data.materials.append(AR)
# ---------- le téléphone, à plat ----------
LT, HT, ET = .0716, .1497, .0080; XT, YT, RT = -.0045, -.0465, math.radians(2.6); coque = mat('coque', (.030, .031, .035), .24, Metallic=.95); verre = mat('verre', (.0012, .0012, .0016), .05)
def plaque(nom, l, h, e, ray, m, z, bev):
    a = np.linspace(0, PI / 2, 16); q = np.concatenate([np.stack([cx * (l / 2 - ray) + ray * np.cos(a + k * PI / 2), cy_ * (h / 2 - ray) + ray * np.sin(a + k * PI / 2)], -1) for k, (cx, cy_) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1)))]); cu = bpy.data.curves.new(nom, 'CURVE'); cu.dimensions = '2D'; s = cu.splines.new('POLY'); s.points.add(len(q) - 1)
    for p, (x, y) in zip(s.points, q): p.co = (x, y, 0, 1)
    s.use_cyclic_u = True; cu.extrude = e / 2 - bev; cu.bevel_depth = bev; cu.bevel_resolution = 5; cu.fill_mode = 'BOTH'; o = bpy.data.objects.new(nom, cu); sc.collection.objects.link(o); cu.materials.append(m); o.location = (XT, YT, z); o.rotation_euler = (0, 0, RT); return o
plaque('coque', LT, HT, ET, .0110, coque, ET / 2, .0016); plaque('verre', LT - .0026, HT - .0026, .0010, .0098, verre, ET + .0002, .00035)
# ---------- le chronomètre ----------
XC, YC, RC = .0215, .0605, .0243; chrome = mat('chrome', (.80, .80, .82), .07, Metallic=1.); brosse = mat('brosse', (.62, .62, .65), .26, Metallic=1.); lq = mat('laque', (.42, .006, .010), .16, Coat_Weight=1., Coat_Roughness=.03)
pr = [(.0001, 0), (.0200, 0), (.0228, .0012), (.0240, .0034), (RC, .0050), (.0240, .0068), (.0236, .0076), (.0236, .0084), (.0240, .0089), (.0239, .0098), (.0230, .0104), (.0219, .0103), (.0211, .0094), (.0209, .0078), (.0207, .0072)]
cq = courbe(range(len(pr)), np.array(pr)); V, F = tour([tuple(cq(x)) for x in np.linspace(0, len(pr) - 1, 220)], 220); ca = objet('caisse', V, F, chrome); ca.location = (XC, YC, 0)
for i in range(120):   # cannelures de la lunette
    a = i / 120 * 2 * PI; o = boite('cran', (.00060, .00056, .0020), chrome, .00020, 2, (XC + .02395 * math.cos(a), YC + .02395 * math.sin(a), .0080)); o.rotation_euler = (0, 0, a)
CAD = mat('cadran', (.004, .004, .005), .55, Coat_Weight=.55, Coat_Roughness=.04); cd = cyl('cadran', .0209, .0004, CAD, 160, 0, (XC, YC, .0072))
AC = math.radians(62); ux, uy = math.cos(AC), math.sin(AC)
def bras(ang, r0, r1, ray, m, crans=0):
    a = math.radians(ang); o = cyl('axe', ray, r1 - r0, m, 64, ray * .16, (XC + (r0 + r1) / 2 * math.cos(a), YC + (r0 + r1) / 2 * math.sin(a), .0052)); o.rotation_euler = (0, PI / 2, a)
    for k in range(crans): t = k / crans * 2 * PI; c = boite('cc', (r1 - r0 - .0008, .00042, .0007), m, .00012, 2, (0, 0, 0)); c.matrix_world = Matrix.Translation(o.location) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(t, 4, 'X') @ Matrix.Translation((0, 0, ray))
bras(62, .0225, .0285, .0022, brosse); bras(62, .0282, .0345, .0044, chrome, 34); bras(20, .0228, .0278, .0018, brosse); bras(20, .0274, .0302, .0030, lq); bras(104, .0228, .0278, .0018, brosse); bras(104, .0274, .0302, .0030, chrome, 0)
t = np.linspace(0, 2 * PI, 90); 
# ---------- un bâton de craie, un crayon de charpentier rouge, deux clous de cuivre, des miettes ----------
# (retiré : sans rôle) cr = matiere('craie', 'white_plaster_02', 22., .5, .0004, ru=(.8, .95), val=1.25); V, F = tour([(.0001, 0), (.0040, .0002), (.0046, .0012), (.0047, .02), (.0046, .0372), (.0036, .0386), (.0020, .0394), (.0001, .0396)], 64); V = np.array(V); V += (V[:, 2:] > .0375) * g.normal(0, .00035, V.shape); o = objet('craie', V, F, cr); o.location = (.0490, .0165, .0047); o.rotation_euler = (PI / 2, 0, math.radians(-11)); o.rotation_mode = 'XYZ'
# (retiré : sans rôle) for i in range(70): a = g.uniform(0, 6.3); d = abs(g.normal(0, .0045)); s = .00008 + abs(g.normal(0, .00012)); o = sphere('miette', s, cr, 8, (.0490 + d * math.cos(a), .0185 + d * math.sin(a), s * .5)); o.scale = (1, g.uniform(.5, 1), .5)
bo = matiere('boisC', 'oak_veneer_01', 9., .4, .0003, ru=(.5, .7), teinte=(1., .80, .55), val=1.1)
cuivre = mat('cuivre', (.72, .30, .17), .24, Metallic=1.)
for x, y, a in ((-.0440, .0505 + .036, 2.35), (-.0500, .0862, 2.05)): 
    V, F = tour([(.0001, 0), (.0040, .0001), (.0044, .0006), (.0042, .0011), (.0016, .0014), (.0013, .0030), (.0012, .0240), (.0006, .0275), (.0001, .0290)], 40); 
# ---------- lumières ----------
allume('lampe', aire((-.42, .30, .27), (0, .02, 0), .12, .26, 3.6, (1, .93, .84)))
def carte(c, p, cible, sx, sy, w, coul): o = aire(p, cible, sx, sy, w, coul); allume(c, o); return o
carte('lampe', (-.05, .62, .30), (.01, .05, 0), .60, .05, .9, (1, .95, .9))
carte('rouge', (.46, .10, .085), (0, -.01, 0), .045, .62, 7.5, (1, .012, .010)); carte('rouge', (.10, .66, .16), (.01, .04, 0), .50, .05, 2.6, (1, .02, .012)); carte('rouge', (-.50, -.20, .10), (0, 0, 0), .05, .5, .9, (1, .008, .02))
carte('ciel', (-.30, .55, .70), (0, .02, 0), .20, .16, 1.5, (.62, .76, 1)); carte('ciel', (.60, -.35, .35), (0, 0, 0), .06, .70, .8, (.70, .82, 1))
# ---------- caméra : presque à la verticale ----------
inc = math.radians(17); d = .52; CO.location = (0, -d * math.sin(inc), d * math.cos(inc)); CO.rotation_quaternion = visee(CO.location, (0, 0, 0)); CA.sensor_fit = 'HORIZONTAL'; CA.sensor_width = 36; CA.lens = 36 * d / .1130; CA.dof.use_dof = True; CA.dof.focus_distance = d - .007; CA.dof.aperture_fstop = 11
from bpy_extras.object_utils import world_to_camera_view as wv
bpy.context.view_layer.update(); px = lambda p: (lambda v: [round(v.x, 6), round(1 - v.y, 6)])(wv(sc, CO, Vector(p)))
LE, HE = LT - .0056, HT - .0056; ro = lambda x, y: (XT + x * math.cos(RT) - y * math.sin(RT), YT + x * math.sin(RT) + y * math.cos(RT), ET + .0008); Rc = .0209
json.dump(dict(ecran=[px(ro(sx * LE / 2, sy * HE / 2)) for sx, sy in ((-1, 1), (1, 1), (1, -1), (-1, -1))], cadran=[px((XC + x * Rc, YC + y * Rc, .0075)) for x, y in ((-1, 1), (1, 1), (1, -1), (-1, -1))], table=[px((x, y, 0)) for x, y in ((-.05, .09), (.05, .09), (.05, -.09), (-.05, -.09))], chrono=px((XC, YC, .005))), open(f'{OUT}/reperes.json', 'w'))
r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '16'; sc.view_settings.look = 'None'; monde((0, 0, 0), 0)
BL = mat('blanc', (.8, .8, .8), .95)
for et in K.get('etats', 'noir,blanc').split(','):
    if et == 'blanc': T_.data.materials[0] = BL; n_, l_, b_ = nl(CAD); b_.inputs['Base Color'].default_value = (.8, .8, .8, 1)
    for c_ in K.get('circuits', 'lampe,rouge,ciel').split(','):
        t = time.time()
        for c, l in CIRC.items():
            for o in l: o.hide_render = c != c_
        r.filepath = f'{OUT}/{c_}-{et}.exr'; bpy.ops.render.render(write_still=True); print('CIRCUIT', c_, et, round(time.time() - t, 1), 's', flush=True)
