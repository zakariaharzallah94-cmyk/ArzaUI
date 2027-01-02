# Vauquelot, menuisier : le rabot lève un copeau (0-54) -> la spirale du copeau devient l'escalier vu d'en haut, marche après marche (57-112) -> l'escalier entier (160). Unité : m (rabot ×10)
exec(open('/home/user/ArzaUI/portfolio-sites/tools/atelier.py').read())
P1, P2 = [], []; MUR = srgb('#a9bda0')
def chene(nom, ech=1., val=1., rot=0., bump=.25, hasard=.10, coat=.15, ru=(.38, .62), tex='oak_veneer_01', k=1.):
    m = mat(nom, Coat_Weight=coat, Coat_Roughness=.25); N, Lk, b = nl(m); mp = N.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, rot); mp.inputs['Scale'].default_value = (ech,) * 3; Lk.new(coord(N, 'UV' if k == 'uv' else 'Object'), mp.inputs[0]); v = mp.outputs[0]
    q = N.new('ShaderNodeCombineXYZ'); a = alea(N); Lk.new(ma(N, Lk, 'MULTIPLY', a, 17.3), q.inputs[0]); Lk.new(ma(N, Lk, 'MULTIPLY', a, 41.7), q.inputs[1]); v = vadd(N, Lk, v, q.outputs[0]); c = image_(N, Lk, v, ph(tex), boite=k != 'uv'); h = N.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = 1.12; Lk.new(c, h.inputs['Color']); Lk.new(plage(N, Lk, a, 0, 1, val * (1 - hasard), val * (1 + hasard), False), h.inputs['Value']); Lk.new(h.outputs[0], b.inputs['Base Color'])
    g = image_(N, Lk, v, ph(tex, 'Rough'), True, boite=k != 'uv'); Lk.new(plage(N, Lk, g, 0, 1, *ru, False), b.inputs['Roughness']); relief(N, Lk, b, g, bump, .004); return m
CH = chene('chene', .9); CHU = chene('chene_u', 1., k='uv', hasard=.12); HE = chene('hetre', .8, .62, tex='oak_veneer_01', bump=.15); NO_ = chene('noyer', 2.0, .8, tex='walnut_veneer', bump=.15)
# ---------- 1. l'établi, le rabot (à l'échelle ×10 : 1 unité = 10 cm)
pl = objet('planche', *(lambda: ([(-22, -1.15, 0), (22, -1.15, 0), (22, 1.15, 0), (-22, 1.15, 0), (-22, -1.15, -.42), (22, -1.15, -.42), (22, 1.15, -.42), (-22, 1.15, -.42)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]))(), None, lisse=False); PLA = chene('planche_m', .16, .95, bump=.35); pl.data.materials.append(PLA); bv = pl.modifiers.new('b', 'BEVEL'); bv.width = .03; bv.segments = 2; P1.append(pl)
et = boite('etabli', (60, 26, 1.2), chene('etabli_m', .10, .55, bump=.5), .05); et.location = (0, 6, -1.03); P1.append(et)
RB = vide('rabot'); w = .33
def prisme(nom, pts, y0, y1, m, bev=.02):
    n = len(pts); V = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]; me = bpy.data.meshes.new(nom); me.from_pydata(V, [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n + 0, (i + 1) % n + n, i + n)[::-1] for i in range(n)]); me.materials.append(m); o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); q = o.modifiers.new('b', 'BEVEL'); q.width = bev; q.segments = 3; q.limit_method = 'ANGLE'; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o.parent = RB; P1.append(o); return o
