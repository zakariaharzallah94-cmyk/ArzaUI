# Scène 3D réaliste « 22 h 47 » (Cycles CPU) : la table de cuisine de Marc, la nuit.
# blender -b --factory-startup -P scene3d/scene.py -- --plan P1 --images 0,10 --echelle 0.4 --ech 16 --sortie /home/user/pub3d/test
import bpy, bmesh, math, os, random, sys
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]
opt = lambda n, d=None: A[A.index('--' + n) + 1] if '--' + n in A else d
M, T = '/home/user/pub3d/modeles/', opt('tex', '/home/user/pub3d/tex/')
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
random.seed(4)
Z = 0.79  # dessus de la table


def mat(nom, couleur=(0.8, 0.8, 0.8), rug=0.5, metal=0, tex=None, emi=0, coat=0, uv=None):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; L = m.node_tree.links
    b.inputs['Base Color'].default_value = (*couleur, 1); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
    if tex:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(T + tex if '/' not in tex else tex, check_existing=True); t.name = 'tex'; t.extension = 'EXTEND'
        if emi:
            b.inputs['Base Color'].default_value = (0.004, 0.004, 0.005, 1); L.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emi
        else:
            L.new(t.outputs[0], b.inputs['Base Color'])
    elif emi:
        b.inputs['Emission Color'].default_value = (*couleur, 1); b.inputs['Emission Strength'].default_value = emi
    return m


def pose(o, x, y, z, rx=0, ry=0, rz=0):
    o.location = (x, y, z); o.rotation_euler = [math.radians(a) for a in (rx, ry, rz)]; return o


def boite(nom, w, d, h, m, bis=0.003, seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.name = nom; o.scale = (w, d, h); bpy.ops.object.transform_apply(scale=True)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bis; b.segments = seg; b.limit_method = 'NONE'; bpy.ops.object.shade_smooth(); o.data.materials.append(m); return o


def plaque(nom, w, h, m, rayon=0, ondule=0, graine=0):  # rectangle (coins arrondis) avec UV ; ondule = feuille légèrement gondolée
    bm = bmesh.new(); uv = bm.loops.layers.uv.new()
    if rayon:
        P = []
        for cx, cy, a0 in [(w / 2 - rayon, h / 2 - rayon, 0), (-w / 2 + rayon, h / 2 - rayon, 90), (-w / 2 + rayon, -h / 2 + rayon, 180), (w / 2 - rayon, -h / 2 + rayon, 270)]:
            P += [(cx + rayon * math.cos(math.radians(a0 + i * 9)), cy + rayon * math.sin(math.radians(a0 + i * 9)), 0) for i in range(11)]
        bm.faces.new([bm.verts.new(p) for p in P])
    else:
        n = 24 if ondule else 1; V = {}
        r = random.Random(graine); ph = [r.uniform(0, 6) for _ in range(4)]
        for i in range(n + 1):
            for j in range(n + 1):
                u, v = i / n, j / n; bord = max(abs(u - .5), abs(v - .5)) * 2
                z = ondule * (0.25 + 0.25 * math.sin(u * 5 + ph[0]) * math.cos(v * 4 + ph[1]) + 1.6 * max(0, u + v - 1.55) ** 2 * 4 + 0.5 * bord ** 4 * (0.5 + 0.5 * math.sin(u * 7 + v * 6 + ph[2])))
                V[i, j] = bm.verts.new(((u - .5) * w, (v - .5) * h, z))
        for i in range(n):
            for j in range(n): bm.faces.new([V[i, j], V[i + 1, j], V[i + 1, j + 1], V[i, j + 1]])
    for f in bm.faces:
        f.smooth = bool(ondule)
        for l in f.loops: l[uv].uv = (l.vert.co.x / w + .5, l.vert.co.y / h + .5)
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); me.materials.append(m); return o


def tour(nom, profil, m, n=64):  # objet tourné (tasse)
    bm = bmesh.new(); an = []
    for r, z in profil: an.append([bm.verts.new((r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z)) for k in range(n)])
    for a, b in zip(an, an[1:]):
        for k in range(n): bm.faces.new([a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]])
    bm.faces.new(an[-1]); bm.faces.new(an[0][::-1])
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new(nom); bm.to_mesh(me); me.materials.append(m); o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); return o


def importe(k, x, y, z, rx=0, ry=0, rz=0, s=1, garde=None):
    av = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{M}{k}/{k}.gltf'); n = [o for o in bpy.data.objects if o not in av]
    e = bpy.data.objects.new(k + '_e', None); sc.collection.objects.link(e)
    for o in n:
        if garde and not garde(o.name): bpy.data.objects.remove(o); continue
        if o.parent is None: o.parent = e
    e.scale = (s, s, s); return pose(e, x, y, z, rx, ry, rz)


