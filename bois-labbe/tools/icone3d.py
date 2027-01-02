# Torii réaliste de l'icône. blender -b --factory-startup -P tools/icone3d.py -- <sortie.png> <taille> <échantillons> <recul>
import bpy, math, sys, os
from mathutils import Vector
out, N, spp, recul = sys.argv[sys.argv.index('--') + 1:][:4]; N, spp, recul = int(N), int(spp), float(recul)
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; T = R + 'raw/decor/tex/'
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
def mat(nom):
    m = bpy.data.materials.new(nom); m.use_nodes = True; n = m.node_tree; return m, n.nodes, n.links, n.nodes['Principled BSDF']
def img(n, l, f, ech, rot=(0, 0, 0), couleur=True, coord='Object'):
    c = n.new('ShaderNodeTexCoord'); p = n.new('ShaderNodeMapping'); p.inputs['Scale'].default_value = (ech,) * 3; p.inputs['Rotation'].default_value = rot
    t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f, check_existing=True); t.projection = 'BOX'; t.projection_blend = .3
    if not couleur: t.image.colorspace_settings.name = 'Non-Color'
    l.new(c.outputs[coord], p.inputs[0]); l.new(p.outputs[0], t.inputs[0]); return t
def rampe(n, l, src, pts):
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(pts): e.new(.5)
    for k, (p, c) in zip(e, pts): k.position = p; k.color = (*c, 1)
    l.new(src, r.inputs[0]); return r
def bosse(n, l, b, src, force, dist):
    k = n.new('ShaderNodeBump'); k.inputs['Strength'].default_value = force; k.inputs['Distance'].default_value = dist; l.new(src, k.inputs['Height']); l.new(k.outputs[0], b.inputs['Normal']); return k
def laque(nom, rot, ech=.55, clair=1.):
    m, n, l, b = mat(nom); t = img(n, l, T + 'distressed_painted_planks_diff.jpg', ech, rot); g = img(n, l, T + 'fine_grained_wood_diff.jpg', ech * 1.6, rot); r = img(n, l, T + 'distressed_painted_planks_rough.jpg', ech, rot, False)
    bw = n.new('ShaderNodeRGBToBW'); l.new(g.outputs[0], bw.inputs[0]); q = n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = 2.3; q.inputs['Detail'].default_value = 9; q.inputs['Roughness'].default_value = .68; c = n.new('ShaderNodeTexCoord'); l.new(c.outputs['Object'], q.inputs['Vector'])
    s = n.new('ShaderNodeMath'); s.operation = 'MULTIPLY_ADD'; s.inputs[1].default_value = .55; l.new(bw.outputs[0], s.inputs[0]); l.new(q.outputs[0], s.inputs[2]) # usure : grain du bois + grandes taches
    rouge = rampe(n, l, s.outputs[0], [(.38, (.09 * clair, .009, .007)), (.55, (.36 * clair, .022, .013)), (.80, (.58 * clair, .050, .026))]); bois = rampe(n, l, bw.outputs[0], [(.1, (.035, .022, .018)), (.7, (.16, .10, .075))])
    u = rampe(n, l, s.outputs[0], [(.415, (1, 1, 1)), (.445, (0, 0, 0))]); x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; l.new(u.outputs[0], x.inputs[0]); l.new(rouge.outputs[0], x.inputs[6]); l.new(bois.outputs[0], x.inputs[7]); l.new(x.outputs[2], b.inputs['Base Color'])
    rr = n.new('ShaderNodeMapRange'); rr.inputs[3].default_value = .26; rr.inputs[4].default_value = .62; l.new(r.outputs[0], rr.inputs[0]); l.new(rr.outputs[0], b.inputs['Roughness']); b.inputs['Coat Weight'].default_value = .25; b.inputs['Coat Roughness'].default_value = .25
    bosse(n, l, b, s.outputs[0], .55, .03); return m
