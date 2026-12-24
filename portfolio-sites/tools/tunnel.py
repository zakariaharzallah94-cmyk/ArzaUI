# blender -b -P tunnel.py -- <dossier> <vue> <largeur> <échantillons> [bosses=0|1] [peinture=noir|r,v,b nom=…] [groupes=1|exr=1]
# Atelier de carrosserie dans le noir : plafond d'hexagones allumés un par un (un groupe de lumière chacun), bosses en relief calculé.
# Voiture : maquette CarConcept (Khronos, CC-BY 4.0), chargée par pub-voiture/scene3d/auto.py.
import sys, os, math, json
A=sys.argv[sys.argv.index('--')+1:]; OUT,VUE,W,SPP=A[0],A[1],int(A[2]),int(A[3]); K=dict(a.split('=') for a in A[4:]); os.makedirs(OUT,exist_ok=True)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../pub-voiture/scene3d/auto.py')).read())
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; vl=bpy.context.view_layer
a,roues,f=charge(marque=False); caisse(a); a.rotation_euler.z=0
VUES=dict(large=((-4.5,-5.9,1.0),(.16,-.62,.93),45,1920/1080),haut=((-3.6,-7.0,1.15),(-.10,-.45,1.02),69,1080/1560),cote=((-9.6,-.25,1.25),(0,-.25,.74),62,2.1),arriere=((-4.4,5.3,1.25),(.1,.35,.72),42,1920/1080))
p,c,l,ratio=VUES[VUE]
# peinture vernie ; les bosses déforment seulement le reflet
P=K.get('peinture','noir'); base=(.0035,.0036,.004) if P=='noir' else tuple(float(x) for x in P.split(','))
m=bpy.data.materials['NMat']; b=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]; b.inputs['Base Color'].default_value=(*base,1); b.inputs['Roughness'].default_value=.42; b.inputs['Coat Weight'].default_value=1; b.inputs['Coat Roughness'].default_value=.012; b.inputs['Coat IOR'].default_value=1.62
# (x,y,z,rayon,creux) dans le repère de la scène
BOSSES=[(-1.10,-.32,.62,.15,.012),(-.60,-1.86,.78,.17,.013),(-1.06,1.10,.80,.15,.013)]
if K.get('bosses','0')=='1':
    N,L=m.node_tree.nodes,m.node_tree.links; g=N.new('ShaderNodeNewGeometry'); s=None
    for x,y,z,r,h in BOSSES:
        d=N.new('ShaderNodeVectorMath'); d.operation='DISTANCE'; L.new(g.outputs['Position'],d.inputs[0]); d.inputs[1].default_value=(x,y,z)
        q=N.new('ShaderNodeMapRange'); q.interpolation_type='SMOOTHERSTEP'; L.new(d.outputs['Value'],q.inputs[0]); q.inputs[1].default_value=0; q.inputs[2].default_value=r; q.inputs[3].default_value=-h; q.inputs[4].default_value=0
        if s is None: s=q.outputs[0]
        else: ad=N.new('ShaderNodeMath'); L.new(s,ad.inputs[0]); L.new(q.outputs[0],ad.inputs[1]); s=ad.outputs[0]
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=1; L.new(s,bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal']); L.new(bp.outputs[0],b.inputs['Coat Normal'])
GR=[]
def groupe(n): GR.append(n); vl.lightgroups.add(name=n); return n
def tube(p0,p1,ep,mat,gr):
    d=Vector(p1)-Vector(p0); bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=ep,depth=d.length); o=bpy.context.object; o.location=(Vector(p0)+Vector(p1))/2; o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); o.data.materials.append(mat); o.lightgroup=gr; return o
neon=emi('neon',(1,.985,.95),30); noir=bsdf('gaine',Base_Color=(.02,.02,.02),Roughness=.5)
R=.93; ZP=2.62; centres=[]
for j in range(6):
    for i in range(3):
        cx=(i-1)*math.sqrt(3)*R+(math.sqrt(3)*R/2 if j%2 else 0)-.35; cy=-4.75+j*1.5*R; n=groupe(f'h{j*3+i:02d}'); centres.append((cx,cy,ZP))
        q=[(cx+(R-.05)*math.sin(k*math.pi/3),cy+(R-.05)*math.cos(k*math.pi/3),ZP) for k in range(7)]
        for k in range(6): tube(q[k],q[k+1],.017,neon,n)
# mur latéral : visible seulement dans les reflets de la carrosserie (la caméra est derrière lui)
RM=.80; XM=-3.7
for j in range(6):
    cy=-.9+j*math.sqrt(3)*RM; n=groupe(f'm{j}'); cz=1.55+(RM*.75 if j%2 else -RM*.10); centres.append((XM,cy,cz))
    q=[(XM,cy+(RM-.05)*math.cos(k*math.pi/3),cz+(RM-.05)*math.sin(k*math.pi/3)) for k in range(7)]
    for k in range(6): o=tube(q[k],q[k+1],.017,neon,n); o.visible_camera=False
