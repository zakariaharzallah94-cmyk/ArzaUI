# Voiture « Noctère » : maquette CarConcept (Khronos, CC-BY 4.0, d'après un modèle CC0 de Unity Fan), repeinte noir mat, sans logos.
import bpy, math
from mathutils import Vector, Matrix, Euler
V = '/home/user/pub3d/voiture/'
rad = math.radians


def bsdf(nom, **k):
    m = bpy.data.materials.get(nom) or bpy.data.materials.new(nom); m.use_nodes = True; N = m.node_tree.nodes; N.clear()
    b = N.new('ShaderNodeBsdfPrincipled'); o = N.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(b.outputs[0], o.inputs[0])
    for a, v in k.items():
        i = b.inputs[a.replace('_', ' ')]; i.default_value = (*v, 1) if isinstance(v, tuple) and len(v) == 3 and i.type == 'RGBA' else v
    return m


def emi(nom, c, f):
    m = bpy.data.materials.new(nom); m.use_nodes = True; N = m.node_tree.nodes; N.clear(); e = N.new('ShaderNodeEmission'); o = N.new('ShaderNodeOutputMaterial')
    m.node_tree.links.new(e.outputs[0], o.inputs[0]); e.inputs[0].default_value = (*c, 1); e.inputs[1].default_value = f; return m


def charge(feux=60, phares=30, marque=True):
    bpy.ops.import_scene.gltf(filepath=V + 'car.glb'); obs = list(bpy.context.selected_objects)
    mat = bsdf('NMat', Base_Color=(.0060, .0062, .0068), Roughness=.43, Specular_IOR_Level=.5, Coat_Weight=.18, Coat_Roughness=.27)
    bri = bsdf('NBrillant', Base_Color=(.004, .004, .0045), Roughness=.16, Coat_Weight=1.0, Coat_Roughness=.03)
    jante = bsdf('NJante', Base_Color=(.040, .040, .043), Roughness=.30, Metallic=.95); jante2 = bsdf('NJante2', Base_Color=(.11, .11, .115), Roughness=.24, Metallic=1.0)
    verre = bsdf('NVerre', Base_Color=(.006, .007, .009), Roughness=.02, Coat_Weight=1.0, Coat_Roughness=.0)
    rouge = emi('NFeux', (1, .012, .006), feux); blanc = emi('NPhares', (.86, .93, 1), phares); frein = bsdf('NFrein', Base_Color=(.30, .004, .004), Roughness=.3, Coat_Weight=.6)
    pneu = bsdf('NPneu', Base_Color=(.012, .012, .012), Roughness=.82); sombre = bsdf('NSombre', Base_Color=(.006, .006, .006), Roughness=.6)
    ch = {'Paint 1 Carmine': mat, 'Paint 2 Carmine': bri, 'Rim1': jante, 'Rim2': jante2, 'Glass': verre, 'Brakelight': rouge, 'Headlight': blanc, 'Brake': frein, 'Tireside': pneu, 'Material_2': sombre,
          'Mechanical': sombre, 'Signallight': rouge, 'Mirror': bri}
    for o in obs:
        if o.type != 'MESH': continue
        for s in o.material_slots:
            if s.material and s.material.name in ch: s.material = ch[s.material.name]
        if o.name.startswith(('Interior', 'License')): o.hide_render = True  # vitres noires : l'intérieur ne se voit pas
    a = bpy.data.objects.new('auto', None); bpy.context.scene.collection.objects.link(a)
    for o in obs:
        if o.parent is None: o.parent = a
    roues = [o for o in obs if o.name.startswith('Wheel') and o.name in ('WheelFrontL', 'WheelFrontR', 'WheelRearL', 'WheelRearR')]
    if marque:
        t = bpy.data.curves.new('nom', 'FONT'); t.body = 'NOCTÈRE'; t.size = .062; t.align_x = 'CENTER'; t.space_character = 1.9; t.extrude = .002; t.materials.append(bsdf('NLettre', Base_Color=(.55, .55, .57), Roughness=.25, Metallic=1.0))
        t.font = bpy.data.fonts.load(V + 'police.ttf'); o = bpy.data.objects.new('nom', t); bpy.context.scene.collection.objects.link(o); o.parent = a; o['nom'] = 1
    return a, roues, dict(feux=rouge.node_tree.nodes['Emission'], phares=blanc.node_tree.nodes['Emission'], corps=obs)


