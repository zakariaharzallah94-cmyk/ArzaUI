# Montre « Tierce » entièrement modelée ici : blender -b --factory-startup -P tierce.py -- --travail <dossier de tierce-pieces.py> --plan A|C|P --fmt large|haut --images 0-108[:pas] --l 1600 --ech 16 --sortie <dossier> [--boucle 1] [--cadran saumon|nuit|celadon] [--voir nom]
# A (0-108) : la montre, le cadran, plongée vers le rubis du balancier. C (90-231) : rouages, puis montre éclatée.
import os, sys
exec(open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('-P') + 1])), 'chocolat.py')).read().split('# ---------- plan A')[0])
TR = K['travail']; J = json.load(open(f'{TR}/pieces.json')); POS = {k: tuple(v) for k, v in J['pos'].items()}; B = POS['B']; TEINTE = K.get('cadran', 'saumon')
# ---------- matières ----------
def tex(nom, arr, donnees=True):
    n = arr.shape[0]; im = bpy.data.images.new(nom, n, n, float_buffer=True, is_data=donnees); a = np.ones((n, n, 4), np.float32); a[..., :3] = arr[::-1, :, None]; im.pixels.foreach_set(a.ravel()); im.update(); return im
def image_(N, Lk, im, demi=.9):
    m = N.new('ShaderNodeMapping'); Lk.new(N.new('ShaderNodeTexCoord').outputs['Object'], m.inputs[0]); m.inputs['Scale'].default_value = (.5 / demi, .5 / demi, 1); m.inputs['Location'].default_value = (.5, .5, 0); t = N.new('ShaderNodeTexImage'); t.image = im; t.interpolation = 'Cubic'; t.extension = 'CLIP'; Lk.new(m.outputs[0], t.inputs[0]); return t.outputs[0]
def metal(nom, base, ru, aniso=0., grain=0.):
    m, N, Lk, b = mat(nom, base, ru, Metallic=1.)
    if aniso: b.inputs['Anisotropic'].default_value = aniso; t = N.new('ShaderNodeTangent'); t.direction_type = 'RADIAL'; t.axis = 'Z'; Lk.new(t.outputs[0], b.inputs['Tangent'])
    if grain:
        g = N.new('ShaderNodeTexCoord').outputs['Object']; l = N.new('ShaderNodeVectorMath'); l.operation = 'LENGTH'; Lk.new(vmul(N, Lk, g, (1, 1, 0)), l.inputs[0]); c = N.new('ShaderNodeCombineXYZ'); Lk.new(l.outputs['Value'], c.inputs[0]); relief(N, Lk, b, bruit(N, Lk, c.outputs[0], 160, 3), grain, .004)
    return m
def cotes(nom, base, ru=.24, ang=.62, pas=.092):  # côtes de Genève
    m, N, Lk, b = mat(nom, base, ru, Metallic=1.); g = N.new('ShaderNodeTexCoord').outputs['Object']; v = N.new('ShaderNodeMapping'); Lk.new(g, v.inputs[0]); v.inputs['Rotation'].default_value = (0, 0, ang); z = N.new('ShaderNodeSeparateXYZ'); Lk.new(v.outputs[0], z.inputs[0])
    f = math_(N, Lk, 'FRACT', math_(N, Lk, 'DIVIDE', z.outputs[0], pas)); h = math_(N, Lk, 'POWER', math_(N, Lk, 'SUBTRACT', f, .5), 2); n = relief(N, Lk, b, h, 1., .030); fin = bruit(N, Lk, vmul(N, Lk, v.outputs[0], (30, 2.4, 1)), 9, 4); relief(N, Lk, b, fin, .10, .004, n)
    c = N.new('ShaderNodeMix'); c.data_type = 'RGBA'; Lk.new(f, c.inputs[0]); c.inputs[6].default_value = (*[x * .84 for x in base], 1); c.inputs[7].default_value = (*[min(1, x * 1.10) for x in base], 1); Lk.new(c.outputs[2], b.inputs['Base Color']); return m
ACI = metal('acier', (.74, .745, .755), .085); BRO = metal('brosse', (.66, .665, .68), .27, .75, .25); LAI = metal('laiton', (.93, .665, .34), .20, .6, .22); LAP = metal('laiton poli', (.95, .70, .38), .10); BLE = metal('bleui', (.030, .066, .36), .14); BLN = metal('bleui mat', (.030, .066, .34), .24, .6)
PON = cotes('ponts', (.80, .735, .615)); ANG = metal('anglage', (.90, .845, .74), .06); OR_ = metal('or rose', (.93, .60, .38), .12); SOL = metal('soleil', (.72, .72, .73), .22, .85, .2)
RUB, _, _, rb_ = mat('rubis', (.60, .0, .040), .03, Transmission_Weight=.70, IOR=1.60); rb_.inputs['Emission Color'].default_value = (.7, .0, .04, 1); rb_.inputs['Emission Strength'].default_value = .05
def platine():
    m, N, Lk, b = mat('platine', (.76, .70, .59), .25, Metallic=1.); h = image_(N, Lk, tex('perlage', np.load(f'{TR}/perlage.npy'))); relief(N, Lk, b, h, .40, .007); r = N.new('ShaderNodeMapRange'); Lk.new(h, r.inputs[0]); r.inputs[3].default_value = .62; r.inputs[4].default_value = 1.25; c = N.new('ShaderNodeVectorMath'); c.operation = 'SCALE'; c.inputs[0].default_value = (.76, .70, .59); Lk.new(r.outputs[0], c.inputs['Scale']); Lk.new(c.outputs[0], b.inputs['Base Color']); return m
