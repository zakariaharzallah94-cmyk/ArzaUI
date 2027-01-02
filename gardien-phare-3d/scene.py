"""Le gardien du phare (Blender, Cycles CPU) : décors, personnages et 35 plans, rendus en images fixes + profondeur.

  blender -b --factory-startup -P scene.py -- --shots 1-35 --scale 0.25 --samples 16 --out renders/test
Options : --scale (1 = 1242×2208), --samples, --out, --nodepth (pas de carte de profondeur), --only-photo.
Chaque plan donne P##.png (image) et D##.png (profondeur inverse, 16 bits) pour la parallaxe du montage.
"""
import json
import math
import os
import random
import sys
import time

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
bpy.ops.wm.read_factory_settings(use_empty=True)
import lib3d as L  # noqa: E402

ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default):
    if name in ARGV:
        return ARGV[ARGV.index(name) + 1]
    return default


def parse_shots(s):
    out = []
    for part in s.split(','):
        if '-' in part:
            a, b = part.split('-')
            out += list(range(int(a), int(b) + 1))
        elif part:
            out.append(int(part))
    return out


SHOTS = parse_shots(arg('--shots', '1-35'))
SCALE = float(arg('--scale', '0.25'))
SAMPLES = int(arg('--samples', '16'))
OUT = os.path.join(HERE, arg('--out', 'renders/test'))
DEPTH = '--nodepth' not in ARGV
os.makedirs(OUT, exist_ok=True)
random.seed(1950)

sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = SAMPLES
sc.cycles.use_adaptive_sampling = True
sc.cycles.adaptive_threshold = 0.03
sc.cycles.use_denoising = True
sc.cycles.denoiser = 'OPENIMAGEDENOISE'
sc.cycles.max_bounces = 6
sc.cycles.diffuse_bounces = 3
sc.cycles.glossy_bounces = 3
sc.cycles.transmission_bounces = 6
sc.cycles.volume_bounces = 1
sc.cycles.transparent_max_bounces = 8
sc.cycles.caustics_reflective = False
sc.cycles.caustics_refractive = False
sc.cycles.blur_glossy = 1.0
sc.cycles.volume_step_rate = 4.0
sc.cycles.volume_max_steps = 256
sc.render.resolution_x = int(1242 * SCALE)
sc.render.resolution_y = int(2208 * SCALE)
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'
sc.render.film_transparent = False
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'

COL = {n: L.coll(n) for n in ('ext', 'village', 'lantern', 'stairs', 'clock', 'photoset', 'props', 'persos', 'fx')}
LF = 19.65  # plancher de la salle de la lanterne

# ------------------------------------------------------------------------------------------------ matières
M = {
    'plaster': L.principled('platre', (0.80, 0.78, 0.72), rough=0.8, bump='plaster', bump_strength=0.18),
    'tower': L.banded('tour', (0.82, 0.80, 0.74), (0.46, 0.06, 0.05), [(5.5, 7.5), (10.5, 12.5)]),
    'rock': L.principled('roche', (0.24, 0.22, 0.20), rough=0.85, bump='rock', bump_strength=0.9),
    'stone': L.principled('pierre', (0.42, 0.40, 0.37), rough=0.85, bump='stone', bump_strength=0.6),
    'metal': L.principled('metal_vert', (0.04, 0.07, 0.06), rough=0.38, metal=0.6),
    'brass': L.principled('laiton', (0.78, 0.52, 0.22), rough=0.28, metal=1.0),
    'glass': L.principled('vitre', (0.9, 0.95, 1.0), rough=0.02, transmission=1.0, thin=True, ior=1.45),
    'wood': L.principled('bois', (0.32, 0.20, 0.11), rough=0.7, bump='wood', bump_strength=0.25),
    'roof': L.principled('tuiles', (0.45, 0.15, 0.09), rough=0.75, bump='stone', bump_strength=0.4),
    'shutter': L.principled('volets', (0.12, 0.30, 0.48), rough=0.6, bump='wood', bump_strength=0.15),
    'window_dark': L.principled('fenetre', (0.02, 0.03, 0.04), rough=0.1, coat=0.8),
    'window_lit': L.emission('fenetre_allumee', (1.0, 0.68, 0.32), 3.0),
    'sand': L.principled('sable', (0.50, 0.42, 0.30), rough=0.95, bump='noise', bump_strength=0.2),
    'grass': L.principled('herbe', (0.20, 0.25, 0.11), rough=0.95, bump='plaster', bump_strength=0.5),
    'hull_w': L.principled('coque_blanche', (0.75, 0.73, 0.68), rough=0.5, bump='wood', bump_strength=0.1),
    'hull_r': L.principled('coque_rouge', (0.45, 0.06, 0.05), rough=0.5, bump='wood', bump_strength=0.1),
    'hull_b': L.principled('coque_bleue', (0.08, 0.22, 0.38), rough=0.5, bump='wood', bump_strength=0.1),
    'hull_g': L.principled('coque_verte', (0.10, 0.28, 0.20), rough=0.5, bump='wood', bump_strength=0.1),
    'rope': L.principled('corde', (0.55, 0.45, 0.30), rough=0.9, bump='cloth', bump_strength=0.4),
    'paper': L.principled('papier', (0.85, 0.82, 0.74), rough=0.9),
    'cloth': L.principled('chiffon', (0.75, 0.70, 0.60), rough=0.95, bump='cloth', bump_strength=0.3),
    'flame': L.emission('flamme', (1.0, 0.62, 0.22), 40.0),
    'tea': L.principled('the', (0.18, 0.07, 0.02), rough=0.05, coat=1.0),
    'cup': L.principled('tasse', (0.88, 0.85, 0.78), rough=0.25, coat=0.6),
    'match': L.principled('allumette', (0.75, 0.62, 0.40), rough=0.8),
    'matchhead': L.principled('tete_allumette', (0.45, 0.05, 0.04), rough=0.6),
    'lace': L.principled('dentelle', (0.92, 0.90, 0.84), rough=0.9, transmission=0.3, thin=True),
    'foam': L.principled('ecume', (0.85, 0.88, 0.9), rough=0.6, sss=0.3),
}


def water_material(name='eau'):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.010, 0.032, 0.042, 1)
    b.inputs['Roughness'].default_value = 0.07
    b.inputs['IOR'].default_value = 1.33
    attr = nt.nodes.new('ShaderNodeAttribute')
    attr.attribute_name = 'foam'
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.7
    ramp.color_ramp.elements[1].position = 1.0
    nt.links.new(attr.outputs['Fac'], ramp.inputs['Fac'])
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs[6].default_value = (0.010, 0.032, 0.042, 1)
    mix.inputs[7].default_value = (0.75, 0.8, 0.82, 1)
    nt.links.new(ramp.outputs['Color'], mix.inputs['Factor'])
    nt.links.new(mix.outputs[2], b.inputs['Base Color'])
    rough = nt.nodes.new('ShaderNodeMapRange')
    rough.inputs['To Min'].default_value = 0.07
    rough.inputs['To Max'].default_value = 0.6
    nt.links.new(ramp.outputs['Color'], rough.inputs['Value'])
    nt.links.new(rough.outputs['Result'], b.inputs['Roughness'])
    return m


M['water'] = water_material()


def shadow_transparent(mat):
    nt = mat.node_tree
    out = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
    src = out.inputs['Surface'].links[0].from_socket
    lp = nt.nodes.new('ShaderNodeLightPath')
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Shadow Ray'], mix.inputs['Fac'])
    nt.links.new(src, mix.inputs[1])
    nt.links.new(tr.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])


for _m in ('glass', 'lace'):
    shadow_transparent(M[_m])
M['lace'].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0.3

# lentille de Fresnel : anneaux lumineux (force réglée par plan)
LENS = bpy.data.materials.new('lentille')
LENS.use_nodes = True
_nt = LENS.node_tree
for n in list(_nt.nodes):
    _nt.nodes.remove(n)
_out = _nt.nodes.new('ShaderNodeOutputMaterial')
_glass = _nt.nodes.new('ShaderNodeBsdfGlass')
_glass.inputs['Color'].default_value = (1.0, 0.92, 0.8, 1)
_glass.inputs['Roughness'].default_value = 0.05
_em = _nt.nodes.new('ShaderNodeEmission')
_em.inputs['Color'].default_value = (1.0, 0.80, 0.50, 1)
_wave = _nt.nodes.new('ShaderNodeTexWave')
_wave.bands_direction = 'Z'
_wave.inputs['Scale'].default_value = 9
_tc = _nt.nodes.new('ShaderNodeTexCoord')
_nt.links.new(_tc.outputs['Object'], _wave.inputs['Vector'])
_mul = _nt.nodes.new('ShaderNodeMath')
_mul.operation = 'MULTIPLY'
_mul.inputs[1].default_value = 10.0
_nt.links.new(_wave.outputs['Fac'], _mul.inputs[0])
_nt.links.new(_mul.outputs[0], _em.inputs['Strength'])
_add = _nt.nodes.new('ShaderNodeAddShader')
_nt.links.new(_glass.outputs[0], _add.inputs[0])
_nt.links.new(_em.outputs[0], _add.inputs[1])
_nt.links.new(_add.outputs[0], _out.inputs['Surface'])
LENS_STRENGTH = _mul.inputs[1]


