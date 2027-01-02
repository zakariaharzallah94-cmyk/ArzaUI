# Étagère de cinq flacons d'huile au soleil, ombres colorées. blender -b --factory-startup -P flacons.py -- --l 2400 --ech 48 --sortie <dossier> --voir etagere (1 unité = 10 cm)
exec(open('/home/user/ArzaUI/portfolio-sites/tools/atelier.py').read())
r.resolution_x = L; r.resolution_y = round(L * 1150 / 2400); CA.sensor_fit = 'HORIZONTAL'
sc.cycles.transmission_bounces = 14; sc.cycles.max_bounces = 16; sc.cycles.transparent_max_bounces = 24
def hexa(h): return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (1, 3, 5))
def ombre(m, coul):  # verre : laisse passer la lumière teintée au lieu d'une ombre noire
    N, Lk, b = nl(m); s = N['Material Output']; x = N.new('ShaderNodeMixShader'); lp = N.new('ShaderNodeLightPath'); t = N.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (*coul, 1); Lk.new(lp.outputs['Is Shadow Ray'], x.inputs[0]); Lk.new(b.outputs[0], x.inputs[1]); Lk.new(t.outputs[0], x.inputs[2]); Lk.new(x.outputs[0], s.inputs[0]); return m
verre = ombre(mat('verre', (.985, .995, .985), 0., Transmission_Weight=1., IOR=1.5), (.90, .93, .90))
def liquide(i, haut, bas):
    m = mat(f'huile{i}', haut, 0., Transmission_Weight=1., IOR=1.46); N, Lk, b = nl(m); z = N.new('ShaderNodeSeparateXYZ'); Lk.new(coord(N, 'Object'), z.inputs[0]); c = rampe(N, Lk, plage(N, Lk, z.outputs[2], -.28, .30), [(0, bas), (.55, haut), (1, haut)]); Lk.new(c, b.inputs['Base Color']); ombre(m, tuple(x ** .8 for x in haut)); t = [n for n in N if n.type == 'BSDF_TRANSPARENT'][0]; g = N.new('ShaderNodeGamma'); g.inputs[1].default_value = 1.7; Lk.new(c, g.inputs[0]); Lk.new(g.outputs[0], t.inputs[0]); return m
def pave(nom, w, d, h, m, bev, seg=8, z=0., inv=False):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts); bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bev, segments=seg, affect='EDGES', profile=.5)
    if inv: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free(); me.materials.append(m); me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), True)); o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); o.location.z = z; mo = o.modifiers.new('n', 'WEIGHTED_NORMAL'); return o
def galet(nom, ray, m, ecr=(1, 1, 1), det=.10, ech=1.6, sub=5, g=3):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); q = np.random.default_rng(g).uniform(-9, 9, (6, 3)); a = np.random.default_rng(g + 1).uniform(0, 6, 6)
    for v in bm.verts:
        n = sum(math.sin(ech * (v.co.x * k[0] + v.co.y * k[1] + v.co.z * k[2]) * .16 + p) for k, p in zip(q, a)) / 6; v.co = v.co * (1 + det * n); v.co = Vector((v.co.x * ecr[0], v.co.y * ecr[1], v.co.z * ecr[2])) * ray
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free(); me.materials.append(m); me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), True)); o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); return o
# décor : banc de pierre claire, mur chaulé
def chaux(nom, coul, ech, f):
    m = mat(nom, coul, .8); N, Lk, b = nl(m); v = coord(N); q = bruit(N, Lk, v, ech, 9, .62); g_ = bruit(N, Lk, v, ech * 9, 4, .6); Lk.new(rampe(N, Lk, q, [(.25, tuple(x * .90 for x in coul)), (.75, tuple(min(1, x * 1.06) for x in coul))]), b.inputs['Base Color']); k = relief(N, Lk, b, q, f, .05); relief(N, Lk, b, g_, f * .5, .008, k); return m
