# Lunetier : une plaque d'acétate miel (0-14) -> la face s'en détache (14-46) -> toutes les pièces en l'air (62-84) -> elles s'assemblent (84-112) -> la monture se pose et tourne (160). Unité : cm
exec(open('/home/user/ArzaUI/portfolio-sites/tools/atelier.py').read())
import json as J_; Q = J_.load(open('/home/user/pub3d/dix/lunettes.json')); D = Q['D']; LIL = srgb('#d3c8f2')
PAL = dict(miel=((.96, .60, .17), (.93, .43, .075), (.70, .20, .025), (.20, .038, .008)), encre=((.10, .12, .20), (.045, .055, .10), (.020, .024, .045), (.008, .009, .016)), sapin=((.32, .62, .30), (.09, .34, .17), (.022, .14, .072), (.006, .035, .022)), grenade=((.98, .34, .30), (.86, .085, .085), (.50, .016, .030), (.13, .006, .012)))  # --ac miel|encre|sapin|grenade
def acetate(nom):
    m = mat(nom); N, Lk, b = nl(m); q = coord(N); cb = vmul(N, Lk, q, (1, 1.6, 1.0)); w1 = bruit(N, Lk, cb, .55, 4, .55, 2.2); w2 = bruit(N, Lk, vmul(N, Lk, q, (1, 2, 1.3)), 1.6, 5, .6, 1.2); w = ma(N, Lk, 'ADD', ma(N, Lk, 'MULTIPLY', w1, .72), ma(N, Lk, 'MULTIPLY', w2, .30))
    c = rampe(N, Lk, w, [(p_, c_) for p_, c_ in zip((.36, .47, .55, .66), PAL.get(K.get('ac', 'miel')))]); re = N.new('ShaderNodeBsdfRefraction'); re.inputs['IOR'].default_value = 1.18; re.inputs['Roughness'].default_value = .08; Lk.new(c, re.inputs[0]); tl = N.new('ShaderNodeBsdfTranslucent'); Lk.new(c, tl.inputs[0]); df = N.new('ShaderNodeBsdfDiffuse'); Lk.new(c, df.inputs[0])
    m1 = N.new('ShaderNodeMixShader'); m1.inputs[0].default_value = .45; Lk.new(tl.outputs[0], m1.inputs[1]); Lk.new(df.outputs[0], m1.inputs[2]); m2 = N.new('ShaderNodeMixShader'); m2.inputs[0].default_value = .52; Lk.new(re.outputs[0], m2.inputs[1]); Lk.new(m1.outputs[0], m2.inputs[2]); gl = N.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .035; fr = N.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.5; m3 = N.new('ShaderNodeMixShader'); Lk.new(fr.outputs[0], m3.inputs[0]); Lk.new(m2.outputs[0], m3.inputs[1]); Lk.new(gl.outputs[0], m3.inputs[2])
    tp = N.new('ShaderNodeBsdfTransparent'); Lk.new(melange(N, Lk, .35, c, (0, 0, 0)), tp.inputs[0]); lp = N.new('ShaderNodeLightPath'); m4 = N.new('ShaderNodeMixShader'); Lk.new(lp.outputs['Is Shadow Ray'], m4.inputs[0]); Lk.new(m3.outputs[0], m4.inputs[1]); Lk.new(tp.outputs[0], m4.inputs[2]); Lk.new(m4.outputs[0], N['Material Output'].inputs[0]); return m