def simple(nom, f, ech, teinte, rug, force=.6):
    m, n, l, b = mat(nom); t = img(n, l, T + f + '_diff.jpg', ech); x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; l.new(t.outputs[0], x.inputs[6]); x.inputs[7].default_value = (*teinte, 1); l.new(x.outputs[2], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rug; bw = n.new('ShaderNodeRGBToBW'); l.new(t.outputs[0], bw.inputs[0]); bosse(n, l, b, bw.outputs[0], force, .05); return m
V = math.pi / 2; rouge_v = laque('laque_v', (0, 0, 0)); rouge_h = laque('laque_h', (0, V, 0)); noir = simple('noir', 'black_painted_planks', .7, (.35, .32, .36), .38); pierre = simple('pierre', 'rock_pitted_mossy', .6, (.42, .38, .42), .55, .9); toit = simple('toit', 'rusty_metal_02', .9, (.16, .13, .17), .34, .5)
or_, no, lo, bo = mat('or'); bo.inputs['Base Color'].default_value = (.95, .55, .14, 1); bo.inputs['Metallic'].default_value = 1; bo.inputs['Roughness'].default_value = .32
def fini(o, m, biseau=.02):
    o.data.materials.clear(); o.data.materials.append(m)
    if biseau: b = o.modifiers.new('b', 'BEVEL'); b.width = biseau; b.segments = 3; b.limit_method = 'ANGLE'; b.angle_limit = .6
    for p in o.data.polygons: p.use_smooth = True
    return o
def boite(x, y, z, l, p, h, m, b=.02): bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z)); o = bpy.context.object; o.scale = (l, p, h); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return fini(o, m, b)
def tronc(a, b, ra, rb, m, biseau=.02):
    a, b = Vector(a), Vector(b); d = b - a; bpy.ops.mesh.primitive_cone_add(vertices=72, radius1=ra, radius2=rb, depth=d.length, location=(a + b) / 2); o = bpy.context.object; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return fini(o, m, biseau)
def poutre(demi, z0, courbe, prof, m, bouts=0, seg=64): # section (y, z) balayée le long d'une courbe qui se relève aux bouts
    v, f = [], []; k = len(prof)
    for i in range(seg + 1):
        t = i / seg * 2 - 1; z = z0 + courbe * abs(t) ** 2.4
        for (y, h) in prof: v.append((t * (demi + bouts * (h - prof[0][1])), y, z + h))
    for i in range(seg):
        for j in range(k): a = i * k + j; b = i * k + (j + 1) % k; f.append((a, b, b + k, a + k))
    f += [tuple(range(k - 1, -1, -1)), tuple(seg * k + j for j in range(k))]; me = bpy.data.meshes.new('p'); me.from_pydata(v, [], f); me.validate(); o = bpy.data.objects.new('p', me); S.collection.objects.link(o)
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); return fini(o, m, .018)
for s in (-1, 1):
    tronc((s * 1.98, 0, .22), (s * 1.74, 0, 4.42), .27, .225, rouge_v); tronc((s * 1.985, 0, .20), (s * 1.945, 0, .86), .292, .285, noir); tronc((s * 1.99, 0, -.1), (s * 1.99, 0, .24), .50, .43, pierre, .05)
    tronc((s * 1.945, 0, .84), (s * 1.943, 0, .89), .297, .297, or_, .008); boite(s * 2.17, 0, 3.66, .10, .30, .10, noir, .012); boite(s * 1.45, 0, 3.66, .10, .30, .10, noir, .012)
