# Habitacle de voiture la nuit + organiseur de console (Cycles CPU). Voir rendu.py pour les plans.
# blender -b --factory-startup -P scene3d/scene.py -- --plan A6 --temps 0,1.2 --echelle 0.4 --ech 12 --sortie /home/user/pub3d/testh
import bpy, bmesh, json, math, os, random, sys, time
from mathutils import Vector, Matrix, Euler
A = sys.argv[sys.argv.index('--') + 1:]
opt = lambda n, d=None: A[A.index('--' + n) + 1] if '--' + n in A else d
T, MT = '/home/user/pub3d/texh/', '/home/user/pub3d/mat/'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
random.seed(3)
PLAN = opt('plan', 'A6')
rad = math.radians
lis = lambda a, b, t: (lambda u: u * u * (3 - 2 * u))(min(1, max(0, (t - a) / (b - a))))  # passage doux de 0 à 1 entre a et b


# ---------- matières ----------
def mat(nom, c=(.8, .8, .8), rug=.5, metal=0, tex=None, emi=0, coat=0, nor=None, ech=6, force=.5, sss=0, rmap=None, bruit=0):
    m = bpy.data.materials.new(nom); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.01, .006, .002)

    def image(f, brut=False, e=None):
        t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f, check_existing=True)
        if brut: t.image.colorspace_settings.name = 'Non-Color'
        if e:
            u, k = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeMapping'); k.inputs['Scale'].default_value = (e, e, e); L.new(u.outputs['UV'], k.inputs[0]); L.new(k.outputs[0], t.inputs[0])
        else: t.extension = 'EXTEND'
        return t
    if tex:
        t = image(T + tex)
        if emi: b.inputs['Base Color'].default_value = (.004, .004, .005, 1); L.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emi
        else: L.new(t.outputs[0], b.inputs['Base Color'])
    elif emi: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = emi
    if nor:
        n = N.new('ShaderNodeNormalMap'); n.inputs['Strength'].default_value = force; L.new(image(f'{MT}{nor}/nor.jpg', True, ech).outputs[0], n.inputs['Color']); L.new(n.outputs[0], b.inputs['Normal'])
        if rmap:
            r = N.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = rmap; L.new(image(f'{MT}{nor}/rough.jpg', True, ech).outputs[0], r.inputs['Value']); L.new(r.outputs[0], b.inputs['Roughness'])
    if bruit:
        n, u = N.new('ShaderNodeTexNoise'), N.new('ShaderNodeBump'); n.inputs['Scale'].default_value = bruit; u.inputs['Strength'].default_value = .5; u.inputs['Distance'].default_value = .001; L.new(n.outputs[0], u.inputs['Height']); L.new(u.outputs[0], b.inputs['Normal'])
    return m


CUIR = mat('cuir', (.020, .020, .023), .42, nor='fabric_leather_01', ech=5, force=.55, rmap=(.30, .58))
CUIR2 = mat('cuir2', (.028, .028, .031), .5, nor='fabric_leather_01', ech=5, force=.5, rmap=(.36, .62))
SIMILI = mat('simili', (.017, .017, .019), .36, nor='fabric_leather_01', ech=9, force=.35, rmap=(.24, .46))
PLAST = mat('plast', (.012, .012, .014), .42, bruit=900)
LAQUE = mat('laque', (.004, .004, .005), .13, coat=.6)
CHROME = mat('chrome', (.82, .83, .86), .12, 1)
ROUGE = mat('rouge', (.50, .018, .012), .38, coat=.3)
FIL = mat('fil', (.16, .16, .17), .7)
FILN = mat('filn', (.03, .03, .032), .6)


# ---------- géométrie ----------
def objet(nom, bm, m, lisse=True):
    for f in bm.faces: f.smooth = lisse
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free(); me.materials.append(m); o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); return o


def pose(o, x, y, z, rx=0, ry=0, rz=0):
    o.location = (x, y, z); o.rotation_euler = (rad(rx), rad(ry), rad(rz)); return o