COUL = dict(saumon=((.88, .43, .265), (.030, .034, .055)), nuit=((.030, .062, .17), (.80, .78, .72)), celadon=((.33, .50, .43), (.030, .040, .045)))
def cadran_mat(t):
    base, encre = COUL[t]; m, N, Lk, b = mat('cadran', base, .24, Metallic=.93, Coat_Weight=.45, Coat_Roughness=.20, Coat_IOR=1.4); h = image_(N, Lk, tex('relief', np.load(f'{TR}/relief.npy'))); relief(N, Lk, b, h, 1., .0085)
    im = bpy.data.images.load(f'{TR}/impression.png'); im.colorspace_settings.name = 'Non-Color'; k = image_(N, Lk, im); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; Lk.new(k, x.inputs[0]); r = N.new('ShaderNodeMapRange'); Lk.new(h, r.inputs[0]); r.inputs[3].default_value = .66; r.inputs[4].default_value = 1.16; c = N.new('ShaderNodeVectorMath'); c.operation = 'SCALE'; c.inputs[0].default_value = base; Lk.new(r.outputs[0], c.inputs['Scale']); Lk.new(c.outputs[0], x.inputs[6]); x.inputs[7].default_value = (*encre, 1); Lk.new(x.outputs[2], b.inputs['Base Color']); Lk.new(math_(N, Lk, 'SUBTRACT', .93, math_(N, Lk, 'MULTIPLY', k, .9)), b.inputs['Metallic']); return m
def verre():
    m = bpy.data.materials.new('saphir'); m.use_nodes = True; N, Lk = m.node_tree.nodes, m.node_tree.links; N.remove(N['Principled BSDF']); t, g, x, f = [N.new('ShaderNode' + q) for q in ('BsdfTransparent', 'BsdfGlossy', 'MixShader', 'Fresnel')]; t.inputs[0].default_value = (.985, .99, .995, 1); g.inputs['Roughness'].default_value = .02; f.inputs[0].default_value = 1.45; v = N.new('ShaderNodeNewGeometry'); Lk.new(math_(N, Lk, 'MULTIPLY', math_(N, Lk, 'MULTIPLY', f.outputs[0], .30), math_(N, Lk, 'SUBTRACT', 1, v.outputs['Backfacing'])), x.inputs[0]); Lk.new(t.outputs[0], x.inputs[1]); Lk.new(g.outputs[0], x.inputs[2]); Lk.new(x.outputs[0], N['Material Output'].inputs['Surface']); return m
def cuir():
    m, N, Lk, b = mat('cuir', (.011, .015, .027), .50, Specular_IOR_Level=.34); g = N.new('ShaderNodeTexCoord').outputs['Object']; v = N.new('ShaderNodeTexVoronoi'); v.feature = 'SMOOTH_F1'; Lk.new(g, v.inputs['Vector']); v.inputs['Scale'].default_value = 46; n = relief(N, Lk, b, v.outputs['Distance'], .22, .012); relief(N, Lk, b, bruit(N, Lk, g, 9, 5), .25, .02, n); return m
# ---------- formes ----------
def forme(nom, L_, ep, bis, m, m2=None, c=(0, 0), z=0., res=2):
    cu = bpy.data.curves.new(nom, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = ep / 2 - bis; cu.bevel_depth = bis; cu.bevel_resolution = res; cu.offset = -bis
    for l in L_: s = cu.splines.new('POLY'); s.points.add(len(l) - 1); s.points.foreach_set('co', np.array([(x, y, 0, 1) for x, y in l], np.float32).ravel()); s.use_cyclic_u = True
    o = bpy.data.objects.new(nom, cu); sc.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(m)
    if m2:
        me.materials.append(m2); nz = np.zeros(len(me.polygons) * 3, np.float32); me.polygons.foreach_get('normal', nz); me.polygons.foreach_set('material_index', (np.abs(nz.reshape(-1, 3)[:, 2]) < .985).astype(np.int32))
    o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); o.location = (*c, z); return o
def revol(nom, P, m, c=(0, 0), z=0., n=220, arete=.5):
    V, F = tour(P, n); o = objet(nom, V, F, m); o.location = (*c, z)
    me = o.data; bm_ = me.attributes.new('sharp_edge', 'BOOLEAN', 'EDGE') if 'sharp_edge' not in me.attributes else me.attributes['sharp_edge']; me.set_sharp_from_angle(angle=arete); return o
