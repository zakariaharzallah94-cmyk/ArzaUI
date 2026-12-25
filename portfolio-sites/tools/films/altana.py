# Hôtel de montagne : les Drus rougissent au couchant (0) -> l'ombre monte et avale la montagne (105) -> nuit, devant l'hôtel allumé (160). Un seul plan. Unité : 10 m
# Relief : IGN (licence ouverte), massif du Mont-Blanc. Hôtel, sapins et lumière inventés.
exec(open('/home/user/ArzaUI/portfolio-sites/tools/atelier.py').read())
E_ = np.load('/home/user/pub3d/dix/relief2.npy') / 10.; NE_ = E_.shape[0]; DE = 500.; HX_, HY_ = -330., 168.; CAP = math.radians(113); cx_, sx_ = math.cos(CAP), math.sin(CAP)  # repère : l'hôtel à l'origine, y vers le sommet
def alt(X, Y):  # altitude au point local
    x, y = HX_ + X * cx_ + Y * sx_, HY_ - X * sx_ + Y * cx_; i, j = (y + DE) / (2 * DE) * (NE_ - 1), (x + DE) / (2 * DE) * (NE_ - 1); i, j = np.clip(i, 0, NE_ - 1.01), np.clip(j, 0, NE_ - 1.01); a, b = i.astype(int), j.astype(int); u, v = i - a, j - b; h = E_[a, b] * (1 - u) * (1 - v) + E_[a + 1, b] * u * (1 - v) + E_[a, b + 1] * (1 - u) * v + E_[a + 1, b + 1] * u * v; return h - H0
H0 = 0.; H0 = float(alt(np.array([0.]), np.array([0.]))[0])
def sol_(X, Y): r_ = np.hypot(X, Y - 1); k = np.clip((r_ - 7) / 16, 0, 1); k = k * k * (3 - 2 * k); return alt(X, Y) * k + .05 * ondes(X * .25, Y * .25, 4, 6, (1, 4)) * np.clip((r_ - 3) / 5, 0, 1)
# grille qui se resserre vers la caméra
yy = np.concatenate([np.linspace(-70, 60, 330), 60 + (np.linspace(0, 1, 900) ** 1.25) * 720]); uu = np.linspace(-1, 1, 1150); half = 40 + np.clip(yy + 60, 0, None) * .62; X = half[:, None] * uu[None]; Y = np.repeat(yy[:, None], 1150, 1); Z = sol_(X, Y); gz = np.hypot(np.gradient(Z, axis=0) / np.gradient(yy)[:, None], np.gradient(Z, axis=1) / (half[:, None] * 2 / 1149)); pe_ = np.clip((gz - .55) / .8, 0, 1)
Z = Z + pe_ * (1.5 * ondes(X * .09, Y * .09 + Z * .11, 11, 10, (1, 9)) + .55 * ondes(X * .3, Z * .5, 12, 8, (1, 6))) * np.clip((Y - 40) / 60, 0, 1)
# ---------- ciel, brume : mêmes couleurs, animées
JOUR = []
def jour(N): v = valeur(N, 0.); JOUR.append(v); return v.outputs[0]
NUH, NUB, AUH, AUB = (.0040, .0085, .030), (.020, .040, .098), (.085, .19, .43), (.80, .46, .42)
def brume(m, k=.00125, hb=60.):  # mêle la matière à la couleur du ciel bas, selon la distance
    N, Lk = m.node_tree.nodes, m.node_tree.links; s_ = N['Material Output'].inputs[0].links[0].from_socket; cd = N.new('ShaderNodeCameraData'); ge = N.new('ShaderNodeNewGeometry'); sz = N.new('ShaderNodeSeparateXYZ'); Lk.new(ge.outputs['Position'], sz.inputs[0]); f_ = ma(N, Lk, 'SUBTRACT', 1., ma(N, Lk, 'EXPONENT', ma(N, Lk, 'MULTIPLY', ma(N, Lk, 'MULTIPLY', cd.outputs['View Distance'], -k), ma(N, Lk, 'ADD', .35, ma(N, Lk, 'EXPONENT', ma(N, Lk, 'DIVIDE', sz.outputs[2], -hb)))))); lp = N.new('ShaderNodeLightPath'); f_ = ma(N, Lk, 'MULTIPLY', f_, lp.outputs['Is Camera Ray']); e = N.new('ShaderNodeEmission'); Lk.new(melange(N, Lk, jour(N), tuple(x * .75 for x in NUB), tuple(x * y for x, y in zip(AUB, (.52, .66, .95)))), e.inputs[0]); mx = N.new('ShaderNodeMixShader'); Lk.new(f_, mx.inputs[0]); Lk.new(s_, mx.inputs[1]); Lk.new(e.outputs[0], mx.inputs[2]); Lk.new(mx.outputs[0], N['Material Output'].inputs[0]); return m
