# Les plans du film. Chaque « fait » construit le décor et rend anim(image) qui pose voiture + caméra. La voiture roule vers −Y.
rnd = random.Random(7); PI = math.pi


def suit(C, K, f, p, v, foc=35, roulis=0, **k):
    """caméra dans le repère de la voiture : p et v = (côté, arrière +, hauteur)"""
    M = C.pose(f); K.pose(f, M @ Vector(p), M @ Vector(v), foc, roulis, **k)


# ===== 1. ALLUMAGE : noir, les deux feux s'allument =====
def studio(sol_r=.12):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.0008, .001, .0014, 1); m = Mat('sol'); n = m.bruit(m.coord(1.2), 1.5, 6)
    m.set(Base_Color=(.006, .006, .007), Roughness=m.rampe(n, .3, .7, sol_r, sol_r + .14), Normal=m.bosse(m.img('asphalt_02', 'dep', m.coord(.4)), .10, .01)); bpy.ops.mesh.primitive_plane_add(size=80); bpy.context.object.data.materials.append(m.m)


def allumage():
    studio(); C = Conduite(Route(), 0, 0, tremble=0, voie=0); K = Cam(.4); d1 = aire((0, 1.2, 4.4), (0, .8, .6), .5, 5, 0, (.72, .84, 1)); d2 = aire((-4.2, 3.0, 2.4), (0, 1.2, .6), .35, 4, 0, (.72, .84, 1)); fx = C.f['feux'].inputs[1]
    def anim(f):
        k = 0 if f < 5 else (.8 if f in (5, 6) else (.12 if f in (7, 8) else lisse(f, 8, 15))); fx.default_value = 75 * k; fx.keyframe_insert('default_value', frame=f); C.f['phares'].inputs[1].default_value = 0
        t = lisse(f, 0, 62); u = lisse(f, 26, 62); d1.data.energy = 150 * u; d2.data.energy = 60 * u; d1.data.keyframe_insert('energy', frame=f); d2.data.keyframe_insert('energy', frame=f)
        q = lisse(f, 14, 58); suit(C, K, f, mixv((-.95, 2.55, 1.02), (0, 7.4, 1.05), q), mixv((-.42, 1.5, .945), (0, .6, .86), q), mix(58, 50, q), nette=mix(1.12, 5.9, q), ouv=mix(2.2, 5.6, q))
    return anim


# ===== 2. MATIÈRE : trois gros plans, une lumière glisse =====
def macro(p0, p1, v0, v1, foc, balai, n=22, feux=70, phares=0, allume=None):
    def fait():
        studio(.10); C = Conduite(Route(), 0, 0, feux=feux, phares=0, tremble=0, voie=0); K = Cam(.3); l = aire((0, 0, 3), (0, 0, .5), *balai['t'], balai['e'], balai.get('c', (.80, .88, 1))); l2 = aire(balai.get('p2', (4, 0, 1.2)), (0, 0, .6), .25, 6, balai.get('e2', 40), (1, .82, .66)); fp = C.f['phares'].inputs[1]
        def anim(f):
            t = f / (n - 1); l.location = mixv(balai['a'], balai['b'], t); l.rotation_euler = (Vector(balai['v']) - l.location).to_track_quat('-Z', 'Y').to_euler(); l.keyframe_insert('location', frame=f); l.keyframe_insert('rotation_euler', frame=f)
            if allume: fp.default_value = phares * lisse(f, *allume); fp.keyframe_insert('default_value', frame=f)
            suit(C, K, f, mixv(p0, p1, t), mixv(v0, v1, t), foc, ouv=2.8)
        return anim
    return fait


# ===== 3. CÔTE : falaise, mer en feu, on suit par l'arrière =====
def mer(z, sombre=(.004, .010, .016)):
    m = Mat('mer'); c = m.coord(1); mp = m.n('Mapping'); m.L.new(m.g.outputs['Position'], mp.inputs[0]); mp.inputs['Scale'].default_value = (.05, .16, .1); h = m.math('ADD', m.math('MULTIPLY', m.bruit(mp.outputs[0], 1.0, 8), 1.0), m.math('MULTIPLY', m.bruit(c, .9, 4), .12))
    m.set(Base_Color=sombre, Roughness=.10, IOR=1.33, Normal=m.bosse(h, .75, 1.6)); bpy.ops.mesh.primitive_plane_add(size=9000); o = bpy.context.object; o.location.z = z; o.data.materials.append(m.m)