# ------------------------------------------------------------------------------------------------ ciel
def make_world():
    w = bpy.data.worlds.new('ciel')
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputWorld')
    bg = nt.nodes.new('ShaderNodeBackground')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
    cr = ramp.color_ramp
    cr.elements.new(0.12)
    cr.elements.new(0.45)
    # nuages : bruit sur la direction
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 2.6
    nz.inputs['Detail'].default_value = 6
    nz.inputs['Roughness'].default_value = 0.6
    nt.links.new(tc.outputs['Generated'], nz.inputs['Vector'])
    cl_ramp = nt.nodes.new('ShaderNodeMapRange')
    cl_ramp.inputs['From Min'].default_value = 0.45
    cl_ramp.inputs['From Max'].default_value = 0.75
    nt.links.new(nz.outputs['Fac'], cl_ramp.inputs['Value'])
    cl_amt = nt.nodes.new('ShaderNodeMath')
    cl_amt.operation = 'MULTIPLY'
    nt.links.new(cl_ramp.outputs['Result'], cl_amt.inputs[0])
    cl_mix = nt.nodes.new('ShaderNodeMix')
    cl_mix.data_type = 'RGBA'
    nt.links.new(cl_amt.outputs[0], cl_mix.inputs['Factor'])
    nt.links.new(ramp.outputs['Color'], cl_mix.inputs[6])
    # lueur du soleil
    dot = nt.nodes.new('ShaderNodeVectorMath')
    dot.operation = 'DOT_PRODUCT'
    nt.links.new(tc.outputs['Generated'], dot.inputs[0])
    pw = nt.nodes.new('ShaderNodeMath')
    pw.operation = 'POWER'
    pw.inputs[1].default_value = 24
    clampn = nt.nodes.new('ShaderNodeMath')
    clampn.operation = 'MAXIMUM'
    clampn.inputs[1].default_value = 0.0
    nt.links.new(dot.outputs['Value'], clampn.inputs[0])
    nt.links.new(clampn.outputs[0], pw.inputs[0])
    sun_mix = nt.nodes.new('ShaderNodeMix')
    sun_mix.data_type = 'RGBA'
    sun_mix.blend_type = 'ADD'
    nt.links.new(pw.outputs[0], sun_mix.inputs['Factor'])
    nt.links.new(cl_mix.outputs[2], sun_mix.inputs[6])
    # étoiles
    vo = nt.nodes.new('ShaderNodeTexVoronoi')
    vo.inputs['Scale'].default_value = 420
    nt.links.new(tc.outputs['Generated'], vo.inputs['Vector'])
    st = nt.nodes.new('ShaderNodeMath')
    st.operation = 'LESS_THAN'
    st.inputs[1].default_value = 0.045
    nt.links.new(vo.outputs['Distance'], st.inputs[0])
    st_amt = nt.nodes.new('ShaderNodeMath')
    st_amt.operation = 'MULTIPLY'
    nt.links.new(st.outputs[0], st_amt.inputs[0])
    st_hz = nt.nodes.new('ShaderNodeMapRange')
    st_hz.inputs['From Min'].default_value = 0.05
    st_hz.inputs['From Max'].default_value = 0.35
    nt.links.new(sep.outputs['Z'], st_hz.inputs['Value'])
    st_m2 = nt.nodes.new('ShaderNodeMath')
    st_m2.operation = 'MULTIPLY'
    nt.links.new(st_amt.outputs[0], st_m2.inputs[0])
    nt.links.new(st_hz.outputs['Result'], st_m2.inputs[1])
    st_add = nt.nodes.new('ShaderNodeMix')
    st_add.data_type = 'RGBA'
    st_add.blend_type = 'ADD'
    st_add.inputs[7].default_value = (1.0, 0.97, 0.9, 1)
    nt.links.new(st_m2.outputs[0], st_add.inputs['Factor'])
    nt.links.new(sun_mix.outputs[2], st_add.inputs[6])
    nt.links.new(st_add.outputs[2], bg.inputs['Color'])
    nt.links.new(bg.outputs[0], out.inputs['Surface'])
    return dict(ramp=cr, clouds=cl_amt.inputs[1], cloud_col=cl_mix.inputs[7], sun_dir=dot.inputs[1],
                sun_col=sun_mix.inputs[7], sun_pow=pw.inputs[1], stars=st_amt.inputs[1], strength=bg.inputs['Strength'])


SKY = make_world()

PRESETS = {  # couleurs du ciel : horizon, milieu, zénith ; nuages ; soleil ; étoiles ; force
    'dusk': dict(cols=[(1.0, 0.52, 0.30), (0.62, 0.32, 0.42), (0.20, 0.16, 0.36), (0.05, 0.06, 0.18)], clouds=0.35,
                 cloud=(0.45, 0.25, 0.35), sun=(-0.6, 0.79, 0.04), sun_col=(1.0, 0.55, 0.25), sun_pow=18, stars=0.25,
                 strength=1.0, moon=0.0, fog=0.0016),
    'night': dict(cols=[(0.10, 0.15, 0.28), (0.05, 0.08, 0.19), (0.02, 0.035, 0.10), (0.01, 0.018, 0.06)], clouds=0.25,
                  cloud=(0.08, 0.11, 0.2), sun=(0.5, 0.75, 0.45), sun_col=(0.35, 0.42, 0.6), sun_pow=60, stars=2.5,
                  strength=1.0, moon=0.9, fog=0.0012),
    'morning': dict(cols=[(1.0, 0.72, 0.58), (0.85, 0.66, 0.66), (0.55, 0.62, 0.80), (0.38, 0.52, 0.78)], clouds=0.3,
                    cloud=(1.0, 0.85, 0.8), sun=(0.85, 0.5, 0.12), sun_col=(1.0, 0.75, 0.5), sun_pow=10, stars=0.0,
                    strength=1.3, moon=0.0, fog=0.0007),
    'storm': dict(cols=[(0.12, 0.14, 0.15), (0.07, 0.08, 0.09), (0.03, 0.035, 0.045), (0.02, 0.025, 0.03)], clouds=0.8,
                  cloud=(0.16, 0.18, 0.19), sun=(0.2, 0.9, 0.3), sun_col=(0.3, 0.35, 0.45), sun_pow=6, stars=0.0,
                  strength=1.4, moon=0.5, fog=0.006),
    'dawnstorm': dict(cols=[(0.70, 0.55, 0.45), (0.40, 0.38, 0.40), (0.22, 0.24, 0.28), (0.14, 0.16, 0.2)], clouds=0.7,
                      cloud=(0.3, 0.3, 0.32), sun=(0.9, 0.3, 0.1), sun_col=(0.8, 0.6, 0.4), sun_pow=8, stars=0.0,
                      strength=1.7, moon=0.0, fog=0.004),
}


def set_sky(name):
    p = PRESETS[name]
    cr = SKY['ramp']
    pos = [0.0, 0.12, 0.45, 1.0]
    els = sorted(cr.elements, key=lambda e: e.position)
    for e, c, x in zip(els, p['cols'], pos):
        e.position = x
        e.color = (*c, 1)
    SKY['clouds'].default_value = p['clouds']
    SKY['cloud_col'].default_value = (*p['cloud'], 1)
    SKY['sun_dir'].default_value = Vector(p['sun']).normalized()
    SKY['sun_col'].default_value = (*p['sun_col'], 1)
    SKY['sun_pow'].default_value = p['sun_pow']
    SKY['stars'].default_value = p['stars']
    SKY['strength'].default_value = p['strength']
    SUN.data.energy = {'dusk': 2.2, 'night': 0.0, 'morning': 3.5, 'storm': 0.0, 'dawnstorm': 1.2}[name]
    SUN.data.color = p['sun_col']
    SUN.rotation_euler = Vector(p['sun']).to_track_quat('Z', 'Y').to_euler()
    MOON.data.energy = p['moon']
    FOG_MAT.node_tree.nodes['Principled Volume'].inputs['Density'].default_value = p['fog']
    return p


# ------------------------------------------------------------------------------------------------ lumières globales
def light(name, kind, energy, color=(1, 1, 1), loc=(0, 0, 0), target=None, size=0.5, coll=None, spot=None):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = energy
    ld.color = color
    if kind in ('POINT', 'SPOT'):
        ld.shadow_soft_size = size
    if kind == 'AREA':
        ld.size = size
    if kind == 'SUN':
        ld.angle = math.radians(size)
    if spot:
        ld.spot_size, ld.spot_blend = math.radians(spot), 0.4
    o = bpy.data.objects.new(name, ld)
    (coll or sc.collection).objects.link(o)
    o.location = loc
    o.visible_camera = False
    o.visible_glossy = False
    o.visible_transmission = False
    if target is not None:
        L.look_at(o, target)
    return o


SUN = light('soleil', 'SUN', 2.0, size=1.5)
MOON = light('lune', 'SUN', 0.3, (0.55, 0.65, 1.0), size=0.6)
MOON.rotation_euler = Vector((0.5, 0.75, 0.45)).to_track_quat('Z', 'Y').to_euler()

# ------------------------------------------------------------------------------------------------ brouillard
FOG_MAT = L.volume('brouillard', 0.0015, (0.85, 0.88, 0.95), aniso=0.35)
FOG = L.box('brouillard', 1400, 1400, 220, FOG_MAT, loc=(0, 0, 105), collection=COL['ext'])
FOG.visible_camera = True

# ------------------------------------------------------------------------------------------------ mer
def make_ocean():
    me = bpy.data.meshes.new('mer')
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=1)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('mer', me)
    COL['ext'].objects.link(o)
    md = o.modifiers.new('ocean', 'OCEAN')
    md.geometry_mode = 'GENERATE'
    md.resolution = 11
    md.viewport_resolution = 4
    md.spatial_size = 160
    md.repeat_x = md.repeat_y = 3
    md.wave_scale = 1.0
    md.choppiness = 0.9
    md.wind_velocity = 14
    md.use_normals = True
    md.use_foam = True
    md.foam_layer_name = 'foam'
    md.foam_coverage = 0.2
    me.materials.append(M['water'])
    o.location = (-160, -240, 0)
    for p in me.polygons:
        p.use_smooth = True
    hz = L.box('horizon', 9000, 9000, 0.01, M['water'], loc=(0, 0, -0.6), collection=COL['ext'])
    return o, md


OCEAN, OCEAN_MD = make_ocean()


def sea(calm=True, t=0.0):
    OCEAN_MD.wave_scale = 1.0 if calm else 3.2
    OCEAN_MD.choppiness = 0.9 if calm else 1.7
    OCEAN_MD.wind_velocity = 14 if calm else 38
    OCEAN_MD.use_foam = not calm
    OCEAN_MD.foam_coverage = 0.45
    OCEAN_MD.time = t


