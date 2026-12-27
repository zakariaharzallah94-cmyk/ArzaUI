# Trois tableaux électriques : porcelaine, années 80, neuf. blender -b --factory-startup -P tableaux.py -- --l 900 --ech 40 --sortie <dossier> --voir t1,t2,t3
exec(open('/home/user/ArzaUI/portfolio-sites/tools/atelier.py').read())
r.resolution_x = L; r.resolution_y = L * 11 // 9; CA.sensor_fit = 'VERTICAL'
porc = mat('porc', (.80, .78, .71), .16, Coat_Weight=.7, Coat_Roughness=.06); laiton = mat('laiton', (.70, .47, .19), .34, Metallic=1.); bake = mat('bake', (.018, .012, .009), .22, Coat_Weight=.4)
jauni = mat('jauni', (.62, .55, .40), .42); gris = mat('gris', (.42, .41, .37), .5); blanc = mat('blanc', (.83, .84, .83), .28); blancM = mat('blancM', (.78, .79, .78), .5); noirP = mat('noirP', (.02, .02, .022), .35); orange = mat('orange', (.80, .20, .02), .32); bleu = mat('bleu', (.02, .12, .55), .3); acier = mat('acier', (.55, .56, .58), .35, Metallic=1.); vert = mat('vert', (.05, .35, .12), .4); pap = mat('pap', (.86, .83, .74), .8)
bois = matiere('bois', 'wood_table_001', 3.2, .5, .004, teinte=(.42, .27, .17), ru=(.35, .7)); vieux = matiere('vieux', 'painted_plaster_wall', 1.1, .8, .006, teinte=(.82, .74, .58)); beton = matiere('beton', 'concrete_wall_004', .9, .6, .005); lisse = matiere('lisse', 'white_plaster_02', 1.6, .18, .003, teinte=(.62, .72, .74))
tissu = mat('tissu', (.33, .20, .10), .9); N, Lk, b = nl(tissu); u = coord(N, 'UV'); w_ = N.new('ShaderNodeTexWave'); w_.inputs['Scale'].default_value = 9; w_.wave_type = 'BANDS'; w_.bands_direction = 'DIAGONAL'; Lk.new(vmul(N, Lk, u, (60, 2, 1)), w_.inputs['Vector']); Lk.new(rampe(N, Lk, w_.outputs[1], [(0, (.12, .07, .035)), (1, (.55, .38, .20))]), b.inputs['Base Color']); relief(N, Lk, b, w_.outputs[1], .6, .002)
G = {'t1': [], 't2': [], 't3': []}
def dans(g, *o): G[g] += [x for x in o if x]; return o[0]
def fil(g, P, ray, m, n=14):
    P = np.array(P, float); t = np.linspace(0, len(P) - 1, 90); f = [courbe(range(len(P)), P[:, i]) for i in range(3)]; Q = np.array([[h(x) for h in f] for x in t]); V, F = ruban(Q, rond(ray, n)); uv = np.stack(np.meshgrid(np.linspace(0, 1, 90) * len(P) / 6, np.linspace(0, 1, n), indexing='ij'), -1).reshape(-1, 2); return dans(g, objet('fil', V, F, m, uv=uv))
def vis(g, x, y, z, ra=.006, m=None): o = cyl('vis', ra, .005, m or laiton, 28, .001, (x, y, z)); o.rotation_euler = (PI / 2, 0, 0); f = boite('fente', (ra * 1.7, .002, .0014), noirP, 0, pos=(x, y - .0024, z)); f.rotation_euler = (0, rnd.uniform(0, 3), 0); dans(g, o, f)
# ---------- 1 : planche de bois, fusibles en porcelaine, fils sous tissu ----------
dans('t1', boite('mur1', (3, .1, 3), vieux, 0, pos=(0, .05, 0)), boite('planche', (.36, .024, .47), bois, .004, pos=(0, -.012, 0)))
for x, z in ((-.155, .21), (.155, .21), (-.155, -.21), (.155, -.21)): vis('t1', x, -.026, z, .007)
def fusible(x, z, incl=0.):
    dans('t1', boite('socle', (.072, .022, .112), porc, .006, 4, (x, -.036, z)))
    for dz in (-.043, .043): dans('t1', boite('plot', (.03, .016, .018), laiton, .002, 2, (x, -.052, z + dz))); vis('t1', x, -.062, z + dz, .0065)
    V, F = ruban(np.array([[0, 0, -.034], [0, -.004, -.031], [0, -.012, -.022], [0, -.017, 0], [0, -.012, .022], [0, -.004, .031], [0, 0, .034]]), np.array([[a, b_] for a, b_ in zip(.022 * np.sign(np.cos(np.linspace(0, 2 * PI, 40, endpoint=False))) * np.abs(np.cos(np.linspace(0, 2 * PI, 40, endpoint=False))) ** .55, .013 * np.sign(np.sin(np.linspace(0, 2 * PI, 40, endpoint=False))) * np.abs(np.sin(np.linspace(0, 2 * PI, 40, endpoint=False))) ** .55)]))
    p = dans('t1', objet('pont', V, F, porc)); p.location = (x, -.066, z); p.rotation_euler = (0, incl, 0); m = p.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1
    for s_ in (-1, 1): dans('t1', boite('bout', (.036, .02, .012), porc, .004, 3, (x, -.058, z + s_ * .030)))