def boite(nom, w, d, h, m, bis=.004, seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.name = nom; o.scale = (w, d, h); bpy.ops.object.transform_apply(scale=True)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bis; b.segments = seg; b.limit_method = 'NONE'; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o


def arrondi(w, h, r, n=10):  # contour d'un rectangle arrondi
    P = []
    for cx, cy, a0 in [(w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)]: P += [(cx + r * math.cos(rad(a0 + i * 90 / n)), cy + r * math.sin(rad(a0 + i * 90 / n))) for i in range(n + 1)]
    return P


def plaque(nom, w, h, m, r=0, ep=0, bis=0):
    bm = bmesh.new(); uv = bm.loops.layers.uv.new(); P = arrondi(w, h, r) if r else [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    f = bm.faces.new([bm.verts.new((*p, 0)) for p in P])
    for l in f.loops: l[uv].uv = (l.vert.co.x / w + .5, l.vert.co.y / h + .5)
    if ep: g = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in g['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, ep)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = objet(nom, bm, m, False)
    if bis:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bis; b.segments = 4; b.angle_limit = rad(50)
        for p in o.data.polygons: p.use_smooth = True
        o.modifiers.new('w', 'WEIGHTED_NORMAL')
    return o


def tour(nom, prof, m, n=56):
    bm = bmesh.new(); an = [[bm.verts.new((r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z)) for k in range(n)] for r, z in prof]
    for a, b in zip(an, an[1:]):
        for k in range(n): bm.faces.new([a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]])
    bm.faces.new(an[-1]); bm.faces.new(an[0][::-1]); return objet(nom, bm, m)


def tube(nom, P, r, m, ferme=False, res=8):
    c = bpy.data.curves.new(nom, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; s = c.splines.new('POLY'); s.points.add(len(P) - 1); s.use_cyclic_u = ferme; s.use_smooth = True
    for q, p in zip(s.points, P): q.co = (*p, 1)
    c.materials.append(m); o = bpy.data.objects.new(nom, c); sc.collection.objects.link(o); return o


def couture(nom, P, m, pas=.0062, lg=.0042, r=.00055):  # points de couture le long d'une ligne
    P = [Vector(p) for p in P]; bm = bmesh.new(); reste = 0
    for a, b in zip(P, P[1:]):
        L = (b - a).length
        if L < 1e-6: continue
        d = (b - a) / L; q = d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); s = reste
        while s < L: bmesh.ops.create_cone(bm, segments=6, radius1=r, radius2=r, depth=lg, cap_ends=True, matrix=Matrix.Translation(a + d * s) @ q); s += pas
        reste = s - L
    return objet(nom, bm, m)


def coussin(nom, w, d, r, m, bol=.035, lb=.105, canal=.062, prof=.16, creux=.006, bombe=.012):
    """Assise ou dossier de siège : bourrelets latéraux, canaux cousus, bords arrondis."""
    arc = [math.sin(rad(a)) for a in range(0, 91, 9)]
    ax = lambda L, n: [-L / 2 + r - r * s for s in arc[::-1]] + [(-L / 2 + r) + (L - 2 * r) * i / n for i in range(1, n)] + [L / 2 - r + r * s for s in arc]
    X, Y = ax(w, 80), ax(d, 100); bm = bmesh.new(); uv = bm.loops.layers.uv.new(); V = []

    def haut(x, y):
        b = lis(w / 2 - lb - .012, w / 2 - lb + .045, abs(x)); z = bol * b * (1 - .35 * lis(w / 2 - .05, w / 2, abs(x))) + bombe * (1 - (x / (w / 2)) ** 2)
        c = 1 - lis(w / 2 - lb - .02, w / 2 - lb - .006, abs(x))
        z -= creux * c * max(0, abs(math.cos(math.pi * y / canal))) ** 14 + .009 * math.exp(-((abs(x) - (w / 2 - lb)) / .0045) ** 2)
        return z
    for x in X:
        col = []
        for y in Y:
            dx, dy = max(0, abs(x) - (w / 2 - r)), max(0, abs(y) - (d / 2 - r)); q = math.hypot(dx, dy); px, py = x, y
            if q > r: px, py = x - math.copysign(dx * (1 - r / q), x), y - math.copysign(dy * (1 - r / q), y); q = r
            col.append(bm.verts.new((px, py, haut(px, py) - (r - math.sqrt(max(0, r * r - q * q))))))
        V.append(col)
    for i in range(len(X) - 1):
        for j in range(len(Y) - 1): bm.faces.new([V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]])
    bord = [V[i][0] for i in range(len(X))] + [V[-1][j] for j in range(1, len(Y))] + [V[i][-1] for i in range(len(X) - 2, -1, -1)] + [V[0][j] for j in range(len(Y) - 2, 0, -1)]
    bas = [bm.verts.new((v.co.x, v.co.y, -prof)) for v in bord]
    for k in range(len(bord)): k2 = (k + 1) % len(bord); bm.faces.new([bord[k2], bord[k], bas[k], bas[k2]])
    for f in bm.faces:
        for l in f.loops: c = l.vert.co; l[uv].uv = (c.x + (c.z if abs(f.normal.z) < .3 else 0), c.y)
    o = objet(nom, bm, m)
    for s in (-1, 1):
        for e in (-.006, .006): c = couture(nom + 'c', [(s * (w / 2 - lb) + e, y, haut(s * (w / 2 - lb) + e, y) + .0004) for y in Y[8:-8]], FIL); c.parent = o
    return o


def lampe(genre, x, y, z, W, c, cible=None, taille=.1, angle=60, melange=.6):
    d = bpy.data.lights.new(genre, genre); d.energy = W; d.color = c
    if genre == 'AREA': d.size = taille
    else: d.shadow_soft_size = taille
    if genre == 'SPOT': d.spot_size = rad(angle); d.spot_blend = melange
    o = bpy.data.objects.new(genre, d); sc.collection.objects.link(o); o.location = (x, y, z)
    if cible: o.rotation_euler = (Vector(cible) - o.location).to_track_quat('-Z', 'Y').to_euler()
    return o


# ---------- le produit (d'après la photo) : origine = centre du dessous ----------
PW, PL, PH = .185, .345, .105  # largeur, longueur, hauteur
HB = PL / 2


def profil(n=26):  # côté : arrière (bas) → grand arrondi matelassé → dessus → avant (petit arrondi)
    R, r = .078, .016
    P = [(-HB + .010 * (1 - i / 6), .0 + (PH - R) * i / 6) for i in range(6)] + [(-HB + R - R * math.cos(rad(90 * i / n)), PH - R + R * math.sin(rad(90 * i / n))) for i in range(n + 1)]
    m = 60; a, b = -HB + R, HB - r
    P += [(a + (b - a) * i / m, PH + .003 * math.sin(math.pi * i / m)) for i in range(1, m)]
    return P + [(HB - r + r * math.sin(rad(90 * i / 8)), PH - r + r * math.cos(rad(90 * i / 8))) for i in range(9)] + [(HB, 0)]


PLAT = dict(y=.052, w=.158, d=.135)  # plateau (porte-gobelets + fente)
MOUCH = (0, .141)  # fente à mouchoirs
GOB = [(-.036, .066), (.036, .066)]; RG = .0355; FENTE = (.0, .004, .128, .020)


def produit():
    e = bpy.data.objects.new('produit', None); sc.collection.objects.link(e); K = []
    P = profil(); S = [0]
    for a, b in zip(P, P[1:]): S.append(S[-1] + math.dist(a, b))
    # rééchantillonnage fin de la bande matelassée
    ns, nx = 460, 230; bande = []
    for i in range(ns + 1):
        s = S[-1] * i / ns; k = min(len(S) - 2, max(0, next((j for j in range(len(S) - 1) if S[j + 1] >= s), len(S) - 2))); u = (s - S[k]) / max(1e-9, S[k + 1] - S[k]); a, b = P[k], P[k + 1]
        t = Vector((b[0] - a[0], b[1] - a[1])).normalized(); bande.append((s, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, -t.y, t.x))
    bm = bmesh.new(); uv = bm.loops.layers.uv.new(); V = []; pas = .0235
    for s, y, z, ny, nz in bande:
        l = []
        for j in range(nx + 1):
            x = -PW / 2 + PW * j / nx; g = abs(math.sin(math.pi * (x + s * .62) / pas) * math.sin(math.pi * (x - s * .62) / pas)) ** .42
            bo = lis(0, .012, PW / 2 - abs(x)); h = .0036 * g * bo - .0045 * (1 - lis(0, .016, PW / 2 - abs(x))) * .6
            l.append(bm.verts.new((x, y + ny * h, z + nz * h)))
        V.append(l)
    for i in range(ns):
        for j in range(nx):
            c = (V[i][j].co + V[i + 1][j + 1].co) / 2
            if c.z > PH - .03 and (abs(c.x) < PLAT['w'] / 2 - .006 and abs(c.y - PLAT['y']) < PLAT['d'] / 2 - .006 or (c.x / .046) ** 2 + ((c.y - MOUCH[1]) / .0165) ** 2 < 1): continue
            f = bm.faces.new([V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j]])
            for q in f.loops: q[uv].uv = (q.vert.co.x, q.vert.co.y + q.vert.co.z)
    K.append(objet('matelas', bm, SIMILI))
    # surpiqûres du matelassage (fil dans les creux)
    for sg in (-1, 1):
        for n in range(-14, 40):
            L = []
            for s, y, z, ny, nz in bande[::4]:
                x = n * pas - sg * s * .62
                x2 = x if sg > 0 else x - 6 * pas
                if abs(x2) < PW / 2 - .010 and not (z > PH - .03 and (abs(x2) < PLAT['w'] / 2 and abs(y - PLAT['y']) < PLAT['d'] / 2 or (x2 / .052) ** 2 + ((y - MOUCH[1]) / .021) ** 2 < 1)): L.append((x2, y + ny * .0005, z + nz * .0005))
                elif len(L) > 1: K.append(couture('pq', L, FILN, .0036, .0024, .00042)); L = []
                else: L = []
            if len(L) > 1: K.append(couture('pq', L, FILN, .0036, .0024, .00042))
    # flancs + passepoil rouge
    for s in (-1, 1):
        bm = bmesh.new(); uv = bm.loops.layers.uv.new(); f = bm.faces.new([bm.verts.new((s * (PW / 2 - .0035), y, z)) for y, z in (P if s < 0 else P[::-1])])
        for q in f.loops: q[uv].uv = (q.vert.co.y, q.vert.co.z)
        K.append(objet('flanc', bm, SIMILI, False)); K.append(tube('passepoil', [(s * (PW / 2 - .001), y, z) for y, z in P[:-1]], .0029, ROUGE))
        K.append(couture('cp', [(s * (PW / 2 - .0030), y * .985, z - .0075) for y, z in P[26:-6]], FILN, .005, .0034, .0005))
    # poche latérale (côté passager), qui descend dans l'espace siège/console
    po = plaque('poche', .245, .150, SIMILI, .022, .0085, .003); po.parent = e; pose(po, PW / 2 - .001, .030, .018, 90, 0, 90); K.append(po)
    ou = tube('ourlet', [(PW / 2 + .0085, .030 - .119 + .238 * i / 20, .072) for i in range(21)], .0022, SIMILI); K.append(ou)
    K.append(couture('cpo', [(PW / 2 + .0079, .030 + a, .018 + b) for a, b in arrondi(.233, .138, .018)], FILN, .005, .0034, .0005))
    # plateau laqué : bloc percé (2 gobelets réunis + fente téléphone)
    pl = plaque('plateau', PLAT['w'], PLAT['d'], LAQUE, .013, .078, .0035); pose(pl, 0, PLAT['y'], PH - .070); K.append(pl)
    cut = []
    for x, y in GOB: bpy.ops.mesh.primitive_cylinder_add(radius=RG, depth=.12, vertices=72, location=(x, y, PH + .06 - .058)); cut.append(bpy.context.object)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, .066, PH + .002)); q = bpy.context.object; q.scale = (.040, .040, .12); cut.append(q)
    fe = boite('fe', FENTE[2], FENTE[3], .12, LAQUE, .004); pose(fe, FENTE[0], FENTE[1], PH + .010); cut.append(fe)
    for c in cut:
        b = pl.modifiers.new('t', 'BOOLEAN'); b.operation = 'DIFFERENCE'; b.object = c; b.solver = 'EXACT'; c.hide_render = True; c.hide_viewport = False; c.display_type = 'WIRE'; K.append(c)
    b = pl.modifiers.new('b2', 'BEVEL'); b.width = .0016; b.segments = 3; b.angle_limit = rad(50); b.limit_method = 'ANGLE'
    K.append(tube('liser', [(-PLAT['w'] / 2 + .012 + (PLAT['w'] - .024) * i / 10, PLAT['y'] - PLAT['d'] / 2 - .0004, PH + .0055) for i in range(11)], .0016, CHROME))
    # mouchoirs : anneau chromé ovale + feuille
    K.append(tube('anneau', [(.050 * math.cos(2 * math.pi * i / 60), MOUCH[1] + .0195 * math.sin(2 * math.pi * i / 60), PH + .0045) for i in range(60)], .0038, CHROME, True))
    fd = plaque('fond', .10, .036, mat('noir', (.001, .001, .001), .9), .015); pose(fd, 0, MOUCH[1], PH - .02); K.append(fd)
    for o in K:
        if o.parent is None: o.parent = e
    return e