def ferme(P): return P + [P[0]]
def lie(o, p): o.parent = p; return o
def vide(nom): o = bpy.data.objects.new(nom, None); sc.collection.objects.link(o); return o
ET = {k: vide(k) for k in ('saphir', 'lunette', 'aiguilles', 'cadran', 'balancier', 'ponts', 'rouage', 'platine', 'boite', 'fond')}
ECL = dict(saphir=2.05, lunette=1.78, aiguilles=1.44, cadran=1.16, balancier=.80, ponts=.36, rouage=.08, platine=-.22, boite=-.72, fond=-1.22)
PI2 = 2 * PI
def arc(cx, cz, r, a0, a1, n=8): return [(cx + r * math.cos(a), cz + r * math.sin(a)) for a in np.linspace(a0, a1, n)]
# saphir bombé
a = np.linspace(0, 1, 40); lie(revol('saphir', [(max(1e-3, .866 * t), .312 - .022 * t * t) for t in a], verre()), ET['saphir'])
# lunette
lie(revol('lunette', ferme([(.868, .165), (.976, .165)] + arc(.972, .180, .012, -PI / 2, .3) + arc(.94, .20, .046, .1, PI / 2 - .25, 14) + arc(.892, .284, .010, PI / 2 - .3, PI) + [(.868, .270)]), ACI), ET['lunette']); lie(revol('rehaut', [(.868, .268), (.822, .222), (.822, .218), (.868, .218)], BRO), ET['lunette'])
# cadran et guichet
cad = lie(forme('cadran', [[(.868 * math.cos(t), .868 * math.sin(t)) for t in np.linspace(0, PI2, 360, False)], [(B[0] + .222 * math.cos(t), B[1] + .222 * math.sin(t)) for t in np.linspace(0, PI2, 200, False)]], .018, .0015, cadran_mat(TEINTE), z=.205), ET['cadran'])
lie(revol('guichet', ferme([(.216, .196), (.240, .196), (.241, .216)] + arc(.234, .217, .007, 0, PI - .9, 8) + [(.218, .203)]), ACI, B), ET['cadran'])
def baton(x, y, an, lo, la, h=.017, m=ACI):
    q = [(-la / 2, -lo / 2, 0), (la / 2, -lo / 2, 0), (la / 2, lo / 2, 0), (-la / 2, lo / 2, 0)]; e = la * .42; V = q + [(p[0] * .96, p[1] * .985, h * .55) for p in q] + [(0, -lo / 2 + e, h), (0, lo / 2 - e, h)]; F4_ = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (5, 6, 9, 8), (7, 4, 8, 9)]; F3 = [(4, 5, 8), (6, 7, 9)]
    me = bpy.data.meshes.new('baton'); me.from_pydata(V, [], F4_ + F3); me.materials.append(m); o = bpy.data.objects.new('baton', me); sc.collection.objects.link(o); o.location = (x, y, .213); o.rotation_euler = (0, 0, an); return lie(o, ET['cadran'])
for i in range(12):
    t = PI2 * i / 12
    if i == 6: continue
    for d in ((-.021, .021) if i == 0 else (0,)): baton(.728 * math.sin(t) + d * math.cos(t), .728 * math.cos(t) - d * math.sin(t), -t, .092, .024)
# aiguilles feuille, bleuies
def aiguille(lo, la, z, an):
    n = 60; t = np.linspace(0, 1, n); w = la * np.sin(PI * t ** .80) ** 1.25 + .0075 * (1 - t) + .0006; y = -.0 + lo * t; h = .004 + .010 * (w / la) ** .8; V = np.concatenate([np.stack([-w, y, 0 * t], -1), np.stack([0 * t, y, h], -1), np.stack([w, y, 0 * t], -1)]); i = np.arange(n - 1); F = np.concatenate([np.stack([i, i + n, i + n + 1, i + 1], -1), np.stack([i + n, i + 2 * n, i + 2 * n + 1, i + n + 1], -1), np.stack([i + 2 * n, i, i + 1, i + 2 * n + 1], -1)]); o = objet('aiguille', V, F[:, ::-1], ACI if TEINTE == 'nuit' else BLE, lisse=False); o.location = (0, 0, z); o.rotation_euler = (0, 0, -an); return lie(o, ET['aiguilles'])
aiguille(.43, .036, .226, PI2 * (10 + 8.5 / 60) / 12); aiguille(.70, .029, .241, PI2 * 8.5 / 60); lie(revol('canon', [(.001, .262), (.018, .262), (.022, .258), (.022, .250), (.042, .249), (.044, .240), (.046, .222), (.001, .222)], ACI if TEINTE == 'nuit' else BLE), ET['aiguilles']); lie(revol('goupille', [(.001, .270), (.011, .268), (.013, .262)], ACI), ET['aiguilles'])
# platine et mouvement
g_ = J['pieces']; lie(forme('platine', g_['platine'], .06, .004, platine(), ANG, z=-.03), ET['platine']); lie(revol('fondbal', [(.001, -.055), (.24, -.055)], metal('creux', (.55, .51, .44), .34, .5, .3), B), ET['platine'])
def visser(x, y, z, p, e=1.): o = forme('vis', g_['vis'], .012, .0022, BLE); o.scale = (e, e, 1); o.location = (x, y, z); o.rotation_euler = (0, 0, rnd.uniform(0, 3)); lie(o, p); d = revol('visf', [(.001, z - .003), (.0245 * e, z - .003), (.0245 * e, z - .012)], BLE, (x, y), 0, 40); return lie(d, p)
def rubis(x, y, z, p, r=.026, chaton=True):
    lie(revol('rubis', ferme([(r * .22, 0), (r * .34, .0035), (r * .62, .0052), (r * .9, .004), (r, 0), (r, -.010), (r * .22, -.010)]), RUB, (x, y), z, 60), p); lie(revol('pivot', [(.0006, .002), (r * .17, .001), (r * .20, -.004), (r * .2, -.03)], ACI, (x, y), z, 32), p)
    if chaton: lie(revol('chaton', ferme([(r, -.010), (r, .0005), (r + .0015, .003), (r + .0065, .003), (r + .008, .0005), (r + .008, -.010)]), OR_, (x, y), z, 72), p)