poutre(2.72, 3.24, 0, [(-.12, 0), (.12, 0), (.12, .37), (-.12, .37)], rouge_h); poutre(2.70, 4.40, .30, [(-.20, 0), (.20, 0), (.20, .30), (-.20, .30)], rouge_h, .25); poutre(2.92, 4.70, .36, [(-.27, 0), (.27, 0), (.30, .20), (-.30, .20)], rouge_h, .5); poutre(3.10, 4.90, .40, [(-.36, 0), (.36, 0), (.36, .07), (0, .27), (-.36, .07)], toit, .4)
boite(0, 0, 4.02, .26, .20, .84, rouge_v); boite(0, -.17, 4.05, .50, .06, .70, noir, .012)
for x, z, l, h in ((0, 4.40, .56, .05), (0, 3.70, .56, .05), (-.26, 4.05, .05, .74), (.26, 4.05, .05, .74)): boite(x, -.19, z, l, .06, h, or_, .012)
# sol : dalles mouillées
m, n, l, b = mat('sol'); t = img(n, l, T + 'castle_wall_slates_diff.jpg', .30); ro = img(n, l, T + 'castle_wall_slates_rough.jpg', .30, couleur=False); bw = n.new('ShaderNodeRGBToBW'); l.new(t.outputs[0], bw.inputs[0]); q = n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = .55; q.inputs['Detail'].default_value = 4; c = n.new('ShaderNodeTexCoord'); l.new(c.outputs['Object'], q.inputs['Vector'])
eau = rampe(n, l, q.outputs[0], [(.44, (.5, .5, .5)), (.56, (.05, .05, .05))]); x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; l.new(t.outputs[0], x.inputs[6]); x.inputs[7].default_value = (.16, .13, .17, 1); l.new(x.outputs[2], b.inputs['Base Color']); l.new(eau.outputs[0], b.inputs['Roughness']); k = bosse(n, l, b, bw.outputs[0], .5, .05); l.new(eau.outputs[0], k.inputs['Strength']); b.inputs['Specular IOR Level'].default_value = .7
bpy.ops.mesh.primitive_plane_add(size=160, location=(0, 40, 0)); bpy.context.object.data.materials.append(m)
# lune, brume, collines
def carte(nom, x, y, z, l, h, monte):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(x, y, z), rotation=(V, 0, 0)); o = bpy.context.object; o.scale = (l, h, 1); m = bpy.data.materials.new(nom); m.use_nodes = True; nn, ll = m.node_tree.nodes, m.node_tree.links; nn.clear(); monte(nn, ll, nn.new('ShaderNodeOutputMaterial')); o.data.materials.append(m); o.visible_shadow = False; return o
def lune(n, l, so):
    c = n.new('ShaderNodeTexCoord'); t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(R + 'public/assets/tex/ambiance-lune.webp'); l.new(c.outputs['UV'], t.inputs[0]); bw = n.new('ShaderNodeRGBToBW'); l.new(t.outputs[0], bw.inputs[0])
    r = rampe(n, l, bw.outputs[0], [(.10, (.10, .003, .003)), (.42, (.52, .014, .007)), (.88, (1., .085, .030))]); g = n.new('ShaderNodeVectorMath'); g.operation = 'DISTANCE'; g.inputs[1].default_value = (.5, .5, 0); l.new(c.outputs['UV'], g.inputs[0]); bord = rampe(n, l, g.outputs['Value'], [(.30, (1, 1, 1)), (.49, (.42, .30, .28))]); a = rampe(n, l, g.outputs['Value'], [(.490, (1, 1, 1)), (.496, (0, 0, 0))])
    x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; l.new(r.outputs[0], x.inputs[6]); l.new(bord.outputs[0], x.inputs[7]); e = n.new('ShaderNodeEmission'); e.inputs[1].default_value = 1.55; l.new(x.outputs[2], e.inputs[0]); tr = n.new('ShaderNodeBsdfTransparent'); mx = n.new('ShaderNodeMixShader'); l.new(a.outputs[0], mx.inputs[0]); l.new(tr.outputs[0], mx.inputs[1]); l.new(e.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], so.inputs[0])
D = 60; carte('lune', 0, D, 8.1, 14.6, 14.6, lune)
def brume(couleur, force, graine, haut):
    def f(n, l, so):
        c = n.new('ShaderNodeTexCoord'); sp = n.new('ShaderNodeSeparateXYZ'); l.new(c.outputs['UV'], sp.inputs[0]); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (5, 1.4, 1); mp.inputs['Location'].default_value = (graine, graine * .7, 0); l.new(c.outputs['UV'], mp.inputs[0]); q = n.new('ShaderNodeTexNoise'); q.inputs['Detail'].default_value = 6; q.inputs['Roughness'].default_value = .55; l.new(mp.outputs[0], q.inputs['Vector']); d = rampe(n, l, sp.outputs[1], [(0., (1, 1, 1)), (haut, (.35, .35, .35)), (1., (0, 0, 0))]); r = rampe(n, l, q.outputs[0], [(.32, (0, 0, 0)), (.72, (1, 1, 1))])
        x = n.new('ShaderNodeMath'); x.operation = 'MULTIPLY'; l.new(d.outputs[0], x.inputs[0]); l.new(r.outputs[0], x.inputs[1]); y = n.new('ShaderNodeMath'); y.operation = 'MULTIPLY'; y.inputs[1].default_value = force; l.new(x.outputs[0], y.inputs[0]); e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = (*couleur, 1); tr = n.new('ShaderNodeBsdfTransparent'); mx = n.new('ShaderNodeMixShader'); l.new(y.outputs[0], mx.inputs[0]); l.new(tr.outputs[0], mx.inputs[1]); l.new(e.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], so.inputs[0])
    return f
