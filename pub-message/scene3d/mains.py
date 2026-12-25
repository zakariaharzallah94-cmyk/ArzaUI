# Les deux mains et le téléphone, fond et écran transparents (l'écran est posé au montage) : blender -b --factory-startup -P mains.py -- --images 0,10 --ips 30 --echelle .5 --ech 8 --sortie <dossier>
import json, os, time
import numpy as np
ICIM = os.path.dirname(os.path.abspath(__file__)); D3 = ICIM + '/../../pub-devis/scene3d'; ICI2 = D3
src2 = open(f'{D3}/chantier.py').read().replace('os.path.dirname(os.path.abspath(__file__))', 'ICI2'); exec(src2[:src2.index('VERT = (')]); exec('def vise(' + src2.split('\ndef vise(')[1].split('\n\n')[0])
cr = open(f'{D3}/crayon.py').read(); Z_ = np.load('/home/user/pub3d/message/pouces.npz'); mm = .001; GE = json.load(open(f'{ICIM}/../src/pouces.json')); duree = GE['duree']; IPS = float(opt('ips', 30)); PPM = GE['ppm']; CY = GE['cy']
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36; cam.data.clip_start = .005
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; fondm = sc.world.node_tree.nodes['Background']
# --- peau (matière de crayon.py), ongles et plis au repos
liss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1)); m_ = bpy.data.meshes.new('main'); F_ = Z_['f']; m_.from_pydata([tuple(v) for v in Z_['v']], [], [tuple(int(i) for i in f if i >= 0) for f in F_]); me = m_
me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); V0 = Z_['v'].astype(np.float32); NO = np.zeros(V0.size, np.float32); me.vertices.foreach_get('normal', NO); NO = NO.reshape(-1, 3)
ong, pli, bout, dep = np.zeros(len(V0)), np.zeros(len(V0)), np.zeros(len(V0)), np.zeros(len(V0)); bloc = cr[cr.index("for c, l, h in (('ongle_pouce'"):cr.index('SUIT = ')].split('\n')
nail = '\n'.join(bloc[:bloc.index(next(l for l in bloc if l.startswith('for nom, v in')))]).replace(", ('ongle_majeur', .0050, .0064)", '').replace(", 'pli_majeur1', 'pli_annu'", ''); exec(nail)
exec('\n'.join(l for l in bloc if l.startswith('for nom, v in')))
pea = cr[cr.index("pe = mat('peau'"):cr.index('D = Vector(Z_[')]; exec('def nd(t, **k):\n    x = N.new("ShaderNode" + t); [setattr(x, a, v) for a, v in k.items()]; return x\n' + 'def calc(op, *v, borne=False):\n' + cr.split('def calc(op, *v, borne=False):\n')[1].split('\ndef im(')[0]); exec(pea.replace('pous.inputs[4].default_value = .42', 'pous.inputs[4].default_value = .05'))
OS, R_, GR, XS, YS = list(Z_['os']), Z_['repos'], Z_['grille'], Z_['xs'], Z_['ys']; VH = np.concatenate([V0, np.ones((len(V0), 1), np.float32)], 1); WF = Z_['w']
src = open(f'{ICIM}/pouces.py').read(); mc = open(f'{D3}/main-crayon.py').read(); PO = np.load('/home/user/pub3d/message/os.npz'); R0 = {n: PO[n] for n in PO.files}; P0 = {n: M[:3, 3].copy() for n, M in R0.items()}
exec(mc[mc.index('DOIGTS = '):mc.index('\ndef pose(x)')]); exec(src[src.index('\ndef pose(x)'):src.index('\npeau = lambda')])
def angles(x, y, z):  # pose de la grille (mm), interpolée
    def lin(k):
        i = np.clip((x - XS[0]) / (XS[1] - XS[0]), 0, len(XS) - 1.001); j = np.clip((y - YS[0]) / (YS[1] - YS[0]), 0, len(YS) - 1.001); a, b, u, v = int(i), int(j), i % 1, j % 1; g = GR[k]; return (g[b, a] * (1 - u) + g[b, a + 1] * u) * (1 - v) + (g[b + 1, a] * (1 - u) + g[b + 1, a + 1] * u) * v
    h = (z + .6) / 8.6; return lin(0) * (1 - h) + lin(1) * h
me2 = me.copy(); idx = np.array([v for f in F_ for v in (f[f >= 0][::-1])]); MA = [bpy.data.objects.new('droite', me), bpy.data.objects.new('gauche', me2)]; [sc.collection.objects.link(o) for o in MA]; MA[1].scale.x = -1
actifs = [i for i in range(len(OS)) if WF[:, i].max() > 1e-4]
def main(o, x):
    T = pose(x); q = np.zeros((len(V0), 3), np.float32)
    for i in actifs: M = T.get(OS[i], T['wrist']).astype(np.float32); w = WF[:, i]; s = np.flatnonzero(w > 1e-4); q[s] += w[s, None] * (VH[s] @ M[:3].T)
    o.data.vertices.foreach_set('co', q.ravel()); o.data.update()
def etat(t):
    f = min(max(t * 60, 0), len(GE['d']) - 1.001); i = int(f); u = f - i
    for k, c in enumerate(('d', 'g')):
        a, b = GE[c][i], GE[c][i + 1]; p = [a[j] * (1 - u) + b[j] * u for j in range(3)]; x = angles(*p).copy(); x[:3] += (.0011 * (p[0] - 16), .0009 * (p[1] + 46), .0012 * (p[0] - 16)); main(MA[k], x)