ZP = .108; HP = ZP + .015
for k, c in (('pont_barillet', 'pb'), ('pont_rouage', 'pt'), ('pont_ancre', 'pa')):
    lie(forme(k, g_[k], .030, .0055, PON if c != 'pa' else BRO, ANG if c != 'pa' else ACI, z=ZP), ET['ponts']); [visser(x, y, HP - .003, ET['ponts']) for x, y in J['vis'][c]]; [rubis(x, y, HP - .002, ET['ponts'], .026 if c != 'pa' else .018, c != 'pa') for x, y in J['rubis'][c]]
def mobile(cle, c, z, ep, m, m2, pig=0., n=10):
    p = vide('m_' + cle); p.location = (*c, 0); lie(p, ET['rouage']); lie(forme(cle, g_[cle], ep, .0018, m, m2, z=z), p); lie(revol('axe', [(.0095, -.0), (.0095, .10)], ACI, n=24), p)
    if pig: a = np.linspace(0, PI2, n * 8, False); lie(forme('pignon', [[((pig * (.80 + .2 * (math.sin(n * t) > -.2))) * math.cos(t), (pig * (.80 + .2 * (math.sin(n * t) > -.2))) * math.sin(t)) for t in a]], .030, .001, ACI, z=z - .022), p)
    return p
MO = dict(barillet=mobile('barillet', POS['BA'], .036, .050, LAI, LAP), centre=mobile('centre', POS['C0'], .078, .012, LAI, LAP, .052, 12), moyenne=mobile('moyenne', POS['T3'], .054, .012, LAI, LAP, .036), seconde=mobile('seconde', POS['F4'], .084, .011, LAI, LAP, .034), echappement=mobile('echappement', POS['E5'], .056, .011, BLN, ACI, .028, 8), ancre=mobile('ancre', POS['P6'], .066, .011, SOL, ACI))
ro = vide('m_rochet'); ro.location = (*POS['BA'], 0); lie(ro, ET['ponts']); lie(forme('rochet', g_['rochet'], .018, .0025, SOL, ACI, z=.116), ro); lie(revol('noyau', [(.001, .130), (.052, .130), (.056, .126), (.056, .10)], ACI, n=80), ro); visser(*POS['BA'], .139, ET['ponts'], 1.5)
# balancier, spiral, coq
bal = vide('m_bal'); bal.location = (*B, 0); lie(bal, ET['balancier']); lie(forme('balancier', g_['balancier'], .024, .0035, OR_, LAP, z=.112), bal); lie(revol('axe', [(.0095, .04), (.0095, .16)], ACI, n=24), bal); lie(revol('plateau', [(.001, .088), (.030, .088), (.030, .080), (.001, .080)], RUB, n=48), bal)
for i in range(12):
    t = PI2 * (i + .5) / 12; o = revol('masse', [(.001, .012), (.0065, .012), (.008, .010), (.008, 0)], LAP, n=20); o.rotation_euler = (0, PI / 2, t) if False else Vector((math.cos(t), math.sin(t), 0)).to_track_quat('Z', 'Y').to_euler(); o.location = (.204 * math.cos(t), .204 * math.sin(t), .112); lie(o, bal)
NS = 900; TS = np.linspace(0, 1, NS); sp_ = objet('spiral', np.zeros((NS * 4, 3)), np.concatenate([np.stack([np.arange(NS - 1) * 4 + i, np.arange(NS - 1) * 4 + (i + 1) % 4, np.arange(1, NS) * 4 + (i + 1) % 4, np.arange(1, NS) * 4 + i], -1) for i in range(4)]), BLE, lisse=False); sp_.location = (*B, 0); lie(sp_, ET['balancier'])
def spiral(phi):
    tours = 11 * PI2; t = TS * tours + phi * (1 - TS) + 2.6; r = .026 + (.118 - .026) * TS + .004 * phi * TS * (1 - TS); d = .0011; q = []
    for s, h in ((-1, .139), (1, .139), (1, .150), (-1, .150)): q.append(np.stack([(r + s * d) * np.cos(t), (r + s * d) * np.sin(t), np.full(NS, h)], -1))
    sp_.data.vertices.foreach_set('co', np.stack(q, 1).astype(np.float32).ravel()); sp_.data.update()
lie(forme('coq', g_['coq'], .026, .0055, PON, ANG, z=.176), ET['balancier']); [visser(x, y, .186, ET['balancier'], 1.15) for x, y in J['vis']['coq']]; rubis(*B, .188, ET['balancier'], .026); lie(revol('pied', [(.10, .02), (.10, .165)], ANG, (-.56, -.42), n=60), ET['balancier'])
# boîte, cornes, couronne, fond
lie(revol('carrure', ferme([(.858, -.118), (.955, -.118)] + arc(.975, -.095, .020, -PI / 2, 0, 5) + arc(.975, .135, .022, 0, PI / 2, 5) + [(.955, .165), (.858, .165)]), BRO), ET['boite']); lie(revol('filet', ferme(arc(.984, .150, .013, -.9, PI / 2 + .4, 8) + [(.962, .150)]), ACI), ET['boite'])
def chaikin(P, k=3):
    for _ in range(k): P = [q for i in range(len(P)) for q in (tuple(.75 * np.array(P[i]) + .25 * np.array(P[(i + 1) % len(P)])), tuple(.25 * np.array(P[i]) + .75 * np.array(P[(i + 1) % len(P)])))]
    return P
