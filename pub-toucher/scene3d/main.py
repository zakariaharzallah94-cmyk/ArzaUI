# La main de la pub : --pose poing (il cogne) ou index (il touche), dos de la main vers nous, avant-bras en bas à droite. Main « generic-hand » (WebXR Input Profiles, MIT). Fond transparent, mêmes lumières que tableau.py
# blender -b --factory-startup -P main.py -- --pose poing|index -- --glb <right.glb> --sortie <dossier> [--l 700] [--ech 60]   → <pose>.png + <pose>.json (bout du doigt en pixels, pixels par mètre)
import sys, os, math, json, numpy as np
ICI = os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('-P') + 1])); A_ = sys.argv; GLB = A_[A_.index('--glb') + 1]
exec(open('/home/user/ArzaUI/portfolio-sites/tools/atelier.py').read()); POSE = K.get('pose', 'index'); GA = POSE == 'gant'; PO = POSE == 'poing' or GA; EL = float(K.get('inc', 52 if PO else 26)); PE = float(K.get('pen', -24 if PO else -20))
bpy.ops.import_scene.gltf(filepath=GLB); S = open(ICI + '/../../pub-devis/scene3d/main-crayon.py').read()
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); me = next(o for o in bpy.data.objects if o.type == 'MESH' and 'hand' in o.name); bpy.context.view_layer.update()
exec(S[S.index('R0 = {'):S.index('def pose(x)')]); ap = lambda M, p: M[:3, :3] @ p + M[:3, 3]
T = {'wrist': np.eye(4)}
for f, x in {'index': (.04, 1.24, 1.55, .85) if PO else (.03, .10, .16, .10), 'middle': (.02, 1.12, 1.55, .85), 'ring': (-.02, 1.22, 1.55, .85), 'pinky': (-.06, 1.26, 1.45, .85)}.items(): T[DOIGTS[f][0]] = np.eye(4); T.update(chaine(DOIGTS[f][1:], x[1:], x[0]))
B = R0[POUCE[0]]; g = rot(B[:3, 1], .42, P0[POUCE[0]]) @ rot(B[:3, 2], .55, P0[POUCE[0]]) @ rot(B[:3, 0], -.42, P0[POUCE[0]]); T[POUCE[0]] = g; T.update(chaine(POUCE[1:], (.55, .75), 0, g))
# maillage fin au repos puis pose
W = np.array(me.matrix_world); m0 = me.copy(); m0.data = me.data.copy(); sc.collection.objects.link(m0); m0.modifiers.clear(); a = m0.modifiers.new('w', 'WELD'); a.merge_threshold = 1e-5; a = m0.modifiers.new('s', 'SUBSURF'); a.levels = a.render_levels = 3; m0.parent = None
dg = bpy.context.evaluated_depsgraph_get(); fin = bpy.data.meshes.new_from_object(m0.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); G = {g.index: g.name for g in me.vertex_groups}; OS = sorted(R0); V = np.array([W @ np.array([*v.co, 1]) for v in fin.vertices]); w = np.zeros((len(V), len(OS)))
for i, v in enumerate(fin.vertices):
    for g in v.groups:
        if G[g.group] in OS: w[i, OS.index(G[g.group])] += g.weight
