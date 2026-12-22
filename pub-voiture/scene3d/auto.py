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
    mat = bsdf('NMat', Base_Color=(.0075, .0078, .0085), Roughness=.40, Specular_IOR_Level=.55, Coat_Weight=.18, Coat_Roughness=.32)
    bri = bsdf('NBrillant', Base_Color=(.004, .004, .0045), Roughness=.16, Coat_Weight=1.0, Coat_Roughness=.03)
    jante = bsdf('NJante', Base_Color=(.018, .018, .020), Roughness=.28, Metallic=.9); jante2 = bsdf('NJante2', Base_Color=(.05, .05, .055), Roughness=.22, Metallic=1.0)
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
