# Fausse pub « Noctère » : tous les plans. blender -b --factory-startup -P film.py -- --plan cote --images 0-90 --pas 30 --ech .5 --spp 12 --sortie <dossier>
import sys, os, json, random, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); exec(open(ICI + '/auto.py').read())
A = sys.argv[sys.argv.index('--') + 1:]; arg = lambda n, d: A[A.index('--' + n) + 1] if '--' + n in A else d
PH, SOL = V + 'ph/', json.load(open(ICI + '/soleils.json')); IPS = 24
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; COL = sc.collection
lien = lambda o: (COL.objects.link(o), o)[1]


def lisse(t, a=0, b=1):
    t = min(1, max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t)


def mix(a, b, t): return a + (b - a) * t
def mixv(a, b, t): return tuple(mix(x, y, t) for x, y in zip(a, b))


def bruit(x, y, g=0):
    x, y = np.asarray(x, float), np.asarray(y, float); i, j = np.floor(x), np.floor(y); u, v = x - i, y - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    h = lambda a, b: np.modf(np.abs(np.sin(a * 127.1 + b * 311.7 + g * 74.7) * 43758.5453))[0]
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v * 1.0


def fbm(x, y, o=5, g=0, crete=False):
    s, a, t = 0, 1, 0
    for k in range(o):
        n = bruit(x * 2 ** k, y * 2 ** k, g + k); n = 1 - np.abs(2 * n - 1) if crete else n; s = s + n * a; t += a; a *= .5
    return s / t


# ---------- ciel ----------
def ciel(nom, cible=-math.pi / 2, force=1, fond=1, teinte=(1, 1, 1), sat=1, sol=None):
    w = bpy.data.worlds.new('ciel'); sc.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; N.clear()
    e = N.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(PH + nom + '.hdr'); mp = N.new('ShaderNodeMapping'); g = N.new('ShaderNodeTexCoord'); L.new(g.outputs['Generated'], mp.inputs[0]); L.new(mp.outputs[0], e.inputs[0])
    mp.inputs['Rotation'].default_value = (0, 0, (.5 - SOL[nom][0]) * 2 * math.pi - cible)
    hs = N.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = sat; L.new(e.outputs[0], hs.inputs['Color'])
    m = N.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = 'MULTIPLY'; m.inputs[0].default_value = 1; L.new(hs.outputs[0], m.inputs[6]); m.inputs[7].default_value = (*teinte, 1)
    b = N.new('ShaderNodeBackground'); L.new(m.outputs[2], b.inputs[0]); p = N.new('ShaderNodeLightPath'); r = N.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = force; r.inputs['To Max'].default_value = fond
    L.new(p.outputs['Is Camera Ray'], r.inputs[0]); L.new(r.outputs[0], b.inputs[1]); o = N.new('ShaderNodeOutputWorld'); L.new(b.outputs[0], o.inputs[0]); w.cycles.sampling_method = 'MANUAL'; w.cycles.sample_map_resolution = 1024; return b


def soleil(nom, cible, f, c, taille=1.2, haut=None):
    l = bpy.data.lights.new('soleil', 'SUN'); l.energy, l.color, l.angle = f, c, rad(taille); o = lien(bpy.data.objects.new('soleil', l)); h = rad(SOL[nom][1] if haut is None else haut)
    o.rotation_euler = (-Vector((math.cos(cible) * math.cos(h), math.sin(cible) * math.cos(h), math.sin(h)))).to_track_quat('-Z', 'Y').to_euler(); return l


