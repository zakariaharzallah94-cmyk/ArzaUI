# Piscines : le bassin vide, en pierre (0-30) -> le carrelage se pose (22-60) -> l'eau monte (52-92) -> on plonge (100-112) -> sous l'eau (112-136) -> la nuit, le bassin allumé (139-160). Unité : m
exec(open('/home/user/ArzaUI/portfolio-sites/tools/atelier.py').read())
LX, LY, P0, P1 = 9.0, 3.6, 1.25, 1.75  # longueur, largeur, profondeurs ; bassin de x=0 à LX, y de -LY/2 à LY/2, margelle à z=0
prof = lambda x: P0 + (P1 - P0) * ss(2.6, 7.5, np.asarray(x, float)) if np.ndim(x) == 0 else P0 + (P1 - P0) * np.clip((x - 2.6) / 4.9, 0, 1) ** 2 * (3 - 2 * np.clip((x - 2.6) / 4.9, 0, 1))
DEH = []; DED = []
# --- terrasse : dalles de travertin autour du bassin
TR = matiere('travertin', 'travertine_wall' if False else 'marble_01', .30, .35, .004, val=1.0, sat=.75, teinte=(1, .93, .82), hasard=.10); g = np.random.default_rng(2)
def dalles(x0, x1, y0, y1, l, w_, z=0, m=TR, ep=.05):
    base = boite('dalle', (l - .006, w_ - .006, ep), m, .004, 2); base.hide_render = True; nx, ny = round((x1 - x0) / l), round((y1 - y0) / w_)
    for i in range(nx):
        for j in range(ny): o = copie(base); pose(o, (x0 + (i + .5) * l, y0 + (j + .5) * w_, z - ep / 2 + g.normal(0, .0008))); DEH.append(o)
dalles(-3.6, 14.4, LY / 2 + .35, LY / 2 + 5.15, .9, .6); dalles(-3.6, 14.4, -LY / 2 - 3.95, -LY / 2 - .35, .9, .6); dalles(-3.65, -.35, -LY / 2 - .35, LY / 2 + .35, .66, .614); dalles(LX + .35, LX + 5.3, -LY / 2 - .35, LY / 2 + .35, .66, .614)
MA_ = matiere('margelle', 'marble_01', .4, .25, .003, teinte=(1, .95, .87), sat=.6, val=1.08); 
for i in range(10): 
    for s in (-1, 1): o = boite('margelle', (LX / 10 - .005, .36, .06), MA_, .018, 4); o.location = ((i + .5) * LX / 10, s * (LY / 2 + .17), .0); DEH.append(o)
for i in range(5):
    for x in (-.17, LX + .17): o = boite('margelle', (.36, (LY + .70) / 5 - .005, .06), MA_, .018, 4); o.location = (x, -LY / 2 - .35 + (i + .5) * (LY + .70) / 5, .0); DEH.append(o)
