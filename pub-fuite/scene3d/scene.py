# Le salon de la voisine la nuit, la casserole sous la fuite, la rue et le camion d'en face. Une image par lumière, additionnées par ../film.py
# blender -b --factory-startup -P scene.py -- --fmt haut --l 1080 --ech 32 --sortie <dossier> --vue salon|camion|enface --circuits lampe,rue,eclair,jour [--suf x] [--sans-camion2 1] [--cadre x0,x1,y0,y1]
import os
D_ = '/home/user/ArzaUI/portfolio-sites/tools/'; exec(open(D_ + 'atelier.py').read()); exec(open(D_ + 'films/ph_modele.py').read())
MODELES = '/home/user/pub3d/fuite/mod'; TX = '/home/user/pub3d/fuite/tex'; VUE = K.get('vue', 'salon')
CIRC, EM = {}, {}
def allume(c, o): CIRC.setdefault(c, []).append(o); return o
SOLH = None
def lampe(c, p, w, ray=.04, cible=None, ang=None, fondu=.5, coul=(1, .76, .5)):
    li = bpy.data.lights.new(c, 'SPOT' if ang else 'POINT'); li.energy = w; li.shadow_soft_size = ray; li.color = coul
    if ang: li.spot_size = math.radians(ang); li.spot_blend = fondu
    o = bpy.data.objects.new(c, li); sc.collection.objects.link(o); o.location = p
    if cible: o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = visee(p, cible)
    return allume(c, o)
def luit(c, f, coul=(1, .74, .46)): m = lueur('em-' + c + str(len(EM)), coul, f); EM[m.name] = (c, f); return m
def ph(nom, carte='Diffuse', res='2k', _a=ph):
    p = f"{TX}/{nom}_{dict(Diffuse='d', nor_gl='n', Rough='r', Displacement='h')[carte]}.jpg"; return p if os.path.exists(p) else _a(nom, carte, res)
def poly(nom, P, m, F=None): return objet(nom, P, F or [list(range(len(P)))], m, lisse=False)
# ---------- matières ----------
murI = matiere('murI', 'painted_plaster_wall', .55, .18, .003, teinte=(.80, .84, .72), val=.92); plaf = matiere('plaf', 'white_plaster_02', .6, .15, .003, val=1.05)
bois = matiere('bois', 'oak_veneer_01', 1.3, .10, .001, ru=(.22, .5), teinte=(.92, .70, .48), val=.82); parquet = matiere('parquet', 'herringbone_parquet', .6, .15, .002, ru=(.25, .5), val=.8)
blanc = mat('blanc', (.86, .85, .81), .38); noir = mat('noir', (.014, .014, .016), .45); lin = matiere('lin', 'white_plaster_02', 3, .1, .002, teinte=(.86, .74, .58)); eau = mat('eau', (.92, .97, 1), .0, Transmission_Weight=1., IOR=1.333)
vitre = mat('vitre', (1, 1, 1), .0, Transmission_Weight=1., IOR=1.45)
# tache d'humidité au plafond : auréoles brunes
N, Lk, b = nl(plaf); po = coord(N, 'Object'); sp = N.new('ShaderNodeSeparateXYZ'); n0 = bruit(N, Lk, po, 1.7, 5, .6); dv = N.new('ShaderNodeVectorMath'); dv.operation = 'DISTANCE'; Lk.new(vmul(N, Lk, po, (1.25, .62, 0)), dv.inputs[0]); dv.inputs[1].default_value = (.08, 1.42, 0)
rr = ma(N, Lk, 'ADD', dv.outputs['Value'], ma(N, Lk, 'MULTIPLY', ma(N, Lk, 'SUBTRACT', n0, .5), .75)); tac = rampe(N, Lk, rr, [(0., (.50, .38, .24)), (.26, (.62, .50, .34)), (.41, (.70, .58, .42)), (.47, (.36, .24, .12)), (.505, (.86, .80, .70)), (.62, (1, 1, 1))])
c0 = b.inputs['Base Color'].links[0].from_socket; Lk.new(melange(N, Lk, 1., c0, tac, 'MULTIPLY'), b.inputs['Base Color'])
# ---------- le salon ----------
S = []   # objets de l'intérieur
HP, YF = 2.5, 3.2; X0, X1, Z0, Z1 = -.76, .76, .80, 2.12
def ici(o): S.append(o); return o
ici(boite('sol', (4.6, 5.2, .1), parquet, 0, pos=(0, .7, -.05))); ici(boite('plafond', (4.6, 5.2, .1), plaf, 0, pos=(0, .7, HP + .05)))
for x in (-2.3, 2.3): ici(boite('mg', (.1, 5.2, HP), murI, 0, pos=(x, .7, HP / 2)))
ici(boite('md', (4.6, .1, HP), murI, 0, pos=(0, -1.9, HP / 2)))
for x0, x1, z0, z1 in ((-2.3, X0, 0, HP), (X1, 2.3, 0, HP), (X0, X1, 0, Z0), (X0, X1, Z1, HP)): ici(boite('mf', (x1 - x0, .24, z1 - z0), murI, 0, pos=((x0 + x1) / 2, YF + .12, (z0 + z1) / 2)))
def cadre(x0, x1, z0, z1, e, y, p, m=blanc, bev=.006):
    for z in (z0 + e / 2, z1 - e / 2): ici(boite('c', (x1 - x0, p, e), m, bev, 2, ((x0 + x1) / 2, y, z)))
    for x in (x0 + e / 2, x1 - e / 2): ici(boite('c', (e, p, z1 - z0 - 2 * e), m, bev, 2, (x, y, (z0 + z1) / 2)))
