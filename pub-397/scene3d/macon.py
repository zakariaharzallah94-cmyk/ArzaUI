# Quatre photos de chantiers de maçon pour la page d'exemple : maison en pierre, fenêtre, terrasse, muret. blender -b --factory-startup -P macon.py -- <plans abcd> <ech> <échelle %>
import bpy, numpy as np, sys, math, os
A = sys.argv[sys.argv.index('--') + 1:]; PH = '/home/user/pub3d/dix/ph/'; S = '/home/user/pub3d/p397/macon/'; rn = np.random.default_rng(4)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = int(A[1]); sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .35
def mat(n, tex=None, ech=1., coul=(1, 1, 1), rug=.85, hsv=None):
    m = bpy.data.materials.new(n); m.use_nodes = True; T = m.node_tree; b = T.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rug; b.inputs['Base Color'].default_value = (*coul, 1)
    if tex:
        i = T.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(PH + tex + '_Diffuse_2k.jpg'); i.projection = 'BOX'; i.projection_blend = .2; c = T.nodes.new('ShaderNodeTexCoord'); p = T.nodes.new('ShaderNodeMapping'); p.inputs['Scale'].default_value = (ech,) * 3; T.links.new(c.outputs['Object'], p.inputs[0]); T.links.new(p.outputs[0], i.inputs[0])
        h = T.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value, h.inputs['Value'].default_value = hsv or (1, 1); T.links.new(i.outputs[0], h.inputs['Color']); x = T.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; T.links.new(h.outputs[0], x.inputs[6]); x.inputs[7].default_value = (*coul, 1); T.links.new(x.outputs[2], b.inputs['Base Color'])
    return m
PI = mat('pierre', 'rock_wall_10', .42, (1.15, 1.02, .86), .9, (.62, 2.1)); PA = mat('pave', 'cobblestone_floor_04', .40, (1.05, 1, .94), .8, (.75, 1.35)); TA = mat('taille', 'plastered_stone_wall', .7, (1.1, 1.02, .9), .85, (.6, 1.5)); BO = mat('bois', 'wood_floor_deck', .8, (.9, .72, .55), .6, (1, 1.1)); VO = mat('volet', None, 1, (.10, .19, .20), .5); VE = mat('verre', None, 1, (.02, .025, .03), .05); HE = mat('herbe', None, 1, (.055, .10, .022), .9)
def haut(t):
    i = bpy.data.images.load(PH + t + '_Displacement_2k.jpg'); w, h = i.size; a = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(a); return a.reshape(h, w, 4)[..., 0]
HP, HC = haut('rock_wall_10'), haut('cobblestone_floor_04')
def nappe(n, m, f, U, V, pas, H, ech, amp, trou=lambda u, v: False, sens=1):   # f(u, v, d) → xyz ; relief = image, dans le même repère que la texture
    u = np.arange(U[0], U[1] + pas, pas); v = np.arange(V[0], V[1] + pas, pas); X, Y = np.meshgrid(u, v); h = H[((Y * ech) % 1 * H.shape[0]).astype(int) % H.shape[0], ((sens * X * ech) % 1 * H.shape[1]).astype(int) % H.shape[1]]; P = np.stack(f(X, Y, (h - .5) * amp), -1).reshape(-1, 3); a, b = len(u), len(v)
    I = np.arange(a * b).reshape(b, a); F = np.stack([I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]], -1).reshape(-1, 4); cx, cy = X[:-1, :-1].ravel() + pas / 2, Y[:-1, :-1].ravel() + pas / 2; F = F[~np.array(trou(cx, cy)) if trou(cx, cy) is not False else slice(None)]
    e = bpy.data.meshes.new(n); e.from_pydata(P.tolist(), [], F.tolist()); e.materials.append(m); [setattr(q, 'use_smooth', True) for q in e.polygons]; o = bpy.data.objects.new(n, e); sc.collection.objects.link(o); return o
def boite(n, m, c, t, bis=.012, r=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=(0, 0, r)); o = bpy.context.object; o.name = n; o.scale = t; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(m); w = o.modifiers.new('b', 'BEVEL'); w.width = bis; w.segments = 3; return o
PO, FE = (1.0, 2.1, 0, 2.25), (-2.45, -1.15, .95, 2.35); dedans = lambda r: (lambda x, z: (x > r[0]) & (x < r[1]) & (z > r[2]) & (z < r[3]))
nappe('mur', PI, lambda x, z, d: (x, -d - 0 * x, z), (-7, 7), (0, 5), .018, HP, .42, .11, lambda x, z: dedans(PO)(x, z) | dedans(FE)(x, z)); boite('fond', TA, (0, .45, 2.5), (14, .3, 5))
nappe('terrasse', PA, lambda x, y, d: (x, y, d), (-6, 3.4), (-6, .05), .018, HC, .40, .035); boite('pelouse', HE, (0, -14, -.06), (60, 40, .1))
for r, nom in ((PO, 'p'), (FE, 'f')):   # encadrement en pierre taillée
    x0, x1, z0, z1 = r; h = z1 - z0; k = 5 if nom == 'p' else 4
    for i in range(k):
        for s, x in ((-1, x0), (1, x1)): l = .30 if (i + (s > 0)) % 2 else .20; boite('j', TA, (x + s * l / 2 - s * .03, -.03, z0 + (i + .5) * h / k), (l, .34, h / k - .012), .014)
    boite('linteau', TA, ((x0 + x1) / 2, -.04, z1 + .14), (x1 - x0 + .62, .36, .28), .016)
    if nom == 'f': boite('appui', TA, ((x0 + x1) / 2, -.09, z0 - .05), (x1 - x0 + .4, .46, .11), .014)