def cote():
    R = Route(26, 330, .9, 0); H = 'the_sky_is_on_fire'; s = -PI / 2 + .22; ciel(H, s, 1.15, .95, (1.05, .96, 1.0), 1.12); soleil(H, s, 2.2, (1, .50, .26), 1.5, 3.5); mer(-21)
    def haut(D, X, Y): n = fbm(X * .03, Y * .03, 6, 3); g = np.clip((-D - 6) / 40, 0, 1); dr = np.clip((D - 6.2) / 9, 0, 1); return np.where(D < 0, g ** .8 * 30 * (.55 + .9 * n) + (n - .4) * 2, -dr ** .75 * 24 * (.7 + .6 * n) + (n - .5) * 3 * dr)
    terrain(R, -520, 40, 170, haut, mat_sol('cliff_side', 'aerial_grass_rock', .10, .07, (.75, .68, .62), (.62, .60, .48), (.62, .84), .9)); bande('route', R, -520, 40, [(-4.7, -.02), (-4.2, 0), (0, .03), (4.2, 0), (4.7, -.02)], mat_route('asphalt_02', .55)); glissiere(R, -520, 40, 5.0, 1)
    f1, f2 = prise('coastal_cliff_02'), prise('mountainside')
    for i, y in enumerate(np.arange(20, -500, -30)): pose(f1, R.pt(y, -11.5 - 2 * rnd.random(), -1.0), R.cap(y) + PI / 2 + rnd.uniform(-.12, .12), (rnd.uniform(.9, 1.05), 1, rnd.uniform(.75, 1.25)))
    for y in np.arange(-10, -500, -46): pose(f2, R.pt(y, 9.2 + 3 * rnd.random(), -12.5), rnd.uniform(0, 6), rnd.uniform(.9, 1.3))
    C = Conduite(R, -8, 46, feux=70, phares=40); K = Cam(1.3)
    def anim(f):
        t = f / 89; a = lisse(t, 0, .55); q = lisse(t, .72, 1) ** 1.6
        p = mixv((1.9, 9.5, 2.6), (.75, 5.6, .92), a); v = mixv((.3, -3, .9), (.1, -1.0, .78), a); suit(C, K, f, mixv(p, (-.46, 1.98, .985), q), mixv(v, (-.43, 1.45, .958), q), mix(32, 40, q), roulis=mix(-2.5, 1.5, a))
    return anim


# ===== 4. DÉSERT : la caméra sort du feu et passe sur le côté =====
def desert():
    R = Route(9, 420, .3, 0); H = 'rogland_sunset'; s = -PI / 2 - .95; ciel(H, s, .85, .75, (1.12, .96, .80), 1.1); soleil(H, s, 6.5, (1, .62, .34), .9, 8)
    def haut(D, X, Y): n = fbm(X * .02, Y * .02, 6, 9); du = fbm(X * .05 + .3 * n, Y * .018, 4, 2, True); return (n - .42) * 5 * np.clip((np.abs(D) - 8) / 40, .12, 1) + du * 1.6 * np.clip((np.abs(D) - 7) / 25, 0, 1) + np.clip((np.abs(D) - 90) / 90, 0, 1) * 26 * n
    terrain(R, -560, 60, 240, haut, mat_sol('aerial_rocks_02', 'aerial_sand', .07, .06, (.95, .66, .46), (1.05, .74, .50), (.80, .95), .9)); bande('route', R, -560, 60, [(-4.8, -.05), (-4.2, 0), (0, .03), (4.2, 0), (4.8, -.05)], mat_route('asphalt_track', 0, (.62, .56, .52), (.82, .74, .58)))
    g = [prise('namaqualand_cliff_02'), prise('namaqualand_cliff_01')]; b = prise('namaqualand_boulder_05')
    for i in range(15): c = -1 if i % 3 else 1; y = 20 - i * 40 + rnd.uniform(-8, 8); e = rnd.uniform(2.6, 5.2); pose(g[i % 2], (float(R.x(y)) + c * rnd.uniform(48, 120), y, -2), rnd.uniform(-.5, .5) + (0 if c < 0 else PI), e)
    for i in range(420): y = rnd.uniform(-540, 40); c = rnd.choice((-1, 1)); d = 7 + 40 * rnd.random() ** 2.2; pose(b, R.pt(y, c * d, -.12), rnd.uniform(0, 6), rnd.uniform(.4, 1.9) * (1 + d / 40))
    roc = pose(g[1], R.pt(-164, -9.6, -1.2), PI / 2 + .2, 1.25)
    C = Conduite(R, 6, 52, feux=60, phares=26); K = Cam(1.5)
    def anim(f):
        t = f / 81; q = 1 - (1 - lisse(t, 0, .34)) ** 1.5; a = lisse(t, .25, 1)
        p = mixv((-.46, 1.98, .985), (-4.6, 2.6, .62), q); p = mixv(p, (-4.9, -3.9, .55), a); v = mixv((-.43, 1.45, .958), (0, .2, .62), q); v = mixv(v, (0, -.6, .60), a); suit(C, K, f, p, v, mix(40, 30, q), roulis=mix(0, 2.5, a))
    return anim


