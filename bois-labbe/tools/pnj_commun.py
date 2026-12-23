# Outils communs aux scripts Blender du personnage (bpy 4.2) : matières d'aperçu et rendu Cycles rapide.
import bpy, math, os
from mathutils import Vector, Matrix
BASE = '/home/user/pub3d/boislabbe/pnj'; RAW = BASE + '/raw'; ET = BASE + '/etapes'
TMP = '/tmp/claude-0/s/901197260382/scratchpad/pnj'
os.makedirs(ET, exist_ok=True); os.makedirs(TMP, exist_ok=True)

def vide(): bpy.ops.wm.read_factory_settings(use_empty=True)
def ouvrir(n): bpy.ops.wm.open_mainfile(filepath=f'{ET}/{n}.blend')
def garder(n): bpy.ops.wm.save_as_mainfile(filepath=f'{ET}/{n}.blend', compress=True)

def matiere(nom, coul=None, tex=None, normal=None, alpha=False, rug=.6):
    m = bpy.data.materials.get(nom) or bpy.data.materials.new(nom); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(b.outputs[0], o.inputs[0]); b.inputs['Roughness'].default_value = rug
    if coul: b.inputs['Base Color'].default_value = (*coul, 1)
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(tex, check_existing=True); nt.links.new(t.outputs[0], b.inputs['Base Color'])
        if alpha: nt.links.new(t.outputs[1], b.inputs['Alpha'])
    if normal:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(normal, check_existing=True); t.image.colorspace_settings.name = 'Non-Color'
        n = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs[0], n.inputs[1]); nt.links.new(n.outputs[0], b.inputs['Normal'])
    return m

def rendre(vues, sortie, l=420, h=760, ech=12, monde=.55):
    """vues : [(nom, position, cible, focale)] → une image par vue, assemblées côte à côte par ffmpeg"""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = ech; s.cycles.use_denoising = False; s.render.threads_mode = 'FIXED'; s.render.threads = 3
    s.cycles.max_bounces = 3; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = l, h, 100; s.view_settings.view_transform = 'Standard'
    w = s.world or bpy.data.worlds.new('m'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .55, .7, 1); w.node_tree.nodes['Background'].inputs[1].default_value = monde
    if 'soleil' not in bpy.data.objects:
        d = bpy.data.lights.new('soleil', 'SUN'); d.energy = 3; d.angle = .1; o = bpy.data.objects.new('soleil', d); s.collection.objects.link(o); o.rotation_euler = (math.radians(50), 0, math.radians(-35))
        c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(c)
    c = bpy.data.objects['cam']; s.camera = c; noms = []
    for n, p, q, f in vues:
        p, q = Vector(p), Vector(q); c.location = p; c.rotation_euler = (q - p).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = f; c.data.clip_start = .01
        s.render.filepath = f'{TMP}/_{n}.png'; bpy.ops.render.render(write_still=True); noms.append(s.render.filepath)
    os.system('ffmpeg -v error -y ' + ' '.join('-i ' + n for n in noms) + (f' -filter_complex hstack=inputs={len(noms)}' if len(noms) > 1 else '') + f' {sortie}')
VUES = [('f', (0, -3.4, 1.25), (0, 0, .93), 50), ('t', (2.4, -2.4, 1.3), (0, 0, .93), 50), ('c', (3.4, 0, 1.25), (0, 0, .93), 50), ('d', (-.9, 3.3, 1.3), (0, 0, .93), 50)]
