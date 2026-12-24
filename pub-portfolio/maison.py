# blender -b -P maison.py -- <dossier> <pose|porte> <a-b:pas> [échelle] [échantillons]
# Suite de portfolio-sites/tools/toit.py : même maison, mais images fines (60 i/s) et caméra qui entre par la porte.
import bpy, bmesh, sys, os, math, random
from mathutils import Matrix, Vector, Euler
A=sys.argv[sys.argv.index('--')+1:]; OUT=A[0]; os.makedirs(OUT,exist_ok=True)
MODE=A[1]; a_,b_=A[2].split('-'); b_,p_=(b_.split(':')+['1'])[:2]; fr=list(range(int(a_),int(b_)+1,int(p_)))
EC=float(A[3]) if len(A)>3 else 1
W=int(1252*EC); SPP=int(A[4]) if len(A)>4 else 24; NF=56
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; rnd=random.Random(4)
def mat(n,col,rough=.6,metal=0,bruit=0,ech=8,bump=0,var=0,etire=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    c=nt.nodes.new('ShaderNodeRGB'); c.outputs[0].default_value=(*col,1); s=c.outputs[0]
    if bruit or bump:
        t=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=etire or (1,1,1); nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=ech; nz.inputs['Detail'].default_value=7
        nt.links.new(t.outputs['Object'],mp.inputs[0]); 
        if var:
            oi=nt.nodes.new('ShaderNodeObjectInfo'); ad=nt.nodes.new('ShaderNodeVectorMath'); sc_=nt.nodes.new('ShaderNodeVectorMath'); sc_.operation='SCALE'; sc_.inputs[3].default_value=9
            nt.links.new(oi.outputs['Random'],sc_.inputs[0]); nt.links.new(mp.outputs[0],ad.inputs[0]); nt.links.new(sc_.outputs[0],ad.inputs[1]); nt.links.new(ad.outputs[0],nz.inputs['Vector'])
        else: nt.links.new(mp.outputs[0],nz.inputs['Vector'])
    if bruit:
        h=nt.nodes.new('ShaderNodeHueSaturation'); r=nt.nodes.new('ShaderNodeMapRange'); r.inputs[3].default_value=1-bruit; r.inputs[4].default_value=1+bruit; r.inputs[1].default_value=.3; r.inputs[2].default_value=.7
        nt.links.new(nz.outputs['Fac'] if 'Fac' in nz.outputs else nz.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],h.inputs['Value']); nt.links.new(s,h.inputs['Color']); s=h.outputs[0]
    if var:
        oi=nt.nodes.new('ShaderNodeObjectInfo'); h=nt.nodes.new('ShaderNodeHueSaturation'); r=nt.nodes.new('ShaderNodeMapRange'); r.inputs[3].default_value=1-var; r.inputs[4].default_value=1+var
        nt.links.new(oi.outputs['Random'],r.inputs[0]); nt.links.new(r.outputs[0],h.inputs['Value']); nt.links.new(s,h.inputs['Color']); s=h.outputs[0]
    nt.links.new(s,b.inputs['Base Color'])
    if bump:
        bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.01; nt.links.new(nz.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    return m
M=dict(mur=mat('mur',(.83,.80,.73),.9,bruit=.05,ech=5,bump=.25),pierre=mat('pierre',(.72,.64,.50),.85,bruit=.12,ech=9,bump=.4,var=.07),bois=mat('bois',(.60,.36,.17),.6,bruit=.22,ech=5,bump=.2,var=.14,etire=(1,9,9)),
 ecran=mat('ecran',(.60,.66,.70),.75,bruit=.05,ech=30,bump=.15),ardoise=mat('ardoise',(.030,.037,.048),.40,bruit=.30,ech=7,bump=.6,var=.55),zinc=mat('zinc',(.50,.54,.57),.38,metal=.85,bruit=.06,ech=4),
 brique=mat('brique',(.42,.13,.07),.85,bruit=.2,ech=14,bump=.4),volet=mat('volet',(.045,.16,.24),.5,bruit=.05),verre=mat('verre',(.02,.03,.04),.06),blanc=mat('blanc',(.85,.85,.83),.5),noir=mat('noir',(.02,.02,.022),.5),sol=mat('sol',(.5,.5,.5),.9))
def boite(n,dx,dy,dz,m,bev=.004):
    k=(n,m,round(dx,4),round(dy,4),round(dz,4)); me=boite.c.get(k)
    if not me:
        v=[(x*dx/2,y*dy/2,z*dz/2) for x in(-1,1) for y in(-1,1) for z in(-1,1)]; f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
        me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); me.materials.append(M[m]); boite.c[k]=me
        if bev:
            bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(bev,dx*.3,dy*.3,dz*.3),segments=2,affect='EDGES',profile=.5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new(n,me); sc.collection.objects.link(o)
    return o
