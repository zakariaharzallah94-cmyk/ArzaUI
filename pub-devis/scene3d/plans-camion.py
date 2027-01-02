# Plans de la pub « Le tableau oublié » dans l'habitacle de pub-habitacle (scene.py --jour --plans <ce fichier>).
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'plans.py')).read(); exec(src[:src.index('PX, PY, PZ =')])  # caméra et outils communs
C = '/home/user/pub3d/texc/'; TX = lambda nom, f, **k: mat(nom, tex='../texc/' + f, **k)
for i in bpy.data.images:
    if i.name.startswith('ecran.png'): i.filepath = C + 'ecran.png'; i.reload()
tel = telephone(3.4 if PLAN != 'V5' else 2.0)
for i in bpy.data.images:
    if i.name.startswith('tel.png'): i.filepath = '/home/user/pub3d/tex/appel.png' if PLAN != 'V5' else '/home/user/ArzaUI/pub-devis/public/camion/signe.png'; i.reload()
gob = gobelet(); pose(gob, -.030, .185, CT + .0005, rz=30)
BLANC = mat('dj', (.70, .71, .70), .38); GRIS = mat('dj2', (.10, .11, .12), .4); BLEU = mat('dj3', (.02, .10, .50), .4)

def disjoncteur():
    e = bpy.data.objects.new('dj', None); sc.collection.objects.link(e)
    for w, h, d, z, m, y, b in [(.0176, .085, .046, .023, BLANC, 0, .0012), (.0174, .045, .018, .053, BLANC, 0, .0012), (.0150, .0030, .0012, .0622, BLEU, .016, .0003), (.0095, .017, .010, .066, GRIS, -.002, .0018)]:
        o = boite('d', w, h, d, m, b); o.parent = e; o.location = (0, y, z)
        if m is GRIS: o.rotation_euler = (rad(22), 0, 0)
    for y in (-.034, .034): o = tour('vis', [(.0036, 0), (.0036, .0004), (.001, .0004)], CHROME, 24); o.parent = e; o.location = (0, y, .0461)
    return e

