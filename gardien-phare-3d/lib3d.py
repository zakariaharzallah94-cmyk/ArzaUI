"""Bibliothèque Blender (bpy) du « Gardien du phare » : matières, primitives et personnages articulés.

Personnages « figurines » (style film d'animation en volume) : proportions semi-réalistes, peau translucide
(subsurface), pull tricoté (relief en torsades), barbe et sourcils duveteux, yeux brillants avec iris et paupières.
Chaque personnage est une hiérarchie d'articulations (objets vides) : une pose = des rotations en degrés.
"""
import math

import bmesh
import bpy
from mathutils import Euler, Vector

C = bpy.context
D = bpy.data


# ------------------------------------------------------------------------------------------------ collections
def coll(name, parent=None):
    if name in D.collections:
        return D.collections[name]
    c = D.collections.new(name)
    (parent or C.scene.collection).children.link(c)
    return c


def link(obj, collection):
    for c in obj.users_collection:
        c.objects.unlink(obj)
    collection.objects.link(obj)
    return obj


# ------------------------------------------------------------------------------------------------ matières
def _nodes(m):
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    return nt, out


def principled(name, color, rough=0.5, metal=0.0, sss=0.0, sss_radius=(1.0, 0.45, 0.3), sss_scale=0.03,
               sheen=0.0, coat=0.0, emit=None, emit_strength=0.0, transmission=0.0, thin=False, ior=1.45,
               bump=None, bump_strength=0.2, alpha=1.0):
    """Matière Principled. bump : 'noise', 'knit', 'plaster', 'rock', 'wood', 'fuzz', 'cloth', 'stone' ou None."""
    if name in D.materials:
        return D.materials[name]
    m = D.materials.new(name)
    nt, out = _nodes(m)
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['IOR'].default_value = ior
    if sss:
        b.inputs['Subsurface Weight'].default_value = sss
        b.inputs['Subsurface Radius'].default_value = sss_radius
        b.inputs['Subsurface Scale'].default_value = sss_scale
    if sheen:
        b.inputs['Sheen Weight'].default_value = sheen
        b.inputs['Sheen Roughness'].default_value = 0.4
    if coat:
        b.inputs['Coat Weight'].default_value = coat
        b.inputs['Coat Roughness'].default_value = 0.05
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = emit_strength
    if transmission:
        b.inputs['Transmission Weight'].default_value = transmission
    if thin:
        b.inputs['Thin Wall'].default_value = True
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
    nt.links.new(b.outputs[0], out.inputs['Surface'])
    if bump:
        _bump(nt, b, bump, bump_strength, color)
    return m


def _bump(nt, b, kind, strength, color):
    tc = nt.nodes.new('ShaderNodeTexCoord')
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = strength
    src = tc.outputs['Object']
    if kind == 'knit':  # tricot : côtes verticales + torsades
        w = nt.nodes.new('ShaderNodeTexWave')
        w.wave_type = 'BANDS'
        w.bands_direction = 'X'
        w.inputs['Scale'].default_value = 38
        w.inputs['Distortion'].default_value = 6
        w.inputs['Detail'].default_value = 3
        nt.links.new(src, w.inputs['Vector'])
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = 220
        nt.links.new(src, nz.inputs['Vector'])
        mx = nt.nodes.new('ShaderNodeMath')
        mx.operation = 'ADD'
        nt.links.new(w.outputs['Fac'], mx.inputs[0])
        nt.links.new(nz.outputs['Fac'], mx.inputs[1])
        nt.links.new(mx.outputs[0], bp.inputs['Height'])
    elif kind in ('plaster', 'stone', 'rock'):
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = {'plaster': 14, 'stone': 6, 'rock': 2.2}[kind]
        nz.inputs['Detail'].default_value = 12
        nz.inputs['Roughness'].default_value = 0.62
        nt.links.new(src, nz.inputs['Vector'])
        if kind in ('stone', 'rock'):
            vo = nt.nodes.new('ShaderNodeTexVoronoi')
            vo.inputs['Scale'].default_value = 3.5 if kind == 'stone' else 1.2
            vo.feature = 'DISTANCE_TO_EDGE' if kind == 'stone' else 'F1'
            nt.links.new(src, vo.inputs['Vector'])
            mx = nt.nodes.new('ShaderNodeMath')
            mx.operation = 'MULTIPLY_ADD'
            mx.inputs[1].default_value = 0.5
            nt.links.new(vo.outputs['Distance'], mx.inputs[0])
            nt.links.new(nz.outputs['Fac'], mx.inputs[2])
            nt.links.new(mx.outputs[0], bp.inputs['Height'])
        else:
            nt.links.new(nz.outputs['Fac'], bp.inputs['Height'])
        # variation de teinte (taches, salissures)
        cr = nt.nodes.new('ShaderNodeValToRGB')
        cr.color_ramp.elements[0].color = (color[0] * 0.72, color[1] * 0.70, color[2] * 0.66, 1)
        cr.color_ramp.elements[1].color = (*color, 1)
        cr.color_ramp.elements[0].position = 0.3
        cr.color_ramp.elements[1].position = 0.75
        nt.links.new(nz.outputs['Fac'], cr.inputs['Fac'])
        nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
    elif kind == 'wood':
        w = nt.nodes.new('ShaderNodeTexWave')
        w.wave_type = 'RINGS'
        w.inputs['Scale'].default_value = 3
        w.inputs['Distortion'].default_value = 8
        nt.links.new(src, w.inputs['Vector'])
        cr = nt.nodes.new('ShaderNodeValToRGB')
        cr.color_ramp.elements[0].color = (color[0] * 0.6, color[1] * 0.55, color[2] * 0.5, 1)
        cr.color_ramp.elements[1].color = (*color, 1)
        nt.links.new(w.outputs['Fac'], cr.inputs['Fac'])
        nt.links.new(cr.outputs['Color'], b.inputs['Base Color'])
        nt.links.new(w.outputs['Fac'], bp.inputs['Height'])
    else:  # noise / fuzz / cloth
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = {'fuzz': 400, 'cloth': 160}.get(kind, 60)
        nz.inputs['Detail'].default_value = 8
        nt.links.new(src, nz.inputs['Vector'])
        nt.links.new(nz.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])


