"""Pub / bande-annonce ARZA (17 s, 9:16) — scène Blender / Cycles construite et animée en Python.

Usage : blender -b --python scene.py -- [--still N] [--res 540x960] [--samples 16]
Sans --still : enregistre arza.blend (rendu ensuite par morceaux : render.sh).

Plans (images à 30 i/s), calés sur la voix (voir mix.py) :
  1–75     « Ton cerveau te ment. Tous les jours. » : macro sur le cerveau puis plan d'ensemble, sillons qui s'allument
  76–150   « Biais, illusions, faux souvenirs. » : orbite, les trois mots surgissent autour du cerveau
  151–215  « Sur ARZA, on te montre où il triche. » : le logo ARZA monte devant le cerveau, balayage de lumière
  216–275  « Des vidéos sur la métacognition. » : carrousel 3D des vraies vidéos de la chaîne
  276–350  « Tu veux un sujet ? Demande-le en commentaire. » : bulles de commentaires (demandes)
  351–410  « Objectif : dix mille abonnés. » : compteur 10 000 et anneau qui se remplit
  411–510  « Pirate ton cerveau. Abonne-toi. » : carte de fin, logo, accroche, bouton ABONNE-TOI pressé
"""
import math
import os
import random
import sys

import bpy

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(name, default):
    return ARGS[ARGS.index(name) + 1] if name in ARGS else default


HERE = os.path.dirname(os.path.abspath(__file__))
RES = arg("--res", "540x960")
SAMPLES = int(arg("--samples", "16"))
STILL = arg("--still", None)
RED = (1.0, 0.027, 0.027, 1)
WHITE = (1, 1, 1, 1)
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.frame_start, sc.frame_end = 1, 510
sc.render.fps = 30
w_, h_ = (int(v) for v in RES.split("x"))
sc.render.resolution_x, sc.render.resolution_y = w_, h_
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = SAMPLES
sc.cycles.use_adaptive_sampling = True
sc.cycles.adaptive_threshold = 0.04
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 4
sc.cycles.volume_bounces = 0
sc.cycles.volume_step_rate = 4.0
try:
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
except Exception:
    pass
sc.render.image_settings.file_format = "PNG"
sc.render.use_overwrite = False
sc.render.use_placeholder = True
sc.render.filepath = os.path.join(HERE, "frames", "f_####")


def mat(name, base=(0.02, 0.02, 0.02, 1), rough=0.4, metal=0.0, coat=0.0, emis=None, emis_strength=0.0, sss=0.0, image=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = base
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Subsurface Weight"].default_value = sss
    if emis:
        b.inputs["Emission Color"].default_value = emis
        b.inputs["Emission Strength"].default_value = emis_strength
    if image:
        t = m.node_tree.nodes.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(image)
        m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])
        m.node_tree.links.new(t.outputs["Color"], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = emis_strength
    return m


def emis_input(m):
    return m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]


def kf(target, path, frame, value):
    setattr(target, path, value)
    target.keyframe_insert(path, frame=frame)


def kv(socket, frame, value):
    socket.default_value = value
    socket.keyframe_insert("default_value", frame=frame)


def pop(obj, frame, scale=1.0, dur=8):
    """Apparition au ressort : 0 -> 1,08 -> 1."""
    kf(obj, "scale", frame - 1, (0.001, 0.001, 0.001))
    kf(obj, "scale", frame + int(dur * 0.6), (scale * 1.08,) * 3)
    kf(obj, "scale", frame + dur, (scale,) * 3)


# --------------------------------------------------------------------------- monde, sol, brume
world = bpy.data.worlds.new("monde")
sc.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.0015, 0.0015, 0.002, 1)

bpy.ops.mesh.primitive_plane_add(size=120, location=(20, 0, 0))
bpy.context.object.data.materials.append(mat("sol", base=(0.01, 0.01, 0.012, 1), rough=0.2, coat=0.5))

bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 2.2))
haze = bpy.context.object
haze.scale = (7, 7, 4.4)
hm = bpy.data.materials.new("brume")
hm.use_nodes = True
hn = hm.node_tree
hn.nodes.remove(hn.nodes["Principled BSDF"])
vol = hn.nodes.new("ShaderNodeVolumePrincipled")
vol.inputs["Density"].default_value = 0.016
vol.inputs["Anisotropy"].default_value = 0.4
hn.links.new(vol.outputs[0], hn.nodes["Material Output"].inputs["Volume"])
haze.data.materials.append(hm)
haze.visible_shadow = False