AC = acetate('acetate'); OR = mat('or', (.80, .52, .22), .20, Metallic=1.)
VE = mat('verre'); N, Lk, b = nl(VE); tp = N.new('ShaderNodeBsdfTransparent'); tp.inputs[0].default_value = (.93, .95, .97, 1); gl = N.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .01; gl.inputs[0].default_value = (.80, .92, 1, 1); fr = N.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.55; mi = N.new('ShaderNodeMixShader'); lp = N.new('ShaderNodeLightPath'); Lk.new(ma(N, Lk, 'MULTIPLY', fr.outputs[0], ma(N, Lk, 'SUBTRACT', 1., lp.outputs['Is Shadow Ray'])), mi.inputs[0]); Lk.new(tp.outputs[0], mi.inputs[1]); Lk.new(gl.outputs[0], mi.inputs[2]); Lk.new(mi.outputs[0], N['Material Output'].inputs[0])
def plat(nom, cont, ep, bev, m, voxel=0, liss=0):  # contours (x, z) -> solide d'épaisseur ep sur y
    cu = bpy.data.curves.new(nom, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = ep / 2 - bev; cu.bevel_depth = bev; cu.bevel_resolution = 3; cu.offset = -bev
    for P in cont: s = cu.splines.new('POLY'); s.points.add(len(P) - 1); s.points.foreach_set('co', np.c_[np.array(P), np.zeros(len(P)), np.ones(len(P))].ravel()); s.use_cyclic_u = True
    o = bpy.data.objects.new(nom, cu); sc.collection.objects.link(o)
    if voxel: q = o.modifiers.new('r', 'REMESH'); q.mode = 'VOXEL'; q.voxel_size = voxel; q.use_smooth_shade = True; q = o.modifiers.new('l', 'SMOOTH'); q.factor = .5; q.iterations = liss
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3)[:, [0, 2, 1]]; V[:, 1] *= -1; me.vertices.foreach_set('co', V.ravel()); me.update(); me.materials.clear(); me.materials.append(m); o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o)
    if not voxel: lisser(o, 38)
    return o, V
v_ = np.array(Q['v']); vg = v_ * (-1, 1); PLQ, _ = plat('plaque', [Q['plaque'], Q['trou']], .62, .05, AC); FA, VF = plat('face', [Q['f'], Q['v'], vg[::-1].tolist()], .44, .06, AC, .045, 5); B1, _ = plat('bouchon', [Q['bouchon']], .62, .05, AC); B2, _ = plat('bouchon', [(np.array(Q['bouchon']) * (-1, 1))[::-1].tolist()], .62, .05, AC)
KB = .0125; galbe = lambda x: KB * x * x  # la face s'enroule vers les tempes (+y)
def verre(sg):
    c = v_.mean(0); R_ = np.linspace(0, 1, 14); K_ = [];
    for y0, sgn in ((-.10, 1), (.08, -1)):
        A_ = np.stack([c + (v_ - c) * (r_ * 1.012 + 1e-4) for r_ in (R_ if sgn > 0 else R_[::-1])]); r2 = ((A_ - c) ** 2).sum(-1); X_ = A_[..., 0] * sg; K_.append(np.stack([X_, y0 + galbe(X_) + .012 * r2 - .05, A_[..., 1]], -1))
    V = np.concatenate(K_).reshape(-1, 3); o = objet('verre', V, grille(28, len(v_)) if sg > 0 else grille(28, len(v_))[:, ::-1], VE); return o
VD, VG = verre(1), verre(-1); HX, HZ = 6.28, 1.16
def branche(sg):
    s = np.linspace(0, 1, 150); y = np.minimum(s * 14.3, 9.6) ; e = np.clip(s * 14.3 - 9.6, 0, None); th = np.minimum(e / 3.2, .78); y = 9.6 * np.minimum(1, s * 14.3 / 9.6) + np.where(e > 0, 3.2 * np.sin(np.minimum(e / 3.2, .78)) + np.maximum(0, e - 2.5) * math.cos(.78), 0); z = -np.where(e > 0, 3.2 * (1 - np.cos(np.minimum(e / 3.2, .78))) + np.maximum(0, e - 2.5) * math.sin(.78), 0); x = -.10 * np.sin(s * PI) * 2.0 - .5 * np.clip(s - .7, 0, 1)
    P = np.stack([sg * x, y, z], -1); la = np.interp(s, [0, .12, .45, .70, .92, 1], [.46, .40, .25, .25, .36, .30]) * np.minimum(1, np.sqrt(np.clip((1 - s) * 22, 0, 1)) + 1e-3); ep = np.interp(s, [0, .5, 1], [.20, .165, .15]) * np.minimum(1, np.sqrt(np.clip((1 - s) * 40, 0, 1)) + 1e-3); a = np.arange(28) / 28 * 2 * PI; f_ = lambda q: np.sign(q) * np.abs(q) ** .5; sec = np.stack([f_(np.cos(a)), f_(np.sin(a))], -1)
    V, F = ruban(P, sec, np.stack([ep, la], -1), haut_=(0, 0, 1.)); V = np.concatenate([V, [P[0]]]); k = len(V) - 1; o = objet('branche', V[:-1], F, AC); lisser(o, 60); cap = objet('bout', np.r_[V[:28], [P[0]]], [(i, (i + 1) % 28, 28) for i in range(28)], AC, lisse=False); lisser(cap, 60); q = o.data; q.flip_normals() if (q.vertices[q.polygons[600].vertices[0]].co - Vector(P[int(q.polygons[600].vertices[0] / 28)])).dot(q.polygons[600].normal) < 0 else None; cap.parent = o
    fil = objet('ame', *ruban(P[4:138] * (1, 1, 1), rond(.045, 10)), OR); fil.parent = o; return o
