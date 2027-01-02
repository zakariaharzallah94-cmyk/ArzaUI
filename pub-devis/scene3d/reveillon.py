# Scène « La place vide » : table de réveillon (V1, V5, FOND) et établi de menuisier le soir (V2, V4). Outils repris de chantier.py.
# blender -b --factory-startup -P scene3d/reveillon.py -- --plan V1 --duree 4 --ips 15 --images 0,30 --echelle .4 --ech 9 --sortie /home/user/pub3d/testr
import os
ICI2 = os.path.dirname(os.path.abspath(__file__)); src2 = open(f'{ICI2}/chantier.py').read().replace('os.path.dirname(os.path.abspath(__file__))', 'ICI2')
exec(src2[:src2.index('T = .80  # dessus')]); exec('def vise(' + src2.split('\ndef vise(')[1].split('\n\n')[0])
TX, RV = '/home/user/pub3d/texr/', '/home/user/pub3d/reveillon/ph/'; PLAN = opt('plan', 'V1'); TABLE = PLAN in ('V1', 'V5', 'FOND'); FIN = PLAN == 'V5'; T = .80; duree = float(opt('duree', 4))
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36; cam.data.dof.use_dof = True; cam.data.clip_start = .005
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; fondm = sc.world.node_tree.nodes['Background']


def noel(k, *a, garde=None, **k2):
    global M
    M = RV; o = importe(k, *a, garde=garde, **k2); M = '/home/user/pub3d/modeles/'; return o


def boule(nom, r, m, x, y, z):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=24, ring_count=14, location=(x, y, z)); o = bpy.context.object; o.name = nom; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o


LAITON = mat('laiton', (.78, .52, .20), .24, 1); CIRE = mat('cire', (.86, .80, .68), .42); b = CIRE.node_tree.nodes['Principled BSDF']; b.inputs['Subsurface Weight'].default_value = .55; b.inputs['Subsurface Radius'].default_value = (.02, .012, .006); b.inputs['Subsurface Scale'].default_value = .6
CIRE.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1, .45, .15, 1)
VERRE = mat('verre', (1, 1, 1), .02); VERRE.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = 1; VERRE.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.12
PORC = mat('porcelaine', (.80, .79, .76), .16, coat=.6); INOX = mat('inox', (.72, .72, .74), .18, 1); ROUGE = mat('rouge', (.42, .012, .016), .75)


class Bougie:  # bougie droite dans son bougeoir : la hauteur se règle image par image
    def __init__(s, x, y, h, r=.0105):
        s.x, s.y, s.h = x, y, h
        pose(tour('pied', [(.0005, 0), (.040, .001), (.042, .005), (.034, .010), (.010, .018), (.007, .035), (.012, .048), (.0155, .054), (.0155, .072), (.0125, .072), (.0125, .058), (.0005, .058)], LAITON, 64), x, y, T)
        s.c = tour('cire', [(r, 0), (r, .985), (r * .97, .998), (r * .75, 1), (r * .25, .985), (.0006, .984)], CIRE, 40); s.c.location = (x, y, T + .060)
        s.m = tour('meche', [(.0009, 0), (.0008, .008), (.0002, .009)], mat('meche', (.02, .015, .012), .9), 8)
        s.f = tour('flamme', [(.0006, 0), (.0040, .0045), (.0055, .010), (.0047, .018), (.0024, .029), (.0003, .040)], mat('flamme', (1, .52, .14), 1, emi=26), 24); s.f.visible_shadow = False
        s.f2 = tour('flamme2', [(.0004, .002), (.0022, .006), (.0026, .011), (.0016, .019), (.0002, .026)], mat('flamme2', (1, .86, .55), 1, emi=60), 16); s.f2.visible_shadow = False
        s.l = lampe('POINT', x, y, T + h, 2.2, (1, .60, .27), taille=.012); s.g = random.Random(int(x * 1000)).uniform(0, 9)
    def regle(s, h, t, force=1):
        q = lambda v: math.sin(t * v + s.g) * .5 + math.sin(t * v * 1.73 + s.g * 2.1) * .5
        z = T + .060 + h; s.c.scale = (1, 1, h); s.m.location = (s.x, s.y, z - .003); e = 1 + .16 * q(17); inc = (.10 * q(9), .13 * q(7.3))
        for f in (s.f, s.f2): f.location = (s.x, s.y, z + .0035); f.scale = (1 - .08 * q(17), 1 - .08 * q(17), e); f.rotation_euler = (inc[0], inc[1], 0)
        s.l.location = (s.x + inc[1] * .02, s.y, z + .020); s.l.data.energy = 4.6 * force * (1 + .16 * q(13))