monde((0, 0, 0), 1.); N, Lk = WN, WL; tc = N.new('ShaderNodeTexCoord'); s3 = N.new('ShaderNodeSeparateXYZ'); Lk.new(tc.outputs['Generated'], s3.inputs[0]); j_ = jour(N); hz = s3.outputs[2]; nu = rampe(N, Lk, hz, [(0, NUB), (.22, tuple((a + b) / 2 for a, b in zip(NUB, NUH))), (.55, NUH)]); au = rampe(N, Lk, hz, [(0, AUB), (.13, (.66, .43, .50)), (.30, (.27, .32, .55)), (.62, AUH)]); c = melange(N, Lk, j_, nu, au)
vo = N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 150; Lk.new(tc.outputs['Generated'], vo.inputs['Vector']); wn = N.new('ShaderNodeTexWhiteNoise'); Lk.new(vo.outputs['Position'], wn.inputs['Vector']); et = ma(N, Lk, 'MULTIPLY', ma(N, Lk, 'LESS_THAN', vo.outputs['Distance'], .075), ma(N, Lk, 'POWER', wn.outputs[0], 7.)); et = ma(N, Lk, 'MULTIPLY', et, ma(N, Lk, 'SUBTRACT', 1., plage(N, Lk, j_, 0, .45, 0, 1))); lp = N.new('ShaderNodeLightPath'); et = ma(N, Lk, 'MULTIPLY', ma(N, Lk, 'MULTIPLY', et, 1.6), lp.outputs['Is Camera Ray']); cb = N.new('ShaderNodeCombineXYZ'); [Lk.new(et, cb.inputs[i]) for i in range(3)]; Lk.new(vadd(N, Lk, c, cb.outputs[0]), BG.inputs[0])
# ---------- montagne : neige sur les replats, roche dans les parois, forêt sombre au loin
MO = mat('montagne'); N, Lk, b = nl(MO); q = coord(N); ge = N.new('ShaderNodeNewGeometry'); sn = N.new('ShaderNodeSeparateXYZ'); Lk.new(ge.outputs['Normal'], sn.inputs[0]); ps = N.new('ShaderNodeSeparateXYZ'); Lk.new(ge.outputs['Position'], ps.inputs[0]); f1 = bruit(N, Lk, vmul(N, Lk, q, (1, 1, 2.2)), .12, 10, .68); f2 = bruit(N, Lk, vmul(N, Lk, q, (1, 1, .35)), .55, 8, .7); f3 = bruit(N, Lk, q, .035, 5, .6)
ne = plage(N, Lk, ma(N, Lk, 'ADD', sn.outputs[2], ma(N, Lk, 'MULTIPLY', ma(N, Lk, 'SUBTRACT', f1, .5), .75)), .50, .66, 0, 1); ro_ = rampe(N, Lk, f2, [(.3, (.030, .027, .026)), (.55, (.085, .075, .070)), (.75, (.17, .15, .14))]); fo = ma(N, Lk, 'MULTIPLY', plage(N, Lk, ma(N, Lk, 'ADD', ps.outputs[2], ma(N, Lk, 'MULTIPLY', f3, 60.)), 92, 118, 1, 0), plage(N, Lk, f1, .34, .52, 0, 1)); fo = ma(N, Lk, 'MULTIPLY', fo, plage(N, Lk, ps.outputs[2], 2.5, 9, 0, 1)); col = melange(N, Lk, ne, ro_, (.80, .83, .88)); col = melange(N, Lk, fo, col, (.012, .018, .017)); Lk.new(col, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .85; relief(N, Lk, b, ma(N, Lk, 'ADD', f2, ma(N, Lk, 'MULTIPLY', f1, .6)), .9, .9); brume(MO); MON = objet('montagne', np.stack([X, Y, Z], -1).reshape(-1, 3), grille(len(yy), 1150, False)[:, ::-1], MO)
# ---------- sapins : verticilles de lames tombantes, neige sur le dessus
SA = mat('sapin', ru=.8); N, Lk, b = nl(SA); ge = N.new('ShaderNodeNewGeometry'); sn = N.new('ShaderNodeSeparateXYZ'); Lk.new(ge.outputs['Normal'], sn.inputs[0]); f1 = bruit(N, Lk, ge.outputs['Position'], 6, 5, .7); ab = ma(N, Lk, 'ABSOLUTE', sn.outputs[2]); nq = plage(N, Lk, ma(N, Lk, 'ADD', ab, ma(N, Lk, 'MULTIPLY', ma(N, Lk, 'SUBTRACT', f1, .5), .9)), .62, .80, 0, .85); Lk.new(melange(N, Lk, nq, (.010, .020, .014), (.72, .76, .82)), b.inputs['Base Color']); brume(SA); g = np.random.default_rng(8); SAP = []
for v in range(5):
    V, F = [], []; H_ = 1.; nw = 26
    for w in range(nw):
        t = w / (nw - 1); z0 = .10 + .88 * t; R0 = .20 * (1 - t) ** .85 + .008; nb = int(13 - 6 * t)
        for k in range(nb):
            a = 2 * PI * (k + .5 * (w % 2) + g.uniform(-.25, .25)) / nb; l = R0 * g.uniform(.75, 1.15); dr = g.uniform(.30, .55) * (1 - .4 * t); la = l * .30
            for j in range(5): u = j / 4; r_ = l * u; z = z0 - dr * r_ * (.6 + .8 * u) + .02 * u * u; wj = la * (.35 + 1.0 * math.sin(PI * min(1, u * .9 + .08))) * (1 if j % 2 else .62) * (u < .99) + .001; i0 = len(V); ca, sa = math.cos(a), math.sin(a); V += [(r_ * ca - wj * sa, r_ * sa + wj * ca, z - wj * .45), (r_ * ca, r_ * sa, z + .004), (r_ * ca + wj * sa, r_ * sa - wj * ca, z - wj * .45)]; F += [(i0 - 3, i0 - 2, i0 + 1, i0), (i0 - 2, i0 - 1, i0 + 2, i0 + 1)] if j else []
    o = objet('sapin', V, F, SA, lisse=False); o.hide_render = True; SAP.append(o)
px, py = [], []; n_ = 90000; ty = -60 + 420 * g.random(n_) ** 1.7; tx = (36 + np.clip(ty + 60, 0, None) * .60) * g.uniform(-1, 1, n_); tz = sol_(tx, ty); e_ = .8; pt = np.hypot((sol_(tx + e_, ty) - tz) / e_, (sol_(tx, ty + e_) - tz) / e_); ma_ = ondes(tx * .05, ty * .05, 21, 8, (1, 4)); r_ = np.hypot(tx, ty); bord = (np.abs(tx) > 7.5 + .30 * np.abs(ty + 3)) | (ty > 9); ok = (pt < 1.15) & (tz < 88 + 14 * ma_) & bord & ((tz > 1.6) | (ma_ > .25)) & (r_ > 6) & ~((ty < 6) & (np.abs(tx) < 9)); tx, ty, tz = tx[ok], ty[ok], tz[ok]; di = np.hypot(tx, ty + 40); keep = g.random(len(tx)) < np.clip(1.4 - di / 420, .35, 1); tx, ty, tz, di = tx[keep][:22000], ty[keep][:22000], tz[keep][:22000], di[keep][:22000]
for i in range(len(tx)): o = SAP[i % 5].copy(); sc.collection.objects.link(o); o.hide_render = False; h = g.uniform(1.5, 2.9) * (1 + di[i] / 900); o.location = (tx[i], ty[i], tz[i] - .08); o.rotation_euler = (0, 0, g.uniform(0, 6)); o.scale = (h * g.uniform(.9, 1.2),) * 2 + (h,)
print('SAPINS', len(tx))
# ---------- l'hôtel
BOI = matiere('bardage', 'oak_veneer_01', 2.4, .3, .002, val=.42, sat=.9, teinte=(1, .82, .66), hasard=.12); PIE = matiere('pierre', 'rock_wall_10', 1.8, .8, .01, val=.85, sat=.4); NEI = mat('neige', (.80, .84, .90), .7); N, Lk, b = nl(NEI); relief(N, Lk, b, bruit(N, Lk, coord(N), 3, 6), .3, .02); FER = mat('fer', (.02, .02, .022), .5); HO = vide('hotel')
VIT = mat('vitre'); N, Lk, b = nl(VIT); u_ = N.new('ShaderNodeUVMap'); s2 = N.new('ShaderNodeSeparateXYZ'); Lk.new(u_.outputs[0], s2.inputs[0]); a = alea(N); f1 = bruit(N, Lk, vmul(N, Lk, u_.outputs[0], (5, .3, 1)), 3, 2); c = rampe(N, Lk, s2.outputs[1], [(0, (.40, .13, .03)), (.35, (.95, .46, .15)), (.8, (1, .66, .30)), (1, (1, .80, .48))]); ri = plage(N, Lk, ma(N, Lk, 'ABSOLUTE', ma(N, Lk, 'SUBTRACT', s2.outputs[0], .5)), .30, .34, 1, .55); Lk.new(c, b.inputs['Emission Color']); FV = valeur(N, 1.); Lk.new(ma(N, Lk, 'MULTIPLY', ma(N, Lk, 'MULTIPLY', ma(N, Lk, 'MULTIPLY', ri, plage(N, Lk, f1, .3, .7, .7, 1.2)), plage(N, Lk, a, 0, 1, .5, 1.25, False)), FV.outputs[0]), b.inputs['Emission Strength']); b.inputs['Base Color'].default_value = (.02, .02, .02, 1); b.inputs['Roughness'].default_value = .05
def bt(d, p, m, bev=.01, r=(0, 0, 0)): o = boite('h', d, m, bev, 2); o.location = p; o.rotation_euler = r; o.parent = HO; return o
def fen(w, h, p, cx_n=2, cz_n=1):  # baie éclairée + cadre, face à -y
    o = objet('vitre', [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(0, 1, 2, 3)], VIT, lisse=False, uv=[(0, 0), (1, 0), (1, 1), (0, 1)]); o.location = p; o.parent = HO
    for i in range(cx_n + 1): bt((.014, .03, h + .014), (p[0] - w / 2 + w * i / cx_n, p[1] - .012, p[2]), FER, 0)
    for i in range(cz_n + 1): bt((w + .014, .03, .014), (p[0], p[1] - .012, p[2] - h / 2 + h * i / cz_n), FER, 0)
def pignon(x0, y0, w, l, he, hf, m, av=.16):  # corps à pignon face à -y : largeur w, longueur l, égout he, faîtage hf
    P = [(-w / 2, 0), (w / 2, 0), (w / 2, he), (0, hf), (-w / 2, he)]; V = [(x0 + x, y0, z) for x, z in P] + [(x0 + x, y0 + l, z) for x, z in P]; o = objet('corps', V[:5] + V[5:], [(0, 1, 6, 5), (1, 2, 7, 6), (4, 0, 5, 9)], m, lisse=False); o.parent = HO; me = bpy.data.meshes.new('p'); me.from_pydata(V, [], [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)]); me.materials.append(m); q = bpy.data.objects.new('p', me); sc.collection.objects.link(q); q.parent = HO
    an_ = math.atan2(hf - he, w / 2); lo = math.hypot(hf - he, w / 2) + av
    for s in (-1, 1): cxr, czr = x0 + s * (math.cos(an_) * lo / 2), hf - math.sin(an_) * lo / 2; bt((lo, l + 2 * av, .035), (cxr, y0 + l / 2, czr + .02), BOI, .004, (0, s * an_, 0)); bt((lo + .02, l + 2 * av + .02, .085), (cxr + s * .0, y0 + l / 2, czr + .075), NEI, .035, (0, s * an_, 0))
