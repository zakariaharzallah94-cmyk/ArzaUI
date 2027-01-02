# Scène « Le prix rayé » : une main écrit un prix au crayon, le raye, écrit moins cher ; puis le téléphone s'allume (V1). Fin : un seul prix, sans rature (V2).
# blender -b --factory-startup -P scene3d/crayon.py -- --plan V1 --duree 20 --ips 15 --images 0,30 --echelle .4 --ech 9 --sortie /home/user/pub3d/crayon/essai
import json, os
import numpy as np
ICI2 = os.path.dirname(os.path.abspath(__file__)); src2 = open(f'{ICI2}/chantier.py').read().replace('os.path.dirname(os.path.abspath(__file__))', 'ICI2')
exec(src2[:src2.index('VERT = (')]); exec(src2[src2.index('ACIER = '):].split('; BOIS')[0]); exec('def telephone(' + src2.split('\ndef telephone(')[1].split('\n\n')[0]); exec('def vise(' + src2.split('\ndef vise(')[1].split('\n\n')[0])
TX = '/home/user/pub3d/crayon/'; PLAN = opt('plan', 'V1'); duree = float(opt('duree', 4)); G = json.load(open(f'{ICI2}/../src/crayon-gestes.json')); TR = np.load(TX + 'trace.npz')
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36; cam.data.dof.use_dof = True; cam.data.clip_start = .005
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; fondm = sc.world.node_tree.nodes['Background']; mm = .001; SOL = -.0072


# ---------- Bloc quadrillé, crayon qui apparaît trait par trait ----------
def carte(nom, *c):
    h, l = c[0].shape; a = np.ones((h, l, 4), np.float32)
    for k, x in enumerate(c): a[..., k] = x[::-1]
    i = bpy.data.images.new(nom, l, h, float_buffer=True, alpha=True); i.colorspace_settings.name = 'Non-Color'; i.alpha_mode = 'CHANNEL_PACKED'; i.pixels.foreach_set(a.ravel()); i.update(); i.pack(); return i


pa = mat('papier', rug=.86, tex=TX + 'feuille.png'); N, L = pa.node_tree.nodes, pa.node_tree.links; b = N['Principled BSDF']
def nd(t, **k):
    x = N.new('ShaderNode' + t); [setattr(x, a, v) for a, v in k.items()]; return x
def calc(op, *v, borne=False):
    x = nd('Math', operation=op, use_clamp=borne)
    for i, y in enumerate(v): L.new(y, x.inputs[i]) if hasattr(y, 'links') else setattr(x.inputs[i], 'default_value', y)
    return x.outputs[0]
def im(i, interp='Linear'):
    x = nd('TexImage', interpolation=interp, extension='EXTEND'); x.image = i; y = nd('SeparateColor'); L.new(x.outputs[0], y.inputs[0]); return y.outputs