font_path = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
if not os.path.exists(font_path):
    font_path = "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"
FONT = bpy.data.fonts.load(font_path)


def text(body, size, loc, extrude, m, rot=(90, 0, 0)):
    cu = bpy.data.curves.new(body, type="FONT")
    cu.body = body
    cu.font = FONT
    cu.size = size
    cu.extrude = extrude
    cu.bevel_depth = extrude * 0.3
    cu.bevel_resolution = 3
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    o = bpy.data.objects.new(body, cu)
    sc.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = tuple(math.radians(r) for r in rot)
    o.data.materials.append(m)
    return o


def spot(loc, target, energy, size_deg=35, color=(1, 1, 1)):
    bpy.ops.object.light_add(type="SPOT", location=loc)
    s = bpy.context.object
    s.data.energy = energy
    s.data.spot_size = math.radians(size_deg)
    s.data.spot_blend = 0.4
    s.data.shadow_soft_size = 0.25
    s.data.color = color
    c = s.constraints.new("TRACK_TO")
    c.target = empty(f"vise-{len(bpy.data.objects)}", target)
    c.track_axis = "TRACK_NEGATIVE_Z"
    c.up_axis = "UP_Y"
    return s


def area(loc, rot_deg, energy, size, color=(1, 1, 1)):
    bpy.ops.object.light_add(type="AREA", location=loc)
    a = bpy.context.object
    a.data.energy = energy
    a.data.size = size
    a.data.color = color
    a.rotation_euler = tuple(math.radians(r) for r in rot_deg)
    a.visible_glossy = False
    a.visible_camera = False
    return a


def empty(name, loc):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    sc.collection.objects.link(e)
    return e


# =========================================================================== POSTE A : le cerveau (x = 0)
bpy.ops.mesh.primitive_cylinder_add(radius=0.95, depth=0.8, location=(0, 0, 0.4), vertices=96)
bpy.ops.object.shade_smooth()
bpy.context.object.data.materials.append(mat("socle", base=(0.012, 0.012, 0.014, 1), rough=0.28, coat=0.7))
bpy.ops.mesh.primitive_torus_add(major_radius=0.955, minor_radius=0.012, location=(0, 0, 0.8), major_segments=128)
ring_m = mat("anneau", base=(0, 0, 0, 1), emis=RED, emis_strength=0.0)
bpy.context.object.data.materials.append(ring_m)

# Circonvolutions : bandes sinueuses (marbre) + léger relief (nuages)
t_folds = bpy.data.textures.new("plis", type="MARBLE")
t_folds.marble_type = "SOFT"
t_folds.noise_basis_2 = "SIN"
t_folds.turbulence = 7.0
t_folds.noise_scale = 0.32
t_fine = bpy.data.textures.new("grain", type="CLOUDS")
t_fine.noise_scale = 0.12
brain_m = mat("cerveau", base=(0.09, 0.012, 0.016, 1), rough=0.35, coat=0.5, sss=0.2, emis=RED, emis_strength=0.0)
bn = brain_m.node_tree
geo = bn.nodes.new("ShaderNodeNewGeometry")
ramp = bn.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].position = 0.44
ramp.color_ramp.elements[0].color = (1, 1, 1, 1)
ramp.color_ramp.elements[1].position = 0.5
ramp.color_ramp.elements[1].color = (0, 0, 0, 1)
mult = bn.nodes.new("ShaderNodeMath")
mult.operation = "MULTIPLY"
bn.links.new(geo.outputs["Pointiness"], ramp.inputs["Fac"])
bn.links.new(ramp.outputs["Color"], mult.inputs[0])
bn.links.new(mult.outputs[0], bn.nodes["Principled BSDF"].inputs["Emission Strength"])
GLOW = mult.inputs[1]