# ===== 5. TUNNEL : arches de lumière, puis blanc =====
def tunnel():
    R = Route(0); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 9
    m = Mat('beton'); u = m.n('SeparateXYZ'); m.L.new(m.uv.outputs[0], u.inputs[0]); joint = m.math('LESS_THAN', m.math('FRACT', m.math('DIVIDE', u.outputs[1], 4)), .012); c = m.mel(joint, m.mel(1, m.img('clean_asphalt', 'col', m.coord(.18), True), (.34, .35, .38), 'MULTIPLY'), (.01, .01, .01)); m.set(Base_Color=c, Roughness=.34, Specular_IOR_Level=.6)
    arc = [(-6.2, 0), (-6.2, 1.0)] + [(-6.2 * math.cos(a), 1.6 + 4.6 * math.sin(a)) for a in np.linspace(0, PI, 22)] + [(6.2, 1.0), (6.2, 0)]; Y0, Y1 = -330, 60; bande('voute', R, Y0, Y1, arc, m.m, 4); bande('route', R, Y0, Y1, [(-6.2, 0), (0, .02), (6.2, 0)], mat_route('clean_asphalt', .95, (.34, .34, .36)))
    e = emi('arche', (1, .93, .84), 26); pr = [(-6.12 * math.cos(a), 1.6 + 4.52 * math.sin(a)) for a in np.linspace(.0, PI, 26)]
    base_ = None
    for y in np.arange(Y0 + 4, Y1, 9):
        if base_ is None:
            P = [(x, dy, z) for x, z in pr for dy in (-.09, .09)]; F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(pr) - 1)]; base_ = maille('arche', P, F, None, e); base_.location.y = y
        else: o = lien(bpy.data.objects.new('arche', base_.data)); o.location.y = y
    bande('filet', R, Y0, Y1, [(-6.15, .32), (-6.13, .36)], emi('filet', (1, .05, .02), 14), 4); bande('filet2', R, Y0, Y1, [(6.13, .36), (6.15, .32)], emi('filet3', (1, .05, .02), 14), 4)
    C = Conduite(R, 40, 56, feux=60, phares=40, voie=-1.2); K = Cam(1.6)
    def anim(f):
        t = f / 63; a = lisse(t, .0, .8); z = lisse(t, .55, 1)
        ang = mix(rad(200), rad(372), a); d = mix(5.6, 5.0, a); suit(C, K, f, (d * .72 * math.sin(ang), d * math.cos(ang) * 1.05, mix(.55, 1.15, a)), (0, mix(-.4, .2, a), mix(.60, .75, a)), 27, roulis=mix(5, -4, a))
    return anim


