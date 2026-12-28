# La pub « 4 tests » : un studio de couleur, un téléphone, et tout ce qui sort de son écran. Chaque objet = une fonction du temps.
# blender -b --factory-startup -P scene.py -- --images 0-780[:pas] | --t 0,.2,1.5  --sortie <dossier> [--l 1080] [--ech 12] [--ips 30]
import bpy, bmesh, sys, os, math, json, time
import numpy as np
from mathutils import Vector, Matrix, Euler, Quaternion
A = sys.argv[sys.argv.index('--') + 1:]; K = {A[i][2:]: A[i + 1] for i in range(0, len(A), 2)}
ICI = os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('-P') + 1])) + '/'; T = json.load(open(ICI + '../temps.json')); P = '/home/user/pub3d/quatre/pieces/'; PO = '/home/user/pub3d/quatre/polices/'
L = int(K.get('l', 1080)); IPS = float(K.get('ips', 30)); ECH = int(K.get('ech', 12)); OUT = K['sortie']; os.makedirs(OUT, exist_ok=True); FIN = T['fin']
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; PI = math.pi
born = lambda x: min(1., max(0., x)); dou = lambda x: (lambda u: u * u * (3 - 2 * u))(born(x)); sort = lambda x: 1 - (1 - born(x)) ** 3; ent = lambda x: born(x) ** 3
def ress(x, f=2.6, z=.42):   # ressort : 0 avant, dépasse, se pose à 1
    if x <= 0: return 0.
    w = 2 * PI * f; wd = w * math.sqrt(1 - z * z); return 1 - math.exp(-z * w * x) * (math.cos(wd * x) + z * w / wd * math.sin(wd * x))
def rebond(x, h, g=26., c=.42):   # chute de la hauteur h puis petits rebonds : hauteur restante
    if x < 0: return h
    t0 = math.sqrt(2 * h / g)
    if x < t0: return h - g * x * x / 2
    x -= t0; v = g * t0 * c
    for _ in range(3):
        d = 2 * v / g
        if x < d: return v * x - g * x * x / 2
        x -= d; v *= c
    return 0.
# ---------- matières ----------
def srgb(h): c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def mat(nom, c, ru=.4, **p):
    m = bpy.data.materials.new(nom); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c = srgb(c) if isinstance(c, str) else c; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = ru
    for k, v in p.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m
CREME, ENCRE = '#fff6e6', '#15131a'; BL = mat('blanc', '#e6e1d8', .36, Coat_Weight=.2); EN = mat('encre', ENCRE, .34, Coat_Weight=.3); CR = mat('creme', CREME, .38, Coat_Weight=.2)
ROUGE = mat('rouge', '#ee1f2f', .25, Coat_Weight=.6); VERT = mat('vert', '#0fb765', .25, Coat_Weight=.6); ACIER = mat('acier', (.62, .63, .66), .22, Metallic=1.); LAITON = mat('laiton', (.86, .60, .22), .24, Metallic=1.); GRAPH = mat('graphite', (.035, .036, .042), .28, Metallic=.6, Coat_Weight=.5); NOIR = mat('verre', (.004, .004, .005), .10, Coat_Weight=.5); BLEU = mat('dos', '#ff5a2b', .30, Coat_Weight=.4); JA = mat('jaune', '#ffd21f', .35, Coat_Weight=.3)
def image(nom, em=0., ru=.35):
    m = bpy.data.materials.new('i' + nom); m.use_nodes = True; N, Lk = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; i = N.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(P + nom + '.png'); i.extension = 'CLIP'; i.interpolation = 'Cubic'; Lk.new(i.outputs[1], b.inputs['Alpha']); b.inputs['Roughness'].default_value = ru
    if em: b.inputs['Base Color'].default_value = (0, 0, 0, 1); Lk.new(i.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = em; b.inputs['Coat Weight'].default_value = .35; b.inputs['Coat Roughness'].default_value = .04
    else: Lk.new(i.outputs[0], b.inputs['Base Color'])
    return m, i.image.size[0] / i.image.size[1]
# ---------- formes ----------
def objet(nom, me, *ms):
    o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); [o.data.materials.append(m) for m in ms if m]; return o
