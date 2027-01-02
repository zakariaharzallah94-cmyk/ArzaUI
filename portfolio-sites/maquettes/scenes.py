# Ouvertures 3D des maquettes : une petite scène par métier, rendue une fois, reprise pour toutes les entreprises du métier.
# blender -b --factory-startup -P scenes.py -- --scene volet|ardoise|tuile|zinc|parquet|ossature|etanche --images 0-48:1 --l 720 --ech 12 --sortie <dossier> [--masque 1]
exec(open('/home/user/ArzaUI/portfolio-sites/tools/atelier.py').read())
S = K['scene']; N_ = 48; sc.view_settings.exposure = dict(volet=1.0, parquet=1.0).get(S, .7); g = np.random.default_rng(5); POSES = []
def arrive(o, t0, dt, de, rot=(0, 0, 0)):   # o arrive à sa place : départ décalé de `de`, tourné de `rot`
    POSES.append((o, t0, dt, Vector(de), Vector(rot), o.location.copy(), Vector(o.rotation_euler)))
J = float(K['jusqua']) if K.get('jusqua') else None   # --jusqua t : les pièces parties avant t sont en place, les autres absentes
def poses(n):
    for o, t0, dt, de, rot, p, r in POSES:
        u = (n - t0) / dt if J is None else float(t0 <= J); o.hide_render = u <= 0
        if u <= 0: continue
        k = 1 - sortie(u); o.location = p + de * k; o.rotation_euler = r + rot * k
def parent(l, e):
    for o in l: o.parent = e
# ---------- matières ----------
def bois(nom, tex='oak_veneer_01', ech=1.6, **p): return matiere(nom, tex, ech, p.pop('bump', .25), .003, hasard=p.pop('hasard', .16), **p)
def zinc():
    Z = mat('zinc', (.5, .53, .56), .4, Metallic=1.); N, Lk, b = nl(Z); v = vadd(N, Lk, coord(N), alea(N)); w = bruit(N, Lk, vmul(N, Lk, v, (1, .6, 1)), 3.5, 7, .6, .8); w2 = bruit(N, Lk, vmul(N, Lk, v, (1, .2, 1)), 1.4, 3)
    Lk.new(rampe(N, Lk, w, [(.2, (.44, .465, .49)), (.8, (.53, .555, .58))]), b.inputs['Base Color']); Lk.new(plage(N, Lk, w, .2, .8, .40, .50), b.inputs['Roughness']); relief(N, Lk, b, w2, .22, .02); return Z
def ardoise_():
    AR = mat('ardoise', (.05, .06, .07), .5); N, Lk, b = nl(AR); al = alea(N); q = N.new('ShaderNodeCombineXYZ'); Lk.new(ma(N, Lk, 'MULTIPLY', al, 40.), q.inputs[0]); Lk.new(ma(N, Lk, 'MULTIPLY', al, 73.), q.inputs[1])
    v = vadd(N, Lk, vmul(N, Lk, coord(N), 2.2), q.outputs[0]); im = image_(N, Lk, v, ph('slate_floor_03', 'Displacement', '1k'), True); f1 = bruit(N, Lk, vmul(N, Lk, v, (2, .7, 1)), 3.2, 8, .65)
    c = rampe(N, Lk, ma(N, Lk, 'ADD', ma(N, Lk, 'MULTIPLY', f1, .5), ma(N, Lk, 'MULTIPLY', al, .5)), [(.22, (.026, .033, .046)), (.45, (.046, .058, .078)), (.65, (.074, .088, .112)), (.85, (.115, .124, .142))]); Lk.new(c, b.inputs['Base Color'])
    relief(N, Lk, b, im, .7, .010, relief(N, Lk, b, f1, .5, .012)); Lk.new(plage(N, Lk, f1, .3, .7, .34, .54), b.inputs['Roughness']); b.inputs['Coat Weight'].default_value = .18; b.inputs['Coat Roughness'].default_value = .25; return AR
def terre():
    T = mat('terre', (.5, .2, .1), .78); N, Lk, b = nl(T); al = alea(N); v = vadd(N, Lk, coord(N), vmul(N, Lk, al, 31.)); f1 = bruit(N, Lk, v, 9, 7, .62); f2 = bruit(N, Lk, v, 60, 4, .6)
    c = rampe(N, Lk, ma(N, Lk, 'ADD', ma(N, Lk, 'MULTIPLY', f1, .45), ma(N, Lk, 'MULTIPLY', al, .55)), [(.18, (.17, .050, .022)), (.42, (.33, .098, .036)), (.62, (.44, .150, .055)), (.85, (.52, .24, .11))]); Lk.new(c, b.inputs['Base Color'])
    relief(N, Lk, b, f2, .25, .002, relief(N, Lk, b, f1, .3, .006)); return T