BD, BG_ = branche(1), branche(-1)
def charn(sg):
    e = vide('charn'); L_ = []
    for i in range(5): o = cyl('nœud', .115, .098, OR, 32, .012); o.location = (0, 0, (i - 2) * .104); o.parent = e
    for y, x in ((-.26, .0), (.42, .02)): o = boite('plaque', (.07, .62, .46), OR, .02, 3); o.location = (sg * .06, y, 0); o.parent = e
    return e
CD, CG = charn(1), charn(-1)
def vis(): e = vide('vis'); V, F = tour([(1e-3, .10), (.09, .10), (.115, .075), (.115, .03), (.05, .03)] + [(.05 + .012 * (i % 2), .03 - i * .03) for i in range(22)] + [(1e-3, -.68)], 32); o = objet('vis', V, F[:, ::-1], OR); lisser(o, 40); o.parent = e; f_ = boite('fente', (.19, .028, .05), mat('noir', (.02, .02, .02), .6), 0, 1); f_.location = (0, 0, .095); f_.parent = e; return e
SD, SG_ = vis(), vis(); RI = []
for sg in (-1, 1):
    for dx in (-.17, .17): o = sphere('rivet', .062, OR, 24); o.scale = (1, .5, 1); RI.append((o, sg * 6.02 + dx, 1.18))
