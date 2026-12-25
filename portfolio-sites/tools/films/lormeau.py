# Lormeau, couvreur : gouttes sur l'ardoise (0-34) -> le toit s'ouvre en couches (34-96) -> il se repose rang par rang (96-142) -> soleil (160). Maison : ../toit.py
exec(open('/home/user/ArzaUI/portfolio-sites/tools/atelier.py').read())
import random
src = open('/home/user/ArzaUI/portfolio-sites/tools/toit.py').read(); src = src[src.index('def mat('):src.index("# sol qui ne garde")]
T = dict(bpy=bpy, bmesh=bmesh, math=math, random=random, Matrix=Matrix, Vector=Vector, Euler=Euler, sc=sc, rnd=random.Random(4), os=os); exec(src, T); R, LT, S, zb, TH = T['R'], T['LT'], T['S'], T['zb'], T['TH']; M = T['M']
# ardoise : éclat naturel, bords clivés, mouillée au début
AR = M['ardoise']; N, Lk = AR.node_tree.nodes, AR.node_tree.links; b = N['Principled BSDF']; [Lk.remove(l) for k in ('Base Color', 'Normal') for l in list(b.inputs[k].links)]
al = alea(N); q = N.new('ShaderNodeCombineXYZ'); Lk.new(ma(N, Lk, 'MULTIPLY', al, 40.), q.inputs[0]); Lk.new(ma(N, Lk, 'MULTIPLY', al, 73.), q.inputs[1]); v = vadd(N, Lk, vmul(N, Lk, coord(N), 1.6), q.outputs[0]); im = image_(N, Lk, v, ph('slate_floor_03', 'Displacement', '1k'), True); f1 = bruit(N, Lk, vmul(N, Lk, v, (2, .6, 1)), 3, 8, .65)
c = rampe(N, Lk, ma(N, Lk, 'ADD', ma(N, Lk, 'MULTIPLY', f1, .6), ma(N, Lk, 'MULTIPLY', al, .42)), [(.22, (.018, .023, .032)), (.45, (.036, .045, .060)), (.62, (.058, .068, .084)), (.80, (.085, .092, .108))]); Lk.new(c, b.inputs['Base Color'])
n1 = relief(N, Lk, b, f1, .35, .012); relief(N, Lk, b, im, .5, .010, n1); MOU = valeur(N, 1.); Lk.new(ma(N, Lk, 'ADD', ma(N, Lk, 'MULTIPLY', MOU.outputs[0], -.30), plage(N, Lk, f1, .3, .7, .46, .62)), b.inputs['Roughness']); Lk.new(ma(N, Lk, 'MULTIPLY', MOU.outputs[0], .7), b.inputs['Coat Weight']); b.inputs['Coat Roughness'].default_value = .06
M['ecran'].node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .55
VI = M['verre'].node_tree.nodes['Principled BSDF']; VI.inputs['Emission Color'].default_value = (1, .56, .22, 1)
COU = {'chevron': 0, 'panne': 0, 'egout': 0, 'contre': .85, 'liteau': 1.25, 'a0.': 1.85, 'fen': 1.85}; EL = []
for o, m_, t, d, h, ro, dx in T['anim']:
    av = m_.translation.y < 0; nom = o.name; k = next((x for q_, x in COU.items() if nom.startswith(q_)), 0); vv = (m_.translation.z - zb) / (S * math.sin(TH)); EL.append((o, m_, av, k, vv, ro, nom.startswith('a0.'), m_.translation.x)); o.hide_render = False