bt((4.6, 2.5, .16), (.9, 1.2, .06), PIE, .02); pignon(-.55, .1, 1.7, 2.3, .78, 1.24, BOI); pignon(1.55, .45, 1.15, 1.75, .56, .88, BOI); bt((1.9, 1.3, .52), (1.0, 1.35, .30), BOI); bt((2.6, 1.6, .09), (2.35, 1.35, .62), NEI, .035); bt((1.5, 1.35, .56), (2.45, 1.35, .30), BOI)
bt((1.72, .02, .36), (-.55, .09, .20), PIE, .004)
for i in range(3): fen(.44, .28, (-1.09 + i * .54, .075, .225), 2)
for i in range(3): fen(.40, .235, (-1.05 + i * .50, .085, .555), 2)
fen(.62, .22, (-.55, .085, .86), 3)
for i in range(2): fen(.42, .28, (1.30 + i * .50, .435, .26), 2)
fen(.55, .20, (1.55, .435, .60), 3)
for i in range(3): fen(.34, .30, (2.35 + i * .0 + (i - 1) * .43 + .1, .665, .30), 1)
bt((1.78, .24, .022), (-.55, -.03, .40), BOI, .003); [bt((.010, .012, .10), (-1.42 + i * .0445, -.14, .455), FER, 0) for i in range(40)]; bt((1.78, .022, .014), (-.55, -.14, .508), BOI, .003); bt((1.78, .2, .02), (-.55, -.05, .420), NEI, .008)
bt((.18, .22, .42), (-.05, 1.3, 1.22), PIE, .01); bt((.22, .26, .05), (-.05, 1.3, 1.45), NEI, .02)
LAN = lueur('lanterne', (1, .52, .17), 5.); LP = []
for i in range(7):
    for s in (-1, 1):
        y = -.55 - i * .80; x = -.55 + .26 * s + .10 * math.sin(i * .7); z = float(sol_(np.array([x]), np.array([y]))[0]); bt((.024, .024, .08), (x, y, z + .06), FER, .004); o = boite('l', (.022, .022, .034), LAN, .004, 1); o.location = (x, y, z + .115); o.parent = HO
        if i < 6: li = bpy.data.lights.new('p', 'POINT'); li.color = (1, .58, .24); li.energy = .55; li.shadow_soft_size = .02; o = bpy.data.objects.new('p', li); sc.collection.objects.link(o); o.location = (x, y, z + .20); LP.append(li)
