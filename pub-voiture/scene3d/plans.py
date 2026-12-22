# Les plans du film. Chaque « fait » construit le décor et rend anim(image) qui pose voiture + caméra. La voiture roule vers −Y.
rnd = random.Random(7); PI = math.pi


def suit(C, K, f, p, v, foc=35, roulis=0, **k):
    """caméra dans le repère de la voiture : p et v = (côté, arrière +, hauteur)"""
    M = C.pose(f); K.pose(f, M @ Vector(p), M @ Vector(v), foc, roulis, **k)


# ===== CÔTE : falaise, mer en feu, on suit par l'arrière =====
def mer(z, air, sombre=(.004, .012, .020)):
    m = Mat('mer'); c = m.coord(1); mp = m.n('Mapping'); m.L.new(m.g.outputs['Position'], mp.inputs[0]); mp.inputs['Scale'].default_value = (.05, .16, .1); h = m.math('ADD', m.math('MULTIPLY', m.bruit(mp.outputs[0], 1.0, 8), 1.0), m.math('MULTIPLY', m.bruit(c, .9, 4), .12))
    m.set(Base_Color=sombre, Roughness=.12, IOR=1.33, Normal=m.bosse(h, .75, 1.6)); brume(m, *air); bpy.ops.mesh.primitive_plane_add(size=12000); o = bpy.context.object; o.location.z = z; o.data.materials.append(m.m)


def cote():
    R = Route(3, 260, .9, 0, 620); H = 'the_sky_is_on_fire'; s = -PI / 2 + .17; ciel(H, s, 1.2, .95, (1.08, .95, .98), 1.15); soleil(H, s, 3.2, (1, .48, .24), 1.5, 4.5); air = ((.62, .30, .24), 1500, .9); mer(-19, ((.62, .30, .24), 16000, .9))
    def haut(D, X, Y):
        n = fbm(X * .03, Y * .03, 6, 3); m = np.clip((-D - 8.5) / 4, 0, 1); g = np.clip((-D - 12) / 60, 0, 1); dr = np.clip((D - 6.0) / 8, 0, 1)
        return np.where(D < 0, m * m * (3 - 2 * m) * 7.5 + g ** .9 * 46 * (.4 + 1.0 * n) + (n - .4) * 1.2, -dr ** .8 * 22 * (.7 + .6 * n) + (n - .5) * 3 * dr)
    terrain(R, -620, 40, 190, haut, mat_sol('cliff_side', 'aerial_grass_rock', .10, .07, (.62, .56, .52), (.52, .52, .42), (.55, .82), .9, air)); bande('route', R, -620, 40, [(-4.7, -.02), (-4.2, 0), (0, .03), (4.2, 0), (4.7, -.02)], mat_route('asphalt_track', .7, (.46, .45, .48))); glissiere(R, -620, 40, 5.0, 1)
    f1, f2 = prise('coastal_cliff_02'), prise('mountainside')
    for i, y in enumerate(np.arange(24, -600, -33)): pose(f1, R.pt(y, -13.2, -1.6), R.cap(y) + PI / 2 + rnd.uniform(-.06, .06), (1, 1, rnd.uniform(.85, 1.15)))
    C = Conduite(R, -8, 48, feux=75, phares=40); K = Cam(1.3)
    def anim(f):
        t = f / 89; a = lisse(t, -.05, .55); q = lisse(t, .74, 1) ** 1.6
        p = mixv((3.6, 10.5, 3.9), (1.9, 6.8, .62), a); v = mixv((-.5, -9, 1.9), (-.75, -1.2, 1.06), a); suit(C, K, f, mixv(p, (-.46, 1.98, .985), q), mixv(v, (-.43, 1.45, .958), q), mix(mix(27, 33, a), 40, q), roulis=mix(-3, 1.5, a))
    return anim