cadre(X0, X1, Z0, Z1, .05, YF + .10, .08); cadre(X0 + .05, X1 - .05, Z0 + .05, Z1 - .05, .045, YF + .085, .05); ici(boite('appui', (X1 - X0 + .16, .20, .035), blanc, .010, 3, (0, YF - .04, Z0 - .012)))
for x in (X0 - .05, X1 + .05): ici(boite('ch', (.09, .03, Z1 - Z0 + .2), blanc, .006, 2, (x, YF - .012, (Z0 + Z1) / 2)))
ici(boite('ch', (X1 - X0 + .19, .03, .09), blanc, .006, 2, (0, YF - .012, Z1 + .05))); ici(boite('poignee', (.018, .05, .12), mat('laiton', (.70, .52, .28), .3, Metallic=1.), .006, 2, (X1 - .075, YF + .035, 1.42)))
gl = ici(boite('gl', (X1 - X0 - .18, .004, Z1 - Z0 - .18), vitre, 0, pos=(0, YF + .09, (Z0 + Z1) / 2))); gl.visible_shadow = False
# gouttes de pluie sur la vitre (vraies lentilles) : petites partout, quelques coulures
g_ = np.random.default_rng(11); V, F = [], []; a_ = np.linspace(0, PI / 2, 5); base, fb = tour([(max(1e-4, math.cos(t)), math.sin(t)) for t in a_], 14)
def lentille(x, z, rx, rz): k = len(V) * len(base); V.append(np.stack([x + base[:, 0] * rx, np.full(len(base), YF + .0885) - base[:, 2] * min(rx, rz) * .55, z + base[:, 1] * rz], -1)); F.append(fb + k)
for _ in range(620): r_ = .0011 + .0042 * g_.random() ** 3.2; lentille(g_.uniform(X0 + .1, X1 - .1), g_.uniform(Z0 + .1, Z1 - .1), r_, r_ * g_.uniform(1, 1.35))
for _ in range(16):
    x = g_.uniform(X0 + .12, X1 - .12); z = g_.uniform(Z0 + .3, Z1 - .15); l = g_.uniform(.06, .22); r_ = g_.uniform(.0028, .0045); lentille(x, z, r_ * 1.2, r_ * 1.6)
    for k in range(int(l / .009)): lentille(x + .0016 * math.sin(k * .9), z + .006 + k * .009, r_ * (.55 - .3 * k * .009 / l) * g_.uniform(.5, 1), .005 * g_.uniform(.4, .9))
o = ici(objet('gouttes', np.concatenate(V), np.concatenate(F)[:, ::-1], eau)); o.visible_shadow = False
# rideaux de lin
for s_ in (-1, 1):
    u = np.linspace(0, 1, 90); zz = np.linspace(.03, 2.32, 40); X = []
    for z in zz: k = .72 + .28 * abs(z - 1.1) / 1.2; X.append(np.stack([s_ * (X1 + .04 + .52 * k * u), YF - .10 + .032 * np.sin(u * 34 + 1.1 * s_) + .012 * np.sin(u * 71 + z), np.full(90, z)], -1))
    ici(objet('rideau', np.concatenate(X), grille(40, 90, False), lin))
q_ = [(-1.5, 2.34), (1.5, 2.34)]; V_, F_ = ruban(np.array([[x, YF - .10, 2.35] for x in np.linspace(-1.5, 1.5, 9)]), rond(.012, 14)); ici(objet('tringle', V_, F_, noir))
# table et casserole
ZT = .74; PX_, PY_ = -.03, .98
ici(boite('table', (1.5, .92, .036), bois, .010, 3, (0, .93, ZT - .018)))
email = mat('email', (.86, .82, .70), .16, Coat_Weight=1., Coat_Roughness=.03); N, Lk, b = nl(email); relief(N, Lk, b, bruit(N, Lk, coord(N), 60, 3, .5), .03, .001); lisere = mat('lisere', (.02, .07, .16), .14, Coat_Weight=1.)
RC, HC = .135, .125; PF = [(1e-4, .003), (RC - .022, .003), (RC - .008, .008), (RC - .001, .022), (RC, .045), (RC, HC - .008), (RC + .004, HC - .003), (RC + .0045, HC + .001), (RC + .001, HC + .003), (RC - .003, HC), (RC - .0035, HC - .010), (RC - .004, .045), (RC - .005, .024), (RC - .012, .012), (RC - .026, .0075), (1e-4, .0075)]
def cass(P, m, nom='casserole'): V, F = tour(P, 160); o = objet(nom, V, F, m); o.location = (PX_, PY_, ZT); return ici(lisser(o, 50))
cass(PF[:6] + PF[9:], email); cass(PF[5:10], lisere, 'bord')
am = math.radians(float(K.get('rcas', 24))); P = np.array([(RC - .004, HC - .022), (RC + .02, HC - .018), (RC + .06, HC - .004), (RC + .13, HC + .012), (RC + .20, HC + .022), (RC + .235, HC + .024)]); f_ = courbe(range(6), P); P = np.array([f_(x) for x in np.linspace(0, 5, 40)]); V, F = ruban(np.stack([P[:, 0] * math.cos(am), P[:, 0] * math.sin(am), P[:, 1]], -1), rond(1, 20) * (.0135, .0062), ech=np.interp(np.linspace(0, 1, 40), [0, .15, .3, .9, .97, 1], [1.25, 1.0, .85, 1.1, .85, .1]), haut_=(0, 0, 1)); o = ici(objet('manche', V, F, lisere)); o.location = (PX_, PY_, ZT)
ZE = ZT + float(K.get('zeau', .088)); RE = RC - .0045
# un verre posé sous la deuxième goutte, un torchon
V, F = tour([(1e-4, .008), (.029, .008), (.032, .012), (.036, .108), (.0368, .110), (.038, .108), (.034, .004), (.030, 0), (1e-4, 0)][::-1], 96); o = ici(objet('verre', V, F[:, ::-1], vitre)); lisser(o, 50); o.location = (-.30, 1.13, ZT); V, F = tour([(1e-4, .0085), (.0288, .0085), (.0318, .0125), (.0338, .060), (1e-4, .060)][::-1], 96); o = ici(objet('eauV', V, F[:, ::-1], eau)); lisser(o, 50); o.location = (-.30, 1.13, ZT)
g2 = np.linspace(-1, 1, 120); GX, GY = np.meshgrid(g2 * .15, g2 * .10); HZ = .006 + .010 * np.exp(-((GX * .8 + GY * .5 + .02) / .022) ** 2) + .008 * np.exp(-((GX * .3 - GY + .03) / .016) ** 2) + .004 * np.abs(ondes(GX, GY, 5, 7, (12, 60))) * .5; HZ *= np.clip((1 - np.maximum(np.abs(GX) / .15, np.abs(GY) / .10)) * 14, .12, 1)
tor = matiere('tor', 'white_plaster_02', 6, .2, .002, teinte=(.80, .30, .24), coo='Object'); o = ici(objet('torchon', np.stack([GX, GY, HZ], -1).reshape(-1, 3), grille(120, 120, False), tor)); o.location = (.30, .74, ZT); o.rotation_euler = (0, 0, .5)
def surface(t=None):  # hauteur de l'eau à r (m), t secondes après l'impact
    r = np.concatenate([[1e-4], np.linspace(.003, RE, 70)]); h = np.zeros_like(r)
    if t is not None and t >= 0:
        c = .34; k = 210.; fr = np.clip((c * t - r) / .010, -1, 1) * .5 + .5; h += .0042 * math.exp(-t * 5) * np.cos(k * (r - c * t)) * fr * np.exp(-r * 6); h += .034 * np.exp(-(r / .0065) ** 2) * max(0., math.sin(min(1, max(0, (t - .05) / .17)) * PI)) - .011 * np.exp(-(r / .012) ** 2) * max(0., math.sin(min(1, t / .07) * PI))
        h += .012 * np.exp(-((r - .012 - .12 * t) / .0032) ** 2) * max(0., math.sin(min(1, t / .11) * PI))
    return r, h
