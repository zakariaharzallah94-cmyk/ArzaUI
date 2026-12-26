# Fond flou : une bassine émaillée sous la fuite, chambre d'enfant, le soir. blender -b --factory-startup -P fond.py -- --echelle .5 --ech 48 --sortie /home/user/pub3d/message/fond.png
import json, os, time
ICIM = os.path.dirname(os.path.abspath(__file__)); D3 = ICIM + '/../../pub-devis/scene3d'; ICI2 = D3
src2 = open(f'{D3}/chantier.py').read().replace('os.path.dirname(os.path.abspath(__file__))', 'ICI2'); exec(src2[:src2.index('VERT = (')]); exec('def vise(' + src2.split('\ndef vise(')[1].split('\n\n')[0])
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36; cam.data.dof.use_dof = True
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; fondm = sc.world.node_tree.nodes['Background']; fondm.inputs[0].default_value = (.10, .16, .30, 1); fondm.inputs[1].default_value = .30
o = plaque('parquet', 5, 5, pbr('parquet', 'wood_floor_worn', 1.2, (.80, .62, .46), .3, .55)); o.location = (0, 0, 0)
EM = mat('email', (.82, .82, .78), .16, coat=1); c = tour('bassine', [(.001, .002), (.085, .002), (.094, .008), (.118, .090), (.114, .090), (.091, .012), (.001, .006)], EM, 96)
b = tour('bord', [(.112, .088), (.115, .0945), (.121, .096), (.127, .092), (.124, .086), (.117, .085)], mat('bordm', (.012, .035, .13), .18, coat=1), 96)
bm = bmesh.new(); bm.from_mesh(b.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) > 4], context='FACES_ONLY'); bm.to_mesh(b.data)  # tour() ferme les deux bouts
EA = bpy.data.materials.new('eau'); EA.use_nodes = True; N, L = EA.node_tree.nodes, EA.node_tree.links; N.clear(); so = N.new('ShaderNodeOutputMaterial'); mx = N.new('ShaderNodeMixShader'); tr = N.new('ShaderNodeBsdfTransparent'); gl = N.new('ShaderNodeBsdfGlossy')
tr.inputs[0].default_value = (.72, .88, .95, 1); gl.inputs['Roughness'].default_value = .03; mx.inputs[0].default_value = .13; L.new(tr.outputs[0], mx.inputs[1]); L.new(gl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], so.inputs[0])
e = tour('eau', [(.0005, .064), (.1062, .064)], EA, 96); e.data.polygons.foreach_set('use_smooth', [False] * len(e.data.polygons)); K = groupe('bas', c, b, e); pose(K, .13, .16, 0, rz=0)
for i, (x, y, r_) in enumerate(((.265, .06, .011), (.285, .10, .006), (.01, .075, .008), (.215, .012, .007), (-.01, .15, .005))): g = tour(f'fl{i}', [(.0005, r_ * .28), (r_ * .6, r_ * .22), (r_, .0003)], EA, 24); g.location = (x, y, .0008)
o = plaque('tapis', 1.5, 1.1, mat('tapis', (.30, .11, .075), .95)); o.location = (-.55, .55, .004); o.rotation_euler.z = .3
COUL = [(.55, .10, .05), (.60, .36, .06), (.05, .22, .36), (.50, .44, .34)]
for i, (x, y, z, rz) in enumerate(((-.30, .34, .025, 20), (-.22, .42, .025, -14), (-.36, .45, .025, 50), (-.27, .39, .075, 8), (.42, .60, .025, 33), (-.52, .28, .025, 12))): pose(boite('cube', .05, .05, .05, mat(f'cu{i}', COUL[i % 4], .55), .004, 3), x, y, z, rz=rz)
pose(boite('lit', 2.0, .9, .26, mat('drap', (.42, .46, .56), .95), .05, 5), .75, 1.28, .20, rz=4); pose(boite('cadre', 2.06, .96, .12, mat('boisl', (.40, .26, .15), .6), .02, 3), .75, 1.28, .06, rz=4)
for k in range(9): s = bpy.data.objects.new('g', bpy.data.meshes.new('g')); bpy.data.objects.remove(s); l = tour('guirl', [(.0005, -.011), (.008, -.008), (.011, 0), (.008, .008), (.0005, .011)], (lambda q: (q.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].__setattr__('default_value', (1, .62, .28, 1)), q.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].__setattr__('default_value', 26), q)[2])(mat(f'gu{k}', (1, .7, .4), .4)), 16); l.location = (-.95 + k * .24, .84 + .06 * math.sin(k * 1.7), .34 + .03 * math.sin(k * 2.3))
lampe('AREA', -1.1, 1.2, .9, 16, (1, .60, .30), (-.2, .4, 0), .35); lampe('AREA', 1.6, -.4, 1.7, 14, (.42, .60, 1), (0, .3, 0), .8)
lampe('AREA', .30, 1.10, 1.32, .035, (.62, .78, 1), (.13, .16, .06), .12)
vise(Vector((0, -.70, 1.20)), Vector((.03, -.285, .0)), 40, 4.6, Vector((0, -.50, .72))); cam.location.z += 0
r = sc.render; r.engine = 'CYCLES'; ec = float(opt('echelle', .5)); r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, round(ec * 100); sc.cycles.samples = int(opt('ech', 48)); sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(opt('expo', .9)); r.filepath = opt('sortie', '/home/user/pub3d/message/fond.png'); bpy.ops.render.render(write_still=True); print('IMAGE')