# ---------- matières ----------
class Mat:
    def __init__(s, nom):
        s.m = bpy.data.materials.new(nom); s.m.use_nodes = True; s.N, s.L = s.m.node_tree.nodes, s.m.node_tree.links; s.N.clear()
        s.b = s.N.new('ShaderNodeBsdfPrincipled'); s.o = s.N.new('ShaderNodeOutputMaterial'); s.L.new(s.b.outputs[0], s.o.inputs[0]); s.g = s.N.new('ShaderNodeNewGeometry'); s.uv = s.N.new('ShaderNodeUVMap')
    def n(s, t, **k):
        x = s.N.new('ShaderNode' + t)
        for a, v in k.items(): setattr(x, a, v)
        return x
    def math(s, op, a, b=None, c=None):
        x = s.n('Math', operation=op)
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: s.L.new(v, x.inputs[i])
        return x.outputs[0]
    def coord(s, ech, uv=False):
        m = s.n('Mapping'); s.L.new(s.uv.outputs[0] if uv else s.g.outputs['Position'], m.inputs[0]); m.inputs['Scale'].default_value = (ech,) * 3; return m.outputs[0]
    def img(s, doss, f, vec, boite=False):
        x = s.n('TexImage'); x.image = bpy.data.images.load(f'{PH}{doss}/{f}.jpg', check_existing=True); s.L.new(vec, x.inputs[0])
        if f != 'col': x.image.colorspace_settings.name = 'Non-Color'
        if boite: x.projection = 'BOX'; x.projection_blend = .35
        return x.outputs[0]
    def bruit(s, vec, ech, det=4):
        x = s.n('TexNoise'); s.L.new(vec, x.inputs['Vector']); x.inputs['Scale'].default_value = ech; x.inputs['Detail'].default_value = det; return x.outputs[0]
    def rampe(s, v, a, b, x=0., y=1.):
        r = s.n('MapRange', interpolation_type='SMOOTHSTEP'); s.L.new(v, r.inputs[0]); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = a, b, x, y; return r.outputs[0]
    def mel(s, f, a, b, mode='MIX'):
        x = s.n('Mix', data_type='RGBA', blend_type=mode)
        for i, v in ((0, f), (6, a), (7, b)):
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            elif isinstance(v, tuple): x.inputs[i].default_value = (*v, 1)
            else: s.L.new(v, x.inputs[i])
        return x.outputs[2]
    def bosse(s, h, f, d=.05, n=None):
        x = s.n('Bump'); x.inputs['Strength'].default_value = f; x.inputs['Distance'].default_value = d; s.L.new(h, x.inputs['Height'])
        if n: s.L.new(n, x.inputs['Normal'])
        return x.outputs[0]
    def set(s, **k):
        for a, v in k.items():
            i = s.b.inputs[a.replace('_', ' ')]
            if isinstance(v, (int, float)): i.default_value = v
            elif isinstance(v, tuple): i.default_value = (*v, 1) if i.type == 'RGBA' else v
            else: s.L.new(v, i)
        return s.m


def brume(m, col, dist, force=1):
    """perspective aérienne : la matière se fond dans la couleur du ciel avec la distance"""
    c = m.n('CameraData'); f = m.math('SUBTRACT', 1, m.math('EXPONENT', m.math('DIVIDE', c.outputs['View Distance'], -dist))); lp = m.n('LightPath'); f = m.math('MULTIPLY', f, lp.outputs['Is Camera Ray']); e = m.n('Emission'); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = force
    x = m.n('MixShader'); m.L.new(f, x.inputs[0]); m.L.new(m.b.outputs[0], x.inputs[1]); m.L.new(e.outputs[0], x.inputs[2]); m.L.new(x.outputs[0], m.o.inputs[0]); return m.m