def eau_(t=None):
    r, h = surface(t); V, F = tour(list(zip(r, h)), 96); o = objet('eau', V, F, eauS); o.location = (PX_, PY_, ZE); return o
eauS = mat('eauS', (.30, .36, .34), .02, IOR=1.333, Coat_Weight=1., Coat_Roughness=.0, Specular_IOR_Level=.8); EAU = ici(eau_())
for _ in range(34):  # éclaboussures sur la table
    a = g_.uniform(0, 2 * PI); d = g_.uniform(.17, .42); r_ = .002 + .006 * g_.random() ** 2; k = sphere('ecl', r_, eau, 20, (PX_ + d * math.cos(a), PY_ + d * math.sin(a) * .9, ZT)); k.scale = (g_.uniform(.9, 1.4), g_.uniform(.9, 1.3), .45); ici(k)
if VUE == 'salon':
    charge('decorative_book_set_01', (-.52, 1.18, ZT), .5, .9) if os.path.exists(MODELES + '/decorative_book_set_01') else None
    charge('potted_plant_04', (-.62, 2.85, .0), .4, 1.5) if 0 else None
# lampe de salon à droite, sur un guéridon
XL, YL = .80, 2.62
ici(cyl('gueridon', .19, .025, bois, 64, .006, (XL, YL, .80))); ici(cyl('gpied', .018, .80, noir, 24, .004, (XL, YL, .40))); ici(cyl('lpied', .060, .018, noir, 48, .005, (XL, YL, .822))); ici(cyl('ltige', .008, .30, noir, 20, .002, (XL, YL, .97)))
ab = bpy.data.materials.new('abat'); ab.use_nodes = True; N, Lk = ab.node_tree.nodes, ab.node_tree.links; N.clear(); o_ = N.new('ShaderNodeOutputMaterial'); mx = N.new('ShaderNodeMixShader'); d1 = N.new('ShaderNodeBsdfDiffuse'); d2 = N.new('ShaderNodeBsdfTranslucent'); d1.inputs[0].default_value = d2.inputs[0].default_value = (.92, .80, .62, 1); mx.inputs[0].default_value = .30; Lk.new(d1.outputs[0], mx.inputs[1]); Lk.new(d2.outputs[0], mx.inputs[2]); Lk.new(mx.outputs[0], o_.inputs[0])
V_, F_ = tour([(.150, 1.10), (.112, 1.33)], 72); o = ici(objet('abat', V_, F_, ab)); o.location = (XL, YL, 0); lampe('lampe', (XL, YL, 1.20), 30, .035, coul=(1, .66, .36))
allume('lampe', aire((-1.2, -1.2, 2.2), (0, 1, .9), 1.4, 1.4, 34, (1, .74, .50), brille=False))
# ---------- la rue ----------
asph = matiere('asph', 'asphalt_02', .35, .3, .01, val=.55); N, Lk, b = nl(asph); fl = bruit(N, Lk, coord(N), .45, 4, .55); Lk.new(plage(N, Lk, fl, .40, .60, .06, .42), b.inputs['Roughness']); b.inputs['Specular IOR Level'].default_value = .7
trot = matiere('trot', 'concrete_pavement', .5, .4, .01, ru=(.15, .5), val=.7)
boite('route', (60, 6.2, .1), asph, 0, pos=(0, 8.25, -.22)); boite('trot1', (60, 1.7, .16), trot, .02, 2, (0, 4.3, -.12)); boite('trot2', (60, 2.6, .16), trot, .02, 2, (0, 12.6, -.12)); boite('terre', (60, 30, .1), matiere('terre', 'grass_bermuda' if 0 else 'asphalt_02', .3, .3, .02, val=.5, teinte=(.5, .8, .4)), 0, pos=(0, 28, -.2))
crepiA = matiere('crepiA', 'beige_wall_001', .5, .5, .012, val=.95, teinte=(1, .95, .86)); crepiB = matiere('crepiB', 'plastered_wall_04', .5, .5, .012, val=.98, teinte=(.96, .93, .90)); tuile = matiere('tuile', 'clay_roof_tiles_02', .42, .9, .05, ru=(.35, .8), val=.85); ardo = matiere('ardo', 'grey_roof_tiles_02', .42, .9, .04, ru=(.3, .8), val=.85)
verreN = mat('verreN', (.02, .025, .03), .05, Coat_Weight=1.); voletA = mat('voletA', (.10, .20, .24), .5); voletB = mat('voletB', (.30, .09, .06), .5); gout = mat('gout', (.35, .36, .37), .4, Metallic=1.)
def maison(yf, s, mur, toit, vol, l=9.6, h=4.7, xc=0., cir=None, porte=1.9, fen=(-2.9, -.35), haut=(-3.1, -.35, 2.4)):  # façade en yf, tournée vers s·y
    def B(n, d, m, bev, p): return boite(n, d, m, bev, 2, (xc + p[0], yf + s * p[1], p[2]))
    B('facade', (l, .3, h), mur, 0, (0, -.15, h / 2 - .15)); B('soub', (l + .02, .32, .5), mat('soub', (.35, .33, .31), .8), 0, (0, -.145, .1)); B('pignon', (l, 7, h), mur, 0, (0, -3.8, h / 2 - .16))
    t = boite('toit', (l + .7, 5.2, .10), toit, 0); pose(t, (xc, yf + s * (-1.75), h + 1.55), (s * -math.radians(38) if s > 0 else math.radians(38), 0, 0) if 0 else (math.radians(38) * (-s), 0, 0)); B('rive', (l + .7, .05, .20), blanc, .006, (0, .34, h - .10))
    V, F = ruban(np.array([[xc + x, yf + s * .42, h - .06] for x in np.linspace(-l / 2 - .35, l / 2 + .35, 7)]), rond(.065, 18)); objet('gouttiere', V, F, gout)
    V, F = ruban(np.array([[xc + l / 2 - .2, yf + s * y, z] for y, z in ((.42, h - .1), (.16, h - .4), (.10, h - .6), (.10, .2))]), rond(.045, 14)); objet('descente', V, F, gout); boite('chem', (.62, .5, 1.5), mur, .02, 2, (xc - 2.6, yf - s * 2.6, h + 2.5))
    def fenetre(x, z, a=1.15, b_=1.35, lum=None):
        B('fv', (a, .06, b_), luit(lum[0], lum[1], lum[2]) if lum else verreN, 0, (x, .012, z));
        for q in (-1, 0, 1): B('fm', (.055, .05, b_), blanc, .006, (x + q * (a / 2 - .02 * abs(q)), .055, z))
        for q in (-1, 1): B('fh', (a + .06, .05, .06), blanc, .006, (x, .055, z + q * b_ / 2)); B('volet', (a / 2 + .03, .045, b_ + .08), vol, .008, (x + q * (a * .77 + .02), .05, z)); [B('lame', (a / 2 - .08, .012, .012), vol, .003, (x + q * (a * .77 + .02), .080, z - b_ / 2 + .09 + k * .075)) for k in range(int(b_ / .075))]
        B('ap', (a + .2, .16, .06), mat('pap', (.6, .57, .52), .7), .01, (x, .08, z - b_ / 2 - .05))
    for i, x in enumerate(fen): fenetre(x, 1.45, lum=cir if i == 1 and cir else None)
    for i, x in enumerate(haut): fenetre(x, 3.55, 1.0, 1.2, lum=(cir[0], cir[1] * .55, cir[2]) if i == 1 and cir else None)
    B('porte', (.98, .06, 2.15), vol, .01, (porte, .02, 1.05)); [B('pan', (.70, .03, .72), vol, .02, (porte, .055, z)) for z in (.62, 1.5)]; B('marche', (1.4, .5, .16), trot, .01, (porte, .25, -.04)); B('cp', (1.2, .05, .10), blanc, .008, (porte, .03, 2.19)); [B('cp2', (.09, .05, 2.2), blanc, .008, (porte + q * .54, .03, 1.08)) for q in (-1, 1)]
    return fenetre