def mouchoir(par):
    bm = bmesh.new(); n = 44; V = {}
    for i in range(n + 1):
        for j in range(n + 1):
            u, v = i / n - .5, j / n; ev = .55 + .75 * v; pl = math.sin(u * 15 + 1) * .007 * (.4 + v) + math.sin(u * 27 + v * 5) * .003 * v
            V[i, j] = bm.verts.new((u * .072 * ev + .012 * v * v, pl + .010 * math.sin(v * 2.4 + u * 3), v * .088 - .012 * abs(u) * 2 * v - .008 * math.sin(u * 9) * v))
    for i in range(n):
        for j in range(n): bm.faces.new([V[i, j], V[i + 1, j], V[i + 1, j + 1], V[i, j + 1]])
    m = mat('papier', (.86, .86, .88), .9, bruit=260); m.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = 0
    o = objet('mouchoir', bm, m); o.parent = par; o.location = (0, MOUCH[1], PH - .008); return o


# ---------- objets ----------
def telephone(lum=2.0):
    e = bpy.data.objects.new('tel', None); sc.collection.objects.link(e)
    c = boite('corps', .0745, .154, .0082, mat('alu', (.02, .021, .024), .28, 1), .0039, 5); c.parent = e
    s = plaque('ecr', .0695, .1495, mat('ecrT', rug=.07, tex='tel.png', emi=lum, coat=1), .0085); s.parent = e; s.location.z = .00425
    dos = plaque('dos', .030, .030, mat('cam', (.01, .01, .012), .15, coat=1), .008, .0018, .0006); dos.parent = e; pose(dos, .016, .056, -.0040, 180)
    for x, y in [(.009, .063), (.023, .049)]: l = tour('obj', [(.0062, 0), (.0062, .0012), (.005, .0014), (.0045, .0006)], CHROME, 28); l.parent = e; pose(l, x, y, -.0056, 180)
    return e