CORNE = chaikin([(.72, .135), (.93, .150), (1.10, .110), (1.225, .015), (1.285, -.110), (1.275, -.185), (1.215, -.185), (1.140, -.120), (1.0, -.105), (.72, -.105)])
for sx in (-1, 1):
    for sy in (-1, 1):
        o = forme('corne', [CORNE], .125, .012, ACI, BRO); o.matrix_world = Matrix.Translation((sx * .572, 0, 0)) @ Matrix(((0, 0, 1, 0), (sy, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))); lie(o, ET['boite'])
co = forme('couronne', [[((.086 + .006 * (math.sin(38 * t) > 0)) * math.cos(t), (.086 + .006 * (math.sin(38 * t) > 0)) * math.sin(t)) for t in np.linspace(0, PI2, 304, False)]], .095, .008, ACI); co.rotation_euler = (0, PI / 2, 0); co.location = (1.065, 0, .02); lie(co, ET['boite']); o = revol('tube', [(.03, .98), (.03, 1.03)], ACI, n=30); o.rotation_euler = (0, PI / 2, 0); o.location = (0, 0, .02); lie(o, ET['boite'])
def fond_mat():
    m, N, Lk, b = mat('fond', (.70, .70, .715), .24, Metallic=1., Anisotropic=.8); t = N.new('ShaderNodeTangent'); t.direction_type = 'RADIAL'; t.axis = 'Z'; Lk.new(t.outputs[0], b.inputs['Tangent']); im = bpy.data.images.load(f'{TR}/gravure.png'); im.colorspace_settings.name = 'Non-Color'; k = image_(N, Lk, im); g = N.new('ShaderNodeTexCoord').outputs['Object']; l = N.new('ShaderNodeVectorMath'); l.operation = 'LENGTH'; Lk.new(vmul(N, Lk, g, (1, 1, 0)), l.inputs[0]); c = N.new('ShaderNodeCombineXYZ'); Lk.new(l.outputs['Value'], c.inputs[0]); n = relief(N, Lk, b, bruit(N, Lk, c.outputs[0], 190, 3), .16, .004); q = N.new('ShaderNodeBump'); q.invert = True; q.inputs['Strength'].default_value = 1; q.inputs['Distance'].default_value = .012; Lk.new(k, q.inputs['Height']); Lk.new(n, q.inputs['Normal']); Lk.new(q.outputs[0], b.inputs['Normal']); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; Lk.new(k, x.inputs[0]); x.inputs[6].default_value = (.70, .70, .715, 1); x.inputs[7].default_value = (.20, .20, .215, 1); Lk.new(x.outputs[2], b.inputs['Base Color']); return m
fo = lie(revol('fond', [(.001, 0), (.80, 0), (.835, -.010), (.875, -.026), (.90, -.028), (.90, -.05), (.001, -.05)][::-1], fond_mat()), ET['fond']); fo.rotation_euler = (PI, 0, 0); fo.location = (0, 0, -.168); lie(revol('filetfond', ferme(arc(.835, -.146, .012, 0, PI2, 14)[:-1]), ACI), ET['fond']) if False else None
# bracelet
BR = []; CUI = cuir(); FIL = mat('fil', (.10, .115, .15), .7)[0]
def bracelet(sy, lo):
    ns, nc = 260, 44; s = np.linspace(0, 1, ns)[:, None]; d = s * lo; cou = lambda d: (1.055 + 1.9 * np.sin(np.clip(d / 1.9, 0, PI / 2 * .98)), -.075 - 1.9 * (1 - np.cos(np.clip(d / 1.9, 0, PI / 2 * .98)))); y, z = cou(d); ty, tz = np.cos(d / 1.9), -np.sin(d / 1.9); c = (np.arange(nc) / nc * PI2)[None]; la = .497 - .085 * s; ep = .058 + .024 * np.exp(-d / .22) - .012 * s; cs, si = np.cos(c), np.sin(c); X = la * np.sign(cs) * np.abs(cs) ** .22; h = ep * np.sign(si) * np.abs(si) ** .5 * (1 + .20 * np.exp(-((np.abs(X) / la - .60) / .22) ** 2) * (si > 0)); V = np.stack([X + 0 * s, sy * (y - tz * h), z + ty * h], -1); F = grille(ns, nc); BR.append(objet('cuir', V.reshape(-1, 3), F if sy > 0 else F[:, ::-1], CUI))
    for sx in (-1, 1):
        for i in range(int(lo / .072)):
            q = .10 + i * .072; y0, z0 = cou(q); k = ep[int(q / lo * (ns - 1)), 0] if q < lo else .046; o = bpy.data.objects.get('point') and copie(bpy.data.objects['point'])
            if not o: o = objet('point', *[v for v in (lambda V, F: (V * (.0075, .0075, .024), F))(*tour([(max(1e-3, math.sin(t)), -math.cos(t)) for t in np.linspace(0, PI, 12)], 12))], FIL)
            o.location = (sx * (.440 - .085 * q / lo), sy * (y0 + math.sin(q / 1.9) * k * 1.0), z0 + math.cos(q / 1.9) * k * .97); o.rotation_euler = (sy * (-PI / 2 - q / 1.9) if sy > 0 else (PI / 2 + q / 1.9), 0, 0); BR.append(o)