def mat_route(tex='asphalt_02', humide=0, teinte=(.55, .55, .58), lignes=(.72, .70, .64), neige=0, demi=4.2, fl=(.40, .62)):
    m = Mat('route'); v = m.coord(.22, True); u = m.n('SeparateXYZ'); m.L.new(m.uv.outputs[0], u.inputs[0]); x, y = u.outputs[0], u.outputs[1]
    col = m.mel(1, m.img(tex, 'col', v), teinte, 'MULTIPLY'); usure = m.bruit(m.coord(1.3, True), 1.6, 8); ax = m.math('ABSOLUTE', x)
    bord = m.math('LESS_THAN', m.math('ABSOLUTE', m.math('SUBTRACT', ax, demi - .45)), .075); milieu = m.math('MULTIPLY', m.math('LESS_THAN', ax, .075), m.math('LESS_THAN', m.math('FRACT', m.math('DIVIDE', y, 9)), .42))
    li = m.math('MULTIPLY', m.math('MAXIMUM', bord, milieu), m.rampe(usure, .36, .52)); col = m.mel(li, col, lignes)
    trace = m.rampe(m.math('ABSOLUTE', m.math('SUBTRACT', m.math('ABSOLUTE', m.math('ADD', x, 1.95)), .82)), .12, .42, 1, 0); col = m.mel(m.math('MULTIPLY', trace, .35), col, (.02, .02, .022))
    r = m.math('MULTIPLY', m.img(tex, 'rug', v), .9); n = m.bosse(m.img(tex, 'dep', v), .55, .02)
    if humide:
        fl = m.rampe(m.bruit(m.coord(.35, True), 1.2, 5), *fl); f = m.math('MULTIPLY', fl, humide); r = m.math('ADD', m.math('MULTIPLY', r, m.math('SUBTRACT', 1, f)), .035); col = m.mel(m.math('MULTIPLY', f, .55), col, (.004, .004, .005)); n = m.bosse(m.img(tex, 'dep', v), .30 if humide < 1 else .12, .012)
    if neige:
        ne = m.rampe(m.math('ADD', m.bruit(m.coord(.6, True), 1.4, 7), m.math('MULTIPLY', m.rampe(ax, 1.2, demi), .45)), .62, .95); ne = m.math('MULTIPLY', ne, m.math('SUBTRACT', 1, m.math('MULTIPLY', trace, .9))); col = m.mel(ne, col, (.78, .82, .90)); r = m.math('MAXIMUM', r, m.math('MULTIPLY', ne, .7))
    return m.set(Base_Color=col, Roughness=r, Normal=n)


def mat_sol(a, b, ea=.08, eb=.05, ta=(1, 1, 1), tb=(1, 1, 1), pente=(.72, .9), bosse=.6, air=None):
    m = Mat('sol'); va, vb = m.coord(ea), m.coord(eb); nz = m.n('SeparateXYZ'); m.L.new(m.g.outputs['Normal'], nz.inputs[0])
    f = m.rampe(m.math('ADD', nz.outputs[2], m.math('MULTIPLY', m.math('SUBTRACT', m.bruit(m.coord(.1), 1, 6), .5), .35)), *pente)
    ca, cb = m.mel(1, m.img(a, 'col', va, True), ta, 'MULTIPLY'), m.mel(1, m.img(b, 'col', vb, True), tb, 'MULTIPLY'); macro = m.rampe(m.bruit(m.coord(.02), 1, 3), .3, .7, .78, 1.12)
    c = m.mel(f, ca, cb); c = m.mel(1, c, m.n('CombineColor').outputs[0], 'MULTIPLY'); cc = m.N[-1] if False else [x for x in m.N if x.bl_idname == 'ShaderNodeCombineColor'][0]; [m.L.new(macro, cc.inputs[i]) for i in range(3)]
    h = m.mel(f, m.img(a, 'dep', va, True), m.img(b, 'dep', vb, True)); m.set(Base_Color=c, Roughness=.86, Normal=m.bosse(h, bosse, .25), Specular_IOR_Level=.25); return brume(m, *air) if air else m.m


# ---------- route et terrain ----------
class Route:
    def __init__(s, amp=0, onde=300, phase=0, pente=0, rayon=0): s.a, s.o, s.p, s.pe, s.r = amp, onde, phase, pente, rayon
    def x(s, y): return (-np.asarray(y, float) ** 2 / (2 * s.r) if s.r else 0) + s.a * np.sin(2 * np.pi * np.asarray(y, float) / s.o + s.p) - s.a * math.sin(s.p)
    def z(s, y): return s.pe * np.asarray(y, float)
    def pt(s, y, d=0, h=0):
        dx = float(s.x(y + .05) - s.x(y - .05)) / .1; n = math.hypot(1, dx); return Vector((float(s.x(y)) + d / n, y - d * dx / n, float(s.z(y)) + h))
    def cap(s, y): return math.atan2(float(s.x(y - .5) - s.x(y + .5)), 1.0)


def maille(nom, P, F, uv=None, mat=None, lisse_=True):
    me = bpy.data.meshes.new(nom); me.vertices.add(len(P)); me.vertices.foreach_set('co', np.asarray(P, 'f').ravel()); F = np.asarray(F, 'i'); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F))
    me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype='i'))
    if uv is not None: u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', np.asarray(uv, 'f')[F.ravel()].ravel())
    me.update(calc_edges=True); me.validate()
    if lisse_: me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    o = lien(bpy.data.objects.new(nom, me))
    if mat: me.materials.append(mat)
    return o