prisme('avant', [(-1.25, .01), (-.045, .01), (-.045, .12), (-.42, .66), (-.62, .74), (-1.05, .74), (-1.25, .62)], -w, w, HE, .035); prisme('arriere', [(.03, .01), (1.45, .01), (1.45, .40), (1.25, .60), (.70, .72), (.68, .72)], -w, w, HE, .035)
for s in (-1, 1): prisme('joue', [(-1.25, .01), (1.45, .01), (1.45, .40), (1.25, .60), (.70, .72), (-.62, .74), (-1.05, .74), (-1.25, .62)], s * w, s * (w + .085), NO_, .03)
ACI = mat('acier', (.70, .71, .73), .22, Metallic=1.); N, Lk, b = nl(ACI); relief(N, Lk, b, bruit(N, Lk, vmul(N, Lk, coord(N), (1, 40, 1)), 6, 3), .05, .003)
la = prisme('fer', [(.0, .0), (.045, .0), (1.10, 1.055), (1.06, 1.09)], -w * .93, w * .93, ACI, .008); prisme('coin', [(.02, .12), (.10, .17), (.80, .98), (.62, 1.02)], -w * .7, w * .7, NO_, .03); o = cyl('broche', .055, 2 * w + .17, mat('laiton2', (.60, .36, .12), .42, Metallic=.55), 32, .01); o.rotation_euler = (PI / 2, 0, 0); o.location = (.02, 0, .47); o.parent = RB; P1.append(o)
COP = mat('copeau', ru=.5); N, Lk, b = nl(COP); v = attr(N); c = image_(N, Lk, vmul(N, Lk, v, (.16, .16, .16)), ph('oak_veneer_01'), boite=False); c = melange(N, Lk, .45, c, (.95, .66, .36)); Lk.new(c, b.inputs['Base Color']); tr = N.new('ShaderNodeBsdfTranslucent'); Lk.new(melange(N, Lk, 1., c, (1, .72, .42), 'MULTIPLY'), tr.inputs[0]); x_ = N.new('ShaderNodeMixShader'); x_.inputs[0].default_value = .42; Lk.new(b.outputs[0], x_.inputs[1]); Lk.new(tr.outputs[0], x_.inputs[2]); Lk.new(x_.outputs[0], N['Material Output'].inputs[0]); relief(N, Lk, b, bruit(N, Lk, vmul(N, Lk, v, (.5, 30, 1)), 3, 6), .3, .01)
NC, r0, pasr = 960, .15, .075
def spirale(Ls, w_=.29, der=.05, gen=0):  # copeau enroulé : bout libre au centre, attache au bord droit, tangente vers le haut
    s = np.linspace(0, Ls, 900); th = (-r0 + np.sqrt(r0 * r0 + 2 * (pasr / (2 * PI)) * s)) / (pasr / (2 * PI)); R_ = r0 + pasr / (2 * PI) * th; R_ = R_ * (1 + .03 * np.sin(th * 2 + gen) + .02 * np.sin(th * 3.1)); a = th[-1] - th; x = R_ * np.cos(a) - R_[-1]; z = R_ * np.sin(a); y = der * np.sin(th * .23 + gen) * (a / 12) ; vv = np.array([-1, -.5, 0, .5, 1]); W_ = w_ * (1 - .5 * np.exp(-s / .12)); fr_ = .012 * np.sin(s * 23 + gen)
    if not gen: e = np.linspace(0, 1, 60); x = np.r_[x, -.13 * ss(0, 1, e) + .02 * np.sin(PI * e)]; z = np.r_[z, -1.05 * e]; y = np.r_[y, 0 * e]; s = np.r_[s, Ls + e * 1.05]; W_ = np.r_[W_, 0 * e + w_]; fr_ = np.r_[fr_, 0 * e]; R_ = np.r_[R_, 0 * e + R_[-1]]
    P = np.stack([np.repeat(x[:, None], 5, 1), y[:, None] + vv * W_[:, None] + fr_[:, None] * np.abs(vv), np.repeat(z[:, None], 5, 1)], -1); return P.reshape(-1, 3), np.stack([np.repeat(s[:, None], 5, 1), np.repeat(vv[None] * w_, len(s), 0), np.zeros((len(s), 5))], -1).reshape(-1, 3), R_[-1]