PIN = bois('pin', 'white_maple_veneer', 1.3, val=.8, sat=1.3, teinte=(.98, .80, .56)); PIN.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .62
def brique(tx=1.1): return matiere('enduit', 'white_plaster_rough_01', tx, .6, .01, val=1.05, teinte=(1, .95, .87))
# ---------- les toits : un versant incliné, ciel au-dessus ----------
if S in ('ardoise', 'tuile', 'zinc'):
    PENTE = math.radians(44 if S != 'tuile' else 36); LG, HT = 5.4, 3.3; V_ = vide('versant'); V_.rotation_euler = (PENTE, 0, 0); F_ = []
    ec = boite('ecran', (LG, HT + .2, .004), mat('ecran', (.055, .065, .075), .7), 0, pos=(0, HT / 2, -.052)); F_.append(ec)
    for x in np.arange(-LG / 2 + .2, LG / 2, .6): F_.append(boite('contre', (.06, HT, .024), PIN, .002, pos=(x, HT / 2, -.038)))
    if S == 'zinc':
        for y in np.arange(.05, HT, .15): F_.append(boite('volige', (LG, .138, .022), PIN, .003, pos=(0, y, -.014)))
    else:
        for y in np.arange(.04, HT, .165 if S == 'ardoise' else .36): F_.append(boite('liteau', (LG, .042, .028), PIN, .002, pos=(0, y, -.012)))
    OB = []
    if S == 'ardoise':
        AR = ardoise_(); CL = mat('clive', (.14, .155, .18), .62); PU, LA, H = .165, .225, .42
        def piece(gr):
            pts = []
            for (ax, ay), (bx, by) in (((0, 0), (LA - .004, 0)), ((LA - .004, 0), (LA - .004, H)), ((LA - .004, H), (0, H)), ((0, H), (0, 0))):
                n = max(3, int(math.hypot(bx - ax, by - ay) / .014)); t = np.arange(n) / n; e = gr.normal(0, .0009, n); nx, ny = -(by - ay), bx - ax; l = math.hypot(nx, ny)
                for _ in range(gr.poisson(l * 4)): e += gr.uniform(.0015, .004) * np.exp(-((t - gr.uniform(.05, .95)) / gr.uniform(.01, .03) * l) ** 2)
                pts.append(np.stack([ax + (bx - ax) * t + nx / l * e, ay + (by - ay) * t + ny / l * e], -1))
            B = np.concatenate(pts) - [LA / 2, 0]; n = len(B); d = np.roll(B, -1, 0) - np.roll(B, 1, 0); nn = np.stack([-d[:, 1], d[:, 0]], -1); nn /= np.linalg.norm(nn, axis=1)[:, None]; I_ = B + nn * gr.uniform(.003, .007, (n, 1))
            V = np.concatenate([np.c_[B, np.zeros(n)], np.c_[B, np.full(n, .005)], np.c_[I_, np.full(n, .010)]]); me = bpy.data.meshes.new('a'); bm = bmesh.new(); vs = [bm.verts.new(p) for p in V]
            for j in (0, 1):
                for i in range(n): bm.faces.new([vs[j * n + i], vs[j * n + (i + 1) % n], vs[(j + 1) * n + (i + 1) % n], vs[(j + 1) * n + i]]).material_index = 1
            bm.faces.new([vs[2 * n + i] for i in range(n)]); bm.to_mesh(me); bm.free(); me.materials.append(AR); me.materials.append(CL); return me
        M_ = [piece(g) for _ in range(18)]; R_ = int((HT - .02) / PU); C_ = int(LG / LA) + 2
        for r_ in range(R_):
            for c_ in range(C_):
                o = bpy.data.objects.new('a', M_[g.integers(18)]); sc.collection.objects.link(o); o.location = ((c_ - C_ / 2) * LA + (r_ % 2) * LA / 2, r_ * PU + g.normal(0, .0015), .012); o.rotation_euler = (-.052, g.normal(0, .004), g.normal(0, .003)); o.parent = V_
                if r_ > 1: arrive(o, 1 + (r_ - 2) / (R_ - 2) * 34 + (c_ / C_ if r_ % 2 else 1 - c_ / C_) * 5 + g.uniform(0, 1.5), 8, (g.normal(0, .05), .22, .75), (g.normal(-.5, .3), g.normal(0, .4), g.normal(0, .25)))
    if S == 'tuile':
        TE = terre(); LA, H, PU = .30, .43, .36; x = np.linspace(0, 1, 34); z = np.where(x < .62, .062 * np.sin(x / .62 * PI) ** .85, -.012 * np.sin((x - .62) / .38 * PI)); prof = np.stack([x * (LA + .035), z], -1)
        P0 = np.array([[p[0], y, p[1] + .004] for y in np.linspace(0, H, 8) for p in prof]); F0 = grille(8, 34, False); M_ = []
        for k in range(6):
            o = objet('t', P0 + g.normal(0, .0006, P0.shape), F0, TE); o.modifiers.new('s', 'SOLIDIFY').thickness = .014; b_ = o.modifiers.new('b', 'BEVEL'); b_.width = .004; b_.segments = 2; b_.limit_method = 'ANGLE'; bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); M_.append(me); bpy.data.objects.remove(o)
        R_ = int(HT / PU) + 1; C_ = int(LG / LA) + 2
        for r_ in range(R_):
            for c_ in range(C_):
                o = bpy.data.objects.new('t', M_[g.integers(6)]); sc.collection.objects.link(o); o.location = ((c_ - C_ / 2) * LA, r_ * PU + g.normal(0, .002), .020); o.rotation_euler = (-.052, g.normal(0, .004), g.normal(0, .004)); o.parent = V_
                if r_ > 0: arrive(o, 1 + (r_ - 1) / (R_ - 1) * 33 + (c_ / C_ if r_ % 2 else 1 - c_ / C_) * 7, 9, (g.normal(0, .05), .25, .85), (g.normal(-.5, .3), g.normal(0, .35), g.normal(0, .2)))
    if S == 'zinc':
        Z = zinc(); LA = .54; C_ = int(LG / LA) + 2
        for c_ in range(C_):
            e = vide('bac'); e.parent = V_; e.location = ((c_ - C_ / 2) * LA, 0, 0); xs = [(0, .034), (.003, .034), (.006, .002), (LA / 2, .001), (LA - .006, .002), (LA - .003, .036), (LA + .006, .036), (LA + .006, .024)]
            ys = np.linspace(-.02, HT, 14); V = [[x_, y, z_ + (g.normal(0, .0012) if .01 < x_ < LA - .01 else 0)] for y in ys for x_, z_ in xs]; o = objet('bac', V, grille(14, len(xs), False), Z, lisse=False); o.modifiers.new('s', 'SOLIDIFY').thickness = .002; o.parent = e; POSES.append((e, 2 + abs(c_ - C_ / 2 + .5) * 6.2, 15, Vector((0, 3.6, .25)), Vector((0, 0, 0)), e.location.copy(), Vector((0, 0, 0))))
            e['enf'] = 1
    # faîtage, châssis de toit, souche de cheminée
    Zf = zinc(); pf = [(-.10, -.02), (-.09, .0), (-.055, .03), (0, .046), (.055, .03), (.09, 0), (.10, -.02)]; pf = pf if S != 'tuile' else [(math.cos(t) * -.12, math.sin(t) * .085) for t in np.linspace(.0, PI, 16)]
    V = np.array([[(x_, p[0], p[1]) for p in pf] for x_ in np.linspace(-LG / 2, LG / 2, 2)]).reshape(-1, 3); f = objet('faitage', V, grille(2, len(pf), False), Zf if S != 'tuile' else terre()); f.modifiers.new('s', 'SOLIDIFY').thickness = .004; f.location = (0, HT + .02, .055); F_.append(f)
    def chassis(x, y, w, h, dz=0):   # fenêtre de toit : capot, ouvrant, vitre
        GR = mat('capot', (.085, .09, .098), .36, Metallic=.6); VI = mat('vitre', (.01, .014, .018), .03, Specular_IOR_Level=.9); R = []
        for (w_, h_, px, py, z_) in ((w + .16, .10, 0, h / 2 + .03, .065), (w + .16, .09, 0, -h / 2 - .02, .05), (.09, h + .06, -w / 2 - .03, 0, .06), (.09, h + .06, w / 2 + .03, 0, .06)): R.append(boite('capot', (w_, h_, .07), GR, .012, 3, pos=(x + px, y + py, z_ + dz)))
        R.append(boite('vitre', (w, h, .02), VI, .002, pos=(x, y, .072 + dz))); return R
    if S != 'zinc': F_ += chassis(-.30, 1.50, .56, .80, .055 if S == 'tuile' else 0)
    if S == 'zinc':
        EN = brique(.8); TC = terre(); s_ = boite('souche', (1.5, .55, 1.3), EN, .02, 3); s_.location = (1.52, HT * math.cos(PENTE) + .42, HT * math.sin(PENTE) + .30); q = boite('couronne', (1.62, .67, .09), EN, .02, 3); q.location = s_.location + Vector((0, 0, .68))
        for i in range(4): V, F = tour([(.001, 0), (.085, 0), (.075, .30), (.082, .31), (.088, .34), (.080, .36), (.062, .36), (.060, .05)], 40); o = objet('mitron', V, F, TC); o.location = s_.location + Vector((-.52 + i * .345, g.normal(0, .01), .72)); o.scale = (1, 1, g.uniform(.85, 1.25))
    else:
        BR = brique(); s_ = boite('souche', (.62, .46, 1.35), BR, .015, 3); yc = HT - .30; s_.location = (1.02, yc * math.cos(PENTE), yc * math.sin(PENTE) + .42); q = boite('couronne', (.74, .58, .08), brique(), .015, 3); q.location = s_.location + Vector((0, 0, .70))
        V, F = tour([(.001, 0), (.10, 0), (.085, .26), (.10, .30), (.095, .32), (.07, .32), (.068, .05)], 40); o = objet('mitron', V, F, terre()); o.location = s_.location + Vector((0, 0, .73)); F_.append(boite('solin', (.78, .62, .05), Zf, .01, 2, pos=(1.02, yc - .02, .045)))
    parent(F_, V_); gt = tour([(.06, 0), (.06, LG)], 24)
    V = np.array([[(x_, -.085 + .075 * math.cos(t), .0 + .075 * math.sin(t)) for t in np.linspace(PI, 2 * PI, 16)] for x_ in (-LG / 2, LG / 2)]).reshape(-1, 3); gg = objet('gouttiere', V, grille(2, 16, False), Zf); gg.modifiers.new('s', 'SOLIDIFY').thickness = .004; gg.location = (0, 0, -.02)
    monde(f=.85, hdr=hdri('kloofendal_43d_clear_puresky'), rot=2.3 if S != 'tuile' else 2.2); soleil((-.62, -.42, .52), 3.4 if S != 'zinc' else 2.8, (1, .88, .70), .008)
    Yh, Zh = HT * math.cos(PENTE), HT * math.sin(PENTE); cam = camera([(0, (-.75, -3.9, 1.95), (.10, Yh * .55, Zh * .96), 27), (N_, (-.45, -4.05, 1.80), (.10, Yh * .55, Zh * .98), 27)])