hemis = []
for side in (-1, 1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6, radius=1, location=(side * 0.31, 0, 1.32))
    o = bpy.context.object
    o.scale = (0.6, 0.88, 0.55)
    bpy.ops.object.shade_smooth()
    for tex, s in ((t_folds, -0.07), (t_fine, 0.015)):
        d = o.modifiers.new(tex.name, "DISPLACE")
        d.texture = tex
        d.strength = s
        d.texture_coords = "LOCAL"
    o.data.materials.append(brain_m)
    hemis.append(o)

dust_m = mat("poussiere", base=(0, 0, 0, 1), emis=(1, 0.85, 0.75, 1), emis_strength=5.0)
for i in range(110):
    x, y, z = random.uniform(-2.4, 2.4), random.uniform(-2.6, 2.2), random.uniform(0.2, 3.3)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=random.uniform(0.004, 0.008), location=(x, y, z))
    p = bpy.context.object
    p.data.materials.append(dust_m)
    p.visible_shadow = False
    kf(p, "location", 1, (x, y, z))
    kf(p, "location", 510, (x + random.uniform(-0.25, 0.25), y + random.uniform(-0.2, 0.2), z + random.uniform(0.05, 0.3)))

spot((0.5, -1.0, 5.8), (0, 0, 1.1), 1500, 32)
for side in (-1, 1):
    area((side * 1.9, 1.8, 2.1), (-110, 0, side * 40), 140, 0.8, (1.0, 0.1, 0.08))
area((0, -4.5, 1.7), (90, 0, 0), 25, 3)

# Les trois mots autour du cerveau
word_m = mat("mot", base=(0.85, 0.85, 0.85, 1), rough=0.3, emis=WHITE, emis_strength=1.2)
word_r = mat("mot-rouge", base=(0.6, 0.02, 0.02, 1), rough=0.25, coat=1, emis=RED, emis_strength=1.4)
words = [("BIAIS", (-0.35, -1.05, 2.42), 78, word_r), ("ILLUSIONS", (0.38, -1.05, 2.12), 90, word_m), ("FAUX SOUVENIRS", (0.0, -1.1, 0.98), 114, word_r)]
for body, loc, fr, m in words:
    o = text(body, 0.2, loc, 0.03, m)
    pop(o, fr)
    kf(o, "scale", 150, (1, 1, 1))
    kf(o, "scale", 156, (0.001, 0.001, 0.001))

# Logo + balayage
logo_m = mat("logo", base=(0.55, 0.015, 0.015, 1), rough=0.16, metal=0.3, coat=1.0, emis=RED, emis_strength=0.0)
logo = text("ARZA", 0.95, (0, -2.2, 0.0), 0.12, logo_m)
sweep = area((-3, -2.9, 0.5), (90, 0, 0), 0.0, 0.15)
sweep.data.shape = "RECTANGLE"
sweep.data.size, sweep.data.size_y = 0.12, 2.2
kf(logo, "location", 152, (0, -2.2, 0.0))
kf(logo, "location", 176, (0, -2.2, 0.98))
kv(emis_input(logo_m), 160, 0.0)
kv(emis_input(logo_m), 185, 0.8)
kf(sweep.data, "energy", 176, 0.0)
kf(sweep.data, "energy", 181, 700.0)
kf(sweep.data, "energy", 206, 700.0)
kf(sweep.data, "energy", 212, 0.0)
kf(sweep, "location", 176, (-3, -2.9, 0.5))
kf(sweep, "location", 212, (3, -2.9, 0.5))