def boite(nom, w, h, e, r, m, b=.016):   # plaque arrondie debout, face vers la caméra (-y), centrée
    bm = bmesh.new(); vs = []
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(13): a = math.radians(a0 + 90 * k / 12); vs.append(bm.verts.new((cx + r * math.cos(a), e / 2, cz + r * math.sin(a))))
    f = bm.faces.new(vs); x = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in x['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, -e, 0)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free(); o = objet(nom, me, m); q = o.modifiers.new('b', 'BEVEL'); q.width = b; q.segments = 4; q.limit_method = 'ANGLE'; q.angle_limit = .9
    for p in me.polygons: p.use_smooth = True
    q = o.modifiers.new('n', 'WEIGHTED_NORMAL'); q.keep_sharp = False; return o
def face(nom, w, h, m, y): me = bpy.data.meshes.new(nom); me.from_pydata([(-w / 2, y, -h / 2), (w / 2, y, -h / 2), (w / 2, y, h / 2), (-w / 2, y, h / 2)], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(); [setattr(u.data[i], 'uv', c) for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; return objet(nom, me, m)
FONT = {k: bpy.data.fonts.load(PO + f'Gabarito-{k}.ttf') for k in (900, 700)}
def texte(s, h, m, ep=.03, bi=.006, font=900):   # lettres en relief, debout, centrées en x, h = hauteur d'une capitale
    c = bpy.data.curves.new('t' + s, 'FONT'); c.body = s; c.font = FONT[font]; c.size = h / .70; c.extrude = ep; c.bevel_depth = bi; c.bevel_resolution = 2; c.resolution_u = 6; c.space_character = 1.03; c.align_x = 'LEFT'; o = bpy.data.objects.new('t' + s, c); sc.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); X = np.array([v.co for v in me.vertices]); a, b = X[:, 0].min(), X[:, 0].max()
    for v in me.vertices: x, y, z = v.co; v.co = (x - (a + b) / 2, -z, y - h / 2)
    q = objet('t' + s, me); q.data.materials.clear(); q.data.materials.append(m); q['l'] = float(b - a); q['a'] = float(a); return q
def cyl(nom, r, e, m, b=.02, n=72):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=e); bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(PI / 2, 3, 'X')); me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free(); o = objet(nom, me, m); q = o.modifiers.new('b', 'BEVEL'); q.width = b; q.segments = 4; q.limit_method = 'ANGLE'
    for p in me.polygons: p.use_smooth = True
    q = o.modifiers.new('n', 'WEIGHTED_NORMAL'); return o
def tube(nom, pts, r, m, ferme=False):
    c = bpy.data.curves.new(nom, 'CURVE'); c.dimensions = '3D'; s = c.splines.new('POLY'); s.points.add(len(pts) - 1); [setattr(p, 'co', (*q, 1)) for p, q in zip(s.points, pts)]; s.use_cyclic_u = ferme; c.bevel_depth = r; c.bevel_resolution = 6; c.use_fill_caps = True; s.use_smooth = True; return objet(nom, c, m)
# ---------- moteur : f(t) → matrice, ou None quand l'objet n'est pas là ----------
OBJ = []
def anime(o, f): o.rotation_mode = 'QUATERNION'; OBJ.append((o, f)); return o
def M(p=(0, 0, 0), r=(0, 0, 0), s=1.): s = (s, s, s) if isinstance(s, (int, float)) else s; return Matrix.LocRotScale(Vector(p), Euler([math.radians(a) for a in r]), Vector([max(1e-4, x) for x in s]))
def avec(f, l): return lambda t: (lambda a: None if a is None else a @ (l(t) if callable(l) else l))(f(t))
# ---------- couleurs du studio : la nouvelle s'étale depuis le téléphone ----------
VAGUES = [(-9, '#ffc31f'), (T['t'][0], '#2743f2'), (T['t'][1], '#00b39a'), (T['t'][2], '#ff4a26'), (T['t'][3], '#7a35f5'), (T['bon'], '#12b866'), (T['sinon'], '#ffcfa6'), (T['liste'], '#ffc31f')]
bm = bmesh.new(); pr = [(-14, 0)] + [(.75 + .65 * math.sin(a), .65 - .65 * math.cos(a)) for a in np.linspace(0, PI / 2, 24)] + [(1.4, 9)]; V = [[bm.verts.new((x, y, z)) for y, z in pr] for x in (-9, 9)]
for i in range(len(pr) - 1): bm.faces.new((V[0][i], V[1][i], V[1][i + 1], V[0][i + 1])).smooth = True
me = bpy.data.meshes.new('studio'); bm.to_mesh(me); bm.free(); FO = mat('studio', '#ffffff', .62); studio = objet('studio', me, FO); N, Lk = FO.node_tree.nodes, FO.node_tree.links
geo = N.new('ShaderNodeNewGeometry'); di = N.new('ShaderNodeVectorMath'); di.operation = 'DISTANCE'; Lk.new(geo.outputs['Position'], di.inputs[0]); di.inputs[1].default_value = (0, 1.2, 1.7); RA = N.new('ShaderNodeValue'); MR = N.new('ShaderNodeMapRange'); so = N.new('ShaderNodeMath'); so.operation = 'SUBTRACT'; Lk.new(RA.outputs[0], so.inputs[0]); Lk.new(di.outputs['Value'], so.inputs[1]); Lk.new(so.outputs[0], MR.inputs[0]); MR.inputs[1].default_value = 0; MR.inputs[2].default_value = .02
MX = N.new('ShaderNodeMix'); MX.data_type = 'RGBA'; Lk.new(MR.outputs[0], MX.inputs[0]); Lk.new(MX.outputs[2], N['Principled BSDF'].inputs['Base Color'])
def studio_a(t):
    i = max(k for k, (a, _) in enumerate(VAGUES) if t >= a); u = born((t - VAGUES[i][0]) / .46); RA.outputs[0].default_value = 7. * (u * u * .55 + u * .45) if i else 20.; MX.inputs[6].default_value = (*srgb(VAGUES[max(0, i - 1)][1]), 1); MX.inputs[7].default_value = (*srgb(VAGUES[i][1]), 1)