# ------------------------------------------------------------------------------------------------ îlot et phare
def make_lighthouse():
    c = COL['ext']
    for i, (x, y, z, sx, sy, sz) in enumerate([(0, 0, 0.2, 9, 8, 3.2), (-6, 3, -0.5, 6, 5, 2.4), (5, -5, -0.6, 5, 4.5, 2.0),
                                               (7, 4, -0.4, 5, 6, 2.5), (-4, -7, -0.8, 4, 4, 1.8), (2, 8, -0.5, 6, 4, 2.2)]):
        r = L.sphere(f'roche{i}', 1.0, M['rock'], seg=32, rings=16, loc=(x, y, z), scale=(sx, sy, sz), collection=c)
        L.displace(r, 0.45, 0.35, seed_name=f'roche_n{i}')
        r.modifiers.new('sub', 'SUBSURF').render_levels = 1
    L.cylinder('socle', 3.1, 2.9, 0.9, M['stone'], seg=64, loc=(0, 0, 2.6), collection=c)
    tw = L.cylinder('tour', 2.3, 1.62, 16.2, M['tower'], seg=72, loc=(0, 0, 3.45), collection=c)
    L.box('porte', 1.0, 0.25, 2.0, M['wood'], loc=(0, -2.28, 4.45), rot=(0, 0, 0), collection=c)
    L.box('linteau', 1.3, 0.3, 0.2, M['stone'], loc=(0, -2.28, 5.55), collection=c)
    for i, z in enumerate((8.6, 13.6, 16.8)):
        r = 2.3 - (2.3 - 1.62) * (z - 3.45) / 16.2
        L.box(f'fenetre_tour{i}', 0.45, 0.2, 0.8, M['window_dark'], loc=(0.0, -r + 0.05, z), collection=c)
    L.cylinder('galerie', 2.6, 2.6, 0.25, M['metal'], seg=72, loc=(0, 0, LF - 0.25), collection=c)
    for i in range(32):
        a = 2 * math.pi * i / 32
        L.cylinder(f'balustre{i}', 0.022, 0.022, 1.05, M['metal'], seg=8, loc=(2.5 * math.cos(a), 2.5 * math.sin(a), LF),
                   collection=c, smooth=False)
    L.torus('rambarde', 2.5, 0.03, M['metal'], seg=96, mseg=8, loc=(0, 0, LF + 1.05), collection=c)
    L.torus('rambarde2', 2.5, 0.018, M['metal'], seg=96, mseg=8, loc=(0, 0, LF + 0.55), collection=c)
    L.cylinder('soubassement', 1.8, 1.8, 0.75, M['metal'], seg=64, loc=(0, 0, LF), collection=c)
    L.cylinder('vitrage', 1.75, 1.75, 2.0, M['glass'], seg=16, caps=False, loc=(0, 0, LF + 0.75), collection=c,
               smooth=False)
    for i in range(16):
        a = 2 * math.pi * (i + 0.5) / 16
        o = L.box(f'montant{i}', 0.06, 0.06, 2.0, M['metal'], loc=(1.75 * math.cos(a), 1.75 * math.sin(a), LF + 1.75),
                  rot=(0, 0, math.degrees(a)), collection=c)
    L.torus('cerclage', 1.76, 0.035, M['metal'], seg=64, mseg=8, loc=(0, 0, LF + 1.75), collection=c)
    L.cylinder('rebord', 1.95, 1.95, 0.12, M['metal'], seg=64, loc=(0, 0, LF + 2.75), collection=c)
    dome = L.sphere('dome', 1.95, M['metal'], seg=64, rings=32, loc=(0, 0, LF + 2.85), scale=(1, 1, 0.62), collection=c)
    L.sphere('ventilateur', 0.22, M['metal'], loc=(0, 0, LF + 4.1), collection=c)
    L.cylinder('paratonnerre', 0.02, 0.01, 1.2, M['brass'], seg=8, loc=(0, 0, LF + 4.25), collection=c)
    # intérieur : plancher, lentille, socle de lentille
    L.cylinder('plancher', 1.78, 1.78, 0.05, M['wood'], seg=64, loc=(0, 0, LF - 0.02), collection=c)
    L.cylinder('pied_lentille', 0.35, 0.42, 0.75, M['brass'], seg=32, loc=(0, 0, LF), collection=c)
    lens = L.cylinder('lentille', 0.5, 0.5, 1.4, LENS, seg=48, loc=(0, 0, LF + 0.75), collection=c)
    L.torus('anneau_lentille_h', 0.52, 0.03, M['brass'], loc=(0, 0, LF + 2.15), collection=c)
    L.torus('anneau_lentille_b', 0.52, 0.03, M['brass'], loc=(0, 0, LF + 0.75), collection=c)
    lamp = light('lampe_phare', 'POINT', 600, (1.0, 0.78, 0.48), loc=(0, 0, LF + 1.45), size=0.25, coll=c)
    # maison du gardien
    house(5.8, 4.2, 3.05, 5.5, 4.0, 2.7, rot=15, coll=c, lit=False, name='maison_gardien')
    return lamp


def house(x, y, z, w, d, h, rot=0, coll=None, lit=False, name='maison', roof=None, shutters=True):
    c = coll or COL['village']
    root = L.empty(name, loc=(x, y, z), rot=(0, 0, rot), collection=c)
    L.box(f'{name}_murs', w, d, h, M['plaster'], loc=(0, 0, h / 2), parent=root, collection=c)
    # toit à deux pans (prisme)
    me = bpy.data.meshes.new(f'{name}_toit')
    bm = bmesh.new()
    ov = 0.35
    pts = [(-w / 2 - ov, -d / 2 - ov, h), (w / 2 + ov, -d / 2 - ov, h), (w / 2 + ov, 0, h + d * 0.45),
           (-w / 2 - ov, 0, h + d * 0.45), (-w / 2 - ov, d / 2 + ov, h), (w / 2 + ov, d / 2 + ov, h)]
    v = [bm.verts.new(p) for p in pts]
    bm.faces.new((v[0], v[1], v[2], v[3]))
    bm.faces.new((v[3], v[2], v[5], v[4]))
    bm.to_mesh(me)
    bm.free()
    t = L._obj(f'{name}_toit', me, roof or M['roof'], parent=root, collection=c, smooth=False)
    sol = t.modifiers.new('ep', 'SOLIDIFY')
    sol.thickness = 0.18
    # pignons
    me2 = bpy.data.meshes.new(f'{name}_pignons')
    bm = bmesh.new()
    for sx in (-1, 1):
        a = bm.verts.new((sx * w / 2, -d / 2, h))
        b = bm.verts.new((sx * w / 2, d / 2, h))
        cc = bm.verts.new((sx * w / 2, 0, h + d * 0.45))
        bm.faces.new((a, b, cc))
    bm.to_mesh(me2)
    bm.free()
    L._obj(f'{name}_pignons', me2, M['plaster'], parent=root, collection=c, smooth=False)
    # fenêtres et volets (façade côté mer : -Y)
    nwin = max(1, int(w // 2.2))
    for i in range(nwin):
        xx = -w / 2 + w * (i + 0.5) / nwin
        for zz in ((h * 0.62,) if h < 3.6 else (h * 0.35, h * 0.75)):
            L.box(f'{name}_vitre{i}_{zz:.1f}', 0.7, 0.08, 0.9, M['window_lit'] if lit and random.random() < 0.6
                  else M['window_dark'], loc=(xx, -d / 2 - 0.02, zz), parent=root, collection=c)
            if shutters:
                for sx in (-1, 1):
                    L.box(f'{name}_volet{i}_{zz:.1f}_{sx}', 0.36, 0.06, 0.95, M['shutter'],
                          loc=(xx + sx * 0.55, -d / 2 - 0.05, zz), parent=root, collection=c)
    L.box(f'{name}_cheminee', 0.6, 0.6, 1.4, M['plaster'], loc=(w * 0.3, 0.3, h + d * 0.3), parent=root, collection=c)
    return root


# ------------------------------------------------------------------------------------------------ village, port, jetée
def make_village():
    c = COL['village']
    land = L.box('terre', 400, 220, 10, M['grass'], loc=(0, 162, 2), collection=c)
    L.displace(land, 1.2, 8, seed_name='terre_n')
    for i in range(6):
        land.modifiers.new('sub', 'SUBSURF').render_levels = 0
    L.box('quai', 90, 8, 3.2, M['stone'], loc=(-5, 50, 0.6), collection=c)
    L.box('quai_bord', 90, 0.5, 0.3, M['stone'], loc=(-5, 46.2, 2.3), collection=c)
    L.box('cale', 6, 22, 0.6, M['stone'], loc=(26, 40, 0.9), rot=(6, 0, 0), collection=c)
    L.box('plage', 40, 20, 0.5, M['sand'], loc=(40, 48, 0.2), rot=(-4, 0, 0), collection=c)
    # jetée de pierre entre le port et l'îlot
    jet = L.box('jetee', 3.2, 44, 2.2, M['stone'], loc=(-6, 25, 0.9), rot=(0, 0, 8), collection=c)
    L.box('jetee_haut', 3.4, 44, 0.25, M['stone'], loc=(-6, 25, 2.1), rot=(0, 0, 8), collection=c)
    for i in range(10):  # bornes le long de la jetée
        t = i / 9
        L.cylinder(f'borne{i}', 0.15, 0.13, 0.5, M['stone'], seg=12,
                   loc=(-6 + 1.4 - 44 * t * math.sin(math.radians(8)) + 22 * math.sin(math.radians(8)),
                        25 - 22 + 44 * t * math.cos(math.radians(8)), 2.2), collection=c)
    # maisons étagées sur la colline
    spots = [(-34, 60, 4.0), (-26, 62, 4.2), (-18, 59, 4.0), (-9, 61, 4.1), (1, 60, 4.0), (10, 62, 4.3), (19, 61, 4.2),
             (-30, 72, 6.5), (-20, 74, 6.8), (-8, 73, 6.6), (4, 75, 7.0), (15, 73, 6.8), (-14, 86, 9.0), (2, 88, 9.4),
             (14, 86, 9.2), (-26, 85, 8.8)]
    for i, (x, y, z) in enumerate(spots):
        w = random.uniform(4.0, 6.5)
        d = random.uniform(4.0, 5.0)
        h = random.uniform(3.2, 5.2)
        house(x, y, z, w, d, h, rot=random.uniform(-6, 6), coll=c, lit=True, name=f'maison{i}',
              roof=M['roof'] if i % 4 else M['shutter'])
    # bateaux amarrés
    for i, (x, y, rot, hull) in enumerate([(-22, 42.5, 92, 'hull_b'), (-12, 42.8, 86, 'hull_r'), (-30, 41.5, 95, 'hull_w'),
                                           (6, 42.5, 88, 'hull_g')]):
        boat(f'bateau{i}', (x, y, 0.15), rot, M[hull], c)
    for i in range(6):  # caisses, casiers, cordage sur le quai
        x = -20 + i * 5.5
        L.box(f'caisse{i}', 0.7, 0.6, 0.55, M['wood'], bevel=0.02, loc=(x, 48.5 + (i % 2), 2.5), rot=(0, 0, i * 17),
              collection=c)
    for i in range(5):
        L.torus(f'corde{i}', 0.28, 0.05, M['rope'], loc=(-16 + i * 7.2, 47.6, 2.27), collection=c)
        L.cylinder(f'bitte{i}', 0.16, 0.18, 0.55, M['metal'], seg=16, loc=(-18 + i * 8, 46.8, 2.2), collection=c)
    lampadaire((-4, 47.5, 2.2), c)


def boat(name, loc, rot, hull, c, lantern=False, scale=1.0):
    root = L.empty(name, loc=loc, rot=(0, 0, rot), collection=c)
    me = bpy.data.meshes.new(f'{name}_coque')
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=1.0)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > 0.05], context='VERTS')
    for v in bm.verts:
        v.co.x *= 1.2 * scale
        v.co.y *= 3.2 * scale * (1.0 if v.co.y < 0 else 0.85)
        v.co.z *= 0.85 * scale
        if v.co.y < -2.0 * scale:  # étrave pincée
            v.co.x *= 0.6
    bm.to_mesh(me)
    bm.free()
    h = L._obj(f'{name}_coque', me, hull, parent=root, collection=c, loc=(0, 0, 0.6 * scale))
    h.modifiers.new('ep', 'SOLIDIFY').thickness = 0.08
    L.box(f'{name}_pont', 2.0 * scale, 5.0 * scale, 0.06, M['wood'], loc=(0, 0.2 * scale, 0.55 * scale), parent=root,
          collection=c)
    L.box(f'{name}_cabine', 1.2 * scale, 1.4 * scale, 1.0 * scale, M['plaster'], bevel=0.05,
          loc=(0, 0.9 * scale, 1.05 * scale), parent=root, collection=c)
    L.cylinder(f'{name}_mat', 0.05 * scale, 0.04 * scale, 4.0 * scale, M['wood'], seg=10, loc=(0, -0.6 * scale, 0.55 * scale),
               parent=root, collection=c)
    if lantern:
        L.sphere(f'{name}_fanal', 0.09 * scale, L.emission('fanal', (1.0, 0.7, 0.35), 25.0), loc=(0, -0.6 * scale, 3.2 * scale),
                 parent=root, collection=c)
        lt = light(f'{name}_fanal_l', 'POINT', 40 * scale, (1.0, 0.7, 0.4), loc=(0, -0.6 * scale, 3.1 * scale), size=0.1,
                   coll=c)
        lt.parent = root
    return root


