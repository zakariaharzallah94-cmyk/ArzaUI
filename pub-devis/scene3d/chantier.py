# Scène « Depuis lundi » : salon en travaux d'un peintre (Cycles CPU). Outils repris de scene.py, patine de patine.py.
# blender -b --factory-startup -P scene3d/chantier.py -- --plan V1 --duree 3.2 --ips 15 --images 0,20 --echelle .4 --ech 9 --sortie /home/user/pub3d/testp
import os
ICI = os.path.dirname(os.path.abspath(__file__)); src = open(f'{ICI}/scene.py').read()
exec(src[:src.index('# ---------- Décor ----------')]); exec(open(f'{ICI}/patine.py').read())
from mathutils import Matrix
TX, PH = '/home/user/pub3d/texp/', '/home/user/pub3d/chantier/ph/'
PLAN = opt('plan', 'V1'); SOIR = PLAN == 'V4'; FINI = PLAN == 'V5'; duree = float(opt('duree', 3)); rad = math.radians
lis = lambda a, b, t: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (t - a) / (b - a)))); mel = lambda a, b, u: Vector(a).lerp(Vector(b), u)


def pbr(nom, dossier=None, ech=1.0, teinte=None, relief=.4, rug=None, fichiers=None):  # texture projetée en boîte (1 répétition = ech mètre)
    m = mat(nom); N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; c = N.new('ShaderNodeTexCoord'); p = N.new('ShaderNodeMapping'); p.inputs['Scale'].default_value = (1 / ech,) * 3; L.new(c.outputs['Object'], p.inputs[0])
    def im(f, nc=True):
        t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f, check_existing=True); t.projection = 'BOX'; t.projection_blend = .2; L.new(p.outputs[0], t.inputs[0])
        if nc: t.image.colorspace_settings.name = 'Non-Color'
        return t
    d = f'{PH}{dossier}/'; co = im(d + 'col.jpg', False).outputs[0]
    if teinte: x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; L.new(co, x.inputs[6]); x.inputs[7].default_value = (*teinte, 1); co = x.outputs[2]
    L.new(co, b.inputs['Base Color'])
    if rug is None: L.new(im(d + 'rug.jpg').outputs[0], b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value = rug
    n = N.new('ShaderNodeNormalMap'); n.inputs[0].default_value = relief; L.new(im(d + 'nor.jpg').outputs[0], n.inputs[1]); L.new(n.outputs[0], b.inputs['Normal']); return m


def relief(m, f, force, dist):  # relief par image (UV)
    N, L = m.node_tree.nodes, m.node_tree.links; t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f, check_existing=True); t.image.colorspace_settings.name = 'Non-Color'; b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = force; b.inputs['Distance'].default_value = dist; L.new(t.outputs[0], b.inputs['Height']); L.new(b.outputs[0], N['Principled BSDF'].inputs['Normal'])


def bruite(m, ech, force, dist=.002):
    N, L = m.node_tree.nodes, m.node_tree.links; c = N.new('ShaderNodeTexCoord'); t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = ech; t.inputs['Detail'].default_value = 5; L.new(c.outputs['Object'], t.inputs[0]); b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = force; b.inputs['Distance'].default_value = dist; L.new(t.outputs[0], b.inputs['Height']); L.new(b.outputs[0], N['Principled BSDF'].inputs['Normal']); return m


def groupe(nom, *o):
    e = bpy.data.objects.new(nom, None); sc.collection.objects.link(e)
    for x in o: x.parent = e
    return e


def modele(k, *a, **k2):
    global M
    M = PH; o = importe(k, *a, **k2); M = '/home/user/pub3d/modeles/'; return o


def etiquette(r, h, z, m, n=96):  # bande cylindrique avec UV
    bm = bmesh.new(); uv = bm.loops.layers.uv.new(); V = [[bm.verts.new((r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z + j * h)) for k in range(n + 1)] for j in (0, 1)]
    for k in range(n):
        f = bm.faces.new([V[0][k], V[0][k + 1], V[1][k + 1], V[1][k]]); f.smooth = True
        for l, (u, v) in zip(f.loops, [(k, 0), (k + 1, 0), (k + 1, 1), (k, 1)]): l[uv].uv = (u / n, v)
    me = bpy.data.meshes.new('eti'); bm.to_mesh(me); me.materials.append(m); o = bpy.data.objects.new('eti', me); sc.collection.objects.link(o); return o