# ---------- le téléphone ----------
ZT = 1.55; TS = T['t']
def saut(t, a, h, d): u = (t - a) / d; return 4 * h * u * (1 - u) if 0 < u < 1 else 0.
def monte(t): return ress(t + .012, 2.9, .40)   # il jaillit d'en bas et cogne le titre
def tel(t):
    z = ZT - .62 * (1 - monte(t)); ry = 2.2 * math.sin(t * 1.3) - 16 * (1 - monte(t)); rz = 7 * math.sin(t * .9 + .6) + 34 * (1 - monte(t)); s = 1.05
    for a in TS: q = t - a; z += .05 * (1 - math.cos(min(1, max(0, q) / .4) * 2 * PI)) / 2; rz += 9 * math.exp(-max(0, q) * 5) * math.sin(max(0, q) * 16) if q > 0 else 0
    if T['bon'] - .1 < t: k = dou((t - T['bon'] + .1) / .4) * (1 - dou((t - T['sinon']) / .3)); z += .10 * k; s -= .08 * k
    a = T['sinon'] + .05; u = born((t - a) / .78); z += saut(t, a, .45, .78); rz += 720 * (u * u * (3 - 2 * u) * .6 + u * .4)
    if t > FIN - .36: k = dou((t - FIN + .36) / .36); z0, y0, r0 = ZT - .62 * (1 - monte(0)), -16 * (1 - monte(0)), 7 * math.sin(.6) + 34 * (1 - monte(0)); z += (z0 - z) * k; ry += (y0 - ry) * k; rz = 720 + (rz - 720) + (720 + r0 - rz) * k
    return M((0, 0, z), (0, ry, rz), s)
W_, H_ = .84, 1.755
anime(boite('corps', W_, H_, .085, .118, GRAPH, .022), tel); anime(boite('glace', W_ - .022, H_ - .022, .012, .108, NOIR, .004), avec(tel, M((0, -.040, 0)))); anime(boite('dos', W_ - .02, H_ - .02, .012, .108, BLEU, .004), avec(tel, M((0, .040, 0)))); anime(boite('bloc', .34, .34, .03, .09, GRAPH, .01), avec(tel, M((.2, .056, .62))))
for x, z in ((.13, .69), (.27, .55)): anime(cyl('oeil', .058, .03, NOIR, .006), avec(tel, M((x, .072, z))))
for x, z, h in ((W_ / 2, .34, .2), (-W_ / 2, .42, .12), (-W_ / 2, .24, .12)): anime(boite('touche', .014, h, .028, .006, ACIER, .003), avec(tel, M((x, 0, z))))
ECR = [('s0', -9, TS[0] + .08), ('s1', TS[0] + .08, TS[1] + .08), ('s0', TS[1] + .08, TS[2] + .08), ('s4', TS[2] + .08, T['sinon'] + .30), ('s5', T['sinon'] + .30, FIN - .20), ('s0', FIN - .20, 99)]
for n in {e[0] for e in ECR}:
    m, r = image(n, 1.02); f = face(n, W_ - .052, (W_ - .052) / r, m, -.0475); anime(f, lambda t, n=n: tel(t) if any(e == n and a <= t < b for e, a, b in ECR) else None)