def gobelet():
    e = bpy.data.objects.new('gobelet', None); sc.collection.objects.link(e)
    k = tour('kraft', [(.0265, 0), (.0275, .001), (.0375, .096), (.0395, .0965), (.0395, .099)], mat('carton', (.80, .77, .71), .65, bruit=300)); k.parent = e
    m = tour('manchon', [(.0301, .024), (.0306, .024), (.0357, .072), (.0352, .0725)], mat('kraftm', (.30, .17, .085), .8, bruit=220)); m.parent = e
    c = tour('couvercle', [(.0402, .094), (.0408, .0965), (.0400, .1010), (.0372, .1025), (.0360, .1085), (.0335, .1095), (.0315, .1070), (.010, .1065)], mat('couv', (.012, .012, .013), .3, coat=.2)); c.parent = e
    b = boite('bec', .010, .0045, .0012, mat('trou', (.001, .001, .001), .9), .0005); b.parent = e; b.location = (0, .024, .1075)
    return e


def piece(x, y, z, r, c, rx=0, ry=0, rz=0, ann=None, txt='1'):
    e = bpy.data.objects.new('piece', None); sc.collection.objects.link(e); h = .0022
    a = tour('p', [(r * .97, 0), (r, .0003), (r, h - .0003), (r * .97, h), (r * .90, h), (r * .89, h - .0003)], mat('mp', c, .33, 1, bruit=700), 48); a.parent = e
    if ann: b = tour('p2', [(r * .66, h - .0004), (r * .66, h), (r * .2, h)], mat('mp2', ann, .33, 1, bruit=700), 40); b.parent = e
    t = bpy.data.curves.new('n', 'FONT'); t.body = txt; t.size = r * 1.1; t.extrude = .00025; t.align_x = 'CENTER'; t.align_y = 'CENTER'; t.materials.append(mat('mp3', ann or c, .3, 1)); o = bpy.data.objects.new('n', t); sc.collection.objects.link(o); o.parent = e; o.location.z = h + .0001
    return pose(e, x, y, z, rx, ry, rz)