# planchette et devis posés sur le siège passager
AS = (.345, .105, .412); RZ = -38; pl = bpy.data.objects.new('pl', None); sc.collection.objects.link(pl); pose(pl, *AS, 2, 0, RZ)
bd = plaque('planche', .232, .330, mat('bois', (.17, .085, .035), .5, coat=.3, bruit=90), .010, .0032, .0010); bd.parent = pl; bd.location = (0, .006, -.0036)
fe = plaque('feuille', .210, .297, TX('feuilleT', 'devis.png', rug=.85)); fe.parent = pl; fe.location = (0, 0, .0006)
for n in range(3): o = plaque('fdos', .210, .297, mat('pap', (.72, .70, .64), .9)); o.parent = pl; o.location = (.0008 * n, -.0008 * n, .0004 - .0002 * n)
pc = boite('pince', .092, .026, .010, CHROME, .004); pc.parent = pl; pc.location = (0, .156, .006); pb = boite('pince2', .060, .016, .014, CHROME, .005); pb.parent = pl; pb.location = (0, .164, .010)
MP = lambda x, y, z=0: Vector(AS) + Matrix.Rotation(rad(RZ), 3, 'Z') @ (Matrix.Rotation(rad(2), 3, 'X') @ Vector((x, y, z)))
st = stylo(); st.parent = pl; st.location = (.104, -.040, .0052); st.rotation_euler = (0, 0, rad(-6))
cu = bpy.data.curves.new('rouge', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .00075; cu.bevel_resolution = 3; sp = cu.splines.new('NURBS'); sp.points.add(63)
for k, q in enumerate(sp.points): a = rad(150 + 430 * k / 63); g = 1 + .07 * math.sin(a * 1.5) - .05 * k / 63; q.co = (-.004 + .097 * g * math.cos(a), -.0163 + .0150 * g * math.sin(a), .0011, 1)
sp.use_endpoint_u = True; cu.materials.append(mat('feutre', (.75, .015, .012), .45)); ro = bpy.data.objects.new('rouge', cu); sc.collection.objects.link(ro); ro.parent = pl; cu.bevel_factor_end = 0 if PLAN == 'V1' else 1
# le matériel acheté : disjoncteurs et ticket
if PLAN == 'V4':
    for k in range(5): pose(disjoncteur(), -.046 + k * .0181, .085, CT + .006, 0, 0, 0)
    pose(disjoncteur(), .058, .062, CT + .015, 0, 90, 24)
    t = plaque('ticket', .074, .123, TX('ticketT', 'ticket.png', rug=.85)); m = t.modifiers.new('s', 'SUBSURF'); m.subdivision_type = 'SIMPLE'; m.levels = m.render_levels = 5; m = t.modifiers.new('d', 'SIMPLE_DEFORM'); m.deform_method = 'BEND'; m.angle = rad(20); m.deform_axis = 'X'; pose(t, .002, -.050, CT + .0085, 0, 0, -9); pose(gob, -.050, .215, CT + .0005, rz=30)
else:
    for k, (x, y, r) in enumerate([(.176, .255, -30), (.194, .243, -30), (.212, .231, -26)]): pose(disjoncteur(), x + .03, y - .01, .408, 0, 0, r)
bouge(tel, (.012, -.045, CT + .0105) if PLAN != 'V4' else (.022, -.205, CT + .0105), (0, 0, -12))
# plein jour : ciel de la rue par les vitres, soleil rasant, rebond du toit
so = lampe('AREA', 1.8, .58, 1.85, 230, (1, .80, .55), (.26, .06, .40), .12)
lampe('AREA', 1.05, .30, 1.15, 13, (.80, .90, 1), (.30, .10, .40), .7); lampe('AREA', -.95, .30, 1.2, 8, (.85, .92, 1), (.1, .05, .40), .7); pla = lampe('AREA', 0, .10, 1.33, 5, (1, .95, .88), (.1, .05, .3), .6)
for o in bpy.data.objects:
    if o.type == 'LIGHT' and o is not so: o.visible_glossy = False  # pas de reflet gris sur l'écran du téléphone


def V1(t):  # le devis signé sur le siège du camion, Samir au téléphone
    u = lis(-.5, duree + .5, t); vise(mel((-.10, -.30, 1.12), (-.03, -.23, 1.03), u), mel((.185, .075, .40), (.235, .085, .40), u), 36, 5, (.28, .06, .41))


def V2(t):  # la ligne oubliée, puis la signature
    t1, t2 = float(opt('rond', 1.2)), float(opt('signe', 3)); u = lis(t2 - .55, t2 + .65, t); v = lis(0, duree, t)
    cu.bevel_factor_end = lis(t1, t1 + .75, t); cu.keyframe_insert('bevel_factor_end', frame=round(t * ips))
    b = MP(mel((.004, .012, 0), (-.030, -.112, 0), u).x, mel((.004, .012, 0), (-.030, -.112, 0), u).y); d = mel((-.008, -.200, .430), (.02, -.150, .290), u) * (1 - .05 * v)
    vise(b + Matrix.Rotation(rad(RZ), 3, 'Z') @ d, b, 46, 6, None, 3 * u)


def V4(t):  # le ticket du matériel : 317 € de sa poche
    u = lis(-.2, duree + .2, t); vise(mel((-.10, -.38, .80), (-.05, -.28, .68), u), mel((.0, .015, CT + .02), (.004, -.040, CT + .01), u), 44, 5, (0, -.055, CT + .01))


def V5(t):  # vue d'ensemble de la cabine, le devis signé sur le téléphone
    u = lis(-.3, duree + .3, t); vise(mel((.03, -.62, 1.12), (.0, -.50, 1.06), u), mel((.09, .30, .56), (.075, .20, .50), u), 28, 5, (.02, .0, .40)); bouge(tel, (.012, .060, CT + .034), (38, 0, -4))


exec(src[src.index('ips = int('):])