V, U_, _ = spirale(3); CO1 = objet('copeau', V, grille(960, 5, False), COP, sw=U_); so = CO1.modifiers.new('s', 'SOLIDIFY'); so.thickness = .006; CO1.parent = RB; CO1.location = (.12, 0, 1.24); P1.append(CO1); ATT = CO1.data.attributes['sw']; g = np.random.default_rng(3)
for i, (x, y, l) in enumerate([(-6.2, -1.5, 5), (-4.3, 1.9, 4), (-7.6, .6, 6.5), (-3.0, -2.3, 3), (3.4, 2.6, 6), (5.2, -1.9, 4), (-9.5, 2.2, 5), (1.4, 3.1, 5.5), (-5.4, 3.3, 3.5)]):
    V, U_, R1 = spirale(l, .28, .5, i * 2.); V[:, 0] += R1; o = objet('chute', V, grille(900, 5, False), COP, sw=U_); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .006; sol_ = 0 if abs(y) < 1.1 else -.42; pose(o, (x, y, sol_ + R1 * .98), (0, g.uniform(0, 6), g.uniform(0, 6))); P1.append(o)
fo = objet('murfond', [(-80, 22, -10), (80, 22, -10), (80, 22, 60), (-80, 22, 60)], [(0, 1, 2, 3)], mat('mur1', MUR, .95)); P1.append(fo)
L1 = [aire((-9, 6, 9), (0, 0, .5), 3, 3, 4200, (1, .92, .80)), aire((6, -9, 7), (0, 0, 0), 8, 4, 900, (.86, .93, 1), brille=False), aire((-2, 11, 5), (0, 0, .6), 9, 1.2, 1100, (1, .95, .88))]
# ---------- 2. l'escalier
NM, DA, HM, RI, RE = 21, math.radians(22.5), .178, .36, 1.22; A0 = -PI * .75
def secteur(r1, r2, a1, a2, z1, z2, n=14):
    a = np.linspace(a1, a2, n); V = []
    for z in (z1, z2): V += [(r1 * math.cos(t), r1 * math.sin(t), z) for t in a] + [(r2 * math.cos(t), r2 * math.sin(t), z) for t in a]
    F = []
    for i in range(n - 1): F += [(i, i + 1, n + i + 1, n + i), (2 * n + i, 3 * n + i, 3 * n + i + 1, 2 * n + i + 1), (i, 2 * n + i, 2 * n + i + 1, i + 1), (n + i, n + i + 1, 3 * n + i + 1, 3 * n + i)]
    return V, F + [(0, n, 3 * n, 2 * n), (n - 1, 3 * n - 1, 4 * n - 1, 2 * n - 1)]
V, F = secteur(RI - .02, RE + .02, -DA / 2 - .045, DA / 2, -.045, 0); MAR = chene('marche_m', .85, 1.0, rot=PI / 2, bump=.2, hasard=.13); m0 = objet('marche', V, F, MAR, lisse=False); lisser(m0, 30); bv = m0.modifiers.new('b', 'BEVEL'); bv.width = .006; bv.segments = 2; bv.limit_method = 'ANGLE'; MA = [m0] + [copie(m0) for _ in range(NM - 1)]; P2 += MA
def helice(r_, z_, ep, ha, m, k0=0., k1=1., n=420, dz=0.):  # limon courbe
    a = A0 - DA / 2 + (NM * DA) * np.linspace(k0, k1, n); z = z_ + HM * (a - A0) / DA + HM * .5; X = []; se = [(-ep / 2, -ha / 2), (-ep / 2, ha / 2), (ep / 2, ha / 2), (ep / 2, -ha / 2)]
    P = np.array([[((r_ + e) * math.cos(t), (r_ + e) * math.sin(t), zz + h) for e, h in se] for t, zz in zip(a, z)]); u = np.stack([np.repeat((a * r_)[:, None], 4, 1), np.repeat(np.array([[0, ha, ha + ep, 2 * ha + ep]]), n, 0)], -1).reshape(-1, 2); o = objet('limon', P.reshape(-1, 3), grille(n, 4)[:, ::-1], m, uv=u); lisser(o, 40); q = o.modifiers.new('b', 'BEVEL'); q.width = .006; q.segments = 2; q.limit_method = 'ANGLE'; P2.append(o); return o
