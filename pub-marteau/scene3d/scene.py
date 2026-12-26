"""Atelier de la pub « Tape le nom de ta boîte » : tout le film est un seul plan qui descend le long d'un mur, comme on fait défiler une page.
blender -b --factory-startup -P scene.py -- --blend <sortie.blend> [--temps temps.json]   (construit et anime tout, une clé par image)"""
import bpy, json, math, os, random, sys
from mathutils import Matrix, Vector, Euler
A = sys.argv[sys.argv.index('--') + 1:]; arg = lambda k, d=None: A[A.index(k) + 1] if k in A else d
R = '/home/user/pub3d/marteau/'; MOD, TEX = R + 'modeles/', R + 'tex/'; ICI = os.path.dirname(os.path.abspath(__file__))
T = json.load(open(arg('--temps', ICI + '/../src/temps.json'))); IPS = int(arg('--ips', '30')); N = round(T['fin'] * IPS); random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; COL = S.collection
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
rad = math.radians; born = lambda x, a=0., b=1.: max(a, min(b, x)); lerp = lambda a, b, u: a + (b - a) * u
sort = lambda u: 1 - (1 - born(u)) ** 3; entre = lambda u: born(u) ** 3; dd = lambda u: (lambda x: x * x * x * (x * (x * 6 - 15) + 10))(born(u))
def ligne(t, K, f=dd):
    if t <= K[0][0]: return K[0][1]
    for (a, x), (b, y) in zip(K, K[1:]):
        if t < b: return x + (y - x) * f((t - a) / (b - a))
    return K[-1][1]
amorti = lambda d, fr, k: math.exp(-k * d) * math.sin(2 * math.pi * fr * d) if d > 0 else 0.

# ---------- matières
def mat(nom): m = bpy.data.materials.new(nom); m.use_nodes = True; return m, m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']
def image(n, l, f, brut=False, **k):
    i = n.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f, check_existing=True); i.extension = k.get('ext', 'REPEAT')
    if brut: i.image.colorspace_settings.name = 'Non-Color'
    return i
def simple(nom, c, r=.4, me=0., coat=0., bump=0., ech=60):
    m, n, l, b = mat(nom); b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = me; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08
    if bump:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = ech; t.inputs['Detail'].default_value = 6; u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .002
        g = n.new('ShaderNodeTexCoord'); l.new(g.outputs['Object'], t.inputs['Vector']); l.new(t.outputs['Fac'], u.inputs['Height']); l.new(u.outputs['Normal'], b.inputs['Normal'])
        q = n.new('ShaderNodeMapRange'); q.inputs['To Min'].default_value = max(0, r - .14); q.inputs['To Max'].default_value = r + .16; l.new(t.outputs['Fac'], q.inputs['Value']); l.new(q.outputs['Result'], b.inputs['Roughness'])
    return m
def bois(nom, tex, teinte=(1, 1, 1), lum=1., nor=.8, sat=1.):
    m, n, l, b = mat(nom); D = MOD + 'tex/' + tex + '/'; c = image(n, l, D + 'diffuse.jpg'); h = n.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = lum
    x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*teinte, 1); l.new(c.outputs[0], h.inputs['Color']); l.new(h.outputs[0], x.inputs[6]); l.new(x.outputs[2], b.inputs['Base Color'])
    if os.path.exists(D + 'rough.jpg'): r = image(n, l, D + 'rough.jpg', True); l.new(r.outputs[0], b.inputs['Roughness'])
    if os.path.exists(D + 'nor_gl.jpg'): r = image(n, l, D + 'nor_gl.jpg', True); q = n.new('ShaderNodeNormalMap'); q.inputs['Strength'].default_value = nor; l.new(r.outputs[0], q.inputs['Color']); l.new(q.outputs[0], b.inputs['Normal'])
    return m, n, l, b, x