def bande(nom, R, y0, y1, prof, mat, pas=1.0):
    """extrude un profil [(d, h)…] le long de la route"""
    ys = np.arange(y0, y1, pas); d, h = np.array([p[0] for p in prof]), np.array([p[1] for p in prof]); dx = (R.x(ys + .05) - R.x(ys - .05)) / .1; n = np.hypot(1, dx); X = R.x(ys)[:, None] + d / n[:, None]; Y = ys[:, None] - d * (dx / n)[:, None]; Z = R.z(ys)[:, None] + h
    P = np.stack([X, Y, Z], -1).reshape(-1, 3); k, m = len(ys), len(prof); i = np.arange(k - 1)[:, None] * m + np.arange(m - 1); F = np.stack([i, i + 1, i + m + 1, i + m], -1).reshape(-1, 4)
    l = np.concatenate([[0], np.cumsum(np.hypot(np.diff(ys), np.diff(R.x(ys))))]); return maille(nom, P, F, np.stack([np.tile(d, k), np.repeat(l, m)], -1), mat)


def terrain(R, y0, y1, larg, H, mat, pas=1.2, nd=150, bord=4.6):
    s = np.linspace(-1, 1, nd); d = np.sign(s) * (np.abs(s) ** 2.3 * larg + np.abs(s) * 12); ys = np.arange(y0, y1, pas); D, Y = np.meshgrid(d, ys); X = R.x(ys)[:, None] + D; m = np.clip((np.abs(D) - bord) / 5, 0, 1); m = m * m * (3 - 2 * m)
    Z = R.z(ys)[:, None] + H(D, X, Y) * m - .06; P = np.stack([X, Y, Z], -1).reshape(-1, 3); k, q = len(ys), nd; i = np.arange(k - 1)[:, None] * q + np.arange(q - 1); F = np.stack([i, i + 1, i + q + 1, i + q], -1).reshape(-1, 4); return maille('terrain', P, F, None, mat)


def montagnes(x0, x1, y0, y1, haut, mat, g=5, ech=.0011, n=(260, 170), base_=-40, creux=.42):
    X, Y = np.meshgrid(np.linspace(x0, x1, n[0]), np.linspace(y0, y1, n[1])); r = fbm(X * ech, Y * ech, 7, g, True); b = np.clip((Y - y1) / (y0 - y1) * 3, 0, 1); Z = base_ + np.clip(r - creux, 0, 1) ** 1.25 * haut * 2.4 * b + fbm(X * .012, Y * .012, 4, g + 9) * haut * .06; P = np.stack([X, Y, Z], -1).reshape(-1, 3)
    i = np.arange(n[1] - 1)[:, None] * n[0] + np.arange(n[0] - 1); return maille('montagnes', P, np.stack([i, i + n[0], i + n[0] + 1, i + 1], -1).reshape(-1, 4), None, mat)


def prise(nom, i=0):
    with bpy.data.libraries.load(V + f'biblio_{nom}.blend') as (a, b): b.objects = [f'{nom}_{i}']
    return b.objects[0]


def pose(o, p, rz=0, e=1, inc=0):
    c = lien(bpy.data.objects.new(o.name, o.data)); c.location = p; c.rotation_euler = (inc, 0, rz); c.scale = (e, e, e) if isinstance(e, (int, float)) else e; return c


def glissiere(R, y0, y1, d, s=1):
    acier = Mat('acier'); n = acier.bruit(acier.coord(3), 2, 6); m = acier.set(Base_Color=(.42, .42, .43), Metallic=1.0, Roughness=acier.rampe(n, .2, .8, .28, .55))
    bande('lisse', R, y0, y1, [(d - s * a, h) for a, h in ((0, .44), (.05, .48), (.06, .54), (.01, .59), (.06, .64), (.05, .71), (0, .75))], m); bpy.ops.mesh.primitive_cube_add(size=1); p = bpy.context.object; p.scale = (.09, .06, .8); p.data.materials.append(m); p.hide_render = True
    for y in np.arange(y0, y1, 4): c = lien(bpy.data.objects.new('poteau', p.data)); c.scale = p.scale; c.location = R.pt(y, d + s * .06, .36); c.rotation_euler.z = R.cap(y)


