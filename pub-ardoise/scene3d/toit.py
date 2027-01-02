# Le toit vu de face : liteaux, faîtage en zinc, ardoises posées rangée par rangée, et l'ardoise d'écolier à part. Une image par état et par lumière (EXR).
# blender -b -t 2 --factory-startup -P scene3d/toit.py -- --sortie <dossier> --etats nu,4,3,2,plein,cadre [--part .3] [--ech 40]
exec(open('/home/user/ArzaUI/portfolio-sites/tools/atelier.py').read())
import random
P_ = json.load(open('/home/user/ArzaUI/pub-ardoise/plan.json')); g = np.random.default_rng(11); X = lambda px: (px - 540) / 1000; Y = lambda py: (960 - py) / 1000
# ---------- l'ardoise : éclat naturel, bords clivés, encore humide ----------
AR = mat('ardoise', (.05, .06, .07), .5); N, Lk, b = nl(AR); al = alea(N); q = N.new('ShaderNodeCombineXYZ'); Lk.new(ma(N, Lk, 'MULTIPLY', al, 40.), q.inputs[0]); Lk.new(ma(N, Lk, 'MULTIPLY', al, 73.), q.inputs[1])
v = vadd(N, Lk, vmul(N, Lk, coord(N), 2.2), q.outputs[0]); im = image_(N, Lk, v, ph('slate_floor_03', 'Displacement', '1k'), True); f1 = bruit(N, Lk, vmul(N, Lk, v, (2, .7, 1)), 3.2, 8, .65); f2 = bruit(N, Lk, vmul(N, Lk, v, (5, 1.4, 1)), 9, 6, .6)
c = rampe(N, Lk, ma(N, Lk, 'ADD', ma(N, Lk, 'MULTIPLY', f1, .62), ma(N, Lk, 'MULTIPLY', al, .40)), [(.22, (.020, .026, .036)), (.42, (.036, .046, .062)), (.60, (.056, .067, .086)), (.80, (.088, .094, .108))]); Lk.new(c, b.inputs['Base Color'])
n1 = relief(N, Lk, b, f1, .55, .014); n2 = relief(N, Lk, b, im, .75, .010, n1); relief(N, Lk, b, f2, .35, .004, n2); Lk.new(plage(N, Lk, f1, .3, .7, .34, .56), b.inputs['Roughness']); b.inputs['Coat Weight'].default_value = .22; b.inputs['Coat Roughness'].default_value = .22
CL = mat('clive', (.13, .145, .165), .62); N, Lk, b = nl(CL); f1 = bruit(N, Lk, coord(N), 60, 6, .7); Lk.new(rampe(N, Lk, f1, [(.3, (.07, .08, .095)), (.7, (.20, .215, .235))]), b.inputs['Base Color']); relief(N, Lk, b, f1, .9, .004)
INOX = mat('inox', (.62, .63, .65), .28, Metallic=1.)
PIN = matiere('pin', 'white_maple_veneer', 1.6, .35, .004, hasard=.16, val=.78, sat=1.25, teinte=(.98, .80, .56)); PIN.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .62
HET = matiere('hetre', 'oak_veneer_01', 2.4, .4, .003, val=1.05, sat=1.1, teinte=(1, .82, .60)); HET.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .45
EC = mat('ecran', (.075, .085, .09), .60); N, Lk, b = nl(EC); w = bruit(N, Lk, vmul(N, Lk, coord(N), (1, 1, 1)), 420, 2, .5); w2 = bruit(N, Lk, coord(N), 5, 5, .6); Lk.new(rampe(N, Lk, w2, [(.3, (.055, .064, .070)), (.7, (.10, .11, .115))]), b.inputs['Base Color']); relief(N, Lk, b, w2, .5, .03, relief(N, Lk, b, w, .5, .002))
ZN = mat('zinc', (.52, .55, .58), .38, Metallic=1.); N, Lk, b = nl(ZN); w = bruit(N, Lk, vmul(N, Lk, coord(N), (1, 3, 1)), 7, 7, .65, .8); Lk.new(rampe(N, Lk, w, [(.3, (.40, .43, .47)), (.7, (.66, .69, .72))]), b.inputs['Base Color']); Lk.new(plage(N, Lk, w, .3, .7, .30, .50), b.inputs['Roughness']); relief(N, Lk, b, w, .25, .01)
HB = matiere('pre', 'leafy_grass', 1.1, .5, .05, res='1k', val=.8, teinte=(.66, .95, .36))
def bord(L_, H_, gr):   # contour irrégulier d'une ardoise, dans le sens direct, avec quelques éclats
    pts = []
    for (ax, ay), (bx, by) in (((0, 0), (L_, 0)), ((L_, 0), (L_, H_)), ((L_, H_), (0, H_)), ((0, H_), (0, 0))):
        n = max(3, int(math.hypot(bx - ax, by - ay) / .010)); t = np.arange(n) / n; e = np.cumsum(gr.normal(0, .0003, n)); e -= t * e[-1]; e += gr.normal(0, .0006, n); nx, ny = -(by - ay), bx - ax; l = math.hypot(nx, ny)
        for _ in range(gr.poisson(l * 5)): k = gr.uniform(.05, .95); e += gr.uniform(.0015, .0045) * np.exp(-((t - k) / gr.uniform(.008, .03) * l) ** 2)
        pts.append(np.stack([ax + (bx - ax) * t + nx / l * e, ay + (by - ay) * t + ny / l * e], -1))
    return np.concatenate(pts)