VERT = (.032, .125, .068)
PEINT = bruite(mat('peinture', VERT, .16, coat=.5), 16, .22, .004); PEINTB = bruite(mat('peintureb', (.80, .80, .77), .2, coat=.4), 16, .22, .004)
PLAST = mat('plast', (.80, .80, .78), .42); ACIER = mat('acier', (.62, .62, .64), .32, 1); BOIS = pbr('bois', 'plywood', .9, (1, .93, .84), .5)


def pot(r, h, tex, peint, niveau=.80, anse=True):
    c = tour('pot', [(r * .90, 0), (r * .93, .004), (r, h * .97), (r * 1.045, h * .97), (r * 1.045, h), (r * .985, h), (r * .965, h * .97), (r * .90, .02)], PLAST, 96)
    L = [c, etiquette(r * .987, h * .66, h * .17, mat(tex, rug=.4, tex=TX + tex + '.png'))]
    for z in (.93, .885): L.append(tour('nerv', [(r * .985, h * z - .003), (r * 1.03, h * z - .002), (r * 1.03, h * z + .002), (r * .985, h * z + .003)], PLAST, 96))
    s = tour('surf', [(r * .955, h * niveau - .002), (r * .957, h * niveau)], peint, 96); L.append(s)
    if anse:
        cu = bpy.data.curves.new('anse', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0022; sp = cu.splines.new('NURBS'); sp.points.add(24)
        for k, q in enumerate(sp.points): a = math.pi * k / 24; q.co = (r * 1.06 * math.cos(a), -r * 1.12 * math.sin(a) * .97, h * .90 - r * .52 * math.sin(a), 1)
        sp.use_endpoint_u = True; cu.materials.append(ACIER); o = bpy.data.objects.new('anse', cu); sc.collection.objects.link(o); L.append(o)
    return groupe('potg', *L)


def coulure(r, h, a, l, m, w=.007):  # goutte qui a coulé le long du pot
    o = tour('coul', [(.0008, 0), (w * .75, .003), (w, .010), (w * .62, .024), (w * .5, l * .6), (w * .7, l), (.001, l + .002)], m, 20); o.scale = (.32, 1, 1); o.location = (r * 1.012 * math.cos(a), r * 1.012 * math.sin(a), h - l); o.rotation_euler = (0, 0, a); return o


def rouleau():  # rouleau de 180 : manchon imbibé, monture coudée, poignée
    mch = tour('manchon', [(.019, 0), (.0255, .002), (.0262, .01), (.0262, .17), (.0255, .178), (.019, .18)], bruite(mat('laine', (.030, .115, .062), .55, coat=.15), 420, .9, .0035), 72); mch.rotation_euler = (0, rad(90), 0); mch.location = (-.09, 0, 0)
    cu = bpy.data.curves.new('tige', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0036; cu.bevel_resolution = 4; sp = cu.splines.new('BEZIER'); P = [(.088, 0, 0), (.118, 0, 0), (.122, -.02, .004), (.122, -.085, .022), (.112, -.098, .026), (.01, -.128, .034), (0, -.140, .037), (0, -.19, .045)]; sp.bezier_points.add(len(P) - 1)
    for q, p in zip(sp.bezier_points, P): q.co = p; q.handle_left_type = q.handle_right_type = 'AUTO'
    cu.materials.append(ACIER); ti = bpy.data.objects.new('tige', cu); sc.collection.objects.link(ti)
    po = tour('poignee', [(.006, 0), (.0125, .004), (.0135, .03), (.0115, .055), (.0145, .09), (.0135, .118), (.009, .126), (.001, .127)], mat('manche', (.80, .42, .03), .35, coat=.4), 40); po.scale = (1, .82, 1); po.rotation_euler = (rad(99), 0, 0); po.location = (0, -.175, .043)
    return groupe('rouleau', mch, ti, po)


def bac():  # bac à peinture : fond en pente, nervures, flaque
    P2 = mat('bacp', (.045, .05, .052), .38); L = [boite('b0', .27, .012, .046, P2, .003), boite('b1', .27, .012, .070, P2, .003), boite('b2', .012, .34, .060, P2, .003), boite('b3', .012, .34, .060, P2, .003), boite('b4', .262, .34, .006, P2, .002)]
    for o, p in zip(L, [(0, -.17, .023), (0, .17, .035), (-.131, 0, .03), (.131, 0, .03), (0, 0, .022)]): o.location = p
    L[4].rotation_euler = (rad(-5), 0, 0)
    for k in range(9): o = boite('ner', .20, .005, .005, P2, .0015); o.location = (0, -.12 + k * .026, .026 - .0021 * k + .012); o.rotation_euler = (rad(-5), 0, 0); L.append(o)
    f = plaque('flaque', .250, .16, PEINT, .02); f.location = (0, .085, .033); L.append(f)
    return groupe('bac', *L)


def pinceau():
    m = boite('man', .017, .13, .010, mat('manchep', (.62, .30, .09), .3, coat=.6), .0045, 5); m.location = (0, -.10, 0); v = boite('vir', .050, .042, .014, ACIER, .003); v.location = (0, -.014, 0)
    bm = bmesh.new(); r2 = random.Random(2)
    for k in range(900):
        x, z = r2.uniform(-.023, .023), r2.uniform(-.0058, .0058); l = .052 + r2.uniform(-.006, .004); dx, dz = r2.gauss(0, .0028), r2.gauss(0, .002) - .001; q = [bm.verts.new((x - .00022, .005, z)), bm.verts.new((x + .00022, .005, z)), bm.verts.new((x + dx + .0001, .005 + l, z + dz)), bm.verts.new((x + dx - .0001, .005 + l, z + dz))]; bm.faces.new(q)
    me = bpy.data.meshes.new('poils'); bm.to_mesh(me); me.materials.append(mat('poils', (.06, .17, .09), .5)); o = bpy.data.objects.new('poils', me); sc.collection.objects.link(o); return groupe('pinceau', m, v, o)


def telephone(ecran, lum):
    e = bpy.data.objects.new('tel', None); sc.collection.objects.link(e); c = boite('corps', .0745, .154, .0082, mat('telalu', (.02, .021, .024), .28, 1), .0039, 5); c.parent = e
    s = plaque('ecran', .0695, .1495, mat('ecran', rug=.10, tex=TX + ecran + '.png', emi=lum), rayon=.0085); s.parent = e; s.location.z = .00425; return e


def gobelet():
    a = tour('gob', [(.029, 0), (.030, .002), (.040, .108), (.0412, .110), (.040, .112), (.038, .108), (.028, .006)], mat('gobc', (.60, .38, .20), .75), 72); b = tour('couv', [(.0415, .108), (.0425, .112), (.0415, .119), (.038, .122), (.036, .1175), (.001, .1175)], mat('gobn', (.03, .03, .032), .4), 72); return groupe('gob', a, b)


def ruban(r=.052, h=.036, m=None): return tour('ruban', [(r * .74, 0), (r, 0), (r, h), (r * .74, h), (r * .74, 0)], m or bruite(mat('masque', (.80, .62, .20), .7), 260, .3, .0006), 72)


def post(n, m): p = plaque('post', .076, .076, mat(f'post{n}', rug=.8, tex=f'{TX}post{n}.png'), ondule=.006, graine=n); s = p.modifiers.new('c', 'SIMPLE_DEFORM'); s.deform_method = 'BEND'; s.angle = rad(m); s.deform_axis = 'X'; return p


T = .80  # dessus du plateau
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36; cam.data.dof.use_dof = True; cam.data.clip_start = .005
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; W = sc.world.node_tree; fondm = W.nodes['Background']
if not SOIR:
    # pièce : mur du fond peint à moitié, fenêtre à gauche, bâche au sol
    mm = mat('mur', rug=.8, tex=TX + ('mur-fini.png' if FINI else 'mur.png')); relief(mm, TX + 'mur-h.png', .35, .004); pose(plaque('mur', 4, 2.6, mm), .30, 2.10, 1.30, 90)
    BL = mat('blancmur', (.72, .72, .69), .85); pose(plaque('murd', 5, 2.6, BL), 2.30, .2, 1.30, 90, 0, -90); pose(plaque('plaf', 5, 5, mat('plafond', (.8, .8, .78), .9)), .3, 0, 2.6, 180)
    for y, l in ((-1.6, 2.2), (1.85, .5)): pose(boite('mg', .16, l, 2.6, BL, .002), -1.78, y, 1.3)
    for z, h in ((.35, .7), (2.45, .3)): pose(boite('mg', .16, 2.2, h, BL, .002), -1.78, .55, z)
    CAD = mat('cadre', (.80, .80, .78), .35)
    for y in (-.48, .55, 1.58): pose(boite('mont', .06, .055, 1.6, CAD, .006), -1.74, y, 1.5)
    for z in (.73, 1.5, 2.28): pose(boite('trav', .055, 2.1, .045 if z == 1.5 else .06, CAD, .006), -1.74, .55, z)
    pose(plaque('sol', 5, 5, pbr('parquet', 'wood_floor_worn', 1.6, (.9, .8, .7), .6)), .3, 0, 0); pose(boite('plinthe', 4, .016, .09, CAD, .004), .3, 2.09, .045)
    ba = plaque('bache', 3.4, 3.2, bruite(mat('bachem', (.46, .42, .36), .8), 7, .9, .05), ondule=.05, graine=3); pose(ba, .35, .55, .006, rz=3)
    # établi : plateau de contreplaqué sur tréteaux
    pose(boite('plateau', 1.50, .72, .022, BOIS, .0025), .12, .20, T - .011)
    for x in (-.42, .66):
        pose(boite('tb', .06, .66, .07, BOIS, .004), x, .20, T - .058)
        for y in (-.06, .46):
            for s in (-1, 1): pose(boite('tp', .035, .055, .78, BOIS, .004), x + s * .11, y, .37, 0, s * -13)
    # objets
    g1 = pot(.140, .270, 'etiq1', PEINT); pose(g1, .43, .43, T, rz=-128); co = [coulure(.140, .262, rad(a), l, PEINT) for a, l in ((-150, .16), (-138, .09), (-98, .12))]
    for o in co: o.parent = g1
    if not FINI: pose(pot(.130, .250, 'etiq2', PEINTB), .15, 1.55, .02, rz=-100)
    b1 = bac(); pose(b1, -.27, .34, T, rz=14); ro = rouleau(); pose(ro, -.255, .335, T + .066, 6, 0, 22)
    pi = pinceau(); pose(pi, .315, .215, T + .009, 4, 0, -38); pose(plaque('gout', .05, .022, PEINT, .010), .356, .262, T + .0006, rz=52)
    pose(ruban(), .13, .44, T); pose(ruban(.046, .030), .138, .436, T + .036, rz=20)
    pose(gobelet(), -.215, .045, T, rz=30)
    G = bpy.data.objects.get('gants') or importe('garden_gloves_01', .36, -.02, T, rz=-60, s=.80)
    r3 = random.Random(8)
    for k in range(46):  # éclaboussures sur le plateau
        a = r3.uniform(.0012, .0052); pose(plaque('ecl', a * 2, a * 2 * r3.uniform(.75, 1), PEINT if k % 4 else PEINTB, a * .72), r3.uniform(-.5, .75), r3.uniform(-.1, .52), T + .0004 + k * 1e-5, rz=r3.uniform(0, 180))
    if not FINI:
        modele('wooden_ladder_02', 1.28, 1.62, 0, rz=-24); modele('cement_bag', 1.25, .95, .02, rz=40)
    modele('cardboard_box_01', -.95, 1.55, .01, rz=18, s=1)
    if FINI: importe('potted_plant_04', .80, 1.72, .01, s=1.0)
    tel = telephone('fini' if FINI else 'fil', float(opt('lum', 1.25 if FINI else 1.15))); pose(tel, .045, -.045, T + .0043, rz=-6)
    # lumière : ciel par la fenêtre, soleil bas d'hiver, rebond
    fondm.inputs[0].default_value = (.55, .70, 1, 1); fondm.inputs[1].default_value = .55
    so = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(so); so.data.energy = 7.5; so.data.color = (1, .82, .60) if not FINI else (1, .76, .50); so.data.angle = rad(.9); so.rotation_euler = Vector((1, .34 if not FINI else .42, -.56 if not FINI else -.46)).to_track_quat('-Z', 'Y').to_euler()
    fe = lampe('AREA', -1.95, .55, 1.6, 95, (.80, .90, 1), (.4, .4, .9), 1.7); lampe('AREA', .6, -2.0, 2.2, 14, (1, .95, .88), (.2, .5, .8), 1.8); fe.visible_camera = False
    ext = plaque('dehors', 6, 4, mat('dehors', (.80, .90, 1), 1, emi=2.6)); pose(ext, -3.2, .55, 1.5, 90, 0, 90); ext.visible_shadow = False
    for o in bpy.data.objects:
        if o.type == 'LIGHT' and o is not so: o.visible_glossy = False
else:
    # le soir, à la maison : ordinateur fermé sous les pense-bêtes
    pose(plaque('table', 1.8, 1.1, pbr('tablem', 'wood_table_worn', .9, (.75, .62, .5), .6)), 0, .1, T); pose(plaque('murs', 5, 3, mat('murs', (.10, .14, .13), .9)), 0, 1.6, 1.6, 90)
    nu = plaque('nuit', 2.2, 1.3, mat('nuit', (.03, .08, .20), 1, emi=.5)); pose(nu, .35, 1.58, 1.55, 90)
    for i in range(44):
        c = random.choice([(1, .55, .2), (1, .75, .4), (.5, .7, 1), (1, .35, .2)]); bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(.007, .013), segments=12, ring_count=8); o = bpy.context.object; o.data.materials.append(mat('ville', c, 1, emi=random.uniform(3, 8))); o.location = (random.uniform(-.7, 1.4), 1.54, random.uniform(.95, 1.6))
    ALU = mat('alu', (.42, .43, .45), .34, .9); pose(boite('ordibas', .325, .225, .0085, ALU, .004), 0, .06, T + .0045); pose(boite('ordihaut', .325, .225, .0055, ALU, .0026), 0, .06, T + .0118); pose(boite('fente', .322, .222, .0014, mat('noirf', (.01, .01, .011), .6), .0004), 0, .06, T + .0089)
    H2 = T + .0147
    for n, x, y, r in ((3, .088, .108, 9), (2, .008, .066, -7), (1, -.078, .022, 5)): pose(post(n, 14), x, y, H2 + .001 + .0006 * (3 - n), rz=r)
    st = tour('crayon', [(.0004, 0), (.0036, .012), (.0036, .150), (.0034, .156), (.001, .157)], mat('crayon', (.62, .03, .02), .35, coat=.5), 6); pose(st, .035, -.030, H2 + .0040, 0, 90, 14)
    te = tour('tasse', [(.030, 0), (.038, .004), (.0405, .05), (.041, .092), (.0385, .0935), (.0375, .090), (.036, .01)], mat('ceram', (.80, .74, .60), .22, coat=.6)); pose(te, .045, .245, T, rz=-35); caf = tour('cafe', [(.0365, .055), (.0368, .0555)], mat('cafe', (.035, .013, .005), .06)); caf.parent = te
    cl = importe('garden_gloves_01', -.27, -.02, T, rz=40, s=.72)
    la = importe('desk_lamp_arm_01', -.44, .46, T + .088, rz=200, s=.80)
    LC = lampe('SPOT', -.22, .28, T + .50, 15, (1, .72, .44), (0, .03, T), .05, 118, .8); lampe('AREA', .9, .9, 1.9, 7, (.32, .5, 1), (0, 0, T), .9); lampe('AREA', 1.2, -1.2, 1.9, 1.6, (.42, .55, 1), (0, 0, T), 1.4); fondm.inputs[0].default_value = (.006, .009, .018, 1)
patine(sauf=('ecran', 'tel', 'fil', 'post', 'peinture', 'etiq', 'mur', 'nuit', 'ville', 'dehors', 'gob', 'poils', 'laine'), poussiere=.16, brillance=.12, couleur=(.62, .60, .56))


def vise(p, c, foc, ouv, net=None, roulis=0):
    cam.location = p; d = Vector(c) - Vector(p); cam.rotation_euler = (d.to_track_quat('-Z', 'Y').to_matrix() @ Matrix.Rotation(rad(roulis), 3, 'Z')).to_euler(); cam.data.lens = foc; cam.data.dof.aperture_fstop = ouv; cam.data.dof.focus_distance = (Vector(net or c) - Vector(p)).length


TEL = lambda x, y: Vector((.045, -.045, T + .009)) + Matrix.Rotation(rad(-6), 3, 'Z') @ Vector((x, y, 0))


def V1(t):  # du salon en travaux jusqu'au dernier message
    u = lis(-.6, duree * .92, t); c = mel((.10, .62, .98), TEL(-.002, .002), u ** .8); vise(mel((.16, -.98, 1.42), TEL(.004, -.115) + Vector((0, 0, .190)), u), c, 30 + 8 * u, 4.5, mel((.05, .1, T), TEL(0, 0), min(1, u * 1.5)))


def V2(t):  # lundi, mardi, aujourd'hui : les messages arrivent un à un, la caméra descend le fil
    a, b = float(opt('mardi', 1.6)), float(opt('fin', 3)); im = bpy.data.materials['ecran'].node_tree.nodes['tex']; im.image = bpy.data.images.load(TX + ('fil1.png' if t < a else 'fil2.png' if t < b else 'fil.png'), check_existing=True)
    y = .040 - .030 * lis(a - .1, a + .5, t) - .026 * lis(b - .1, b + .5, t); z = .150 - .022 * lis(b, duree, t); c = TEL(.004 - .010 * lis(b, b + .6, t), y); vise(c + TEL(.010 - .016 * lis(0, duree, t), -.088) - TEL(0, 0) + Vector((0, 0, z)), c, 40, 6.3, None, 1.5 - 2.5 * lis(0, duree, t))


def V4(t):  # le soir : les devis en retard collés sur l'ordi fermé
    u = lis(-.4, duree + .4, t); vise(mel((-.19, -.27, T + .185), (.17, -.33, T + .215), u), mel((-.055, .050, T + .040), (.030, .085, T + .040), u), 36, 3.6, mel((-.07, .03, T + .015), (.03, .075, T + .015), u))


def V5(t):  # mur fini, devis signé
    u = lis(-.3, duree + .3, t); vise(mel((.022, -.235, 1.015), (.16, -.98, 1.40), u ** 1.15), mel(TEL(0, .01), (.12, .72, 1.02), u), 34, 4.5, mel(TEL(0, 0), (.05, .15, T), u))


def FOND(t): tel.location.z = -5; vise((.10, -.70, 1.22), (.15, .9, 1.10), 34, 1.0, (.08, -.25, 1.1))


r = sc.render; r.resolution_x, r.resolution_y = 1080, 1920; r.resolution_percentage = round(float(opt('echelle', .4)) * 100); r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = int(opt('ech', 9)); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 5; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.use_adaptive_sampling = True; c.adaptive_threshold = .04
r.use_persistent_data = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast' if SOIR else 'AgX - High Contrast'; sc.view_settings.exposure = float(opt('expo', .55 if SOIR else .10)); r.image_settings.file_format = 'PNG'; S = opt('sortie', '/home/user/pub3d/testp'); os.makedirs(S, exist_ok=True)
import time
ips = int(opt('ips', 15)); nb = math.ceil(duree * ips) + 2
for n in [int(x) for x in opt('images').split(',')] if opt('images') else range(nb):
    r.filepath = f'{S}/{PLAN}_{n:04d}.png'
    if os.path.exists(r.filepath) and '--reprise' in A: continue
    globals()[PLAN](n / ips); t0 = time.time(); bpy.ops.render.render(write_still=True); print('IMAGE', PLAN, n, round(time.time() - t0, 1), 's', flush=True)