def emission(name, color, strength):
    if name in D.materials:
        return D.materials[name]
    m = D.materials.new(name)
    nt, out = _nodes(m)
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = (*color, 1)
    e.inputs['Strength'].default_value = strength
    nt.links.new(e.outputs[0], out.inputs['Surface'])
    return m


def volume(name, density, color=(0.9, 0.92, 1.0), aniso=0.3, noise_scale=0.0):
    if name in D.materials:
        return D.materials[name]
    m = D.materials.new(name)
    nt, out = _nodes(m)
    v = nt.nodes.new('ShaderNodeVolumePrincipled')
    v.inputs['Color'].default_value = (*color, 1)
    v.inputs['Density'].default_value = density
    v.inputs['Anisotropy'].default_value = aniso
    if noise_scale:  # brume en nappes
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = noise_scale
        nz.inputs['Detail'].default_value = 4
        mp = nt.nodes.new('ShaderNodeMapRange')
        mp.inputs['From Min'].default_value = 0.35
        mp.inputs['From Max'].default_value = 0.75
        mp.inputs['To Min'].default_value = 0.0
        mp.inputs['To Max'].default_value = density * 2
        nt.links.new(nz.outputs['Fac'], mp.inputs['Value'])
        nt.links.new(mp.outputs['Result'], v.inputs['Density'])
    nt.links.new(v.outputs[0], out.inputs['Volume'])
    return m


def banded(name, base, band, bands, rough=0.6):
    """Plâtre blanc à bandes (tour du phare) : bandes = liste de (z0, z1) en mètres, coordonnées objet."""
    if name in D.materials:
        return D.materials[name]
    m = principled(name, base, rough=rough, bump='plaster', bump_strength=0.15)
    nt = m.node_tree
    b = [n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'][0]
    plaster_col = b.inputs['Base Color'].links[0].from_socket if b.inputs['Base Color'].links else None
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs['Vector'])
    fac = None
    for (z0, z1) in bands:
        g0 = nt.nodes.new('ShaderNodeMath')
        g0.operation = 'GREATER_THAN'
        g0.inputs[1].default_value = z0
        nt.links.new(sep.outputs['Z'], g0.inputs[0])
        l1 = nt.nodes.new('ShaderNodeMath')
        l1.operation = 'LESS_THAN'
        l1.inputs[1].default_value = z1
        nt.links.new(sep.outputs['Z'], l1.inputs[0])
        mul = nt.nodes.new('ShaderNodeMath')
        mul.operation = 'MULTIPLY'
        nt.links.new(g0.outputs[0], mul.inputs[0])
        nt.links.new(l1.outputs[0], mul.inputs[1])
        if fac is None:
            fac = mul
        else:
            add = nt.nodes.new('ShaderNodeMath')
            add.operation = 'MAXIMUM'
            nt.links.new(fac.outputs[0], add.inputs[0])
            nt.links.new(mul.outputs[0], add.inputs[1])
            fac = add
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    nt.links.new(fac.outputs[0], mix.inputs['Factor'])
    if plaster_col is not None:
        nt.links.new(plaster_col, mix.inputs[6])
    else:
        mix.inputs[6].default_value = (*base, 1)
    mix.inputs[7].default_value = (*band, 1)
    nt.links.new(mix.outputs[2], b.inputs['Base Color'])
    return m


def image_material(name, path, rough=0.6, emit=0.0):
    if name in D.materials:
        return D.materials[name]
    m = D.materials.new(name)
    nt, out = _nodes(m)
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    b.inputs['Roughness'].default_value = rough
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = D.images.load(path)
    nt.links.new(tex.outputs['Color'], b.inputs['Base Color'])
    if emit:
        nt.links.new(tex.outputs['Color'], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = emit
    nt.links.new(b.outputs[0], out.inputs['Surface'])
    return m


# ------------------------------------------------------------------------------------------------ primitives
def _obj(name, me, mat=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), parent=None, smooth=True,
         subsurf=0, collection=None):
    o = D.objects.new(name, me)
    (collection or C.scene.collection).objects.link(o)
    o.location, o.rotation_euler, o.scale = loc, Euler([math.radians(a) for a in rot]), scale
    if parent:
        o.parent = parent
    if mat:
        me.materials.append(mat)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    if subsurf:
        md = o.modifiers.new('sub', 'SUBSURF')
        md.levels, md.render_levels = 1, subsurf
    return o


def sphere(name, r, mat=None, seg=32, rings=16, **kw):
    me = D.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    bm.to_mesh(me)
    bm.free()
    return _obj(name, me, mat, **kw)