boite.c={}
L,P,H,TH=6.0,4.4,2.35,math.radians(45); OV=.30; LT=L+.44; S=(P/2+OV)/math.cos(TH); zb=H-OV*math.tan(TH)+.12
def rep(cote):  # repère du versant : u (x), v (montée), n (normale) ; v=0 à l'égout
    s=-1 if cote==0 else 1; vv=Vector((0,-s*math.cos(TH),math.sin(TH))); n=Vector((0,s*math.sin(TH),math.cos(TH))); u=vv.cross(n)
    return Matrix.Translation((0,s*(P/2+OV),zb))@Matrix((u,vv,n)).transposed().to_4x4()
R=[rep(0),rep(1)]; anim=[]
def pose(o,c,u,v,n,rz=0,incl=0,t=None,dur=9,haut=1.3,tour=.9):
    b=R[c]@Matrix.Translation((u if c==0 else -u,v,n))@Euler((incl,0,rz)).to_matrix().to_4x4()
    if t is None: o.matrix_world=b
    else: anim.append((o,b,t,dur,haut,(rnd.uniform(-tour,tour),rnd.uniform(-tour,tour),rnd.uniform(-tour,tour)),rnd.uniform(-.25,.25)))
# murs
def mesh(n,v,f,m):
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); me.materials.append(M[m]); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); return o
e=.22
for y in(-P/2+e/2,P/2-e/2): o=boite('mur',L,e,H,'mur'); o.location=(0,y,H/2)
for x in(-L/2+e/2,L/2-e/2):
    o=boite('mur',e,P,H,'mur'); o.location=(x,0,H/2); hp=P/2-.02
    mesh('pignon',[(x-e/2,-hp,H),(x-e/2,hp,H),(x-e/2,0,H+hp),(x+e/2,-hp,H),(x+e/2,hp,H),(x+e/2,0,H+hp)],[(0,2,1),(3,4,5),(0,1,4,3),(1,2,5,4),(2,0,3,5)],'mur')
o=boite('plancher',L-.4,P-.4,.1,'bois'); o.location=(0,0,H-.25)
for sx in(-1,1):
    for k in range(8):
        for sy in(-1,1):
            g=.42 if k%2 else .28; g2=.28 if k%2 else .42; o=boite('chaine',g,g2,.285,'pierre',.012); o.location=(sx*(L/2-g/2+.015),sy*(P/2-g2/2+.015),.147+k*.292)
o=boite('soubassement',L+.06,P+.06,.26,'pierre',.012); o.location=(0,0,.13)
def baie(x,z,w,h,porte=False):
    y=-P/2
    for dx,dz,ww,hh in((0,h/2+.09,w+.36,.18),(0,-h/2-.06,w+.30,.12),(-w/2-.09,0,.18,h),(w/2+.09,0,.18,h)):
        if porte and dz<0: continue
        o=boite('tab',ww,.10,hh,'pierre',.01); o.location=(x+dx,y-.005,z+dz)
    if porte:
        PT=[]; o=boite('porte',w,.12,h,'volet'); o.location=(x,y+.0,z); PT.append(o)
        for i in range(5): o=boite('lame',.012,.02,h-.1,'noir',0); o.location=(x-w/2+(i+1)*w/5-(.0 if i<4 else .02),y-.052,z); PT.append(o)
        o=boite('poignee',.03,.07,.16,'zinc'); o.location=(x+w/2-.12,y-.05,z); PT.append(o); globals()['PORTE']=PT
        o=boite('seuil',w+.4,.40,.12,'pierre',.015); o.location=(x,y-.2,.06)
    else:
        o=boite('vitre',w,.02,h,'verre',0); o.location=(x,y-.004,z)
        for q,(dx,dz,ww,hh) in enumerate(((0,h/2-.03,w,.06),(0,-h/2+.03,w,.06),(-w/2+.03,0,.06,h),(w/2-.03,0,.06,h),(0,0,.07,h),(0,h/6,w,.03),(0,-h/6,w,.03))): o=boite('chassis',ww,.050-.004*q,hh,'blanc',.002); o.location=(x+dx,y-.012,z+dz)
        for s in(-1,1):
            o=boite('volet',w/2+.03,.045,h+.04,'volet'); o.location=(x+s*(w*.75+.2),y-.045,z)
            for k in(-1,1): o=boite('barre',w/2-.02,.025,.08,'volet'); o.location=(x+s*(w*.75+.2),y-.078,z+k*h*.32)