LI = [helice(RI - .035, .02, .035, .27, CHU), helice(RE + .045, .02, .040, .27, CHU)]
a = A0 - DA / 2 + (NM * DA) * np.linspace(0, 1, 500); MC = np.stack([(RE + .045) * np.cos(a), (RE + .045) * np.sin(a), .96 + HM * (a - A0) / DA + HM * .5], -1); MCI = np.stack([(RI - .035) * np.cos(a), (RI - .035) * np.sin(a), MC[:, 2]], -1)
th = np.arange(20) / 20 * 2 * PI; SE = np.stack([.026 * np.cos(th), .021 * np.sin(th)], -1); RA = [];
for P_ in (MC, MCI): V, F = ruban(P_, SE, haut_=(0, 0, 1.)); o = objet('rampe', V, F, NO_); RA.append(o); P2.append(o)
bl = cyl('barreau', .0085, 1., mat('laiton', (.055, .055, .05), .35, Metallic=.6), 14); BR = []
for i in range(NM * 3):
    t = A0 - DA / 2 + (i + .5) * DA / 3; z0 = HM * (t - A0) / DA + HM * .5
    for q, r_ in enumerate((RE + .045, RI - .035)):
        if q and i % 3 != 1: continue
        o = copie(bl); pose(o, (r_ * math.cos(t), r_ * math.sin(t), z0 + .55), s=(1, 1, .84)); BR.append((o, i / 3, z0)); P2.append(o)
bl.hide_render = True
SOL = matiere('sol', 'white_maple_veneer', .5, .1, val=.72, Coat_Weight=.25, Coat_Roughness=.2); N, Lk, b = nl(SOL)
for i in range(44): o = boite('lame', (.17, 14, .02), SOL, .002, 1); o.location = (-3.74 + i * .174, 0, -.012); P2.append(o)
PL = mat('platre', MUR, .9); N, Lk, b = nl(PL); relief(N, Lk, b, bruit(N, Lk, coord(N), 6, 6), .06, .01); a = np.linspace(0, 2 * PI, 97)[:-1]; V = np.array([[(3.5 * math.cos(t), 3.5 * math.sin(t), z) for t in a] for z in (-.02, 9.)]).reshape(-1, 3); MR = objet('rotonde', V, grille(2, 96), PL); P2.append(MR); o = objet('plinthe', np.array([[(r_ * math.cos(t), r_ * math.sin(t), z) for t in a] for r_, z in ((3.48, 0), (3.48, .14), (3.5, .15))]).reshape(-1, 3), grille(3, 96), mat('plinthe', (.8, .78, .72), .5)); P2.append(o)
L2 = [aire((-2.2, 1.6, 8.6), (.2, -.2, 0), 1.3, 1.3, 1050, (1, .93, .82)), aire((0, 0, 8.8), (0, 0, 0), 6, 6, 260, (.90, .95, 1)), aire((2.6, -2.8, 2.0), (0, 0, 1.6), 2.5, 3, 40, (1, .96, .9), brille=False)]
monde((.95, 1, .92), .12)
if HAUT:
    CAM1 = camera([(0, (-2.2, -6.2, 3.1), (1.30, 0, .95), 42, 0, 3.6), (24, (-1.9, -4.6, 2.1), (.35, 0, 1.05), 44, 0, 3.4), (42, (-.6, -3.0, 1.35), (-.28, 0, 1.2), 50, 0, 3.6), (56, (-.33, -1.75, 1.24), (-.33, 0, 1.24), 52, 0, 4.5)])
    CAM2 = camera([(54, (.05, -.05, 6.3), (0, 0, 0), 30, 0, 8, 0), (84, (.12, -.10, 7.4), (0, 0, 0), 30, 0, 8, 1.2), (108, (.5, -1.0, 7.9), (0, 0, .6), 27, 0, 8, 1.6), (134, (1.8, -2.75, 4.4), (-.05, .05, 1.75), 19, 0, 8, .5), (160, (1.35, -3.15, 1.55), (0, 0, 2.08), 17.5, 0, 8, 0)])