# ===== 6. NEIGE : vue du ciel au lever du soleil =====
def neige():
    R = Route(30, 250, .4, .0); H = 'stierberg_sunrise'; s = -PI / 2 + .75; ciel(H, s, .9, .8, (.96, .98, 1.08), 1.05); soleil(H, s, 5.0, (1, .70, .46), .8, 9)
    def haut(D, X, Y):
        n = fbm(X * .012, Y * .012, 7, 21, True); p = fbm(X * .05, Y * .05, 5, 4); g = np.clip((-D - 7) / 90, 0, 1); dr = np.clip((D - 8) / 70, 0, 1)
        return np.where(D < 0, g ** .85 * 85 * (.45 + .8 * n) + p * 2.2 * np.clip(-D / 14, 0, 1), -dr * 42 * (.6 + .7 * n) + (p - .3) * 2.4) + np.clip((D - 120) / 110, 0, 1) * 130 * n
    terrain(R, -640, 90, 330, haut, mat_sol('rock_face', 'snow_field_aerial', .06, .05, (.42, .42, .46), (.92, .95, 1.0), (.60, .78), 1.0), 1.6, 190); bande('route', R, -640, 90, [(-4.8, .02), (-4.2, 0), (0, .03), (4.2, 0), (4.8, .02)], mat_route('asphalt_snow', .25, (.40, .41, .45), (.8, .8, .8), 1))
    ar = prise('fir_tree_01', 2); neige_sur(ar)
    for i in range(620):
        y = rnd.uniform(-620, 70); c = -1 if rnd.random() < .6 else 1; d = c * (9.5 + 95 * rnd.random() ** 1.5); X = float(R.x(y)) + d; z = float(haut(np.array([d]), np.array([X]), np.array([y]))[0]) - .5
        if fbm(np.array([X * .025]), np.array([y * .025]), 3, 8)[0] > .42: o = pose(ar, (X, y, z), rnd.uniform(0, 6), rnd.uniform(.45, .85))
    C = Conduite(R, 0, 44, feux=90, phares=60); K = Cam(1.0)
    def anim(f):
        t = f / 77; a = lisse(t, 0, 1); q = lisse(t, .84, 1)
        suit(C, K, f, mixv((9, 21, 19), (-3.5, 11.5, 7.5), a), mixv(mixv((-1, -16, 0), (0, -5, .2), a), (0, 9, -2), q), mix(30, 34, a), roulis=mix(-7, 4, a))
    return anim


def neige_sur(o):
    for m in o.data.materials:
        N, L = m.node_tree.nodes, m.node_tree.links; b = [n for n in N if n.type == 'BSDF_PRINCIPLED'][0]; i = b.inputs['Base Color']; g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(g.outputs['Normal'], s.inputs[0]); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value = .15, .75; ab = N.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L.new(s.outputs[2], ab.inputs[0]); L.new(ab.outputs[0], r.inputs[0])
        x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L.new(r.outputs[0], x.inputs[0]); x.inputs[7].default_value = (.85, .88, .95, 1)
        if i.links: L.new(i.links[0].from_socket, x.inputs[6])
        L.new(x.outputs[2], i)