w[w.sum(1) == 0, OS.index('wrist')] = 1; w /= w.sum(1, keepdims=True)
# axes de la main : doigt = -Z de l'os, dos = +Y ; le doigt monte en s'enfonçant un peu vers le tableau, le dos regarde la caméra (-y)
ax_ = 'middle-finger-metacarpal' if PO else 'index-finger-phalanx-proximal'; I = R0[ax_]; MI = T.get(ax_, np.eye(4))[:3, :3]; u, n = -(MI @ I[:3, 2]), MI @ I[:3, 1]; n = n - u * (u @ n); n /= np.linalg.norm(n); H = np.column_stack([u, n, np.cross(u, n)])
pen, inc = math.radians(PE), math.radians(EL); U = np.array([math.sin(pen) * math.cos(inc), math.sin(inc), math.cos(pen) * math.cos(inc)]); N_ = np.array([.16, -1., 0]); N_ -= U * (U @ N_); N_ /= np.linalg.norm(N_); R = np.column_stack([U, N_, np.cross(U, N_)]) @ H.T
bt = ap(T['middle-finger-phalanx-intermediate'], P0['middle-finger-phalanx-intermediate']) if PO else ap(T['index-finger-tip'], P0['index-finger-tip']); E = 1.22; monde_ = lambda q: (R @ (q - bt).T).T * E
Q = np.einsum('vb,bij,vj->vi', w, np.stack([T.get(n_, T['wrist']) for n_ in OS]), V)[:, :3]; Q = monde_(Q)
me2 = fin; me2.vertices.foreach_set('co', Q.astype(np.float32).ravel()); me2.update(); me2.polygons.foreach_set('use_smooth', np.ones(len(me2.polygons), bool)); NO = np.zeros(len(Q) * 3, np.float32); me2.vertices.foreach_get('normal', NO); NO = NO.reshape(-1, 3)
if ((NO * (Q - Q.mean(0))).sum(1)).mean() < 0: me2.flip_normals(); NO = -NO
liss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1)); ong, bout, dep = (np.zeros(len(Q)) for _ in range(3))
def rep(n_, rec, dos): b_ = R0[n_]; return (monde_(ap(T[n_], P0[n_] + b_[:3, 2] * rec + b_[:3, 1] * dos)[None])[0], *(R @ T[n_][:3, :3] @ b_[:3, k] for k in (0, 2, 1)))
for n_, rec, dos, l, h in (('index-finger-tip', .005, .0068, .0050, .0064), ('thumb-tip', .007, .0085, .0068, .0082)):
    q, X, Y, Z = rep(n_, rec, dos); e = (Q - q) / E; a, b_, h_ = e @ X, e @ Y, e @ Z; r_ = (np.abs(a / l) ** 3.2 + np.abs(b_ / h) ** 3.2) ** (1 / 3.2); k = (np.abs(h_) < .007) * (NO @ Z > .1); m = (1 - liss(.90, 1.02, r_)) * k; ong = np.maximum(ong, m); dep += .00035 * m * (1 - liss(.5, .95, r_)) - .00045 * np.exp(-((r_ - 1.06) / .07) ** 2) * k; bout = np.maximum(bout, np.exp(-(np.linalg.norm(e, axis=1) / .016) ** 2))
for n_, dos in (('index-finger-phalanx-intermediate', .0105), ('index-finger-phalanx-distal', .008), ('thumb-phalanx-distal', .010)):
    q, X, Y, Z = rep(n_, 0, dos); e = (Q - q) / E; a, b_ = e @ X, e @ Y; m = np.exp(-(a / .0065) ** 2) * (NO @ Z > .15) * (np.linalg.norm(e, axis=1) < .014)
    for k, f in ((-.0030, .6), (-.0004, 1), (.0024, .75)): dep -= .00046 * f * m * np.exp(-((b_ - k - .0006 * np.cos(a * 420)) / .00062) ** 2)
    bout = np.maximum(bout, .8 * np.exp(-(np.linalg.norm(e, axis=1) / .012) ** 2))
for f in ('middle', 'ring', 'pinky', 'index'):
    q = monde_(ap(T[f'{f}-finger-phalanx-proximal'], P0[f'{f}-finger-phalanx-proximal'])[None])[0]; bout = np.maximum(bout, .5 * np.exp(-(np.linalg.norm((Q - q) / E, axis=1) / .016) ** 2))
me2.vertices.foreach_set('co', (Q + NO * dep[:, None] * E).astype(np.float32).ravel()); me2.update()
for nom, v in (('ongle', ong), ('rouge', bout)): me2.attributes.new(nom, 'FLOAT', 'POINT').data.foreach_set('value', v.astype(np.float32))
for o in list(bpy.data.objects):
    if o in (me, m0, arm) or o.parent == arm: o.hide_render = True
MA = bpy.data.objects.new('main', me2); sc.collection.objects.link(MA)
pe = bpy.data.materials.new('peau'); pe.use_nodes = True; N, L_ = pe.node_tree.nodes, pe.node_tree.links; b = N['Principled BSDF']
def nd(t, **k): x = N.new('ShaderNode' + t); [setattr(x, c, v) for c, v in k.items()]; return x
def mel(f, a, c): x = nd('Mix', data_type='RGBA'); L_.new(f, x.inputs[0]); L_.new(a, x.inputs[6]) if hasattr(a, 'links') else setattr(x.inputs[6], 'default_value', (*a, 1)); x.inputs[7].default_value = (*c, 1); return x.outputs[2]
def calc(op, a, c, d=0.):
    x = nd('Math', operation=op)
    for i, v in enumerate((a, c, d)): L_.new(v, x.inputs[i]) if hasattr(v, 'links') else setattr(x.inputs[i], 'default_value', v)
    return x.outputs[0]
