# Maison de couture : le fil se tisse (0-44) -> le drap, un cercle tracé et coupé (47-80) -> il tombe et devient une cape (80-132) -> tour du mannequin (160). Unité : m (tissage : 1 = un fil)
exec(open('/home/user/ArzaUI/portfolio-sites/tools/atelier.py').read()); exec(open('/home/user/ArzaUI/portfolio-sites/tools/films/cape-commun.py').read())
FU = tuple(float(x) for x in K['teinte'].split(',')) if 'teinte' in K else srgb('#cf0f7c'); MURC = srgb('#eadfd3'); P1, P2 = [], []
# ---------- 1. le tissage
FIL = mat('fil', FU, .75, Sheen_Weight=.35); N, Lk, b = nl(FIL); u_ = attr(N); f1 = bruit(N, Lk, vmul(N, Lk, u_, (3, 22, 1)), 1.2, 6, .7); Lk.new(rampe(N, Lk, f1, [(.3, tuple(x * .45 for x in FU)), (.7, tuple(min(1, x * 1.5 + .01) for x in FU))]), b.inputs['Base Color']); relief(N, Lk, b, f1, .7, .06)
NC, NT, PAS_ = 46, 46, 1.0; sec = np.array([((.44 + .055 * math.cos(3 * t)) * math.cos(t), (.36 + .05 * math.cos(3 * t)) * math.sin(t)) for t in np.arange(20) / 20 * 2 * PI]); L_ = (NC + 8) * PAS_ / 2; sx_ = np.linspace(-L_, L_, 400)
def onde(k, s): return .235 * np.cos(PI * (s / PAS_ + k)) 
def fil(k, axe):
    c = (k - (NC - 1) / 2) * PAS_; z = onde(k, sx_ + (.5 if NC % 2 == 0 else 0) * PAS_) * (1 if axe else -1); j = np.random.default_rng(k + 99 * axe).normal(0, .012); P = np.stack([sx_, 0 * sx_ + c + j, z], -1) if axe else np.stack([0 * sx_ + c + j, sx_, z], -1); V, F = ruban(P, sec, None, sx_ * 1.7 + k, haut_=(0, 0, 1.)); a = np.arange(20) / 20 * 6.28; U = np.stack([np.repeat(sx_[:, None], 20, 1) * .35 + a * .5, np.repeat(a[None], 400, 0) + sx_[:, None] * 1.7, np.full((400, 20), k * 7.7 + 50 * axe)], -1).reshape(-1, 3); o = objet('fil', V, F, FIL, sw=U); P1.append(o); return o, V.reshape(400, 20, 3)
CH = [fil(k, 0) for k in range(NC)]; TRA = [fil(k, 1) for k in range(NT)]
AIG = objet('aiguille', *ruban(np.stack([np.linspace(0, 9, 40), np.zeros(40), np.zeros(40)], -1), rond(.30, 18), np.interp(np.linspace(0, 1, 40), [0, .1, .7, 1], [.55, .9, .7, .03])), mat('laiton', (.80, .58, .30), .18, Metallic=1.)); P1.append(AIG)
o = objet('dessous', [(-90, -90, -1.6), (90, -90, -1.6), (90, 90, -1.6), (-90, 90, -1.6)], [(0, 1, 2, 3)], mat('dess', tuple(x * .25 for x in FU), .9)); P1.append(o)
L1 = [aire((-26, 20, 22), (0, 0, 0), 14, 14, 12500, (1, .95, .90)), aire((30, -6, 8), (0, 0, 0), 4, 26, 4600, (1, .90, .86)), aire((0, -30, 30), (0, 0, 0), 26, 26, 4200, (.95, .95, 1), brille=False)]
# ---------- 2. le drap, le cercle, la cape
def drap(nom, k=1.):
    m = mat(nom, FU, .8, Sheen_Weight=.55, Sheen_Roughness=.45); N, Lk, b = nl(m); b.inputs['Sheen Tint'].default_value = (1, .55, .72, 1); v = attr(N); c = image_(N, Lk, vmul(N, Lk, v, (3.2, 3.2, 3.2)), ph('caban'), boite=False); w = N.new('ShaderNodeRGBToBW'); Lk.new(c, w.inputs[0]); q = plage(N, Lk, w.outputs[0], .02, .35, .62, 1.45, False); mx = N.new('ShaderNodeVectorMath'); mx.operation = 'SCALE'; mx.inputs[0].default_value = FU; Lk.new(q, mx.inputs['Scale']); Lk.new(mx.outputs[0], b.inputs['Base Color']); relief(N, Lk, b, w.outputs[0], .5, .0015); return m