# ---------- les quatre jetons : numéro, croix rouge, coche verte ----------
def coche(r, m): return tube('v', [(-.092 * r, 0, .0), (-.03 * r, 0, -.066 * r), (.10 * r, 0, .076 * r)], .021 * r, m)
RANG = [2.20, 1.79, 1.38, .97]   # à la fin, les jetons deviennent les puces de la liste
for i in range(4):
    et = [(-9, 'n'), (T['croix'][i], 'x'), (T['bon'] + .10 + .10 * i, 'v'), (T['sinon'] + .5, 'n')]
    def pos(t, i=i, et=et):
        a = T['choc'] + .03 + .06 * i; e = ress(t - a, 2.8, .45); li = ress(t - T['liste'] - .07 * i, 2.2, .55); gr = dou((t - T['bon'] + .06) / .28); x0 = -.60 + .40 * i; s = .74 * e
        z = 2.585 - .9 * (1 - born((t - a) / .16)) + saut(t, a, .22, .3); y = -1.35; x = x0 * (.3 + .7 * born((t - a) / .2)); ac = dou((t - TS[i]) / .2) * (1 - dou((t - T['croix'][i] - .55) / .25)); s *= 1 + .34 * ac; z -= .02 * ac
        for c, _ in et[1:3]: z += saut(t, c - .12, .16, .34); s *= 1 + .5 * math.exp(-abs(t - c) * 9)
        if t < T['sinon'] + .4: z = z * (1 - gr) + (1.52 + .05 * math.sin(t * 5 + i)) * gr; y = y * (1 - gr) - 1.9 * gr; s *= 1 + .60 * gr; x *= 1 + .10 * gr; s *= 1 - ent((t - T['sinon'] - .05 * i) / .16)
        else: x, y, z = x0 + (-.70 - x0) * li, -1.35, 2.585 + (RANG[i] - 2.585) * li; s = 0. if t < T['liste'] - .1 else .76 * ress(t - T['liste'] - .07 * i, 2.6, .5) * (1 - ent((t - FIN + .30 - .02 * i) / .16))
        k = max(j for j, q in enumerate(et) if t >= q[0]); u = (t - et[k][0]) / .20; an = 0.
        if k and u < 1: an = -90 * (1 - sort(u))
        elif k + 1 < len(et) and et[k + 1][0] - t < .12: an = 90 * ent(1 - (et[k + 1][0] - t) / .12)
        return M((x, y, z), (an, 0, 6 * math.sin(t * 1.7 + i)), max(s, 1e-3)), et[k][1]
    for e, m, ic in (('n', EN, None), ('x', ROUGE, CR), ('v', VERT, CR)):
        f = lambda t, e=e, pos=pos: (lambda q: q[0] if q[1] == e and q[0].to_scale().x > .01 and t > T['choc'] + .02 else None)(pos(t)); anime(cyl('jeton' + e, .2, .07, m), f)
        if e == 'n': anime(texte(str(i + 1), .19, CR, .012, .004), avec(f, M((0, -.042, 0))))
        elif e == 'x': [anime(boite('b', .235, .05, .03, .02, ic, .006), avec(f, M((0, -.042, 0), (0, a, 0)))) for a in (45, -45)]
        else: anime(coche(1.0, ic), avec(f, M((0, -.040, -.004))))
# ---------- ce qui sort de l'écran ----------
def sortie(a, b, p, z0=0., k0=.38, inc=0.):   # jaillit de l'écran à a, y rentre à b ; p : place finale
    def f(t):
        if t < a or t > b + .16: return None
        u = ress(t - a, 2.2, .52); v = ent((t - b) / .16); u = u * (1 - v); q = born(u); Z = tel(t).to_translation().z
        return M((p[0] * u, -.06 + (p[1] + .06) * u, (Z + z0) * (1 - u) + p[2] * u), (-9 * (1 - q) + 1.5 * math.sin(t * 2.1 + p[2]), inc * q + 1.2 * math.sin(t * 1.6 + p[2] * 3), 3 * math.sin(t * 1.3 + p[2])), k0 + (1 - k0) * u)
    return f
def plaque(n, w, f, m=BL, e=.075, r=.4, bord=True):
    q, k = image(n); h = w / k
    if bord: anime(boite('p' + n, w, h, e, h * r, m, .018), f)
    anime(face('f' + n, w * .985, h * .985, q, -e / 2 - .0022), f); return h
