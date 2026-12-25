# Trattoria : jaune d'œuf dans la farine (0-50) -> pâte coupée (50-88) -> nid de tagliatelles, sauce, basilic (88-160). Unité : 10 cm. Tout est modelé ici.
exec(open('/home/user/ArzaUI/portfolio-sites/tools/atelier.py').read())
ROUGE = (.42, .012, .003)
def table():
    m = mat('table', ROUGE, .42, Coat_Weight=.25, Coat_Roughness=.18); N, Lk, b = nl(m); q = coord(N); relief(N, Lk, b, bruit(N, Lk, vmul(N, Lk, q, (1, 7, 1)), 1.6, 8, .62), .10, .02); s = 60
    cr = (.50, .040, .026); sx = N.new('ShaderNodeSeparateXYZ'); Lk.new(q, sx.inputs[0]); f = ma(N, Lk, 'MULTIPLY', plage(N, Lk, sx.outputs[1], 2.2, 7.5, 0, 1), N.new('ShaderNodeLightPath').outputs['Is Camera Ray']); e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = (*cr, 1); mx = N.new('ShaderNodeMixShader'); Lk.new(f, mx.inputs[0]); Lk.new(b.outputs[0], mx.inputs[1]); Lk.new(e.outputs[0], mx.inputs[2]); Lk.new(mx.outputs[0], N['Material Output'].inputs[0]); fond([(0, cr), (1, cr)])
    objet('table', [(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [(0, 1, 2, 3)], m); return m
FAR = mat('farine', (.86, .80, .71), .92); N, Lk, b = nl(FAR); q = coord(N); n0 = relief(N, Lk, b, bruit(N, Lk, q, 9, 8, .68), .55, .03); relief(N, Lk, b, bruit(N, Lk, q, 70, 4, .8), .45, .006, n0)
table(); P1, P2 = [], []
# ---- farine et œufs
n = 420; u = np.linspace(-3.4, 3.4, n); X, Y = np.meshgrid(u, u, indexing='ij'); an = np.arctan2(Y, X); R0 = np.hypot(X, Y); R_ = R0 * (1 + .045 * np.sin(3 * an + 1) + .03 * np.sin(5 * an + 2) + .02 * np.sin(9 * an)) + .03 * ondes(X, Y, 3, 9, (3, 9))
H = .78 * np.exp(-((R_ - 1.42) / .46) ** 2) * (1 + .10 * np.sin(2 * an + .4)) + .10 * np.clip(1 - R_ / 2.6, 0, 1) + .05 * np.exp(-((R_ - 1.9) / .5) ** 2); H += (.017 * ondes(X, Y, 5, 12, (3, 12)) + .006 * ondes(X, Y, 6, 14, (24, 60))) * np.clip(H * 5, 0, 1); H = np.where(R_ > 2.52, -.03, H - .02 * ss(2.1, 2.5, R_)); H[R0 < 1.05] = np.maximum(H[R0 < 1.05], .06)
P1.append(objet('farine', np.stack([X, Y, H], -1).reshape(-1, 3), grille(n, n, False), FAR))
for i in range(900):
    if i < 5: o = sphere(f'g{i}', 1, FAR, 10); o.data.vertices.foreach_set('co', (np.array([v.co for v in o.data.vertices]) * (1 + .3 * ondes(*(np.array([v.co for v in o.data.vertices]).T[:2]), i, 4, (2, 5)))[:, None]).astype(np.float32).ravel())
    else: o = copie(bpy.data.objects[f'g{i % 5}'])
    a = rnd.uniform(0, 2 * PI); d = 2.45 + abs(rnd.normal(0, .55)); t = rnd.uniform(.006, .026) * (1 if d > 2.6 else .7); pose(o, (d * math.cos(a), d * math.sin(a), t * .5), tuple(rnd.uniform(0, 6, 3)), (t, t, t * .6)); P1.append(o)
JAUNE = mat('jaune', (1., .27, .004), .10, Subsurface_Weight=.30, Subsurface_Radius=(.20, .08, .01), Coat_Weight=.7, Coat_Roughness=.03); N, Lk, b = nl(JAUNE); relief(N, Lk, b, bruit(N, Lk, coord(N), 2.2, 3), .06, .03)
BLANC = mat('blanc', (.95, .80, .48), .04, Coat_Weight=1., Coat_Roughness=.02); N, Lk, b = nl(BLANC); relief(N, Lk, b, bruit(N, Lk, coord(N), 3, 3), .18, .03); relief(N, Lk, b, bruit(N, Lk, coord(N), 3, 3), .18, .03, ou='Coat Normal'); t_ = N.new('ShaderNodeBsdfTransparent'); t_.inputs[0].default_value = (1, .95, .80, 1); x_ = N.new('ShaderNodeMixShader'); f_ = N.new('ShaderNodeFresnel'); f_.inputs[0].default_value = 1.5; Lk.new(ma(N, Lk, 'ADD', f_.outputs[0], .10), x_.inputs[0]); Lk.new(t_.outputs[0], x_.inputs[1]); Lk.new(b.outputs[0], x_.inputs[2]); Lk.new(x_.outputs[0], N['Material Output'].inputs[0])
JX = [(-.46, -.20, .40), (.44, .26, .42), (.30, -.52, .37)]
aa = np.linspace(0, PI / 2 * .98, 40)
rr = 1.0 + .05 * np.sin(3 * np.arange(200) / 200 * 2 * PI + 1); V, F = tour([(max(1e-3, x), z) for x, z in zip(np.linspace(0, 1.13, 30), .13 + .045 * np.cos(np.linspace(0, PI / 2, 30)))], 200); P1.append(objet('blanc', V, F[:, ::-1], BLANC))
YO = []
for x, y, r_ in JX:
    pr = [(max(1e-3, r_ * math.sin(t) ** .92), .11 + r_ * .74 * math.cos(t) ** .9) for t in aa] + [(r_ * .9, .06), (r_ * .5, .0)]; V, F = tour(pr, 96); o = objet('jaune', V, F[:, ::-1], JAUNE); o.location = (x, y, 0); P1.append(o); YO.append(o)
# ---- la pâte étalée puis coupée : 17 bandes
PATE = mat('pate', (.93, .56, .15), .5, Specular_IOR_Level=.35); N, Lk, b = nl(PATE); q = coord(N, 'Generated'); g = coord(N); c = bruit(N, Lk, g, 5, 6, .6); Lk.new(rampe(N, Lk, c, [(.3, (.84, .41, .045)), (.62, (.93, .55, .10))]), b.inputs['Base Color']); n1 = relief(N, Lk, b, bruit(N, Lk, g, 14, 7, .7), .22, .012); relief(N, Lk, b, bruit(N, Lk, g, 90, 3, .7), .15, .003, n1)
NB, LB, EB = 17, 7.6, .20; BA = []; nx = 120; bx = np.linspace(-LB / 2, LB / 2, nx); sec = np.array([(-.5, -.5), (-.46, .38), (-.36, .5), (0, .5), (.36, .5), (.46, .38), (.5, -.5)])
def bande(k, ouv, z0):  # ouv(x) : la coupe avance
    y = (k - (NB - 1) / 2) * EB; f = ouv(bx); w = EB * (1.012 - .17 * f); yy = y * (1 + .10 * f) + .018 * f * np.sin(bx * 1.7 + k * 2.1); z = z0 + .012 * f * (1 + np.sin(bx * 2.3 + k * 1.3)) + .016 + .010 * np.sin(bx * 1.1 + 1) * np.sin(y * 1.3)
    bord = .06 * np.sin(k * 1.9) + .04 * np.sin(k * 4.1); X_ = bx + bord * np.sign(bx) * ss(3.2, 3.8, np.abs(bx)); return np.stack([np.repeat(X_[:, None], 7, 1), yy[:, None] + sec[None, :, 0] * w[:, None], z[:, None] + sec[None, :, 1] * .032 + .012], -1)
for k in range(NB): BA.append(objet(f'b{k}', bande(k, lambda x: x * 0, 0), grille(nx, 7, False), PATE)); P2.append(BA[-1])
LAME = mat('lame', (.75, .76, .78), .16, Metallic=1.); BOIS = matiere('bois', 'walnut_veneer', .35, .2, coo='Object', val=.8, Coat_Weight=.3)
cb = vide('couteau'); la = boite('lame', (4.9, .035, 1.05), LAME, .012); la.parent = cb; la.location = (0, 0, .56); ma_ = boite('manche', (1.7, .20, .42), BOIS, .08, 4); ma_.parent = cb; ma_.location = (3.25, 0, .72); cb.rotation_euler = (0, 0, PI / 2)
P2 += [la, ma_]
for i in range(420): o = copie(bpy.data.objects[f'g{i % 5}']); t = rnd.uniform(.006, .022); pose(o, (rnd.normal(0, 2.4), rnd.normal(0, 1.7), .055 if i % 2 else .004), tuple(rnd.uniform(0, 6, 3)), (t, t, t * .5)); P2.append(o)
# ---- l'assiette et le nid
P3 = []; CER = mat('faience', (.83, .75, .62), .18, Coat_Weight=.6, Coat_Roughness=.05); N, Lk, b = nl(CER); q = coord(N); s = N.new('ShaderNodeSeparateXYZ'); Lk.new(q, s.inputs[0]); rad = ma(N, Lk, 'SQRT', ma(N, Lk, 'ADD', ma(N, Lk, 'MULTIPLY', s.outputs[0], s.outputs[0]), ma(N, Lk, 'MULTIPLY', s.outputs[1], s.outputs[1])))
li_ = rampe(N, Lk, ma(N, Lk, 'MULTIPLY', rad, .5), [(.80, 0.), (.803, 1.), (.822, 1.), (.826, 0.), (.846, 0.), (.848, 1.), (.853, 1.), (.856, 0.)]); mo = voro(N, Lk, q, 9); pt = rampe(N, Lk, mo, [(.035, 1.), (.05, 0.)]); c = melange(N, Lk, li_, (.83, .75, .62), srgb('#1f4d3a')); c = melange(N, Lk, ma(N, Lk, 'MULTIPLY', pt, .5), c, (.25, .15, .08)); Lk.new(c, b.inputs['Base Color']); relief(N, Lk, b, bruit(N, Lk, q, 3, 4), .05, .02)
pa = [(1e-3, .075), (.9, .075), (1.06, .085), (1.17, .13), (1.26, .20), (1.40, .245), (1.62, .285), (1.72, .31), (1.745, .305), (1.74, .285), (1.60, .245), (1.38, .20), (1.22, .12), (1.10, .03), (1.0, 0.), (.94, 0.), (.92, .02), (1e-3, .02)]
pf = courbe(range(len(pa)), pa); V, F = tour([tuple(np.maximum(pf(t), (1e-3, 0))) for t in np.linspace(0, len(pa) - 1, 110)], 200); P3.append(objet('assiette', V, F[:, ::-1], CER))
NS, KS = 34, 260; g = np.random.default_rng(12); br = []
for i in range(NS):
    s = np.linspace(0, 1, KS); th = g.uniform(0, 2 * PI) + 2 * PI * g.uniform(2.1, 3.0) * s; ra = .50 + .20 * np.sin(2 * PI * s * g.uniform(.5, 2.2) + g.uniform(0, 6)) + g.uniform(-.14, .16); ra = ra * (1 - .42 * s ** 1.6)
    z = .13 + (i / NS) * .20 + s * .40 + .07 * np.sin(2 * PI * s * g.uniform(1, 3) + g.uniform(0, 6)); ex = g.uniform(-.06, .06, 2); C = np.stack([ra * np.cos(th) + ex[0], ra * np.sin(th) + ex[1], z], -1)
    if i < 9: e = ss(.16, 0, s)[:, None] if False else (1 - ss(0, .15, s))[:, None]; C = C + e * np.array([math.cos(th[0]) * .42, math.sin(th[0]) * .42, -.06]); C[:, 2] = np.maximum(C[:, 2], .105 + .10 * ss(1.0, 1.3, np.hypot(C[:, 0], C[:, 1])))
    br.append((C, g.uniform(-.5, .5) + .5 * np.sin(2 * PI * s * g.uniform(.6, 1.6) + g.uniform(0, 6)), g.uniform(-.09, .09, 2), g.uniform(0, .12)))
SP = np.array([(-.5, -.5), (-.5, .5), (-.17, .62), (.17, .62), (.5, .5), (.5, -.5), (.17, -.62), (-.17, -.62)]) * (.078, .015); TA = [objet(f't{i}', np.zeros((KS * 8, 3)), grille(KS, 8), PATE) for i in range(NS)]; P3 += TA
LONG = 5.2
def nid(k):  # k : part déjà posée ; le reste descend en torsade
    for i, (C, ro, ex, re) in enumerate(br):
        kk = min(1, max(0, (k * 1.14 - re))); s = np.linspace(0, 1, KS); j = kk * (KS - 1); a = int(min(KS - 2, j)); base = C[a] + (C[a + 1] - C[a]) * (j - a) if kk < 1 else C[-1]; h = np.maximum(0, s - kk) * LONG; tq = h * 1.5 + i * .7 + k * 5; e = 1 - np.exp(-h * 1.6)
        hx = np.stack([base[0] * (1 - e) + e * (ex[0] * 1.6 + .10 * np.cos(tq)), base[1] * (1 - e) + e * (ex[1] * 1.6 + .10 * np.sin(tq)), base[2] + h + .10 * e], -1); P = np.where((s > kk)[:, None], hx, C); u = np.exp(-((s - kk) / .035) ** 2)[:, None]; Q = P.copy(); Q[1:-1] = (P[:-2] + P[1:-1] * 2 + P[2:]) / 4; P = P * (1 - u) + Q * u
        V, _ = ruban(P, SP, rot=ro + tq * .3 * (s > kk)); bouge(TA[i], V); TA[i].hide_render = False
SAUCE = mat('sauce', (.50, .030, .006), .20, Coat_Weight=.35, Coat_Roughness=.12); N, Lk, b = nl(SAUCE); q = coord(N); c = bruit(N, Lk, q, 6, 7, .65); Lk.new(rampe(N, Lk, c, [(.32, (.22, .010, .003)), (.5, (.50, .030, .005)), (.70, (.72, .10, .012))]), b.inputs['Base Color']); n1 = relief(N, Lk, b, voro(N, Lk, q, 9, 'SMOOTH_F1'), .55, .05); relief(N, Lk, b, bruit(N, Lk, q, 26, 6, .7), .45, .015, n1)
na, nr = 220, 70; ta = np.arange(na) / na * 2 * PI; rs = np.linspace(0, 1, nr); RB = .50 + .035 * np.sin(3 * ta + .7) + .030 * np.sin(5 * ta + 2) + .025 * np.sin(8 * ta + 1); SA = objet('sauce', np.zeros((na * nr, 3)), grille(nr, na)[:, ::-1], SAUCE); P3.append(SA)
def sauce(k):
    SA.hide_render = k <= .01
    for i, o in enumerate(MO): o.hide_render = math.hypot(*o.location[:2]) > .50 * k or k < .3
    if k <= .01: return
    R1 = RB * (.25 + .75 * k) * (1 + .05 * np.sin(5 * ta + 2)); X_ = rs[:, None] * R1 * np.cos(ta); Y_ = rs[:, None] * R1 * np.sin(ta); rr_ = np.hypot(X_, Y_); sol = .13 + .64 * np.sqrt(np.clip(1 - (rr_ / .92) ** 2, 0, 1)); ep = (.13 + .10 * k) * np.sqrt(np.clip(1 - rs[:, None] ** 3.2, 0, 1)); Z_ = sol + ep - .09 + (.030 * ondes(X_, Y_, 4, 9, (7, 17)) + .020 * ondes(X_, Y_, 8, 9, (18, 40))) * (1 - rs[:, None] ** 8); bouge(SA, np.stack([X_, Y_, Z_], -1).reshape(-1, 3))
MO = []
for i in range(70):
    o = sphere('m', 1, SAUCE, 14) if i < 6 else copie(MO[i % 6]); a_, d_ = g.uniform(0, 6.28), .52 * math.sqrt(g.uniform(0, 1)); t = g.uniform(.030, .075)
    if i < 6: v_ = np.array([v.co for v in o.data.vertices]); bouge(o, v_ * (1 + .22 * ondes(v_[:, 0] + i, v_[:, 1], i, 4, (1, 3)) + .12 * ondes(v_[:, 2], v_[:, 0], i + 9, 4, (2, 5)))[:, None])
    pose(o, (d_ * math.cos(a_), d_ * math.sin(a_), .15 + .64 * math.sqrt(max(0, 1 - (d_ / .92) ** 2)) + .10), tuple(g.uniform(0, 6, 3)), (t, t * g.uniform(.6, 1), t * .7)); MO.append(o)
P3 += MO
TOM = mat('tomate', (.60, .018, .004), .09, Coat_Weight=.8, Coat_Roughness=.03); N, Lk, b = nl(TOM); q = coord(N); Lk.new(rampe(N, Lk, bruit(N, Lk, q, 2.4, 3), [(.35, (.52, .010, .003)), (.7, (.80, .075, .008))]), b.inputs['Base Color']); relief(N, Lk, b, bruit(N, Lk, vmul(N, Lk, q, (1, 1, .3)), 5, 4), .12, .03)
def tomate(i):
    a = np.linspace(0, PI, 50); V, F = tour([(max(1e-3, math.sin(t) * (1 + .05 * math.sin(2 * t))), .92 * math.cos(t) - .16 * math.exp(-(t / .32) ** 2)) for t in a], 72); an = np.arctan2(V[:, 1], V[:, 0]); V[:, :2] *= (1 + .018 * np.sin(5 * an + i))[:, None]; return objet('tom', V, F[:, ::-1], TOM)
TO = [tomate(i) for i in range(6)]; P3 += TO; TP = [(-.27, .13, .87, .135), (.25, .24, .84, .12), (.12, -.27, .84, .13), (-.74, -.52, .28, .13), (.88, -.20, .24, .12), (.42, .80, .24, .125)]
BAS = mat('basilic', (.05, .17, .018), .36, Coat_Weight=.35, Coat_Roughness=.22, Transmission_Weight=.0); N, Lk, b = nl(BAS); v = attr(N); s = N.new('ShaderNodeSeparateXYZ'); Lk.new(v, s.inputs[0]); ner = s.outputs[2]; Lk.new(melange(N, Lk, ner, melange(N, Lk, bruit(N, Lk, v, 6, 5), (.022, .10, .010), (.085, .24, .025)), (.24, .42, .10)), b.inputs['Base Color']); relief(N, Lk, b, bruit(N, Lk, v, 30, 5, .7), .2, .006)
def feuille(i, cr=1.):
    nu, nv = 60, 41; uu = np.linspace(0, 1, nu)[:, None]; vv = np.linspace(-1, 1, nv)[None]; w = .37 * np.sin(PI * np.clip(uu, 0, 1) ** .78) ** .82 * (1 - .10 * uu); X_ = uu + 0 * vv; Y_ = w * vv; x = uu * 1. - .22 * np.abs(vv); ph_ = (x * 7.5) % 1; vein = np.exp(-(np.minimum(ph_, 1 - ph_) / .07) ** 2) * (np.abs(vv) > .03) * (1 - np.abs(vv) ** 6); mid = np.exp(-(vv / .035) ** 2); puff = np.sin(PI * ph_) ** .7 * np.sin(PI * np.abs(vv)) ** .6
    Z_ = .085 * puff * np.sin(PI * uu) ** .5 - .30 * cr * (uu - .45) ** 2 + .20 * np.abs(vv) ** 1.4 * w / .37 * cr - .05 * mid + .02 * np.sin(9 * uu + i) * np.abs(vv) ** 2; o = objet('feuille', np.stack([X_ - .5, Y_, Z_], -1).reshape(-1, 3), grille(nu, nv, False), BAS, sw=np.stack([X_, Y_ + i, np.maximum(.75 * mid, .5 * vein) * np.ones_like(X_)], -1).reshape(-1, 3)); return o
FE = [feuille(i, 1 + .3 * (i % 3)) for i in range(6)]; P3 += FE; FP = [((-.02, .06, 1.04), (.10, -.18, .5), .52), ((.10, -.08, 1.01), (-.2, -.25, 2.7), .46), ((-.12, -.14, 1.00), (.22, -.2, 4.4), .40), ((.60, .38, .48), (.3, .75, .7), .36), ((-.72, .10, .44), (-.2, -.7, .4), .34), ((.02, -.92, .33), (.1, .1, 1.1), .32)]
PAR = mat('parmesan', (.86, .66, .36), .55, Specular_IOR_Level=.3); N, Lk, b = nl(PAR); relief(N, Lk, b, bruit(N, Lk, coord(N), 24, 7, .75), .5, .01); CP = []
for i in range(34):
    X_, Y_ = np.meshgrid(np.linspace(-.5, .5, 14), np.linspace(-.5, .5, 9), indexing='ij'); an = np.arctan2(Y_, X_); k = 1 + .10 * np.sin(2 * an + i) + .06 * np.sin(5 * an + 2 * i); Z_ = .35 * (X_ + .1) ** 2 * (1 if i % 3 else -1) + .02 * ondes(X_, Y_, i, 4, (6, 14)); o = objet('copeau', np.stack([X_ * k, Y_ * k * .62, Z_], -1).reshape(-1, 3), grille(14, 9, False), PAR); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .05
    a, d = g.uniform(0, 6.28), abs(g.normal(0, .42)); d = min(d, 1.35); z = .15 + .64 * math.sqrt(max(0, 1 - (d / .95) ** 2)) + .10 if d < .85 else .20; CP.append((o, (d * math.cos(a), d * math.sin(a), z + .05), tuple(g.uniform(-.5, .5, 2)) + (g.uniform(0, 6),), g.uniform(.08, .17), g.uniform(0, 14))); P3.append(o)
# ---- lumière d'une fenêtre, midi
monde((1, .90, .80), .26); aire((-6.5, 4.5, 8.5), (0, 0, .2), 1.7, 1.7, 1150, (1, .93, .82)); aire((5, 5.5, 4.2), (0, 0, .4), 3.5, 1.2, 230, (1, .86, .72)); aire((0, -8, 6), (0, 0, .4), 7, 2.4, 150, (1, .95, .9), brille=False); aire((-1.5, 7.5, 5), (0, 0, .5), 5, .9, 260, (1, .97, .92))
if HAUT:
    CAM1 = camera([(0, (.25, -7.6, 6.1), (0, .50, 0), 50, 0, 5.0), (20, (.1, -5.4, 5.2), (0, .12, .1), 52, 0, 4.5), (40, (-.44, -1.75, 2.55), (-.46, -.20, .35), 56, 0, 4.0), (52, (-.46, -.33, .92), (-.46, -.20, .36), 60, .55, 5.6)])
    CAM2 = camera([(50, (0, .1, 1.0), (0, .16, 0), 60, 0, 5.6), (62, (.2, -1.6, 4.6), (0, .1, 0), 54, 0, 4.5), (76, (.5, -3.4, 5.4), (0, .35, .1), 50, 0, 4.0), (90, (-.6, -2.5, 1.5), (-.3, .2, .05), 66, 0, 5.6)])
    CAM3 = camera([(86, (0, -3.1, 3.0), (0, 0, 2.35), 70, 0, 5.6), (100, (.1, -4.6, 1.95), (0, 0, 1.0), 60, 0, 4.5), (122, (.55, -4.3, 2.1), (0, 0, .62), 60, 0, 3.6), (142, (.15, -3.2, 3.6), (0, .05, .6), 56, 0, 4.0), (160, (0, -1.15, 7.4), (0, 0, .3), 56, 0, 5.6)])
else:
    CAM1 = camera([(0, (-.2, -7.4, 4.4), (-1.55, .25, .1), 48, 7.6, 5.0), (20, (0, -5.0, 4.0), (-.7, .1, .1), 50, 0, 4.5), (40, (-.44, -1.75, 2.4), (-.46, -.20, .35), 60, 0, 4.0), (52, (-.46, -.33, .92), (-.46, -.20, .36), 72, .55, 5.6)])
    CAM2 = camera([(50, (0, .1, 1.0), (0, .16, 0), 72, 0, 5.6), (62, (0, -2.2, 4.0), (-.2, .1, 0), 48, 0, 4.5), (76, (.7, -3.9, 3.7), (-.5, .2, .1), 44, 0, 4.0), (90, (-.6, -2.5, 1.4), (-.3, .2, .05), 66, 0, 5.6)])
    CAM3 = camera([(86, (0, -3.1, 2.7), (0, 0, 2.3), 84, 0, 5.6), (100, (.1, -4.8, 1.8), (-.75, 0, 1.0), 50, 4.9, 4.5), (122, (.9, -4.4, 1.9), (-.75, 0, .62), 50, 4.6, 3.6), (142, (.3, -3.4, 3.2), (-.6, .05, .55), 50, 4.3, 4.0), (160, (-.75, -1.2, 5.4), (-.75, 0, .3), 48, 5.3, 5.6)])
def image(n):
    p = 1 if n < 53 else 2 if n < 89 else 3
    for q, G in ((1, P1), (2, P2), (3, P3)):
        for o in G: o.hide_render = q != p
    if p == 1: CAM1(n); [setattr(o, 'scale', (1, 1, 1 + .02 * math.sin(n * .5 + i))) for i, o in enumerate(YO)]
    if p == 2:
        f = lin(60, 82, n) * 9.6 - 4.8; e = f - .4; ouv = lambda x: 1 - ss(e - .5, e, x) if n > 60 else x * 0
        for k in range(NB): bouge(BA[k], bande(k, ouv, 0))
        la.hide_render = ma_.hide_render = not 57 < n < 86; cb.location = (f + .02, 0, .05 + .16 * abs(math.sin(n * .9)) * (1 - lin(80, 86, n)) + 3 * ss(80, 86, n) + 3 * (1 - ss(57, 61, n))); cb.rotation_euler = (0, 0, PI / 2); CAM2(n)
    if p == 3:
        nid(lin(84, 122, n)); sauce(ss(118, 134, n))
        for i, ((x, y, z, t), o) in enumerate(zip(TP, TO)): k = sortie(lin(122 + i * 1.8, 131 + i * 1.8, n)); o.hide_render = k <= 0; pose(o, (x, y, z + (1 - k) * 3), (.5 + i + (1 - k) * 2, .4 * i, i * 1.3), t)
        for i, ((a, ro, t), o) in enumerate(zip(FP, FE)): k = ss(134 + i * 1.6, 149 + i * 1.6, n); o.hide_render = k <= 0; w = 1 - k; pose(o, (a[0] + .5 * math.sin(w * 5 + i) * w, a[1] + .4 * math.cos(w * 4 + i) * w, a[2] + w * 3.2), (ro[0] + 1.3 * math.sin(w * 6) * w, ro[1] + 1.1 * w, ro[2] + 2 * w), t)
        for o, a, ro, t, d in CP: k = lin(136 + d, 148 + d, n); o.hide_render = k <= 0; w = (1 - k) ** 1.0; pose(o, (a[0], a[1], a[2] + w * 3.4), (ro[0] + 5 * w, ro[1] + 3 * w, ro[2]), t)
        CAM3(n)
rendu(image)