def capsule(name, r, length, mat=None, seg=24, axis_down=True, **kw):
    """Capsule de rayon r et de longueur totale length ; l'origine est à une extrémité (articulation),
    la capsule descend le long de -Z (axis_down) : idéal pour un membre."""
    me = D.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2 + 1, radius=r)
    half = max(length / 2 - r, 0)
    for v in bm.verts:
        v.co.z += half if v.co.z > 0 else -half
        v.co.z -= length / 2 if axis_down else -length / 2
    bm.to_mesh(me)
    bm.free()
    return _obj(name, me, mat, **kw)


def cylinder(name, r1, r2, depth, mat=None, seg=48, caps=True, base_at_zero=True, **kw):
    me = D.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=depth)
    if base_at_zero:
        for v in bm.verts:
            v.co.z += depth / 2
    bm.to_mesh(me)
    bm.free()
    return _obj(name, me, mat, smooth=kw.pop('smooth', True), **kw)


def box(name, sx, sy, sz, mat=None, bevel=0.0, **kw):
    me = D.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    bm.to_mesh(me)
    bm.free()
    o = _obj(name, me, mat, smooth=kw.pop('smooth', bevel > 0), **kw)
    if bevel:
        md = o.modifiers.new('bev', 'BEVEL')
        md.width, md.segments = bevel, 3
    return o


def torus(name, major, minor, mat=None, seg=48, mseg=16, arc=360.0, **kw):
    me = D.meshes.new(name)
    bm = bmesh.new()
    verts = []
    n = seg if arc >= 360 else seg + 1
    for i in range(n):
        a = math.radians(arc) * i / seg
        ring = []
        for j in range(mseg):
            b = 2 * math.pi * j / mseg
            x = (major + minor * math.cos(b)) * math.cos(a)
            y = (major + minor * math.cos(b)) * math.sin(a)
            z = minor * math.sin(b)
            ring.append(bm.verts.new((x, y, z)))
        verts.append(ring)
    rng = seg if arc >= 360 else seg
    for i in range(rng):
        r0, r1 = verts[i], verts[(i + 1) % n]
        for j in range(mseg):
            bm.faces.new((r0[j], r0[(j + 1) % mseg], r1[(j + 1) % mseg], r1[j]))
    bm.to_mesh(me)
    bm.free()
    return _obj(name, me, mat, **kw)


def empty(name, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, collection=None):
    o = D.objects.new(name, None)
    (collection or C.scene.collection).objects.link(o)
    o.location = loc
    o.rotation_euler = Euler([math.radians(a) for a in rot])
    if parent:
        o.parent = parent
    return o


def displace(obj, strength, size=1.0, kind='CLOUDS', seed_name='n'):
    tex = D.textures.get(seed_name) or D.textures.new(seed_name, kind)
    if kind == 'CLOUDS':
        tex.noise_scale = size
    elif kind == 'VORONOI':
        tex.noise_scale = size
    md = obj.modifiers.new('disp', 'DISPLACE')
    md.texture, md.strength = tex, strength
    return md


def look_at(obj, target):
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


# ------------------------------------------------------------------------------------------------ personnages
# Corps en « métaballes » : les formes fusionnent comme de la pâte (épaules, coudes, doigts d'un seul tenant).
# Le squelette est calculé ici (cinématique directe) : pose -> positions des éléments.
SKIN_OLD = (0.80, 0.56, 0.46)
SKIN_YOUNG = (0.84, 0.62, 0.50)
MB = 1.74  # rayon d'influence / rayon visible (seuil 0,6, raideur 2)

from mathutils import Matrix, Quaternion  # noqa: E402


def _rot(deg):
    return Euler([math.radians(a) for a in deg]).to_matrix().to_4x4()


def _meta(name, mat, collection, res=0.012):
    mb = D.metaballs.new(name)
    mb.resolution, mb.render_resolution, mb.threshold = 0.03, res, 0.6
    o = D.objects.new(name, mb)
    collection.objects.link(o)
    mb.materials.append(mat)
    return o


def _cap(mb, a, b, r):
    """Capsule de a à b (coordonnées monde), rayon visible r."""
    a, b = Vector(a), Vector(b)
    d = b - a
    el = mb.elements.new(type='CAPSULE')
    el.co = (a + b) / 2
    el.radius = r * MB
    el.size_x = max(d.length / 2, 1e-4)
    el.rotation = Vector((1, 0, 0)).rotation_difference(d.normalized()) if d.length > 1e-6 else Quaternion()
    el.stiffness = 2.0
    return el


def _ell(mb, M, size, r=None):
    """Ellipsoïde au repère M (matrice monde), demi-axes visibles size (x, y, z).
    (Pour une ellipsoïde, size_x/y/z sont des facteurs d'échelle du rayon, pas des longueurs.)"""
    m = max(size)
    el = mb.elements.new(type='ELLIPSOID')
    el.co = M.to_translation()
    el.rotation = M.to_quaternion()
    el.radius = m * MB
    el.size_x, el.size_y, el.size_z = size[0] / m, size[1] / m, size[2] / m
    el.stiffness = 2.0
    return el


def _ball(mb, pos, r):
    el = mb.elements.new(type='BALL')
    el.co = pos
    el.radius = r * MB
    el.stiffness = 2.0
    return el