def ardoise(nom, L_, H_, ep=.010, gr=g):   # origine : milieu du bord bas, dessous
    B = bord(L_, H_, gr) - [L_ / 2, 0]; c = np.array([0, H_ / 2]); n = len(B); d = np.roll(B, -1, 0) - np.roll(B, 1, 0); nn = np.stack([-d[:, 1], d[:, 0]], -1); nn /= np.linalg.norm(nn, axis=1)[:, None]; r = np.convolve(np.r_[gr.random(n), ], np.ones(5) / 5, 'same')[:n, None]
    I_ = B + nn * (.0035 + .006 * r); V = np.concatenate([np.c_[B, np.zeros(n)], np.c_[B + nn * .0008, np.full(n, ep * .45)], np.c_[I_, np.full(n, ep)]]); F = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in (0, 1) for i in range(n)]
    me = bpy.data.meshes.new(nom); bm = bmesh.new(); vs = [bm.verts.new(p) for p in V]; [setattr(bm.faces.new([vs[k] for k in f]), 'material_index', 1) for f in F]; bm.faces.new([vs[2 * n + i] for i in range(n)]); bm.to_mesh(me); bm.free(); me.materials.append(AR); me.materials.append(CL); o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); return o
RG = {}
for a in P_['ardoises']:
    H_ = (a['y1'] - a['y0']) / 1000 * 1.72; L_ = (a['x1'] - a['x0'] - 5) / 1000; o = ardoise('a' + a['n'], L_, H_); o.location = (X((a['x0'] + a['x1']) / 2), Y(a['y1'] + g.uniform(-3, 3)), .031); o.rotation_euler = (-math.atan(.027 / H_), g.normal(0, .004), g.normal(0, .0035)); RG.setdefault(a['r'], []).append(o)
    cy = bpy.data.curves.new('c', 'CURVE'); cy.dimensions = '3D'; cy.bevel_depth = .0016; s = cy.splines.new('POLY'); K_ = [(0, .05, -.004), (0, -.0025, -.004), (0, -.0045, .003), (0, -.0035, .013), (0, .010, .0145)]; s.points.add(len(K_) - 1); [setattr(p, 'co', (*k, 1)) for p, k in zip(s.points, K_)]; cy.materials.append(INOX); h = bpy.data.objects.new('crochet', cy); sc.collection.objects.link(h); h.parent = o; RG[a['r']].append(h)