for i in range(7): boite('planche', BO, (1.0 + (i + .5) * 1.1 / 7, .14, 1.12), (1.1 / 7 - .008, .05, 2.25), .006)
boite('poignee', VE, (1.95, .09, 1.05), (.03, .06, .16), .01); boite('vitre', VE, (-1.8, .16, 1.65), (1.3, .02, 1.4))
for x in (-2.41, -1.8, -1.19): boite('m', BO, (x, .13, 1.65), (.07, .06, 1.4), .008)
for z in (.99, 1.65, 2.31): boite('m', BO, (-1.8, .13, z), (1.3, .06, .06), .008)
for s, x in ((-1, -2.45), (1, -1.15)):
    for i in range(5): boite('volet', VO, (x + s * (.10 + .125 * i + .05), -.23, 1.65), (.118, .035, 1.42), .006)
    for z in (1.2, 2.1): boite('traverse', VO, (x + s * .40, -.262, z), (.62, .03, .10), .006)
for i, (h, p) in enumerate(((.30, .42), (.15, .84))): boite('marche', TA, (1.55, -p / 2 - .02, h / 2), (1.7 + .3 * i, p, h), .02)
nappe('muret-g', PI, lambda y, z, d: (3.35 - d, y, z), (-6, 0), (0, .82), .018, HP, .42, .11, sens=1); nappe('muret-b', PI, lambda x, z, d: (x, -6 - d, z), (3.3, 3.9), (0, .82), .018, HP, .42, .11); boite('ame', PI, (3.63, -3, .4), (.5, 5.9, .78))
y = -6.1
while y < .1: l = rn.uniform(.42, .7); boite('chaperon', TA, (3.62 + rn.uniform(-.015, .015), y + l / 2, .87 + rn.uniform(-.006, .006)), (.70, l - .012, .10), .02, rn.uniform(-.012, .012)); y += l
# herbe : brins simples derrière et au pied du muret
B = []; F = []
for i in range(26000): x, yy = rn.uniform(4.0, 13), rn.uniform(-9, 7); a = rn.uniform(0, 6.28); h = rn.uniform(.10, .28); c, s_ = math.cos(a) * .006, math.sin(a) * .006; q = len(B); B += [(x - c, yy - s_, 0), (x + c, yy + s_, 0), (x + rn.normal(0, .05), yy + rn.normal(0, .05), h)]; F.append((q, q + 1, q + 2))
e = bpy.data.meshes.new('brins'); e.from_pydata(B, [], F); e.materials.append(HE); sc.collection.objects.link(bpy.data.objects.new('brins', e))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; T = w.node_tree; i = T.nodes.new('ShaderNodeTexEnvironment'); i.image = bpy.data.images.load(PH + 'kloofendal_43d_clear_puresky_2k.hdr'); c = T.nodes.new('ShaderNodeTexCoord'); p = T.nodes.new('ShaderNodeMapping'); p.inputs['Rotation'].default_value[2] = 2.2; T.links.new(c.outputs['Generated'], p.inputs[0]); T.links.new(p.outputs[0], i.inputs[0]); T.links.new(i.outputs[0], T.nodes['Background'].inputs[0]); T.nodes['Background'].inputs[1].default_value = .55
s = bpy.data.lights.new('soleil', 'SUN'); s.energy = 4.6; s.angle = .009; s.color = (1, .80, .58); o = bpy.data.objects.new('soleil', s); o.rotation_euler = (math.radians(58), 0, math.radians(-52)); sc.collection.objects.link(o)
from mathutils import Vector
for n in A[0]:
    P, R, f, W, H = dict(a=((-4.9, -6.2, 1.55), (.35, 0, 1.55), 34, 1000, 720), b=((-3.9, -3.0, 1.55), (-1.75, 0, 1.62), 44, 580, 500), c=((-1.3, -4.3, 1.5), (1.45, -.5, .55), 38, 580, 500), d=((1.2, -6.6, 1.5), (3.7, -2.4, .55), 34, 580, 500))[n]
    k = bpy.data.cameras.new(n); k.lens = f; o = bpy.data.objects.new(n, k); o.location = P; o.rotation_euler = (Vector(R) - Vector(P)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); sc.camera = o; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, int(A[2]); sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 93; sc.render.filepath = S + n + '.jpg'; bpy.ops.render.render(write_still=True)