# Fond des postes B, C, D : grand mur sombre avec une lueur rouge douce derrière le sujet (sinon le plan est noir),
# plus des poussières lumineuses comme au poste A.
def backdrop(x, strength=1.0):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(x, 3.6, 2.4), rotation=(math.radians(90), 0, 0))
    p = bpy.context.object
    p.scale = (9, 6, 1)
    m = bpy.data.materials.new(f"fond-{x}")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes["Principled BSDF"])
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sub = nt.nodes.new("ShaderNodeVectorMath")
    sub.operation = "SUBTRACT"
    sub.inputs[1].default_value = (0.5, 0.42, 0)
    mul = nt.nodes.new("ShaderNodeVectorMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = (2.4, 1.9, 1)
    gr = nt.nodes.new("ShaderNodeTexGradient")
    gr.gradient_type = "SPHERICAL"
    rp = nt.nodes.new("ShaderNodeValToRGB")
    rp.color_ramp.interpolation = "EASE"
    rp.color_ramp.elements[0].color = (0, 0, 0, 1)
    rp.color_ramp.elements[1].color = (0.5, 0.018, 0.02, 1)
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = strength
    nt.links.new(tc.outputs["Generated"], sub.inputs[0])
    nt.links.new(sub.outputs[0], mul.inputs[0])
    nt.links.new(mul.outputs[0], gr.inputs["Vector"])
    nt.links.new(gr.outputs["Fac"], rp.inputs["Fac"])
    nt.links.new(rp.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
    p.data.materials.append(m)
    p.visible_shadow = False
    for i in range(45):
        px, py, pz = x + random.uniform(-1.8, 1.8), random.uniform(-2.6, 1.5), random.uniform(0.2, 3.0)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=random.uniform(0.004, 0.008), location=(px, py, pz))
        d = bpy.context.object
        d.data.materials.append(dust_m)
        d.visible_shadow = False
        kf(d, "location", 1, (px, py, pz))
        kf(d, "location", 510, (px + random.uniform(-0.25, 0.25), py + random.uniform(-0.2, 0.2), pz + random.uniform(0.05, 0.3)))


# =========================================================================== POSTE B : carrousel des vidéos (x = 10)
B = (10, 0, 0)
backdrop(B[0], 0.55)
spot((B[0], -2.5, 6), (B[0], 0, 1.4), 1200, 45)
area((B[0], 3, 2), (-100, 0, 0), 120, 3, (1, 0.1, 0.08))
cards = []
thumbs = ["mandela", "dunning", "action", "bouton", "illusion", "malediction"]
NCARD, RC, CW, CH = 10, 1.45, 0.71, 0.95
rim_m = mat("liseré", base=(0, 0, 0, 1), emis=RED, emis_strength=2.5)
back_m = mat("dos-carte", base=(0.01, 0.01, 0.01, 1), rough=0.2, coat=1)
for k in range(NCARD):
    name = thumbs[k % len(thumbs)]
    img = os.path.join(HERE, "textures", f"c_{name}.jpg")
    cm = bpy.data.materials.get(f"vignette-{name}") or mat(f"vignette-{name}", rough=0.35, coat=0.6, image=img, emis_strength=2.2)
    bpy.ops.mesh.primitive_plane_add(size=1)
    c = bpy.context.object
    c.scale = (CW, CH, 1)
    c.data.materials.append(cm)
    cards.append(c)
    # liseré rouge lumineux (2 cm) puis dos noir, derrière la vignette
    for depth, grow, m_ in ((-0.014, 0.03, rim_m), (-0.032, 0.0, back_m)):
        bpy.ops.mesh.primitive_cube_add(size=1)
        fr_ = bpy.context.object
        fr_.scale = (1 + grow / CW, 1 + grow / CH, 0.012)
        fr_.parent = c
        fr_.location = (0, 0, depth)
        fr_.data.materials.append(m_)
pivot = empty("carrousel", (B[0], 0.3, 1.4))
for k, c in enumerate(cards):
    a = k / NCARD * math.tau
    c.parent = pivot
    c.location = (math.sin(a) * RC, -math.cos(a) * RC, 0)
    c.rotation_euler = (math.radians(90), 0, a)
kf(pivot, "rotation_euler", 216, (0, 0, math.radians(-27)))
kf(pivot, "rotation_euler", 276, (0, 0, math.radians(27)))
meta = text("MÉTACOGNITION", 0.11, (B[0], -1.4, 2.2), 0.02, word_r)
pop(meta, 222)

# =========================================================================== POSTE C : les demandes en commentaire (x = 20)
C = (20, 0, 0)
backdrop(C[0], 0.55)
spot((C[0], -2.5, 6), (C[0], 0, 1.4), 1100, 45)
area((C[0] + 2, 2.5, 2), (-100, 0, 40), 110, 2, (1, 0.1, 0.08))
bubble_m = mat("bulle", base=(0.92, 0.92, 0.94, 1), rough=0.35, coat=0.5, emis=WHITE, emis_strength=0.25)
bubble_r = mat("bulle-rouge", base=(0.6, 0.02, 0.02, 1), rough=0.25, coat=1, emis=RED, emis_strength=1.2)
txt_dark = mat("texte-bulle", base=(0.02, 0.02, 0.02, 1), rough=0.5)


def bubble(loc, w, h, body, size, fr, bm=None, tm=None):
    bm, tm = bm or bubble_m, tm or txt_dark
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    b = bpy.context.object
    b.scale = (w, 0.08, h)
    bv = b.modifiers.new("arrondi", "BEVEL")
    bv.width = min(w, h) * 0.45
    bv.segments = 8
    b.data.materials.append(bm)
    bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=0.12, depth=0.08, location=(loc[0] - w * 0.3, loc[1], loc[2] - h * 0.55), rotation=(math.radians(90), 0, math.radians(180)))
    tail = bpy.context.object
    tail.data.materials.append(bm)
    t = text(body, size, (loc[0], loc[1] - 0.05, loc[2]), 0.01, tm)
    for o in (b, tail, t):
        s0 = tuple(o.scale)
        kf(o, "scale", fr - 1, (0.001, 0.001, 0.001))
        kf(o, "scale", fr + 5, tuple(v * 1.08 for v in s0))
        kf(o, "scale", fr + 8, s0)