# --- bassin : béton puis mosaïque qui se pose (front), joints clairs
BA = mat('bassin'); N, Lk, b = nl(BA); ge = N.new('ShaderNodeNewGeometry'); po = ge.outputs['Position']; T_ = .10
uvn = attr(N, 'uvb') if False else None; br = N.new('ShaderNodeTexBrick'); u_ = N.new('ShaderNodeUVMap'); Lk.new(u_.outputs[0], br.inputs['Vector']); br.offset = 0; br.squash = 1; br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = T_; br.inputs['Row Height'].default_value = T_; br.inputs['Mortar Size'].default_value = .004; br.inputs['Mortar Smooth'].default_value = .2; br.inputs['Bias'].default_value = 0
br.inputs['Color1'].default_value = (.030, .27, .31, 1); br.inputs['Color2'].default_value = (.085, .41, .43, 1); br.inputs['Mortar'].default_value = (.42, .56, .54, 1)
be = image_(N, Lk, vmul(N, Lk, po, .5), ph('concrete_floor_02')); sx = N.new('ShaderNodeSeparateXYZ'); Lk.new(po, sx.inputs[0]); FC = valeur(N, -3.); al = N.new('ShaderNodeTexWhiteNoise'); sn = N.new('ShaderNodeVectorMath'); sn.operation = 'SNAP'; Lk.new(u_.outputs[0], sn.inputs[0]); sn.inputs[1].default_value = (T_, T_, T_); Lk.new(sn.outputs[0], al.inputs['Vector']); c = ma(N, Lk, 'ADD', sx.outputs[0], ma(N, Lk, 'MULTIPLY', al.outputs[0], 1.6)); po_ = ma(N, Lk, 'LESS_THAN', c, FC.outputs[0])
Lk.new(melange(N, Lk, po_, melange(N, Lk, .5, be, (.52, .50, .46)), br.outputs[0]), b.inputs['Base Color']); Lk.new(plage(N, Lk, po_, 0, 1, .85, .16), b.inputs['Roughness']); Lk.new(ma(N, Lk, 'MULTIPLY', po_, .5), b.inputs['Coat Weight']); relief(N, Lk, b, ma(N, Lk, 'MULTIPLY', ma(N, Lk, 'SUBTRACT', 1., br.outputs['Fac']), po_), .6, .004)
def nappe(nom, V, U, nu, nv): o = objet(nom, np.asarray(V).reshape(-1, 3), grille(nu, nv, False), BA, uv=np.asarray(U).reshape(-1, 2)); return o
X = np.linspace(0, LX, 91); Y = np.linspace(-LY / 2, LY / 2, 9); fo_ = nappe('fond', [[(x, y, -prof(x)) for y in Y] for x in X], [[(x, y) for y in Y] for x in X], 91, 9)
for s in (-1, 1): Z = np.linspace(0, 1, 5); nappe('paroi', [[(x, s * LY / 2, -prof(x) * q) for q in (Z if s < 0 else Z)] for x in X], [[(x, -prof(x) * q) for q in Z] for x in X], 91, 5)
for x in (0, LX): nappe('about', [[(x, y, -prof(x) * q) for q in np.linspace(0, 1, 5)] for y in Y], [[(y, -prof(x) * q) for q in np.linspace(0, 1, 5)] for y in Y], 9, 5)
for i in range(4): h = .28 * (4 - i) + .0; o = boite('marche', (.34, LY - .002, P0 - .28 * (i + 0) - .16), BA, .004, 1); o.location = (.17 + .34 * i, 0, -P0 + (P0 - .28 * i - .16) / 2); me = o.data; uv = me.uv_layers.new(name='u') if not me.uv_layers else me.uv_layers[0]; [setattr(uv.data[k], 'uv', (me.vertices[me.loops[k].vertex_index].co.x, me.vertices[me.loops[k].vertex_index].co.y) if abs(me.polygons[k // 4].normal.z if k // 4 < len(me.polygons) else 1) > .5 else (me.vertices[me.loops[k].vertex_index].co.y, me.vertices[me.loops[k].vertex_index].co.z)) for k in range(len(me.loops))]
# --- eau : surface ondulée + milieu ; caustiques dessinées dans une texture de lumière
EA = mat('eau'); N, Lk, b = nl(EA); GL = N.new('ShaderNodeBsdfGlossy'); GL.inputs['Roughness'].default_value = .02; TR_ = N.new('ShaderNodeBsdfRefraction'); TR_.inputs['IOR'].default_value = 1.33; TR_.inputs['Roughness'].default_value = 0; TR_.inputs['Color'].default_value = (.80, .97, .97, 1); fr = N.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.33; mi = N.new('ShaderNodeMixShader'); Lk.new(fr.outputs[0], mi.inputs[0]); Lk.new(TR_.outputs[0], mi.inputs[1]); Lk.new(GL.outputs[0], mi.inputs[2]); tp = N.new('ShaderNodeBsdfTransparent'); tp.inputs[0].default_value = (.82, .97, .96, 1); lp = N.new('ShaderNodeLightPath'); m2 = N.new('ShaderNodeMixShader'); Lk.new(ma(N, Lk, 'MAXIMUM', lp.outputs['Is Shadow Ray'], lp.outputs['Is Diffuse Ray']), m2.inputs[0]); Lk.new(mi.outputs[0], m2.inputs[1]); Lk.new(tp.outputs[0], m2.inputs[2]); Lk.new(m2.outputs[0], N['Material Output'].inputs[0])
TE = valeur(N, 0.); q = coord(N); cb = N.new('ShaderNodeCombineXYZ'); Lk.new(TE.outputs[0], cb.inputs[2]); q = vadd(N, Lk, q, cb.outputs[0]); h1 = bruit(N, Lk, vmul(N, Lk, q, (1.1, 1.5, 1)), 1.5, 2, .5, .4); h2 = bruit(N, Lk, vmul(N, Lk, q, (1, 1.2, 1)), 5, 2, .5, .3); hh = ma(N, Lk, 'ADD', h1, ma(N, Lk, 'MULTIPLY', h2, .18)); bu = N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 1; bu.inputs['Distance'].default_value = .10; Lk.new(hh, bu.inputs['Height']); [Lk.new(bu.outputs[0], x_.inputs['Normal']) for x_ in (GL, TR_, fr)]
SU = objet('eau', [(0, -LY / 2, 0), (LX, -LY / 2, 0), (LX, LY / 2, 0), (0, LY / 2, 0)], [(0, 1, 2, 3)], EA, lisse=False)
VO = boite('milieu', (LX, LY, 1), mat('milieu')); N, Lk, b = nl(VO.data.materials[0]); N.remove(b); va = N.new('ShaderNodeVolumeAbsorption'); va.inputs[0].default_value = (.12, .74, .78, 1); va.inputs[1].default_value = .30; Lk.new(va.outputs[0], N['Material Output'].inputs['Volume'])
# caustiques : ajoutées à la couleur renvoyée par le bassin, sous le niveau de l'eau
N, Lk, b = nl(BA); TC = valeur(N, 0.); NI = valeur(N, -5.); FOR = valeur(N, 1.); cb = N.new('ShaderNodeCombineXYZ'); Lk.new(TC.outputs[0], cb.inputs[2]); q = vadd(N, Lk, vmul(N, Lk, po, (1, 1, .6)), cb.outputs[0]); nw = N.new('ShaderNodeTexNoise'); nw.inputs['Scale'].default_value = 1.6; nw.inputs['Detail'].default_value = 2; Lk.new(q, nw.inputs['Vector']); w1 = nw.outputs['Color']; q2 = vadd(N, Lk, q, vmul(N, Lk, w1, .55)); vo = N.new('ShaderNodeTexVoronoi'); vo.feature = 'SMOOTH_F1' if False else 'DISTANCE_TO_EDGE'; vo.voronoi_dimensions = '3D'; vo.inputs['Scale'].default_value = 2.4; Lk.new(q2, vo.inputs['Vector']); vo2 = N.new('ShaderNodeTexVoronoi'); vo2.feature = 'DISTANCE_TO_EDGE'; vo2.inputs['Scale'].default_value = 3.7; Lk.new(q2, vo2.inputs['Vector'])
k1 = ma(N, Lk, 'POWER', plage(N, Lk, vo.outputs[0], 0, .22, 1, 0), 3.); k2 = ma(N, Lk, 'POWER', plage(N, Lk, vo2.outputs[0], 0, .2, 1, 0), 3.); ka = ma(N, Lk, 'ADD', k1, ma(N, Lk, 'MULTIPLY', k2, .45)); ka = ma(N, Lk, 'MULTIPLY', ka, plage(N, Lk, ma(N, Lk, 'SUBTRACT', NI.outputs[0], sx.outputs[2]), 0, .25, 0, 1)); Lk.new(ma(N, Lk, 'MULTIPLY', ka, FOR.outputs[0]), b.inputs['Emission Strength']); b.inputs['Emission Color'].default_value = (.62, 1, .92, 1)
# --- décor : mur de pierre, bains de soleil, plantes
MU = matiere('muret', 'stone_wall' if False else 'rock_wall_10', .45, .9, .06, teinte=(1, .93, .82), sat=.7, val=1.25); o = boite('mur', (22, .4, 2.1), MU, .02, 2); o.location = (5, LY / 2 + 5.4, 1.05); DEH.append(o)
TI = matiere('teck', 'oak_veneer_01', .5, .3, val=.75); TO = mat('toile', (.80, .76, .68), .9); N, Lk, b = nl(TO); relief(N, Lk, b, bruit(N, Lk, vmul(N, Lk, coord(N), (1, 1, 1)), 220, 2), .3, .002)
def transat(x, y):
    e = vide('t'); e.location = (x, y, 0)
    for s in (-1, 1): o = boite('longeron', (1.95, .05, .07), TI, .01, 2); o.location = (0, s * .33, .28); o.parent = e; DEH.append(o)
    for dx in (-.8, .75):
        for s in (-1, 1): o = boite('pied', (.05, .05, .26), TI, .008, 2); o.location = (dx, s * .33, .13); o.parent = e; DEH.append(o)
    o = boite('matelas', (1.28, .64, .10), TO, .045, 5); o.location = (-.30, 0, .37); o.parent = e; DEH.append(o); o = boite('dossier', (.80, .64, .10), TO, .045, 5); o.location = (.66, 0, .60); o.rotation_euler = (0, -.62, 0); o.parent = e; DEH.append(o); e.rotation_euler.z = PI / 2 + PI; return e
for x in (3.0, 4.5, 6.0): transat(x, LY / 2 + 2.1)
m_, EV = monde(f=1., hdr=hdri('kloofendal_43d_clear_puresky'), rot=2.2); SO = soleil((-.45, -.55, .72), 5.0, (1, .94, .84), .010)
FEU_ = mat('feuille', (.05, .13, .035), .45)
def touffe(x, y, n_=70, h=1.1, gg=np.random.default_rng(9)):
    V, F = [], []
    for i in range(n_):
        a, l, pe_ = gg.uniform(0, 2 * PI), h * gg.uniform(.6, 1.1), gg.uniform(.25, .9); w0 = gg.uniform(.010, .022)
        for j in range(8): t = j / 7; r_ = l * pe_ * t; zz = l * (t - .55 * pe_ * t * t); w = w0 * (1 - t ** 3) + .001; k = len(V); V += [(x + r_ * math.cos(a) - w * math.sin(a), y + r_ * math.sin(a) + w * math.cos(a), zz), (x + r_ * math.cos(a) + w * math.sin(a), y + r_ * math.sin(a) - w * math.cos(a), zz)]; F += [(k - 2, k - 1, k + 1, k)] if j else []
    o = objet('touffe', V, F, FEU_); DEH.append(o)
for i in range(16): touffe(-3 + i * 1.12 + g.uniform(-.2, .2), LY / 2 + 4.75 + g.uniform(-.2, .2), 80, g.uniform(.8, 1.5))
# --- maison basse au bout du bassin, cyprès, haie
BL = mat('enduit', (.80, .765, .70), .9); N, Lk, b = nl(BL); relief(N, Lk, b, bruit(N, Lk, coord(N), 30, 5), .12, .01); XH = LX + 5.3
for d_, p_ in (((7, 1.7, 3.0), (XH + 3.5, -3.35, 1.5)), ((7, 2.2, 3.0), (XH + 3.5, 3.6, 1.5)), ((7.5, 9.6, .28), (XH + 3.2, .1, 3.12)), ((.2, 5.2, 3), (XH + 6.8, 0, 1.5)), ((7, 5.2, .02), (XH + 3.5, 0, .01))): o = boite('maison', d_, BL, .012, 2); o.location = p_; DEH.append(o)
VT = mat('vitre', (.01, .012, .014), .02, Coat_Weight=1.); N, Lk, b = nl(VT); tq = N.new('ShaderNodeBsdfTransparent'); tq.inputs[0].default_value = (.82, .86, .86, 1); gy = N.new('ShaderNodeBsdfGlossy'); gy.inputs['Roughness'].default_value = .01; ff = N.new('ShaderNodeFresnel'); ff.inputs[0].default_value = 1.7; mm = N.new('ShaderNodeMixShader'); Lk.new(ff.outputs[0], mm.inputs[0]); Lk.new(tq.outputs[0], mm.inputs[1]); Lk.new(gy.outputs[0], mm.inputs[2]); Lk.new(mm.outputs[0], N['Material Output'].inputs[0])
for i in range(4): o = boite('baie', (.02, 1.23, 2.62), VT, 0, 1); o.location = (XH + .10, -1.87 + i * 1.25, 1.33); o2 = boite('montant', (.06, .05, 2.66), mat('alu', (.03, .03, .032), .4), .004, 1); o2.location = (XH + .10, -2.49 + i * 1.25, 1.33)
o = boite('canape', (.9, 2.6, .42), TO, .08, 4); o.location = (XH + 3.6, .2, .30); o = boite('canape', (.25, 2.6, .75), TO, .08, 4); o.location = (XH + 4.0, .2, .46); o = boite('tableau', (.03, 1.3, .9), mat('toile2', (.35, .14, .06), .8), .003, 1); o.location = (XH + 6.67, .3, 1.75)
INT = [aire((XH + 3, -.8, 2.8), (XH + 3, -.8, 0), 2.5, 2.5, 1, (1, .70, .40)), aire((XH + 1.2, 1.2, 2.8), (XH + 1.2, 1.2, 0), 1.6, 1.6, 1, (1, .70, .40))]
FE2 = mat('cypres', (.02, .05, .015), .8); N, Lk, b = nl(FE2); q = coord(N); w_ = bruit(N, Lk, vmul(N, Lk, q, (1, 1, .5)), 7, 9, .8); Lk.new(rampe(N, Lk, w_, [(.34, (.003, .010, .004)), (.66, (.045, .085, .024))]), b.inputs['Base Color']); relief(N, Lk, b, w_, 1., .25); CY = []
for i in range(3):
    o = sphere('cypres', 1, FE2, 64); V = np.array([v.co for v in o.data.vertices]); zz = (V[:, 2] + 1) / 2; k = (1 - zz ** 2.2) ** .55 * (.55 + .45 * np.clip(zz * 6, 0, 1)); d = 1 + .30 * ondes(V[:, 2] * 9 + i * 3, np.arctan2(V[:, 1], V[:, 0]) * 2, i, 8, (1, 5)); L_ = np.hypot(V[:, 0], V[:, 1]) + 1e-6; bouge(o, np.stack([V[:, 0] / L_ * k * d * np.minimum(1, L_ * 3), V[:, 1] / L_ * k * d * np.minimum(1, L_ * 3), zz], -1)); o.hide_render = True; CY.append(o)
for i, (x, y, h_) in enumerate([(XH + 1, -6.3, 6.2), (XH + 3.0, -7.0, 7.4), (XH - .6, -5.6, 5.0), (XH + 8.5, -2, 8.0), (XH + 9, 2.4, 7.2), (XH + 1.4, 6.2, 7.0), (XH - .5, 7.6, 5.8), (XH + 4, 8, 8.4), (XH - 3, 8.6, 6.4), (XH + 5, -8.6, 6.8), (XH - 2.4, -6.4, 4.4)]): o = copie(CY[i % 3]); o.hide_render = False; pose(o, (x, y, -.1), (0, 0, i * 1.7), (h_ * .115, h_ * .115, h_))
for i in range(2): o = objet('haie', *(lambda V, F: (V, F))(*(lambda n_, k_: ([((a_ / (n_ - 1)) * 24 - 5, (-LY / 2 - 4.6 if i else LY / 2 + 6.4) + .55 * math.cos(b_ / (k_ - 1) * PI) * (1 + .1 * math.sin(a_ * 1.7)), 1.5 * math.sin(b_ / (k_ - 1) * PI) ** .5 * (1 + .06 * math.sin(a_ * 2.3) + .05 * math.sin(a_ * .9))) for a_ in range(n_) for b_ in range(k_)], grille(n_, k_, False)))(160, 14)), FE2)
X_, Y_ = (-99, -.2, LX + .2, 99), (-99, -LY / 2 - .2, LY / 2 + .2, 99); objet('pre', [(x, y, -.09) for x in X_ for y in Y_], [(i * 4 + j, i * 4 + 4 + j, i * 4 + 5 + j, i * 4 + 1 + j) for i in range(3) for j in range(3) if (i, j) != (1, 1)], FE2)
APP = [aire((-1.5 + 3.4 * i, LY / 2 + 5.05, .15), (-1.5 + 3.4 * i, LY / 2 + 5.3, 2), .5, .1, 1, (1, .66, .34)) for i in range(5)]
# --- nuit : lampes du bassin
LP = []
for x in (1.9, 4.5, 7.1): o = aire((x, LY / 2 - .04, -.62), (x, -2, -.9), .22, .22, 1, (.60, .95, 1)); LP.append(o); d = cyl('hublot', .10, .03, lueur('hublot', (.75, .98, 1), 1.), 32); d.rotation_euler = (PI / 2, 0, 0); d.location = (x, LY / 2 - .01, -.62); LP.append(d)
HU = [next(q_ for q_ in o.data.materials[0].node_tree.nodes if q_.type == 'EMISSION') for o in LP[1::2]]
if HAUT: CAM = camera([(0, (-1.75, -1.0, 2.05), (4.2, .12, -1.25), 21, 0, 9), (52, (-1.5, -.7, 1.75), (4.4, .10, -1.0), 21, 0, 9), (92, (-.9, -.25, .85), (5.4, .05, -.15), 22, 0, 9), (106, (.9, 0, .12), (7.0, 0, -.12), 22, 0, 9), (114, (2.0, 0, -.42), (8.5, 0, -.72), 21, 0, 9), (136, (4.6, .1, -.62), (10.5, .15, -.40), 21, 0, 9)]); CN = camera([(137, (-2.6, -1.9, 1.75), (4.6, .55, -.55), 21, 0, 9), (160, (-3.3, -2.3, 2.1), (4.4, .6, -.35), 21, 0, 9)])
else: CAM = camera([(0, (-2.0, -2.2, 1.9), (3.6, .25, -.85), 26, 0, 9), (52, (-1.7, -1.6, 1.6), (4.0, .2, -.7), 26, 0, 9), (92, (-1.0, -.5, .75), (5.4, .1, -.12), 25, 0, 9), (106, (.9, 0, .10), (7.0, 0, -.10), 24, 0, 9), (114, (2.0, 0, -.42), (8.5, 0, -.72), 22, 0, 9), (136, (4.6, .1, -.62), (10.5, .15, -.40), 22, 0, 9)]); CN = camera([(137, (-2.8, -2.9, 1.65), (3.6, .55, -.25), 25, 0, 9), (160, (-3.6, -3.3, 1.95), (3.4, .6, -.05), 25, 0, 9)])
def image(n):
    nuit = n >= 138; (CN if nuit else CAM)(n); FC.outputs[0].default_value = mel(-.2, 11., lin(16, 58, n)); h = mel(-P1 - .03, -.10, ss(50, 90, n)); sous = sc.camera.location.z < h
    SU.location.z = h; e = h + P1 + .02; VO.scale = (1, 1, max(.001, e)); VO.location = (LX / 2, 0, -P1 - .02 + e / 2 - .002); SU.hide_render = VO.hide_render = n < 50; TE.outputs[0].default_value = TC.outputs[0].default_value = n * .016; NI.outputs[0].default_value = h; FOR.outputs[0].default_value = 0 if n < 50 else .20 if nuit else mel(1.0, .55, ss(-1.6, -.4, h)) if not sous else .5
    BG.inputs[1].default_value = .055 if nuit else 1.; [setattr(o.data, 'energy', 260 if nuit else 40) for o in INT]; [setattr(o.data, 'energy', 26 if nuit else 0) for o in APP]; SO.data.energy = 0 if nuit else 5.; [setattr(o, 'hide_render', not nuit) for o in LP]
    for o in LP[::2]: o.data.energy = 60
    for q_ in HU: q_.inputs[1].default_value = 26
rendu(image)