class Person:
    """Personnage articulé. kind : elias, elias60, jules, jules20, pecheur, femme1, femme2."""

    def __init__(self, name, kind, collection):
        self.name, self.kind, self.coll = name, kind, collection
        old = kind in ('elias', 'pecheur', 'femme1', 'femme2')
        self.young = kind in ('jules', 'jules20')
        H = {'elias': 1.58, 'elias60': 1.70, 'jules': 1.78, 'jules20': 1.76, 'pecheur': 1.68}.get(kind, 1.56)
        self.k = k = H / 1.75
        self.belly = 1.12 if kind in ('elias', 'pecheur') else 1.0
        self.leg, self.torso_h = 0.83 * k, 0.50 * k
        self.upper, self.fore, self.thigh, self.shin = 0.29 * k, 0.26 * k, 0.43 * k, 0.40 * k
        self.sw = 0.205 * k * (1.0 if not old else 1.02)
        self.skin = principled(f'peau_{"old" if old else "young"}', SKIN_OLD if old else SKIN_YOUNG, rough=0.48,
                               sss=0.22, sss_scale=0.02, bump='noise', bump_strength=0.05)
        if kind in ('elias', 'elias60'):
            top = principled('pull_marine', (0.05, 0.08, 0.20), rough=0.85, sheen=0.5, bump='knit', bump_strength=0.55)
            legs = principled('pantalon_brun', (0.16, 0.10, 0.06), rough=0.9, sheen=0.2, bump='cloth', bump_strength=0.15)
            shoe = principled('bottes_cuir', (0.20, 0.10, 0.05), rough=0.45, coat=0.3, bump='noise', bump_strength=0.08)
        elif self.young:
            top = principled('pull_creme', (0.80, 0.72, 0.58), rough=0.85, sheen=0.5, bump='knit', bump_strength=0.55)
            legs = principled('pantalon_bleu', (0.06, 0.09, 0.17), rough=0.9, sheen=0.2, bump='cloth', bump_strength=0.15)
            shoe = principled('bottes_noires', (0.03, 0.03, 0.03), rough=0.4, coat=0.3)
        elif kind == 'pecheur':
            top = principled('cire_jaune', (0.85, 0.55, 0.05), rough=0.3, coat=0.5, bump='cloth', bump_strength=0.08)
            legs = principled('pantalon_gris', (0.18, 0.18, 0.2), rough=0.9, bump='cloth', bump_strength=0.15)
            shoe = principled('bottes_noires', (0.03, 0.03, 0.03), rough=0.4, coat=0.3)
        else:
            top = principled(f'chale_{kind}', (0.35, 0.12, 0.10) if kind == 'femme1' else (0.12, 0.20, 0.16),
                             rough=0.9, sheen=0.5, bump='knit', bump_strength=0.4)
            legs = principled('jupe_noire', (0.05, 0.05, 0.06), rough=0.9, bump='cloth', bump_strength=0.1)
            shoe = principled('bottes_noires', (0.03, 0.03, 0.03), rough=0.4, coat=0.3)
        self.m_top = _meta(f'{name}_haut', top, collection)
        self.m_legs = _meta(f'{name}_bas', legs, collection)
        self.m_boots = _meta(f'{name}_bottes', shoe, collection)
        self.m_hand = {s: _meta(f'{name}_main{s}', self.skin, collection, res=0.006) for s in ('L', 'R')}
        self.m_neck = _meta(f'{name}_cou', self.skin, collection)
        self.m_scarf = None
        if self.young:
            red = principled('echarpe_rouge', (0.42, 0.012, 0.016), rough=0.9, sheen=0.15, bump='knit', bump_strength=0.6)
            self.m_scarf = _meta(f'{name}_echarpe', red, collection)
            self.m_wrap = _meta(f'{name}_echarpe_poignet', red, collection)
        self.head = empty(f'{name}_head', collection=collection)
        self.parts = {'head': self.head}
        _head(self.parts, name, kind, self.head, self.skin, k * 1.28, collection)
        self.place((0, 0, 0), 0)
        self.set()

    def place(self, loc, rot_z):
        self.loc, self.rot_z = Vector(loc), rot_z
        return self

    def set(self, spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), hips=(0, 0, 0),
            arm_L=(0, 6, 0), arm_R=(0, 6, 0), elbow_L=8, elbow_R=8, wrist_L=(0, 0, 0), wrist_R=(0, 0, 0),
            leg_L=(0, 0, 0), leg_R=(0, 0, 0), knee_L=0, knee_R=0, curl_L=25, curl_R=25, thumb_L=20, thumb_R=20,
            scarf=(0, 0, 0), wrap_scarf=None, lids=35, brows=0, browz=0.0, smile=0.2, gaze=(0, 0), crouch=0.0):
        """arm_X = (avant, écart, torsion) en degrés ; leg_X = (avant, écart, torsion) ; coudes/genoux : flexion."""
        k = self.k
        for o in [self.m_top, self.m_legs, self.m_boots, self.m_neck, *self.m_hand.values()] + \
                ([self.m_scarf, self.m_wrap] if self.m_scarf else []):
            o.data.elements.clear()
        R = Matrix.Translation(self.loc) @ Matrix.Rotation(math.radians(self.rot_z), 4, 'Z')
        Mh = R @ Matrix.Translation((0, 0, self.leg - crouch)) @ _rot(hips)
        Ms = Mh @ Matrix.Translation((0, 0, 0.02)) @ _rot(spine)
        Mc = Ms @ Matrix.Translation((0, 0, self.torso_h * 0.5)) @ _rot(chest)
        Mn = Mc @ Matrix.Translation((0, 0, self.torso_h * 0.5)) @ _rot(neck)
        Mhd = Mn @ Matrix.Translation((0, 0, 0.04 * k)) @ _rot(head)
        self.head.matrix_world = Mhd
        b = self.belly
        top, legs = self.m_top.data, self.m_legs.data
        # buste : taille, ventre, poitrine, épaules
        _ell(top, Mh @ Matrix.Translation((0, 0, 0.10 * k)), (0.155 * k * b, 0.115 * k * b, 0.10 * k), 0.09 * k)
        _ell(top, Ms @ Matrix.Translation((0, -0.012 * b, self.torso_h * 0.32)), (0.168 * k * b, 0.128 * k * b, 0.13 * k),
             0.1 * k)
        _ell(top, Mc @ Matrix.Translation((0, 0.0, self.torso_h * 0.2)), (0.185 * k, 0.118 * k, 0.15 * k), 0.1 * k)
        # cou
        _cap(self.m_neck.data, (Mn @ Matrix.Translation((0, 0.005, -0.05))).to_translation(),
             (Mn @ Matrix.Translation((0, 0.008, 0.07 * k))).to_translation(), 0.047 * k)
        _ell(top, Mn @ Matrix.Translation((0, 0.0, -0.035)), (0.075 * k, 0.07 * k, 0.04 * k), 0.04 * k)  # col
        self.joints = {}
        for side, sx in (('L', 1), ('R', -1)):
            fw, out, tw = arm_L if side == 'L' else arm_R
            Msh = Mc @ Matrix.Translation((sx * self.sw * b ** 0.5, 0.005, self.torso_h * 0.42)) @ \
                _rot((-fw, -sx * out, sx * tw))
            el_bend = elbow_L if side == 'L' else elbow_R
            Mel = Msh @ Matrix.Translation((0, 0, -self.upper)) @ _rot((-el_bend, 0, 0))
            wr = wrist_L if side == 'L' else wrist_R
            Mwr = Mel @ Matrix.Translation((0, 0, -self.fore)) @ _rot(wr)
            self.joints[f'wrist_{side}'] = Mwr
            _ball(top, (Msh @ Matrix.Translation((0, 0, -0.02))).to_translation(), 0.058 * k)
            _cap(top, Msh.to_translation(), Mel.to_translation(), 0.056 * k)
            _cap(top, Mel.to_translation(), (Mwr @ Matrix.Translation((0, 0, 0.012))).to_translation(), 0.05 * k)
            self._hand(side, Mwr, curl_L if side == 'L' else curl_R, thumb_L if side == 'L' else thumb_R)
            if self.m_scarf and wrap_scarf == side:  # écharpe enroulée au poignet
                for i in range(8):
                    a = 2 * math.pi * i / 8
                    _ball(self.m_wrap.data, (Mwr @ Matrix.Translation((0.052 * k * math.cos(a), 0.052 * k * math.sin(a),
                                                                       0.03))).to_translation(), 0.03 * k)
            # jambes
            fwl, outl, twl = leg_L if side == 'L' else leg_R
            Mhp = Mh @ Matrix.Translation((sx * 0.092 * k, 0, 0)) @ _rot((-fwl, -sx * outl, sx * twl))
            kn = knee_L if side == 'L' else knee_R
            Mkn = Mhp @ Matrix.Translation((0, 0, -self.thigh)) @ _rot((kn, 0, 0))
            Man = Mkn @ Matrix.Translation((0, 0, -self.shin))
            _cap(legs, Mhp.to_translation(), Mkn.to_translation(), 0.078 * k)
            _cap(legs, Mkn.to_translation(), (Man @ Matrix.Translation((0, 0, 0.03))).to_translation(), 0.062 * k)
            # pied : il reste à plat (on compense l'inclinaison de la jambe)
            Mfoot = Matrix.Translation(Man.to_translation()) @ R.to_3x3().to_4x4() @ _rot((0, 0, sx * twl))
            _ell(self.m_boots.data, Mfoot @ Matrix.Translation((0, -0.045 * k, -0.035 * k)), (0.06 * k, 0.13 * k, 0.055 * k),
                 0.045 * k)
        _ell(legs, Mh @ Matrix.Translation((0, 0.005, -0.01)), (0.165 * k * b, 0.12 * k * b, 0.1 * k), 0.09 * k)
        # écharpe : un anneau autour du cou et deux pans sur la poitrine
        if self.m_scarf:
            sc = self.m_scarf.data
            for i in range(14):
                a = 2 * math.pi * i / 14
                _ball(sc, (Mn @ Matrix.Translation((0.088 * k * math.cos(a), 0.078 * k * math.sin(a) + 0.006,
                                                     -0.022 + 0.012 * math.sin(a)))).to_translation(), 0.034 * k)
            for x0, x1, ln in ((0.035, 0.05, 0.42), (-0.03, -0.045, 0.34)):
                Mt = Mn @ Matrix.Translation((x0 * k, -0.085 * k, -0.035)) @ _rot(scarf)
                mid = Mt @ Matrix.Translation(((x1 - x0) * 0.6 * k, -0.06 * k, -0.15 * k))
                end = Mt @ Matrix.Translation(((x1 - x0) * k, -0.05 * k, -ln * k))
                _cap(sc, Mt.to_translation(), mid.to_translation(), 0.031 * k)
                _cap(sc, mid.to_translation(), end.to_translation(), 0.03 * k)
        # visage
        pose(self.parts, lids=lids, brows=brows, smile=smile, gaze=gaze)
        if browz:
            for s in ('L', 'R'):
                self.parts[f'brow_{s}'].location.z = self.parts[f'brow_{s}']['z0'] + browz
        return self

    def _hand(self, side, Mwr, curl, thumb):
        k, sx = self.k * 1.08, (1 if side == 'L' else -1)
        mb = self.m_hand[side].data
        Mp = Mwr @ Matrix.Translation((0, 0, -0.05 * k))
        _ell(mb, Mp, (0.04 * k, 0.017 * k, 0.047 * k), 0.017 * k)
        for i, x in enumerate((-0.026, -0.009, 0.009, 0.026)):
            ln = (0.045, 0.05, 0.048, 0.038)[i] * k
            M1 = Mwr @ Matrix.Translation((x * k, 0, -0.092 * k)) @ _rot((-curl, 0, 0))
            M2 = M1 @ Matrix.Translation((0, 0, -ln * 0.55)) @ _rot((-curl * 1.15, 0, 0))
            M3 = M2 @ Matrix.Translation((0, 0, -ln * 0.5))
            _cap(mb, M1.to_translation(), M2.to_translation(), 0.0095 * k)
            _cap(mb, M2.to_translation(), M3.to_translation(), 0.0085 * k)
        Mt = Mwr @ Matrix.Translation((sx * -0.034 * k, -0.012 * k, -0.035 * k)) @ _rot((-thumb, 0, sx * 35))
        Mt2 = Mt @ Matrix.Translation((0, 0, -0.035 * k)) @ _rot((-thumb * 0.6, 0, 0))
        _cap(mb, Mt.to_translation(), Mt2.to_translation(), 0.0115 * k)
        _cap(mb, Mt2.to_translation(), (Mt2 @ Matrix.Translation((0, 0, -0.028 * k))).to_translation(), 0.0105 * k)

    def wrist(self, side):
        return self.joints[f'wrist_{side}']

    def head_point(self, local=(0, -0.1, 0.12)):
        return (self.head.matrix_world @ Vector(local))

    def hide(self, flag=True):
        objs = [self.m_top, self.m_legs, self.m_boots, self.m_neck, *self.m_hand.values()]
        if self.m_scarf:
            objs += [self.m_scarf, self.m_wrap]
        objs += [o for o in self.coll.objects if o.name.startswith(self.name + '_')]
        for o in objs:
            o.hide_render = flag