NO = Vector((0, -math.sin(TH), math.cos(TH)))
for o, rl, c_ in T['ecr']: rl.hide_render = True; o.matrix_world = R[c_] @ Matrix.Translation((-LT / 2 if c_ == 0 else LT / 2, 0, 0)) @ Matrix.Diagonal((1 if c_ == 0 else -1, 1, 1, 1))
ISO = matiere('isolant', 'poly_wool_herringbone', 1., 0) if False else mat('isolant', (.72, .55, .26), .95); N, Lk, b = nl(ISO); q = coord(N); w_ = bruit(N, Lk, vmul(N, Lk, q, (1, 4, 1)), 7, 9, .75, .6); Lk.new(rampe(N, Lk, w_, [(.3, (.50, .33, .12)), (.7, (.86, .70, .40))]), b.inputs['Base Color']); relief(N, Lk, b, w_, 1., .05); IS = []
for i in range(10): x = -LT / 2 + .08 + (i + .5) * (LT - .16) / 10; o = boite('isolant', ((LT - .16) / 10 - .09, S - .22, .16), ISO, .03, 3); IS.append((o, R[0] @ Matrix.Translation((x, S / 2, -.02))))
# gouttes posées sur les ardoises du gros plan
EAU = mat('eau', (1, 1, 1), .0, Coat_Weight=1.); N, Lk, b = nl(EAU); g_ = N.new('ShaderNodeBsdfRefraction'); g_.inputs['IOR'].default_value = 1.33; g_.inputs['Roughness'].default_value = 0; gl = N.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .02; fr = N.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.45; x_ = N.new('ShaderNodeMixShader'); Lk.new(fr.outputs[0], x_.inputs[0]); Lk.new(g_.outputs[0], x_.inputs[1]); Lk.new(gl.outputs[0], x_.inputs[2]); Lk.new(x_.outputs[0], N['Material Output'].inputs[0])
GO = []; a = np.linspace(0, PI / 2, 9); gb = objet('goutte', *(lambda V, F: (V, F[:, ::-1]))(*tour([(max(1e-3, math.sin(t)), .36 * math.cos(t)) for t in a], 20)), EAU); gb.hide_render = True; g = np.random.default_rng(5); CX, CV = -1.0, 1.35
for i in range(800):
    u_, v_ = CX + g.normal(0, .55), CV + g.normal(0, .62); t = g.choice([.0035, .005, .007, .011], p=[.45, .32, .17, .06]) * g.uniform(.8, 1.25); rg = (v_ + .16) % .118 / .118; o = copie(gb); m_ = R[0] @ Matrix.Translation((u_, v_, .1475 + (1 - rg) * .0070 - .002)) @ Matrix.Diagonal((t, t * g.uniform(1, 1.7), t, 1)); o.matrix_world = m_; GO.append((o, m_))
# sol et lointain
HB = matiere('pre', 'leafy_grass', .45, .6, .1, coo='Object', res='1k', val=.7, sat=1.1, teinte=(.50, .95, .30)) ; bpy.ops.mesh.primitive_plane_add(size=400); bpy.context.object.data.materials.append(HB); FEU = mat('feuillage', (.030, .055, .018), .8); N, Lk, b = nl(FEU); q = coord(N); w_ = bruit(N, Lk, q, 4, 9, .8); Lk.new(rampe(N, Lk, w_, [(.35, (.008, .018, .006)), (.65, (.06, .10, .025))]), b.inputs['Base Color']); relief(N, Lk, b, w_, 1., .25); HA = []
for i in range(40):
    o = sphere('arbre', 1, FEU, 48) if i < 4 else copie(HA[i % 4]); V = np.array([v.co for v in o.data.vertices]) if i < 4 else None
    if i < 4: bouge(o, V * (1 + .16 * ondes(V[:, 0] * 2 + i, V[:, 1] * 2, i, 6, (1, 3)) + .10 * ondes(V[:, 2] * 3, V[:, 0] * 3 + i, i + 7, 8, (2, 7)))[:, None])
    an_ = math.radians(g.uniform(35, 155)); di = g.uniform(60, 120); t = g.uniform(4, 7); pose(o, (di * math.cos(an_), di * math.sin(an_), t * .8), (0, 0, g.uniform(0, 6)), (t, t, t * g.uniform(.6, .9))); HA.append(o)