def poussiere(C, col=(1, .72, .48), dens=.16):
    """nuage de sable derrière les roues (volume attaché à la voiture)"""
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = (5.2, 15, 2.2); o.location = (0, 9.6, 1.12); o.parent = C.a; m = bpy.data.materials.new('poussiere'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); v = N.new('ShaderNodeVolumeScatter'); u = N.new('ShaderNodeOutputMaterial'); L.new(v.outputs[0], u.inputs['Volume']); v.inputs['Color'].default_value = (*col, 1); v.inputs['Anisotropy'].default_value = .35
    g = N.new('ShaderNodeNewGeometry'); t = N.new('ShaderNodeTexCoord'); b = N.new('ShaderNodeTexNoise'); L.new(g.outputs['Position'], b.inputs[0]); b.inputs['Scale'].default_value = .55; b.inputs['Detail'].default_value = 4; s = N.new('ShaderNodeSeparateXYZ'); L.new(t.outputs['Generated'], s.inputs[0])
    def M(op, x, y=None, c=False):
        n = N.new('ShaderNodeMath'); n.operation = op; n.use_clamp = c
        for k, w in enumerate((x, y)):
            if w is None: continue
            if isinstance(w, (int, float)): n.inputs[k].default_value = w
            else: L.new(w, n.inputs[k])
        return n.outputs[0]
    bord = M('SUBTRACT', 1, M('POWER', M('ABSOLUTE', M('MULTIPLY', M('SUBTRACT', s.outputs[0], .5), 2)), 2.5), True); haut = M('POWER', M('SUBTRACT', 1, s.outputs[2], True), 2.2); av = M('MULTIPLY', M('MULTIPLY', s.outputs[1], 5, True), M('SUBTRACT', 1, M('POWER', s.outputs[1], 2), True)); d = M('MULTIPLY', M('MULTIPLY', M('MULTIPLY', M('SUBTRACT', b.outputs[0], .40, True), 5), M('MULTIPLY', bord, haut)), M('MULTIPLY', av, dens * 4)); L.new(d, v.inputs['Density']); o.data.materials.append(m)


# ===== DÉSERT : la caméra sort du feu et passe sur le côté =====
def desert():
    R = Route(9, 420, .3, 0); H = 'rogland_sunset'; s = -PI / 2 - .78; ciel(H, s, .85, .8, (1.12, .96, .80), 1.12); soleil(H, s, 6.0, (1, .62, .34), .9, 12); air = ((.80, .50, .30), 900, .8)
    def haut(D, X, Y): n = fbm(X * .02, Y * .02, 6, 9); du = fbm(X * .05 + .3 * n, Y * .018, 4, 2, True); return (n - .42) * 5 * np.clip((np.abs(D) - 8) / 40, .12, 1) + du * 1.6 * np.clip((np.abs(D) - 7) / 25, 0, 1) + np.clip((np.abs(D) - 110) / 90, 0, 1) * 20 * n
    terrain(R, -560, 60, 260, haut, mat_sol('aerial_rocks_02', 'aerial_sand', .07, .06, (.95, .62, .42), (1.05, .72, .48), (.80, .95), .9, air)); bande('route', R, -560, 60, [(-4.8, -.05), (-4.2, 0), (0, .03), (4.2, 0), (4.8, -.05)], mat_route('asphalt_track', 0, (.50, .46, .44), (.82, .74, .58)))
    g = [prise('namaqualand_cliff_02'), prise('namaqualand_cliff_01')]; b = prise('namaqualand_boulder_05'); zt = lambda x, y: float(haut(np.array([x - float(R.x(y))]), np.array([x]), np.array([y]))[0])
    for i in range(16): y = 30 - i * 36 + rnd.uniform(-8, 8); e = rnd.uniform(4.5, 9.5); x = float(R.x(y)) + rnd.uniform(75, 170); pose(g[i % 2], (x, y, zt(x, y) - .16 * e * 6), rnd.uniform(-.5, .5) - PI / 2, (e, e, e * rnd.uniform(1, 1.5)))
    for i in range(520): y = rnd.uniform(-540, 40); c = rnd.choice((-1, 1)); d = 7 + 45 * rnd.random() ** 2.0; X = float(R.x(y)) + c * d; e = rnd.uniform(.4, 1.9) * (1 + d / 40); pose(b, (X, y, zt(X, y) * min(1, max(0, (d - 4.6) / 5)) - .16 * e), rnd.uniform(0, 6), e)
    for k in (113, 190, 289, 449): bpy.data.objects[f'namaqualand_boulder_05_0.{k}'].hide_render = True  # rochers traversés par la caméra
    C = Conduite(R, 6, 54, feux=60, phares=26); K = Cam(1.5); poussiere(C)
    def anim(f):
        t = f / 81; q = 1 - (1 - lisse(t, 0, .34)) ** 1.5; a = lisse(t, .22, .9); w = lisse(t, .90, 1.02) ** 2
        p = mixv((-.46, 1.98, .985), (-4.3, 5.2, .52), q); p = mixv(p, (-4.4, -5.6, .46), a); p = (p[0] - 1.5 * math.sin(PI * a), *p[1:]); v = mixv((-.43, 1.45, .958), (0, .3, 1.12), q); v = mixv(v, (0, -.6, 1.12), a); v = mixv(v, (9, 9, 1.2), w); suit(C, K, f, p, v, mix(40, 29, q), roulis=mix(0, 2.5, a))
    return anim