def _arc(name, R, r, a0, a1, mat, parent, collection, dz=0.0, seg=20, mseg=10):
    """Arc de tore dans le plan XZ (face à -Y) : a0..a1 en degrés (270 = en bas)."""
    me = D.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for i in range(seg + 1):
        a = math.radians(a0 + (a1 - a0) * i / seg)
        cx, cz = R * math.cos(a), R * math.sin(a) + dz
        taper = 0.55 + 0.45 * math.sin(math.pi * i / seg)  # bouts effilés
        ring = []
        for j in range(mseg):
            b = 2 * math.pi * j / mseg
            # cercle perpendiculaire à l'arc : direction radiale (cos a, 0, sin a) et axe Y
            ox = r * taper * math.cos(b) * math.cos(a)
            oz = r * taper * math.cos(b) * math.sin(a)
            oy = r * taper * math.sin(b)
            ring.append(bm.verts.new((cx + ox, oy, cz + oz)))
        rings.append(ring)
    for i in range(seg):
        for j in range(mseg):
            bm.faces.new((rings[i][j], rings[i][(j + 1) % mseg], rings[i + 1][(j + 1) % mseg], rings[i + 1][j]))
    bm.to_mesh(me)
    bm.free()
    return _obj(name, me, mat, parent=parent, collection=collection)