def stylo():
    e = bpy.data.objects.new('stylo', None); sc.collection.objects.link(e)
    for r1, r2, l, y, m in [(.0042, .0042, .118, 0, mat('sty', (.01, .04, .24), .25, coat=1)), (.0042, .0008, .016, .067, CHROME), (.0046, .0046, .028, -.06, CHROME)]:
        bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=l, vertices=32); o = bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(m); o.parent = e; o.rotation_euler = (-math.pi / 2, 0, 0); o.location = (0, y, 0)
    return e


# ---------- décor ----------
MO = PLAN.startswith('STUDIO')
if not MO:
    CT = .345  # dessus de la console
    con = boite('console', .195, 1.02, CT, PLAST, .014); con.location = (0, .16, CT / 2)
    dc = plaque('dessusC', .165, .52, CUIR2, .02, .006, .003); pose(dc, 0, -.06, CT - .001)
    for s in (-1, 1): couture('cc', [(s * .075, -.29 + .46 * i / 20, CT + .0055) for i in range(21)], FIL)
    # levier de vitesse
    pose(plaque('pl', .13, .17, LAQUE, .02, .006, .002), 0, .345, CT)
    sou = tour('soufflet', [(.050, 0), (.046, .012), (.040, .020), (.041, .026), (.030, .038), (.031, .044), (.014, .062)], CUIR); pose(sou, 0, .345, CT + .004)
    pose(tour('tige', [(.008, 0), (.008, .06)], CHROME), 0, .345, CT + .05); pom = tour('pommeau', [(.012, 0), (.021, .012), (.026, .030), (.025, .046), (.017, .056), (.004, .059)], CUIR); pose(pom, 0, .345, CT + .098)
    # sièges : passager (droite) et conducteur (gauche)
    ECART = .040
    for s in (-1, 1):
        cx = s * (.0975 + ECART + .26)
        a = coussin('assise', .52, .56, .045, CUIR, prof=.24); pose(a, cx, .10, .335, 3)
        d = coussin('dossier', .52, .74, .05, CUIR, bol=.05, prof=.06); pose(d, cx, -.265, .66, -76)
        dd = boite('dosd', .49, .11, .70, CUIR2, .045, 6); pose(dd, cx, -.375, .66, 14)
        t = boite('tete', .27, .10, .19, CUIR, .045, 6); pose(t, cx, -.415, 1.15, 12)
        for q in (-.06, .06): pose(tour('tg', [(.006, 0), (.006, .12)], CHROME, 16), cx + q, -.385, .98, 12)
        pose(boite('rail', .03, .60, .03, mat('rail', (.09, .09, .10), .4, 1), .004), s * (.0975 + ECART + .03), .10, .065)
        # boucle de ceinture
        bc = boite('boucle', .022, .034, .075, PLAST, .006); pose(bc, s * (.0975 + ECART * .55), -.20, .335, -8); br = boite('btr', .015, .018, .004, ROUGE, .0015); pose(br, s * (.0975 + ECART * .55), -.206, .3735, -8)
    # plancher, tableau de bord
    pose(plaque('sol', 2.2, 3.4, mat('moq', (.018, .018, .020), .95, nor='dirty_carpet', ech=9, force=1)), 0, .1, .045)
    tb = boite('tdb', 1.56, .42, .30, PLAST, .06, 6); pose(tb, 0, .93, .69, -7); boite('tdb2', 1.5, .30, .34, PLAST, .03).location = (0, .88, .42)
    pose(boite('tun', .24, .30, .30, PLAST, .03), 0, .70, .40, 24)
    ecr = plaque('ecranC', .235, .132, mat('ecranT', rug=.1, tex='ecran.png', emi=2.6, coat=1), .008); pose(ecr, 0, .688, .765, 78); cad = boite('cadre', .250, .147, .012, LAQUE, .005); pose(cad, 0, .695, .7635, 78)
    for s in (-1, 1):
        for k in range(4): pose(boite('aer', .10, .008, .004, CHROME if k == 0 else PLAST, .001), s * .20, .706, .725 + k * .017)
    amb = mat('amb', (1, .10, .05), 1, emi=9)
    for s in (-1, 1): tube('ambiance', [(s * (.14 + .56 * i / 12), .712 + .012 * math.sin(i / 12 * 1.4), .640 + .02 * (i / 12) ** 2) for i in range(13)], .0022, amb)
    vol = bpy.data.objects.new('vol', None); sc.collection.objects.link(vol)
    bpy.ops.mesh.primitive_torus_add(major_radius=.178, minor_radius=.0165, major_segments=80, minor_segments=20); o = bpy.context.object; o.data.materials.append(CUIR); bpy.ops.object.shade_smooth(); o.parent = vol
    o = boite('moyeu', .15, .10, .045, PLAST, .02); o.parent = vol; o = boite('br', .33, .035, .02, LAQUE, .008); o.parent = vol; o = boite('br2', .035, .17, .02, LAQUE, .008); o.parent = vol; o.location.y = -.085; pose(vol, -.40, .50, .72, 66)
    # portes, montants, toit : les vitres laissent voir la rue (HDRI)
    for s in (-1, 1):
        pose(boite('porte', .07, 2.2, .78, PLAST, .02), s * .79, .1, .40); pose(boite('accp', .07, .40, .05, CUIR2, .02), s * .73, .12, .58); pose(boite('mont', .07, .05, .85, PLAST, .02), s * .74, .82, 1.08, 40); pose(boite('mont2', .06, .12, .70, PLAST, .02), s * .77, -.42, 1.05)
    boite('toit', 1.7, 1.7, .05, mat('ciel', (.10, .10, .105), .95), .02).location = (0, -.38, 1.40)
    pose(boite('capot', 1.5, 1.3, .10, mat('peint', (.012, .016, .028), .16, .4, coat=1), .05, 6), 0, 1.86, .80, -3)
    boite('retro', .22, .025, .065, PLAST, .015).location = (0, .58, 1.27)
    pose(boite('arr', 1.7, .10, 1.4, PLAST), 0, -1.75, .7)
    JOUR = '--jour' in A
    # lumières : plafonnier chaud, lueur de la rue, écran
    if not JOUR:
        lp = lampe('AREA', 0, .16, 1.34, 8.5, (1, .80, .60), (0, 0, .3), .34)
        lampe('AREA', .66, .20, 1.02, 3.4, (.70, .80, 1), (.03, -.05, .40), .42)
        lampe('AREA', 1.15, .55, 1.15, 9, (.40, .56, 1), (.05, .0, .35), .6); lampe('AREA', -1.15, .35, 1.2, 5, (1, .50, .22), (0, .05, .35), .5)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; fo = N['Background']
if MO: fo.inputs[0].default_value = (.010, .008, .009, 1)
else:
    t = N.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(MT + opt('ciel', 'hansaplatz.hdr')); u, k = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeMapping'); k.inputs['Rotation'].default_value = (0, 0, rad(float(opt('rotw', 100)))); L.new(u.outputs['Generated'], k.inputs[0]); L.new(k.outputs[0], t.inputs[0]); L.new(t.outputs[0], fo.inputs[0]); fo.inputs[1].default_value = float(opt('fondw', 1.6))

exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), opt('plans', 'plans.py'))).read())