def br(e, d, rg=.6): x = nd('TexNoise'); x.inputs['Scale'].default_value = e; x.inputs['Detail'].default_value = d; x.inputs['Roughness'].default_value = rg; L_.new(nd('TexCoord').outputs['Object'], x.inputs[0]); return x.outputs[0]
at = lambda n_: nd('Attribute', attribute_name=n_).outputs['Fac']; ta = nd('MapRange'); L_.new(br(60, 6), ta.inputs[0]); ta.inputs[1].default_value = .35; ta.inputs[2].default_value = .72
cl = mel(ta.outputs[0], (.46, .235, .15), (.36, .16, .095)); cl = mel(calc('MULTIPLY', at('rouge'), .55), cl, (.50, .17, .11)); cl = mel(calc('MULTIPLY', at('ongle'), .8), cl, (.62, .37, .29)); L_.new(cl, b.inputs['Base Color'])
L_.new(calc('SUBTRACT', calc('MULTIPLY_ADD', br(260, 4), .25, .42), calc('MULTIPLY', at('ongle'), .22)), b.inputs['Roughness']); b.inputs['Subsurface Weight'].default_value = .16; b.inputs['Subsurface Radius'].default_value = (.0045, .0014, .0007); b.inputs['Subsurface Scale'].default_value = 1; b.inputs['Specular IOR Level'].default_value = .42
vo = nd('TexVoronoi', feature='DISTANCE_TO_EDGE'); vo.inputs['Scale'].default_value = 900; L_.new(nd('TexCoord').outputs['Object'], vo.inputs[0]); bu = nd('Bump'); bu.inputs['Strength'].default_value = .45; bu.inputs['Distance'].default_value = .00022
L_.new(calc('MULTIPLY', calc('ADD', calc('MULTIPLY', calc('MINIMUM', vo.outputs[0], .12), 5), calc('MULTIPLY', br(480, 7, .7), .9)), calc('SUBTRACT', 1, at('ongle'))), bu.inputs['Height']); L_.new(bu.outputs[0], b.inputs['Normal']); me2.materials.clear(); me2.materials.append(pe)
if GA:   # le gant de boxe : le poing gonflé, un pouce, du cuir bleu ; un poignet crème à lacets
    pou = bpy.data.meshes.new('pou'); bm_ = __import__('bmesh').new(); __import__('bmesh').ops.create_uvsphere(bm_, u_segments=40, v_segments=24, radius=1.); bm_.to_mesh(pou); bm_.free(); lo, hi = Q.min(0), Q.max(0); w_ = monde_(P0['wrist'][None])[0]; hz = hi[2] - w_[2]
    pc = np.zeros(len(pou.vertices) * 3); pou.vertices.foreach_get('co', pc); pc = pc.reshape(-1, 3); inc_ = math.radians(16); px_, pz_ = pc[:, 0] * .0175 * E, pc[:, 2] * .036 * E; cxm = Q[Q[:, 2] > w_[2] + hz * .35][:, 0].min()
    pc = np.stack([cxm - .004 * E + px_ * math.cos(inc_) + pz_ * math.sin(-inc_), lo[1] + .038 * E + pc[:, 1] * .018 * E, w_[2] + hz * .40 - px_ * math.sin(-inc_) + pz_ * math.cos(inc_)], 1); pou.vertices.foreach_set('co', pc.ravel()); po_ = bpy.data.objects.new('pou', pou); sc.collection.objects.link(po_)
    bpy.ops.object.select_all(action='DESELECT'); po_.select_set(True); MA.select_set(True); bpy.context.view_layer.objects.active = MA; bpy.ops.object.join()
    for t_, k_ in (('REMESH', dict(mode='VOXEL', voxel_size=.0022 * E)), ('DISPLACE', dict(strength=.0150 * E, mid_level=0)), ('REMESH', dict(mode='VOXEL', voxel_size=.0022 * E)), ('SMOOTH', dict(iterations=34, factor=.6)), ('SUBSURF', dict(levels=1, render_levels=1))):
        m_ = MA.modifiers.new(t_, t_); [setattr(m_, a_, b_) for a_, b_ in k_.items()]
    bpy.ops.object.convert(target='MESH'); bpy.ops.object.shade_smooth(); cu = bpy.data.materials.new('cuir'); cu.use_nodes = True; N, L_ = cu.node_tree.nodes, cu.node_tree.links; b = N['Principled BSDF']
    ta = nd('MapRange'); L_.new(br(26, 6), ta.inputs[0]); ta.inputs[1].default_value = .35; ta.inputs[2].default_value = .72; L_.new(mel(ta.outputs[0], (.016, .055, .42), (.010, .036, .30)), b.inputs['Base Color']); b.inputs['Roughness'].default_value = .34; b.inputs['Coat Weight'].default_value = .55; b.inputs['Coat Roughness'].default_value = .18
    vo = nd('TexVoronoi', feature='DISTANCE_TO_EDGE'); vo.inputs['Scale'].default_value = 420; L_.new(nd('TexCoord').outputs['Object'], vo.inputs[0]); bu = nd('Bump'); bu.inputs['Strength'].default_value = .5; bu.inputs['Distance'].default_value = .0004; L_.new(calc('ADD', calc('MULTIPLY', calc('MINIMUM', vo.outputs[0], .12), 5), calc('MULTIPLY', br(34, 5), 3.5)), bu.inputs['Height']); L_.new(bu.outputs[0], b.inputs['Normal']); MA.data.materials.clear(); MA.data.materials.append(cu)