def rowboat(name, loc, rot, c, scale=1.0):
    root = L.empty(name, loc=loc, rot=(0, 0, rot), collection=c)
    me = bpy.data.meshes.new(f'{name}_coque')
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=1.0)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > 0.02], context='VERTS')
    for v in bm.verts:
        v.co.x *= 0.65 * scale
        v.co.y *= 1.6 * scale
        v.co.z *= 0.42 * scale
    bm.to_mesh(me)
    bm.free()
    h = L._obj(f'{name}_coque', me, M['hull_b'], parent=root, collection=c, loc=(0, 0, 0.4 * scale))
    h.modifiers.new('ep', 'SOLIDIFY').thickness = 0.05
    L.box(f'{name}_banc', 1.15 * scale, 0.28 * scale, 0.05, M['wood'], loc=(0, 0.1, 0.33 * scale), parent=root, collection=c)
    return root


def lampadaire(loc, c):
    L.cylinder('lampadaire', 0.06, 0.05, 3.5, M['metal'], seg=12, loc=loc, collection=c)
    L.sphere('lanterne_rue', 0.2, L.emission('lanterne_rue', (1.0, 0.7, 0.35), 6.0),
             loc=(loc[0], loc[1], loc[2] + 3.6), collection=c)


# ------------------------------------------------------------------------------------------------ escalier en colimaçon
def make_stairs():
    c = COL['stairs']
    O = Vector((300, 0, 0))
    wall = L.cylinder('mur_escalier', 2.1, 2.1, 16, M['plaster'], seg=64, caps=False, loc=O, collection=c)
    for p in wall.data.polygons:
        p.flip()
    L.cylinder('sol_escalier', 2.1, 2.1, 0.1, M['stone'], seg=48, loc=O, collection=c)
    for i in range(72):
        a = math.radians(i * 22.5)
        z = 0.19 * (i + 1)
        L.box(f'marche{i}', 1.38, 0.56, 0.08, M['stone'], bevel=0.012,
              loc=(O.x + 1.38 * math.cos(a), O.y + 1.38 * math.sin(a), z), rot=(0, 0, math.degrees(a)), collection=c)
        L.cylinder(f'balustre{i}', 0.014, 0.014, 0.95, M['metal'], seg=8,
                   loc=(O.x + 0.74 * math.cos(a), O.y + 0.74 * math.sin(a), z + 0.04), collection=c, smooth=False)
        a2 = math.radians((i + 1) * 22.5)
        p0 = Vector((O.x + 0.74 * math.cos(a), O.y + 0.74 * math.sin(a), z + 0.99))
        p1 = Vector((O.x + 0.74 * math.cos(a2), O.y + 0.74 * math.sin(a2), z + 0.19 + 0.99))
        d = p1 - p0
        rail = L.cylinder(f'main_courante{i}', 0.022, 0.022, d.length, M['brass'], seg=10, loc=p0, collection=c)
        rail.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    for i, z in enumerate((2.2, 5.2, 8.4, 11.2)):
        a = math.radians(40 + i * 130)
        L.box(f'meurtriere{i}', 0.5, 0.6, 1.0, L.emission('lune_fenetre', (0.45, 0.55, 0.85), 3.0),
              loc=(O.x + 2.15 * math.cos(a), O.y + 2.15 * math.sin(a), z), rot=(0, 0, math.degrees(a)), collection=c)
    return O


def stair_pos(i, r=1.3):
    O = Vector((300, 0, 0))
    a = math.radians(i * 22.5)
    return Vector((O.x + r * math.cos(a), O.y + r * math.sin(a), 0.19 * (i + 1) + 0.04)), math.degrees(a)


# ------------------------------------------------------------------------------------------------ horloge, photo
def make_clock():
    c = COL['clock']
    O = Vector((400, 0, 2.0))
    L.box('mur_horloge', 4, 0.2, 4, M['plaster'], loc=(O.x, O.y + 0.1, O.z), collection=c)
    L.cylinder('boitier', 0.2, 0.2, 0.06, M['brass'], seg=64, loc=(O.x, O.y - 0.01, O.z), rot=(90, 0, 0), collection=c)
    L.torus('lunette', 0.2, 0.018, M['brass'], loc=(O.x, O.y - 0.07, O.z), rot=(90, 0, 0), collection=c)
    L.cylinder('cadran', 0.18, 0.18, 0.01, M['paper'], seg=64, loc=(O.x, O.y - 0.07, O.z), rot=(90, 0, 0), collection=c)
    for i in range(12):  # traits des heures (pas de chiffres)
        a = math.radians(i * 30)
        L.box(f'trait{i}', 0.012, 0.004, 0.035 if i % 3 else 0.05, L.principled('encre', (0.05, 0.04, 0.03), rough=0.6),
              loc=(O.x + 0.15 * math.sin(a), O.y - 0.078, O.z + 0.15 * math.cos(a)), rot=(0, math.degrees(a), 0),
              collection=c)
    ink = L.principled('encre', (0.05, 0.04, 0.03), rough=0.6)
    L.box('aiguille_h', 0.1, 0.006, 0.016, ink, loc=(O.x - 0.05, O.y - 0.082, O.z), collection=c)  # 9 h
    L.box('aiguille_m', 0.012, 0.006, 0.15, ink, loc=(O.x, O.y - 0.084, O.z + 0.07), collection=c)  # pile
    L.sphere('axe', 0.012, M['brass'], loc=(O.x, O.y - 0.088, O.z), collection=c)
    L.cylinder('barometre', 0.12, 0.12, 0.05, M['brass'], seg=48, loc=(O.x + 0.55, O.y - 0.01, O.z - 0.05),
               rot=(90, 0, 0), collection=c)
    L.cylinder('barometre_cadran', 0.105, 0.105, 0.01, M['paper'], seg=48, loc=(O.x + 0.55, O.y - 0.06, O.z - 0.05),
               rot=(90, 0, 0), collection=c)
    L.box('barometre_aiguille', 0.008, 0.005, 0.09, ink, loc=(O.x + 0.56, O.y - 0.068, O.z - 0.02), rot=(0, 25, 0),
          collection=c)
    light('applique', 'POINT', 25, (1.0, 0.7, 0.4), loc=(O.x - 0.9, O.y - 0.5, O.z + 0.3), size=0.1, coll=c)
    return O


def make_photo_set():
    c = COL['photoset']
    O = Vector((500, 0, 1.5))
    L.box('planches', 3, 0.1, 3, M['wood'], loc=(O.x, O.y + 0.05, O.z), collection=c)
    for i in range(7):
        L.box(f'joint{i}', 0.01, 0.02, 3, M['window_dark'], loc=(O.x - 1.5 + i * 0.45, O.y - 0.005, O.z), collection=c)
    light('lampe_photo', 'POINT', 18, (1.0, 0.72, 0.42), loc=(O.x - 0.7, O.y - 0.7, O.z + 0.35), size=0.15, coll=c)
    return O


