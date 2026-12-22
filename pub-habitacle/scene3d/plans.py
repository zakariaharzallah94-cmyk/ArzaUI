# Plans : chaque fonction place caméra et objets au temps t (secondes). Exécuté par scene.py.
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36; cam.data.dof.use_dof = True
duree = float(opt('duree', 3)); mel = lambda a, b, u: Vector(a).lerp(Vector(b), u); MOB = [cam]
bosse = lambda t, t0, k=5, w=17: 0 if t < t0 else math.exp(-k * (t - t0)) * math.sin(w * (t - t0))  # secousse amortie


def vise(c, v, foc=40, f=2.8, net=None, roul=0):
    c, v = Vector(c), Vector(v); cam.location = c; cam.data.lens = foc; cam.data.dof.aperture_fstop = f
    cam.rotation_euler = ((v - c).to_track_quat('-Z', 'Y').to_matrix() @ Matrix.Rotation(rad(roul), 3, 'Z')).to_euler(); cam.data.dof.focus_distance = ((Vector(net) if net else v) - c).length


def bouge(o, p, r=(0, 0, 0)):
    pose(o, *p, *r)
    if o not in MOB: MOB.append(o)


PX, PY, PZ = .010, -.075, (.351 if not MO else 0)  # place du produit sur la console
if PLAN[0] == 'A':  # sans le produit
    tel = telephone(1.5)
    gob = gobelet(); pose(gob, -.030, .185, CT + .0005, rz=30)
    debris = PLAN == 'A2'
    if PLAN == 'A3':
        H = CT + .0062; t = plaque('ticket', .044, .080, mat('tk', rug=.9, tex='ticket.png')); m = t.modifiers.new('s', 'SUBSURF'); m.subdivision_type = 'SIMPLE'; m.levels = m.render_levels = 5; m = t.modifiers.new('d', 'SIMPLE_DEFORM'); m.deform_method = 'BEND'; m.angle = rad(50); m.deform_axis = 'X'; pose(t, -.035, .035, H + .003, 0, 0, 24)
        piece(.045, .050, H, .0116, (.62, .60, .55), ann=(.72, .50, .16), rz=-30); piece(.062, .022, H, .0121, (.72, .50, .16), rz=15, txt='50'); piece(.030, .085, H, .0111, (.72, .50, .16), rz=60, txt='20')
        t2 = plaque('ticket2', .040, .072, bpy.data.materials['tk']); pose(t2, .040, -.115, H + .001, 0, 0, -38); g3 = gobelet(); pose(g3, .058, .178, CT + .0005, rz=-40)
        s = stylo(); pose(s, -.045, -.105, H + .0045, rz=14); g2 = gobelet(); pose(g2, .36, .12, .395, 0, 84, 35)
    if debris:
        X, Z0 = .1175, .047; OR, CU = (.72, .50, .16), (.62, .30, .17)
        piece(X - .006, -.135, Z0, .0116, (.62, .60, .55), ann=OR, rx=0, rz=40, txt='1'); piece(X + .007, -.112, Z0 + .002, .0121, OR, rx=8, rz=-20, txt='50'); piece(X - .008, -.055, Z0, .0111, OR, rz=80, txt='20'); piece(X + .008, .05, Z0, .0094, CU, rz=10, txt='2')
        s = stylo(); pose(s, X + .002, .005, Z0 + .005, rz=7)
        fr = mat('frite', (.80, .42, .06), .42, sss=.15, coat=.25); N, K = fr.node_tree.nodes, fr.node_tree.links; tc, sx, rp = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeSeparateXYZ'), N.new('ShaderNodeValToRGB'); E = rp.color_ramp.elements
        E[0].position, E[0].color = 0, (.22, .07, .012, 1); E[1].position, E[1].color = 1, (.30, .10, .015, 1)
        for q, col in [(.14, (.70, .32, .035, 1)), (.5, (.86, .50, .09, 1)), (.88, (.72, .34, .04, 1))]: E.new(q).color = col
        K.new(tc.outputs['Generated'], sx.inputs[0]); K.new(sx.outputs['Y'], rp.inputs[0]); K.new(rp.outputs[0], N['Principled BSDF'].inputs['Base Color'])
        nu = bpy.data.textures.new('fr', 'CLOUDS'); nu.noise_scale = .010
        for x, y, z, a, l, rx, pli in [(X - .003, -.078, .0035, 31, .054, 0, 22), (X + .006, -.052, .0035, -20, .060, 0, -20), (X + .001, -.040, .0085, 52, .052, 3, 14)]:
            o = boite('frite', .0062, l, .0062, fr, .0009, 2)
            m = o.modifiers.new('s', 'SUBSURF'); m.subdivision_type = 'SIMPLE'; m.levels = m.render_levels = 5
            m = o.modifiers.new('n', 'DISPLACE'); m.texture = nu; m.strength = .0022; m.mid_level = .5; m.texture_coords = 'LOCAL'
            m = o.modifiers.new('d', 'SIMPLE_DEFORM'); m.deform_method = 'BEND'; m.angle = rad(pli); m.deform_axis = 'Z'; pose(o, x, y, Z0 + z, rx, 0, a)
        t = plaque('ticket', .036, .066, mat('tk', rug=.9, tex='ticket.png')); t.data.polygons[0].use_smooth = False; pose(t, X - .001, .070, Z0 + .008, 14, 18, 12)
        mi = mat('miette', (.30, .19, .09), .9)
        for k in range(110):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, scale=(1, random.uniform(.6, 1.5), .6), rotation=(0, 0, random.uniform(0, 3)), radius=random.uniform(.0004, .0013), location=(X + random.uniform(-.018, .018), random.uniform(-.17, .16), Z0 + .001)); bpy.context.object.data.materials.append(mi)
        torche = lampe('SPOT', 0, 0, 0, 3.2, (.86, .93, 1), taille=.006, angle=46, melange=.7); MOB.append(torche)