DR = drap('drap'); C0, FC, r_, an = cercle(); UV_ = np.c_[C0[:, :2], 0 * C0[:, 0]]
def fin(o, ep): q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = ep; q.offset = 0; return o
CAPE = objet('cape', C0, FC, DR, sw=UV_); q = CAPE.modifiers.new('sub', 'SUBSURF'); q.levels = q.render_levels = 1; fin(CAPE, .005); P2.append(CAPE)
aa = -PI / 2 + np.linspace(0, 2 * PI, 385); ce = np.maximum(np.abs(np.cos(aa)), np.abs(np.sin(aa))); EXV = np.stack([np.stack([(RC + .0025 + (min(2.6 / 1, 9) / ce - RC) * t) * np.cos(aa), (RC + .0025 + (2.6 / ce - RC) * t) * np.sin(aa), 0 * aa], -1) for t in np.linspace(0, 1, 24) ** 1.3]); EXT = fin(objet('chute', EXV.reshape(-1, 3), grille(24, 385, False), DR, sw=EXV.reshape(-1, 3)), .005); P2.append(EXT)
ro = np.linspace(1e-3, RI - .002, 5); ROV = np.stack([np.stack([r1 * np.cos(aa), r1 * np.sin(aa), 0 * aa], -1) for r1 in ro]).reshape(-1, 3); ROND = fin(objet('rond', ROV, grille(5, 385, False), DR, sw=ROV), .005); P2.append(ROND)
CRA = mat('craie', (.95, .93, .90), .95); TRC = []
for rr in (RC, RI): V, F = ruban(np.stack([rr * np.cos(aa[:-1]), rr * np.sin(aa[:-1]), 0 * aa[:-1]], -1), rond(.0035, 6)); o = objet('trait', V, F, CRA); P2.append(o); TRC.append((o, V.reshape(384, 6, 3)))
SI = np.load('/home/user/pub3d/dix/cape/cape.npy'); LIN = matiere('lin', 'rough_linen', 1.6, .35, .002, val=1.0, sat=.3, teinte=(1, .90, .76)); MQ, _, _ = mannequin(LIN); P2.append(MQ); BO_ = matiere('bois', 'walnut_veneer', 1.5, .2, val=.9, Coat_Weight=.4); V, F = tour([(1e-4, 1.66), (.012, 1.658), (.020, 1.645), (.016, 1.628), (.010, 1.615), (.016, 1.60), (.040, 1.565), (.052, 1.545), (.053, 1.53), (1e-4, 1.528)], 48); o = objet('bouton', V, F[:, ::-1], BO_); lisser(o, 50); P2.append(o)
V, F = tour([(.012, .82), (.012, .40), (.020, .39), (.028, .36), (.028, .22), (.05, .17), (.16, .05), (.21, .03), (.215, .012), (.21, 0), (1e-4, 0)], 64); o = objet('pied', V, F[:, ::-1], mat('pied', (.03, .028, .026), .3, Metallic=.6)); lisser(o, 50); P2.append(o)
# col montant et agrafe, suivent l'encolure
a2 = -PI / 2 + np.linspace(.12, 2 * PI - .12, 160); COL = np.stack([np.stack([(.080 + .010 * (1 - t)) * np.cos(a2) , (.080 + .010 * (1 - t)) * np.sin(a2) + .004, .058 * t * (1 - .25 * np.exp(-((a2 + PI / 2) % (2 * PI) - 0) ** 2 / .1)) + 0 * a2], -1) for t in np.linspace(-.12, 1, 9)]); COLO = fin(objet('col', COL.reshape(-1, 3), grille(9, 160, False), DR, sw=np.stack([np.repeat(a2[None] * .08, 9, 0), COL[..., 2], 0 * COL[..., 2]], -1).reshape(-1, 3)), .006); q = COLO.modifiers.new('sub', 'SUBSURF'); q.levels = q.render_levels = 1; P2.append(COLO)
ORR = mat('or', (.83, .60, .30), .2, Metallic=1.); AGR = vide('agrafe')
for s in (-1, 1): o = sphere('perle', .0125, ORR, 32); o.location = (s * .019, 0, 0); o.parent = AGR; P2.append(o)
o = cyl('barre', .0035, .036, ORR, 16); o.rotation_euler = (0, PI / 2, 0); o.parent = AGR; P2.append(o)
# pièce : mur à l'enduit, arche, sol
PLA = mat('enduit', MURC, .92); N, Lk, b = nl(PLA); f1 = bruit(N, Lk, coord(N), 2.2, 8, .6); relief(N, Lk, b, f1, .10, .02); a = np.linspace(0, PI / 2, 12); pr = [(-9, 0)] + [(1.6 + .5 * math.sin(t), .5 - .5 * math.cos(t)) for t in a] + [(2.1, 6)]; V = np.array([[(x, y, z) for x in (-14, 14)] for y, z in pr]).reshape(-1, 3); o = objet('cyclo', V, grille(len(pr), 2, False)[:, ::-1], PLA); P2.append(o)
SO = soleil((-.62, -.50, .60), 0, (1, .86, .72), .03); L2 = [aire((-3.4, -2.6, 3.2), (0, 0, 1.0), 1.6, 2.6, 105, (1, .94, .88)), aire((3.0, .2, 1.8), (0, 0, 1.0),   .5, 2.4, 46, (1, .88, .84)), aire((0, -5, 4), (0, 0, 1), 4, 3, 20, (.94, .95, 1), brille=False)]
# fenêtre dont l'ombre tombe sur le mur
CROI = mat('croisee', (.02, .02, .02), 1.); FE = []
for d_, p_ in (((3.4, .04, 1.2), (0, 0, 2.25)), ((3.4, .04, 1.6), (0, 0, -1.95)), ((1.0, .04, 5), (-1.35, 0, 0)), ((1.0, .04, 5), (1.35, 0, 0)), ((.05, .04, 3), (0, 0, 0)), ((1.8, .04, .05), (0, 0, .55)), ((1.8, .04, .05), (0, 0, -.45))): FE.append((d_, p_))
wv = vide('fenetre', (-3.55, -2.55, 3.55)); wv.rotation_euler = (0, 0, math.atan2(.50, .62) - PI / 2 + PI)
for d_, p_ in FE: o = boite('croisee', d_, CROI, 0, 1); o.location = p_; o.parent = wv; o.visible_camera = o.visible_glossy = False; P2.append(o)
monde(MURC, .30)
if HAUT:
    CAM1 = camera([(0, (-7.5, -13, 5.2), (-1.0, 1.5, 0), 48, 0, 1.4), (22, (-5.0, -13, 11), (0, 1.0, 0), 42, 0, 2.0), (44, (0, -1.2, 40), (0, 0, 0), 60, 0, 6)])
    CAM2 = camera([(47, (0, -.10, 6.1), (0, 0, 2.35), 62, 0, 8), (66, (0, -.14, 6.6), (0, 0, 2.35), 46, 0, 8), (80, (.2, -1.0, 6.9), (0, 0, 2.2), 44, 0, 8), (104, (1.1, -5.6, 3.7), (0, 0, 1.12), 62, 0, 8), (128, (1.6, -5.6, 1.45), (0, 0, .92), 70, 0, 8), (160, (-1.7, -4.3, 1.45), (0, 0, .93), 60, 0, 8)])