def verre(x, y, vin=.0):
    pose(tour('ver', [(.0005, 0), (.034, .0008), (.034, .002), (.006, .006), (.0035, .012), (.0035, .078), (.010, .086), (.030, .104), (.039, .130), (.038, .158), (.032, .190), (.0312, .190), (.0372, .158), (.0382, .130), (.029, .105), (.0005, .088)], VERRE, 64), x, y, T)
    if vin: pose(tour('vin', [(.0005, .0885), (.0286, .1055), (.0355, .120), (.0372, vin), (.0005, vin)], mat('vin', (.16, .004, .012), .05, coat=.5), 48), x, y, T)


def couvert(x, y, rz, k):  # fourchette (k=0) ou couteau (k=1), taillés dans des boîtes arrondies
    L = [boite('ma', .0085, .105, .0032, INOX, .0015)]; L[0].location = (0, -.045, 0)
    if k: o = boite('la', .015, .105, .0020, INOX, .0009); o.location = (.002, .058, 0); L.append(o)
    else:
        o = boite('pa', .022, .030, .0026, INOX, .0012); o.location = (0, .020, .001); L.append(o)
        for i in range(4): o = boite('de', .0032, .046, .0020, INOX, .0009); o.location = (-.0093 + i * .0062, .054, .002); L.append(o)
    pose(groupe('cou', *L), x, y, T + .0045, rz=rz)


def assiette(x, y, z=0, r=.135): return pose(tour('ass', [(.0005, .004), (r * .60, .004), (r * .66, .006), (r * .97, .019), (r, .021), (r * .985, .0225), (r * .66, .0095), (r * .60, .0075), (.0005, .0075)], PORC, 96), x, y, T + z)


def carton(x, y, rz):  # carton plié : « Papa » des deux côtés
    m = mat('papa', rug=.75, tex=TX + 'papa.png'); a = plaque('pa1', .098, .0552, m); a.rotation_euler = (rad(74), 0, 0); a.location = (0, -.0076, .0266); c = plaque('pa2', .098, .0552, m); c.rotation_euler = (rad(74), 0, rad(180)); c.location = (0, .0076, .0266); return pose(groupe('cart', a, c), x, y, T, rz=rz)