bubble((C[0], 0, 2.05), 1.6, 0.45, "TU VEUX UN SUJET ?", 0.15, 280, bubble_r, word_m)
for k, (body, loc) in enumerate([("LE STRESS ?", (C[0] - 0.45, 0.1, 1.35)), ("LA PROCRASTINATION ?", (C[0] + 0.1, 0.15, 0.85)), ("LES RÊVES ?", (C[0] - 0.35, 0.2, 0.38))]):
    bubble(loc, 0.3 + 0.052 * len(body), 0.3, body, 0.095, 300 + 12 * k)

# =========================================================================== POSTE D : objectif 10 000 (x = 30)
D = (30, 0, 0)
backdrop(D[0], 0.35)
spot((D[0], -2.5, 6), (D[0], 0, 1.4), 1000, 45)
area((D[0], 2.5, 2.4), (-100, 0, 0), 150, 3, (1, 0.1, 0.08))
goal = text("10 000", 0.62, (D[0], -0.3, 1.55), 0.1, logo_m)
pop(goal, 360, dur=10)
abo = text("ABONNÉS", 0.2, (D[0], -0.3, 1.05), 0.02, word_m)
pop(abo, 366)
obj_t = text("OBJECTIF", 0.16, (D[0], -0.3, 2.1), 0.02, word_m)
pop(obj_t, 354)
# Anneau qui se remplit autour du compteur
bpy.ops.curve.primitive_bezier_circle_add(radius=1.25, location=(D[0], 0, 1.5), rotation=(math.radians(90), 0, 0))
arc = bpy.context.object
arc.data.bevel_depth = 0.035
arc.data.bevel_resolution = 4
arc_m = mat("arc", base=(0, 0, 0, 1), emis=RED, emis_strength=3.5)
arc.data.materials.append(arc_m)
kf(arc.data, "bevel_factor_end", 356, 0.0)
kf(arc.data, "bevel_factor_end", 405, 1.0)

# =========================================================================== carte de fin (poste A) : accroche + bouton
tag = text("PIRATE TON CERVEAU", 0.19, (0, -2.25, 0.47), 0.02, word_m)
kf(tag, "scale", 1, (0.001, 0.001, 0.001))
kf(tag, "scale", 412, (0.001, 0.001, 0.001))
kf(tag, "scale", 424, (1.06, 1.06, 1.06))
kf(tag, "scale", 430, (1, 1, 1))
btn_m = mat("bouton", base=(0.75, 0.02, 0.02, 1), rough=0.2, coat=1, emis=RED, emis_strength=0.8)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -2.3, 0.17))
btn = bpy.context.object
btn.scale = (1.3, 0.12, 0.3)
bb = btn.modifiers.new("arrondi", "BEVEL")
bb.width = 0.13
bb.segments = 8
btn.data.materials.append(btn_m)
btn_txt = text("ABONNE-TOI", 0.14, (0, -2.37, 0.17), 0.01, word_m)
for o in (btn, btn_txt):
    s0 = tuple(o.scale)
    kf(o, "scale", 434, (0.001, 0.001, 0.001))
    kf(o, "scale", 442, tuple(v * 1.06 for v in s0))
    kf(o, "scale", 446, s0)
    kf(o, "scale", 456, s0)
    kf(o, "scale", 460, tuple(v * 0.9 for v in s0))  # pressé
    kf(o, "scale", 466, s0)
