import sys, os; exec(open(os.path.dirname(os.path.abspath(__file__)) + '/auto.py').read())
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
a, roues, f = charge(); print('ROUES', [(r.name, tuple(round(x, 3) for x in r.matrix_world.translation)) for r in roues])
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.002, .003, .005, 1)
def aire(x, y, z, sx, sy, p, c, cible=(0, 0, .5)):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.energy, l.color = sx, sy, p, c; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = (Vector(cible) - o.location).to_track_quat('-Z', 'Y').to_euler(); return o
aire(0, .5, 4.2, 1.1, 6, 260, (.75, .87, 1)); aire(-4.5, 1.5, 2.2, .5, 5, 120, (.7, .85, 1)); aire(4.8, -2, 1.6, .4, 5, 90, (1, .8, .6))
bpy.ops.mesh.primitive_plane_add(size=60); s = bpy.context.object; s.data.materials.append(bsdf('sol', Base_Color=(.01, .01, .011), Roughness=.22)); s.location.z = -.0
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
r = sc.render; r.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; sc.cycles.use_denoising = True; r.resolution_x, r.resolution_y = 640, 480; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
for n, p, c, l in [('arr', (2.6, 5.6, 1.15), (0, .3, .55), 45), ('av', (-3.0, -5.4, .9), (0, -.3, .5), 45), ('dos', (0, 6.5, 1.3), (0, 0, .6), 60), ('prof', (6.5, 0, .7), (0, -.2, .55), 50)]:
    co.location = p; co.rotation_euler = (Vector(c) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); cam.lens = l; r.filepath = f'/home/user/pub3d/voiture/t_{n}.png'; bpy.ops.render.render(write_still=True)