def pose_img(nom, f, r=.3, coat=0., bosse=0., use=0.):
    """Surface peinte : image par les UV, usure et éclats sur les bords."""
    m, n, l, b = mat(nom); i = image(n, l, f, ext='EXTEND'); b.inputs['Roughness'].default_value = r; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .06; src = i.outputs[0]
    if use:
        g = n.new('ShaderNodeTexCoord'); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 26; t.inputs['Detail'].default_value = 9; t.inputs['Roughness'].default_value = .68; l.new(g.outputs['Object'], t.inputs['Vector'])
        sep = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['UV'], sep.inputs[0]); bord = None
        for ax in (0, 1):
            a = n.new('ShaderNodeMath'); a.operation = 'SUBTRACT'; a.inputs[1].default_value = .5; l.new(sep.outputs[ax], a.inputs[0]); q = n.new('ShaderNodeMath'); q.operation = 'ABSOLUTE'; l.new(a.outputs[0], q.inputs[0])
            if bord: z = n.new('ShaderNodeMath'); z.operation = 'MAXIMUM'; l.new(bord, z.inputs[0]); l.new(q.outputs[0], z.inputs[1]); bord = z.outputs[0]
            else: bord = q.outputs[0]
        p = n.new('ShaderNodeMath'); p.operation = 'MULTIPLY_ADD'; p.inputs[1].default_value = .5 * use; l.new(t.outputs['Fac'], p.inputs[0]); l.new(bord, p.inputs[2]); s = n.new('ShaderNodeMapRange'); s.inputs['From Min'].default_value = .5 + .30 * use; s.inputs['From Max'].default_value = .5 + .31 * use; l.new(p.outputs[0], s.inputs['Value'])
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs[7].default_value = (.035, .018, .012, 1); l.new(s.outputs[0], x.inputs[0]); l.new(src, x.inputs[6]); src = x.outputs[2]; u = n.new('ShaderNodeBump'); u.invert = True; u.inputs['Distance'].default_value = .0006; l.new(s.outputs[0], u.inputs['Height']); l.new(u.outputs[0], b.inputs['Normal'])
    l.new(src, b.inputs['Base Color']); return m
def decal(nom, f, c, usure=.5, r=.75):
    """Peinture au pochoir : posée sur le mur, mangée par le grain du bois."""
    m, n, l, b = mat(nom); i = image(n, l, f, ext='CLIP'); b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; g = n.new('ShaderNodeTexCoord'); p = n.new('ShaderNodeMapping'); p.inputs['Scale'].default_value = (60, 60, 9)
    t = n.new('ShaderNodeTexNoise'); t.inputs['Detail'].default_value = 8; t.inputs['Roughness'].default_value = .7; t.inputs['Scale'].default_value = 1; l.new(g.outputs['Object'], p.inputs[0]); l.new(p.outputs[0], t.inputs['Vector']); s = n.new('ShaderNodeMapRange'); s.inputs['From Min'].default_value = .30 * usure; s.inputs['From Max'].default_value = .30 * usure + .22; s.inputs['To Min'].default_value = .1; s.inputs['To Max'].default_value = .97; l.new(t.outputs['Fac'], s.inputs['Value'])
    x = n.new('ShaderNodeMath'); x.operation = 'MULTIPLY'; l.new(i.outputs[1], x.inputs[0]); l.new(s.outputs[0], x.inputs[1]); l.new(x.outputs[0], b.inputs['Alpha']); return m

# ---------- formes
def lier(o, m=None, parent=None):
    COL.objects.link(o)
    if m: o.data.materials.append(m)
    if parent: o.parent = parent
    return o
def vide(nom, p=(0, 0, 0), parent=None): o = bpy.data.objects.new(nom, None); o.location = p; o.empty_display_size = .02; return lier(o, parent=parent)
def boite(nom, sx, sy, sz, m, p=(0, 0, 0), bis=.002, uv=1., du=(0, 0), parent=None, tourne=False):
    """Boîte centrée ; UV à plat en mètres (x, z) × uv, décalés de du."""
    x, y, z = sx / 2, sy / 2, sz / 2; V = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]; F = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)]
    me = bpy.data.meshes.new(nom); me.from_pydata(V, [], F); u = me.uv_layers.new()
    for f in me.polygons:
        for li in f.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co; a, b = ((c.x + (c.y + y) * (1 if c.x > 0 else -1)), c.z + (c.y + y) * (1 if c.z > 0 else -1)); u.data[li].uv = ((b if tourne else a) * uv + du[0], (a if tourne else b) * uv + du[1])
    o = lier(bpy.data.objects.new(nom, me), m, parent); o.location = p
    if bis: q = o.modifiers.new('b', 'BEVEL'); q.width = bis; q.segments = 2; me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o