kv(emis_input(btn_m), 456, 0.8)
kv(emis_input(btn_m), 460, 3.0)
kv(emis_input(btn_m), 470, 1.0)

# Sillons du cerveau, anneau du socle
kv(GLOW, 1, 2.2)
kv(GLOW, 110, 5.0)
kv(emis_input(ring_m), 40, 0.0)
kv(emis_input(ring_m), 70, 6.0)

# =========================================================================== caméras (une par plan, marqueurs)


def camera(name, lens, fstop, focus):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_width = 36
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = fstop
    cd.dof.focus_object = focus
    o = bpy.data.objects.new(name, cd)
    sc.collection.objects.link(o)
    c = o.constraints.new("TRACK_TO")
    c.target = focus
    c.track_axis = "TRACK_NEGATIVE_Z"
    c.up_axis = "UP_Y"
    return o


cams = []
# 1 : macro qui glisse puis recule pour montrer le cerveau sur son socle
f1 = empty("vise1", (0.2, -0.3, 1.62))
c1 = camera("plan1", 50, 2.8, f1)
kf(c1, "location", 1, (-0.75, -2.9, 2.3))
kf(c1, "location", 40, (0.45, -2.55, 2.15))
kf(c1, "location", 75, (0.5, -3.8, 2.1))
kf(f1, "location", 1, (-0.1, -0.7, 1.55))
kf(f1, "location", 40, (0.15, -0.7, 1.5))
kf(f1, "location", 75, (0.0, 0, 1.35))
cams.append((1, c1))
# 2 : orbite, les mots surgissent
f2 = empty("vise2", (0, -0.3, 1.5))
c2 = camera("plan2", 38, 4.0, f2)
for fr, az in [(76, -0.35), (150, 0.25)]:
    kf(c2, "location", fr, (math.sin(az) * 4.4, -math.cos(az) * 4.4, 1.95))
cams.append((76, c2))
# 3 : le logo
f3 = empty("vise3", (0, -2.2, 0.95))
c3 = camera("plan3", 40, 3.2, f3)
kf(c3, "location", 151, (0.3, -6.9, 1.35))
kf(c3, "location", 215, (0.05, -6.3, 1.25))
cams.append((151, c3))
# 4 : carrousel
f4 = empty("vise4", (B[0], -1.15, 1.6))
c4 = camera("plan4", 28, 5.6, f4)
kf(c4, "location", 216, (B[0] - 0.3, -3.25, 1.3))
kf(c4, "location", 275, (B[0] + 0.15, -3.0, 1.4))
cams.append((216, c4))
# 5 : bulles
f5 = empty("vise5", (C[0], 0, 1.3))
c5 = camera("plan5", 40, 4.0, f5)
kf(c5, "location", 276, (C[0] + 0.3, -5.6, 1.5))
kf(c5, "location", 350, (C[0], -5.0, 1.4))
cams.append((276, c5))
# 6 : objectif
f6 = empty("vise6", (D[0], 0, 1.5))
c6 = camera("plan6", 40, 4.0, f6)
kf(c6, "location", 351, (D[0] - 0.5, -6.0, 1.3))
kf(c6, "location", 410, (D[0], -5.2, 1.45))
cams.append((351, c6))
# 7 : carte de fin
f7 = empty("vise7", (0, -2.2, 0.65))
c7 = camera("plan7", 40, 3.2, f7)
kf(c7, "location", 411, (0, -7.6, 1.0))
kf(c7, "location", 510, (0, -7.0, 0.95))
cams.append((411, c7))
for fr, cam in cams:
    m = sc.timeline_markers.new(cam.name, frame=fr)
    m.camera = cam
sc.camera = c1

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "arza.blend"))
if STILL:
    for fr in STILL.split(","):
        sc.frame_set(int(fr))
        sc.render.filepath = os.path.join(HERE, "out", f"still_{int(fr):04d}.png")
        bpy.ops.render.render(write_still=True)
print("OK")