for i, x in enumerate((-.105, 0, .105)): fusible(x, -.035, (0, .05, -.03)[i])
e1 = dans('t1', cyl('ebase', .046, .018, porc, 96, .004, (-.095, -.033, .135))); e1.rotation_euler = (PI / 2, 0, 0); V, F = tour([(1e-4, .032), (.012, .0315), (.026, .026), (.034, .014), (.036, 0)], 96); e2 = dans('t1', objet('dome', V, F[:, ::-1], porc)); e2.location = (-.095, -.042, .135); e2.rotation_euler = (PI / 2, 0, 0)
e3 = dans('t1', boite('levier', (.009, .024, .024), laiton, .003, 3, (-.095, -.082, .137))); e3.rotation_euler = (.5, 0, 0)
dans('t1', boite('etiq', (.115, .0012, .05), pap, 0, pos=(.085, -.0252, .135))); [vis('t1', .085 + s_ * .05, -.0265, .135, .0028) for s_ in (-1, 1)]
for i, x in enumerate((-.105, 0, .105)):
    for s_ in (-1, 1): fil('t1', [(x + s_ * .010, -.05, .010), (x + s_ * .013, -.047, .045), (x * .8 + s_ * .010, -.034, .075), (x * .45 + s_ * .006, -.031, .10 + .012 * i), (.01 + s_ * .005 + .012 * (i - 1), -.03, .19), (.01 + s_ * .005 + .012 * (i - 1), -.03, .36), (.01 + s_ * .005 + .012 * (i - 1), -.03, .7)], .0036, tissu)
    for s_ in (-1, 1): fil('t1', [(x + s_ * .010, -.05, -.082), (x + s_ * .012, -.046, -.115), (x * .95 + s_ * .006, -.032, -.16), (x * .9 + s_ * .0045, -.03, -.22), (x * .9 + s_ * .0045, -.03, -.45), (x * .9 + s_ * .0045, -.03, -.75)], .0036, tissu)
# ---------- disjoncteur modulaire ----------
def module(g, x, z, y, l, corps, lev, haut=True, h=.083, trappe=True, base=None):
    dans(g, boite('corps', (l - .0008, .046, h), corps, .0015, 2, (x, y, z)), boite('nez', (l - .0012, .024, .045), corps, .0015, 2, (x, y - .032, z)), boite('puits', (min(l * .62, .03), .002, .024), noirP, .0005, 1, (x, y - .0442, z)))
    o = dans(g, boite('lev', (min(l * .54, .027), .016, .0125), lev, .002, 3, (x, y - .0505, z + (.0055 if haut else -.0055)))); o.rotation_euler = (-.42 if haut else .42, 0, 0)
    for s_ in (-1, 1): q = dans(g, cyl('bv', .0026, .003, acier, 20, .0004, (x, y - .0232, z + s_ * .033))); q.rotation_euler = (PI / 2, 0, 0)