if PLAN == 'A' or K.get('voir') in ('montre', 'loupe'): bracelet(1, 2.5); bracelet(-1, 2.5)
# ---------- lumière ----------
FOND = ((.98, .90, .785), (.60, .545, .465))
def studio(force=1.):
    N, Lk = W.node_tree.nodes, W.node_tree.links; bg = N['Background']; g = N.new('ShaderNodeTexCoord').outputs['Generated']; z = N.new('ShaderNodeSeparateXYZ'); Lk.new(g, z.inputs[0]); x = math_(N, Lk, 'ADD', math_(N, Lk, 'MULTIPLY', z.outputs[2], .5), .5)
    Lk.new(rampe(N, Lk, x, [(0, (.36, .34, .32)), (.38, (.15, .145, .14)), (.50, (.028, .028, .034)), (.57, (.07, .07, .078)), (.66, (.32, .315, .31)), (.82, (.62, .61, .60)), (1, (.80, .785, .76))]), bg.inputs[0]); bg.inputs[1].default_value = .85 * force
    if PLAN != 'P':  # fond pierre claire, vu par la caméra seulement
        fo = N.new('ShaderNodeBackground'); v = N.new('ShaderNodeVectorMath'); v.operation = 'DISTANCE'; Lk.new(N.new('ShaderNodeTexCoord').outputs['Window'], v.inputs[0]); v.inputs[1].default_value = (.5, .56, 0); Lk.new(rampe(N, Lk, v.outputs['Value'], [(0, FOND[0]), (.75, FOND[1])]), fo.inputs[0]); x = N.new('ShaderNodeMixShader'); Lk.new(N.new('ShaderNodeLightPath').outputs['Is Camera Ray'], x.inputs[0]); Lk.new(bg.outputs[0], x.inputs[1]); Lk.new(fo.outputs[0], x.inputs[2]); Lk.new(x.outputs[0], N['World Output'].inputs['Surface'])
    aire((-4.2, 2.6, 5.2), (0, 0, 0), 3.4, 1.5, 360 * force, (1, .965, .92)); aire((4.6, 1.2, 3.4), (0, 0, 0), .55, 4.2, 210 * force, (.90, .95, 1)); aire((0, -5.5, 5.5), (0, 0, 0), 4.5, .8, 170 * force, (1, .98, .95)); return aire((1.5, 5.5, 2.2), (0, 0, .2), 3.2, .4, 160 * force, (1, .93, .84))
def tourne(p, f, ang): cle_obj(p, f, lambda t: (tuple(p.location), (0, 0, ang(t))))
def mecanique(f, phi):  # phi(t) : angle du balancier
    w = .010 * 1.0
    for k, r in (('barillet', .16), ('centre', -1.), ('moyenne', 3.4), ('seconde', -9.)): tourne(MO[k], f, lambda t, r=r: r * w * t)
    tourne(MO['echappement'], f, lambda t: 9. * .034 * t * .6); tourne(ro, f, lambda t: .0); tourne(MO['ancre'], f, lambda t: J['angle_ancre'] + .11 * math.tanh(2.2 * math.sin(phi(t, 1)))); tourne(bal, f, lambda t: phi(t)); spiral(phi(f))
def regle_rendu(r): r.film_transparent = True
def plan_a():
    li = studio(); BZ = np.array((B[0], B[1], .19))
    H0 = dict(large=[(0, (.55, -3.30, 3.05, 0, -.02, .04)), (30, (.30, -2.10, 1.62, .05, .06, .16)), (52, (-.62, -1.10, .74, .10, .10, .20)), (78, (-.20, -1.18, .92, .0, -.40, .19)), (96, (-.03, -.62, .55, B[0], B[1], .19)), (108, (0, B[1] - .012, .262, B[0], B[1], .19))],
              haut=[(0, (.36, -3.15, 3.35, 0, -.02, .04)), (30, (.30, -2.35, 2.15, .02, .05, .16)), (52, (-.46, -1.30, 1.02, .06, .10, .20)), (78, (-.16, -1.30, 1.10, .0, -.38, .19)), (96, (-.03, -.62, .60, B[0], B[1], .19)), (108, (0, B[1] - .012, .262, B[0], B[1], .19))])[FMT]
    CA.lens = 58 if HAUT else 52
    def cam(f):
        c = spline(H0, max(0, f)); u = 1 - ss(12, 74, f); p, q = c[:3], c[3:]; sx, sy = (.0, .31 * (1 - ss(6, 44, f)) - .06 * ss(20, 44, f) * (1 - ss(60, 100, f))) if HAUT else (-.20 * u, .0)
        vise = mel(np.array((-.05, -.10, .21)), BZ, ss(56, 90, f)); return tuple(p), tuple(q), mel(-.16, .55 * ss(70, 108, f), ss(0, 70, f)), sx, sy, float(np.linalg.norm(p - vise)), float(mel(5.6, 9., ss(30, 60, f)) * mel(1, 1.8, ss(80, 108, f)))
    def image(f, tau=0):
        li.energy = 160 * (1 - .8 * float(ss(28, 44, f)) * (1 - float(ss(74, 92, f))))
        mecanique(f, (lambda t, q=0: 2.5 * math.sin(PI2 * (t - f + tau) / 8 - q * .3)) if K.get('boucle') == '1' else (lambda t, q=0: 2.5 * math.sin(PI2 * t / 26 - q * .3))); cle_cam(f, cam)
    return image