# ---------- dessous : écran, chevrons, liteaux ; faîtage ; le jardin tout en bas ----------
FX = []; e = boite('ecran', (1.6, 2.0, .004), EC, 0); e.location = (0, Y(1240), -.052); FX.append(e)
for x in (-.50, -.02, .46): o = boite('contre', (.055, 2.0, .024), PIN, .002, pos=(x, Y(1240), -.038)); FX.append(o)
y = 322
while y < 1980: o = boite('liteau', (1.7, .040, .026), PIN, .002, pos=(0, Y(y) + g.normal(0, .002), -.012)); o.rotation_euler = (0, 0, g.normal(0, .002)); FX.append(o); y += 118
prof = [(math.cos(t) * .060, math.sin(t) * .052) for t in np.linspace(-.35, PI + .35, 40)]; prof = [(-.088, -.006), (-.070, -.004)][::1] + [(-a, b) for a, b in prof] + [(.070, -.004), (.088, -.006)]
V = np.array([[(x_, p[0], p[1]) for p in prof] for x_ in (-.9, .9)]).reshape(-1, 3); m_ = len(prof); F = [[i, i + 1, m_ + i + 1, m_ + i] for i in range(m_ - 1)]; f = objet('faitage', V, np.array(F), ZN); f.location = (0, Y(250), .030); f.modifiers.new('s', 'SOLIDIFY').thickness = .003; FX.append(f)
o = boite('versant', (1.7, .5, .01), AR, 0, pos=(0, Y(90), -.20)); o.rotation_euler = (-.9, 0, 0); FX.append(o)
bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -6)); s_ = bpy.context.object; s_.data.materials.append(HB); FX.append(s_)
# ---------- l'ardoise d'écolier ----------
x0, y0, x1, y1 = P_['cadre']; Lc, Hc = (x1 - x0) / 1000, (y1 - y0) / 1000; CA = []; NU = mat('ecole', (.020, .024, .027), .52); N, Lk, b = nl(NU); w = bruit(N, Lk, vmul(N, Lk, coord(N), (1.5, 4, 1)), 5, 7, .65, .7); Lk.new(rampe(N, Lk, w, [(.30, (.016, .020, .023)), (.70, (.048, .054, .058))]), b.inputs['Base Color']); Lk.new(plage(N, Lk, w, .3, .7, .42, .66), b.inputs['Roughness']); relief(N, Lk, b, w, .12, .003)
cx, cy_ = X((x0 + x1) / 2), Y((y0 + y1) / 2); ZC = .062; CA.append(boite('ecole', (Lc - .05, Hc - .05, .008), NU, 0, pos=(cx, cy_, ZC)))
for (w_, h_, px_, py_) in ((Lc, .044, 0, Hc / 2 - .022), (Lc, .044, 0, -Hc / 2 + .022), (.044, Hc - .088, -Lc / 2 + .022, 0), (.044, Hc - .088, Lc / 2 - .022, 0)): o = boite('bois', (w_, h_, .026), HET, .005, 3, pos=(cx + px_, cy_ + py_, ZC + .006)); CA.append(o)
for sx in (-1, 1):
    for sy in (-1, 1): o = cyl('vis', .0075, .004, INOX, 24, .0012, pos=(cx + sx * (Lc / 2 - .022), cy_ + sy * (Hc / 2 - .022), ZC + .0205)); CA.append(o)
# ---------- lumière : soleil rasant d'en haut à gauche, ciel à part ----------
SO = soleil((-.62, .52, .40), 5.2, (1, .83, .60), .012); CI, _ = monde(f=1.0, hdr=hdri('kloofendal_overcast_puresky'), rot=.6)
R = sc.render; R.engine = 'CYCLES'; cc = sc.cycles; cc.samples = int(K.get('ech', 40)); cc.use_denoising = True; cc.use_adaptive_sampling = True; cc.adaptive_threshold = .02; cc.max_bounces = 5; sc.view_settings.view_transform = 'Standard'
pt = float(K.get('part', 1)); R.resolution_x, R.resolution_y = int(1180 * pt), int(2098 * pt); f = R.image_settings; f.file_format = 'OPEN_EXR'; f.color_depth = '16'; f.color_mode = 'RGBA'; D = 5.; cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; co.location = (0, 0, D); cam.sensor_fit = 'VERTICAL'; cam.angle = 2 * math.atan(1.049 / D); cam.clip_end = 60
ET = {'nu': 5, '4': 4, '3': 3, '2': 2, 'plein': 0}
for et in K['etats'].split(','):
    for o in FX: o.hide_render = et == 'cadre'
    for o in CA: o.hide_render = et != 'cadre'
    for r, l in RG.items():
        for o in l: o.hide_render = et == 'cadre' or r < ET.get(et, 0)
    seul = et[0] == 'r' and et[1:].isdigit()   # une rangée seule, sur fond transparent : les ardoises qui tombent
    if seul:
        for o in FX + CA: o.hide_render = True
        for r, l in RG.items():
            for o in l: o.hide_render = r != int(et[1:])
    R.film_transparent = et == 'cadre' or seul
    for lu in ('soleil', 'ciel'):
        out = f'{OUT}/{et}-{lu}.exr'
        if os.path.exists(out): continue
        t0 = time.time(); SO.hide_render = lu != 'soleil'; BG.inputs[1].default_value = 1. if lu == 'ciel' else 0.; R.filepath = out; bpy.ops.render.render(write_still=True); print('ETAT', et, lu, round(time.time() - t0, 1), flush=True)