# phares, liseré arrière, ambiance
for n in('phares','contour','ambiance'): groupe(n)
for o in bpy.data.objects:
    if o.name.startswith('BodyHeadlights'): o.lightgroup='phares'
    if o.name.startswith(('BodyTaill','BodyTurn')) : o.lightgroup='phares'
f['phares'].inputs[1].default_value=22; f['feux'].inputs[1].default_value=9
def aire(x,y,z,sx,sy,pw,co,cible,gr):
    li=bpy.data.lights.new('l','AREA'); li.shape='RECTANGLE'; li.size,li.size_y,li.energy,li.color=sx,sy,pw,co; o=bpy.data.objects.new('l',li); sc.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(Vector(cible)-o.location).to_track_quat('-Z','Y').to_euler(); o.lightgroup=gr; return o
aire(3.4,3.6,1.6,.25,5.5,140,(.72,.84,1),(0,0,.5),'contour'); aire(-6.5,-1.5,1.5,.18,7,26,(1,.93,.84),(0,0,.5),'ambiance')
# sol de béton ciré, mur du fond
def beton(nom,clair,ru):
    m=bsdf(nom,Base_Color=(clair,)*3,Roughness=ru); N,L=m.node_tree.nodes,m.node_tree.links; b=[n for n in N if n.type=='BSDF_PRINCIPLED'][0]; t=N.new('ShaderNodeTexCoord'); z=N.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=.9; z.inputs['Detail'].default_value=9; L.new(t.outputs['Object'],z.inputs['Vector'])
    r=N.new('ShaderNodeMapRange'); L.new(z.outputs[0],r.inputs[0]); r.inputs[1].default_value=.35; r.inputs[2].default_value=.7; r.inputs[3].default_value=ru*.55; r.inputs[4].default_value=ru*1.5; L.new(r.outputs[0],b.inputs['Roughness']); return m
bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.data.materials.append(beton('sol',.018,.17))
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,9,0),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(beton('mur',.03,.6))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0,0,0,1)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; co.location=p; co.rotation_euler=(Vector(c)-Vector(p)).to_track_quat('-Z','Y').to_euler(); cam.lens=l; cam.sensor_fit='HORIZONTAL'
r=sc.render; r.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.samples=SPP; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.012; cy.max_bounces=7; cy.diffuse_bounces=2; cy.glossy_bounces=5; cy.sample_clamp_indirect=6; cy.caustics_reflective=False; r.resolution_x=W; r.resolution_y=int(round(W/ratio/2)*2)
r.threads_mode='FIXED'; r.threads=int(os.environ.get('FILS','4')); sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
# repères 2D pour la page
from bpy_extras.object_utils import world_to_camera_view as proj
bpy.context.view_layer.update(); pt=lambda q:(lambda v:[round(v.x,4),round(1-v.y,4)])(proj(sc,co,Vector(q)))
json.dump(dict(w=W,h=r.resolution_y,hex=[pt(q) for q in centres],bosses=[pt(q[:3]) for q in BOSSES]),open(f'{OUT}/{VUE}.json','w'))
nom=f"{OUT}/{VUE}{'-b' if K.get('bosses')=='1' else ''}{'' if P=='noir' else '-'+K.get('nom','teinte')}"
if 'cadre' in K:  # x0,x1,y0,y1 : seule la zone utile est calculée (bosses)
    x0,x1,y0,y1=map(float,K['cadre'].split(',')); r.use_border=True; r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=x0,x1,1-y1,1-y0
if K.get('groupes')=='1':  # une image linéaire débruitée par néon
    cy.use_denoising=False; vl.cycles.denoising_store_passes=True; vl.use_pass_combined=True
    g=bpy.data.node_groups.new('compo','CompositorNodeTree'); sc.compositing_node_group=g; r.use_compositing=True; rl=g.nodes.new('CompositorNodeRLayers'); rl.scene=sc
    fo=g.nodes.new('CompositorNodeOutputFile'); fo.directory=nom+'/'; fo.file_name=''; fo.format.media_type='IMAGE'; fo.format.file_format='OPEN_EXR'; fo.format.color_mode='RGB'; fo.format.color_depth='16'; fo.format.exr_codec='ZIP'
    so={o.name:o for o in rl.outputs}
    if not any(k.endswith('h00') for k in so): print('SORTIES',list(so))
    for n in GR:
        d=g.nodes.new('CompositorNodeDenoise'); src=next(o for k,o in so.items() if k.endswith(n)); g.links.new(src,d.inputs['Image']); g.links.new(so['Denoising Normal'],d.inputs['Normal']); g.links.new(so['Denoising Albedo'],d.inputs['Albedo'])
        fo.file_output_items.new('RGBA',n); g.links.new(d.outputs[0],fo.inputs[n])
    r.image_settings.file_format='PNG'
else:
    cy.use_denoising=True; r.image_settings.file_format='PNG'
    if K.get('exr')=='1': r.image_settings.file_format='OPEN_EXR'; r.image_settings.color_depth='16'
r.filepath=nom; bpy.ops.render.render(write_still=True); print('FAIT',nom)