baie(-1.75,1.28,.86,1.16); baie(1.80,1.28,.86,1.16); baie(0,1.10,.92,2.08,True)
# charpente
for v,n in((.30,-.13),(S*.5,-.13),(S-.10,-.16)):
    for c in(0,1):
        if v>S-.2 and c: continue
        o=boite('panne',LT-.10,.12,.17,'bois'); pose(o,c,0,v,n) if v<S-.2 else setattr(o,'matrix_world',Matrix.Translation((0,0,zb+S*math.sin(TH)-.27)))
nc=11
for c in(0,1):
    for i in range(nc): o=boite('chevron',.075,S-.02,.10,'bois'); pose(o,c,-LT/2+.08+i*(LT-.16)/(nc-1),S/2,0)
    o=boite('egout',LT,.03,.16,'bois'); pose(o,c,0,.0,.0)
# écran déroulé, liteaux
ecr=[]
for c in(0,1):
    me=bpy.data.meshes.new('ecr'); N=40; vs=[];fs=[]
    for i in range(N+1):
        for j,vv in enumerate((0,S)): vs.append((LT*i/N,vv,.058+.004*math.sin(i*2.1)))
    for i in range(N): fs.append((2*i,2*i+2,2*i+3,2*i+1))
    me.from_pydata(vs,[],fs); me.materials.append(M['ecran']); o=bpy.data.objects.new('ecr',me); sc.collection.objects.link(o)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=1,depth=S+.04); rl=bpy.context.object; rl.data.materials.append(M['ecran']); bpy.ops.object.shade_smooth(); ecr.append((o,rl,c))
fen=(.55,1.55,1.05,2.30)  # fenêtre de toit u0,u1,v0,v1
che=(-1.95,-1.25)
T1=(3,13); T2=13; T3=22
for c in(0,1):
    for i in range(nc): o=boite('contre',.05,S-.02,.028,'bois'); pose(o,c,-LT/2+.08+i*(LT-.16)/(nc-1),S/2,.078,t=T2+i*.35,dur=6,haut=1.1,tour=.25)
    pu=.118; nr=int((S-.12)/pu)
    for r in range(nr):
        o=boite('liteau',LT-.01,.038,.026,'bois'); pose(o,c,0,.10+r*pu,.105,t=T2+3+r*.2,dur=6,haut=.9,tour=.12)
# ardoises 32 x 22, pureau 11,8 cm, joints croisés
lw=.22; nr=int((S+.02)/.118); ncol=int(round(LT/lw)); lw=LT/ncol
def ard(w): 
    k='a%.3f'%w; return boite(k,w-.004,.32,.0065,'ardoise',.0012)
for c in(0,1):
    for r in range(nr):
        v=.02+r*.118; n=ncol if r%2==0 else ncol+1
        for i in range(n):
            w=lw; u=-LT/2+lw*(i+.5) if r%2==0 else -LT/2+lw*i
            if r%2 and i==0: w=lw/2; u=-LT/2+w/2
            if r%2 and i==n-1: w=lw/2; u=LT/2-w/2
            if c==0 and fen[0]-w*.4<u<fen[1]+w*.4 and fen[2]-.02<v+.14 and v<fen[3]-.03: continue
            if che[0]-.02<u<che[1]+.02 and v>S-.42-.30 and c==1: continue
            if v+.30>S+.02: h_=.32
            t=T3+(r/nr)*18+abs(u)/LT*2.4+rnd.uniform(0,1.6)
            pose(ard(w),c,u,v+.16-.02,.140+.0,incl=-.030,rz=rnd.gauss(0,.004),t=t,dur=8,haut=rnd.uniform(1.0,2.2),tour=1.1)
