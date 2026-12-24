# blender -b -P appret.py -- <dossier> <largeur> <échantillons>
# Voiture de profil en apprêt gris, sur fond clair (ombre au sol en transparence), + masques des pièces (index d'objet et position).
import sys, os, math, json
A=sys.argv[sys.argv.index('--')+1:]; OUT,W,SPP=A[0],int(A[1]),int(A[2]); os.makedirs(OUT,exist_ok=True)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../pub-voiture/scene3d/auto.py')).read())
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; vl=bpy.context.view_layer
a,roues,f=charge(marque=False); caisse(a); a.rotation_euler.z=0
W_={o.name:o for o in roues}
for c in 'LR': W_['WheelFront'+c].rotation_mode=W_['WheelRear'+c].rotation_mode; W_['WheelFront'+c].rotation_euler=W_['WheelRear'+c].rotation_euler; W_['WheelFront'+c].rotation_quaternion=W_['WheelRear'+c].rotation_quaternion
b=lambda n:[x for x in bpy.data.materials[n].node_tree.nodes if x.type=='BSDF_PRINCIPLED'][0]
q=b('NMat'); q.inputs['Base Color'].default_value=(.205,.212,.222,1); q.inputs['Roughness'].default_value=.36; q.inputs['Coat Weight'].default_value=.55; q.inputs['Coat Roughness'].default_value=.16
q=b('NBrillant'); q.inputs['Base Color'].default_value=(.030,.031,.034,1); q.inputs['Roughness'].default_value=.24
q=b('NJante'); q.inputs['Base Color'].default_value=(.10,.10,.105,1); q=b('NJante2'); q.inputs['Base Color'].default_value=(.36,.36,.37,1)
f['phares'].inputs[1].default_value=3; f['feux'].inputs[1].default_value=2.2
ZONES=dict(BodyHood=1,BodyHoodTopgrill=1,BodyDoorRColor1=2,BodyDoorRColor2=2,BodyDoorRHandle01=2,BodyDoorRHandle02=2,BodyPillars=3,BodyRoofPanel=3,BodyRearPanelsColor1=4,BodyPanelsColor2=5,BodyDoorRWindow=6,BodyWindowsRearSides=6,BodyWindshield=7,BodyDoorRMirror=8,BodyDoorRMirrorColor1=8,BodyDoorRMirrorColor2=8,BodyHeadlights=9,BodyTaillights=10,BodyTurnsignalsRear=10,BodyTaillightsPanels=10,WheelFrontRRim=11,WheelRearRRim=12,WheelFrontRBrakeDisc=11,WheelFrontRBrakePad=11,WheelRearRBrakeDisc=12,WheelRearRBrakePad=12,BodyRearwindow=13,Mesh_91=14,Mesh_95=14)
for o in bpy.data.objects: o.pass_index=ZONES.get(o.name,0)
def aire(x,y,z,sx,sy,pw,cible,co=(1,1,1)):
    li=bpy.data.lights.new('l','AREA'); li.shape='RECTANGLE'; li.size,li.size_y,li.energy,li.color=sx,sy,pw,co; o=bpy.data.objects.new('l',li); sc.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(Vector(cible)-o.location).to_track_quat('-Z','Y').to_euler(); return o
aire(-2.6,-.2,4.2,1.5,7.5,300,(-.3,-.2,.5)); aire(-7.5,-3.6,1.5,2.6,1.6,85,(0,-.4,.5),(.93,.97,1)); aire(-6.5,4.6,1.9,1.4,2.2,70,(0,1.0,.6),(1,.95,.88)); aire(3.2,0,2.6,1.2,6,120,(0,0,1.0))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.82,.86,.90,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
bpy.ops.mesh.primitive_plane_add(size=80); s=bpy.context.object; s.data.materials.append(bsdf('sol',Base_Color=(.7,.7,.7),Roughness=.6)); s.is_shadow_catcher=True
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; co.location=(-15,-.24,1.35); co.rotation_euler=(Vector((0,-.24,.56))-co.location).to_track_quat('-Z','Y').to_euler(); cam.lens=101; cam.sensor_fit='HORIZONTAL'
r=sc.render; r.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=SPP; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.012; cy.max_bounces=6; cy.sample_clamp_indirect=6; cy.caustics_reflective=False; r.film_transparent=True; r.resolution_x=W; r.resolution_y=int(round(W/2.75/2)*2)
r.threads_mode='FIXED'; r.threads=int(os.environ.get('FILS','4')); sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.05
cy.use_denoising=True; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.filepath=OUT+'/cote'; bpy.ops.render.render(write_still=True)
# masques : 1 échantillon, sans débruitage ni ombre
s.hide_render=True; cy.use_denoising=False; cy.samples=1; cy.use_adaptive_sampling=False; cy.pixel_filter_type='BOX'; cy.filter_width=.01; vl.use_pass_object_index=True; vl.use_pass_position=True; vl.use_pass_normal=True
g=bpy.data.node_groups.new('compo','CompositorNodeTree'); sc.compositing_node_group=g; r.use_compositing=True; rl=g.nodes.new('CompositorNodeRLayers'); rl.scene=sc; fo=g.nodes.new('CompositorNodeOutputFile'); fo.directory=OUT+'/masques/'; fo.file_name=''; fo.format.media_type='IMAGE'; fo.format.file_format='OPEN_EXR'; fo.format.color_mode='RGB'; fo.format.color_depth='32'
so={o.name:o for o in rl.outputs}
for n,k,t in(('id','Object Index','FLOAT'),('pos','Position','VECTOR'),('nor','Normal','VECTOR')): fo.file_output_items.new(t,n); g.links.new(so[k],fo.inputs[n])
r.filepath=OUT+'/m'; bpy.ops.render.render(write_still=True); print('FAIT')