def plan_c():
    li = studio()
    for k in ('saphir', 'lunette', 'aiguilles', 'cadran'):
        for o in ET[k].children: o.visible_shadow = o.visible_diffuse = False
    SG = 1 if HAUT else -1; E5 = POS['E5']; EL, D_ = math.radians(20 if HAUT else 24), (6.0 if HAUT else 10.8)
    def fin(f): az = math.radians(-24 + .16 * (f - 200)); return np.array((D_ * math.cos(EL) * math.sin(az), -D_ * math.cos(EL) * math.cos(az), .42 + D_ * math.sin(EL)))
    def cam(f):
        c = spline([(103, (E5[0], E5[1] - .012, .197, E5[0], E5[1], .124)), (113, (E5[0] + .03, E5[1] - .16, .30, E5[0], E5[1] + .02, .12)), (125, (.50, -.86, .44, .26, -.10, .10)), (138, (.06, -1.28, .60, .08, -.14, .10)), (153, (-.62, -1.36, 1.02, -.02, .02, .08)), (174, (-1.0, -3.4, 2.1, 0, 0, .15)), (200, (*fin(200), 0, 0, .42)), (231, (*fin(231), 0, 0, .42))], f); p, q = c[:3], c[3:]
        if f > 200: p = fin(f)
        u = ss(158, 200, f); sx, sy = (.135 * u, -.105 * u) if HAUT else (0, -.050 * u); vise = mel(np.array((*E5, .11)), np.array((0, -.25, .12)), ss(110, 150, f)); vise = mel(vise, np.array((0, -.6, .42)), ss(154, 192, f)); return tuple(p), tuple(q), .55 * (1 - ss(103, 128, f)) + (0 if HAUT else 1.44 * ss(152, 202, f)), sx, sy, float(np.linalg.norm(p - vise)), float(mel(16, 8, ss(104, 122, f)) + 3 * ss(140, 170, f))
    CA.lens = 60 if HAUT else 58
    def image(f, tau=0):
        li.energy = 160 * (1 - .85 * float(ss(128, 150, f)))
        for k, e in ET.items():
            haut = ECL[k] > .8; g_ = lambda t: (max(.62, float(ss(140, 200, t))) if haut else float(ss(148, 202, t))) * ECL[k] * (1.0 if HAUT else 1.06); cle_obj(e, f, lambda t: ((0, 0, g_(t)), (0, 0, 0)))
        for k in ('saphir', 'lunette', 'aiguilles', 'cadran'):
            for o in ET[k].children: o.hide_render = f < 138
        mecanique(f, lambda t, q=0: 2.5 * math.sin(PI2 * t / 26 - q * .3)); cle_cam(f, cam)
        if f >= 196: projeter(f, {k: (x, y, z + ECL[k] * g(f)) for (k, x, y, z), g in [(q, lambda t: float(ss(148, 202, t)) * (1.0 if HAUT else 1.06)) for q in (('saphir', .866, 0, .285), ('cadran', .868, 0, .21), ('balancier', B[0] + .21, B[1], .12), ('ponts', .76 * SG, .1, .11), ('boite', 1.12 if HAUT else -.98, 0, .02), ('fond', .90 * SG, 0, -.15))]})
    return image