else:
    CAM1 = camera([(0, (-8.5, -12, 4.2), (-3.5, 1.5, 0), 34, 0, 1.4), (22, (-6.0, -13, 10), (-2, 1.0, 0), 34, 0, 2.0), (44, (0, -1.2, 40), (0, 0, 0), 44, 0, 6)])
    CAM2 = camera([(47, (0, -.10, 6.1), (0, 0, 2.35), 46, 0, 8), (66, (-.55, -.14, 6.6), (-.55, 0, 2.35), 36, 0, 8), (80, (-.4, -1.0, 6.9), (-.6, 0, 2.2), 42, 0, 8), (104, (.6, -5.2, 3.4), (-.56, 0, 1.12), 54, 0, 8), (128, (.9, -5.4, 1.40), (-.60, 0, .90), 62, 0, 8), (160, (-1.9, -3.7, 1.40), (-.46, 0, 1.0), 52, 0, 8)])
def image(n):
    p1 = n < 46
    for o in P1 + L1: o.hide_render = not p1
    for o in P2 + L2: o.hide_render = p1
    SO.data.energy = 0 if p1 else 2.3 * ss(80, 110, n); BG.inputs[1].default_value = .12 if p1 else .27
    if p1:
        fr_ = mel(17, NT + 7, lin(0, 36, n)); t = 0
        for k, (o, V) in enumerate(TRA):
            q = min(1, max(0, (fr_ - k) / 5)); q = q * q * (3 - 2 * q) if q < 1 else 1; xh = mel(-L_ - 1, L_ + 1, q); i = int(np.searchsorted(sx_, xh)); o.hide_render = i < 3; W = V.copy()
            if i < 400: W[i:] = V[max(0, i - 1)].mean(0)
            bouge(o, W)
            if 0 < q < 1 and q > t and k == int(fr_ - .5) - 1: t = q; AIG.location = (xh, V[0, 0, 1] * 0 + (k - (NC - 1) / 2) * PAS_, .1); AIG.hide_render = False
        if not t: AIG.hide_render = True
        CAM1(n); return
    tr_ = [ss(50, 64, n), ss(58, 66, n)]
    for (o, V), q in zip(TRC, tr_): i = int(q * 384); W = V.copy(); W[max(0, i):] = V[max(0, i - 1)].mean(0) if i else V[0].mean(0); bouge(o, W); o.location.z = 2.354; o.hide_render = i < 2 or n > 79
    e = ss(65, 81, n); EXT.location = (0, 0, 2.35); W = EXV + 0.; W[..., 0] += 8.5 * e ** 1.2; W[..., 2] += e * (.35 + .16 * np.sin(EXV[..., 0] * 3.1 - e * 5) + .08 * np.sin(EXV[..., 1] * 4 + e * 4)); bouge(EXT, W); EXT.hide_render = n > 80
    er = ss(68, 80, n); ROND.location = (.0, 0, 2.352 + .5 * er - 3 * er ** 3); ROND.rotation_euler = (1.8 * er, .9 * er, 0); ROND.hide_render = n > 78
    t = max(0, (n - 77) * 1.9); i = min(len(SI) - 1.001, t); j = int(i); W = SI[j] * (1 - i + j) + SI[j + 1] * (i - j); bouge(CAPE, W); c = W[:NA].mean(0); COLO.location = (0, 0, c[2] + .004); COLO.hide_render = n < 80; k = ss(78, 84, n); COLO.scale = (1, 1, max(.02, k)); AGR.location = (0, -.094, c[2] + .012); [setattr(q, 'hide_render', n < 104) for q in AGR.children]; AGR.scale = (max(.01, ss(104, 112, n)),) * 3; CAM2(n)
r.use_persistent_data = False  # sinon la cape sort noire après l'image 78 quand tout le film est calculé d'une traite
rendu(image)