# ---------- fourgon ----------
pneu = mat('pneu', (.018, .018, .019), .7); jante = mat('jante', (.55, .56, .58), .35, Metallic=1.); plast = mat('plast', (.022, .022, .024), .55); feuR = mat('feuR', (.45, .012, .01), .15, Coat_Weight=1.); feuA = mat('feuA', (.75, .78, .80), .08, Coat_Weight=1.)
LV, WV = 5.2, 1.92
def yv(z): return WV / 2 * (1 - .085 * max(0., (z - 1.05)) / 1.2)
def fourgon(nom, coul, echelle=True):
    a = set(bpy.data.objects); pe = mat('peinture-' + nom, coul, .28, Coat_Weight=.9, Coat_Roughness=.05) if echelle else mat('peinture-' + nom, coul, .5, Coat_Weight=.22, Coat_Roughness=.12); P = [(2.50, .36), (2.60, .50), (2.60, .80), (2.52, 1.00), (2.32, 1.10), (1.93, 1.22), (1.30, 2.00), (1.10, 2.14), (.70, 2.21), (-.6, 2.25), (-2.30, 2.25), (-2.50, 2.18), (-2.57, 1.9), (-2.60, .62), (-2.56, .40)]
    bm = bmesh.new(); f0 = bm.faces.new([bm.verts.new((x, -WV / 2, z)) for x, z in P]); e = bmesh.ops.extrude_face_region(bm, geom=[f0]); [setattr(v.co, 'y', WV / 2) for v in e['geom'] if isinstance(v, bmesh.types.BMVert)]
    for v in bm.verts: v.co.y = math.copysign(yv(v.co.z), v.co.y) * (1 - .10 * max(0, (v.co.x - 1.9) / .7) ** 2)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) < .2], offset=.055, segments=5, affect='EDGES', profile=.6); me = bpy.data.meshes.new('caisse'); bm.to_mesh(me); bm.free(); me.materials.append(pe); ca = bpy.data.objects.new('caisse', me); sc.collection.objects.link(ca)
    for x in (1.70, -1.60):
        c = cyl('arche', .40, 2.4, noir, 64); c.rotation_euler = (PI / 2, 0, 0); c.location = (x, 0, .36); m = ca.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = c; m.solver = 'EXACT'; bpy.context.view_layer.objects.active = ca; ca.select_set(True); bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(c)
        for s_ in (-1, 1):
            V, F = tour([(.20, -.10), (.30, -.115), (.335, -.10), (.345, -.06), (.345, .06), (.335, .10), (.30, .115), (.20, .10)], 72); o = objet('pneu', V, F, pneu); o.rotation_euler = (PI / 2, 0, 0); o.location = (x, s_ * (WV / 2 - .13), .345); o['roue'] = 1
            V, F = tour([(.0001, -.055), (.05, -.06), (.06, -.045), (.10, -.03), (.17, -.045), (.20, -.09), (.215, -.10)], 60); o = objet('jante', V if s_ < 0 else V * (1, 1, -1), F, jante); o.rotation_euler = (PI / 2, 0, 0); o.location = (x, s_ * (WV / 2 - .13) , .345); o['roue'] = 1; o.scale.z = -1
            for k in range(8): t = cyl('trou', .017, .02, noir, 12); an = k * PI / 4; t.parent = o; t.location = (.128 * math.cos(an), .128 * math.sin(an), -.042 if s_ < 0 else .042)
    lisser(ca, 32)
    for s_ in (-1, 1):
        def L3(x, z, d=.004): return (x, s_ * (yv(z) + d), z)
        poly('vl', [L3(*p) for p in ((1.70, 1.26), (1.27, 1.83), (1.16, 1.90), (.42, 1.92), (.42, 1.26))], verreN); poly('vl2', [L3(*p, .0025) for p in ((1.80, 1.20), (1.30, 1.88), (1.17, 1.96), (.36, 1.98), (.36, 1.20))], plast)
        for Q in ([(.30, .55), (.30, 2.03)], [(1.86, 1.16), (1.86, .80), (1.55, .80)], [(-.92, .55), (-.92, 2.05), (.30, 2.05)], [(-.92, 1.16), (-2.42, 1.16)]):
            q = np.array([L3(*p, .001) for p in Q]); q = np.concatenate([np.linspace(q[i], q[i + 1], 14)[:-1] for i in range(len(q) - 1)] + [q[-1:]]); V, F = ruban(q, rond(.0055 if Q[0][0] > -.9 or Q[0][1] < 1 else .012, 8)); objet('joint', V, F, noir)
        for x in (.62, .06): boite('poig', (.16, .03, .035), plast, .010, 3, L3(x - .0, 1.08, .012))
        for x0, x1 in ((-2.54, -2.04), (-1.16, 1.26), (2.14, 2.46)): boite('bag', (x1 - x0, .03, .11), plast, .010, 3, ((x0 + x1) / 2, s_ * (WV / 2 + .004) * (1 if x1 < 2 else .985), .66))
        boite('retro', (.10, .20, .27), plast, .035, 4, (1.62, s_ * (yv(1.4) + .17), 1.40)); boite('retb', (.04, .14, .05), plast, .01, 2, (1.62, s_ * (yv(1.3) + .06), 1.33))
        boite('phare', (.26, .30, .19), feuA, .07, 5, (2.46, s_ * .70, .90)); boite('feu', (.06, .11, .42), feuR, .018, 3, (-2.575, s_ * (WV / 2 - .09), 1.05))
    poly('pare', [(1.915, -.82, 1.245), (1.915, .82, 1.245), (1.335, .76, 1.965), (1.335, -.76, 1.965)], verreN).location = (.012, 0, .012); boite('pc', (.12, 1.86, .26), plast, .05, 4, (2.56, 0, .50)); boite('cal', (.06, 1.05, .14), plast, .03, 3, (2.575, 0, .86)); boite('parr', (.12, 1.84, .22), plast, .04, 4, (-2.57, 0, .47))
    if echelle:
        for x in (-1.7, -.2): boite('barre', (.05, 1.62, .04), jante, .01, 2, (x, 0, 2.35)); [boite('bp', (.05, .05, .12), jante, .01, 2, (x, s_ * .74, 2.29)) for s_ in (-1, 1)]
        for y in (-.62, -.24): boite('mont', (3.7, .025, .065), jante, .006, 2, (-.85, y, 2.405))
        for x in np.arange(-2.6, .95, .28): o = cyl('ech', .015, .38, jante, 12); o.rotation_euler = (PI / 2, 0, 0); o.location = (x, -.43, 2.405)
    v = vide(nom)
    for o in set(bpy.data.objects) - a - {v}:
        if o.parent is None: o.parent = v
    return v