BOUGIES = []
if TABLE:
    LIN = pbr('lin', 'rough_linen', .30, (1.55, 1.30, 1.04), .7)
    pose(boite('nappe', 1.90, .98, .026, LIN, .010, 6), 0, 0, T - .013)
    for y in (-.485, .485): pose(boite('pend', 1.90, .010, .30, LIN, .004), 0, y, T - .165)
    chem = plaque('chemin', 1.9, .20, bruite(mat('chemin', (.30, .010, .014), .85), 300, .3, .0008)); pose(chem, 0, -.13, T + .0008)
    for x in (-.55, 0, .55): assiette(x, .30)
    for x in (-.55, .55): assiette(x, .30, .012, .098)
    assiette(0, .30, .012, .098)
    for x in (-.55, 0, .55): couvert(x - .175, .30, 0, 0); couvert(x + .172, .30, 0, 1); verre(x + .165, .125, .137 if x or FIN else .0)
    S1 = pose(boite('serv', .085, .150, .010, ROUGE, .004), 0, .30, T + .030, 0, 0, 12)
    pose(carton(0, .105, 0), 0, .105, T)
    pose(noel('wine_bottles_01', 0, 0, 0, garde=lambda n: 'burgundy' in n), -.41 - .33, -.10, T)
    for x, y, h in ((-.150, -.105, .205), (.225, -.150, .170)): BOUGIES.append(Bougie(x, y, h))
    r4 = random.Random(5)
    for x, y in ((-.05, -.12), (.06, -.155), (-.33, -.16), (.36, -.10), (.135, -.075)):  # boules et branches sur le chemin de table
        boule('bou', r4.uniform(.017, .026), mat('boum', r4.choice([(.55, .02, .03), (.80, .52, .18)]), .16, .9), x, y, T + .022)
    for k, (x, y, a) in enumerate(((-.02, -.18, 80), (.13, -.09, -70), (-.24, -.10, 118), (.33, -.19, 100), (-.36, -.09, 60))):  # branches de sapin posées sur le chemin
        noel('fir_sapling', x, y, T + .012, 78, 0, a, s=.17, garde=lambda n: n.endswith('_c' if k % 2 else '_b'))
        for o in [o for o in bpy.data.objects if o.name.startswith('fir_sapling_') and o.parent and o.parent.name.startswith('fir_sapling_e') and not o.get('ok')]: o.location = (0, 0, 0); o['ok'] = 1
    # chaise vide, tirée face à nous
    ch = importe('dining_chair_02', 0, .80, 0, rz=180 + (0 if not FIN else 6), s=1)
    for x in (-.58, .60): importe('dining_chair_02', x, .84, 0, rz=180 + x * 14, s=1)
    # fond : mur chaud, sapin et guirlandes
    pose(plaque('mur', 7, 3.4, mat('murn', (.20, .105, .070), .9)), 0, 2.9, 1.5, 90); pose(plaque('sol', 7, 6, pbr('parquet', 'wood_floor_worn', 1.6, (.75, .55, .42), .5)), 0, 1, 0)
    sap = noel('fir_sapling', -.62, 2.15, .10, s=1.72, garde=lambda n: n.endswith('_a')); r5 = random.Random(3)
    for i in range(135):
        z = r5.uniform(.30, 2.10); R = .74 * (1 - (z - .10) / 2.35) * r5.uniform(.62, 1.02); a = r5.uniform(math.pi * .95, math.pi * 2.05); boule('ville', r5.uniform(.006, .009), mat('ville', (1, .60, .24), 1, emi=r5.uniform(16, 42)), -.62 + R * math.cos(a), 2.15 + R * math.sin(a), z)
    for i in range(26):
        z = r5.uniform(.35, 1.9); R = .70 * (1 - (z - .10) / 2.35); a = r5.uniform(math.pi * 1.05, math.pi * 1.95); boule('orn', r5.uniform(.026, .038), mat('orn', r5.choice([(.60, .02, .03), (.85, .55, .18), (.75, .75, .78)]), .15, .9), -.62 + R * math.cos(a), 2.15 + R * math.sin(a), z)
    for k in range(38): boule('ville', .008, mat('ville', (1, .66, .30), 1, emi=r5.uniform(14, 30)), -.1 + k * .058, 2.86, 1.98 - .20 * math.sin(math.pi * ((k * .058 / .74) % 1)))
    if PLAN == 'FOND': pass
    lampe('AREA', -.7, .6, 2.3, 17 if FIN else 10, (1, .72, .45), (0, .2, T), .7); lampe('AREA', 1.4, -1.2, 2.0, 1.6, (.75, .80, 1), (0, .1, T), 1.0); lampe('POINT', -.62, 1.55, 1.1, 7, (1, .58, .25), taille=.35); lampe('SPOT', .75, 1.9, 2.3, 26, (1, .70, .42), (0, .80, .85), .15, 60, .8)
    fondm.inputs[0].default_value = (.05, .03, .02, 1); fondm.inputs[1].default_value = .35
    if FIN:  # il est rentré : son téléphone posé à côté de l'assiette
        S1.location = (0, .30, T - 5); TE = pose(telephone('fini', 1.5), .018, .004, T + .0045, rz=-7)
        bpy.data.objects['cart'].location = (-.012, .128, T); bpy.data.objects['cart'].rotation_euler = (0, 0, rad(5))
        cr = tour('crayonm', [(.0004, 0), (.0040, .013), (.0040, .165), (.001, .166)], mat('crayonm', (.70, .10, .02), .4, coat=.4), 6); pose(cr, .085, -.060, T + .005, 0, 90, 76)