elif not MO:  # avec le produit
    pr = produit(); mc = mouchoir(pr); tel = telephone(1.5); gob = gobelet(); pose(pr, PX, PY, PZ)
    TELP = (PX, PY + FENTE[1] + .004, PZ + PH + .029); TELR = (84, 0, 0); GOBP = (PX + GOB[0][0], PY + GOB[0][1], PZ + PH - .056)
    if PLAN in ('B1', 'B2', 'B3', 'B7'): tel.hide_render = True
    if PLAN in ('B1', 'B2', 'B7'):
        for o in [gob, *gob.children, *tel.children]: o.hide_render = True
    if PLAN == 'B3':
        for o in tel.children: o.hide_render = True
    if PLAN == 'B4': pose(gob, *GOBP, 0, 0, 25)
else:
    pr = produit(); mc = mouchoir(pr); so = plaque('solS', 6, 6, mat('solS', (.010, .008, .009), .48)); so.location.z = -.0585
    lampe('AREA', -.1, .75, .75, 16, (1, .93, .86), (0, 0, .06), .5); lampe('AREA', .85, -.15, .32, 7, (1, .30, .16), (0, 0, .05), .35); lampe('AREA', -.8, -.5, .5, 5, (.62, .74, 1), (0, 0, .05), .5)
    barre = lampe('AREA', 0, 0, .55, 7, (1, 1, 1), None, .10); barre.data.shape = 'RECTANGLE'; barre.data.size_y = .9; MOB.append(barre)


if PLAN in ('A1', 'B6'): rue = lampe('AREA', 1.0, 0, 1.5, 26, (1, .70, .38), None, .30); rue.rotation_euler = (0, rad(48), 0); MOB.append(rue)


def rouler(t, T0):  # les lampadaires défilent tant que la voiture roule, puis elle freine
    s = 1.05 * min(t, T0) + .26 * (1 - math.exp(-max(0, t - T0) * 4)); rue.location = (1.0, 1.7 - 3.4 * ((s + (.10 if PLAN == 'A1' else .25)) % 1), 1.42)