def plan_p():
    v = K['voir']; studio(); r.film_transparent = True; r.image_settings.color_mode = 'RGBA'
    def vue(p_, c_, foc, dia, mm, w, h): CO.location = p_; CO.rotation_quaternion = visee(p_, c_); CA.lens = mm; CA.dof.focus_distance = foc; CA.dof.aperture_fstop = dia; r.resolution_x, r.resolution_y = w, h
    mecanique(0, lambda t, q=0: .5)
    if v == 'montre': vue((0, -1.95, 9.3), (0, -.34, .05), 9.3, 16, 78, L, L * 5 // 4)
    if v == 'loupe': vue((0, -.02, 8), (0, 0, .2), 7.8, 22, 125, L, L)
    if v == 'pieces':  # toutes les pièces posées à plat, bien rangées
        r.film_transparent = False; g = np.random.default_rng(3); fm, N, Lk, b = mat('feutre', (.011, .0135, .021), .78, Specular_IOR_Level=.25); co_ = N.new('ShaderNodeTexCoord').outputs['Object']; relief(N, Lk, b, bruit(N, Lk, co_, 70, 6), .35, .010); bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.data.materials.append(fm)
        for m_ in (BLE, BLN): m_.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.07, .17, .80, 1)
        def meshs(o): return [q for q in [o] + list(o.children_recursive) if q.type == 'MESH']
        def mets(L_, c, d, rot=0, k=1.):
            e = vide('rang'); e.rotation_euler = (0, 0, rot); e.scale = (k,) * 3; w = Matrix.Rotation(rot, 2) @ Vector((c[0] * k, c[1] * k)); e.location = (d[0] - w.x, d[1] - w.y, 0)
            for o in L_: o.parent = e
            bpy.context.view_layer.update(); z = min((q.matrix_world @ Vector(p_)).z for o in L_ for q in meshs(o) for p_ in q.bound_box); e.location.z = -z + .002; return e
        nom = lambda k, p_: [o for o in ET[k].children if o.name.split('.')[0] in p_]
        mets(list(ET['boite'].children), (0, 0), (-4.75, 0)); mets(list(ET['lunette'].children), (0, 0), (-2.50, .82)); idx = nom('cadran', ['baton']); cd_ = [o for o in ET['cadran'].children if o not in idx]; mets(cd_, (0, 0), (-.42, -.92))
        for i, o in enumerate(idx): o.rotation_euler = (0, 0, 0); mets([o], tuple(o.location)[:2], (-3.02 + (i % 6) * .20, -.62 - (i // 6) * .24), k=1.5)
        ag = nom('aiguilles', ['aiguille']); [setattr(o, 'rotation_euler', (0, 0, -PI / 2)) for o in ag]; mets([ag[0]], (0, 0), (-3.10, -1.22)); mets([ag[1]], (0, 0), (-3.10, -1.46)); mets(nom('aiguilles', ['canon', 'goupille']), (0, 0), (-1.98, -1.34)); [setattr(o, 'hide_render', True) for o in ET['saphir'].children]
        vs = [(a_, b_) for k in ('ponts', 'balancier') for a_, b_ in zip(nom(k, ['vis']), nom(k, ['visf']))]; rbs = [(a_, b_, c_) for k in ('ponts', 'balancier') for a_, b_, c_ in zip(nom(k, ['rubis'])[:4], nom(k, ['pivot'])[:4], nom(k, ['chaton'])[:4])]
        for i in range(16): mets([copie(o) for o in vs[i % len(vs)]], (lambda q: (q.x, q.y))(vs[i % len(vs)][0].location), (-1.12 + (i % 8) * .20, 1.02 - (i // 8) * .22), k=1.25)
        for i in range(16): mets([copie(o) for o in rbs[i % len(rbs)]], (lambda q: (q.x, q.y))(rbs[i % len(rbs)][0].location), (-1.12 + (i % 8) * .20, .54 - (i // 8) * .22), k=1.45)
        mets(list(ET['platine'].children), (0, 0), (1.62, .86)); mets([MO['echappement']], POS['E5'], (.98, -.52), k=1.2); mets([MO['ancre']], POS['P6'], (1.36, -.56), .6, 1.2); mets([MO['seconde']], POS['F4'], (1.96, -.52)); mets([MO['moyenne']], POS['T3'], (2.46, -.52)); mets([MO['centre']], POS['C0'], (1.02, -1.20)); mets([MO['barillet']], POS['BA'], (1.70, -1.26)); mets([ro], POS['BA'], (2.40, -1.22))
        res_ = [o for o in ET['ponts'].children if o != ro]
        def proche(k): P_ = np.array(sum(J['pieces'][k], [])); a_, b_ = P_.min(0) - .02, P_.max(0) + .02; return a_, b_
        for k, d in (('pont_barillet', (3.42, .78)), ('pont_rouage', (3.30, -1.02)), ('pont_ancre', (4.28, -1.02))):
            a_, b_ = proche(k); L_ = [o for o in res_ if o.name.startswith(k)]; ids = {'pont_barillet': 'pb', 'pont_rouage': 'pt', 'pont_ancre': 'pa'}[k]; pts = J['vis'][ids] + J['rubis'][ids]; L_ += [o for o in res_ if o.name.split('.')[0] in ('vis', 'visf', 'rubis', 'pivot', 'chaton') and any(math.hypot(o.location.x - x, o.location.y - y) < .01 for x, y in pts)]; mets(L_, tuple((a_ + b_) / 2), d)
        mets([bal], B, (4.72, .42), k=1.15); mets([sp_], B, (5.26, .42), k=1.15); [setattr(o, 'hide_render', True) for o in nom('balancier', ['pied'])]; mets([o for o in ET['balancier'].children if o not in (bal, sp_) and not o.hide_render], (-.33, -.48), (4.98, 1.22)); [setattr(o, 'rotation_euler', (0, 0, .5)) for o in ET['fond'].children]; mets(list(ET['fond'].children), (0, 0), (5.70, -.86)); [setattr(o, 'hide_render', True) for o in res_ if o.parent == ET['ponts']]
        aire((-7, 3, 5), (-2, 0, 0), 5, 1.2, 520, (1, .95, .88)); aire((7, 3, 5), (3, 0, 0), 5, 1.2, 420, (.92, .96, 1)); W.node_tree.nodes['Background'].inputs[1].default_value = .55; vue((.46, -3.4, 17.5), (.46, -.08, 0), 17.8, 22, 49.2, L, round(L * .315))
    if v == 'fond':
        for k, e in ET.items():
            for o in e.children: o.hide_render = k not in ('fond', 'boite')
        vue((0, .02, -8), (0, 0, -.1), 7.85, 22, 118, L, L)
        for q, w in (((-4.2, 2.6, -5.2), 300), ((4.6, 1.2, -3.4), 160), ((0, -5.5, -5.5), 120)): aire(q, (0, 0, 0), 3, 1.2, w, (1, .97, .93))
q_ = open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('-P') + 1])), 'chocolat.py')).read(); q_ = 'r = sc.render;' + q_.split('\nr = sc.render;')[1]
q_ = q_.replace("r.image_settings.color_mode = 'RGB'", "r.image_settings.color_mode = 'RGBA' if PLAN == 'P' else 'RGB'; r.film_transparent = PLAN == 'P'; r.image_settings.file_format = 'PNG' if PLAN == 'P' else 'WEBP'; r.image_settings.quality = 95").replace('{n:04d}.png', '{n:04d}.webp').replace("cy.sample_clamp_indirect = 6", "cy.sample_clamp_indirect = 4; cy.transparent_max_bounces = 12"); exec(q_)