# ---------- voiture sur la route ----------
class Conduite:
    def __init__(s, R, y0=0, vit=50, feux=60, phares=30, voie=-1.95, acc=0, tremble=1):
        s.R, s.y0, s.v, s.voie, s.acc, s.tr = R, y0, vit, voie, acc, tremble; s.a, s.roues, s.f = charge(feux, phares)
        for r in s.roues:
            e = r.matrix_world.to_translation(); q = r.rotation_quaternion if r.rotation_mode == 'QUATERNION' else r.rotation_euler.to_quaternion(); r.rotation_mode = 'QUATERNION'; ax = r.name; r['x'] = 1
            r.rotation_quaternion = base(r)
        kit_sport(s.a); roues_sport(s.a, s.roues); projette_nom(s.a); caisse(s.a); s.base = {r.name: r.rotation_quaternion.copy() for r in s.roues}
    def y(s, f): t = f / IPS; return s.y0 - s.v * t - .5 * s.acc * t * t
    def pose(s, f):
        y = s.y(f); b = lambda k, g: (float(bruit(f * k, 0, g)) - .5) * 2 * s.tr
        s.a.location = s.R.pt(y, s.voie, .008 * b(.9, 3)); c = s.R.cap(y); dc = s.R.cap(y - 4) - s.R.cap(y + 4)
        s.a.rotation_mode = 'XYZ'; s.a.rotation_euler = (math.atan(s.R.pe) + rad(.12) * b(.7, 5), dc * .10 + rad(.15) * b(.6, 7), c); s.a.keyframe_insert('location', frame=f); s.a.keyframe_insert('rotation_euler', frame=f)
        for r in s.roues: r.rotation_quaternion = s.base[r.name] @ Euler((-(y - s.y0) / .385 * SENS[r.name], 0, 0)).to_quaternion(); r.keyframe_insert('rotation_quaternion', frame=f)
        return s.a.matrix_basis.copy()


SENS = {}
def base(r):
    """remet la roue droite (le modèle a les roues avant braquées) et note le sens de l'axe"""
    q = (r.matrix_world.to_quaternion()); ax = q @ Vector((1, 0, 0)); SENS[r.name] = 1 if ax.x > 0 else -1; pq = r.parent.matrix_world.to_quaternion() if r.parent else Matrix().to_quaternion()
    w = Matrix.Identity(3).to_quaternion() if ax.x > 0 else Euler((0, 0, math.pi)).to_quaternion(); return pq.inverted() @ w


def projette_nom(a):
    o = bpy.data.objects.get('nom'); cible = bpy.data.objects['BodyRearPanelsColor1']; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); inv = cible.matrix_world.inverted()
    for v in me.vertices:
        x, z = -v.co.x, v.co.y + .735; d = Vector((x, 4, z)); t, p, n, _ = cible.ray_cast(inv @ d, (inv.to_3x3() @ Vector((0, -1, 0))).normalized()); y = (cible.matrix_world @ p).y if t else 1.9; v.co = (x, y + .003 + v.co.z, z)
    me.flip_normals() if False else None; o2 = lien(bpy.data.objects.new('nom3d', me)); o2.parent = a; o.hide_render = True; bpy.data.objects.remove(o)