def A1(t):  # accroche : coup de frein, le téléphone glisse et disparaît dans le trou
    T0 = .55; u = max(0, t - T0); rouler(t, T0)
    gl = lis(0, .30, u); ch = max(0, u - .26); inc = lis(.16, .36, u)
    x = .012 + gl * .092 + .012 * inc; y = -.135 + .085 * lis(0, .5, u); z = CT + .0105 + .010 * inc - 4.4 * ch * ch
    bouge(tel, (x, y, max(.13, z)), (0, 86 * inc, -8 + 7 * gl))
    b = bosse(t, T0 - .05); vise((-.150, -.60 - .02 * b, 1.02 - .015 * b), (.055, -.020 + .10 * b, CT), 46, 4, (.05, -.07, CT), 1.5 * b)


def A2(t):  # au fond du trou, à la lampe torche
    bouge(tel, (.1185, .150, .088), (0, 66, -9)); u = lis(0, duree, t); y = -.36 + .09 * u
    vise((.1180, y, .175 - .014 * u), (.1175, .0 + .02 * u, .060), 36, 9, (.1175, -.105 + .09 * u, .050))
    w = math.sin(t * 1.9) * .55 + math.sin(t * 3.3 + 1) * .2; torche.location = (.1175, y + .03, .215); torche.rotation_euler = (Vector((.1175 + .006 * w, -.055 + .085 * w, .05)) - torche.location).to_track_quat('-Z', 'Y').to_euler()


def A4(t):  # on se penche au-dessus du trou : l'écran brille tout au fond
    bouge(tel, (.119, -.045, .135), (0, 80, -2)); u = lis(-.2, duree, t); vise(mel((-.03, -.36, .92), (.060, -.24, .74), u), mel((.108, -.03, .30), (.118, -.03, .22), u), 46, 4, (.112, -.05, .25), -4 * u)


def A3(t):  # vue d'ensemble : la console en désordre
    bouge(tel, (.119, .0, .10), (0, 86, 0)); u = lis(-.3, duree + .3, t); vise(mel((-.33, -.17, 1.08), (-.26, -.20, 1.04), u), (.03, .05, .40), 34, 3.5, (.02, -.05, CT))


def B1(t):  # le produit descend entre les sièges
    h = .20 * (1 - lis(.05, .95, t)) ** 1.3; r = bosse(t, .93, 9, 26) * .0018
    bouge(pr, (PX, PY - h * .25, PZ + h + r), (-h * 38, 0, h * 20)); u = lis(0, duree, t)
    vise(mel((.44, .12, .98), (.40, .05, .92), u), (.030, -.055, .42), 38, 3.5, (.05, -.06, .44))


def B2(t):  # gros plan : la poche bouche le trou
    u = lis(-.2, duree + .2, t); bouge(pr, (PX, PY, PZ + .055 * (1 - lis(0, .55, t)))); vise(mel((.27, .24, .74), (.25, .18, .70), u), mel((.100, -.06, .37), (.100, -.045, .375), u), 50, 3.5)


def B7(t):  # matière : on glisse sur le cuir matelassé et le passepoil
    u = lis(-.3, duree + .3, t); bouge(pr, (PX, PY, PZ)); vise(mel((.175, -.165, .640), (.165, -.075, .650), u), mel((.018, -.165, .459), (.018, -.095, .459), u), 58, 14)


def B3(t):  # le café se pose dans le porte-gobelet
    h = .15 * (1 - lis(.0, .52, t)) ** 1.4; bouge(gob, (GOBP[0], GOBP[1], GOBP[2] + h), (h * 40, 0, 25 + h * 130)); u = lis(0, duree, t)
    vise(mel((-.19, -.30, .84), (-.15, -.28, .80), u), (PX - .008, PY + .055, PZ + PH + .02), 56, 2.8)