# 1. la recherche : la barre, les lettres qui tombent dedans, les autres… et la place vide
fb = sortie(TS[0] + .10, TS[1] - .10, (0, -1.15, 2.23), .1); plaque('barre', 1.80, fb, r=.5)
mot = 'TA BOÎTE'; larg = [texte(c, .186, EN, .02, .005) if c != ' ' else None for c in mot]; x = -.54
for i, o in enumerate(larg):
    if o is None: x += .10; continue
    w = o['l']; x0 = x + w / 2; x += w + .034; a = T['tape'] + .10 + .085 * i
    if mot[i] == 'Î':
        X = np.array([v.co for v in o.data.vertices])
    anime(o, avec(fb, lambda t, a=a, x0=x0, i=i: M((x0, -.056 - .5 * ent(1 - (t - a) / .15), .62 * (1 - born((t - a) / .15) ** 2) + .035 * math.exp(-max(0, t - a - .15) * 12) * abs(math.sin(max(0, t - a - .15) * 24))), (0, (18 - 9 * i) * ent(1 - (t - a) / .15), 0), 1. if t > a else 1e-3)))
for j, (n, z) in enumerate((('c0', 1.866), ('c1', 1.445))): plaque(n, 1.72, sortie(T['sors'] - .02 + .15 * j, TS[1] - .08 + .02 * j, (0, -1.0, z), -.2))
plaque('toi', 1.72, avec(sortie(T['sors'] + .34, TS[1] - .04, (0, -1.0, 1.02), -.4), lambda t: M(s=1 + .025 * math.sin((t - T['sors']) * 11))), m=mat('vide', '#1b2fc4', .45, Coat_Weight=.2), r=.26)
# 2. la page bien trop large, qu'on agrandit par à-coups entre deux doigts
CR_ = [T['zoom'] + .02, T['zoom'] + .34, T['zoom'] + .66]
def page(t):
    a, b = T['ouvre'] + .02, TS[2] - .10
    if t < a or t > b + .16: return None
    g = .34 + .66 * ress(t - a, 2.3, .5) + sum(k * ress(t - c, 2.6, .5) for c, k in zip(CR_, (.30, .32, .34))); v = ent((t - b) / .16); g = g * (1 - v) + .34 * v; u = born(ress(t - a, 2.3, .6)) * (1 - v); q = sum(math.exp(-(t - c) * 6) * math.sin((t - c) * 19) for c in CR_ if t > c); d = sum(dou((t - c) / .25) for c in CR_)
    return M(((.10 - .13 * d) * u, -.06 - .95 * u, ZT * (1 - u) + (2.50 - .598 * g) * u), (0, (-2.5 + 2 * d * (.5 if d < 2 else 1)) * u + 2.2 * q, 3 * q), g)
hp = plaque('vp', 1.86, page, r=.03, e=.06)
for s in (-1, 1):
    def doigt(t, s=s):
        a = T['zoom'] - .16
        if not a < t < TS[2] - .12: return None
        c = [q for q in CR_ if t >= q - .16]; k = c[-1] if c else CR_[0]; u = (t - k + .16) / .16; e = .16 + .62 * sort((t - k) / .22) if t >= k else (.78 - .62 * dou(u) if len(c) > 1 else .16); y = -1.62 - (.16 * math.sin(born(u) * PI) if t < k else 0)
        return M((s * e * .72, y, 1.50 + s * e * .52), (0, 0, 0), min(1, ress(t - a, 3, .5)) * (1 - ent((t - TS[2] + .28) / .16)))
    anime(cyl('doigt', .115, .06, JA, .028), doigt)
# 3. l'adresse et le cadenas qui lâche
fa = sortie(T['adresse'] - .02, TS[3] - .10, (0, -1.15, 2.16), -.72)
def fad(t): q = max(0, t - T['cadenas']); g = fa(t); return None if g is None else g @ M((0, 0, 0), (0, 5.5 * math.exp(-q * 6) * math.sin(q * 26), 0), 1 + (.09 * math.exp(-q * 7) if t >= T['cadenas'] else 0))
plaque('adr', 1.90, fad, r=.42)
def cad(t):
    a = T['adresse'] + .32
    if t < a or t > TS[3] + .02: return None
    q = t - T['cadenas'] - .10; k = 1 - ent((t - TS[3] + .16) / .16); z = 1.36 + 2.2 * (1 - born((t - a) / .16) ** 2) if t < a + .16 else 1.36 + .05 * math.exp(-(t - a - .16) * 9) * math.sin((t - a - .16) * 28)
    if q < 0: return M((0, -1.32, z), (0, 4 * math.sin(t * 5), 10 * math.sin(t * 2)), 1.42 * k)
    h = rebond(q, 1.36 - .36, 22, .40); return M((.10 * min(1, q * 2), -1.32 - .16 * min(1, q * 2), .36 + h), (0, 15 * sort(q / .5) + 7 * math.exp(-q * 5) * math.sin(q * 20), 10 + 24 * sort(q / .6)), 1.42 * k)