m1, e1 = monde(f=.9, hdr=hdri('kloofendal_overcast_puresky'), rot=1.2); e2 = WN.new('ShaderNodeTexEnvironment'); e2.image = bpy.data.images.load(hdri(K.get('hdr', 'industrial_sunset_puresky'))); m2 = WN.new('ShaderNodeMapping'); WL.new(coord(WN, 'Generated'), m2.inputs[0]); m2.inputs['Rotation'].default_value = (0, 0, float(K.get('ciel', .6))); WL.new(m2.outputs[0], e2.inputs[0]); mx = WN.new('ShaderNodeMix'); mx.data_type = 'RGBA'; WL.new(e1.outputs[0], mx.inputs[6]); WL.new(e2.outputs[0], mx.inputs[7]); WL.new(mx.outputs[2], BG.inputs[0])
SO = soleil((-.80, -.55, .34), 0, (1, .66, .36), .02); FI = aire((-5, 1.0, 6.5), (-1.0, -1.45, 3.2), 5, 1.2, 0, (.80, .88, 1))
VM = Vector((0, math.cos(TH), math.sin(TH))); C0 = Vector((CX, -(4.4 / 2 + .30) + CV * math.cos(TH), zb + CV * math.sin(TH))) + NO * .15
if HAUT: CAM = camera([(0, C0 - VM * 1.05 + NO * .34 + Vector((.10, 0, 0)), C0 + VM * .75 + NO * .22, 32, 1.0, 2.4), (18, C0 - VM * 1.7 + NO * .95 + Vector((-.2, 0, 0)), C0 + VM * .55 + NO * .1, 32, 1.9, 2.8), (40, (-5.4, -9.2, 6.4), (-.1, -1.0, 3.5), 36, 0, 6), (62, (-7.4, -11.0, 5.4), (.0, -1.75, 4.05), 34, 0, 9), (96, (-6.3, -12.0, 5.0), (.05, -1.7, 4.0), 34, 0, 9), (128, (-7.0, -12.6, 4.6), (0, -.8, 3.5), 34, 0, 9), (160, (-9.6, -12.6, 3.2), (0, -.3, 3.55), 34, 0, 9)])
else: CAM = camera([(0, C0 - VM * .95 + NO * .26 + Vector((-.25, 0, 0)), C0 + VM * .95 + NO * .30 + Vector((-.35, 0, 0)), 34, .95, 2.4), (18, C0 - VM * 1.7 + NO * .95 + Vector((-.6, 0, 0)), C0 + VM * .5 + NO * .1 + Vector((-.6, 0, 0)), 34, 1.9, 2.8), (40, (-4.6, -7.8, 5.9), (-1.3, -1.0, 3.3), 34, 0, 6), (62, (-6.0, -8.4, 4.7), (-1.6, -1.6, 3.95), 32, 0, 9), (96, (-5.0, -9.0, 4.4), (-1.6, -1.6, 3.9), 32, 0, 9), (128, (-5.9, -9.0, 4.0), (-1.7, -.8, 3.3), 33, 0, 9), (160, (-7.6, -8.2, 2.7), (-1.5, -.2, 3.2), 34, 0, 9)])
ETI = [('ardoise', 1.85, .62, 9), ('liteaux', 1.25, .62, 0), ('ecran', .45, .62, 0), ('isolant', -.02, .5, 0), ('charpente', 0, .10, 0)]
def image(n):
    ou = ss(32, 60, n); cl = lambda t0, d: 1 - ss(96 + t0, 96 + t0 + d, n) if n > 60 else 1.
    for o, m_, av, k, vv, ro, ard, x in EL:
        if not av: o.matrix_world = m_; continue
        if ard:
            t0 = 14 + vv * 22 + abs(x) * .5; d = ss(34 + (1 - vv) * 8, 56 + (1 - vv) * 4, n) * cl(t0, 9); f_ = (4 * d * (1 - d) if n > 96 else 2.4 * d * (1 - d)); o.matrix_world = Matrix.Translation(NO * (k * d) + Vector((0, 0, .18 * f_))) @ m_ @ Euler((ro[0] * .5 * f_, ro[1] * .25 * f_, ro[2] * .2 * f_)).to_matrix().to_4x4()
        else: t0 = {.85: 5, 1.25: 9}.get(k, 14); o.matrix_world = Matrix.Translation(NO * (k * ou * cl(t0 + (vv * 5 if k == 1.25 else 0), 9))) @ m_
    o, rl, _ = T['ecr'][0]; o.matrix_world = Matrix.Translation(NO * (.45 * ou * cl(0, 9))) @ R[0] @ Matrix.Translation((-LT / 2, 0, 0))
    for i, (o, m_) in enumerate(IS): o.matrix_world = m_
    for o, m_ in GO: o.hide_render = n > 33
    for o, m_ in T['fait']: o.matrix_world = Matrix.Translation(Vector((0, 0, .9 * ou * cl(36, 9)))) @ m_
    j = ss(100, 150, n); MOU.outputs[0].default_value = 1 - ss(22, 48, n); mx.inputs[0].default_value = j; BG.inputs[1].default_value = mel(.80, .60, j); SO.data.energy = 3.5 * j; FI.data.energy = 70 * (1 - ss(16, 40, n)); VI.inputs['Emission Strength'].default_value = 1.6 * j
    CAM(n)
    if n % 3 == 0: [projette(e, n, (R[0] @ Vector((-LT / 2 + .25 if HAUT else LT / 2 - .3, S * vy, .1))) + NO * (h * ou * cl({1.85: 14, 1.25: 9, .45: 0}.get(h, 0), 9))) for e, h, vy, _ in ETI]
rendu(image)