for x, y, w_, e in ((-.55, -.45, 1.5, 7.), (1.55, .0, 1.0, 3.6), (2.45, .30, 1.2, 3.2)): o = aire((x, y + .32, .36), (x, y - 1.2, -.1), w_, .3, e, (1, .60, .28)); LP.append(o.data)
# ---------- soleil rasant et son ombre qui descend
SD_ = Vector((-.80, -.60, .115)).normalized(); SO = soleil(SD_, 0, (1, .44, .25), .008); OMB = objet('cache', [(-1, 0, -1), (1, 0, -1), (1, 0, 0), (-1, 0, 0)], [(0, 1, 2, 3)], mat('cache', (0, 0, 0))); OMB.scale = (6000, 1, 3000); OMB.rotation_euler = (0, 0, math.atan2(SD_.y, SD_.x) - PI / 2); OMB.visible_camera = OMB.visible_diffuse = OMB.visible_glossy = False; DC = 900.
r.use_persistent_data = True
if HAUT: CAM = camera([(0, (-3.5, -42, 21.0), (12, 300, 14), 18.5, 0, 11), (50, (-3.2, -31, 13.2), (8, 300, 22), 19.5, 0, 11), (110, (-2.6, -16, 4.6), (.2, 60, 10.5), 23, 0, 11), (160, (-1.25, -7.4, .72), (.10, 10, 3.45), 27, 0, 11)])
else: CAM = camera([(0, (-5.5, -42, 20.0), (-70, 300, 17), 19, 0, 11), (50, (-5.0, -31, 13.2), (-60, 300, 19), 20, 0, 11), (110, (-3.4, -16, 4.2), (-8.0, 60, 7.5), 24, 0, 11), (160, (-1.6, -6.4, .70), (-2.0, 10, 2.75), 28, 0, 11)])
def image(n):
    j = 1 - ss(48, 138, n); [setattr(v.outputs[0], 'default_value', j) for v in JOUR]; SO.data.energy = 10.5 * (1 - ss(84, 112, n)); h = mel(8, 330, lin(6, 104, n) ** .85); OMB.location = Vector((SD_.x, SD_.y, 0)).normalized() * DC + Vector((0, 0, h + DC * SD_.z / math.hypot(SD_.x, SD_.y))); FV.outputs[0].default_value = mel(2.3, 1.6, j); BG.inputs[1].default_value = mel(2.0, .85, j)
    CAM(n)
rendu(image)