enc, ins = im(carte('encre', TR['note'], TR['a'], TR['b'])), im(carte('instant', TR['ta'], TR['tb']), 'Closest')
tps = nd('Value'); tps.name = 'temps'; ray = nd('Value'); ray.name = 'rature'; ray.outputs[0].default_value = 1
va = calc('MULTIPLY', enc[1], calc('MULTIPLY_ADD', calc('SUBTRACT', tps.outputs[0], ins[0]), 90, .5, borne=True)); vb = calc('MULTIPLY', calc('MULTIPLY', enc[2], ray.outputs[0]), calc('MULTIPLY_ADD', calc('SUBTRACT', tps.outputs[0], ins[1]), 90, .5, borne=True))
inv = lambda x: calc('SUBTRACT', 1, x); trait = inv(calc('MULTIPLY', calc('MULTIPLY', inv(calc('MULTIPLY', enc[0], .8)), inv(va)), inv(vb)))
co = nd('TexCoord'); g = nd('TexNoise'); g.inputs['Scale'].default_value = 3400; g.inputs['Detail'].default_value = 3; L.new(co.outputs['Object'], g.inputs[0]); gr = nd('MapRange'); L.new(g.outputs[0], gr.inputs[0]); gr.inputs[1].default_value = .26; gr.inputs[2].default_value = .50; gr.inputs[3].default_value = .62
force = calc('MULTIPLY', trait, gr.outputs[0]); mx = nd('Mix', data_type='RGBA'); L.new(calc('MULTIPLY', force, .97), mx.inputs[0]); L.new(N['tex'].outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (.016, .017, .021, 1); L.new(mx.outputs[2], b.inputs['Base Color']); L.new(calc('SUBTRACT', .86, calc('MULTIPLY', force, .42)), b.inputs['Roughness'])
bu = nd('Bump'); bu.inputs['Strength'].default_value = .35; bu.inputs['Distance'].default_value = .00012; L.new(calc('SUBTRACT', g.outputs[0], calc('MULTIPLY', trait, .8)), bu.inputs['Height']); L.new(bu.outputs[0], b.inputs['Normal'])
F = plaque('feuille', .148, .210, pa); F.location.z = 0
tr = random.Random(3); BL = mat('bloc', (.78, .76, .70), .85)
for k in range(9): pose(boite('bl', .148, .210, .00074, BL, .0001, 1), tr.uniform(-.0005, .0005), tr.uniform(-.0005, .0005), -.0005 - k * .00077, rz=tr.uniform(-.15, .15))
pose(boite('dos', .149, .012, .0076, mat('colle', (.10, .16, .30), .6), .0006), 0, .1056, -.0036)

# ---------- Sol : carreaux posés, joints, croisillons, poussière ----------
CAR = pbr('carreau', 'beton', 1.1, (.92, .84, .74), .15, .36); (lambda N_, L_: (lambda b_, x: (setattr(x, 'data_type', 'RGBA'), L_.new(b_.inputs['Base Color'].links[0].from_socket, x.inputs[6]), setattr(x.inputs[7], 'default_value', (.47, .435, .39, 1)), setattr(x.inputs[0], 'default_value', .72), L_.new(x.outputs[2], b_.inputs['Base Color'])))(N_['Principled BSDF'], N_.new('ShaderNodeMix')))(CAR.node_tree.nodes, CAR.node_tree.links); JO = mat('ragreage', (.20, .195, .185), .95); sol = groupe('sol')
for i in range(-1, 2):
    for j in range(-1, 2): o = boite('car', .5975, .5975, .010, CAR, .0012, 3); o.location = (i * .6 + .215, j * .6 + .02, -.005); o.parent = sol
o = plaque('chape', 3, 3, JO); o.location = (0, 0, -.004); o.parent = sol; pose(sol, 0, 0, SOL, rz=8)
def croisillon(x, y, rz, m, z=SOL):
    A_ = [boite('cr', .026, .003, .0045, m, .0005, 2), boite('cr', .003, .026, .0045, m, .0005, 2)]; e = groupe('crois', *A_); pose(e, x, y, z + .0024, rz=rz)
CB, CR_ = mat('crb', (.80, .80, .78), .45), mat('crr', (.62, .05, .025), .4)
for x, y, rz in ((.094, .148, 20), (.112, .121, 63), (.089, .243, -14), (-.088, .176, 35), (-.107, .232, 8), (-.102, -.05, 50), (.103, .305, 40)): croisillon(x, y, rz, CR_ if x > 0 and y < .2 or y > .23 else CB)
importe('measuring_tape_01', -.135, .265, SOL, rz=28)
r7 = random.Random(7); PO = mat('eclat', (.55, .50, .44), .9)
for k in range(420):
    x, y = r7.uniform(-.25, .25), r7.uniform(-.3, .42)
    if abs(x) < .078 and abs(y) < .109: continue
    a = r7.uniform(.0003, .0011); pose(boite('ec', a, a * 1.5, a * .6, PO, .0001, 1), x, y, SOL + a * .3, rz=r7.uniform(0, 180))
GO = mat('gomme', (.035, .034, .034), .9)
for k in range(46): pose(boite('gr', r7.uniform(.0002, .0005), .0004, .0002, GO, .0001, 1), r7.gauss(0, .03), r7.gauss(-.01, .04), .0002)

# ---------- Téléphone de l'artisan ----------
tel = telephone('ecran', 1); pose(tel, .012, .206, SOL + .0045, rz=-6); EM = bpy.data.materials['ecran'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength']

# ---------- Main et crayon ----------
Z_ = np.load(TX + 'main.npz'); me = bpy.data.meshes.new('main'); me.from_pydata([tuple(v) for v in Z_['v']], [], [tuple(int(i) for i in f if i >= 0) for f in Z_['f']]); o = bpy.data.objects.new('main0', me); sc.collection.objects.link(o)
w_ = o.modifiers.new('w', 'WELD'); w_.merge_threshold = 1e-5; s_ = o.modifiers.new('s', 'SUBSURF'); s_.levels = s_.render_levels = 3
MA = bpy.data.objects.new('main', bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))); sc.collection.objects.link(MA); bpy.data.objects.remove(o); me = MA.data
V0 = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V0); V0 = V0.reshape(-1, 3); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); NO = np.zeros_like(V0).ravel(); me.vertices.foreach_get('normal', NO); NO = NO.reshape(-1, 3)
liss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1))
ong, pli, bout, dep = np.zeros(len(V0)), np.zeros(len(V0)), np.zeros(len(V0)), np.zeros(len(V0))
for c, l, h in (('ongle_pouce', .0068, .0082), ('ongle_index', .0050, .0064), ('ongle_majeur', .0050, .0064)):
    q, X, Y, W = Z_[c]; e = V0 - q; a, b_, h_ = e @ X, e @ Y, e @ W; r = (np.abs(a / l) ** 3.2 + np.abs(b_ / h) ** 3.2) ** (1 / 3.2); m = (1 - liss(.90, 1.02, r)) * (np.abs(h_) < .007) * (NO @ W > .1); ong = np.maximum(ong, m); dep += .00035 * m * (1 - liss(.5, .95, r)) - .00045 * np.exp(-((r - 1.06) / .07) ** 2) * (np.abs(h_) < .007) * (NO @ W > .1); bout = np.maximum(bout, np.exp(-(np.linalg.norm(e, axis=1) / .016) ** 2))