def B4(t):  # le téléphone entre dans la fente, les mouchoirs juste derrière
    h = .12 * (1 - lis(.0, .55, t)) ** 1.4; bouge(tel, (TELP[0], TELP[1], TELP[2] + h), TELR); u = lis(0, duree, t)
    vise(mel((-.20, -.21, .90), (-.13, -.25, .86), u), mel((PX, PY + .05, PZ + PH + .02), (PX, PY + .07, PZ + PH + .02), u), 50, 3.2, TELP)


def B5(t):  # vue d'ensemble : tout est rangé
    pose(gob, *GOBP, 0, 0, 25); bouge(tel, TELP, TELR); u = lis(-.3, duree + .3, t); vise(mel((.05, -.70, 1.12), (-.01, -.60, 1.07), u), mel((.005, .22, .50), (.01, .10, .47), u), 33, 4, (PX, PY, .47))


def B6(t):  # même coup de frein qu'au début : rien ne bouge
    T0 = float(opt('frein', .55)); rouler(t, T0); b = bosse(t, T0 - .05); q = bosse(t, T0, 7, 24); pose(gob, *GOBP, -1.6 * q, 0, 25); bouge(gob, GOBP, (-1.6 * q, 0, 25)); bouge(tel, TELP, (TELR[0] - 2.2 * q, 0, 0))
    vise((-.150, -.60 - .02 * b, 1.02 - .015 * b), (.030, .0 + .10 * b, CT + .07), 46, 4, (PX, PY, .47), 1.5 * b)


def B8(t):  # gros plan : le café et le téléphone n'ont pas bougé
    bouge(gob, GOBP, (0, 0, 25)); bouge(tel, TELP, TELR); u = lis(-.3, duree + .3, t); vise(mel((-.25, -.15, .82), (-.20, -.20, .80), u), (PX + .004, PY + .035, PZ + PH + .035), 48, 3, TELP)


def STUDIO(t):  # packshot : le produit tourne, un reflet balaie le cuir
    u = lis(-.6, duree + .8, t); a = rad(-62 + 30 * u); vise((1.32 * math.cos(a), 1.32 * math.sin(a), .68 - .06 * u), (.0, .0, .040), 60, 6)
    s = -1.0 + 2.0 * lis(.1, 1.9, t); barre.location = (s * .5, -.05, .55); barre.rotation_euler = (0, rad(s * 38), 0)


ips = int(opt('ips', 15)); ech = float(opt('echelle', .4)); r = sc.render; r.resolution_x, r.resolution_y = 1080, 1920; r.resolution_percentage = round(ech * 100); r.fps = ips
r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = int(opt('ech', 12)); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 5; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4
c.use_adaptive_sampling = True; c.adaptive_threshold = .04
r.use_persistent_data = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(opt('expo', .7))
r.image_settings.file_format = 'PNG'; SO = opt('sortie', '/home/user/pub3d/testh'); os.makedirs(SO, exist_ok=True)
F = globals()[PLAN]; total = math.ceil(duree * ips) + 2
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
for n in range(-1, total + 1):
    F(max(0, n / ips))
    for o in MOB:
        o.keyframe_insert('location', frame=n)
        if n > -1: prec = o['e']; e = o.rotation_euler; e = Euler([prec[k] + (e[k] - prec[k] + math.pi) % (2 * math.pi) - math.pi for k in range(3)]); o.rotation_euler = e
        o['e'] = tuple(o.rotation_euler); o.keyframe_insert('rotation_euler', frame=n)
    cam.data.dof.keyframe_insert('focus_distance', frame=n)
r.use_motion_blur = True; r.motion_blur_shutter = .5; r.motion_blur_position = 'CENTER'
im = [round(float(x) * ips) for x in opt('temps').split(',')] if opt('temps') else range(total)
for n in im:
    r.filepath = f'{SO}/{PLAN}_{n:04d}.png'
    if os.path.exists(r.filepath) and '--reprise' in A: continue
    sc.frame_set(n); t0 = time.time(); bpy.ops.render.render(write_still=True); print('IMAGE', PLAN, n, round(time.time() - t0, 1), 's', flush=True)