def tole(nom, P, F, mat, parent, ep=0, lisse_=True):
    me = bpy.data.meshes.new(nom); me.from_pydata([tuple(p) for p in P], [], [tuple(f) for f in F]); me.update(); o = bpy.data.objects.new(nom, me); bpy.context.scene.collection.objects.link(o); o.parent = parent; me.materials.append(mat)
    for p in me.polygons: p.use_smooth = lisse_
    if ep: m = o.modifiers.new('e', 'SOLIDIFY'); m.thickness = ep; m.offset = 0
    return o


def tour(nom, prof, mat, parent, n=72):
    """révolution d'un profil [(x, rayon)…] autour de l'axe X"""
    P = [(x, r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n)) for i in range(n) for x, r in prof]; m = len(prof); F = [(i * m + j, i * m + j + 1, ((i + 1) % n) * m + j + 1, ((i + 1) % n) * m + j) for i in range(n) for j in range(m - 1)]; return tole(nom, P, F, mat, parent)


def kit_sport(a):
    """aileron, diffuseur, échappements, lame avant, bas de caisse"""
    carb = bsdf('NCarbone', Base_Color=(.006, .006, .0065), Roughness=.22, Coat_Weight=1.0, Coat_Roughness=.05); mat = bpy.data.materials['NMat']; metal = bsdf('NEchap', Base_Color=(.20, .19, .185), Roughness=.24, Metallic=1.0)
    cible = bpy.data.objects['BodyRearPanelsColor1']; bpy.context.view_layer.update(); inv = cible.matrix_world.inverted()
    def arriere(x, z):
        t, p, *_ = cible.ray_cast(inv @ Vector((x, 4, z)), (inv.to_3x3() @ Vector((0, -1, 0))).normalized()); return (cible.matrix_world @ p).y if t else None
    pf = [(-.5, .0), (-.42, .30), (-.2, .52), (.05, .50), (.3, .28), (.5, .02), (.3, .02), (0, .10), (-.3, -.10)]; X = [i / 24 * 2 - 1 for i in range(25)]; P = []
    for x in X:
        k = abs(x); co = .235 * (1 - .28 * k ** 4); z0 = 1.150 - .085 * k ** 7 - .012 * k * k; y0 = 1.725 - .05 * k ** 3; an = rad(9)
        for u, v in pf: yy, zz = u * co, v * .030; P.append((x * .90, y0 + yy * math.cos(an) - zz * math.sin(an), z0 + yy * math.sin(an) + zz * math.cos(an)))
    m = len(pf); F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(24) for j in range(m)] + [tuple(range(m)), tuple(24 * m + j for j in range(m))]; tole('aileron', P, F, carb, a)
    for s in (-1, 1): tole('pylone', [(s * .40, 1.52, .955), (s * .40, 1.66, .945), (s * .40, 1.79, 1.150), (s * .40, 1.68, 1.140)], [(0, 1, 2, 3)], carb, a, .014, False)
    for i in range(7): x = (i - 3) * .15; tole('ailette', [(x, 1.45, .075), (x, 1.99 - .02 * abs(i - 3), .075), (x, 1.965 - .02 * abs(i - 3), .20), (x, 1.80, .25)], [(0, 1, 2, 3)], carb, a, .012, False)
    tole('diffuseur', [(-.62, 1.40, .085), (.62, 1.40, .085), (.58, 1.93, .235), (-.58, 1.93, .235)], [(0, 1, 2, 3)], carb, a, .012, False)
    for x in (-.135, .135):
        y = (arriere(x, .40) or 1.90) + .012; t = tour('echappement', [(0, .040), (.012, .058), (.02, .060), (.0, .063), (-.14, .063)], metal, a, 40); t.rotation_euler.z = rad(90); t.location = (x, y, .40); t2 = tour('fond', [(-.05, .001), (-.05, .045), (.004, .045)], bpy.data.materials['NSombre'], a, 32); t2.rotation_euler.z = rad(90); t2.location = (x, y, .40)
    masque(a)
    L = [i / 20 * 2 - 1 for i in range(21)]; P = []
    for x in L: f = -2.475 + .42 * abs(x) ** 3.2; P += [(x * .98, f, .098), (x * .98, f + .34, .104)]
    tole('lame', P, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(20)], carb, a, .014, False)
    for s in (-1, 1): tole('bas', [(s * 1.03, -.95, .095), (s * 1.145, -.88, .095), (s * 1.155, .60, .095), (s * 1.05, .74, .095)], [(0, 1, 2, 3)], carb, a, .016, False)