def _head(p, name, kind, head, skin, k, collection):
    old = kind in ('elias', 'pecheur', 'femme1', 'femme2')
    hr = 0.112 * k
    skull = sphere(f'{name}_crane', hr, skin, parent=head, loc=(0, 0, 0.11 * k), scale=(0.92, 1.0, 1.12), subsurf=2,
                   collection=collection)
    # mâchoire / joues
    sphere(f'{name}_joues', hr * 0.86, skin, parent=head, loc=(0, -0.018, 0.06 * k), scale=(1.0, 0.95, 0.9), subsurf=2,
           collection=collection)
    nose_s = 1.25 if old else 1.0
    sphere(f'{name}_nez', 0.021 * k * nose_s, skin, parent=head, loc=(0, -0.112 * k, 0.095 * k),
           scale=(0.85, 1.0, 1.2), subsurf=2, collection=collection)
    for sx in (1, -1):
        sphere(f'{name}_oreille_{sx}', 0.03 * k, skin, parent=head, loc=(sx * 0.103 * k, 0.005, 0.1 * k),
               scale=(0.45, 0.8, 1.15), subsurf=1, collection=collection)
    # yeux
    white = principled('blanc_oeil', (0.88, 0.86, 0.82), rough=0.25, coat=1.0)
    iris_col = {'elias': (0.30, 0.48, 0.66), 'elias60': (0.30, 0.48, 0.66), 'pecheur': (0.35, 0.40, 0.35)}.get(
        kind, (0.24, 0.13, 0.06))
    iris = principled(f'iris_{kind}', iris_col, rough=0.2, coat=1.0)
    pupil = principled('pupille', (0.01, 0.01, 0.01), rough=0.1, coat=1.0)
    lid = skin
    brow_col = (0.85, 0.84, 0.80) if kind in ('elias', 'pecheur') else (0.45, 0.45, 0.45) if kind == 'elias60' else (0.12, 0.07, 0.04)
    brow = principled(f'sourcil_{kind}', brow_col, rough=0.8, sheen=0.6, bump='fuzz', bump_strength=0.5)
    for side, sx in (('L', 1), ('R', -1)):
        ey = empty(f'{name}_eye_{side}', loc=(sx * 0.04 * k, -0.088 * k, 0.118 * k), parent=head, collection=collection)
        p[f'eye_{side}'] = ey
        sphere(f'{name}_sclere_{side}', 0.0205 * k, white, parent=ey, subsurf=1, collection=collection)
        sphere(f'{name}_iris_{side}', 0.0118 * k, iris, parent=ey, loc=(0, -0.0172 * k, 0), scale=(1, 0.35, 1),
               collection=collection)
        sphere(f'{name}_pupille_{side}', 0.0062 * k, pupil, parent=ey, loc=(0, -0.0205 * k, 0), scale=(1, 0.3, 1),
               collection=collection)
        # paupière supérieure : demi-sphère qui tourne pour fermer l'œil
        lidp = empty(f'{name}_lid_{side}', loc=(sx * 0.04 * k, -0.088 * k, 0.118 * k), parent=head, collection=collection)
        p[f'lid_{side}'] = lidp
        me = D.meshes.new(f'{name}_paupiere_{side}')
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=0.0228 * k)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.0005], context='VERTS')
        bm.to_mesh(me)
        bm.free()
        _obj(f'{name}_paupiere_{side}', me, lid, parent=lidp, collection=collection)
        # paupière inférieure (fixe, légère)
        lo = empty(f'{name}_lidlo_{side}', loc=(sx * 0.04 * k, -0.088 * k, 0.118 * k), rot=(180, 0, 0), parent=head,
                   collection=collection)
        p[f'lidlo_{side}'] = lo
        me2 = D.meshes.new(f'{name}_paupiere_bas_{side}')
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=0.0222 * k)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < 0.012 * k], context='VERTS')
        bm.to_mesh(me2)
        bm.free()
        _obj(f'{name}_paupiere_bas_{side}', me2, lid, parent=lo, collection=collection)
        bw = empty(f'{name}_brow_{side}', loc=(sx * 0.042 * k, -0.098 * k, 0.152 * k), parent=head, collection=collection)
        bw['z0'] = 0.152 * k
        p[f'brow_{side}'] = bw
        thick = 1.55 if kind in ('elias', 'elias60', 'pecheur') else 1.0
        capsule(f'{name}_sourcil_{side}', 0.008 * k * thick, 0.052 * k, brow, parent=bw, axis_down=False,
                rot=(0, 90 * sx, 0), loc=(-sx * 0.026 * k, 0, 0), subsurf=1, collection=collection)
    # bouche : petit arc sombre (sourire / tristesse)
    mouth = empty(f'{name}_mouth', loc=(0, -0.104 * k, 0.05 * k), parent=head, collection=collection)
    p['mouth'] = mouth
    lip = principled('levres', (0.36, 0.12, 0.10), rough=0.5, sss=0.2)
    p['mouth_smile'] = _arc(f'{name}_sourire', 0.022 * k, 0.0042 * k, 215, 325, lip, mouth, collection)
    p['mouth_frown'] = _arc(f'{name}_moue', 0.022 * k, 0.0042 * k, 35, 145, lip, mouth, collection, dz=-0.012 * k)
    # cheveux, barbe, casquette
    if kind in ('elias', 'elias60', 'pecheur'):
        beard_col = (0.86, 0.85, 0.82) if kind != 'elias60' else (0.48, 0.46, 0.44)
        beard = principled(f'barbe_{kind}', beard_col, rough=0.85, sheen=0.7, bump='fuzz', bump_strength=0.7)
        b = sphere(f'{name}_barbe', 0.095 * k, beard, parent=head, loc=(0, -0.035 * k, 0.035 * k), scale=(1.02, 0.85, 0.95),
                   subsurf=2, collection=collection)
        displace(b, 0.004, 0.02, seed_name='barbe_n')
        for sx in (1, -1):
            capsule(f'{name}_moustache_{sx}', 0.012 * k, 0.05 * k, beard, axis_down=False, parent=head,
                    loc=(sx * 0.006, -0.112 * k, 0.07 * k), rot=(0, -sx * 70, 0), subsurf=1, collection=collection)
        hair = principled(f'cheveux_{kind}', beard_col, rough=0.8, sheen=0.6, bump='fuzz', bump_strength=0.6)
        sphere(f'{name}_cheveux', hr * 1.04, hair, parent=head, loc=(0, 0.02, 0.1 * k), scale=(0.95, 0.98, 1.0),
               subsurf=1, collection=collection)
    if kind in ('elias', 'elias60'):
        cap = principled('casquette', (0.06, 0.08, 0.16), rough=0.9, sheen=0.4, bump='cloth', bump_strength=0.3)
        sphere(f'{name}_casquette', hr * 1.13, cap, parent=head, loc=(0, 0.0, 0.165 * k), scale=(1.0, 1.06, 0.5),
               rot=(-8, 0, 0), subsurf=2, collection=collection)
        visor = cylinder(f'{name}_visiere', 0.085 * k, 0.085 * k, 0.012, cap, parent=head, loc=(0, -0.098 * k, 0.165 * k),
                         rot=(-14, 0, 0), scale=(1.0, 0.75, 1.0), collection=collection)
        visor.modifiers.new('sub', 'SUBSURF').render_levels = 1
    if kind in ('jules', 'jules20'):
        hair = principled('cheveux_bruns', (0.10, 0.055, 0.03), rough=0.75, sheen=0.5, bump='fuzz', bump_strength=0.6)
        h = sphere(f'{name}_cheveux', hr * 1.05, hair, parent=head, loc=(0, 0.03 * k, 0.15 * k), scale=(0.97, 1.02, 0.9),
                   subsurf=2, collection=collection)
        displace(h, 0.012, 0.035, seed_name='cheveux_n')
        for i, (x, y, z, r) in enumerate([(0.03, -0.09, 0.2, 0.03), (-0.035, -0.085, 0.205, 0.028), (0.0, -0.1, 0.19, 0.025),
                                          (0.06, -0.07, 0.19, 0.026)]):
            sphere(f'{name}_meche_{i}', r * k, hair, parent=head, loc=(x * k, y * k, z * k), scale=(1.2, 0.9, 0.7),
                   subsurf=1, collection=collection)