# --- téléphone : cadre et écran (éclaire, mais invisible pour la caméra)
CO = mat('coque', (.018, .019, .022), .32, metal=.9); VE = mat('verre', (.004, .004, .005), .08)
def arrondi(l, h, r, n=14): return [(sx * (l / 2 - r) + r * math.cos(a), sy * (h / 2 - r) + r * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in (math.radians(a0 + 90 * k / n) for k in range(n + 1))]
def dalle(nom, l, h, r, z, m): p = arrondi(l, h, r); q = bpy.data.meshes.new(nom); q.from_pydata([(x, y, z) for x, y in p], [], [tuple(range(len(p)))]); q.materials.append(m); o = bpy.data.objects.new(nom, q); sc.collection.objects.link(o); return o
AN = [(-.0082, .0022), (-.0076, .0007), (-.0062, 0), (-.0020, 0), (-.0008, .0004), (-.0002, .0011)]; an = [[(x, y, z) for x, y in arrondi(.0745 - 2 * i, .1565 - 2 * i, .0125 - i)] for z, i in AN]; n_ = len(an[0]); q = bpy.data.meshes.new('corps'); q.from_pydata(sum(an, []), [], [tuple(range(n_))[::-1]] + [(a * n_ + k, a * n_ + (k + 1) % n_, (a + 1) * n_ + (k + 1) % n_, (a + 1) * n_ + k) for a in range(len(AN) - 1) for k in range(n_)]); q.materials.append(CO); q.polygons.foreach_set('use_smooth', [True] * len(q.polygons)); sc.collection.objects.link(bpy.data.objects.new('corps', q))
dalle('vitre', .0725, .1545, .0115, -.00018, VE); EC = bpy.data.materials.new('ecran'); EC.use_nodes = True; N, L = EC.node_tree.nodes, EC.node_tree.links; N.clear(); so = N.new('ShaderNodeOutputMaterial'); mi = N.new('ShaderNodeMixShader'); ho = N.new('ShaderNodeHoldout'); em = N.new('ShaderNodeEmission'); lp = N.new('ShaderNodeLightPath')
em.inputs[0].default_value = (.72, .82, 1, 1); em.inputs[1].default_value = float(opt('ecran', .9)); L.new(lp.outputs['Is Camera Ray'], mi.inputs[0]); L.new(em.outputs[0], mi.inputs[1]); L.new(ho.outputs[0], mi.inputs[2]); L.new(mi.outputs[0], so.inputs[0]); dalle('ecran', GE['ecran'][0] * mm, GE['ecran'][1] * mm, .0100, -.00005, EC)
# --- lumière : lampe de chevet à gauche, fenêtre bleue à droite
fondm.inputs[0].default_value = (.10, .15, .26, 1); fondm.inputs[1].default_value = .35; lampe('AREA', -.42, .30, .34, 3.4, (1, .66, .36), (0, -.06, 0), .22); lampe('AREA', .55, .10, .50, 2.6, (.50, .68, 1), (0, -.06, 0), .5); lampe('AREA', .05, .6, .25, 1.2, (1, .74, .48), (0, 0, 0), .4)
di = .62; cam.location = (0, (CY - 960) / PPM * mm, di); cam.rotation_euler = (0, 0, 0); cam.data.lens = 36 * di / (1920 / PPM * mm)
r = sc.render; r.engine = 'CYCLES'; sc.cycles.device = 'CPU'; r.film_transparent = True; ec = float(opt('echelle', .5)); r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, round(ec * 100); sc.cycles.samples = int(opt('ech', 8)); sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.cycles.max_bounces = 5; sc.cycles.use_adaptive_sampling = False; r.use_persistent_data = True; r.threads_mode = 'AUTO'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(opt('expo', 0)); r.image_settings.file_format = 'WEBP'; r.image_settings.color_mode = 'RGBA'; r.image_settings.quality = 94
S = opt('sortie', '/home/user/pub3d/message/essai-mains'); os.makedirs(S, exist_ok=True); im = opt('images', ''); SEUL = opt('seul', ''); [setattr(o, 'hide_render', o.name in ('droite', 'gauche')) for o in bpy.data.objects if SEUL == 'cadre']
if SEUL == 'mains':
    ho_ = bpy.data.materials.new('trou'); ho_.use_nodes = True; n_ = ho_.node_tree; n_.nodes.clear(); a_, b_ = n_.nodes.new('ShaderNodeHoldout'), n_.nodes.new('ShaderNodeOutputMaterial'); n_.links.new(a_.outputs[0], b_.inputs[0])
    for q_ in ('corps', 'vitre'): bpy.data.objects[q_].data.materials.clear(); bpy.data.objects[q_].data.materials.append(ho_)
L_ = [int(i) for i in im.split(',')] if im else [i for i in GE['rendre']]
for i in L_:
    p = f'{S}/{i:04d}.webp'
    if os.path.exists(p) and '--reprise' in sys.argv: continue
    t0 = time.time(); etat(i / IPS); r.filepath = p; bpy.ops.render.render(write_still=True); print('IMAGE', i, round(time.time() - t0, 1), 's', flush=True)