# ---------- 2 : coffret jauni, une rangée, leviers noirs ----------
dans('t2', boite('mur2', (3, .1, 3), beton, 0, pos=(0, .05, 0)))
for a in ((0, .115, .30, .018), (0, -.115, .30, .018)): dans('t2', boite('cad', (a[2], .06, a[3] + .06), jauni, .006, 3, (a[0], -.03, a[1])))
for s_ in (-1, 1): dans('t2', boite('cad', (.032, .0596, .153), jauni, .006, 3, (s_ * .136, -.03, 0)))
dans('t2', boite('fond2', (.25, .01, .17), gris, 0, pos=(0, -.008, 0)))
for i in range(6): module('t2', -.0975 + i * .039, 0, -.034, .039, jauni if i % 3 else gris, noirP, i != 3, .088)
for i in range(6): e = dans('t2', boite('eti', (.03, .0008, .011), pap, 0, pos=(-.0975 + i * .039, -.0606, -.107))); e.rotation_euler = (0, rnd.uniform(-.05, .05), 0)
dans('t2', boite('goul', (.10, .045, .8), jauni, .004, 2, (0, -.022, .55)), boite('goul2', (.06, .035, .8), jauni, .004, 2, (-.07, -.017, -.55))); fil('t2', [(.09, -.02, -.14), (.095, -.024, -.2), (.088, -.02, -.32), (.10, -.018, -.6)], .0055, gris); fil('t2', [(.06, -.02, -.14), (.062, -.026, -.21), (.056, -.02, -.34), (.05, -.018, -.6)], .0055, noirP)
for s_ in (-1, 1): vis('t2', s_ * .136, -.062, .118, .005, acier); vis('t2', s_ * .136, -.062, -.118, .005, acier)
# ---------- 3 : coffret neuf, porte ouverte, deux rangées ----------
dans('t3', boite('mur3', (3, .1, 3), lisse, 0, pos=(0, .05, 0)))
for a in (.235, -.235): dans('t3', boite('c3', (.36, .075, .05), blanc, .008, 4, (0, -.0375, a)))
for s_ in (-1, 1): dans('t3', boite('c3', (.045, .0746, .421), blanc, .008, 4, (s_ * .1575, -.0375, 0)))
dans('t3', boite('c3m', (.29, .06, .07), blanc, .002, 2, (0, -.030, 0)), boite('c3h', (.29, .058, .032), blanc, .002, 2, (0, -.029, .201)), boite('c3b', (.29, .058, .032), blanc, .002, 2, (0, -.029, -.201)))
po = dans('t3', boite('porte', (.36, .012, .52), blanc, .006, 4, (0, 0, 0))); po.location = (.175 + .10, -.155, 0); po.rotation_euler = (0, 0, math.radians(-62))
for k, z in enumerate((.108, -.108)):
    dans('t3', boite('f3', (.28, .01, .14), blancM, 0, pos=(0, -.004, z))); module('t3', -.1075, z, -.026, .055, blancM, orange, True, .083); o = dans('t3', boite('test', (.010, .006, .008), bleu, .0015, 2, (-.090, -.0705, z - .013)))
    for i in range(11 if k == 0 else 8): module('t3', -.071 + i * .0177, z, -.026, .0177, blancM, orange, True, .083); dans('t3', boite('voy', (.006, .001, .004), vert if False else orange, 0, pos=(-.071 + i * .0177, -.0709, z - .0165)))
    if k: dans('t3', boite('obt', (.0177 * 3, .05, .046), blanc, .001, 2, (-.071 + 9 * .0177, -.024, z)))
    dans('t3', boite('et3', (.262, .0012, .015), pap, 0, pos=(0, -.0592 - .0014, z - .076)))
LU = {'t1': [aire((-.75, -.55, .55), (0, 0, 0), .16, .16, 11, (1, .84, .62)), aire((.9, -1.2, -.2), (0, 0, 0), .8, .8, 2.2, (.6, .75, 1))], 't2': [aire((.8, -.6, .75), (0, 0, 0), .10, .30, 13, (.92, 1, .93)), aire((-.9, -1.3, .1), (0, 0, 0), .8, .8, 2.4, (1, .82, .62))], 't3': [aire((-.8, -.9, .9), (0, 0, 0), .5, .5, 17, (1, .97, .92)), aire((.9, -1.2, .0), (0, 0, 0), .9, .9, 5, (.85, .93, 1))]}
monde((.05, .055, .06), .5)
def vue(g, p, c, f):
    def v():
        for k in G:
            for o in G[k]: o.hide_render = k != g
            for o in LU[k]: o.hide_render = k != g
        CO.location = p; CO.rotation_quaternion = visee(p, c); CA.lens = f; CA.dof.use_dof = True; CA.dof.focus_distance = (Vector(p) - Vector(c)).length - .05; CA.dof.aperture_fstop = 5.6
    return v
K['images'] = '0'; VOIR = VOIR or 't1,t2,t3'
rendu(None, {'t1': vue('t1', (.16, -1.12, .10), (0, -.03, .02), 50), 't2': vue('t2', (-.15, -1.05, .10), (0, -.03, -.005), 54), 't3': vue('t3', (-.20, -1.30, .10), (.035, -.03, .0), 46)})