def plaque(nom, w, h, m, ray=.008, ep=.003, bombe=.004, parent=None, nx=24, nz=10):
    """Plaque arrondie et bombée, face vers la caméra (-y), UV 0-1 sur la face."""
    V, F, U = [], [], []; n = nx + 1
    def coin(x, z):
        dx, dz = abs(x) - (w / 2 - ray), abs(z) - (h / 2 - ray)
        if dx > 0 and dz > 0: d = math.hypot(dx, dz); k = ray / d if d > ray else 1; x, z = math.copysign(w / 2 - ray + dx * k, x), math.copysign(h / 2 - ray + dz * k, z)
        return x, z
    gx = sorted({round(v, 5) for v in [w * (i / nx - .5) for i in range(n)] + [s * (w / 2 - ray * q) for s in (-1, 1) for q in (.08, .3, .6)]}); gz = sorted({round(v, 5) for v in [h * (i / nz - .5) for i in range(nz + 1)] + [s * (h / 2 - ray * q) for s in (-1, 1) for q in (.08, .3, .6)]}); n = len(gx)
    for z in gz:
        for x in gx: a, c = coin(x, z); V.append((a, -ep - bombe * (1 - (2 * a / w) ** 4) * (1 - (2 * c / h) ** 4), c)); U.append((a / w + .5, c / h + .5))
    for j in range(len(gz) - 1):
        for i in range(n - 1): k = j * n + i; F.append((k, k + 1, k + n + 1, k + n))
    me = bpy.data.meshes.new(nom); me.from_pydata(V, [], F); u = me.uv_layers.new(); [setattr(u.data[li], 'uv', U[me.loops[li].vertex_index]) for li in range(len(me.loops))]; me.polygons.foreach_set('use_smooth', [True] * len(F)); o = lier(bpy.data.objects.new(nom, me), m, parent); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = ep; q.offset = -1; return o