for c in ('pli_pouce', 'pli_index1', 'pli_index2', 'pli_majeur1', 'pli_annu'):
    q, X, Y, W = Z_[c]; e = V0 - q; a, b_ = e @ X, e @ Y; m = np.exp(-(a / .0065) ** 2) * (NO @ W > .15) * (np.linalg.norm(e, axis=1) < .014)
    for k, f in ((-.0030, .6), (-.0004, 1), (.0024, .75)): dep -= .00042 * f * m * np.exp(-((b_ - k - .0006 * np.cos(a * 420)) / .00062) ** 2)
    bout = np.maximum(bout, .8 * np.exp(-(np.linalg.norm(e, axis=1) / .012) ** 2))
V0 = V0 + NO * dep[:, None].astype(np.float32)
for nom, v in (('ongle', ong), ('rouge', bout)): me.attributes.new(nom, 'FLOAT', 'POINT').data.foreach_set('value', v.astype(np.float32))
pe = mat('peau', rug=.5); N, L = pe.node_tree.nodes, pe.node_tree.links; b = N['Principled BSDF']; at = lambda n: (lambda x: x.outputs['Fac'])(nd('Attribute', attribute_name=n))
def mel_(f, a, c):
    x = nd('Mix', data_type='RGBA'); L.new(f, x.inputs[0]); L.new(a, x.inputs[6]) if hasattr(a, 'links') else setattr(x.inputs[6], 'default_value', (*a, 1)); x.inputs[7].default_value = (*c, 1); return x.outputs[2]