anime(boite('cadenas', .46, .38, .19, .07, LAITON, .03), cad); anime(cyl('serrure', .042, .02, NOIR, .004), avec(cad, M((0, -.094, .03)))); anime(boite('fente', .034, .10, .02, .008, NOIR, .003), avec(cad, M((0, -.094, -.03))))
anse = tube('anse', [(-.13, 0, .10)] + [(-.13, 0, .24)] + [(-.13 * math.cos(a), 0, .24 + .13 * math.sin(a)) for a in np.linspace(0, PI, 22)][1:] + [(.13, 0, .10)], .036, ACIER)
anime(anse, avec(cad, lambda t: M((-.13, 0, .11 * ress(t - T['cadenas'], 5, .4)), (0, 0, -52 * ress(t - T['cadenas'] - .02, 3, .4))) @ M((.13, 0, 0))))
# 4. le numéro : on appuie, rien ; les chiffres se décrochent
fn = sortie(T['appuie'] - .16, T['bon'] - .10, (0, -1.15, 2.10), -.1); AP = [T['appuie'] + .34, T['sonne'] + .20, T['sonne'] + .46]
def enf(t): return max([math.sin(born((t - a) / .20) * PI) for a in AP] + [0])
def fnu(t): g = fn(t); return None if g is None else g @ M((0, .13 * enf(t), 0), (0, 0, 0), 1 - .03 * enf(t))
plaque('tel', 1.90, fnu, r=.42); x = -.56
for i, c in enumerate('02 61 91 00 12'):
    if c == ' ': x += .052; continue
    o = texte(c, .155, EN, .018, .004); w = o['l']; x0 = x + w / 2; x += w + .014
    def chif(t, x0=x0, i=i):
        a = T['chute'] + .028 * ((i * 5) % 14); g = fnu(min(t, a))
        if g is None or t > T['bon'] + .10: return None
        if t < a: return g @ M((x0, -.052, -.01))
        p = (fnu(a) @ M((x0, -.052, -.01))).to_translation(); q = t - a; r = np.random.default_rng(i); vx, vy, w1, w2 = r.uniform(-.5, .5), r.uniform(-.7, -.2), r.uniform(-260, 260), r.uniform(-200, 200); h = rebond(q, p.z - .09, 17, .36); u = min(q, .75); return M((p.x + vx * u, p.y + vy * u, .09 + h), (w2 * u * .6, w1 * u, 0), 1 - ent((t - T['bon'] + .06) / .16))
    anime(o, chif)
def index(t):
    a = AP[0] - .24
    if not a < t < T['chute'] + .1: return None
    e = enf(t); n = min((x for x in AP), key=lambda x: abs(x + .1 - t)); d = born(abs(n + .1 - t) / .24); return M((.42, -1.26 + .10 * e - .34 * d, 2.02 - .06 * d), (0, 0, 0), min(1, ress(t - a, 3, .5)) * (1 - ent((t - T['chute'] + .06) / .16)))