# ---------- caméra ----------
class Cam:
    def __init__(s, bouge=1.0):
        s.c = bpy.data.cameras.new('cam'); s.o = lien(bpy.data.objects.new('cam', s.c)); sc.camera = s.o; s.o.rotation_mode = 'QUATERNION'; s.b = bouge; s.q = None; s.c.clip_end = 6000; s.c.clip_start = .02
    def pose(s, f, p, vise, foc=35, roulis=0, nette=None, ouv=None):
        b = lambda k, g: (float(fbm(f * k, 0, 2, g)) - .5) * 2 * s.b; p, vise = Vector(p), Vector(vise); d = (vise - p); q = d.to_track_quat('-Z', 'Y') @ Euler((rad(.35) * b(.35, 11), rad(.35) * b(.31, 12), rad(roulis) + rad(.4) * b(.22, 13))).to_quaternion()
        if s.q and s.q.dot(q) < 0: q.negate()
        s.q = q.copy(); s.o.location = p + Vector((.012 * b(.5, 1), .012 * b(.45, 2), .012 * b(.55, 3))); s.o.rotation_quaternion = q; s.c.lens = foc; s.o.keyframe_insert('location', frame=f); s.o.keyframe_insert('rotation_quaternion', frame=f); s.c.keyframe_insert('lens', frame=f)
        if ouv: s.c.dof.use_dof = True; s.c.dof.aperture_fstop = ouv; s.c.dof.focus_distance = nette or d.length; s.c.dof.keyframe_insert('focus_distance', frame=f)


def lineaire():
    for a in bpy.data.actions:
        for l in a.layers:
            for st in l.strips:
                for cb in st.channelbags:
                    for fc in cb.fcurves:
                        for k in fc.keyframe_points: k.interpolation = 'LINEAR'


def aire(p, vise, sx, sy, e, c, nom='aire'):
    l = bpy.data.lights.new(nom, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.energy, l.color = sx, sy, e, c; o = lien(bpy.data.objects.new(nom, l)); o.location = p; o.rotation_euler = (Vector(vise) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); return o


exec(open(ICI + '/plans.py').read())
nom = arg('plan', 'cote'); a, b = (int(x) for x in arg('images', '0-0').split('-')); pas = int(arg('pas', 1)); ech = float(arg('ech', 1)); spp = int(arg('spp', 14)); sortie = arg('sortie', '/home/user/pub3d/voiture/rendu') + '/' + nom
P = PLANS[nom]; anim = P['fait']()
for f in range(-1, P['n'] + 2): anim(f)
lineaire(); r = sc.render; r.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = int(spp * P.get('spp', 1)); sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .03; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'
cy = sc.cycles; cy.max_bounces = 5; cy.diffuse_bounces = 2; cy.glossy_bounces = 3; cy.transmission_bounces = 2; cy.transparent_max_bounces = 10; cy.volume_bounces = 0; cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 6; cy.sample_clamp_direct = 60; cy.blur_glossy = .6
r.use_persistent_data = True; r.use_motion_blur = True; r.motion_blur_shutter = P.get('obt', .55); r.resolution_x, r.resolution_y = 1080, 1920; r.resolution_percentage = round(100 * ech); r.fps = IPS; r.image_settings.file_format = 'PNG'; r.image_settings.color_depth = '16'; r.threads_mode = 'AUTO'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = P.get('look', 'AgX - Medium High Contrast'); sc.view_settings.exposure = P.get('expo', 0)
if '--masque' in A:  # carrosserie blanche sur fond noir, sans lumière : sert à assombrir la peinture au montage
    for m in bpy.data.materials:
        if any(n.type.startswith('VOLUME') for n in (m.node_tree.nodes if m.node_tree else ())):
            for o in bpy.data.objects:
                if o.type == 'MESH' and any(x.material == m for x in o.material_slots): o.hide_render = True
        m.use_nodes = True; N = m.node_tree.nodes; N.clear(); e = N.new('ShaderNodeEmission'); u = N.new('ShaderNodeOutputMaterial'); e.inputs[1].default_value = float(m.name in ('NMat', 'NMatArriere', 'NBrillant', 'NCarbone')); m.node_tree.links.new(e.outputs[0], u.inputs[0])
    sc.world.node_tree.nodes.clear(); cy.use_denoising = False; cy.max_bounces = 0; sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0
    for o in bpy.data.objects:
        if o.type == 'LIGHT': o.hide_render = True
import time; os.makedirs(sortie, exist_ok=True)
for f in range(a, min(b, P['n'] - 1) + 1, pas):
    fic = f'{sortie}/{f:04d}.png'
    if os.path.exists(fic) and '--refaire' not in A: continue
    t0 = time.time(); sc.frame_set(f); r.filepath = fic + '.tmp.png'; bpy.ops.render.render(write_still=True); os.replace(fic + '.tmp.png', fic); print('IMAGE', nom, f, round(time.time() - t0, 1), 's', flush=True)