def bruit(e, d, rg=.6, vec=None):
    x = nd('TexNoise'); x.inputs['Scale'].default_value = e; x.inputs['Detail'].default_value = d; x.inputs['Roughness'].default_value = rg; L.new(vec or nd('TexCoord').outputs['Generated'], x.inputs[0]); return x.outputs[0]
taches = nd('MapRange'); L.new(bruit(9, 6), taches.inputs[0]); taches.inputs[1].default_value = .35; taches.inputs[2].default_value = .72
pous = nd('MapRange'); L.new(bruit(26, 8, .72), pous.inputs[0]); pous.inputs[1].default_value = .50; pous.inputs[2].default_value = .78; pous.inputs[4].default_value = .42
cl = mel_(taches.outputs[0], (.43, .215, .135), (.34, .145, .085)); cl = mel_(calc('MULTIPLY', at('rouge'), .55), cl, (.50, .17, .11)); cl = mel_(pous.outputs[0], cl, (.60, .53, .46)); cl = mel_(calc('MULTIPLY', at('ongle'), .8), cl, (.60, .34, .26)); L.new(cl, b.inputs['Base Color'])
L.new(calc('SUBTRACT', calc('MULTIPLY_ADD', bruit(40, 4), .25, .42), calc('MULTIPLY', at('ongle'), .22)), b.inputs['Roughness']); b.inputs['Subsurface Weight'].default_value = .16; b.inputs['Subsurface Radius'].default_value = (.0045, .0014, .0007); b.inputs['Subsurface Scale'].default_value = 1; b.inputs['Specular IOR Level'].default_value = .42
vo = nd('TexVoronoi', feature='DISTANCE_TO_EDGE'); vo.inputs['Scale'].default_value = 130; L.new(nd('TexCoord').outputs['Generated'], vo.inputs[0]); bu = nd('Bump'); bu.inputs['Strength'].default_value = .5; bu.inputs['Distance'].default_value = .00022
L.new(calc('MULTIPLY', calc('ADD', calc('MULTIPLY', calc('MINIMUM', vo.outputs[0], .12), 5), calc('MULTIPLY', bruit(70, 7, .7), .9)), calc('SUBTRACT', 1, at('ongle'))), bu.inputs['Height']); L.new(bu.outputs[0], b.inputs['Normal']); me.materials.clear(); me.materials.append(pe)
D = Vector(Z_['d']); CRA = groupe('crayon', tour('minec', [(.00025, 0), (.0010, .0042)], mat('mine', (.03, .03, .034), .32), 20), tour('boisc', [(.0010, .0042), (.0036, .0195)], pbr('boisc', 'plywood', .05, (1, .82, .62), .2, .75), 28),
    tour('laque', [(.0034, .0188), (.0039, .0215), (.0039, .168), (.0036, .1685)], mat('laque', (.42, .022, .018), .26, coat=.7), 6), tour('boutc', [(.0036, .1685), (.0034, .176), (.0008, .177)], mat('boutc', (.75, .72, .66), .5), 24)); CRA.rotation_mode = 'QUATERNION'
BR = Vector(Z_['bras']).normalized(); pw = Vector(Z_['w']); MC = pbr('manche', 'rough_linen', .10, (.16, .20, .27), .9, .9)
SM = tour('manchet', [(.0300, .004), (.0335, .000), (.0350, .003), (.0352, .026), (.0342, .029), (.0372, .034), (.0400, .10), (.0440, .30)], MC, 72); SM.modifiers.new('e', 'SOLIDIFY').thickness = .0016
me2 = SM.data
for v in me2.vertices: a = math.atan2(v.co.y, v.co.x); k = 1 + .045 * math.sin(3 * a + v.co.z * 40) * min(1, v.co.z / .04) + .02 * math.sin(7 * a - v.co.z * 90); v.co.x *= 1.02 * k; v.co.y *= .86 * k
SM.rotation_mode = 'QUATERNION'; SM.rotation_quaternion = BR.to_track_quat('Z', 'Y')
MINE = TR['mine']; from_n = np.exp(-.5 * (np.arange(-45, 46) / 15.) ** 2); from_n /= from_n.sum(); DOUX = np.stack([np.convolve(np.pad(MINE[:, k], 45, mode='edge'), from_n, 'valid') for k in range(3)], 1); DOUX[:, 2] = np.maximum(DOUX[:, 2] * .9, 0)
SUIT = (1 - liss(.045, .092, np.linalg.norm(V0, axis=1)))[:, None]