def _hand(p, name, side, wrist, skin, k, collection):
    sx = 1 if side == 'L' else -1
    hand = empty(f'{name}_hand_{side}', parent=wrist, collection=collection)
    p[f'hand_{side}'] = hand
    box(f'{name}_paume_{side}', 0.075 * k, 0.03 * k, 0.085 * k, skin, bevel=0.012, parent=hand, loc=(0, 0, -0.045 * k),
        subsurf=2, collection=collection)
    fingers = []
    for i, x in enumerate((-0.027, -0.009, 0.009, 0.027)):
        f = empty(f'{name}_doigt_{side}{i}', loc=(x * k, 0, -0.088 * k), parent=hand, collection=collection)
        capsule(f'{name}_phal1_{side}{i}', 0.0095 * k, 0.04 * k, skin, parent=f, subsurf=1, collection=collection)
        f2 = empty(f'{name}_doigt2_{side}{i}', loc=(0, 0, -0.036 * k), parent=f, collection=collection)
        capsule(f'{name}_phal2_{side}{i}', 0.0088 * k, 0.034 * k, skin, parent=f2, subsurf=1, collection=collection)
        fingers.append((f, f2))
    p[f'fingers_{side}'] = fingers
    th = empty(f'{name}_pouce_{side}', loc=(sx * -0.035 * k, -0.012 * k, -0.035 * k), rot=(0, sx * 40, 0), parent=hand,
               collection=collection)
    capsule(f'{name}_pouce_m_{side}', 0.011 * k, 0.05 * k, skin, parent=th, subsurf=1, collection=collection)
    p[f'thumb_{side}'] = th