def roues_sport(a, roues):
    """pneus taille basse lisses, jantes agrandies, étriers rouges fixes, caisse abaissée"""
    pneu = bpy.data.materials['NPneu']; bpy.context.view_layer.update()
    for r in roues:
        l = .172 if 'Rear' in r.name else .140; m = r.matrix_world.copy(); m.translation.x *= 1.035; r.parent = a; r.matrix_parent_inverse = Matrix(); r.matrix_basis = m; bpy.context.view_layer.update()
        for c in list(r.children):
            if 'Rim' in c.name:
                R = max(math.hypot((c.matrix_basis @ v.co).y, (c.matrix_basis @ v.co).z) for v in c.data.vertices); k = .338 / R; c.matrix_basis = Matrix.Diagonal((1.04, k, k, 1)) @ c.matrix_basis
            elif 'Disc' in c.name: c.matrix_basis = Matrix.Diagonal((1, 1.06, 1.06, 1)) @ c.matrix_basis
            elif 'BrakePad' in c.name: m = c.matrix_world.copy(); c.parent = a; c.matrix_parent_inverse = a.matrix_world.inverted(); c.matrix_basis = m
            elif c.name.startswith('Mesh_'): c.hide_render = True
        tour('pneu', [(-l + .012, .326), (-l - .002, .340), (-l - .004, .358), (-l + .010, .377), (-l + .032, .385), (-.052, .3865), (-.050, .381), (-.042, .381), (-.040, .387), (.040, .387), (.042, .381), (.050, .381), (.052, .3865), (l - .032, .385), (l - .010, .377), (l + .004, .358), (l + .002, .340), (l - .012, .326)], pneu, r, 96)


def caisse(a):
    """caisse plus basse et plus large ; les roues restent rondes"""
    c = bpy.data.objects.new('caisse', None); bpy.context.scene.collection.objects.link(c); c.parent = a
    for o in list(a.children):
        if not o.name.startswith('Wheel') and o is not c and 'BrakePad' not in o.name: o.parent = c
    c.scale = (1.045, 1.0, .945); c.location.z = -.012


def masque(a):
    """bas du bouclier arrière en noir brillant (limite nette calculée dans la matière)"""
    m = bpy.data.materials['NMat'].copy(); m.name = 'NMatArriere'; N, L = m.node_tree.nodes, m.node_tree.links; b = [n for n in N if n.type == 'BSDF_PRINCIPLED'][0]; t = N.new('ShaderNodeTexCoord'); t.object = a; s = N.new('ShaderNodeSeparateXYZ'); L.new(t.outputs['Object'], s.inputs[0])
    def M(op, x, y=None):
        n = N.new('ShaderNodeMath'); n.operation = op
        for k, v in enumerate((x, y)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[k].default_value = v
            else: L.new(v, n.inputs[k])
        return n.outputs[0]
    h = M('SUBTRACT', .555, M('MULTIPLY', M('POWER', M('ABSOLUTE', s.outputs[0]), 3.0), .17)); f = M('MULTIPLY', M('LESS_THAN', s.outputs[2], h), M('GREATER_THAN', s.outputs[1], 1.42)); f = M('MULTIPLY', f, M('LESS_THAN', M('ABSOLUTE', s.outputs[0]), .93))
    for nom, v in (('Roughness', .14), ('Coat Weight', 1.0), ('Coat Roughness', .03)):
        r = N.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = b.inputs[nom].default_value; r.inputs['To Max'].default_value = v; L.new(f, r.inputs[0]); L.new(r.outputs[0], b.inputs[nom])
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name in ('BodyRearPanelsColor1',):
            for sl in o.material_slots:
                if sl.material and sl.material.name == 'NMat': sl.material = m