# fenêtre de toit
fu,fv=(fen[0]+fen[1])/2,(fen[2]+fen[3])/2; fw,fh=fen[1]-fen[0],fen[3]-fen[2]
for du,dv,a,b,m,n,h in((0,0,fw-.12,fh-.12,'verre',.185,.02),(0,fh/2-.05,fw,.12,'zinc',.19,.07),(0,-fh/2+.05,fw,.12,'zinc',.19,.07),(-fw/2+.05,0,.10,fh,'zinc',.19,.07),(fw/2-.05,0,.10,fh,'zinc',.19,.07),(0,-fh/2-.07,fw+.12,.20,'zinc',.158,.006)):
    o=boite('fen',a,b,h,m,.006); pose(o,0,fu+du,fv+dv,n,t=41,dur=8,haut=1.5,tour=0)
# cheminée
zf=zb+S*math.sin(TH); cx=sum(che)/2
o=boite('souche',.66,.62,1.45,'brique',.01); o.location=(cx,.42,zf+.05)
for dz,s in((.80,.80),(.88,.72)): o=boite('couronne',s,s-.04,.08,'pierre',.012); o.location=(cx,.42,zf+dz)
for s in(-1,1): bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=.10,depth=.34,location=(cx+s*.16,.42,zf+1.08)); bpy.context.object.data.materials.append(M['brique']); bpy.ops.object.shade_smooth()
for r in range(18):
    o=boite('joint',.668,.628,.010,'pierre',0); o.location=(cx,.42,zf-.62+r*.075)
# faîtage zinc, gouttières
fait=[]
for c in(0,1): o=boite('faitage',LT+.05,.26,.008,'zinc',.003); fait.append((o,R[c]@Matrix.Translation((0,S+.172-.13,.168))))
bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=.035,depth=LT+.06,rotation=(0,math.pi/2,0)); o=bpy.context.object; o.data.materials.append(M['zinc']); bpy.ops.object.shade_smooth(); fait.append((o,Matrix.Translation((0,0,zf+.246))@Euler((0,math.pi/2,0)).to_matrix().to_4x4()))
for s in(-1,1):
    vs=[];fs=[];n=20
    for i in range(n+1):
        a=math.pi+math.pi*i/n
        for x in(-LT/2-.03,LT/2+.03): vs.append((x,.075*math.cos(a),.075*math.sin(a)))
    for i in range(n): fs.append((2*i,2*i+1,2*i+3,2*i+2))
    o=mesh('gouttiere',vs,fs,'zinc'); o.location=(0,s*(P/2+OV+.06),zb+.03); so=o.modifiers.new('s','SOLIDIFY'); so.thickness=.006
    for x in(L/2-.06,): 
        bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.042,depth=H-.1,location=(x,s*(P/2+.075),(H-.1)/2)); bpy.context.object.data.materials.append(M['zinc']); bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_cylinder_add(vertices=24,radius=.042,depth=.36,location=(x,s*(P/2+.20),H-.13),rotation=(s*-.95,0,0)); bpy.context.object.data.materials.append(M['zinc']); bpy.ops.object.shade_smooth()
