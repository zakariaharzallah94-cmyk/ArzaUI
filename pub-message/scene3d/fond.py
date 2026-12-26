# Fond flou : un faitout émaillé sous la fuite, chambre d'enfant, le soir. blender -b --factory-startup -P fond.py -- --echelle .5 --ech 48 --sortie /home/user/pub3d/message/fond.png
import json, os, time
ICIM = os.path.dirname(os.path.abspath(__file__)); D3 = ICIM + '/../../pub-devis/scene3d'; ICI2 = D3
src2 = open(f'{D3}/chantier.py').read().replace('os.path.dirname(os.path.abspath(__file__))', 'ICI2'); exec(src2[:src2.index('VERT = (')]); exec('def vise(' + src2.split('\ndef vise(')[1].split('\n\n')[0])
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36; cam.data.dof.use_dof = True
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; fondm = sc.world.node_tree.nodes['Background']; fondm.inputs[0].default_value = (.10, .16, .30, 1); fondm.inputs[1].default_value = .30
o = plaque('parquet', 5, 5, pbr('parquet', 'wood_floor_worn', 1.2, (.80, .62, .46), .3, .55)); o.location = (0, 0, 0)
EM = mat('email', (.80, .80, .76), .22, coat=1); BM = mat('bordm', (.78, .36, .012), .28, coat=1); NO = mat('bake', (.012, .012, .014), .34); c = tour('casserole', [(.001, .002), (.098, .002), (.106, .008), (.112, .092), (.108, .092), (.103, .012), (.001, .006)], EM, 96); j = tour('jaune', [(.0992, .0015), (.1072, .008), (.1132, .091), (.1125, .091), (.1065, .009), (.0990, .003)], BM, 96)
bm = bmesh.new(); bm.from_mesh(j.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) > 4], context='FACES_ONLY'); bm.to_mesh(j.data)
b = tour('bord', [(.106, .090), (.109, .0965), (.114, .098), (.119, .094), (.116, .088), (.110, .087)], BM, 96)
AN = []
for s_ in (1, -1):  # deux anses : avec un seul long manche, on croit voir une loupe
    for y_ in (-.030, .030): q = boite('tige', .034, .011, .012, NO, .004, 3); q.location = (s_ * .128, y_, .078); AN.append(q)
    q = boite('anse', .013, .071, .014, NO, .005, 4); q.location = (s_ * .147, 0, .079); AN.append(q)
bm = bmesh.new(); bm.from_mesh(b.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) > 4], context='FACES_ONLY'); bm.to_mesh(b.data)  # tour() ferme les deux bouts
EA = bpy.data.materials.new('eau'); EA.use_nodes = True; N, L = EA.node_tree.nodes, EA.node_tree.links; N.clear(); so = N.new('ShaderNodeOutputMaterial'); mx = N.new('ShaderNodeMixShader'); tr = N.new('ShaderNodeBsdfTransparent'); gl = N.new('ShaderNodeBsdfGlossy')
tr.inputs[0].default_value = (.70, .86, .92, 1); gl.inputs['Roughness'].default_value = .03; mx.inputs[0].default_value = .13; L.new(tr.outputs[0], mx.inputs[1]); L.new(gl.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], so.inputs[0])
e = tour('eau', [(.0005, .058), (.1052, .058)], EA, 96); e.data.polygons.foreach_set('use_smooth', [False] * len(e.data.polygons)); K = groupe('bas', c, b, e, j, *AN); pose(K, .10, .235, 0, rz=172); K.scale = (.78, .78, .78)
for i, (x, y, r_) in enumerate(((.265, .06, .011), (.285, .10, .006), (.01, .075, .008), (.215, .012, .007), (-.01, .15, .005))): g = tour(f'fl{i}', [(.0005, r_ * .28), (r_ * .6, r_ * .22), (r_, .0003)], EA, 24); g.location = (x, y, .0008)
o = plaque('tapis', 1.5, 1.1, mat('tapis', (.30, .11, .075), .95)); o.location = (-.55, .55, .004); o.rotation_euler.z = .3
COUL = [(.55, .10, .05), (.60, .36, .06), (.05, .22, .36), (.50, .44, .34)]
for i, (x, y, z, rz) in enumerate(((-.30, .34, .025, 20), (-.22, .42, .025, -14), (-.36, .45, .025, 50), (-.27, .39, .075, 8), (.42, .60, .025, 33), (-.52, .28, .025, 12))): pose(boite('cube', .05, .05, .05, mat(f'cu{i}', COUL[i % 4], .55), .004, 3), x, y, z, rz=rz)
pose(boite('lit', 2.0, .9, .26, mat('drap', (.42, .46, .56), .95), .05, 5), .75, 1.28, .20, rz=4); pose(boite('cadre', 2.06, .96, .12, mat('boisl', (.40, .26, .15), .6), .02, 3), .75, 1.28, .06, rz=4)
for k in range(9): s = bpy.data.objects.new('g', bpy.data.meshes.new('g')); bpy.data.objects.remove(s); l = tour('guirl', [(.0005, -.011), (.008, -.008), (.011, 0), (.008, .008), (.0005, .011)], (lambda q: (q.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].__setattr__('default_value', (1, .62, .28, 1)), q.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].__setattr__('default_value', 26), q)[2])(mat(f'gu{k}', (1, .7, .4), .4)), 16); l.location = (-.95 + k * .24, .84 + .06 * math.sin(k * 1.7), .34 + .03 * math.sin(k * 2.3))
lampe('AREA', -1.1, 1.2, .9, 16, (1, .60, .30), (-.2, .4, 0), .35); lampe('AREA', 1.6, -.4, 1.7, 14, (.42, .60, 1), (0, .3, 0), .8)
lampe('AREA', .30, 1.10, 1.32, .014, (.62, .78, 1), (.13, .16, .06), .12)
vise(Vector((0, -.70, 1.20)), Vector((.03, -.285, .0)), 40, 9, Vector((0, -.50, .72))); cam.location.z += 0
r = sc.render; r.engine = 'CYCLES'; ec = float(opt('echelle', .5)); r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, round(ec * 100); sc.cycles.samples = int(opt('ech', 48)); sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(opt('expo', .9)); r.filepath = opt('sortie', '/home/user/pub3d/message/fond.png'); bpy.ops.render.render(write_still=True); print('IMAGE')