# ===== TUNNEL : arches de lumière qui glissent sur le noir mat =====
def decor_tunnel(Y0, Y1, force=26, pas_=9, seules=None, blanc=0, filet=14):
    """seules = ordonnées des arches qui ont leur propre lumière (animable) → renvoie {y: nœud émission}"""
    R = Route(0); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, .97, .93, 1); w.node_tree.nodes['Background'].inputs[1].default_value = blanc
    m = Mat('beton'); u = m.n('SeparateXYZ'); m.L.new(m.uv.outputs[0], u.inputs[0]); joint = m.math('LESS_THAN', m.math('FRACT', m.math('DIVIDE', u.outputs[1], 4.5)), .010); c = m.mel(joint, m.mel(1, m.img('clean_asphalt', 'col', m.coord(.18), True), (.30, .31, .34), 'MULTIPLY'), (.008, .008, .008)); m.set(Base_Color=c, Roughness=.30, Specular_IOR_Level=.6)
    arc = [(-6.2, 0), (-6.2, 1.0)] + [(-6.2 * math.cos(a), 1.6 + 4.6 * math.sin(a)) for a in np.linspace(0, PI, 30)] + [(6.2, 1.0), (6.2, 0)]; bande('voute', R, Y0, Y1, arc, m.m, 4); bande('route', R, Y0, Y1, [(-6.2, 0), (0, .02), (6.2, 0)], mat_route('clean_asphalt', .97, (.30, .30, .33), fl=(.12, .42)))
    pr = [(-6.10 * math.cos(a), 1.6 + 4.50 * math.sin(a)) for a in np.linspace(.0, PI, 48)]; e = emi('arche', (1, .94, .86), force); sorties = {}
    P = [(x, dy, z) for x, z in pr for dy in (-.075, .075)]; F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(pr) - 1)]
    b = maille('arche', P, F, None, e); b.hide_render = True
    for y in np.arange(Y0 + 4.5, Y1, pas_):
        o = lien(bpy.data.objects.new('arche', b.data))
        if seules and seules[0] <= y <= seules[1]: o.data = b.data.copy(); mm = emi('arche_s', (1, .94, .86), 0); o.data.materials[0] = mm; sorties[float(y)] = mm.node_tree.nodes['Emission'].inputs[1]
        o.location.y = y
    for x, h0, h1 in ((-6.14, .30, .345), (6.14, .345, .30)): bande('filet', R, Y0, Y1, [(x, h0), (x, h1)], emi('filet', (1, .035, .015), filet), 4)
    return R, sorties, e.node_tree.nodes['Emission'].inputs[1]


def cle(p, v, f): p.default_value = v; p.keyframe_insert('default_value', frame=f)