def main_a(p, s):  # p : mine ; s : position lissée de la main (les doigts font les lettres, le poignet glisse)
    p, s = np.asarray(p, np.float32), np.asarray(s, np.float32); me.vertices.foreach_set('co', (V0 + s + SUIT * (p - s)).astype(np.float32).ravel()); me.update()
    h = np.array(D) * .100 + s + .25 * (p - s); CRA.location = p; CRA.rotation_quaternion = (Vector(h) - Vector(p)).to_track_quat('Z', 'Y'); SM.location = Vector(s) + pw + BR * .030


def temps(t): pa.node_tree.nodes['temps'].outputs[0].default_value = t


# ---------- Lumière : fin de journée par une fenêtre ----------
su = bpy.data.lights.new('soleil', 'SUN'); su.energy = 5.2; su.angle = rad(.9); su.color = (1, .74, .46); so = bpy.data.objects.new('soleil', su); sc.collection.objects.link(so); DS = Vector((.80, -.42, -.50)).normalized(); so.rotation_euler = DS.to_track_quat('-Z', 'Y').to_euler()
fondm.inputs[0].default_value = (.40, .52, .72, 1); fondm.inputs[1].default_value = .42; lampe('AREA', -.7, .9, .9, 5.5, (1, .90, .78), (0, 0, 0), .8)
CA = mat('cadre', (.5, .5, .5), .9)
for d_, l_, e_ in ((-.36, 1.4, .30), (.150, 1.4, .020), (.52, 1.4, .26)):  # montants de la fenêtre : ombres douces en travers du bloc
    q = Vector((0, .03, 0)) - DS * .85; a_ = Vector((0, 0, 1)).cross(DS).normalized(); o = boite('mont', l_, e_, .01, CA, .001, 1); o.location = q + a_.cross(DS).normalized() * d_; o.rotation_euler = DS.to_track_quat('Z', 'Y').to_euler(); o.visible_camera = False; o.visible_glossy = False
patine(sauf=('ecran', 'tel', 'papier', 'peau', 'mine', 'laque', 'bloc'), poussiere=.30, brillance=.12, couleur=(.60, .55, .48))

R0 = json.load(open(f'{ICI2}/../src/crayon.json'))['lignes'][6]['b'] / 60 + .15; LIG = [y * mm for y in G['y']]; CEN = [(G['ecrit'][k][0] - .55, LIG[k]) for k in range(4)]


def camera(x, y, dist, foc=62, gauche=33, bas=15, rol=9, net=None, ouv=8):  # vue de gauche et un peu d'en bas ; le haut de l'image suit le haut du bloc
    c = Vector((x, y, 0)); d = Vector((-math.tan(rad(gauche)), -math.tan(rad(bas)), 1)).normalized(); vise(c + d * dist, c, foc, ouv, net or c)
    h = Vector((math.sin(rad(rol)), math.cos(rad(rol)), 0)); X = h.cross(d).normalized(); cam.rotation_euler = Matrix((X, d.cross(X), d)).transposed().to_euler()