# ---------- le parquet : point de Hongrie posé lame par lame, soleil par la fenêtre ----------
if S == 'parquet':
    OA = bois('chene', 'oak_veneer_01', 1.5, val=.98, sat=1.1, teinte=(1, .84, .64), hasard=.22, ru=(.32, .55)); CH = mat('chape', (.42, .41, .39), .9); N, Lk, b = nl(CH); f1 = bruit(N, Lk, coord(N), 3, 8, .6); Lk.new(rampe(N, Lk, f1, [(.3, (.33, .32, .30)), (.7, (.50, .49, .47))]), b.inputs['Base Color'])
    PL = mat('platre', (.80, .765, .70), .8); N, Lk, b = nl(PL); w = bruit(N, Lk, coord(N), 1.1, 5, .5); Lk.new(rampe(N, Lk, w, [(.3, (.74, .715, .665)), (.7, (.82, .80, .75))]), b.inputs['Base Color']); relief(N, Lk, b, bruit(N, Lk, coord(N), 30, 5, .6), .2, .004); BL = mat('plinthe', (.86, .84, .80), .4)
    s_ = boite('chape', (8, 8, .02), CH, 0, pos=(0, 0, -.03)); w_ = boite('mur', (8, .1, 4), PL, 0, pos=(0, 2.9, 2)); q = boite('plinthe', (8, .018, .16), BL, .004, 3, pos=(0, 2.842, .08)); mg = boite('murg', (.1, 9, 4), PL, 0, pos=(-3.0, 0, 2))
    LW, r6 = .098, 6; LL = LW * r6; q2 = 1 / math.sqrt(2); oy = 2.95
    for a_ in range(-60, 61):
        for b_ in range(-60, 61):
            m_ = (a_ - b_) % (2 * r6)
            if m_ not in (0, 2 * r6 - 1): continue
            u, v = (a_ + r6 / 2, b_ + .5) if m_ == 0 else (a_ + .5, b_ + r6 / 2); x, y = (u - v) * q2 * LW, (u + v) * q2 * LW
            if abs(x) > 2.7 or y > oy + .3 or y < -2.6: continue
            o = boite('lame', (LL - .0012, LW - .0012, .016), OA, .0012, 1); o.location = (x, y, g.normal(0, .0002)); o.rotation_euler = (g.normal(0, .0015), 0, PI / 4 + (0 if m_ == 0 else PI / 2)); t0 = (oy - y) / 5.5 * 36 + x * 1.3 - 5
            if t0 > -2: arrive(o, max(t0, .5) + g.uniform(0, 1), 9, (g.normal(0, .05), -.25, .55), (g.normal(0, .3), g.normal(0, .3), g.normal(0, .25)))
    def charge(nom, p, rz, h, t0, dt, de, D='/home/user/pub3d/chantier/ph'):   # modèle Poly Haven (CC0) posé au sol, à la hauteur voulue
        bpy.ops.import_scene.gltf(filepath=f'{D}/{nom}/{nom}.gltf'); l = [o for o in bpy.context.selected_objects if o.type == 'MESH']; bpy.context.view_layer.update(); bb = np.array([o.matrix_world @ Vector(c) for o in l for c in o.bound_box]); e = h / (bb[:, 2].max() - bb[:, 2].min()); v = vide(nom)
        for o in l: w = o.matrix_world.copy(); o.parent = v; o.matrix_world = Matrix.Scale(e, 4) @ Matrix.Translation(-Vector((bb[:, 0].mean(), bb[:, 1].mean(), bb[:, 2].min()))) @ w
        v.location = p; v.rotation_mode = 'XYZ'; v.rotation_euler = (0, 0, rz); v['enf'] = 1; arrive(v, t0, dt, de, (0, 0, .5))
    charge('painted_wooden_stool', (.70, .95, .009), .5, .46, 27, 13, (0, 0, 1.5))
    MB = bois('meuble', 'oak_veneer_01', .9, val=.9, sat=1.05, teinte=(1, .82, .62), ru=(.35, .55)); cf = vide('buffet', (.72, 2.60, .009)); cf['enf'] = 1; l_, h_, p_ = 1.5, .46, .42
    for d_, q_ in (((l_, p_, .024), (0, 0, .14)), ((l_, p_, .024), (0, 0, .14 + h_)), ((.024, p_, h_), (-l_ / 2 + .012, 0, .14 + h_ / 2)), ((.024, p_, h_), (l_ / 2 - .012, 0, .14 + h_ / 2)), ((l_ - .05, .012, h_), (0, p_ / 2 - .01, .14 + h_ / 2))): o = boite('bu', d_, MB, .002, 2, pos=q_); o.parent = cf
    for k_ in range(3): o = boite('porteb', ((l_ - .066) / 3, .02, h_ - .034), MB, .002, 2, pos=((k_ - 1) * (l_ - .054) / 3, -p_ / 2 + .012, .14 + h_ / 2)); o.parent = cf
    for x_ in (-.62, .62):
        for y_ in (-.14, .14): o = cyl('pied', .014, .14, mat('pied', (.03, .03, .032), .4), 16, pos=(x_, y_, .07)); o.parent = cf
    arrive(cf, 16, 13, (0, -.1, 1.9)); charge('potted_plant_04', (.34, 2.58, .635), .6, .34, 29, 12, (0, 0, .9), '/home/user/pub3d/modeles')
    for z_, h_ in ((.35, .7), (3.3, 1.5)): boite('ext', (.05, 9, h_), PL, 0, pos=(3.4, 0, z_))
    for y0 in np.arange(-3.3, 3.6, 2.2): boite('ext', (.05, .7, 4), PL, 0, pos=(3.4, y0, 2)); boite('men', (.05, .06, 4), PL, 0, pos=(3.4, y0 + 1.1, 2))
    for z_ in (1.3, 1.95): boite('trav', (.05, 9, .05), PL, 0, pos=(3.4, 0, z_))
    monde((1, .97, .93), .55); aire((1.5, -4, 3.2), (0, 1, .5), 4, 3, 90, (1, .97, .92), False); soleil((.80, -.30, .44), 6.5, (1, .86, .66), .006); cam = camera([(0, (-.35, -2.9, 1.62), (-.05, .9, .62), 27), (N_, (-.15, -2.75, 1.58), (0, .9, .64), 27)])