def photo_prop(name, path, loc, rot, size=(0.16, 0.2), coll=None):
    c = coll or COL['props']
    root = L.empty(name, loc=loc, rot=rot, collection=c)
    L.box(f'{name}_papier', size[0] + 0.02, 0.003, size[1] + 0.02, M['paper'], loc=(0, 0.001, 0), parent=root, collection=c)
    me = bpy.data.meshes.new(f'{name}_image')
    bm = bmesh.new()
    w, h = size
    vs = [bm.verts.new(p) for p in ((-w / 2, -0.001, -h / 2), (w / 2, -0.001, -h / 2), (w / 2, -0.001, h / 2),
                                    (-w / 2, -0.001, h / 2))]
    f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new()
    for loop, (u, v) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        loop[uv].uv = (u, v)
    bm.to_mesh(me)
    bm.free()
    L._obj(f'{name}_image', me, L.image_material('photo_jules', path, rough=0.5), parent=root, collection=c, smooth=False)
    return root


# ------------------------------------------------------------------------------------------------ accessoires
def oil_lantern(name, loc, coll, on=True, power=30):
    root = L.empty(name, loc=loc, collection=coll)
    L.cylinder(f'{name}_base', 0.07, 0.07, 0.04, M['brass'], seg=24, parent=root, collection=coll)
    L.cylinder(f'{name}_verre', 0.055, 0.055, 0.14, M['glass'], seg=24, loc=(0, 0, 0.04), parent=root, collection=coll)
    L.cylinder(f'{name}_toit', 0.075, 0.02, 0.06, M['brass'], seg=24, loc=(0, 0, 0.18), parent=root, collection=coll)
    L.torus(f'{name}_anse', 0.05, 0.006, M['brass'], arc=180, seg=16, mseg=8, loc=(0, 0, 0.24), rot=(90, 0, 0),
            parent=root, collection=coll)
    if on:
        L.sphere(f'{name}_flamme', 0.014, M['flame'], loc=(0, 0, 0.1), scale=(1, 1, 1.8), parent=root, collection=coll)
        lt = light(f'{name}_lumiere', 'POINT', power, (1.0, 0.66, 0.34), loc=(0, 0, 0.1), size=0.03, coll=coll)
        lt.parent = root
    return root


def match(name, loc, rot, coll, lit=False):
    root = L.empty(name, loc=loc, rot=rot, collection=coll)
    L.cylinder(f'{name}_tige', 0.0016, 0.0016, 0.045, M['match'], seg=8, loc=(0, 0, -0.045), parent=root, collection=coll)
    L.sphere(f'{name}_tete', 0.0032, M['matchhead'], loc=(0, 0, 0.001), scale=(1, 1, 1.4), parent=root, collection=coll)
    if lit:
        L.sphere(f'{name}_flamme', 0.006, M['flame'], loc=(0, 0, 0.012), scale=(1, 1, 2.2), parent=root, collection=coll)
        lt = light(f'{name}_lumiere', 'POINT', 3.5, (1.0, 0.6, 0.28), loc=(0, 0, 0.014), size=0.008, coll=coll)
        lt.parent = root
    return root


def matchbox(name, loc, rot, coll):
    root = L.empty(name, loc=loc, rot=rot, collection=coll)
    L.box(f'{name}_boite', 0.05, 0.035, 0.014, L.principled('boite_allumettes', (0.55, 0.42, 0.18), rough=0.7),
          bevel=0.002, parent=root, collection=coll)
    L.box(f'{name}_frottoir', 0.05, 0.002, 0.012, L.principled('frottoir', (0.15, 0.08, 0.06), rough=0.95),
          loc=(0, -0.018, 0), parent=root, collection=coll)
    return root


def cup(name, loc, coll):
    root = L.empty(name, loc=loc, collection=coll)
    c = L.cylinder(f'{name}_corps', 0.04, 0.034, 0.075, M['cup'], seg=32, caps=True, parent=root, collection=coll)
    L.cylinder(f'{name}_the', 0.036, 0.036, 0.004, M['tea'], seg=32, loc=(0, 0, 0.066), parent=root, collection=coll)
    L.torus(f'{name}_anse', 0.022, 0.005, M['cup'], arc=200, seg=16, mseg=8, loc=(0.045, 0, 0.04), rot=(90, 0, -100),
            parent=root, collection=coll)
    L.cylinder(f'{name}_soucoupe', 0.065, 0.06, 0.008, M['cup'], seg=32, loc=(0, 0, -0.008), parent=root, collection=coll)
    return root


# ------------------------------------------------------------------------------------------------ construction
LAMP = make_lighthouse()
make_village()
STAIRS = make_stairs()
CLOCK = make_clock()
PHOTOSET = make_photo_set()
for nm in ('elias', 'jules', 'jules20', 'elias60', 'pecheur', 'femme1', 'femme2'):
    pass
P = {
    'elias': L.Person('elias', 'elias', COL['persos']),
    'jules': L.Person('jules', 'jules', COL['persos']),
    'jules20': L.Person('jules20', 'jules20', COL['persos']),
    'elias60': L.Person('elias60', 'elias60', COL['persos']),
    'pecheur': L.Person('pecheur', 'pecheur', COL['persos']),
    'femme1': L.Person('femme1', 'femme1', COL['persos']),
    'femme2': L.Person('femme2', 'femme2', COL['persos']),
}
CAM = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
sc.collection.objects.link(CAM)
sc.camera = CAM
CAM.data.sensor_width = 36


# ------------------------------------------------------------------------------------------------ outils de plan
def show(*names):
    for n, c in COL.items():
        c.hide_render = n not in names and n not in ('persos', 'props', 'fx')
    for p in P.values():
        p.hide(True)
    for o in list(COL['props'].objects) + list(COL['fx'].objects):
        bpy.data.objects.remove(o, do_unlink=True)


def cast(name, loc, rot_z, **pose):
    p = P[name]
    p.hide(False)
    p.place(loc, rot_z).set(**pose)
    return p


def camera(loc, target, lens=35, fstop=None, focus=None, shift=(0, 0)):
    CAM.location = loc
    L.look_at(CAM, target)
    CAM.data.lens = lens
    CAM.data.shift_x, CAM.data.shift_y = shift
    CAM.data.clip_start = 0.01
    CAM.data.clip_end = 5000
    if fstop:
        CAM.data.dof.use_dof = True
        CAM.data.dof.aperture_fstop = fstop
        CAM.data.dof.focus_distance = focus if isinstance(focus, (int, float)) else (Vector(focus or target) - Vector(loc)).length
    else:
        CAM.data.dof.use_dof = False


def ring(angle, r=1.15):
    """Point de l'anneau libre de la lanterne (entre la lentille r=0,5 et la vitre r=1,75)."""
    a = math.radians(angle)
    return Vector((r * math.cos(a), r * math.sin(a), LF))


def facing(a, b):
    """Angle rot_z pour qu'un personnage placé en a regarde vers b (les personnages regardent -Y au repos)."""
    d = Vector(b) - Vector(a)
    return math.degrees(math.atan2(d.x, -d.y))


def portrait(p, dist=1.2, az=20, el=4, lens=60, fstop=2.2, local=(0, -0.09, 0.13), aim=(0, 0, 0)):
    """Caméra placée dans le repère de la tête : az>0 = du côté gauche du personnage, el = hauteur (degrés)."""
    Mh = p.head.matrix_world
    tgt = Mh @ Vector(local)
    a, e = math.radians(az), math.radians(el)
    off = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
    pos = Mh @ (Vector(local) + off)
    camera(pos, tgt + Vector(aim), lens=lens, fstop=fstop, focus=tgt)
    return pos


def fx_light(name, kind, energy, color, loc, target=None, size=0.5):
    return light(name, kind, energy, color, loc, target, size, coll=COL['fx'])


def lantern_on(strength, lamp=None):
    """strength : éclat de la lentille (vue de loin ~9, de près ~1,5) ; lamp : watts de la lampe intérieure."""
    LENS_STRENGTH.default_value = strength
    LAMP.data.energy = strength * 60 if lamp is None else lamp


def exposure(ev):
    sc.view_settings.exposure = ev


def face_light(p, energy=8, dist=1.1, color=(1.0, 0.82, 0.66), side=0.4, up=0.25):
    """Douce lumière de face (évite les visages bouchés) : petite source chaude devant la tête."""
    h = p.head_point((0, -0.1, 0.12))
    fwd = (p.head.matrix_world.to_3x3() @ Vector((0, -1, 0))).normalized()
    right = fwd.cross(Vector((0, 0, 1))).normalized()
    pos = h + fwd * dist + right * side + Vector((0, 0, up))
    return fx_light('visage', 'AREA', energy, color, pos, h, size=0.6)


def interior_haze(density=0.02):
    m = L.volume('brume_lanterne', density, (1.0, 0.92, 0.82), aniso=0.5)
    L.cylinder('brume_int', 1.74, 1.74, 2.7, m, seg=32, loc=(0, 0, LF + 0.02), collection=COL['fx'])


PHOTO_PATH = os.path.join(OUT, 'photo_jules.png')


# ------------------------------------------------------------------------------------------------ les plans
def lantern_room(sky='night', lamp=1.6, haze=0.0, watts=None):
    show('ext', 'village', 'lantern')
    set_sky(sky)
    sea(sky != 'storm', 3.0)
    lantern_on(lamp, watts if watts is not None else lamp * 70)
    if haze:
        interior_haze(haze)