# ===== 7. NUIT : route mouillée, elle part, les feux s'étirent =====
def nuit():
    R = Route(0); H = 'qwantani_moonrise_puresky'; s = -PI / 2 + .35; ciel(H, s, .030, .035, (.62, .80, 1.25), 1.2)
    def haut(D, X, Y): n = fbm(X * .02, Y * .02, 6, 31, True); return np.clip((np.abs(D) - 9) / 60, 0, 1) * 34 * n + (n - .4) * 1.5
    terrain(R, -700, 40, 260, haut, mat_sol('rock_face', 'aerial_grass_rock', .06, .06, (.30, .32, .36), (.26, .30, .30), (.6, .85), .9)); bande('route', R, -700, 40, [(-5.2, -.02), (-4.2, 0), (0, .03), (4.2, 0), (5.2, -.02)], mat_route('asphalt_02', 1.0, (.36, .37, .40))); glissiere(R, -700, 40, 5.2, 1); glissiere(R, -700, 40, -5.2, -1)
    ar = prise('fir_tree_01', 2)
    for i in range(260): y = rnd.uniform(-640, 10); c = rnd.choice((-1, 1)); d = c * (9 + 40 * rnd.random() ** 1.6); pose(ar, (d, y, float(haut(np.array([d]), np.array([d]), np.array([y]))[0]) - .4), rnd.uniform(0, 6), rnd.uniform(.5, .95))
    C = Conduite(R, 0, 6, feux=85, phares=160, voie=0, acc=44, tremble=.6); K = Cam(.7); ph = []
    for x in (-.62, .62):
        l = bpy.data.lights.new('phare', 'SPOT'); l.energy = 9000; l.spot_size = rad(38); l.spot_blend = .6; l.shadow_soft_size = .06; l.color = (.85, .92, 1); o = lien(bpy.data.objects.new('phare', l)); o.parent = C.a; o.location = (x, -2.55, .62); o.rotation_euler = (rad(84), 0, PI)
    tr = []
    for x in (-1, 1):  # traînées : rubans aplatis qui restent derrière les feux
        for k, (dx, dz, ep) in enumerate(((.30, .0, .026), (.52, .012, .018), (.42, -.018, .010))):
            c = bpy.data.curves.new('trainee', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = ep; s_ = c.splines.new('POLY'); s_.points.add(1); o = lien(bpy.data.objects.new('trainee', c)); c.materials.append(MT[k]) if k < len(MT) else c.materials.append(MT.append(emi(f'tr{k}', (1, .014, .006), (30, 22, 40)[k])) or MT[-1]); tr.append((c, x * dx, dz))
    def anim(f):
        t = f / 83; y = C.y(f) + 1.62; deb = max(y, 4.6) if False else 4.4; k = lisse(f, 16, 30)
        suit_fixe(C, K, f, mixv((0, 5.9, .62), (0, 5.2, 1.02), lisse(t, .1, .9)), (0, C.y(f) + lisse(t, .1, .6) * -8, mix(.80, .55, lisse(t, 0, .5))), mix(36, 42, lisse(t, .2, 1)))
        for c, x, dz in tr:
            p = c.splines[0].points; p[0].co = (x, y, .955 + dz, 1); p[1].co = (x, mix(y + .01, 7.5, k), .955 + dz, 1); p[0].keyframe_insert('co', frame=f); p[1].keyframe_insert('co', frame=f)
    return anim


MT = []
def suit_fixe(C, K, f, p, v, foc, **k): C.pose(f); K.pose(f, p, v, foc, **k)


# ===== 8. FINAL : trois quarts arrière en studio, puis les feux s'éteignent =====
def final():
    studio(.09); C = Conduite(Route(), 0, 0, tremble=0, voie=0); K = Cam(.3); fx = C.f['feux'].inputs[1]; C.f['phares'].inputs[1].default_value = 0
    d1 = aire((0, .6, 4.2), (0, .6, .6), .7, 6, 0, (.74, .86, 1)); d2 = aire((-4.6, 1.8, 1.9), (0, .8, .6), .4, 5, 0, (.70, .84, 1)); d3 = aire((4.8, 3.2, 1.2), (0, 1, .6), .3, 3, 0, (1, .72, .50))
    def anim(f):
        k = lisse(f, 0, 26); z = 1 - lisse(f, 92, 100); z = z * (.35 if f in (93, 94) else 1); fx.default_value = 75 * z; fx.keyframe_insert('default_value', frame=f)
        for d, e in ((d1, 230), (d2, 95), (d3, 40)): d.data.energy = e * k * (1 - lisse(f, 84, 98)); d.data.keyframe_insert('energy', frame=f)
        t = f / 107; suit(C, K, f, mixv((-2.7, 7.6, 1.05), (-3.3, 8.2, 1.15), t), (0, .2, mix(1.22, 1.26, t)), 50)
    return anim


PLANS = dict(
    allumage=dict(fait=allumage, n=62, spp=2.5), final=dict(fait=final, n=108, spp=2.5),
    toit=dict(fait=macro((-2.4, 2.9, 1.75), (-2.0, 2.5, 1.62), (0, .3, .95), (0, -.1, .98), 50, dict(t=(.35, 5), e=260, a=(-2.2, .5, 2.8), b=(2.4, .3, 2.8), v=(0, .3, .8))), n=22, spp=3),
    roue=dict(fait=macro((-2.9, 2.2, .52), (-2.7, 1.75, .50), (-1.0, 1.32, .42), (-1.0, 1.28, .42), 62, dict(t=(.3, 3), e=170, a=(-3.6, -1.6, 2.0), b=(-3.4, 3.6, 1.4), v=(-1, 1.3, .4), p2=(-4, 5, .8), e2=70)), n=22, spp=3),
    phare=dict(fait=macro((-1.75, -3.7, .95), (-1.45, -3.45, .86), (-.55, -2.15, .64), (-.5, -2.15, .65), 62, dict(t=(.3, 4), e=150, a=(-3.5, -1.5, 2.2), b=(1.5, -3.6, 2.4), v=(-.4, -1.8, .7), p2=(-4, -4, 1), e2=30), phares=70, allume=(7, 12)), n=22, spp=3),
    cote=dict(fait=cote, n=90), desert=dict(fait=desert, n=82), tunnel=dict(fait=tunnel, n=64), neige=dict(fait=neige, n=78), nuit=dict(fait=nuit, n=84, spp=1.3))