def V1(t):
    i = t * 60; k = min(int(i), len(MINE) - 2); u = i - k; p, s = MINE[k] * (1 - u) + MINE[k + 1] * u, DOUX[k] * (1 - u) + DOUX[k + 1] * u; main_a(p, s); temps(t)
    y = LIG[0]
    for (d_, l_) in CEN[1:]: y += (l_ - y) * lis(d_, d_ + 1.0, t)
    ret = lis(R0, R0 + 1.35, t); q = lis(G['sort'] + .35, G['sort'] + 1.6, t) * (1 - ret); y += (LIG[1] - .012 - y) * ret; v = G['vibre']; al = lis(v, v + .12, t); EM.default_value = 1.9 * al
    vb = max(0, 1 - abs(t - v - .28) / .30) * math.sin(t * 190) + max(0, 1 - abs(t - v - .95) / .30) * math.sin(t * 190); tel.location.x = .012 + .0005 * vb; tel.rotation_euler = (0, 0, rad(-6 + .35 * vb))
    dist = .215 + .070 * lis(1.5, G['ecrit'][3][0], t) + (.035 - .03 * lis(R0 + 1.2, duree + .4, t)) * ret - .012 * lis(0, 1.5, t); z = lis(v + .6, R0, t); camera(-.0125 * (1 - ret) - .006 * ret + (.026 - .004 * z) * q, (y - .003) * (1 - q) + (.222 - .003 * z) * q, dist * (1 - q) + (.258 - .045 * z) * q, gauche=33 - 29 * q - 20 * ret, bas=15 + 5 * q, rol=9 - 7 * q - 3 * ret, net=(0, y + .006, 0) if q < .02 else None)


def V2(t):  # il réécrit le prix en entier, sans le rayer, puis la main se retire
    pa.node_tree.nodes['rature'].outputs[0].default_value = 0; e = G['ecrit'][0][1]; temps(min(t, e + .1)); k = min(int(t * 60), int(e * 60) - 1); q = lis(e + .25, e + 1.7, t); p = MINE[k] + np.array([.13, -.15, .035]) * q + np.array([0, 0, .006]) * lis(e + .05, e + .27, t); s = DOUX[k] + np.array([.13, -.15, .035]) * q; main_a(p, s); EM.default_value = 0
    camera(-.0125, LIG[0] - .003, .236 - .010 * lis(0, duree, t), net=(0, LIG[0] + .006, 0))


def V3(t):  # le téléphone posé à côté du bloc, écran éteint : l'écran de l'app est posé au montage
    main_a((.5, -.6, .3), (.5, -.6, .3)); temps(30); EM.default_value = 0; CRA.location = (.0625, .137, SOL + .0043); CRA.rotation_quaternion = Vector((.10, 1, .002)).to_track_quat('Z', 'Y'); camera(.013, .197, .335, gauche=5, bas=17, rol=1, net=(.012, .206, 0), ouv=11)


if '--reperes' in sys.argv:  # positions à l'écran (px) des prix pendant V1, et des coins de l'écran du téléphone dans V3
    from bpy_extras.object_utils import world_to_camera_view as wc
    sc.render.resolution_x, sc.render.resolution_y = 1080, 1920; px = lambda p: (lambda q: [round(q.x * 1080, 1), round((1 - q.y) * 1920, 1)])(wc(sc, cam, Vector(p))); suit = []
    for n in range(int(duree * 30) + 1): V1(n / 30); bpy.context.view_layer.update(); suit.append([px((x, y, 0)) for y in LIG for x in (-.034, .020)])
    V3(0); bpy.context.view_layer.update(); e = next(o for o in bpy.data.objects if o.name.startswith('ecran') and o.parent == tel); coins = [px(e.matrix_world @ Vector((sx * .0695 / 2, sy * .1495 / 2, 0))) for sx, sy in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
    json.dump(dict(prix=suit, coins=coins), open(f'{ICI2}/../src/crayon-reperes.json', 'w')); print('coins', coins, 'prix à 13 s', suit[390]); os._exit(0)

SOIR = False; exec(src2[src2.index('r = sc.render;'):].replace('AgX - High Contrast', 'AgX - Medium High Contrast').replace("file_format = 'PNG'", "file_format = 'JPEG'; r.image_settings.quality = 96").replace('.png', '.jpg').replace("opt('expo', .55 if SOIR else .10)", "opt('expo', .55)"))