def shot(n):
    exposure(0.0)
    if n == 1:  # gros plan : l'allumette éclaire son œil
        lantern_room(lamp=0.0, haze=0.0)
        pe = ring(-20, 0.95)
        e = cast('elias', pe, facing(pe, pe + Vector((0, -1, 0))), spine=(6, 0, 0), arm_L=(62, -18, 10), elbow_L=118,
                 curl_L=60, thumb_L=45, lids=40, brows=14, smile=0.0, gaze=(14, -2))
        mp = e.head_point((0.13, -0.26, -0.02))
        match('allumette', mp, (12, -18, 0), COL['props'], lit=True)
        fx_light('flamme_l', 'POINT', 3.5, (1.0, 0.58, 0.25), mp + Vector((0, 0, 0.015)), size=0.01)
        portrait(e, dist=0.82, az=34, el=2, lens=45, fstop=2.2, local=(0.04, -0.12, 0.1), aim=(0, 0, -0.03))
        fx_light('lune_int', 'AREA', 2, (0.5, 0.6, 1.0), (-1.4, -1.0, LF + 2.0), (0.5, -1.0, LF + 1.4), size=1.0)
    elif n == 2:  # le phare au crépuscule, la lanterne s'allume
        show('ext', 'village')
        set_sky('dusk')
        sea(True, 1.0)
        lantern_on(9.0)
        camera((-34, -58, 5.0), (0, 0, 12.5), lens=30)
    elif n == 3:  # la lentille dorée dans la brume
        lantern_room(lamp=0.7, haze=0.03, watts=60)
        camera((0.95, -1.05, LF + 1.25), (0, 0, LF + 1.45), lens=40, fstop=2.8)
        exposure(-1.0)
    elif n == 4:  # la mer vide balayée par le faisceau (le faisceau est ajouté au montage)
        show('ext', 'village')
        set_sky('night')
        sea(True, 5.0)
        lantern_on(9.0)
        camera((42, -66, 3.0), (-8, -4, 8.0), lens=26)
        exposure(0.6)
    elif n in (5, 33):  # escalier en colimaçon vu d'en bas / tous les deux bras dessus bras dessous
        show('stairs')
        set_sky('night')
        if n == 5:
            pos, a = stair_pos(20, 1.3)
            e = cast('elias', pos, a + 180, spine=(14, 0, 0), arm_R=(25, 12, 0), elbow_R=60, curl_R=70,
                     leg_L=(30, 0, 0), knee_L=40, lids=40, brows=10, smile=0.0, gaze=(0, 8))
            w = e.wrist('R')
            oil_lantern('lanterne', (w @ Matrix.Translation((0, 0, -0.24))).to_translation(), COL['props'], power=70)
            cpos, ca = stair_pos(16, 1.55)
            camera(cpos + Vector((0, 0, 0.55)), pos + Vector((0, 0, 1.05)), lens=20)
            fx_light('ambiance', 'POINT', 25, (0.5, 0.6, 0.9), (STAIRS.x, STAIRS.y, 9.0), size=1.0)
            exposure(1.0)
        else:
            pos, a = stair_pos(20, 1.05)
            pos2, a2 = stair_pos(20, 1.65)
            e = cast('elias', pos, a + 180, spine=(12, 0, 0), arm_R=(10, -22, 0), elbow_R=40, leg_L=(28, 0, 0), knee_L=35,
                     lids=38, brows=8, smile=0.3, gaze=(12, 4), neck=(0, 0, 14))
            j = cast('jules', pos2, a2 + 180, spine=(4, 0, 0), arm_L=(18, -10, 0), elbow_L=50, arm_R=(30, 10, 0),
                     elbow_R=80, curl_R=70, leg_R=(26, 0, 0), knee_R=32, lids=35, brows=6, smile=0.35, gaze=(-14, 0),
                     neck=(0, 0, -14))
            w = j.wrist('R')
            oil_lantern('lanterne', (w @ Matrix.Translation((0, 0, -0.24))).to_translation(), COL['props'], power=70)
            cpos, ca = stair_pos(16, 1.4)
            camera(cpos + Vector((0, 0, 0.55)), (pos + pos2) / 2 + Vector((0, 0, 1.15)), lens=22)
            fx_light('ambiance', 'POINT', 25, (0.5, 0.6, 0.9), (STAIRS.x, STAIRS.y, 9.0), size=1.0)
            exposure(1.0)
    elif n == 6:  # gros plan sur les bottes dans les marches
        show('stairs')
        set_sky('night')
        pos, a = stair_pos(12, 1.3)
        e = cast('elias', pos, a + 180, spine=(14, 0, 0), arm_R=(25, 12, 0), elbow_R=60, leg_L=(32, 0, 0), knee_L=45)
        w = e.wrist('R')
        oil_lantern('lanterne', (w @ Matrix.Translation((0, 0, -0.24))).to_translation(), COL['props'], power=45)
        foot = pos + Vector((0, 0, 0.1))
        cpos, _ = stair_pos(9, 1.55)
        camera(cpos + Vector((0, 0, 0.32)), foot, lens=40, fstop=2.8)
        exposure(1.0)
    elif n == 7:  # l'horloge : 9 h pile
        show('clock')
        set_sky('night')
        O = CLOCK
        camera((O.x + 0.28, O.y - 0.95, O.z + 0.08), (O.x + 0.1, O.y, O.z - 0.01), lens=58, fstop=3.2,
               focus=(O.x, O.y - 0.07, O.z))
    elif n == 8:  # il essuie la vitre et regarde l'horizon
        lantern_room()
        pe = ring(-90, 1.3)
        e = cast('elias', pe, 0, spine=(8, 0, 0), arm_L=(68, 34, 0), elbow_L=55, curl_L=20, lids=38,
                 brows=12, smile=0.0, gaze=(0, 2))
        w = e.wrist('L')
        L.box('chiffon', 0.16, 0.03, 0.14, M['cloth'], bevel=0.02, loc=(w @ Matrix.Translation((0, -0.03, -0.1))).to_translation(),
              collection=COL['props'])
        portrait(e, dist=1.2, az=-16, el=3, lens=40, fstop=3.2, aim=(0, 0, -0.06))
        face_light(e, energy=8, side=-0.3)
    elif n in (9, 30):  # la photo jaunie
        if n == 9:
            show('photoset')
            set_sky('night')
            O = PHOTOSET
            photo_prop('photo', PHOTO_PATH, (O.x, O.y - 0.02, O.z), (0, 0, -3), size=(0.2, 0.25), coll=COL['props'])
            L.sphere('punaise', 0.008, M['brass'], loc=(O.x, O.y - 0.03, O.z + 0.12), collection=COL['props'])
            camera((O.x + 0.12, O.y - 0.62, O.z + 0.05), (O.x, O.y, O.z), lens=62, fstop=2.8, focus=(O.x, O.y - 0.02, O.z))
        else:
            lantern_room()
            pj = ring(0, 1.05)
            j = cast('jules', pj, 0, arm_R=(30, 10, -20), elbow_R=100, curl_R=30, thumb_R=10,
                     lids=45, brows=16, smile=0.15, gaze=(0, -10))
            cp = portrait(j, dist=0.85, az=10, el=-6, lens=50, fstop=2.8, local=(-0.03, -0.24, -0.3))
            pp = j.head_point((-0.03, -0.24, -0.3))
            photo_prop('photo', PHOTO_PATH, pp, (0, 0, facing(pp, cp)), size=(0.16, 0.2), coll=COL['props'])
            fx_light('photo_l', 'AREA', 3, (1.0, 0.8, 0.6), pp + (cp - pp).normalized() * 0.5 + Vector((0.2, 0, 0.25)), pp,
                     size=0.3)
            face_light(j, energy=5)
    elif n == 10:  # souvenir : Jules à 20 ans pousse la barque, ciel d'orage
        show('ext', 'village')
        set_sky('dawnstorm')
        sea(True, 7.0)
        lantern_on(0.0)
        rowboat('barque', (26, 31.2, 0.12), 182, COL['props'])
        j = cast('jules20', (26.1, 33.9, 0.55), 182, spine=(38, 0, 0), arm_L=(78, 8, 0), arm_R=(78, 8, 0), elbow_L=20,
                 elbow_R=20, leg_L=(-20, 0, 0), leg_R=(28, 0, 0), knee_R=25, scarf=(0, -35, -40), lids=30, brows=-4,
                 smile=0.2, gaze=(0, 0))
        camera((22.2, 30.0, 1.5), (26.0, 33.2, 1.25), lens=32)
        exposure(0.8)
    elif n == 11:  # souvenir : le père, plus jeune, fait signe sur le quai
        show('ext', 'village')
        set_sky('dawnstorm')
        sea(True, 7.5)
        lantern_on(0.0)
        e = cast('elias60', (14.0, 47.2, 2.2), 160, arm_R=(10, 150, 0), elbow_R=30, curl_R=0, thumb_R=5, lids=35, brows=14,
                 smile=0.25, gaze=(-10, 4))
        portrait(e, dist=2.8, az=-24, el=6, lens=50, fstop=4.0, local=(0, -0.05, -0.15))
        face_light(e, energy=14)
        exposure(0.6)
    elif n == 12:  # souvenir : la barque disparaît dans la brume
        show('ext', 'village')
        sea(True, 8.0)
        lantern_on(0.0)
        PRESETS['morning']['fog'] = 0.009
        set_sky('morning')
        PRESETS['morning']['fog'] = 0.0007
        rowboat('barque', (30, 8, 0.05), 160, COL['props'])
        cast('jules20', (30, 8, 0.32), 160, arm_L=(40, 0, 0), arm_R=(40, 0, 0), elbow_L=60, elbow_R=60, scarf=(0, -20, -60))
        camera((22, 44, 3.6), (30, 8, 0.8), lens=60)
    elif n == 13:  # le village au petit matin, le phare au loin
        show('ext', 'village')
        set_sky('morning')
        sea(True, 2.0)
        lantern_on(0.0)
        camera((34, 98, 26), (-4, 30, 3), lens=30)
    elif n == 14:  # deux voisines chuchotent derrière un rideau
        show('ext', 'village')
        set_sky('morning')
        lantern_on(0.0)
        O = Vector((-40, 140, 10))
        for nm_, sx_, dx_ in (('g', 1.3, -1.35), ('d', 1.3, 1.35)):
            L.box(f'facade_{nm_}', sx_, 0.3, 3.4, M['plaster'], loc=(O.x + dx_, O.y, O.z + 1.7), collection=COL['props'])
        L.box('facade_h', 1.4, 0.3, 0.8, M['plaster'], loc=(O.x, O.y, O.z + 3.0), collection=COL['props'])
        L.box('facade_b', 1.4, 0.3, 0.95, M['plaster'], loc=(O.x, O.y, O.z + 0.47), collection=COL['props'])
        for nm_, sx_, sz_, dx_, dz_ in (('h', 1.5, 0.08, 0, 0.66), ('b', 1.5, 0.08, 0, -0.66), ('g', 0.08, 1.4, -0.71, 0),
                                        ('d', 0.08, 1.4, 0.71, 0), ('m', 0.05, 1.3, 0, 0)):
            L.box(f'cadre_{nm_}', sx_, 0.12, sz_, M['shutter'], loc=(O.x + dx_, O.y - 0.16, O.z + 1.6 + dz_),
                  collection=COL['props'])

        L.box('rideau', 1.36, 0.02, 1.28, M['lace'], loc=(O.x, O.y + 0.05, O.z + 1.6), collection=COL['props'])
        L.box('interieur', 3, 0.1, 3, L.principled('interieur', (0.35, 0.25, 0.18), rough=0.9), loc=(O.x, O.y + 1.4, O.z + 1.6),
              collection=COL['props'])
        f1 = cast('femme1', (O.x - 0.25, O.y + 0.45, O.z), 178, spine=(10, 0, 8), head=(6, 0, -14), lids=55, brows=-6,
                  smile=0.15, gaze=(-20, -4))
        f2 = cast('femme2', (O.x + 0.28, O.y + 0.5, O.z), 182, spine=(8, 0, -6), head=(4, 0, 18), arm_R=(60, -20, 0),
                  elbow_R=110, curl_R=40, lids=50, brows=-4, smile=-0.3, gaze=(18, -2))
        fx_light('interieur_l', 'POINT', 60, (1.0, 0.75, 0.5), (O.x, O.y + 1.0, O.z + 2.4), size=0.5)
        camera((O.x + 0.45, O.y - 2.4, O.z + 1.65), (O.x, O.y, O.z + 1.55), lens=50, fstop=4.0)
    elif n in (15, 18):  # sur la jetée : il descend au port / il remonte seul vers le phare
        show('ext', 'village')
        set_sky('morning')
        sea(True, 4.0 if n == 15 else 6.0)
        lantern_on(0.0)
        ang = math.radians(8)
        if n == 15:
            pos = Vector((-6 + 14 * math.sin(ang), 25 - 14 * math.cos(ang) + 22, 2.23))
            pos = Vector((-6 - 8 * math.sin(ang), 33, 2.23))
            e = cast('elias', pos, 8 + 180, spine=(10, 0, 0), arm_L=(-18, 6, 0), arm_R=(20, 6, 0), elbow_R=25, elbow_L=10,
                     leg_L=(22, 0, 0), leg_R=(-14, 0, 0), knee_R=18, lids=40, brows=12, smile=0.0)
            camera((-7.4, 41.0, 3.3), e.head_point((0, 0, -0.35)), lens=70, fstop=4.0)
            face_light(e, energy=20, dist=2.0)
        else:
            pos = Vector((-4.6, 14, 2.23))
            e = cast('elias', pos, 8, spine=(16, 0, 0), arm_L=(-14, 6, 0), arm_R=(16, 6, 0), elbow_R=20, leg_L=(20, 0, 0),
                     leg_R=(-12, 0, 0), knee_R=15, neck=(8, 0, 0))
            camera((-9.2, 44.5, 3.8), (-3.0, 6.0, 7.5), lens=38)
    elif n in (16, 17):  # le port : il montre la photo au pêcheur / le pêcheur baisse les yeux
        show('ext', 'village')
        set_sky('morning')
        sea(True, 4.5)
        lantern_on(0.0)
        pf, pe = Vector((-13.6, 48.7, 2.2 - 0.36)), Vector((-14.7, 47.85, 2.2))
        f = cast('pecheur', pf, facing(pf, pe), crouch=0.0, hips=(0, 0, 0), leg_L=(80, 8, 0), leg_R=(80, -4, 0),
                 knee_L=85, knee_R=80, spine=(18, 0, 0), arm_L=(40, 10, 0), arm_R=(40, 10, 0), elbow_L=50, elbow_R=50,
                 curl_L=50, curl_R=50, lids=40 if n == 16 else 72, brows=8 if n == 16 else 18,
                 smile=-0.1 if n == 16 else -0.45, gaze=(-15, 6) if n == 16 else (0, -18))
        L.box('caisse_assise', 0.6, 0.5, 0.45, M['wood'], bevel=0.02, loc=pf + Vector((0.12, 0.1, 0.58)),
              rot=(0, 0, 25), collection=COL['props'])
        fw = f.root_fwd = Vector((math.sin(math.radians(facing(pf, pe))), -math.cos(math.radians(facing(pf, pe))), 0))
        L.box('filet', 0.9, 0.5, 0.02, L.principled('filet', (0.35, 0.42, 0.30), rough=0.9, bump='knit', bump_strength=0.9),
              loc=pf + fw * 0.42 + Vector((0, 0, 1.02)), rot=(14, 0, facing(pf, pe)), collection=COL['props'])
        e = cast('elias', pe, facing(pe, pf), spine=(10, 0, 0), arm_R=(58, -12, -20), elbow_R=50, curl_R=35,
                 thumb_R=10, lids=38, brows=16, smile=0.05, gaze=(-12, -8))
        w = e.wrist('R')
        photo_prop('photo', PHOTO_PATH, (w @ Matrix.Translation((0.0, -0.05, -0.12))).to_translation(), (0, 0, 215),
                   size=(0.12, 0.15), coll=COL['props'])
        if n == 16:
            mid = (pf + pe) / 2
            camera(mid + Vector((1.7, -2.3, 1.45)), mid + Vector((0, 0, 1.0)), lens=40, fstop=4.0)
            face_light(e, energy=14, dist=1.6)
        else:
            portrait(f, dist=1.15, az=18, el=2, lens=70, fstop=2.4)
            face_light(f, energy=10)
    elif n in (19, 25):  # la tempête frappe le phare / le faisceau repart dans la tempête
        show('ext', 'village')
        set_sky('storm')
        sea(False, 2.0 if n == 19 else 9.0)
        lantern_on(0.0 if n == 19 else 12.0)
        if n == 19:
            for i, (x, y, z, r) in enumerate([(3.5, -4.5, 3.0, 3.0), (6.0, -2.0, 4.5, 2.6), (1.5, -6.5, 5.5, 2.4),
                                              (5.0, -5.5, 7.0, 2.0)]):
                L.sphere(f'gerbe{i}', r, L.volume(f'embruns{i}', 0.35, (0.9, 0.92, 0.95), aniso=0.2, noise_scale=2.2),
                         loc=(x, y, z), scale=(1.3, 1.0, 1.4), collection=COL['fx'])
            fx_light('eclair', 'AREA', 2.5e5, (0.75, 0.82, 1.0), (60, 80, 120), (0, 0, 10), size=30)
            camera((26, -38, 4.0), (0, 0, 10.5), lens=26)
        else:
            camera((-30, 24, 7.0), (0, 0, 13), lens=32)
            exposure(0.9)
    elif n == 20:  # la lampe s'éteint, la pluie ruisselle
        lantern_room(sky='storm', lamp=0.08, haze=0.0, watts=3)
        camera((1.15, -0.95, LF + 1.35), (0, 0, LF + 1.45), lens=38, fstop=2.8)
        fx_light('ciel_orage', 'AREA', 40, (0.5, 0.6, 0.8), (-3, -3, LF + 3), (0, 0, LF + 1.2), size=3)
    elif n == 21:  # dans le noir, un éclair : il fouille ses poches
        lantern_room(sky='storm', lamp=0.0, haze=0.0)
        pe = ring(-90, 1.05)
        e = cast('elias', pe, 0, spine=(10, 0, 0), arm_L=(-10, 16, -20), arm_R=(-10, 16, -20), elbow_L=30,
                 elbow_R=30, curl_L=60, curl_R=60, lids=8, brows=22, browz=0.006, smile=-0.6, gaze=(14, -6))
        cp = portrait(e, dist=1.5, az=14, el=4, lens=34, fstop=5.6, local=(0, -0.05, 0.0), aim=(0, 0, -0.12))
        h = e.head_point((0, -0.1, 0.1))
        fx_light('eclair', 'AREA', 450, (0.7, 0.8, 1.0), h + (cp - h).normalized() * 1.6 + Vector((0.6, 0, 0.8)), h, size=1.5)
        exposure(0.5)
    elif n in (22, 23, 24):  # les mains : allumette ratée / la main jeune / la flamme
        lantern_room(sky='storm', lamp=0.0, haze=0.0)
        e = cast('elias', ring(-90, 1.05), 0, spine=(16, 0, 0), arm_L=(48, 2, -10), arm_R=(50, 4, 12), elbow_L=85,
                 elbow_R=85, wrist_L=(0, 0, -30), wrist_R=(0, 0, 30), curl_L=55, curl_R=60, thumb_L=35, thumb_R=40,
                 lids=55, brows=20, smile=-0.5, gaze=(0, -25))
        wl, wr = e.wrist('L'), e.wrist('R')
        box_pos = (wl @ Matrix.Translation((0.01, -0.03, -0.09))).to_translation()
        matchbox('boite', box_pos, (0, 0, 160), COL['props'])
        m_pos = (wr @ Matrix.Translation((0.0, -0.03, -0.11))).to_translation()
        match('allumette', m_pos, (0, -60, 160), COL['props'], lit=(n == 24))
        if n >= 23:
            pj = ring(-62, 1.2)
            j = cast('jules', pj, facing(pj, ring(-90, 1.05)) - 25, spine=(14, 0, 0), arm_L=(55, -25, 0), elbow_L=60,
                     curl_L=35, wrap_scarf='L', lids=50, brows=14, smile=0.0)
        tgt = (box_pos + m_pos) / 2 if n < 24 else m_pos
        camera(tgt + Vector((-0.42, 0.10, 0.16)), tgt, lens=50, fstop=2.4)
        fx_light('lueur', 'AREA', 14 if n < 24 else 4, (0.45, 0.55, 0.85), tgt + Vector((0.2, -0.9, 0.7)), tgt, size=0.8)
        exposure(1.0 if n < 24 else 0.1)
    elif n == 26:  # au loin, une barque tourne vers la lumière
        show('ext', 'village')
        set_sky('storm')
        sea(False, 12.0)
        lantern_on(12.0)
        boat('bateau_perdu', (62, -142, 0.4), 150, M['hull_r'], COL['props'], lantern=True, scale=0.9)
        camera((70, -166, 3.0), (40, -100, 5), lens=34)
        exposure(1.0)
    elif n in (27, 28, 29, 31):  # la révélation, dans la lanterne au calme
        lantern_room()
        pe, pj = ring(-28, 1.15), ring(28, 1.15)
        e = cast('elias', pe, facing(pe, pj), spine=(8, 0, 0), neck=(-4, 0, 0), lids=30 if n != 28 else 26,
                 brows=10, smile=0.15 if n != 28 else 0.1, gaze=(0, 4))
        j = cast('jules', pj, facing(pj, pe), spine=(4, 0, 0), neck=(-2, 0, 0),
                 lids=45 if n != 31 else 52, brows=16 if n != 31 else 18, smile=0.25 if n == 29 else (0.45 if n == 31 else 0.1),
                 gaze=(0, -2))
        if n == 27:  # par-dessus l'épaule de Jules (on voit son écharpe), sur le visage d'Elias
            Mh = j.head.matrix_world
            camera(Mh @ Vector((-0.2, 0.55, -0.02)), e.head_point((0, -0.09, 0.1)), lens=70, fstop=2.8,
                   focus=e.head_point((0, -0.09, 0.12)))
            face_light(e, energy=6)
        elif n == 28:
            j.hide(True)
            portrait(e, dist=0.9, az=-12, el=0, lens=85, fstop=2.0, local=(0, -0.1, 0.135))
            face_light(e, energy=4, dist=0.9)
        else:
            if n == 31:  # larmes
                for sx in (1, -1):
                    L.sphere(f'larme{sx}', 0.0055, L.principled('larme', (0.9, 0.95, 1.0), rough=0.02, transmission=1.0),
                             loc=j.head.matrix_world @ Vector((sx * 0.052, -0.118, 0.128)), collection=COL['props'])
            e.hide(True)
            portrait(j, dist=1.15 if n == 29 else 1.0, az=14, el=0, lens=70, fstop=2.0)
            face_light(j, energy=4, dist=0.9)
    elif n == 32:  # les deux silhouettes sur la galerie, sous les étoiles
        show('ext', 'village')
        set_sky('night')
        sea(True, 6.0)
        lantern_on(9.0)
        cast('elias', (-0.75, -2.15, LF), 0, spine=(8, 0, 0), arm_L=(40, -10, 0), elbow_L=60)
        cast('jules', (-0.05, -2.2, LF), 0, arm_R=(30, -15, 0), elbow_R=40)
        camera((-8.5, -15.5, 22.6), (-0.4, -2.2, LF + 0.9), lens=50)
        exposure(0.7)
    elif n == 34:  # deux tasses de thé fumantes près de la lanterne
        lantern_room(lamp=0.8, watts=50)
        L.box('etagere', 0.7, 0.3, 0.04, M['wood'], loc=(0.25, -1.55, LF + 0.77), rot=(0, 0, 0), collection=COL['props'])
        cup('tasse1', (0.12, -1.55, LF + 0.8), COL['props'])
        cup('tasse2', (0.32, -1.52, LF + 0.8), COL['props'])
        oil_lantern('lanterne', (0.52, -1.56, LF + 0.79), COL['props'], power=20)
        camera((0.18, -0.95, LF + 0.98), (0.27, -1.6, LF + 0.86), lens=42, fstop=2.4, focus=(0.22, -1.54, LF + 0.86))
    elif n == 35:  # le phare sous les étoiles, les bateaux rentrent
        show('ext', 'village')
        set_sky('night')
        sea(True, 9.0)
        lantern_on(9.0)
        for i, (x, y, r) in enumerate([(-30, -40, 20), (-48, -10, 35), (22, -55, -10), (35, 10, -30)]):
            boat(f'retour{i}', (x, y, 0.3), r, M['hull_w' if i % 2 else 'hull_b'], COL['props'], lantern=True, scale=0.8)
        camera((-70, -72, 34), (0, 12, 4), lens=30)
        exposure(0.8)
    else:
        raise ValueError(n)