def carte(nom, w, h, m, p, parent=None):
    me = bpy.data.meshes.new(nom); me.from_pydata([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(); [setattr(u.data[i], 'uv', q) for i, q in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]; o = lier(bpy.data.objects.new(nom, me), m, parent); o.location = p; return o
def cyl(nom, r, h, m, p, rot=(rad(90), 0, 0), parent=None, seg=24, r2=None):
    r2 = r if r2 is None else r2; V = [(q * math.cos(2 * math.pi * i / seg), q * math.sin(2 * math.pi * i / seg), z) for q, z in ((r, -h / 2), (r2, h / 2)) for i in range(seg)]; F = [(i, (i + 1) % seg, seg + (i + 1) % seg, seg + i) for i in range(seg)] + [tuple(range(seg))[::-1], tuple(range(seg, 2 * seg))]
    me = bpy.data.meshes.new(nom); me.from_pydata(V, [], F); o = lier(bpy.data.objects.new(nom, me), m, parent); o.location = p; o.rotation_euler = rot; q = o.modifiers.new('b', 'BEVEL'); q.width = min(r, r2 or r) * .18; q.segments = 2; me.polygons.foreach_set('use_smooth', [i < seg for i in range(len(F))]); return o
def modele(n, ech=1., parent=None):
    a = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{MOD}{n}/{n}.gltf'); e = vide(n, parent=parent); e.scale = (ech,) * 3
    for o in bpy.data.objects:
        if o not in a and o.parent is None and o != e: o.parent = e
    return e
POL = {k: bpy.data.fonts.load(f'{R}polices/ba{k}.ttf') for k in (700, 800)}
def texte(c, taille, ep, m, pol=800, bis=.0007, parent=None, aligne='LEFT'):
    d = bpy.data.curves.new(c, 'FONT'); d.body = c; d.font = POL[pol]; d.size = taille; d.extrude = ep; d.bevel_depth = bis; d.bevel_resolution = 2; d.align_x = aligne; o = lier(bpy.data.objects.new('t-' + c, d), m, parent); return o
_av = json.load(open(R + 'polices/avances.json')); avance = lambda c: _av[c]
def vis(p, parent, r=.0055, m=None): o = cyl('vis', r, .003, m or ACIER, p, parent=parent); f = boite('fente', r * 1.7, .0012, r * .28, NOIR, (0, 0, .0016), 0, parent=o); f.rotation_euler = (rad(90), 0, 0); o.rotation_euler = (rad(90), random.uniform(0, 3), 0); return o

ACIER = simple('acier', (.58, .57, .55), .3, 1, bump=.15, ech=120); LAITON = simple('laiton', (.78, .53, .22), .26, 1, bump=.12, ech=70); NOIR = simple('noir', (.012, .012, .014), .5); EMAIL = simple('email', (.86, .84, .78), .16, 0, 1., bump=.05, ech=30)
LETTRE = simple('lettre', (.50, .028, .014), .24, 0, 1.); DOS = simple('dos', (.80, .74, .60), .4); ROUILLE = simple('rouille', (.16, .06, .025), .8, .3, bump=.6, ech=200); ORANGE = simple('orange', (.78, .20, .035), .3, 0, .8)

# ---------- le mur
MUR, *_ = bois('mur', 'wood_planks_grey', (1.0, .90, .80), 1.15, 1.0, .75); LARG = .15; HAUT, BAS = 1.3, -4.6; fond = boite('fond', 3, .02, 8, NOIR, (0, .05, -1.6), 0)
for i in range(-6, 7):
    k = i % 5; w = LARG - .0025; boite(f'pl{i}', w, .022, HAUT - BAS, MUR, (i * LARG, .011 + random.uniform(-.0012, .0016), (HAUT + BAS) / 2), .0022, 1 / (LARG * 5), ((k + .5) / 5, random.random()))
F1 = decal('f1', TEX + 'pochoir1.png', (.88, .84, .74), .75); F2 = decal('f2', TEX + 'pochoir2.png', (.88, .84, .74), .9); carte('pochoir1', .345, .138, F1, (0, -.0022, .118)); carte('pochoir2', .30, .0364, F2, (0, -.0022, -.0665))

# ---------- la barre de recherche
BARRE = vide('barre'); fb = plaque('barre-f', .352, .078, EMAIL, .039, .006, .0015, BARRE, 40, 12); bpy.context.view_layer.update()
def cadre(nom, w, h, r, ep, m, parent, y):
    c = bpy.data.curves.new(nom, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = ep; c.bevel_resolution = 4; P = []
    for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)): P += [(sx * (w / 2 - r) + r * math.cos(rad(a0 + a)), y, sz * (h / 2 - r) + r * math.sin(rad(a0 + a))) for a in range(0, 91, 9)]
    s = c.splines.new('POLY'); s.points.add(len(P) - 1); [setattr(s.points[i], 'co', (*p, 1)) for i, p in enumerate(P)]; s.use_cyclic_u = True; return lier(bpy.data.objects.new(nom, c), m, parent)
cadre('jonc', .352, .078, .039, .0032, LAITON, BARRE, -.005)
LOUPE = modele('magnifying_glass_01', .235, BARRE); LOUPE.location = (-.122, -.0125, -.026)
VERRE, n, l, b = mat('verre'); b.inputs['Base Color'].default_value = (.75, .88, .95, 1); b.inputs['Roughness'].default_value = .05; b.inputs['Alpha'].default_value = .28; b.inputs['Coat Weight'].default_value = 1
for o in LOUPE.children_recursive:
    if o.type == 'MESH':
        for s in o.material_slots:
            if 'lense' in s.material.name: s.material = VERRE
LOUPE.scale = (.262,) * 3
LENT, n, l, b = mat('lentille'); b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = 1.15; b.inputs['Roughness'].default_value = 0; b.inputs['Base Color'].default_value = (.97, .99, 1, 1)
LOUPE2 = vide('loupe2'); lm = modele('magnifying_glass_01', 1, LOUPE2); lm.location = (0, 0, -.206)
for o in lm.children_recursive:
    if o.type == 'MESH':
        for s in o.material_slots:
            if 'lense' in s.material.name: s.material = LENT; LOUPE.rotation_euler = (0, rad(-42), 0)
CASSE = .086
def mot(m, x0, taille=CASSE, place=.232):
    s = sum(avance(c) for c in m); taille = min(taille, place / s); L, x = [], x0 + (place - s * taille) * .35
    for c in m:
        if c != ' ': e = vide('l-' + c, parent=BARRE); o = texte(c, taille, .0024, LETTRE, parent=e, aligne='CENTER'); o.rotation_euler = (rad(90), 0, 0); o.location = (0, -.0030, -taille * .34); L.append((e, x + avance(c) * taille / 2, c))
        x += avance(c) * taille
    return L
MOT1 = mot('ta boîte', -.086); MOT2 = mot('ton métier', -.086)

# ---------- marteau
EM = 1.5; MART = vide('mart'); mm = modele('cross_pein_hammer', EM, MART)

# ---------- résultats
def enseigne(nom, w, h, f, ray=.009): e = vide(nom); p = plaque(nom + '-f', w, h, pose_img(nom, f, .2, .9, use=.62), ray, .003, .005, e); [vis((sx * (w / 2 - .0125), -.0052, sz * (h / 2 - .0125)), e, .0042) for sx in (-1, 1) for sz in (-1, 1)]; return e
P1 = enseigne('plaque1', .34, .1075, TEX + 'plaque1.png'); P2 = enseigne('plaque2', .34, .1075, TEX + 'plaque2.png'); PF = enseigne('final', .345, .127, TEX + 'final.png')
PT = enseigne('titre', .325, .1004, TEX + 'titre.png'); PA = enseigne('arza', .31, .070, TEX + 'arza.png', .007)
PO = vide('offre'); PO_M = pose_img('offre', TEX + 'offre.png', .2, .9, use=.62); plaque('offre-f', .34, .10, PO_M, .009, .003, .005, PO); [vis((sx * .157, -.0052, sz * .037), PO, .0042) for sx in (-1, 1) for sz in (-1, 1)]

# ---------- ta planche : dessous le nouveau site, dessus trois bandes que le rabot enlève
LP, HP, EP = .285, .3868, .016; PL = vide('planche'); CHENE, *_ = bois('chene', 'oak_veneer_01', (1, .86, .68), .95, .5)
boite('dos', LP, EP, HP, CHENE, (0, EP / 2, 0), .0015, 1.2, parent=PL); [boite('tasseau', LP * .92, .014, .035, CHENE, (0, EP + .007, z), .002, 1.2, (.3, .1), PL, True) for z in (-.13, .13)]
SITE, n, l, b = mat('site'); i = image(n, l, TEX + 'neuf.png', ext='EXTEND'); g = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, .5, 1); l.new(g.outputs['UV'], mp.inputs[0]); l.new(mp.outputs[0], i.inputs[0]); b.inputs['Base Color'].default_value = (.01, .01, .012, 1); b.inputs['Roughness'].default_value = .14; l.new(i.outputs[0], b.inputs['Emission Color']); LUEUR = b.inputs['Emission Strength']; DEFILE = mp.inputs['Location']
carte('site', LP - .004, HP - .004, SITE, (0, -.0004, 0), PL)
OLD, n, l, b, mx = bois('vieux', 'rough_wood', (1.0, .95, .84), 2.1, .9, .6); i = image(n, l, TEX + 'vieux.png', ext='EXTEND'); g = n.new('ShaderNodeTexCoord'); g.object = PL; mp = n.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (.5, .5, 0); mp.inputs['Scale'].default_value = (1 / LP, 1 / HP, 1); sw = n.new('ShaderNodeSeparateXYZ'); cb = n.new('ShaderNodeCombineXYZ'); l.new(g.outputs['Object'], sw.inputs[0]); l.new(sw.outputs[0], cb.inputs[0]); l.new(sw.outputs[2], cb.inputs[1]); l.new(cb.outputs[0], mp.inputs[0]); l.new(mp.outputs[0], i.inputs[0])
nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1; nz.inputs['Detail'].default_value = 9; nz.inputs['Roughness'].default_value = .72; m2 = n.new('ShaderNodeMapping'); m2.inputs['Scale'].default_value = (150, 150, 26); l.new(g.outputs['Object'], m2.inputs[0]); l.new(m2.outputs[0], nz.inputs['Vector']); rg = n.new('ShaderNodeMapRange'); rg.inputs['From Min'].default_value = .31; rg.inputs['From Max'].default_value = .39; l.new(nz.outputs['Fac'], rg.inputs['Value']); mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; l.new(i.outputs[1], mu.inputs[0]); l.new(rg.outputs[0], mu.inputs[1])
mw = n.new('ShaderNodeMapping'); mw.inputs['Scale'].default_value = (1.9, 1.9, 1); l.new(cb.outputs[0], mw.inputs[0]); [l.new(mw.outputs[0], q.inputs[0]) for q in n if q.type == 'TEX_IMAGE' and q != i]
x2 = n.new('ShaderNodeMix'); x2.data_type = 'RGBA'; l.new(mu.outputs[0], x2.inputs[0]); l.new(mx.outputs[2], x2.inputs[6]); l.new(i.outputs[0], x2.inputs[7]); l.new(x2.outputs[2], b.inputs['Base Color'])
EV = .0026; LB = LP / 3; BANDES = [boite(f'bande{k}', LB - .0007, EV, HP, OLD, ((k - 1) * LB, -.0004 - EV / 2 - .0004, 0), 0, parent=PL) for k in range(3)]
CLOU = vide('clou'); cyl('clou-t', .0062, .002, ROUILLE, (0, -.022, 0), parent=CLOU); cyl('clou-c', .0021, .05, ROUILLE, (0, .002, 0), parent=CLOU)
ETAG = -1.95; boite('rail', 2.2, .0245, .046, bois('etag', 'wood_table_worn', (.80, .74, .68), 1.5, .7)[0], (0, -.01225, ETAG - .023), .003, 1.4, tourne=True)