else:
    # établi, le soir : bois, copeaux, lampe chaude ; panneaux de chêne au fond
    ETA = pbr('etabli', 'wood_table_worn', 1.1, (.95, .80, .62), .7); CHENE = pbr('chene', 'plywood', .8, (.86, .66, .44), .5); pose(boite('eta', 1.9, .95, .06, ETA, .004), 0, .15, T - .03)
    pose(plaque('murat', 6, 3.2, mat('murat', (.055, .060, .058), .9)), 0, 2.0, 1.6, 90)
    for k, (x, a) in enumerate(((-.75, 7), (-.45, 9), (.55, 6), (.95, 8))): pose(boite('pan', .34, .022, 1.9, CHENE, .002), x, 1.72 - k * .02, .98, -a)
    r6 = random.Random(9)
    def copeau(x, y, z, r, tours, l, rz, rx):  # ruban de bois enroulé
        bm = bmesh.new(); n = int(26 * tours); V = []
        for i in range(n + 1): a = 2 * math.pi * i / 26; q = r * (.32 + .68 * i / n); V.append((bm.verts.new((-l / 2, q * math.cos(a), q * math.sin(a))), bm.verts.new((l / 2, q * math.cos(a + .1), q * math.sin(a + .1)))))
        for (a, b), (c, d) in zip(V, V[1:]): f = bm.faces.new((a, b, d, c)); f.smooth = True
        me = bpy.data.meshes.new('cop'); bm.to_mesh(me); me.materials.append(COP); o = bpy.data.objects.new('cop', me); sc.collection.objects.link(o); o.modifiers.new('s', 'SOLIDIFY').thickness = .0004; return pose(o, x, y, z + r * .9, rx, 0, rz)
    COP = mat('copm', (.74, .50, .27), .6); COP.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = .12
    for k in range(34):
        x, y = r6.uniform(-.46, .42), r6.uniform(-.16, .46)
        if -.20 < x < .20 and -.19 < y < .20: continue
        copeau(x, y, T, r6.uniform(.011, .021), r6.uniform(1.3, 2.7), r6.uniform(.009, .019), r6.uniform(0, 180), r6.uniform(-20, 20))
    for k in range(420): a = r6.uniform(.0006, .0019); pose(boite('sci', a, a * 1.6, a * .5, COP, .0001, 1) if k % 60 == 0 else plaque('sci', a * 1.6, a, COP), r6.gauss(0, .26), r6.gauss(.12, .20), T + .0008 + k * 2e-6, rz=r6.uniform(0, 180))
    noel('hand_plane_no4', -.27, .33, T, rz=28); noel('wooden_hammer_01', .34, .40, T + .03, rz=-52)
    P = pose(plaque('devis', .210, .297, mat('devis', rug=.8, tex=TX + 'devis.png'), ondule=.004, graine=4), -.055, .075, T + .0015, rz=8)
    pose(boite('calc', .080, .140, .012, mat('calcb', (.030, .032, .036), .45), .006), .150, .150, T + .006, rz=-11); pose(plaque('calcf', .076, .136, mat('calcf', rug=.5, tex='/home/user/pub3d/tex/calc.png'), .005), .150, .150, T + .01215, rz=-11)
    CR = tour('crayonm', [(.0004, 0), (.0040, .013), (.0040, .165), (.001, .166)], mat('crayonm', (.70, .10, .02), .4, coat=.4), 6)
    tel = telephone('fil1', 1.25)
    if PLAN == 'V2': pose(tel, .055, -.005, T + .0075, rz=-7); pose(CR, -.10, .13, T + .0055, 0, 90, 52)
    else: pose(tel, 5, 0, 0)
    importe('desk_lamp_arm_01', -.47, .55, T + .088, rz=205, s=.86)
    lampe('SPOT', -.26, .34, T + .56, 17, (1, .70, .42), (0, .06, T), .05, 112, .8); lampe('AREA', 1.0, 1.1, 1.9, 8, (.34, .50, 1), (0, .1, T), .9); lampe('AREA', 1.1, -1.2, 1.9, 1.8, (.45, .56, 1), (0, 0, T), 1.4); fondm.inputs[0].default_value = (.006, .009, .02, 1); fondm.inputs[1].default_value = .6