anime(cyl('index', .125, .06, JA, .028), index)
for a in AP: anime(tube('onde', [(math.cos(k) * .2, 0, math.sin(k) * .2) for k in np.linspace(0, 2 * PI, 49)[:-1]], .011, JA, True), lambda t, a=a: M((.42, -1.27, 2.02), (0, 0, 0), .5 + 2.2 * sort((t - a - .08) / .4)) if a + .08 < t < a + .36 else None)
# ---------- l'offre ----------
def grand(o, a, b, p, h=1.2, r=0.): return anime(o, lambda t: None if t < a or t > b + .18 else M((p[0], p[1], p[2] + rebond(t - a, h, 30, .34)), (0, r * math.exp(-(t - a) * 4) * math.cos((t - a) * 14), 0), 1 - ent((t - b) / .18)))
mots = [texte(c, .43, mat('or' + c, '#ff4a1c', .28, Coat_Weight=.6), .075, .014) for c in ('1', '0', '0', '0', '€')]; la = sum(o['l'] for o in mots) + .03 * 4 + .13 * 2; x = -la / 2
for i, o in enumerate(mots): x += .13 if i in (1, 4) else 0; grand(o, T['prix'] - .10 + .055 * i, T['liste'] - .05 + .02 * i, (x + o['l'] / 2, -.35, 3.40), 1.3, 14 - 6 * i); x += o['l'] + .03
OF = [('o0', -.52, 2.20, -6), ('o1', .10, 1.86, 4), ('o2', -.34, 1.50, -3), ('o3', .12, 1.14, 3), ('o4', -.26, .78, -2)]
for i, (n, x, z, r) in enumerate(OF): plaque(n, 0.00164 * [400, 760, 680, 730, 770][i], sortie(T['offre'] + .13 * i, T['liste'] - .02 + .02 * i, (x * .92, -.85 - .05 * i, z), 0, .3, r), r=.46)
# ---------- les titres ----------
def titre(lignes, a, b, z, h, m, esp=.40, y=.55, pas=.075, dep=None, coup=None):   # lignes de mots ; chaque mot saute à sa place
    n = 0
    for j, li in enumerate(lignes):
        ob = [texte(w, h, m, .12 * h, .023 * h) for w in li.split(' ')]; ec = h * .30; la = sum(o['l'] for o in ob) + ec * (len(ob) - 1); x = -la / 2; k = min(1, 1.96 / la)
        for i, o in enumerate(ob):
            aa = (dep[n] if dep else a + pas * n); x0 = (x + o['l'] / 2) * k; x += o['l'] + ec; n += 1
            anime(o, lambda t, aa=aa, x0=x0, z0=z - esp * j, k=k, n=n, j=j: None if t < aa or t > b + .14 else M((x0, y - .1 * ress(t - aa, 3, .5), z0 - .16 * (1 - ress(t - aa, 3, .5)) + .008 * math.sin(t * 2.4 + n) + (0 if coup is None else saut(t, coup + .025 * abs(x0) * 3 + .04 * (1 - j), .15, .34))), (-32 * (1 - ress(t - aa, 3, .5)), 0, 0), k * (.5 + .5 * ress(t - aa, 3.2, .5)) * (1 - ent((t - b) / .14))))
Z1 = 3.56
titre(['Ton site rate', 'ces 4 tests ?'], -9, TS[0] - .06, Z1, .30, EN, .445, coup=T['choc'])
titre(['Tape le nom', 'de ta boîte'], TS[0] + .12, TS[1] - .10, Z1, .27, CR); titre(['Tu dois', 'zoomer ?'], TS[1] + .14, TS[2] - .10, Z1, .28, CR); titre(['Regarde', 'l’adresse'], TS[2] + .14, TS[3] - .10, Z1, .28, CR); titre(['Appuie sur', 'ton numéro'], TS[3] + .14, T['bon'] - .14, Z1, .27, CR)
titre(['4 sur 4 ?'], T['bon'], T['sinon'] - .06, Z1 - .02, .34, CR); titre(['Touche à rien.'], T['touche'], T['sinon'] - .06, Z1 - .50, .25, CR)
titre(['Sinon :', 'site neuf'], T['sinon'] + .06, T['prix'] - .22, Z1, .30, EN, .42); titre(['tout compris'], T['prix'] + .42, T['liste'] - .06, 2.94, .21, EN, y=-.2)
titre(['Ton score sur 4', 'en commentaire'], T['liste'] + .12, FIN - .32, Z1, .27, EN, .42, dep=[T['score'] - .35, T['score'] - .1, T['score'] + .1, T['score'] + .25, T['com'] - .05, T['com'] + .1])
titre(['ARZA Studio'], T['prix'] + .62, T['liste'] - .08, 2.60, .155, mat('arza', '#ff4a1c', .3, Coat_Weight=.5), y=-1.2)
titre(['Enregistre et teste ce soir'], T['liste'] + .55, FIN - .30, 2.60, .105, EN, y=-1.2, pas=.05)
for i in range(4): plaque(f'l{i}', 1.72, sortie(T['liste'] + .02 + .09 * i, FIN - .34 + .02 * i, (.03, -1.12, RANG[i]), 0))
# ---------- lumière, caméra ----------
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.92, .95, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .42
def lampe(nom, p, vise, e, tx, ty=None, c=(1, 1, 1)):
    l = bpy.data.lights.new(nom, 'AREA'); l.energy = e; l.shape = 'RECTANGLE'; l.size = tx; l.size_y = ty or tx; l.color = c; o = bpy.data.objects.new(nom, l); sc.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(vise) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); return o