TOUT = vide('monture')
for o in (FA, VD, VG, BD, BG_, CD, CG, SD, SG_, *[q[0] for q in RI]): o.parent = TOUT
# --- décor lilas : fond courbe, ombre douce
a = np.linspace(0, PI / 2, 14); pr = [(-60, 0)] + [(26 + 14 * math.sin(t), 14 - 14 * math.cos(t)) for t in a] + [(40, 90)]; FD = mat('fond', LIL, .8); V = np.array([[(x, y, z - 2.62) for x in (-120, 120)] for y, z in pr]).reshape(-1, 3); objet('cyclo', V, grille(len(pr), 2, False)[:, ::-1], FD)
monde((.90, .87, 1), .62); aire((-13, -10, 17), (0, 0, 0), 10, 7, 3600, (1, .97, .94)); aire((15, 5, 6), (0, 2, 0), 2.2, 14, 1500, (1, .93, .88)); CT = aire((3, 13, 13), (0, 0, 1), 9, 6, 3000, (1, .95, .9)); aire((-9, -16, 1), (0, 0, 0), 1.2, 12, 260, (1, 1, 1))
if HAUT: CAM = camera([(0, (-6.5, -16.0, 3.2), (-2.4, 0, .6), 40, 0, 1.6), (18, (-4.0, -26, 3.4), (-.3, 0, .8), 37, 0, 2.2), (46, (2.5, -40, 4.5), (0, 0, .6), 42, 0, 4), (72, (17, -40, 11), (.6, 3.0, .2), 32, 0, 8), (96, (15, -40, 9), (.4, 3.0, -.1), 34, 0, 8), (126, (-9, -38, 8.5), (0, 2.2, -.6), 39, 0, 5), (160, (-17, -31, 9.0), (.1, 2.6, -.6), 36, 0, 4)])
else: CAM = camera([(0, (-6.0, -14.0, 3.0), (-3.6, 0, .5), 48, 0, 1.6), (18, (-4.0, -24, 3.4), (-3.0, 0, .7), 50, 0, 2.2), (46, (1.5, -32, 4.5), (-3.4, 0, .6), 56, 0, 4), (72, (13, -33, 10), (-2.6, 3, .8), 52, 0, 8), (96, (12, -33, 8), (-2.8, 3, .3), 52, 0, 8), (126, (-8, -30, 7), (-3.6, 2.4, -.8), 54, 0, 5), (160, (-14, -23, 6.2), (-3.4, 3.0, -1.1), 52, 0, 4)])
if 'photo' in K: CAM = camera([(0, (-14, -23, 6.2), (-1.1, 2.1, -.9), 45, 0, 4), (160, (-14, -23, 6.2), (-1.1, 2.1, -.9), 45, 0, 4)])  # photos de la page : monture entière et centrée
VS_ = VF.copy(); ETI = [('face', (0, 0, .75)), ('verre', (3.42, -3.0, -1.4)), ('branche', (0, 0, 0)), ('charniere', (0, 0, 0)), ('vis', (0, 0, .1))]
def image(n):
    det = ss(14, 44, n); w = ss(30, 50, n); V = VF.copy(); V[:, 1] += galbe(V[:, 0]) * w; bouge(FA, V); lev = mel(2.2, 0, ss(98, 126, n)) + .10 * math.sin(n * .05) * (1 - ss(98, 126, n))
    fl = 1 - ss(100, 128, n); TOUT.location = (0, 0, lev); TOUT.rotation_euler = (.06 * fl * math.sin(n * .04) - .083 * (1 - fl), 0, .0); FA.location = (0, -5.2 * ss(14, 34, n) * (1 - ss(40, 60, n)), 0)
    tb = ss(16, 50, n); PLQ.location = (0, 9 * tb, lev + 24 * tb ** 2.2); PLQ.rotation_euler = (.5 * tb, .10 * tb, 0); PLQ.hide_render = n > 52
    for o, sg in ((B1, 1), (B2, -1)): t = ss(20 if sg > 0 else 24, 50, n); o.location = (sg * (1.5 * t + 24 * t ** 2.4), -2.5 * t, lev + 2.0 * t); o.rotation_euler = (2.2 * t * sg, 1.4 * t, 0); o.hide_render = n > 52
    ar = lambda t0, d=20: sortie(lin(t0, t0 + d, n)); fe = lambda t0, d=14: ss(t0, t0 + d, n)
    ev = 1 - fe(84, 12); 
    for o, sg in ((VD, 1), (VG, -1)): k = ar(46 + 2 * sg); o.location = (sg * 1.1 * ev, -3.6 * ev - 24 * (1 - k), -.4 * ev); o.rotation_euler = (0, 0, sg * .5 * (1 - k)); o.hide_render = n < 45
    for o, c, s_, sg in ((BD, CD, SD, 1), (BG_, CG, SG_, -1)):
        y0 = galbe(HX) + .22; k = ar(48 + 2 * sg); e2 = 1 - fe(90, 13); o.location = (sg * (HX + 1.5 * e2 + 20 * (1 - k)), y0 + .22 + 4.6 * e2, HZ); o.rotation_euler = (0, 0, -sg * .035 + sg * .22 * e2 + sg * .9 * (1 - k)); o.hide_render = n < 46
        k = ar(54); e3 = 1 - fe(88, 12); c.location = (sg * (HX - .16 + .5 * e3), y0 + .16 + 2.2 * e3, HZ + 14 * (1 - k)); c.hide_render = n < 53
        k = ar(58); e4 = 1 - fe(97, 11); s_.location = (sg * (HX - .16 + .5 * e3), y0 + .16 + 2.2 * e3, HZ + .24 + 1.5 * e4 + 14 * (1 - k)); s_.rotation_euler = (0, 0, 9 * e4)
        for q in [*c.children, *s_.children]: q.hide_render = n < 53
    for o, x, z in RI: k = ss(50, 60, n); o.scale = (max(1e-3, k), .5 * max(1e-3, k), max(1e-3, k)); o.location = (x, galbe(x) - .22 + FA.location.y, z); o.hide_render = n < 50
    CAM(n); bpy.context.view_layer.update()
    if n % 3 == 0: [projette(nom, n, (o.matrix_world @ Vector(p))) for nom, o, p in (('face', FA, (0, -.2, .75)), ('verre', VD, (3.42, 0, -1.6)), ('branche', BD, (0, 6.5, 0)), ('charniere', CD, (0, 0, 0)), ('vis', SD, (0, 0, .1)))]
rendu(image)