# ------------------------------------------------------------------------------------------------ photo de Jules à 20 ans
def make_photo():
    show('ext', 'village')
    set_sky('morning')
    sea(True, 1.5)
    lantern_on(0.0)
    rowboat('barque_photo', (24, 36, 0.05), 160, COL['props'])
    j = cast('jules20', (24, 36, 0.28), 0, arm_R=(10, 25, 0), elbow_R=20, arm_L=(5, 10, 0), smile=0.6, lids=28,
             scarf=(0, -25, -50), gaze=(0, 0))
    portrait(j, dist=3.6, az=-12, el=6, lens=45, fstop=None, local=(0, -0.05, -0.55))
    rx, ry = sc.render.resolution_x, sc.render.resolution_y
    sc.render.resolution_x, sc.render.resolution_y = 640, 800
    sc.render.filepath = PHOTO_PATH
    bpy.ops.render.render(write_still=True)
    sc.render.resolution_x, sc.render.resolution_y = rx, ry
    img = bpy.data.images.load(PHOTO_PATH)
    px = np.array(img.pixels[:], dtype=np.float32).reshape(img.size[1], img.size[0], 4)
    lum = px[..., 0] * 0.3 + px[..., 1] * 0.59 + px[..., 2] * 0.11
    sep = np.stack([lum * 1.06 + 0.04, lum * 0.9 + 0.02, lum * 0.68], -1)
    red = np.clip((px[..., 0] - np.maximum(px[..., 1], px[..., 2]) - 0.08) / 0.12, 0, 1)[..., None]
    out = sep * (1 - red) + px[..., :3] * red
    yy, xx = np.mgrid[0:img.size[1], 0:img.size[0]]
    vig = 1 - 0.35 * (((xx / img.size[0] - 0.5) ** 2 + (yy / img.size[1] - 0.5) ** 2) * 2.2)
    out = np.clip(out * vig[..., None] * 0.95 + 0.03, 0, 1)
    px[..., :3] = out
    img.pixels[:] = px.ravel()
    img.filepath_raw = PHOTO_PATH
    img.file_format = 'PNG'
    img.save()
    bpy.data.images.remove(img)
    print('PHOTO', PHOTO_PATH)