pierre = chaux('pierre', (.80, .73, .62), .9, .30); mur = chaux('mur', (.84, .78, .68), .35, .35)
boite('banc', (40, 9, 1.2), pierre, .03, 3, (0, -1.6, -.6)); mu = boite('mur', (40, .4, 20), mur, 0, pos=(0, 3.1, 6)); mu.visible_shadow = False
C = [('#c9dd4a', '#46a595'), ('#8fd0ee', '#f4b45e'), ('#6d8fe0', '#3f9a68'), ('#e06fa4', '#7a2f66'), ('#f7923e', '#c0443c')]
grisp = matiere('galet', 'white_plaster_02', .9, .3, .01, ru=(.5, .8), val=1.7, sat=.3, teinte=(.95, .96, .95)); lin = matiere('lin', 'rough_linen', 1.4, .8, .012, sat=.12, val=1.9, teinte=(1., .97, .90)); ardoise = matiere('ardoise', 'marble_01', .8, .5, .02, ru=(.35, .7), val=1.1, sat=.2, teinte=(.20, .24, .31)); figue = mat('figue', (.10, .018, .055), .22, Coat_Weight=.6, Coat_Roughness=.08); cuir = matiere('cuir', 'brown_leather', 1.2, .7, .012, val=1.7, teinte=(.95, .55, .32)); lait = mat('col', (.83, .81, .75), .35)
N, Lk, b = nl(figue); q = bruit(N, Lk, vmul(N, Lk, coord(N), (9, 9, 1.6)), 2., 5); Lk.new(rampe(N, Lk, q, [(.3, (.035, .006, .022)), (.62, (.20, .035, .10)), (.8, (.33, .10, .14))]), b.inputs['Base Color'])
for i, (a, c) in enumerate(C):
    x = (i - 2) * 1.25; rz = (.10, -.13, .05, -.08, .12)[i]; e = bpy.data.objects.new('e', None); sc.collection.objects.link(e); e.location = (x, (0, .10, -.06, .08, -.02)[i], 0); e.rotation_euler.z = rz; P = []
    P += [pave('bloc', .74, .46, .86, verre, .055, 8, .432), pave('creux', .56, .29, .66, verre, .05, 6, .475, inv=True), pave('huile', .5605, .2905, .53, liquide(i, hexa(a), hexa(c)), .049, 6, .4105)]
    P.append(cyl('goulot', .115, .10, verre, 64, .012, (0, 0, .905))); P.append(cyl('bague', .125, .035, lait, 64, .008, (0, 0, .955)))
    if i == 0: o = galet('g', .255, grisp, (1.12, .86, .72), .13, 1.5, g=5); o.location = (0.01, 0, 1.13)
    elif i == 1:
        o = galet('g', .23, lin, (1, 1, .86), .05, 1.2, g=8); o.location = (0, 0, 1.13); P += [cyl('lien', .135, .05, lait, 48, .018, (0, 0, .985))]
    elif i == 2:
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(.50, .36, .30), verts=bm.verts); g = np.random.default_rng(4)
        for v in bm.verts: v.co += Vector(g.uniform(-.035, .035, 3))
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=.012, segments=3, affect='EDGES', profile=.5); me = bpy.data.meshes.new('ar'); bm.to_mesh(me); bm.free(); me.materials.append(ardoise); o = bpy.data.objects.new('ar', me); sc.collection.objects.link(o); o.location = (0, 0, 1.12); o.rotation_euler = (0, .03, .2)
    elif i == 3:
        t = np.linspace(0, 1, 40); pr = np.stack([.235 * np.sin(PI * np.clip(t, 0, 1) ** 1.25) ** .72 * (1 - .28 * t) + .001, .56 * t], 1); pr[-6:, 0] = np.linspace(pr[-6, 0], .022, 6) * .6; V, F = tour(pr, 96); an = np.arctan2(V[:, 1], V[:, 0]); V[:, :2] *= (1 + .018 * np.cos(an * 9))[:, None]; o = objet('fig', V, F, figue); lisser(o, 80); o.location = (0, 0, .96); o.rotation_euler = (.04, .08, 0)
    else: o = cyl('cuir', .235, .30, cuir, 96, .035, (0, 0, 1.125)); P += [cyl('cl', .239, .02, lait, 96, .006, (0, 0, 1.03)), cyl('dessus', .05, .02, mat('lai', (.62, .42, .17), .3, Metallic=1.), 48, .006, (0, 0, 1.282))]
    P.append(o)
    for o in P: o.parent = e
soleil((-.50, .74, .56), 6.5, (1, .91, .76), .010); aire((3, -10, 7), (0, 1, 1), 10, 6, 900, (.86, .92, 1)); aire((-7, -3, 2.5), (0, 0, .6), 2.0, 4, 160, (1, .95, .88)); aire((-6, 1.2, 7), (1, 3.1, 1.2), 3, 3, 420, (1, .90, .76)); monde((.70, .78, .90), .55)
# feuillage hors champ : ombres douces sur le mur et la pierre
feu = mat('feu', (.05, .10, .03), .6); g = np.random.default_rng(12)
for k in range(70):
    u = k / 70; V, F = ruban(np.array([[0, 0, z] for z in np.linspace(0, 1, 7)]), np.array([[-.09, 0], [0, .004], [.09, 0], [0, -.004]])); s_ = np.sin(np.linspace(.12, PI - .05, 7)); V = V.reshape(7, 4, 3) * np.stack([s_, s_, np.ones(7)], 1)[:, None]; o = objet('f', V.reshape(-1, 3), F, feu); o.location = (-7.6 + 4.4 * u + g.uniform(-.3, .3), 7.4 + g.uniform(-.4, .4) - 2 * u, 6.3 + .9 * math.sin(u * 5) + g.uniform(-.2, .2)); o.rotation_euler = (g.uniform(-1.2, 1.2), g.uniform(.5, 2.4), g.uniform(0, 3)); o.scale = (1.3,) * 3; o.visible_camera = False
def et(): CO.location = (0, -16, 3.0); CO.rotation_quaternion = visee((0, -16, 3.0), (0, 0, .78)); CA.lens = 92; CA.dof.use_dof = True; CA.dof.focus_distance = 16.1; CA.dof.aperture_fstop = 1.2
sc.view_settings.exposure = float(K.get('expo', -.62))
rendu(None, {'etagere': et})