lampe('cle', (-3.9, -6.2, 7.6), (0, .3, 1.7), 860, 1.5, c=(1, .965, .91)); lampe('appoint', (5.5, -6, 3), (0, 0, 1.6), 170, 4, c=(.88, .93, 1)); lampe('liseré', (3.4, 1.0, 5.6), (0, 0, 1.8), 130, 1.4)
cam = bpy.data.cameras.new('c'); CA = bpy.data.objects.new('c', cam); sc.collection.objects.link(CA); sc.camera = CA; cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 24; cam.lens = 24 / 2 / math.tan(math.radians(24.9 / 2)); cam.dof.use_dof = False
CHOCS = [(T['choc'], .035)] + [(c + .02, .03) for c in T['croix']] + [(c + .05, .045) for c in CR_] + [(T['cadenas'] + .42, .04), (T['prix'] + .19, .05), (T['sinon'] + .83, .04)]
LACET = [(-9, 0), (T['t'][0], 7), (T['t'][1], -6), (T['t'][2], 8), (T['t'][3], -7), (T['bon'], 0), (T['sinon'], 9), (T['prix'] - .1, -5), (T['liste'], 3), (FIN - .55, 0)]   # la caméra tourne autour du téléphone à chaque test
def camera(t):
    d = 9.5; q = 0.; la = 0.
    for (a, v), (_, w) in zip(LACET[1:], LACET): la += (v - w) * dou((t - a) / .7)
    la += 1.6 * math.sin(t * .9) * dou(t / 1.) * dou((FIN - t) / .8)
    d -= .7 * (1 - dou((t - .05) / 1.6)) if t < 3 else 0; d -= .7 * dou((t - FIN + .45) / .45)
    for a in TS + [T['sinon']]: u = t - a; d += .55 * math.exp(-max(0, u) * 3.2) * (u > 0) - .30 * dou((u - .3) / 2.6) * (u < 3.0) * (t < T['bon'])
    for a, k in CHOCS:
        if t > a: q += k * math.exp(-(t - a) * 11) * math.sin((t - a) * 62)
    an = math.radians(la); c = Vector((0, -.6, 1.98)); return M(c + Vector((math.sin(an) * (d - .6) + q * .5, -math.cos(an) * (d - .6), q)), (90 - .5, .5 * math.sin(t * .8), la))
anime(CA, camera)
r = sc.render; r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = ECH; c.use_adaptive_sampling = False; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 3; c.diffuse_bounces = 1; c.glossy_bounces = 2; c.transparent_max_bounces = 8; c.sample_clamp_indirect = 3; c.caustics_reflective = c.caustics_refractive = False; r.use_persistent_data = True
r.resolution_x = L; r.resolution_y = L * 16 // 9; r.use_motion_blur = 'net' not in K; r.motion_blur_shutter = .5; sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; r.image_settings.file_format = 'WEBP'; r.image_settings.quality = 95; r.image_settings.color_mode = 'RGB'; r.fps = 30
if 'fils' in K: r.threads_mode = 'FIXED'; r.threads = int(K['fils'])
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
def pose(f):
    t = f / IPS; studio_a(t)
    for o, fn in OBJ:
        m = fn(t); o.animation_data_clear(); o.hide_render = m is None
        if m is None: continue
        av = None
        for g in (-1, 0, 1):
            n = fn(t + g / IPS) if g else m; l, q, s = (n if n is not None else m).decompose(); q = -q if av is not None and av.dot(q) < 0 else q; av = q.copy(); o.location, o.rotation_quaternion, o.scale = l, q, s
            for k in ('location', 'rotation_quaternion', 'scale'): o.keyframe_insert(k, frame=100 + g)
    sc.frame_set(100)
if 't' in K: F = [round(float(x) * IPS) for x in K['t'].split(',')]
else: a, *p = K['images'].split(':'); a, b = map(int, a.split('-')); F = range(a, b, int(p[0]) if p else 1)
for f in F:
    n = f'{OUT}/{f:04d}.webp'
    if os.path.exists(n) and 'images' in K: continue
    if 'images' in K: open(n, 'w').close()
    h = time.time(); pose(f); r.filepath = n; bpy.ops.render.render(write_still=True); print(f'IMAGE {f} {time.time() - h:.1f} s', flush=True)
print('FIN3D')