def lampe(genre, x, y, z, puissance, couleur, cible=None, taille=0.1, angle=60, melange=0.6):
    d = bpy.data.lights.new(genre, genre); d.energy = puissance; d.color = couleur
    if genre == 'AREA': d.size = taille
    else: d.shadow_soft_size = taille
    if genre == 'SPOT': d.spot_size = math.radians(angle); d.spot_blend = melange
    o = bpy.data.objects.new(genre, d); sc.collection.objects.link(o); o.location = (x, y, z)
    if cible: o.rotation_euler = (Vector(cible) - o.location).to_track_quat('-Z', 'Y').to_euler()
    return o


# ---------- Décor ----------
importe('dining_table', 0, 0.12, Z - 0.786, garde=lambda n: 'cloth' not in n)
mur = plaque('mur', 6, 3.4, mat('mur', (0.10, 0.13, 0.17), 0.9)); pose(mur, 0, 1.75, 1.6, 90)
sol = plaque('sol', 8, 6, mat('sol', (0.05, 0.04, 0.035), 0.6)); pose(sol, 0, 0, 0)
nuit = plaque('nuit', 1.0, 1.25, mat('nuit', (0.035, 0.085, 0.22), 1, emi=.42)); pose(nuit, -0.62, 1.73, 1.62, 90)
cadre = mat('cadre', (0.5, 0.5, 0.5), 0.6)
for x, z, w, h in [(-0.62, 2.26, 1.12, 0.06), (-0.62, 0.98, 1.12, 0.06), (-1.15, 1.62, 0.06, 1.3), (-0.09, 1.62, 0.06, 1.3), (-0.62, 1.62, 0.035, 1.25)]: pose(boite('cadre', w, 0.06, h, cadre), x, 1.71, z)
for i in range(26):  # lumières de la ville, floues
    c = random.choice([(1, .55, .2), (1, .75, .4), (.5, .7, 1), (1, .35, .2)]); bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(.006, .012), segments=12, ring_count=8)
    o = bpy.context.object; o.data.materials.append(mat('ville', c, 1, emi=random.uniform(2.5, 7))); o.location = (random.uniform(-1.1, -.14), 1.69, random.uniform(1.03, 1.55))
importe('desk_lamp_arm_01', -0.40, 0.42, Z + 0.088, rz=float(opt('rl', 200)), s=0.80)
importe('metal_toolbox', 0.36, 0.50, Z, rz=-14, s=0.9)
importe('garden_gloves_01', -0.27, -0.13, Z, rz=36, s=0.72)
importe('pipe_wrench', -0.13, -0.27, Z + 0.016, 90, 0, 62, s=0.95)
importe('rubber_duck_toy', 0.145, 0.245, Z, rz=-28, s=0.27)
# papiers
for i, (t, x, y, r) in enumerate([('devis3', 0.02, 0.17, -11), ('devis2', -0.10, 0.10, 9), ('devis1', 0.05, 0.03, -4)]):
    pose(plaque(t, .21, .297, mat(t, rug=.85, tex=t + '.png'), ondule=.010, graine=i), x, y, Z + .001 + i * .0035, rz=r)
# téléphone
tel = bpy.data.objects.new('tel', None); sc.collection.objects.link(tel)
corps = boite('corps', .0745, .154, .0082, mat('alu', (.02, .021, .024), .28, 1), .0039, 5); corps.parent = tel
mt = mat('ecran', rug=.07, tex=opt('ecran', 'notif') + '.png', emi=float(opt('lum', 2.2)), coat=1); ec = plaque('ecran', .0695, .1495, mt, rayon=.0085); ec.parent = tel; ec.location.z = .00425
# tasse et café
cer = mat('ceramique', (.83, .80, .74), .22, coat=.6)
tasse = tour('tasse', [(.030, 0), (.038, .004), (.0405, .05), (.041, .092), (.0385, .0935), (.0375, .090), (.036, .01)], cer)
bpy.ops.mesh.primitive_torus_add(major_radius=.024, minor_radius=.0052, major_segments=40, minor_segments=14); an = bpy.context.object; an.data.materials.append(cer); bpy.ops.object.shade_smooth(); an.parent = tasse; an.rotation_euler = (math.pi / 2, 0, 0); an.location = (.046, 0, .048); an.scale = (.9, 1.25, 1)
cafe = tour('cafe', [(.0365, .070), (.0368, .0705)], mat('cafe', (.035, .013, .005), .06)); cafe.parent = tasse
# calculatrice, stylo, horloge, dessin
cal = boite('calc', .080, .1253, .013, mat('plast', (.017, .019, .024), .45), .003); ct = plaque('calcT', .077, .1206, mat('calcT', rug=.42, tex='calc.png'), rayon=.004); ct.parent = cal; ct.location.z = .0067
stylo = bpy.data.objects.new('stylo', None); sc.collection.objects.link(stylo)
for r1, r2, l, y, m in [(.0042, .0042, .118, 0, mat('sty', (.01, .035, .19), .22, coat=1)), (.0042, .0008, .016, .067, mat('pte', (.7, .7, .72), .2, 1)), (.0046, .0046, .028, -.06, mat('cap', (.7, .7, .72), .2, 1))]:
    bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=l, vertices=32); o = bpy.context.object; bpy.ops.object.shade_smooth(); o.data.materials.append(m); o.parent = stylo; o.rotation_euler = (-math.pi / 2, 0, 0); o.location = (0, y, 0)