# ---------- l'ossature : la maison se monte pièce par pièce ----------
if S == 'ossature':
    EP = bois('epicea', 'white_maple_veneer', .9, val=.95, sat=1.35, teinte=(1, .80, .52), hasard=.12); EP.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .6; BE = matiere('beton', 'concrete_floor_02', .6, .3, .004, val=1.1); HB = matiere('pre', 'leafy_grass', .9, .6, .05, res='1k', val=.42, teinte=(.70, .95, .40)); PA = matiere('osb', 'wood_table_001', .7, .3, .004, val=1.15, sat=1.1, teinte=(1, .82, .55))
    LX, LY, HZ, FA = 4.2, 6.0, 2.6, 2.1; s_ = boite('dalle', (LX + .35, LY + .35, .22), BE, .01, 2, pos=(0, 0, -.11)); bpy.ops.mesh.primitive_plane_add(size=160, location=(0, 0, -.20)); bpy.context.object.data.materials.append(HB); bpy.context.object.is_shadow_catcher = True; sc.render.film_transparent = True; r.image_settings.color_mode = 'RGBA'   # le pré et les arbres sont une photo, posée par prep.py
    def barre(a, b, s1=.10, s2=.10, t0=0, dt=9, de=(0, 0, 2.2), rot=(0, 0, 0), m=EP):
        a, b = Vector(a), Vector(b); d = b - a; o = boite('b', (s1, s2, d.length), m, .004, 2); o.location = (a + b) / 2; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler() if abs(d.normalized().z) < .999 else (0, 0, 0); arrive(o, t0, dt, de, rot); return o
    for y in (-LY / 2 + .05, LY / 2 - .05): barre((-LX / 2, y, .04), (LX / 2, y, .04), .10, .08, .2)
    for x in (-LX / 2 + .05, LX / 2 - .05): barre((x, -LY / 2, .04), (x, LY / 2, .04), .08, .10, .2)
    for i, y in enumerate(np.linspace(-LY / 2 + .05, LY / 2 - .05, 11)):
        for x in (-LX / 2 + .05, LX / 2 - .05): barre((x, y, .08), (x, y, HZ), .12, .07, 2 + i * .8, 8, (0, 0, 1.6))
    for i, x in enumerate(np.linspace(-LX / 2 + .05, LX / 2 - .05, 8)):
        for y in (-LY / 2 + .05, LY / 2 - .05):
            if y < 0 and i in (3, 4): continue
            barre((x, y, .08), (x, y, HZ), .07, .12, 4 + i * .7, 8, (0, 0, 1.6))
    barre((-.75, -LY / 2 + .05, 2.15), (.75, -LY / 2 + .05, 2.15), .12, .18, 12)
    for y in (-LY / 2 + .05, LY / 2 - .05): barre((-LX / 2 - .05, y, HZ + .07), (LX / 2 + .05, y, HZ + .07), .12, .16, 14)
    for x in (-LX / 2 + .05, LX / 2 - .05): barre((x, -LY / 2 - .05, HZ + .07), (x, LY / 2 + .05, HZ + .07), .16, .12, 15)
    Y_ = np.linspace(-LY / 2 + .05, LY / 2 - .05, 7); z0 = HZ + .16
    for i, y in enumerate(Y_):
        t = 18 + i * 2.1; k = dict(dt=10, de=(0, 0, 2.6))
        for s in (-1, 1): barre((s * (LX / 2 + .42), y, z0 - .42 * FA / (LX / 2)), (0, y, z0 + FA), .08, .18, t, **k)
        barre((-LX / 2, y, z0 + .05), (LX / 2, y, z0 + .05), .08, .16, t, **k); barre((0, y, z0 + .1), (0, y, z0 + FA - .05), .10, .10, t, **k)
        for s in (-1, 1): barre((s * .03, y, z0 + .25), (s * LX / 4, y, z0 + FA / 2), .07, .10, t, **k)
    barre((0, -LY / 2 - .35, z0 + FA + .02), (0, LY / 2 + .35, z0 + FA + .02), .10, .20, 32)
    pe = math.atan2(FA, LX / 2); lr = math.hypot(FA, LX / 2) + .5
    for s in (-1, 1):
        for j in range(4):
            u = (j + .7) / 4.2; barre((s * (LX / 2 + .35) * (1 - u), -LY / 2 - .35, z0 + FA * u - .35 * FA / (LX / 2) * (1 - u) + .17), (s * (LX / 2 + .35) * (1 - u), LY / 2 + .35, z0 + FA * u - .35 * FA / (LX / 2) * (1 - u) + .17), .07, .07, 33 + j * 1.5, 9)
    monde(f=.9, hdr=hdri('kloofendal_43d_clear_puresky'), rot=2.2); soleil((-.60, -.55, .55), 3.6, (1, .88, .72), .008); cam = camera([(0, (-7.4, -11.0, 1.5), (.35, 0, 3.9), 21.5), (N_, (-6.4, -11.7, 1.45), (.35, 0, 3.9), 21.5)])