# --- 1. noir, les feux s'allument, puis les arches claquent une à une autour de la voiture ---
CLAQUE = [16, 21, 26, 31, 35, 39, 42, 45, 47, 49, 51]
def ouverture():
    R, ar, _ = decor_tunnel(-330, 40, 0, 9, (-330, 40), 0, 0); C = Conduite(R, 0, 0, feux=70, phares=0, voie=0, tremble=0); K = Cam(.6); fx = C.f['feux'].inputs[1]; ys = sorted(ar, reverse=True); ys = [y for y in ys if y < 12]; fi = [m for m in bpy.data.materials if m.name.startswith('filet')]
    def anim(f):
        k = 0 if f < 4 else (.75 if f in (4, 5) else (.08 if f in (6, 7) else 1)); cle(fx, 75 * k, f)
        for i, y in enumerate(ys):
            t0 = CLAQUE[i] if i < len(CLAQUE) else 51.6 + (i - len(CLAQUE)) * .17; d = f - t0; cle(ar[y], 0 if d < 0 else 26 * (1 + 1.6 * math.exp(-d / 2.2)), f)
        for m in fi: cle(m.node_tree.nodes['Emission'].inputs[1], 14 * lisse(f, 34, 44), f)
        for y in ar:
            if y not in ys: cle(ar[y], 0, f)
        q = lisse(f, 8, 60); suit(C, K, f, mixv((0, 6.7, .86), (-2.3, 6.9, .50), q), mixv((0, 0, .98), (.1, -1, 1.12), q), mix(37, 27, q), roulis=mix(0, 2, q))
    return anim


# --- 2. gros plans ralentis : les lumières glissent sur la carrosserie ---
def gros(p0, p1, v0, v1, foc, vit=15, n=26, ouv=2.8, force=34, roulis=(0, 0), lampe=None):
    def fait():
        R, _, _ = decor_tunnel(-70, 90, force); C = Conduite(R, 24, vit, feux=60, phares=36, voie=0, tremble=.4); K = Cam(.6)
        if lampe: l = aire(*lampe); l.parent = C.a; l.visible_camera = False
        def anim(f): t = f / (n - 1); suit(C, K, f, mixv(p0, p1, t), mixv(v0, v1, t), foc, roulis=mix(*roulis, t), ouv=ouv)
        return anim
    return fait


# --- 3. pleine vitesse : la caméra tourne autour, puis sortie dans le blanc ---
def tunnel():
    R, _, _ = decor_tunnel(-192, 170, 28, 9, None, 7); C = Conduite(R, 40, 58, feux=65, phares=44, voie=-1.7); K = Cam(1.6)
    def anim(f):
        t = f / 71; a = lisse(t, .0, .72); ang = mix(rad(166), rad(-14), a); d = mix(5.9, 5.8, a)
        suit(C, K, f, (d * .98 * math.sin(ang), d * math.cos(ang) * 1.05, mix(.46, .56, a)), (0, mix(-.5, .2, a) - .8 * math.sin(ang), mix(.82, .94, a)), mix(26, 29, a), roulis=mix(6, -4, a))
    return anim


# ===== NEIGE : elle arrive face à nous, phares allumés, montagnes derrière =====
def neige():
    R = Route(34, 330, .5, .0); H = 'stierberg_sunrise'; s = -PI / 2 + .85; ciel(H, s, .95, .85, (.96, .98, 1.08), 1.08); soleil(H, s, 5.0, (1, .66, .42), .8, 12); air = ((.60, .62, .76), 1900, .85)
    def haut(D, X, Y):
        n = fbm(X * .012, Y * .012, 7, 21, True); p = fbm(X * .05, Y * .05, 5, 4); g = np.clip((-D - 7) / 120, 0, 1); dr = np.clip((D - 8) / 80, 0, 1)
        return np.where(D < 0, g * 62 * (.45 + .8 * n) + p * 2.2 * np.clip(-D / 14, 0, 1), dr * 30 * (.4 + .7 * n) + (p - .3) * 2.4)
    roche = ((.30, .31, .35), (.92, .95, 1.0)); terrain(R, -120, 720, 380, haut, mat_sol('rock_face', 'snow_field_aerial', .06, .05, *roche, (.42, .66), 1.0, air), 1.6, 190); montagnes(-2600, 2600, 4200, 560, 900, mat_sol('rock_face', 'snow_02', .006, .01, *roche, (.40, .72), 1.0, ((.60, .66, .82), 4200, .8)), ech=.00085, creux=.36).visible_shadow = False
    bande('route', R, -120, 720, [(-4.8, .02), (-4.2, 0), (0, .03), (4.2, 0), (4.8, .02)], mat_route('asphalt_snow', .25, (.36, .37, .41), (.8, .8, .8), 1)); ar = prise('fir_tree_01', 2); neige_sur(ar)
    for i in range(900):
        y = rnd.uniform(-60, 700); c = -1 if rnd.random() < .55 else 1; d = c * (9.5 + 110 * rnd.random() ** 1.5); X = float(R.x(y)) + d; z = float(haut(np.array([d]), np.array([X]), np.array([y]))[0]) - .5
        if fbm(np.array([X * .025]), np.array([y * .025]), 3, 8)[0] > .42: pose(ar, (X, y, z), rnd.uniform(0, 6), rnd.uniform(.45, .85))
    C = Conduite(R, 170, 46, feux=95, phares=90); K = Cam(1.0)
    def anim(f):
        t = f / 77; a = lisse(t, 0, .85); q = lisse(t, .86, 1.03) ** 2; w = 1 - lisse(t, -.02, .12)
        v = mixv((0, 9, 3.6), (-.45, .6, 1.04), a); v = mixv(v, (22, 6, 3), w * w); suit(C, K, f, mixv((7.5, -21, 7.5), (2.5, -7.0, .50), a), mixv(v, (0, -2, 7), q), mix(28, 30, a), roulis=mix(7, -4, a))
    return anim