YV1, YV2 = 9.55, 6.15; SEQ = K.get('seq')
if VUE != 'enface' or 1: cam1 = pose(fourgon('v1', (.78, .79, .78)), (float(K.get('xv1', .45)), YV1, -.17), (0, 0, 0))
feY = 14.0
maison(feY, -1, crepiA, tuile, voletA, xc=.2, cir=('rue', 5.5, (1, .60, .28)), porte=2.5)
for i, (x, y, e) in enumerate(((-3.6, 13.3, 1.0), (-2.2, 13.35, .8), (4.6, 13.3, 1.1), (-5.2, 13.2, 1.2))):
    if os.path.exists(MODELES + '/shrub_04/m.gltf'): charge('shrub_04', (x, y, -.05), i * 1.7, e)
maison(14.6, -1, crepiB, ardo, voletB, xc=10.6); maison(14.4, -1, crepiB, tuile, voletA, xc=-10.4)
# lampadaire : tête tournée vers la rue
XR, YR = float(K.get('xr', -2.35)), 11.7
V_, F_ = ruban(np.array([[XR, YR, -.1], [XR, YR, 2.6], [XR, YR, 4.6], [XR + .05, YR - .1, 4.95], [XR + .25, YR - .5, 5.15], [XR + .45, YR - .9, 5.18]]), rond(.05, 18)); objet('mat', V_, F_, mat('fonte', (.05, .065, .06), .4, Metallic=.6)); boite('tete', (.26, .52, .10), noir, .03, 3, (XR + .52, YR - 1.05, 5.17)); boite('led', (.18, .40, .012), luit('rue', 60, (1, .72, .40)), 0, pos=(XR + .52, YR - 1.05, 5.112))
lampe('rue', (XR + .52, YR - 1.05, 5.05), 700, .10, (XR + .7, YR - 1.9, 0), 128, .7, coul=(1, .70, .38)); lampe('rue', (-1.3, 6.4, 5.4), 1500, .12, (-.4, 9.4, .6), 88, .8, coul=(1, .76, .48)); lampe('rue', (.2 - .35, 13.2, 1.6), 60, .3, coul=(1, .62, .32)); allume('rue', aire((0, 2, 11), (0, 11, 1), 9, 5, 260, (.40, .56, 1.), brille=True))
# éclair : lumière blanche-bleue, haute, venue de la gauche de la rue
allume('eclair', aire((-11, 3.5, 13), (0, 11, 1.2), 1.2, 1.2, 26000, (.72, .82, 1.), brille=True)); allume('eclair', aire((-2.2, 9.5, 7.), (-.1, 3.2, 1.2), .8, .8, 2600, (.72, .82, 1.), brille=False))
# jour : soleil d'après-pluie rasant + ciel
sol = allume('jour', soleil((-.55, -.62, .60), 3.6, (1, .90, .76), .02)); allume('jour', aire((0, YF + 1.0, 2.5), (0, 1.2, .9), 2.2, 2.2, 60, (.80, .90, 1.), brille=False))
SOIR = allume('soir', soleil((-.92, -.30, .20), 4.2, (1, .50, .22), .03))
if VUE == 'salon': CO.location = (0, 0, 1.24); cib = (0, 3, 1.24); CA.lens = 26; CA.shift_y = -.085; foc = (2.2, 5.6)
elif VUE == 'camion': CO.location = (.36, 2.52, 1.46); cib = (.36, 8, 1.46); CA.lens = 23.2; CA.shift_y = -.03; foc = (6.1, 3.0)
elif VUE == 'flanc': CO.location = (-.50, 3.62, 1.62); cib = (-.50, 8, 1.62); CA.lens = 33.5; CA.shift_y = -.02; foc = (5.0, 5.6)
elif VUE == 'enface': CO.location = (.35, 13.62, 3.525); cib = (.35, 5, 3.525); CA.lens = 41; CA.shift_y = -.02; foc = (9.6, 5.0)
if VUE == 'camion' and (K.get('camion2') or SEQ == 'arrive'): cam2 = pose(fourgon('v2', (.42, .022, .018), False), (float(K.get('xv2', 1.40)), YV2, -.17), (0, 0, 0))
if VUE == 'enface':
    for o in S: o.hide_render = True
    cam2 = pose(fourgon('v2', (.42, .022, .018), False), (-.35, YV2, -.17), (0, 0, 0)); maison(3.44, 1, crepiB, ardo, mat('voletC', (.055, .13, .095), .5), xc=0., porte=-2.6, fen=(.0, 3.0), haut=(-2.6, .05, 3.0)); maison(3.2, 1, crepiA, tuile, voletA, xc=10.4); maison(3.2, 1, crepiA, tuile, voletA, xc=-10.2)
    # ardoises manquantes et bâche : la fuite
    PEN = math.radians(38); RT_ = Matrix.Rotation(-PEN, 3, 'X'); volige = mat('volige', (.020, .014, .010), .95); liteau = mat('liteau', (.30, .19, .10), .8); ARD = [mat(f'ardoise-libre{i}', c, .62) for i, c in enumerate(((.150, .150, .146), (.128, .130, .130), (.172, .170, .160)))]; rn = np.random.default_rng(4)
    def surtoit(nom, dim, m, x, y, dx=0., dy=0., dz=0., tour_=0., lev=0.):   # posé sur la pente ; dy > 0 = vers la gouttière
        o = boite(nom, dim, m, .0015, 1); o.location = Vector((x, y, 4.7 + 1.55 + (3.44 - 1.75 - y) * math.tan(PEN) + .0565)) + RT_ @ Vector((dx, dy, dz)); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (RT_ @ Matrix.Rotation(tour_, 3, 'Z') @ Matrix.Rotation(lev, 3, 'X')).to_quaternion(); return o
    TROUS = ((-.35, 2.62), (-.02, 2.60), (-.18, 2.38), (.18, 2.36), (.02, 2.14))
    for x, y in TROUS:
        surtoit('trou', (.30, .30, .012), volige, x, y)
        for d in (-.085, .055): surtoit('liteau', (.31, .034, .020), liteau, x, y, dy=d, dz=.014)
    for x, y in TROUS:   # les ardoises restées autour : une épaisseur et une ombre au bord du trou
        for dx, dy in ((0, -.262), (-.262, -.02), (.262, .02), (-.13, .275), (.17, .27)):
            if any(abs(x + dx - a) < .20 and abs(y + dy * math.cos(PEN) - b) < .15 for a, b in TROUS): continue
            surtoit('ardl', (.235, .27, .010), ARD[int(rn.integers(3))], x, y, dx, dy, .020, float(rn.normal(0, .035)), -.03)
    for x, y, a in ((.42, 2.86, .42), (-.52, 3.05, -.30), (.10, 3.02, .16)): surtoit('ardl', (.235, .30, .010), ARD[int(rn.integers(3))], x, y, dz=.022, tour_=a, lev=-.03)   # trois ardoises qui ont glissé
    # l'échelle et l'homme qui monte (Rocketbox, MIT) : pose calculée à la main, peau déplacée en numpy
    XL_ = 1.42; BAS = np.array([XL_, 5.05, -.12]); D_e = np.array([0, -1.18, 5.55]); LG = np.linalg.norm(D_e); D_e = D_e / LG; EC = .28; alu = mat('alu', (.70, .71, .72), .32, Metallic=1.)
    for q in (-1, 1): V, F = ruban(np.array([BAS + D_e * k + (q * .21, 0, 0) for k in np.linspace(0, LG, 8)]), rond(1, 12) * (.014, .034)); lisser(objet('montant', V, F, alu), 50)
    for k in range(1, int(LG / EC)): V, F = ruban(np.array([BAS + D_e * k * EC + (x, 0, 0) for x in (-.21, 0, .21)]), rond(.015, 12)); objet('barreau', V, F, alu)
    a = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath='/home/user/pub3d/fuite/rb/Construction_Male_04.fbx', use_anim=False); arm = next(o for o in set(bpy.data.objects) - a if o.type == 'ARMATURE'); hom = next(o for o in set(bpy.data.objects) - a if o.type == 'MESH'); bpy.context.view_layer.update()
    TE = {b.name.replace('Bip01 ', ''): np.array(arm.matrix_world @ b.head) for b in arm.pose.bones}; PAR = {b.name.replace('Bip01 ', ''): (b.parent.name.replace('Bip01 ', '') if b.parent else None) for b in arm.pose.bones}; ORD = [b.name.replace('Bip01 ', '') for b in arm.pose.bones]
    mw = np.array(hom.matrix_world); V0 = np.zeros(len(hom.data.vertices) * 3); hom.data.vertices.foreach_get('co', V0); V0 = V0.reshape(-1, 3) @ mw[:3, :3].T + mw[:3, 3]; gn = [g.name.replace('Bip01 ', '') for g in hom.vertex_groups]; PO = np.zeros((len(V0), len(ORD)))
    for v in hom.data.vertices:
        for g in v.groups:
            if gn[g.group] in ORD: PO[v.index, ORD.index(gn[g.group])] += g.weight
    mo_, en_ = monde(f=.9, hdr='/home/user/pub3d/toit3/kloppenheim_07_puresky.hdr', rot=float(K.get('rciel', 0)))
    PO /= np.maximum(PO.sum(1, keepdims=True), 1e-9); hom.modifiers.clear(); hom.parent = None; hom.matrix_world = Matrix(); hom.data.shape_keys and hom.shape_key_clear()
    for sl in hom.material_slots:
        k = sl.material.name.split('_')[1].split('.')[0]; m = mat('rb-' + k, (.5, .5, .5), .7); N, Lk, b = nl(m); i = N.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f'/home/user/pub3d/fuite/rb/m103_{k}_color.tga'); Lk.new(i.outputs[0], b.inputs['Base Color']); j = N.new('ShaderNodeTexImage'); j.image = bpy.data.images.load(f'/home/user/pub3d/fuite/rb/m103_{k}_normal.tga'); j.image.colorspace_settings.name = 'Non-Color'; q = N.new('ShaderNodeNormalMap'); Lk.new(j.outputs[0], q.inputs['Color']); Lk.new(q.outputs[0], b.inputs['Normal']); sl.material = m
    rx = lambda d: np.array(Matrix.Rotation(math.radians(d), 3, 'X')); entre = lambda a, b: np.array(Vector(a).rotation_difference(Vector(b)).to_matrix())
    def membre(H, A_, l1, l2, pole):  # hanche, cheville visée, longueurs, sens du genou
        d = A_ - H; n = np.linalg.norm(d); n = min(n, (l1 + l2) * .998); d = d / np.linalg.norm(d); x = (l1 * l1 - l2 * l2 + n * n) / (2 * n); h = math.sqrt(max(0, l1 * l1 - x * x)); p = pole - d * np.dot(pole, d); p /= np.linalg.norm(p); return H + d * x + p * h, H + d * n
    def grimpe(u):  # u = nombre de pas faits (1 pas = un pied qui monte de deux barreaux)
        k = int(u); f = ss(.12, .88, u - k); sg = lambda c: 2 * EC * (((k + c) // 2) + (f if (k + c) % 2 else 0)); hG, hD = sg(0), sg(1) - EC; s0 = EC * 2; sG, sD = s0 + hG, s0 + hD - EC * 0; lev = math.sin(PI * f); moy = (sG + sD) / 2
        T = {}; pel = BAS + D_e * (moy + .80) + (.016 * math.sin(PI * u), .36, .0); rt = rx(9)
        def rig(n, tete, r): T[n] = (r, tete - r @ TE[n])
        rig('Pelvis', pel, rx(4)); sp = pel + rx(4) @ (TE['Spine'] - TE['Pelvis']); rig('Spine', sp, rt); 
        for n in ORD:  # tout suit le parent par défaut
            if n in T: continue
            r, t_ = T[PAR[n]]; T[n] = (r, t_)
            if n == 'Neck': q = rx(-14) @ r; rig(n, r @ TE[n] + t_, q)
            if n == 'Head': q = rx(-16) @ r; rig(n, r @ TE[n] + t_, q)
            if n in ('L Thigh', 'R Thigh'):
                c = n[0]; q = 1 if c == 'L' else -1; H = rx(4) @ TE[n] + T['Pelvis'][1]; sx, b_ = (sG, (k % 2 == 1)) if c == 'L' else (sD, (k % 2 == 0)); A_ = BAS + D_e * sx + np.array([q * .095, .10 + (.05 * lev if b_ else 0), .085 + (.03 * lev if b_ else 0)]); l1 = np.linalg.norm(TE[c + ' Calf'] - TE[n]); l2 = np.linalg.norm(TE[c + ' Foot'] - TE[c + ' Calf']); G, A2 = membre(H, A_, l1, l2, np.array([q * .55, -1., .15])); rig(n, H, entre(TE[c + ' Calf'] - TE[n], G - H)); MG = (G, A2)
            if n in ('L Calf', 'R Calf'): rig(n, MG[0], entre(TE[n[0] + ' Foot'] - TE[n], MG[1] - MG[0]))
            if n in ('L Foot', 'R Foot'): rig(n, MG[1], rx(-6))
            if n in ('L UpperArm', 'R UpperArm'):
                c = n[0]; q = 1 if c == 'L' else -1; H = r @ TE[n] + t_; sx = (sD if c == 'L' else sG) + float(K.get('main', 1.60)); A_ = BAS + D_e * sx + np.array([q * .205, .045, 0]); l1 = np.linalg.norm(TE[c + ' Forearm'] - TE[n]); l2 = np.linalg.norm(TE[c + ' Hand'] - TE[c + ' Forearm']); G, A2 = membre(H, A_, l1, l2, np.array([q * 1., .5, -.9])); rig(n, H, entre(TE[c + ' Forearm'] - TE[n], G - H)); MB = (G, A2)
            if n in ('L Forearm', 'R Forearm'): rig(n, MB[0], entre(TE[n[0] + ' Hand'] - TE[n], MB[1] - MB[0]))
        V = np.zeros_like(V0)
        for i, n in enumerate(ORD):
            w = PO[:, i]; z = w > 1e-4
            if z.any(): V[z] += w[z, None] * (V0[z] @ T[n][0].T + T[n][1])
        bouge(hom, V)
    grimpe(float(K.get('pas', 5.4)))
    # le rebord de ma fenêtre et ma tasse
    boite('rebord', (3, .56, .05), bois, .012, 3, (0, 13.21, 3.375)); allume('jour', aire((1.2, 13.9, 4.1), (.3, 13.0, 3.4), .7, .7, 9, (1, .80, .58), brille=True)); XT, YT = float(K.get('xt', .292)), 13.04; tas = mat('tasse', (.90, .89, .86), .12, Coat_Weight=1.); RT = .043; PT = [(1e-4, .004), (RT - .006, .004), (RT - .001, .008), (RT, .014), (RT, .092), (RT - .0015, .0945), (RT - .004, .092), (RT - .004, .012), (1e-4, .008)]
    V, F = tour(PT, 160); o = lisser(objet('tasse', V, F, tas), 50); o.location = (XT, YT, 3.40); V, F = tour([(1e-4, .080), (RT - .004, .080)], 96); cafe = objet('cafe', V, F, mat('cafe', (.035, .014, .006), .06)); cafe.location = (XT, YT, 3.40)
    a = np.linspace(-1.45, 1.45, 40); an = math.radians(168); P = np.stack([(RT - .003 + .030 * np.cos(a)) * math.cos(an), (RT - .003 + .030 * np.cos(a)) * math.sin(an), .050 + .030 * np.sin(a)], -1); V, F = ruban(P, rond(1, 18) * (.0055, .0075)); o = objet('anse', V, F, tas); o.location = (XT, YT, 3.40)
    if os.path.exists('/home/user/pub3d/fuite/tasse.png'):  # inscription : face tournée vers la caméra (+y)
        A0, A1, zb, zh = math.radians(150), math.radians(30), .018, .080; t_ = np.linspace(A0, A1, 60); z_ = np.array([zb, zh]); V = np.concatenate([np.stack([(RT + .0003) * np.cos(t_), (RT + .0003) * np.sin(t_), np.full(60, z)], -1) for z in z_]); UV = np.concatenate([np.stack([np.linspace(1, 0, 60), np.full(60, v)], -1) for v in (0., 1.)]); me_ = mat('inscr', (.05, .05, .06), .3); N, Lk, b = nl(me_); i = N.new('ShaderNodeTexImage'); i.image = bpy.data.images.load('/home/user/pub3d/fuite/tasse.png'); uvn = N.new('ShaderNodeUVMap'); uvn.uv_map = 'uv'; Lk.new(uvn.outputs[0], i.inputs[0]); Lk.new(i.outputs[0], b.inputs['Base Color']); Lk.new(i.outputs[1], b.inputs['Alpha']); o = objet('inscr', V, grille(2, 60, False), me_, uv=UV); o.location = (XT, YT, 3.40); o.visible_shadow = False
    SOL2 = allume('jour', soleil((.50, .62, .95), 3.2, (1, .88, .72), .02)); sol.hide_render = True; CIRC['jour'].remove(sol)
if VUE in ('camion', 'flanc'):
    for o in S: o.visible_glossy = False
    if K.get('circuits') == 'jour' or SEQ == 'arrive': monde(f=.9, hdr='/home/user/pub3d/toit3/kloppenheim_07_puresky.hdr', rot=float(K.get('rciel', 0)))
for o in bpy.data.objects:
    if o.type == 'LIGHT' and o.data.type == 'AREA': o.visible_transmission = False
CO.rotation_quaternion = visee(CO.location, cib); CA.sensor_width = CA.sensor_height = 36; CA.dof.use_dof = True; CA.dof.focus_distance = float(K.get('map', foc[0])); CA.dof.aperture_fstop = float(K.get('ouv', foc[1]))
cy.max_bounces = 7; cy.diffuse_bounces = 3; cy.glossy_bounces = 4; cy.transmission_bounces = 6; cy.sample_clamp_indirect = 4; cy.seed = 7
# repères du flanc du camion, du bord de la fenêtre et de la casserole (0-1, origine en haut à gauche)
xv = cam1.location.x; REP = dict(flanc=[(xv - 2.30, YV1 - yv(2.06), 2.06 - .17), (xv + .22, YV1 - yv(2.06), 2.06 - .17), (xv + .22, YV1 - yv(1.22), 1.22 - .17), (xv - 2.30, YV1 - yv(1.22), 1.22 - .17)], fenetre=[(X0 + .095, YF + .06, Z1 - .095), (X1 - .095, YF + .06, Z1 - .095), (X1 - .095, YF + .06, Z0 + .095), (X0 + .095, YF + .06, Z0 + .095)], eau=[(PX_, PY_, ZE), (PX_ + RE, PY_, ZE), (PX_, PY_, 2.45), (PX_, PY_ - RE, ZE)])
if VUE == 'enface' or (VUE == 'camion' and 'cam2' in globals()): x2 = cam2.location.x; f_ = 1 if VUE == 'enface' else -1; REP['flanc2'] = [(x2 + a, YV2 + f_ * yv(z), z - .17) for a, z in ((-2.30, 2.06), (.22, 2.06), (.22, 1.22), (-2.30, 1.22))]
if not K.get('cadre') and not SEQ:
    from bpy_extras.object_utils import world_to_camera_view as w2c
    bpy.context.view_layer.update(); json.dump({k: [[round((q := w2c(sc, CO, Vector(p))).x, 5), round(1 - q.y, 5)] for p in v] for k, v in REP.items()}, open(f'{OUT}/reperes-{VUE}{K.get("suf", "")}.json', 'w'))
if __name__ == '__main__' and not globals().get('SUITE'):
    r.image_settings.color_depth = '16' if 0 else r.image_settings.color_depth
    if K.get('cadre'): r.use_border = True; r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = [float(x) for x in K['cadre'].split(',')]
def profondeur():
    m = bpy.data.materials.new('prof'); m.use_nodes = True; N, Lk = m.node_tree.nodes, m.node_tree.links; N.clear(); c = N.new('ShaderNodeCameraData'); e = N.new('ShaderNodeEmission'); o = N.new('ShaderNodeOutputMaterial'); Lk.new(c.outputs['View Z Depth'], e.inputs[0]); Lk.new(e.outputs[0], o.inputs[0]); sc.view_layers[0].material_override = m; CA.dof.use_dof = False; cy.use_denoising = False; cy.samples = 1; BG.inputs[1].default_value = 0
    for o in bpy.data.objects:
        if o.name.split('.')[0] in ('gl', 'gouttes'): o.hide_render = True
def circuit(g):
    if g == 'prof': return profondeur()
    noms = g.split('+')
    for c, l in CIRC.items():
        for o in l: o.hide_render = c not in noms and g != 'tout'
    for n, (c, f) in EM.items(): bpy.data.materials[n].node_tree.nodes['Emission'].inputs[1].default_value = f if c in noms or g == 'tout' else 0
    j = 'jour' in noms; s_ = 'soir' in noms; e = 'eclair' in noms; BG.inputs[0].default_value = (.50, .68, 1., 1) if j else (1., .52, .34, 1) if s_ else (.55, .68, 1., 1) if e else (.10, .17, .36, 1); BG.inputs[1].default_value = .95 if j else .35 if s_ else .55 if e else .055 if 'rue' in noms or g == 'tout' else 0
if SEQ:  # suites d'images en lumière linéaire : goutte (rides de l'eau), arrive (le deuxième camion), grimpe (l'homme sur l'échelle)
    r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '16'; r.image_settings.exr_codec = 'DWAA'; sc.view_settings.look = 'None'; circuit(K.get('circuits', 'lampe+rue')); d, _, pas = K['images'].partition(':'); a, z = [int(x) for x in d.split('-')]; ips = float(K.get('ips', 60)); r.filepath = ''
    for n in range(a, z + 1, int(pas or 1)):
        p = f'{OUT}/{n:04d}.exr'; t = time.time()
        if os.path.exists(p) and os.path.getsize(p): continue
        if SEQ == 'goutte': r_, h_ = surface(n / ips); V, F = tour(list(zip(r_, h_)), 96); bouge(EAU, V)
        if SEQ == 'grimpe': grimpe(float(K.get('pas0', 3.0)) + n / ips / float(K.get('duree', .46)))
        if SEQ == 'arrive':
            T_ = float(K.get('T', 1.15)); X_ = lambda q: float(K.get('xv2', 1.40)) - 7.2 * max(0., 1 - q / T_) ** 2 * 1.0 if q < T_ else float(K.get('xv2', 1.40)); R_ = [o for o in bpy.data.objects if o.get('roue') and o.parent == cam2]; r.use_motion_blur = True; r.motion_blur_shutter = .5
            for j, q in ((n - 1, (n - 1) / ips), (n, n / ips), (n + 1, (n + 1) / ips)):
                x = X_(q); ta = 0 if q < T_ else math.exp(-(q - T_) * 7) * math.sin((q - T_) * 15) * .010; cam2.location.x = x; cam2.rotation_euler.y = ta; cam2.keyframe_insert('location', frame=j); cam2.keyframe_insert('rotation_euler', frame=j)
                for o in R_: o.rotation_euler.y = x / .345; o.keyframe_insert('rotation_euler', frame=j)
            sc.frame_set(n)
        r.filepath = p + '.tmp.exr'; bpy.ops.render.render(write_still=True); os.replace(p + '.tmp.exr', p); print('IMAGE', SEQ, n, round(time.time() - t, 1), 's', flush=True)
elif not globals().get('SUITE'):
    if K.get('webp'): pass
    else: r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_mode = 'RGB'; r.image_settings.color_depth = '16'; r.image_settings.exr_codec = 'DWAA'; sc.view_settings.look = 'None'
    for g in K.get('circuits', 'lampe,rue,eclair,jour').split(','):
        t = time.time(); circuit(g); r.filepath = f'{OUT}/{VUE}-{g}{K.get("suf", "")}.' + ('webp' if K.get('webp') else 'exr'); bpy.ops.render.render(write_still=True); print('CIRCUIT', VUE, g, round(time.time() - t, 1), 's', flush=True)