# manche de blouson de travail
pw = monde_(P0['wrist'][None])[0]; bras = R @ R0['wrist'][:3, 2]; bras /= np.linalg.norm(bras); PR = [(.046, -.012), (.0520, -.010), (.0535, .002), (.0530, .030), (.0520, .058), (.0490, .062), (.0420, .063), (.0420, .10), (.0480, .34)] if GA else [(.0300, .002), (.0345, .000), (.0362, .003), (.0364, .020), (.0352, .023), (.0385, .028), (.0420, .10), (.0480, .34)]
t_ = np.linspace(0, len(PR) - 1, 90); rr = np.interp(t_, range(len(PR)), [p[0] for p in PR]); zz = np.interp(t_, range(len(PR)), [p[1] for p in PR]); an = np.linspace(0, 2 * PI, 96, endpoint=False); X = bras; Y1 = np.cross(X, N_); Y1 /= np.linalg.norm(Y1); Z1 = np.cross(X, Y1); VS, FS = [], []
for i, (r_, z_) in enumerate(zip(rr, zz)):
    for a_ in an: k = 1 + (.05 * math.sin(3 * a_ + z_ * 46) + .03 * math.sin(7 * a_ - z_ * 95)) * min(1, z_ / .05); VS.append(tuple(pw + X * (z_ + (.028 if GA else .012)) * E + (Y1 * math.cos(a_) * 1.04 + Z1 * math.sin(a_) * .86) * r_ * k * E))
for i in range(len(rr) - 1):
    for j in range(96): FS.append([i * 96 + j, i * 96 + (j + 1) % 96, (i + 1) * 96 + (j + 1) % 96, (i + 1) * 96 + j])
objet('manche', VS, FS, matiere('manche', 'rough_linen', 9., .5, .0006, teinte=(.20, .27, .36), val=.8))
if GA:
    MC = bpy.data.objects['manche']; MC.data.materials.append(mat('creme', (.74, .66, .50), .42, Coat_Weight=.3)); MC.data.materials.append(mat('rougeB', (.42, .012, .010), .38, Coat_Weight=.3))
    for i, p_ in enumerate(MC.data.polygons): k_ = float(zz[i // 96]); p_.material_index = 1 if k_ < .061 and not .020 < k_ < .036 else 2 if k_ < .061 else 0
r.resolution_x = L; r.resolution_y = int(L * 1.35); r.film_transparent = True; CA.sensor_fit = 'HORIZONTAL'
aire((-.35, -.55, .60), (0, 0, 0), .28, .28, 6.5, (1, .80, .56)); aire((.7, -.9, .05), (0, 0, 0), .7, .7, 3.2, (.55, .70, 1)); aire((0, -.5, -.6), (0, 0, 0), .6, .2, 1.1, (1, .7, .45)); monde((.05, .06, .09), .6)
LG = .30; c = (.055, 0, -.155) if not PO else (.05, 0, -.13); CO.location = (c[0], -1.35, c[2]); CO.rotation_quaternion = visee(CO.location, c); CA.lens = 36 / LG * 1.35; CA.dof.use_dof = False; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; cy.max_bounces = 6; r.filepath = f'{OUT}/{POSE}.png'
bpy.ops.render.render(write_still=True); json.dump(dict(x=L * (.5 - c[0] / LG), y=L * 1.35 / 2 + c[2] / LG * L, ppm=L / LG), open(f'{OUT}/{POSE}.json', 'w')); print('DOIGT', Q.min(0).round(3), Q.max(0).round(3), flush=True)