carte('b1', 0, 44, 2.6, 90, 6.4, brume((.30, .045, .055), .85, 1.3, .45)); carte('b2', 0, 14, 1.0, 44, 2.6, brume((.17, .035, .055), .60, 4.1, .4)); carte('b3', 0, 2.2, .45, 26, 1.1, brume((.12, .035, .06), .42, 7.7, .4))
import random; random.seed(5); v, f = [], []; W = 400
for i in range(W + 1): x = (i / W - .5) * 110; h = 1.3 + .7 * math.sin(i * .033 + 1) + .35 * math.sin(i * .093) + random.random() * .22 + abs(x) * .06; v += [(x, 52, -1), (x, 52, h)]
for i in range(W): f.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
me = bpy.data.meshes.new('c'); me.from_pydata(v, [], f); o = bpy.data.objects.new('c', me); S.collection.objects.link(o); mc, nc, lc, bc = mat('col'); bc.inputs['Base Color'].default_value = (.004, .003, .008, 1); bc.inputs['Roughness'].default_value = 1; me.materials.append(mc)
# ciel
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; bg = n['Background']; c = n.new('ShaderNodeTexCoord'); sp = n.new('ShaderNodeSeparateXYZ'); l.new(c.outputs['Generated'], sp.inputs[0]); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (3.2, 3.2, 8.5); l.new(c.outputs['Generated'], mp.inputs[0]); q = n.new('ShaderNodeTexNoise'); q.inputs['Detail'].default_value = 9; q.inputs['Roughness'].default_value = .6; l.new(mp.outputs[0], q.inputs['Vector'])
r = rampe(n, l, sp.outputs[2], [(0., (.150, .016, .020)), (.14, (.075, .010, .028)), (.34, (.016, .009, .040))]); nu = rampe(n, l, q.outputs[0], [(.36, (.35, .38, .45)), (.68, (2.3, 1.8, 1.6))]); x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; l.new(r.outputs[0], x.inputs[6]); l.new(nu.outputs[0], x.inputs[7]); l.new(x.outputs[2], bg.inputs[0])
def lampe(p, vers, taille, puiss, coul):
    d = bpy.data.lights.new('l', 'AREA'); d.size = taille; d.energy = puiss; d.color = coul; o = bpy.data.objects.new('l', d); o.location = p; o.rotation_euler = (Vector(vers) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o); o.visible_camera = False; o.visible_glossy = False; return o
lampe((-7.5, -3.6, 3.0), (0, 0, 2.8), 1.1, 900, (1., .66, .42)); lampe((7, -5, 6.5), (0, 0, 3), 3, 230, (.50, .52, 1.)); lampe((-3.6, 6, 5.5), (-.5, 0, 3.4), 2, 1700, (1., .17, .07)); lampe((3.6, 6, 5.5), (.5, 0, 3.4), 2, 1700, (1., .17, .07))
cam = bpy.data.cameras.new('c'); cam.lens = 52; cam.sensor_width = 36 * recul; o = bpy.data.objects.new('c', cam); o.location = (0, -10.6, 1.25); o.rotation_euler = (V + math.radians(5.2), 0, 0); S.collection.objects.link(o); S.camera = o
S.render.engine = 'CYCLES'; cy = S.cycles; cy.device = 'CPU'; cy.samples = spp; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 6; cy.sample_clamp_indirect = 6; cy.transparent_max_bounces = 12; S.render.resolution_x = S.render.resolution_y = N; S.view_settings.view_transform = 'Khronos PBR Neutral'; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_depth = '16'; S.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True)