# sol qui ne garde que l'ombre
bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.is_shadow_catcher=True
# lumière, caméra
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; sk=w.node_tree.nodes.new('ShaderNodeTexSky')
try: sk.sky_type='MULTIPLE_SCATTERING'
except Exception: pass
sk.sun_disc=False; sk.sun_elevation=math.radians(38); sk.sun_rotation=math.radians(215); w.node_tree.links.new(sk.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.062
su=bpy.data.lights.new('s','SUN'); su.energy=5.2; su.angle=.02; su.color=(1,.93,.82); so=bpy.data.objects.new('s',su); sc.collection.objects.link(so); so.rotation_euler=Euler((math.radians(48),0,math.radians(-58)))
cd=bpy.data.cameras.new('c'); cd.lens=52; co=bpy.data.objects.new('c',cd); sc.collection.objects.link(co); co.location=(-8.2,-12.4,7.4); co.rotation_euler=(Vector((.15,0,2.22))-co.location).to_track_quat('-Z','Y').to_euler(); sc.camera=co
r=sc.render; r.engine='CYCLES'; r.film_transparent=True; r.resolution_x=W; r.resolution_y=int(W*.82); r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.use_persistent_data=True; r.threads_mode='FIXED'; r.threads=int(os.environ.get('FILS','4'))
cy=sc.cycles; cy.samples=SPP; cy.use_denoising=True; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.03; cy.max_bounces=4; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.05
sm=lambda x:max(0,min(1,x)); eo=lambda x:1-(1-sm(x))**3
def image(f):
    for o,b,t,d,h,rot,dx in anim:
        k=(f-t)/d
        if k<=0: o.hide_render=True; continue
        o.hide_render=False; q=1-eo(k); o.matrix_world=Matrix.Translation((dx*q,0,h*q*1.2))@b@Euler((rot[0]*q,rot[1]*q,rot[2]*q)).to_matrix().to_4x4()@Matrix.Scale(min(1,.25+k*3),4)
    k=sm((f-T1[0])/(T1[1]-T1[0])); k=k*k*(3-2*k)
    for o,rl,c in ecr:
        o.hide_render=k<=0; rl.hide_render=not 0<k<1 and f!=0 and k>=1; x=LT*k; me=o.data
        s=max(k,.001); s1=Matrix.Diagonal((s if c==0 else -s,1,1,1)); o.matrix_world=R[c]@Matrix.Translation((-LT/2 if c==0 else LT/2,0,0))@s1
        ra=.05+.09*math.sqrt(1-k); uu=-LT/2+x; rl.matrix_world=R[c]@Matrix.Translation((uu if c==0 else -uu,S/2,.06+ra))@Euler((math.pi/2,0,0)).to_matrix().to_4x4()@Euler((0,0,-x/ra)).to_matrix().to_4x4()@Matrix.Diagonal((ra,ra,1,1))
        rl.hide_render=k>=1
    for i,(o,b) in enumerate(fait):
        k=eo((f-45-i)/8); o.hide_render=f<45+i; o.matrix_world=Matrix.Translation(((1-k)*2.2,0,(1-k)*1.5))@b

sc.render.resolution_y=int(W*.82) if MODE=='pose' else int(1920*EC)
bpy.context.view_layer.update(); P0=[(o,o.matrix_world.copy()) for o in PORTE]
if MODE=='porte':
    r.resolution_x=int(1080*EC)
    # derrière la porte : boîte noire
    o=boite('fond',3,.05,3,'noir',0); o.location=(0,-P/2+1.2,1.2)
q0=co.rotation_euler.to_quaternion(); l0=co.location.copy(); fov=36/52
def ss(x): x=sm(x); return x*x*(3-2*x)
for i in fr:
    if MODE=='pose':
        f=13+i*(55-13)/168; image(f)      # 169 images à 60 i/s = 2,8 s
    else:
        image(80); k=sm(i/62)             # 63 images à 60 i/s
        # même cadrage que le site au départ : la maison occupe 1252 px sur 1080
        e=k*k*k*(k*(6*k-15)+10); l1=Vector((0,-P/2-.62,1.12)); m=Vector((-3.2,-8.2,2.7)); l=l0*(1-e)**2+m*2*e*(1-e)+l1*e*e
        vise=Vector((.15,0,2.22)).lerp(Vector((0,-P/2,1.12)),ss(k*1.9)); co.location=l; co.rotation_euler=(vise-l).to_track_quat('-Z','Y').to_euler()
        z=1252/1080; cd.sensor_fit='HORIZONTAL'; cd.lens=52*z*(1-e)+24*e; cd.shift_y=(1-e)*-.0
        d=ss((i-40)/20)*-1.75
        ch=Matrix.Translation((-.46,-P/2,0))
        for o,b in P0: o.matrix_world=ch@Matrix.Rotation(-d if False else d*-1,4,'Z')@ch.inverted()@b
    r.filepath=f'{OUT}/{i:03d}.png'
    if not os.path.exists(r.filepath): bpy.ops.render.render(write_still=True); print('IMAGE',i,flush=True)