def neige_sur(o):
    for m in o.data.materials:
        N, L = m.node_tree.nodes, m.node_tree.links; b = [n for n in N if n.type == 'BSDF_PRINCIPLED'][0]; i = b.inputs['Base Color']; g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], s.inputs[0]); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value = .15, .75; ab = N.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L.new(s.outputs[2], ab.inputs[0]); L.new(ab.outputs[0], r.inputs[0])
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L.new(r.outputs[0], x.inputs[0]); x.inputs[7].default_value = (.85, .88, .95, 1)
        if i.links: L.new(i.links[0].from_socket, x.inputs[6])
        L.new(x.outputs[2], i)


# ===== 7. NUIT : route mouillée, elle part, les feux s'étirent =====
def nuit():
    R = Route(0); H = 'qwantani_moonrise_puresky'; s = -PI / 2 + .35; ciel(H, s, .060, .042, (.62, .80, 1.25), 1.2)
    def haut(D, X, Y): n = fbm(X * .02, Y * .02, 6, 31, True); return np.clip((np.abs(D) - 9) / 60, 0, 1) * 34 * n + (n - .4) * 1.5
    terrain(R, -700, 40, 260, haut, mat_sol('rock_face', 'aerial_grass_rock', .06, .06, (.30, .32, .36), (.26, .30, .30), (.6, .85), .9)); bande('route', R, -700, 40, [(-5.2, -.02), (-4.2, 0), (0, .03), (4.2, 0), (5.2, -.02)], mat_route('asphalt_02', 1.0, (.36, .37, .40))); glissiere(R, -700, 40, 5.2, 1); glissiere(R, -700, 40, -5.2, -1)
    ar = prise('fir_tree_01', 2)
    for i in range(260): y = rnd.uniform(-640, 10); c = rnd.choice((-1, 1)); d = c * (9 + 40 * rnd.random() ** 1.6); pose(ar, (d, y, float(haut(np.array([d]), np.array([d]), np.array([y]))[0]) - .4), rnd.uniform(0, 6), rnd.uniform(.5, .95))
    C = Conduite(R, 0, 6, feux=85, phares=160, voie=0, acc=44, tremble=.6); K = Cam(.7); liseres(C, 75)
    for x in (-.62, .62):
        l = bpy.data.lights.new('phare', 'SPOT'); l.energy = 9000; l.spot_size = rad(38); l.spot_blend = .6; l.shadow_soft_size = .06; l.color = (.85, .92, 1); o = lien(bpy.data.objects.new('phare', l)); o.parent = C.a; o.location = (x, -2.55, .62); o.rotation_euler = (rad(84), 0, PI)
    tr = []
    for x in (-1, 1):  # traînées : rubans aplatis qui restent derrière les feux
        for k, (dx, dz, ep) in enumerate(((.44, .0, .016), (.60, .010, .009), (.33, -.014, .007))):
            c = bpy.data.curves.new('trainee', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = ep; s_ = c.splines.new('POLY'); s_.points.add(1); o = lien(bpy.data.objects.new('trainee', c)); c.materials.append(MT[k]) if k < len(MT) else c.materials.append(MT.append(emi(f'tr{k}', (1, .010, .004), (5.5, 3.6, 8)[k])) or MT[-1]); tr.append((c, x * dx, dz))
    def anim(f):
        t = f / 83; y = C.y(f) + 1.62; deb = max(y, 4.6) if False else 4.4; k = lisse(f, 16, 30)
        suit_fixe(C, K, f, mixv((0, 5.9, .62), (0, 5.2, 1.02), lisse(t, .1, .9)), (0, C.y(f) + lisse(t, .1, .6) * -8, mix(.80, .55, lisse(t, 0, .5))), mix(36, 42, lisse(t, .2, 1)))
        for c, x, dz in tr:
            p = c.splines[0].points; p[0].co = (x, y, .955 + dz, 1); p[1].co = (x, mix(y + .01, 7.5, k), .955 + dz, 1); p[0].keyframe_insert('co', frame=f); p[1].keyframe_insert('co', frame=f)
    return anim


MT = []
def liseres(C, e, c=(.66, .80, 1), z=1.9):
    for x in (-1, 1): l = aire((x * 3.4, -3.6, z), (0, .4, .7), .22, 3.2, e, c); l.parent = C.a; l.visible_camera = False


def suit_fixe(C, K, f, p, v, foc, **k): C.pose(f); K.pose(f, p, v, foc, **k)


# ===== FINAL : même tunnel, éteint ; il ne reste que les feux et le nom =====
def final():
    R, ar, _ = decor_tunnel(-150, 40, 0, 9, (-150, 40), 0, 0); C = Conduite(R, 0, 0, feux=70, phares=0, voie=0, tremble=0); K = Cam(.4); liseres(C, 70); LZ = [l for l in bpy.data.lights if l.type == 'AREA']; fx = C.f['feux'].inputs[1]; ys = sorted(ar)
    def anim(f):
        z = 1 - lisse(f, 98, 103); z *= .3 if f in (98, 99) else 1; cle(fx, 80 * z, f)
        for i, y in enumerate(ys): k = lisse(f, 6 + i * .8, 26 + i * .8) * (1 - lisse(f, 76 + i * .7, 80 + i * .7)); cle(ar[y], (2.2 if y < -6 else 0) * k, f)
        for l in LZ: l.energy = 260 * lisse(f, 10, 34) * (1 - lisse(f, 80, 97)); l.keyframe_insert('energy', frame=f)
        t = f / 107; suit(C, K, f, mixv((0, 6.4, .80), (0, 7.3, .84), t), (0, 0, mix(1.36, 1.42, t)), 36)
    return anim


PLANS = dict(
    ouverture=dict(fait=ouverture, n=62, spp=1.4), final=dict(fait=final, n=108, spp=1.6),
    capot=dict(fait=gros((1.05, -4.05, 1.32), (.55, -3.75, 1.22), (.15, -1.1, .84), (.05, -1.0, .86), 40), n=26, spp=1.5),
    roue=dict(fait=gros((-2.75, 2.05, .46), (-2.62, 1.55, .44), (-1.0, 1.36, .43), (-1.0, 1.28, .43), 50, 4.5, 22, lampe=((-3.7, -.3, 1.9), (-1, 1.3, .4), .4, 3.2, 210, (.86, .92, 1))), n=22, spp=1.5),
    flanc=dict(fait=gros((-2.35, 3.5, 1.30), (-1.75, 3.15, 1.52), (-.35, .9, .92), (-.2, .7, .95), 40), n=26, spp=1.5),
    tunnel=dict(fait=tunnel, n=72, spp=1.1), cote=dict(fait=cote, n=90), desert=dict(fait=desert, n=82), neige=dict(fait=neige, n=78), nuit=dict(fait=nuit, n=84, spp=1.3))