else:
    CAM1 = camera([(0, (-1.2, -5.6, 2.5), (.75, 0, .95), 40, 0, 3.6), (24, (-1.5, -4.2, 1.9), (-.25, 0, 1.05), 42, 0, 3.4), (42, (-.6, -2.8, 1.35), (-.33, 0, 1.2), 56, 0, 3.6), (56, (-.33, -1.75, 1.24), (-.33, 0, 1.24), 66, 0, 4.5)])
    CAM2 = camera([(54, (.05, -.05, 6.3), (0, 0, 0), 54, 0, 8, 0), (84, (-.3, -.10, 7.4), (-.45, 0, 0), 50, 0, 8, 1.2), (108, (.3, -1.0, 7.9), (-.6, 0, .6), 44, 0, 8, 1.6), (134, (1.9, -2.7, 4.2), (-.55, .05, 1.9), 23, 0, 8, .4), (160, (1.5, -3.05, 1.45), (-.75, 0, 1.95), 21, 0, 8, 0)])
def image(n):
    p1 = n < 56
    for o in P1: o.hide_render = not p1
    for o in P2: o.hide_render = p1
    for o in L1: o.hide_render = not p1
    for o in L2: o.hide_render = p1
    if p1:
        x = mel(1.9, 0, ss(0, 40, n)); RB.location = (x, 0, .008); V, U_, _ = spirale(3.4 + (1.9 - x) * 2.3 + n * .012); bouge(CO1, V); ATT.data.foreach_set('vector', U_.astype(np.float32).ravel()); CAM1(n); return
    k = 5 + lin(56, 106, n) * (NM - 1)
    for i, o in enumerate(MA):
        q = sortie((k - i) / 4 + (.0 if i else 1)); o.hide_render = q <= .02; e = 1 - q; t = A0 + i * DA; d = 1.9 * e; o.location = (d * math.cos(t), d * math.sin(t), HM * (i + 1) + .5 * e * e); o.rotation_euler = (0, .5 * e, t + .5 * e)
    f = lin(60, 114, n)
    for o, ii in ((LI[0], 0), (LI[1], 1), (RA[0], 2), (RA[1], 3)): m_ = o.modifiers.get('c') or o.modifiers.new('c', 'BUILD'); m_.use_random_order = False; m_.frame_start = 0; m_.frame_duration = 1000; o['f'] = max(0., min(1., f * 1.1 - .03 * ii))
    for o, i, z0 in BR: q = sortie((lin(60, 114, n) * (NM + 3) - i - 1.4) / 2.5); o.hide_render = q <= .02; o.scale = (1, 1, .84 * max(.02, q)); o.location.z = z0 + .13 + .42 * q
    for o in LI + RA:
        nv = o['f']; me = o.data; tot = len(me.polygons); o.modifiers.remove(o.modifiers['c'])
        if 'V' not in o: o['V'] = 1; VS[o.name] = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', VS[o.name])
        B_ = VS[o.name].reshape(NT_(o), -1, 3).copy(); j = int(nv * (len(B_) - 1)); B_[j + 1:] = B_[j].mean(0); bouge(o, B_); o.hide_render = nv <= .01
    CAM2(n)
VS = {}; NT_ = lambda o: 420 if o.name.startswith('limon') else 500
rendu(image)