# ---------- la toiture-terrasse : les couches, l'une sur l'autre, en escalier ----------
if S == 'etanche':
    BE = matiere('beton', 'concrete_wall_004', .5, .4, .006, val=1.0); PV = mat('parevapeur', (.018, .02, .024), .32); IS = mat('isolant', (.72, .58, .34), .85); N, Lk, b = nl(IS); relief(N, Lk, b, bruit(N, Lk, coord(N), 160, 4), .5, .002); GR = mat('membrane', (.11, .125, .14), .88); N, Lk, b = nl(GR); w = bruit(N, Lk, coord(N), 420, 2); Lk.new(rampe(N, Lk, w, [(.35, (.06, .07, .082)), (.65, (.20, .22, .24))]), b.inputs['Base Color']); relief(N, Lk, b, w, .8, .003); DA = mat('dalle', (.5, .48, .45), .75); N, Lk, b = nl(DA); w = bruit(N, Lk, vadd(N, Lk, coord(N), alea(N)), 7, 7, .6); Lk.new(rampe(N, Lk, ma(N, Lk, 'ADD', ma(N, Lk, 'MULTIPLY', w, .6), ma(N, Lk, 'MULTIPLY', alea(N), .4)), [(.25, (.36, .345, .32)), (.75, (.56, .54, .505))]), b.inputs['Base Color']); AL = mat('alu', (.7, .71, .73), .3, Metallic=1.)
    W_, D_ = 3.0, 4.6; s_ = boite('dalleb', (W_, D_, .30), BE, .01, 2, pos=(0, 0, -.15)); boite('facade', (W_ - .1, D_ - .1, 7), mat('facade', (.72, .69, .63), .85), .01, 2, pos=(0, 0, -3.75)); sc.render.film_transparent = True; r.image_settings.color_mode = 'RGBA'; y0 = -D_ / 2
    def bande(nom, m, z, ep, recul, larg, n, t0, lo=None, jeu=.004):
        for i in range(n):
            l = W_ / n if lo is None else lo; L_ = D_ - recul
            o = boite(nom, (l - jeu, L_, ep), m, min(.006, ep * .3), 2); o.location = (-W_ / 2 + (i + .5) * W_ / n, y0 + recul + L_ / 2, z + ep / 2 + (i % 2) * (.002 if ep < .01 else 0)); arrive(o, t0 + i * 1.6, 10, (0, 0, 1.9), (0, 0, 0))
    bande('pv', PV, 0, .004, .55, 1, 3, 1, jeu=-.05)
    for i in range(3):
        for j in range(3): L_ = (D_ - 1.15) / 3; o = boite('iso', (W_ / 3 - .003, L_ - .003, .16), IS, .004, 2); o.location = (-W_ / 2 + (i + .5) * W_ / 3, y0 + 1.15 + (j + .5) * L_, .004 + .08); arrive(o, 9 + (j * 3 + i) * .9, 10, (0, 0, 1.9), (0, 0, g.normal(0, .15)))
    bande('memb', GR, .165, .008, 1.75, 1, 3, 20, jeu=-.07)
    for i in range(6):
        for j in range(5):
            if y0 + 2.45 + j * .5 > D_ / 2 - .2: continue
            o = boite('dalle', (.494, .494, .04), DA, .004, 2); o.location = (-W_ / 2 + .25 + i * .5, y0 + 2.45 + j * .5, .245); arrive(o, 28 + (j + i) * .9, 9, (0, 0, 1.5), (g.normal(0, .2), g.normal(0, .2), 0))
    bk = boite('acrotere', (W_ + .4, .22, .95), BE, .012, 3, pos=(0, D_ / 2 + .12, .17)); cv = boite('couvertine', (W_ + .46, .30, .03), AL, .008, 2, pos=(0, D_ / 2 + .12, .66))
    monde(f=.9, hdr=hdri('kloofendal_43d_clear_puresky'), rot=2.2); soleil((-.55, -.35, .62), 3.4, (1, .90, .76), .008); cam = camera([(0, (-2.6, -6.3, 3.0), (.05, .1, 1.25), 24), (N_, (-2.2, -6.6, 2.9), (.05, .1, 1.25), 24)])