# ------------------------------------------------------------------------------------------------ profondeur
DEPTH_MAT = bpy.data.materials.new('profondeur')
DEPTH_MAT.use_nodes = True
_nt = DEPTH_MAT.node_tree
for n in list(_nt.nodes):
    _nt.nodes.remove(n)
_o = _nt.nodes.new('ShaderNodeOutputMaterial')
_cd = _nt.nodes.new('ShaderNodeCameraData')
_div = _nt.nodes.new('ShaderNodeMath')
_div.operation = 'DIVIDE'
_div.inputs[0].default_value = 0.2
_nt.links.new(_cd.outputs['View Distance'], _div.inputs[1])
_e = _nt.nodes.new('ShaderNodeEmission')
_nt.links.new(_div.outputs[0], _e.inputs['Strength'])
_nt.links.new(_e.outputs[0], _o.inputs['Surface'])


def render_depth(path):
    vl = bpy.context.view_layer
    saved = (sc.cycles.samples, sc.cycles.use_denoising, sc.view_settings.view_transform, sc.view_settings.look,
             sc.view_settings.exposure, sc.render.image_settings.color_depth, sc.world)
    hidden = [o for o in bpy.data.objects if o.type in ('LIGHT',) or (o.active_material and o.active_material.node_tree and
              any(n.type == 'PRINCIPLED_VOLUME' for n in o.active_material.node_tree.nodes))]
    states = [(o, o.hide_render) for o in hidden]
    for o in hidden:
        o.hide_render = True
    sc.world = None
    vl.material_override = DEPTH_MAT
    sc.cycles.samples, sc.cycles.use_denoising = 4, False
    sc.view_settings.view_transform = 'Raw' if 'Raw' in [i.identifier for i in sc.view_settings.bl_rna.properties[
        'view_transform'].enum_items] else 'Standard'
    try:
        sc.view_settings.view_transform = 'Raw'
    except TypeError:
        sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.view_settings.exposure = 0
    sc.render.image_settings.color_depth = '16'
    sc.render.resolution_percentage = 50
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    sc.render.resolution_percentage = 100
    vl.material_override = None
    for o, h in states:
        o.hide_render = h
    (sc.cycles.samples, sc.cycles.use_denoising, sc.view_settings.view_transform, sc.view_settings.look,
     sc.view_settings.exposure, sc.render.image_settings.color_depth, sc.world) = saved


# ------------------------------------------------------------------------------------------------ repères pour le montage
def screen_meta(n):
    """Positions à l'écran (fractions, origine en haut à gauche) : lanterne, flammes, tasses, horizon."""
    from bpy_extras.object_utils import world_to_camera_view
    bpy.context.view_layer.update()

    def proj(co):
        v = world_to_camera_view(sc, CAM, Vector(co))
        return [round(v.x, 4), round(1 - v.y, 4), round(v.z, 3)]
    meta = {'lantern': proj((0, 0, LF + 1.45))}
    flames = [o for o in COL['props'].objects if o.name.endswith('_flamme')]
    if flames:
        meta['flames'] = [proj(o.matrix_world.to_translation()) for o in flames]
    cups = [o for o in COL['props'].objects if o.name in ('tasse1', 'tasse2')]
    if cups:
        meta['cups'] = [proj(o.matrix_world.to_translation() + Vector((0, 0, 0.09))) for o in cups]
    fwd = CAM.matrix_world.to_3x3() @ Vector((0, 0, -1))
    fwd.z = 0
    if fwd.length > 1e-3:
        far = CAM.location + fwd.normalized() * 3000
        far.z = 0
        meta['horizon'] = proj(far)[1]
    return meta


# ------------------------------------------------------------------------------------------------ boucle de rendu
if '--only-photo' in ARGV or any(n in (9, 16, 17, 30) for n in SHOTS):
    if not os.path.exists(PHOTO_PATH) or '--only-photo' in ARGV:
        make_photo()
if '--only-photo' not in ARGV:
    for n in SHOTS:
        t0 = time.time()
        shot(n)
        sc.render.filepath = os.path.join(OUT, f'P{n:02d}.png')
        mp_ = os.path.join(OUT, 'meta.json')
        allm = json.load(open(mp_)) if os.path.exists(mp_) else {}
        allm[str(n)] = screen_meta(n)
        json.dump(allm, open(mp_, 'w'), indent=1)
        bpy.ops.render.render(write_still=True)
        t1 = time.time()
        if DEPTH:
            render_depth(os.path.join(OUT, f'D{n:02d}.png'))
        print(f'PLAN {n:02d} {t1 - t0:.1f}s (+profondeur {time.time() - t1:.1f}s)', flush=True)