# ---------- rabot et copeaux
RABOT = vide('rabot'); rm_ = modele('hand_plane_no4', 1.16, RABOT); rm_.rotation_euler = (0, 0, 0)
COP, n, l, b = mat('copeau'); geo = n.new('ShaderNodeNewGeometry'); i = image(n, l, MOD + 'tex/oak_veneer_01/diffuse.jpg'); v = image(n, l, MOD + 'tex/rough_wood/diffuse.jpg'); x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; l.new(geo.outputs['Backfacing'], x.inputs[0]); l.new(i.outputs[0], x.inputs[7]); l.new(v.outputs[0], x.inputs[6]); l.new(x.outputs[2], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .7; b.inputs['Transmission Weight'].default_value = 0; b.inputs['Subsurface Weight'].default_value = .25; b.inputs['Subsurface Radius'].default_value = (.01, .006, .003)
def copeau(nom, larg, tours, r0, r1, ph=0):
    ns, V, F, U = 150, [], [], []; h = random.choice((-1, 1)) * random.uniform(1.12, 1.4); fr = [random.uniform(0, 6) for _ in range(4)]   # boucle de ruban : les tours s'écartent, bords déchirés
    for i in range(ns + 1):
        u = i / ns; a = ph + u * tours * 2 * math.pi; r = lerp(r0, r1, u ** .8)
        for s in (-1, -.33, .33, 1): e = 1 + .07 * math.sin(a * 3.1 + fr[0]) + .06 * math.sin(a * 7.3 + fr[1]); eff = min(1, u / .10, (1 - u) / .07) ** .5; rr = r * (1 + .10 * math.sin(a * .8 + fr[2])); V.append((s * larg / 2 * e * max(.12, eff) + h * larg * (u - .5) * tours, rr * math.cos(a), rr * math.sin(a) + .0016 * s * s)); U.append((s * .06 + .3, u * tours * .09))
    for i in range(ns):
        for j in range(3): k = i * 4 + j; F.append((k, k + 1, k + 5, k + 4))
    me = bpy.data.meshes.new(nom); me.from_pydata(V, [], F); q = me.uv_layers.new(); [setattr(q.data[li], 'uv', U[me.loops[li].vertex_index]) for li in range(len(me.loops))]; me.polygons.foreach_set('use_smooth', [True] * len(F)); return lier(bpy.data.objects.new(nom, me), COP)
etat_ = random.getstate(); NC = 3; COPEAUX = [[copeau(f'cop{k}{j}', LB * random.uniform(.30, .42), random.uniform(1.9, 2.9), random.uniform(.026, .034), random.uniform(.012, .018), random.uniform(0, 6)) for j in range(NC)] for k in range(3)]; random.setstate(etat_); [random.random() for _ in range(36)]   # le reste du décor garde exactement ses places

# ---------- mètre ruban
METRE = vide('metre'); mt = modele('measuring_tape_01', 1.75, METRE); ZM = ETAG - .03
RUB, n, l, b = mat('ruban'); i = image(n, l, TEX + 'ruban.png', ext='EXTEND'); l.new(i.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .28; b.inputs['Coat Weight'].default_value = .5; geo = n.new('ShaderNodeNewGeometry'); sp = n.new('ShaderNodeSeparateXYZ'); l.new(geo.outputs['Position'], sp.inputs[0]); cm = n.new('ShaderNodeMath'); cm.operation = 'LESS_THAN'; cm.inputs[1].default_value = ZM - .075; l.new(sp.outputs[2], cm.inputs[0]); l.new(cm.outputs[0], b.inputs['Alpha'])
LR, LG = .046, 1.2; BOUT = vide('bout'); V, F, U = [], [], []
for j in range(41):
    for s in range(7): q = s / 6 - .5; V.append((q * LR, -.004 - .006 * (1 - (2 * q) ** 2), j / 40 * LG)); U.append((q + .5, j / 40))
for j in range(40):
    for s in range(6): k = j * 7 + s; F.append((k, k + 1, k + 8, k + 7))
me = bpy.data.meshes.new('ruban'); me.from_pydata(V, [], F); u = me.uv_layers.new(); [setattr(u.data[li], 'uv', U[me.loops[li].vertex_index]) for li in range(len(me.loops))]; me.polygons.foreach_set('use_smooth', [True] * len(F)); lier(bpy.data.objects.new('ruban', me), RUB, BOUT)
boite('crochet', LR * 1.02, .016, .0022, ACIER, (0, -.004, .0), .0006, parent=BOUT); boite('crochet2', LR * .8, .0016, .016, ACIER, (0, -.0108, .008), .0005, parent=BOUT)
ETIQ = []; XT = -.150   # le ruban descend à gauche, les plaques de l'offre s'ouvrent à droite et restent toutes à l'écran
for k, (f, z, s) in enumerate((('et5', -2.250, 1), ('et10', -2.345, 1), ('etn', -2.440, 1))):
    e = vide(f, (XT + .033, -.006, z)); w, h = .288, .0847; plaque(f + '-f', w, h, pose_img(f, TEX + f + '.png', .32, .5, use=.5), .006, .003, .0012, e).location = (s * w / 2, 0, 0); boite(f + '-d', w - .008, .0016, h - .008, DOS, (s * w / 2, .0044, 0), .0006, 1).parent = e; [vis((s * .006, -.004, q * h * .36), e, .0032, LAITON) for q in (-1, 1)]; ETIQ.append((e, s, z))
ZP = -2.585; PRIX = vide('prix', (0, 0, ZP)); xs = 0; CH = []
TP = .142; larg = sum(avance(c) if c != ' ' else .13 for c in '1 000 €') * TP; xs = -larg / 2
for c in '1 000 €':
    if c == ' ': xs += .13 * TP; continue
    e = vide('p-' + c, parent=PRIX); o = texte(c, TP, .011, ORANGE, bis=.0016, parent=e, aligne='CENTER'); o.rotation_euler = (rad(90), 0, 0); o.location = (0, -.012, -TP * .35); CH.append((e, xs + avance(c) * TP / 2)); xs += avance(c) * TP
QM = []   # quatre « ? » tiennent la place du prix : on comprend sans le son qu'un chiffre arrive, et chaque chiffre fait tomber le sien
for i in range(4): e = vide(f'q{i}', parent=PRIX); o = texte('?', TP * .94, .009, EMAIL, bis=.0014, parent=e, aligne='CENTER'); o.rotation_euler = (rad(90), 0, 0); o.location = (0, -.010, -TP * .34); QM.append((e, CH[i][1]))
TC = enseigne('compris', .30, .073, TEX + 'compris.png', .007); ZT = ZP - .110

# ---------- décor accroché, qu'on croise en descendant
def accroche(n, x, z, ech=1., rot=(0, 0, 0), y=-.03): e = modele(n, ech); e.location = (x, y, z); e.rotation_euler = [rad(a) for a in rot]; cyl('clou', .004, .05, ROUILLE, (x, -.02, z + .02)); return e
accroche('handsaw_wood', -.185, -1.05, .85, (90, 0, 0), -.02); accroche('pliers', .14, -.98, 1.05, y=-.014); accroche('adjustable_wrench', .20, -1.28, 1.1, (0, 180, 0), -.02); accroche('trowel_01', -.158, -1.42, 1., (90, 0, 90), -.05); accroche('screwdriver', .06, -1.22, 1.1, (0, 180, 0), -.016); accroche('garden_gloves_01', .235, -1.62, .9, (90, 0, 20), -.02)
accroche('vintage_hand_drill', -.235, -2.30, .9, (0, 180, 0), -.04); accroche('pliers', .25, -2.42, 1., (0, 8, 0), -.014); accroche('adjustable_wrench', -.24, -2.70, 1., (0, 186, 0), -.02)

# ---------- éclats de bois
ECL = []; ME = [boite(f'ecl{k}', random.uniform(.0012, .003), random.uniform(.0008, .002), random.uniform(.005, .015), CHENE, bis=0, uv=6, du=(random.random(), random.random())) for k in range(150)]; [setattr(o, 'location', (0, 9, 0)) for o in ME]
def gerbe(t0, p, n, v=.9, cone=1.):
    for _ in range(n):
        if ME: o = ME.pop(); a = random.uniform(0, 2 * math.pi); q = v * random.uniform(.35, 1.2); ECL.append((o, t0, Vector(p), Vector((math.cos(a) * q * cone, -q * random.uniform(.3, 1.1), math.sin(a) * q * cone + .25 * v)), Vector([random.uniform(-30, 30) for _ in range(3)])))

# ---------- lumière et caméra
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; n, l = W.node_tree.nodes, W.node_tree.links; e = n.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(R + 'hdri/atelier.hdr'); l.new(e.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = .34
RIG = vide('rig')
def aire(nom, p, vers, puis, w, h, c): d = bpy.data.lights.new(nom, 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = w, h; d.energy = puis; d.color = c; o = lier(bpy.data.objects.new(nom, d), parent=RIG); o.location = p; o.rotation_euler = (Vector(vers) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); return o
aire('fenetre', (-.95, -.75, .75), (0, 0, 0), 40, .32, .5, (1, .93, .84)); aire('chaud', (.85, -.45, -.55), (0, 0, -.05), 9, .25, .5, (1, .62, .32)); aire('froid', (.7, -1.2, .9), (0, 0, 0), 4.5, .8, .8, (.72, .84, 1))
cd = bpy.data.cameras.new('cam'); cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 20.25; cd.lens = 45; CAM = lier(bpy.data.objects.new('cam', cd)); S.camera = CAM; cd.dof.use_dof = True; cd.dof.aperture_fstop = 5.6; cd.clip_start = .02
exec(open(ICI + '/anime.py').read())

S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.use_denoising = True; S.cycles.denoiser = 'OPENIMAGEDENOISE'; S.cycles.max_bounces = 5; S.cycles.diffuse_bounces = 2; S.cycles.glossy_bounces = 3; S.cycles.transparent_max_bounces = 6; S.cycles.transmission_bounces = 3; S.cycles.caustics_reflective = S.cycles.caustics_refractive = False; S.cycles.sample_clamp_indirect = 4; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .03
S.render.resolution_x, S.render.resolution_y = 1080, 1920; S.render.fps = IPS; S.frame_start, S.frame_end = 0, N - 1; S.render.use_motion_blur = True; S.render.motion_blur_shutter = .55; S.render.use_persistent_data = True; S.view_settings.view_transform = 'Khronos PBR Neutral'; S.view_settings.exposure = float(arg('--expo', '-.1')); S.render.image_settings.file_format = 'WEBP'; S.render.image_settings.quality = 96
if '--nuit' in sys.argv: exec(open(ICI + '/nuit.py').read())
if '--lampe' in sys.argv: exec(open(ICI + '/lampe.py').read())
bpy.ops.wm.save_as_mainfile(filepath=arg('--blend', '/home/user/pub3d/marteau/atelier.blend'), compress=False); print('BLEND', N, 'images', len(bpy.data.objects), 'objets')