# ---------- la fenêtre : le volet roulant monte, le soleil entre ----------
if S == 'volet':
    PL = mat('platre', (.80, .765, .70), .8); N, Lk, b = nl(PL); w = bruit(N, Lk, coord(N), 1.6, 5, .5); Lk.new(rampe(N, Lk, w, [(.3, (.76, .725, .66)), (.7, (.83, .80, .735))]), b.inputs['Base Color']); relief(N, Lk, b, bruit(N, Lk, vmul(N, Lk, coord(N), (1, 1, 1.6)), 34, 5, .6), .22, .004); BL = mat('pvc', (.80, .80, .79), .30, Specular_IOR_Level=.5); JO = mat('joint', (.02, .02, .02), .6); PO = mat('poignee', (.62, .62, .62), .26, Metallic=1.); OK_ = bois('tablette', 'oak_veneer_01', 1.2, val=1.0, sat=1.1, teinte=(1, .82, .60), ru=(.3, .5)); LA_ = mat('lame', (.46, .47, .48), .45)
    OW, OH, ZB = 1.22, 1.30, .86; ZT = ZB + OH; ep = .30; GW = 6
    for (w_, h_, x_, z_) in ((GW, 2.4, 0, ZT + 1.2), (GW, ZB + .6, 0, ZB / 2 - .3), ((GW - OW) / 2, OH, -(GW + OW) / 4, ZB + OH / 2), ((GW - OW) / 2, OH, (GW + OW) / 4, ZB + OH / 2)): boite('mur', (w_, ep, h_), PL, 0, pos=(x_, ep / 2, z_))
    YF = .085; FR = []
    def cadre(x, z, w, h, e, p, y, r=.007):
        for (w_, h_, px, pz) in ((w, e, 0, h / 2 - e / 2), (w, e, 0, -h / 2 + e / 2), (e, h - 2 * e, -w / 2 + e / 2, 0), (e, h - 2 * e, w / 2 - e / 2, 0)): FR.append(boite('pvc', (w_, p, h_), BL, r, 3, pos=(x + px, y, z + pz)))
    zc = ZB + OH / 2; cadre(0, zc, OW, OH, .055, .075, YF + .012); wo = (OW - .11) / 2 + .018; ho = OH - .11 + .03
    for s in (-1, 1):
        xo = s * (wo / 2 - .002); cadre(xo, zc, wo, ho, .062, .07, YF - .016, .011); cadre(xo, zc, wo - .118, ho - .118, .012, .05, YF - .008, .004)
        for (w_, h_, px, pz) in ((wo - .142, .004, 0, ho / 2 - .072), (wo - .142, .004, 0, -ho / 2 + .072), (.004, ho - .142, -wo / 2 + .072, 0), (.004, ho - .142, wo / 2 - .072, 0)): boite('joint', (w_, .03, h_), JO, 0, pos=(xo + px, YF + .002, zc + pz))
        VT = bpy.data.materials.get('verre') or bpy.data.materials.new('verre')
        if not VT.use_nodes or 'mix' not in VT: VT.use_nodes = True; N = VT.node_tree.nodes; Lk = VT.node_tree.links; N.remove(N['Principled BSDF']); t_ = N.new('ShaderNodeBsdfTransparent'); gl = N.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .02; mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = 0.; Lk.new(t_.outputs[0], mx.inputs[1]); Lk.new(gl.outputs[0], mx.inputs[2]); Lk.new(mx.outputs[0], N['Material Output'].inputs[0]); VT['mix'] = 1
        boite('verre', (wo - .13, .004, ho - .13), VT, 0, pos=(xo, YF + .004, zc))
    FR.append(boite('pvc', (.052, .016, ho - .02), BL, .006, 3, pos=(0, YF - .056, zc)))
    boite('rosace', (.030, .010, .066), PO, .004, 3, pos=(.0, YF - .068, zc - .02)); cyl('tige', .0085, .042, PO, 24, .002, pos=(0, YF - .088, zc - .02)).rotation_euler = (PI / 2, 0, 0); boite('poignee', (.019, .013, .125), PO, .006, 4, pos=(0, YF - .108, zc - .072))
    for s in (-1, 1):
        for dz in (-.5, .5): cyl('paumelle', .0075, .075, BL, 20, .002, pos=(s * (OW / 2 - .046), YF - .05, zc + dz)); FR.append(bpy.context.scene.objects[-1])
    boite('tablette', (OW + .16, .235, .032), OK_, .005, 3, pos=(0, .0, ZB - .002)); boite('appui', (OW + .1, .20, .04), PL, .006, 2, pos=(0, ep + .03, ZB - .02))
    for s in (-1, 1): boite('coulisse', (.045, .05, OH), LA_, .004, 2, pos=(s * (OW / 2 - .0225), .215, zc))
    PAS = .0375; n_ = int(OH / PAS) + 2; V = [(x_, .007 * math.cos(t) - .0, z_) for x_ in (-OW / 2 + .02, OW / 2 - .02) for t, z_ in zip(np.linspace(-1.4, 1.4, 9), np.linspace(-.0172, .0172, 9))]; sl = objet('lame', V, grille(2, 9, False), LA_); sl.modifiers.new('s', 'SOLIDIFY').thickness = .006; LS = []
    for i in range(n_): o = copie(sl); o.location = (0, .215, 0); LS.append(o)
    sl.hide_render = True; fl = boite('finale', (OW - .04, .016, .055), LA_, .004, 2)
    # seconde fenêtre, hors champ à gauche : c'est elle qui dessine le soleil sur le mur ; son volet monte en même temps
    XG = -2.3; MO = mat('m', (.5, .48, .45), .9); wy0, wy1, wz0, wz1 = -2.15, -.45, 1.05, 3.20
    for (d_, p_) in (((.06, 6, wz0), (XG, -2, wz0 / 2)), ((.06, 6, .3), (XG, -2, wz1 + .15)), ((.06, 6, 5), (XG, wy0 - 3, 2)), ((.06, .9, 5), (XG, wy1 + .45, 2)), ((.06, .07, 3), (XG, (wy0 + wy1) / 2, 2)), ((.06, 1.9, .05), (XG, (wy0 + wy1) / 2, 2.15))): boite('g', d_, MO, 0, pos=p_)
    vg = boite('volg', (.02, wy1 - wy0 + .1, wz1 - wz0 + .05), MO, 0); boite('plaf', (6, 7, .1), PL, 0, pos=(0, -3, 3.35)); boite('murd', (.1, 7, 4), PL, 0, pos=(2.6, -3, 1.5)); boite('fondp', (6, .1, 4), PL, 0, pos=(0, -6, 1.5)); boite('sol', (6, 7, .1), OK_, 0, pos=(0, -3, -.05))
    try:
        bpy.ops.import_scene.gltf(filepath='/home/user/pub3d/modeles/potted_plant_04/potted_plant_04.gltf'); pl = [o for o in bpy.context.selected_objects if o.type == 'MESH']; bpy.context.view_layer.update(); bb = [o.matrix_world @ Vector(c) for o in pl for c in o.bound_box]; hh = max(p.z for p in bb) - min(p.z for p in bb); zm = min(p.z for p in bb); e = vide('plante'); [setattr(o, 'parent', e) for o in pl if o.parent is None]; k_ = .36 / hh; e.scale = (k_,) * 3; e.location = (.44, -.035, ZB + .014 - zm * k_)
    except Exception as x: print('PLANTE', x)
    _m = monde(f=1., hdr=hdri('kloofendal_43d_clear_puresky'), rot=.9); sc.render.film_transparent = True; r.image_settings.color_mode = 'RGBA'; SO = soleil((-.74, -.40, .155), 10., (1, .84, .62), .006); AM = aire((1.2, -4.6, 2.9), (0, 0, 1.6), 2.6, 1.6, 20, (1, .95, .88), False)
    def volet(n):
        u = ss(5, N_ - 4, n); jeu = lin(0, 6, n) * .0045; zb = ZB + .012 + u * (OH + .02); fl.location = (0, .215, zb + .027); fl.hide_render = zb > ZT
        for i, o in enumerate(LS): z_ = zb + .055 + (i + .5) * (PAS - .0025 + jeu); o.location.z = z_; o.hide_render = z_ > ZT + .03
        vg.location = (XG - .03, (wy0 + wy1) / 2, (wz0 + wz1) / 2 + u * (wz1 - wz0 + .04)); AM.data.energy = 9 + 75 * u; BG.inputs[1].default_value = .7 + .5 * u
    cm = camera([(0, (-.12, -4.55, 1.62), (.0, 0, 1.72), 33), (N_, (.0, -4.40, 1.62), (.0, 0, 1.72), 33)])
    def cam(n): cm(n); volet(n)
    if K.get('masque'):   # où est la menuiserie : blanc sur noir, pour la reteinter ensuite
        W1, W0 = lueur('un', (1, 1, 1), 1), lueur('zero', (0, 0, 0), 1); sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.render.film_transparent = False; BG.inputs[1].default_value = 0
        for o in list(sc.objects):
            if o.type == 'MESH' and not o.name.startswith('verre'):
                o.data = o.data.copy(); o.data.materials.clear(); o.data.materials.append(W1 if o in FR else W0)
            elif o.name.startswith('verre'): o.hide_render = True
def image(n):
    poses(n)
    for o, *_ in POSES:
        if o.get('enf'):
            for c in o.children: c.hide_render = o.hide_render
    cam(n)
    if K.get('masque'): BG.inputs[1].default_value = 0
rendu(image)