# ------------------------------------------------------------------------------------------------ poses
def pose(p, **joints):
    """pose(p, shoulder_L=(x, y, z), elbow_L=(..), spine=(..), head=(..), curl_L=60, lids=30, brows=-10, smile=0.5,
    gaze=(x, z))  — angles en degrés, rotations locales des articulations."""
    for key, val in joints.items():
        if key in ('curl_L', 'curl_R'):
            side = key[-1]
            for f, f2 in p[f'fingers_{side}']:
                f.rotation_euler = Euler((math.radians(val), 0, 0))
                f2.rotation_euler = Euler((math.radians(val * 1.1), 0, 0))
        elif key == 'lids':  # 0 = grand ouvert, 60 = mi-clos, 90 = fermé
            for s in ('L', 'R'):
                p[f'lid_{s}'].rotation_euler = Euler((math.radians(-95 + val), 0, 0))
        elif key == 'brows':  # >0 : intérieur relevé (tristesse, inquiétude, douceur) ; <0 : froncés
            for s, sx in (('L', 1), ('R', -1)):
                p[f'brow_{s}'].rotation_euler = Euler((0, math.radians(sx * val), 0))
        elif key == 'browz':  # hauteur des sourcils (surprise)
            for s in ('L', 'R'):
                p[f'brow_{s}'].location.z += val
        elif key == 'smile':  # -1 tristesse … 1 sourire
            p['mouth_smile'].hide_render = val < 0
            p['mouth_frown'].hide_render = val >= 0
            o = p['mouth_frown'] if val < 0 else p['mouth_smile']
            o.scale = (1.0, 1.0, 0.25 + 0.75 * abs(val))
        elif key == 'gaze':  # (gauche/droite, haut/bas) en degrés
            for s in ('L', 'R'):
                p[f'eye_{s}'].rotation_euler = Euler((math.radians(val[1]), 0, math.radians(val[0])))
        elif key == 'scarf':
            p['scarf'].rotation_euler = Euler([math.radians(a) for a in val])
        else:
            p[key].rotation_euler = Euler([math.radians(a) for a in val])


def stand(p):
    pose(p, shoulder_L=(0, 0, 6), shoulder_R=(0, 0, -6), elbow_L=(8, 0, 0), elbow_R=(8, 0, 0), curl_L=20, curl_R=20,
         lids=35, brows=0, smile=0.2, gaze=(0, 0))