patine(sauf=('ecran', 'tel', 'papa', 'devis', 'calc', 'ville', 'flamme', 'cire', 'verre', 'vin', 'fir', 'lin', 'meche', 'orn', 'boum', 'murn'), poussiere=.10 if TABLE else .20, brillance=.10, couleur=(.62, .56, .46))


def V1(t):  # la bougie fond, la place reste vide
    u = lis(0, duree, t); f = lis(-.2, duree * .93, t)
    for b, h1 in zip(BOUGIES, (.075, .050)): b.regle(b.h + (h1 - b.h) * f, t * 2.2)
    vise(mel((-.16, -.80, 1.085), (-.075, -.56, 1.035), u), mel((-.03, .42, .955), (-.088, .16, .885), u), 34, 2.8, mel((-.2, -.11, T), (0, .10, T), lis(.4, 1.8, t)))


def V2(t):  # les messages de sa fille
    a, b = float(opt('m2', 1.2)), float(opt('m3', 2.6)); im = bpy.data.materials['ecran'].node_tree.nodes['tex']; im.image = bpy.data.images.load(TX + ('fil1.png' if t < a else 'fil2.png' if t < b else 'fil3.png'), check_existing=True)
    v = sum(math.exp(-((t - k - .22) / .16) ** 2) for k in (a, b)) * math.sin(t * 95); tel.rotation_euler = (0, 0, rad(-7 + 1.1 * v)); tel.location.x = .055 + .0009 * v  # vibration
    TL = lambda x, y: Vector((.055, -.005, T + .012)) + Matrix.Rotation(rad(-7), 3, 'Z') @ Vector((x, y, 0))
    y = .036 - .022 * lis(a - .1, a + .5, t) - .024 * lis(b - .1, b + .5, t); z = .205 - .055 * lis(0, b, t) - .015 * lis(b, duree, t); c = TL(-.002, y); vise(c + TL(.012 - .02 * lis(0, duree, t), -.105) - TL(0, 0) + Vector((0, 0, z)), c, 40, 5.6, None)


def V4(t):  # le devis raturé ; le crayon roule et s'arrête
    r = lis(.05, 1.15, t); CR.location = (.075 - .085 * r, .155 - .055 * r, T + .0062); CR.rotation_euler = (rad(560 * r), rad(90), 0); CR.rotation_mode = 'XYZ'
    CR.matrix_world = Matrix.Translation(CR.location) @ Matrix.Rotation(rad(-62 + 9 * r), 4, 'Z') @ Matrix.Rotation(rad(90), 4, 'Y') @ Matrix.Rotation(rad(-620 * r), 4, 'Z')
    u = lis(-.3, duree + .3, t); c = mel((-.045, .150, T), (-.012, -.012, T), u); vise(mel((.075, -.170, T + .27), (.060, -.215, T + .165), u), c, 40, 7, c)


def V5(t):  # il est rentré : devis signé, bougies presque finies
    for b, h in zip(BOUGIES, (.072, .047)): b.regle(h, t * 1.2)
    u = lis(-.3, duree + .3, t); vise(mel((.045, -.205, T + .235), (.05, -.86, 1.20), u ** 1.1), mel((.012, .024, T), (-.02, .32, .92), u), 34, 3.6, mel((.01, .02, T), (0, .14, T), u))


def FOND(t):
    for b in BOUGIES: b.regle(.12, 0)
    vise((.10, -.50, 1.16), (-.28, 2.0, 1.22), 34, 2.4, (.08, -.1, 1.1))


SOIR = True; exec(src2[src2.index('r = sc.render;'):].replace('max_bounces = 5', 'max_bounces = 7; c.transmission_bounces = 6'))