hor = boite('horloge', .172, .05, .076, mat('hplast', (.012, .012, .013), .3, coat=.5), .008); hf = plaque('hface', .158, .0632, mat('hface', rug=.12, tex=opt('heure', 'h2247') + '.png', emi=5), rayon=.003); hf.parent = hor; hf.rotation_euler = (math.pi / 2, 0, 0); hf.location = (0, -.0254, 0)
des = plaque('dessin', .27, .193, mat('dessin', rug=.9, tex='dessin.png'), ondule=.006, graine=9)
pose(tel, .055, -.195, Z + .0043, rz=-5); pose(tasse, .235, -.02, Z, rz=-35); pose(cal, -.165, .02, Z + .0068, rz=17); pose(stylo, .10, .085, Z + .0125, rz=-52)
pose(hor, -.115, .435, Z + .038, rz=9); pose(des, .245, .352, Z + .094, 74, 0, -11)
# lumières
chaud = (1, .62, .30)
lc = lampe('SPOT', -.18, .24, Z + .50, 15, chaud, (0, .02, Z), .05, 118, .8)
lune = lampe('AREA', -1.0, 1.1, 1.9, 7, (.32, .5, 1), (0, 0, Z), .9)
deb = lampe('AREA', 1.4, -1.2, 1.9, 2.2, (.42, .55, 1), (0, 0, Z), 1.4)
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.006, .009, .018, 1)

# ---------- Caméra et plans (positions début → fin, cible début → fin, focale, ouverture) ----------
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.sensor_width = 36; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36; cam.data.dof.use_dof = True
PLANS = {
    'P1': dict(c=[(.070, -.40, 1.090), (.064, -.335, 1.030)], v=[(.053, -.150, Z), (.055, -.160, Z)], foc=50, f=4.0, net=(.055, -.180, Z)),
    'P2': dict(c=[(.36, -.86, 1.20), (.17, -.84, 1.16)], v=[(.02, .16, .90), (.02, .15, .90)], foc=38, f=2.8, net=(.05, -.02, Z)),
    'P3': dict(c=[(-.12, -.30, 1.02), (.0, -.28, .99)], v=[(.02, .05, Z), (.045, .055, Z)], foc=50, f=2.4, net=(.05, .04, Z)),
    'P4': dict(c=[(-.24, -.52, 1.00), (.16, -.12, .945)], v=[(-.22, -.12, .835), (.235, .35, .925)], foc=48, f=2.8, net=None),
    'P6': dict(c=[(.13, -.60, 1.10), (.16, -.80, 1.16)], v=[(.04, .06, .86), (.03, .14, .89)], foc=40, f=3.0, net=(.055, -.1, Z)),
    'FOND': dict(c=[(.10, -.78, 1.08)] * 2, v=[(.02, .30, .98)] * 2, foc=42, f=1.1, net=(.05, -.45, .95)),
}
P = PLANS[opt('plan', 'P2')]
doux = lambda t: t * t * (3 - 2 * t)
mel = lambda a, b, t: Vector(a).lerp(Vector(b), t)


def cadrer(t):
    e = doux(t) if P.get('net') is None else t
    cam.location = mel(*P['c'], e); vise = mel(*P['v'], e); cam.data.lens = P['foc']; cam.data.dof.aperture_fstop = P['f']
    cam.rotation_euler = (vise - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.dof.focus_distance = ((Vector(P['net']) if P.get('net') else vise) - cam.location).length


if '--eteint' in A: lc.data.energy = 0; lune.data.energy = 11
ech = float(opt('echelle', .4)); r = sc.render; r.resolution_x, r.resolution_y = 1080, 1920; r.resolution_percentage = int(ech * 100)
r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = int(opt('ech', 16)); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 5; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.use_adaptive_sampling = True; c.adaptive_threshold = .04
r.use_persistent_data = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(opt('expo', .55))
r.image_settings.file_format = 'PNG'; S = opt('sortie', '/home/user/pub3d/test'); os.makedirs(S, exist_ok=True)
import time
total = int(opt('total', 1))
for n in [int(x) for x in opt('images', '0').split(',')] if '-' not in opt('images', '0') else range(*[int(x) + k for k, x in enumerate(opt('images').split('-'))]):
    cadrer(n / max(1, total - 1))
    if opt('allume'): mt.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = float(opt('lum', 2.2)) if n >= int(opt('allume')) else 0  # l'écran s'allume
    if opt('coupe') and n >= int(opt('coupe')): lc.data.energy = 0; lune.data.energy = 11; mt.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0  # la lampe s'éteint
    r.filepath = f"{S}/{opt('nom', opt('plan', 'P2'))}_{n:04d}.png"
    if os.path.exists(r.filepath) and '--reprise' in A: continue
    t0 = time.time(); bpy.ops.render.render(write_still=True); print('IMAGE', n, round(time.time() - t0, 1), 's', flush=True)
