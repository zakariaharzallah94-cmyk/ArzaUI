# Canette « Flonflon » modelée en code : tout est ici (géométrie, matières, lumière). Unités : 1 = 1 cm.
import bpy, bmesh, math, random, sys
import numpy as np
from mathutils import Vector, Matrix, Euler
T='/home/user/pub3d/flonflon/tex/'
ZB,ZH=.35,13.35            # bas et haut de la zone imprimée
COUL={'citron':((1,.72,.22),(1,.93,.72)),'sanguine':((1,.30,.18),(1,.78,.66)),'vert':((.16,.55,.28),(.80,.95,.78)),'arza':((.5,.42,.6),(.9,.8,.6))}

def vide():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles
    c.device='CPU'; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_input_passes='RGB_ALBEDO_NORMAL'
    c.max_bounces=8; c.transmission_bounces=6; c.glossy_bounces=4; c.diffuse_bounces=2; c.transparent_max_bounces=8
    c.caustics_reflective=c.caustics_refractive=False; c.sample_clamp_indirect=4; c.use_adaptive_sampling=True; c.adaptive_threshold=.03
    s.render.film_transparent=True; s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.look='None'
    s.render.use_persistent_data=True
    return s

def noeud(m,t,**k):
    n=m.node_tree.nodes.new(t)
    for a,b in k.items(): setattr(n,a,b)
    return n
def matiere(nom,**k):
    m=bpy.data.materials.new(nom); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m,b
def lien(m,a,b): m.node_tree.links.new(a,b)
def img(f,nc=False):
    i=bpy.data.images.load(T+f,check_existing=True)
    if nc: i.colorspace_settings.name='Non-Color'
    return i

def alu(rug=.2):
    m,b=matiere('alu',Base_Color=(.86,.87,.89,1),Metallic=1,Roughness=rug)
    tc=noeud(m,'ShaderNodeTexCoord'); mp=noeud(m,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=(3,90,3)
    ns=noeud(m,'ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=4; bp=noeud(m,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.05
    lien(m,tc.outputs['Object'],mp.inputs[0]); lien(m,mp.outputs[0],ns.inputs['Vector']); lien(m,ns.outputs['Factor' if 'Factor' in ns.outputs else 'Fac'],bp.inputs['Height']); lien(m,bp.outputs[0],b.inputs['Normal'])
    return m
def encre2(g1,g2):
    m,b=matiere(f'encre-{g1}-{g2}',Metallic=.28,Roughness=.3,Coat_Weight=.55,Coat_Roughness=.07)
    t1,t2=[noeud(m,'ShaderNodeTexImage') for _ in 'ab']; t1.image,t2.image=img(f'eti-{g1}.png'),img(f'eti-{g2}.png')
    uv=noeud(m,'ShaderNodeUVMap'); uv.uv_map='uv'; sp=noeud(m,'ShaderNodeSeparateXYZ'); lien(m,uv.outputs[0],sp.inputs[0])
    d=noeud(m,'ShaderNodeValue'); d.name='debut'; s=noeud(m,'ShaderNodeValue'); s.name='part'
    a=noeud(m,'ShaderNodeMath',operation='SUBTRACT'); f=noeud(m,'ShaderNodeMath',operation='FLOORED_MODULO'); f.inputs[1].default_value=1; l=noeud(m,'ShaderNodeMath',operation='LESS_THAN')
    lien(m,sp.outputs[0],a.inputs[0]); lien(m,d.outputs[0],a.inputs[1]); lien(m,a.outputs[0],f.inputs[0]); lien(m,f.outputs[0],l.inputs[0]); lien(m,s.outputs[0],l.inputs[1])
    x=noeud(m,'ShaderNodeMix',data_type='RGBA'); lien(m,l.outputs[0],x.inputs['Factor'] if False else x.inputs[0]); lien(m,t1.outputs[0],x.inputs[6]); lien(m,t2.outputs[0],x.inputs[7]); lien(m,x.outputs[2],b.inputs['Base Color']); return m
def encre(gout):
    m,b=matiere('encre-'+gout,Metallic=.28,Roughness=.3,Coat_Weight=.55,Coat_Roughness=.07)
    t=noeud(m,'ShaderNodeTexImage'); t.image=img(f'eti-{gout}.png'); t.name='eti'; t.extension='REPEAT'
    lien(m,t.outputs[0],b.inputs['Base Color']); return m
def eau():
    m,b=matiere('eau',Base_Color=(1,1,1,1),Roughness=.0,IOR=1.33,Transmission_Weight=1)
    lp=noeud(m,'ShaderNodeLightPath'); tr=noeud(m,'ShaderNodeBsdfTransparent'); mx=noeud(m,'ShaderNodeMixShader')
    ma=noeud(m,'ShaderNodeMath',operation='MAXIMUM'); lien(m,lp.outputs['Is Shadow Ray'],ma.inputs[0]); lien(m,lp.outputs['Is Diffuse Ray'],ma.inputs[1])
    lien(m,ma.outputs[0],mx.inputs[0]); lien(m,b.outputs[0],mx.inputs[1]); lien(m,tr.outputs[0],mx.inputs[2]); lien(m,mx.outputs[0],m.node_tree.nodes['Material Output'].inputs[0]); return m

def tourne(nom,pts,mat,n=192,uv=False,lisse=True):
    bm=bmesh.new(); L=bm.loops.layers.uv.new('uv'); V=[]
    for r,z in pts: V.append([bm.verts.new((r*math.sin(2*math.pi*i/n),-r*math.cos(2*math.pi*i/n),z)) for i in range(n)])
    for j in range(len(pts)-1):
        for i in range(n):
            f=bm.faces.new((V[j][i],V[j][(i+1)%n],V[j+1][(i+1)%n],V[j+1][i])); f.smooth=lisse
            if uv:
                for l,(ii,z) in zip(f.loops,((i,pts[j][1]),(i+1,pts[j][1]),(i+1,pts[j+1][1]),(i,pts[j+1][1]))): l[L].uv=(.25+ii/n,(z-ZB)/(ZH-ZB))
    me=bpy.data.meshes.new(nom); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(nom,me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(mat); return o
def arrondi(P,k=6):
    # congés simples : Catmull-Rom entre les points
    P=np.array(P,float); out=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
        for u in np.linspace(0,1,k,endpoint=False): out.append(.5*((2*b)+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3))
    return [tuple(p) for p in out]+[tuple(P[-1])]
def plat(nom,contours,mat,ep=.02,bis=.012,z=0,k=3):
    cu=bpy.data.curves.new(nom,'CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=ep; cu.bevel_depth=bis; cu.bevel_resolution=k
    for c in contours:
        s=cu.splines.new('POLY'); s.points.add(len(c)-1); s.use_cyclic_u=True
        for p,(x,y) in zip(s.points,c): p.co=(x,y,0,1)
    o=bpy.data.objects.new(nom,cu); bpy.context.scene.collection.objects.link(o); o.data.materials.append(mat); o.location.z=z; return o
def ov(cx,cy,a,b,n=72,p=2.0):
    return [(cx+a*math.copysign(abs(math.cos(t))**(2/p),math.cos(t)),cy+b*math.copysign(abs(math.sin(t))**(2/p),math.sin(t))) for t in np.linspace(0,2*math.pi,n,endpoint=False)]

def canette(gout='citron',gouttes=1.0,graine=1,ouvrable=True):
    r=bpy.data.objects.new('canette',None); bpy.context.scene.collection.objects.link(r)
    A,E,W=alu(),encre(gout),eau(); O=[]
    corps=arrondi([(2.42,.02),(2.52,.10),(2.60,.24)],4)[:-1]+arrondi([(2.60,.24),(2.78,.62),(2.885,.98),(2.90,1.35)],8)[:-1]+[(2.90,z) for z in np.linspace(1.35,12.05,24)][:-1]+arrondi([(2.90,12.05),(2.875,12.35),(2.76,12.78),(2.63,13.12),(2.585,13.35)],8)
    O.append(tourne('corps',corps,E,uv=True))
    O.append(tourne('fond',arrondi([(0,.95),(1.2,.78),(2.05,.32),(2.28,.03),(2.36,-.01),(2.42,.02)],6),A))
    O.append(tourne('sertis',arrondi([(2.585,13.35),(2.58,13.52),(2.60,13.60),(2.72,13.66),(2.745,13.78),(2.745,13.95),(2.70,14.05),(2.62,14.06),(2.56,14.0),(2.54,13.85)],5)[:-1]+arrondi([(2.54,13.85),(2.47,13.45),(2.40,13.34),(2.31,13.36),(2.26,13.5),(2.22,13.58)],5),A))
    O.append(plat('couvercle',[ov(0,0,2.235,2.235,128),ov(0,-1.12,.92,.74,72,2.3)],A,.012,.02,13.575))
    # bourrelet autour de l'ouverture
    b=plat('levre',[ov(0,-1.12,1.0,.82,72,2.3),ov(0,-1.12,.93,.75,72,2.3)],A,.01,.03,13.60); O.append(b)
    liq,_=matiere('limonade',Base_Color=(.95,.78,.30,1) if gout!='sanguine' else (.9,.25,.12,1),Roughness=.06,Coat_Weight=1); O.append(tourne('liquide',[(0,13.0),(2.3,13.0)],liq,64))
    noir,_=matiere('ombre',Base_Color=(.16,.15,.14,1),Metallic=1,Roughness=.45); O.append(tourne('interieur',[(2.3,12.8),(2.3,13.5)],noir,64))
    # opercule, charnière du côté de la languette
    pv=bpy.data.objects.new('opercule-axe',None); bpy.context.scene.collection.objects.link(pv); pv.location=(0,-.42,13.565); O.append(pv)
    op=plat('opercule',[ov(0,-.70,.885,.705,72,2.3)],A,.008,.014,0); op.parent=pv
    # languette
    ax=bpy.data.objects.new('languette-axe',None); bpy.context.scene.collection.objects.link(ax); ax.location=(0,-.12,13.70); O.append(ax)
    ex=[(.80*math.sin(t)*(1 if math.cos(t)>0 else 1.02),.62+1.12*(-math.cos(t))*(1.0)) for t in np.linspace(0,2*math.pi,72,endpoint=False)]
    la=plat('languette',[ex,ov(0,1.02,.50,.42,48,2.4),ov(0,-.02,.2,.12,32)],A,.028,.034,0); la.parent=ax
    rv=tourne('rivet',arrondi([(.24,13.58),(.24,13.74),(.20,13.79),(0,13.80)],4),A,32); O.append(rv)
    if gouttes:
        rg=np.random.default_rng(graine); pris=[]; VV,FF=[],[]; nv=0; base={}
        for sub in (2,3):
            bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); bm.verts.index_update()
            base[sub]=(np.array([v.co[:] for v in bm.verts]),np.array([[v.index for v in f.verts] for f in bm.faces])); bm.free()
        zc,rc=[p[1] for p in corps],[p[0] for p in corps]
        def goutte(th,z,t,al):
            nonlocal nv
            rr=2.9 if 1.35<z<12.05 else np.interp(z,zc,rc); v,f=base[3 if t>.075 else 2]; d=rg.uniform(-.12,.12,2)
            p=v*(t*(1+d[0]),t*.62,t*al*(1+d[1])); p[:,1]+=.12*t-rr; p[:,2]+=z; c_,s_=math.cos(th),math.sin(th)
            VV.append(np.c_[p[:,0]*c_-p[:,1]*s_,p[:,0]*s_+p[:,1]*c_,p[:,2]]); FF.append(f+nv); nv+=len(v)
        N=int(1500*gouttes); Q=np.zeros((N,3))
        for _ in range(60000):
            i=len(pris)
            if i>=N: break
            t=(.19 if i<30 else .115 if i<140 else .06 if i<480 else .03)*rg.uniform(.75,1.25)
            th=rg.uniform(0,2*math.pi); z=.9+rg.beta(1.25,1.0)*11.9; x=th*2.9; q=Q[:min(i,700)]
            if len(q) and np.any((np.abs(z-q[:,1])<1.25*(t+q[:,2]))&(np.abs(x-q[:,0])<1.25*(t+q[:,2]))): continue
            Q[i]=(x,z,t); pris.append(1); goutte(th,z,t,rg.uniform(1.0,1.35) if t>.07 else 1)
        # coulures : grosse goutte au bout d'une fine traînée de perles
        for _ in range(int(9*gouttes)):
            th=rg.uniform(0,2*math.pi); z=rg.uniform(3,10.5); t=rg.uniform(.13,.17); goutte(th,z,t,1.35); zz=z
            for q in range(rg.integers(7,16)): zz+=rg.uniform(.10,.24); goutte(th+rg.normal(0,.006),zz,rg.uniform(.022,.045),1.6)
        me=bpy.data.meshes.new('gouttes'); me.from_pydata(np.concatenate(VV).tolist(),[],np.concatenate(FF).tolist())
        for p in me.polygons: p.use_smooth=True
        go=bpy.data.objects.new('gouttes',me); bpy.context.scene.collection.objects.link(go); me.materials.append(W); O.append(go)
    for o in O:
        if o.parent is None: o.parent=r
    r['ax']=ax.name; r['pv']=pv.name
    return r
def ouvrir(r,q):
    # q de 0 à 1 : la languette se lève, perce l'opercule, puis se rabat
    ax,pv=bpy.data.objects[r['ax']],bpy.data.objects[r['pv']]
    lv=math.sin(min(q/.55,1)*math.pi/2)*66 if q<.62 else 66-(66-9)*(((q-.62)/.38)**2*(3-2*(q-.62)/.38))
    ax.rotation_euler.x=math.radians(lv); pv.rotation_euler.x=math.radians(112*max(0,min(1,(q-.14)/.40))**1.4)

def rondelle(gout,R=2.6,ep=.42,moitie=False):
    m,b=matiere('rond-'+gout,Roughness=.24,Coat_Weight=.7,Coat_Roughness=.06,Subsurface_Weight=0,Subsurface_Scale=.35)
    t=noeud(m,'ShaderNodeTexImage'); t.image=img(f'rond-{gout}.png'); h=noeud(m,'ShaderNodeTexImage'); h.image=img(f'rond-{gout}-h.png',True)
    bp=noeud(m,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.55; bp.inputs['Distance'].default_value=.12
    lien(m,t.outputs[0],b.inputs['Base Color']); lien(m,h.outputs[0],bp.inputs['Height']); lien(m,bp.outputs[0],b.inputs['Normal'])
    tr=noeud(m,'ShaderNodeBsdfTranslucent'); mx=noeud(m,'ShaderNodeMixShader'); mx.inputs[0].default_value=.38; lien(m,t.outputs[0],tr.inputs[0])
    lien(m,b.outputs[0],mx.inputs[1]); lien(m,tr.outputs[0],mx.inputs[2]); lien(m,mx.outputs[0],m.node_tree.nodes['Material Output'].inputs[0])
    n=128; bm=bmesh.new(); L=bm.loops.layers.uv.new('uv'); pr=[(0,-ep/2),(R*.5,-ep/2),(R*.9,-ep/2),(R*.965,-ep*.46),(R*.99,-ep*.3),(R,0),(R*.99,ep*.3),(R*.965,ep*.46),(R*.9,ep/2),(R*.5,ep/2),(0,ep/2)]
    A=math.pi if moitie else 2*math.pi; ni=n//2 if moitie else n; V=[]
    for r,z in pr: V.append([bm.verts.new((r*math.cos(A*i/ni),r*math.sin(A*i/ni),z)) for i in range(ni+1 if moitie else ni)])
    for j in range(len(pr)-1):
        for i in range(ni):
            i2=i+1 if moitie else (i+1)%ni
            f=bm.faces.new((V[j][i],V[j][i2],V[j+1][i2],V[j+1][i])) if pr[j][0] and pr[j+1][0] else bm.faces.new((V[j][i],V[j][i2],V[j+1][i2]) if not pr[j+1][0] or pr[j][0] else (V[j][i],V[j+1][i2],V[j+1][i]))
            f.smooth=True
            for l in f.loops: q=l.vert.co; l[L].uv=(.5+q.x/R*.497,.5+q.y/R*.497)
    if moitie:
        f=[bm.verts.new((s*r,0,z)) for s,l in((1,pr),(-1,pr[::-1])) for r,z in l if r or s>0]
        fa=bm.faces.new(f); fa.material_index=1
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); me=bpy.data.meshes.new('rond'); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new('rond',me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
    if moitie:
        ch,_=matiere('chair-'+gout,Base_Color={'citron':(.95,.62,.10,1),'sanguine':(.72,.05,.03,1),'vert':(.42,.62,.08,1)}[gout],Roughness=.2,Coat_Weight=.8,Subsurface_Weight=0,Subsurface_Scale=.3); me.materials.append(ch)
    return o

def aire(nom,loc,cible,sx,sy,p,coul=(1,1,1),spec=True):
    l=bpy.data.lights.new(nom,'AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=p; l.color=coul
    o=bpy.data.objects.new(nom,l); bpy.context.scene.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(cible)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_glossy=spec; o.visible_camera=False; return o
def studio(gout,force=1.0,centre=(0,0,7)):
    c=Vector(centre)
    def a(n,l,*k,**q): return aire(n,c+Vector(l),centre,*k,**q)
    a('gauche',(-15,-9,3),3.2,26,2600*force); a('droite',(17,-6,1),6,26,1900*force); a('haut',(0,-3,19),16,10,1500*force); a('dos-g',(-11,13,5),4,24,2200*force); a('dos-d',(12,12,4),3,24,2000*force)
    a('face',(0,-26,6),18,18,3000*force,spec=False)
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']
    f,cl=COUL[gout]; tc=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); ra=nt.nodes.new('ShaderNodeValToRGB')
    ra.color_ramp.elements[0].position=.30; ra.color_ramp.elements[0].color=(*[q*.32 for q in f],1); ra.color_ramp.elements[1].position=.8; ra.color_ramp.elements[1].color=(*cl,1)
    mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1; nt.links.new(tc.outputs['Generated'],sp.inputs[0]); nt.links.new(sp.outputs[2],mr.inputs[0]); nt.links.new(mr.outputs[0],ra.inputs[0]); nt.links.new(ra.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.55
def camera(focale=85):
    cd=bpy.data.cameras.new('cam'); cd.sensor_fit='VERTICAL'; cd.sensor_height=36; cd.lens=focale; cd.clip_end=500
    o=bpy.data.objects.new('cam',cd); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera=o; return o
def vise(cam,pos,cible,roulis=0):
    cam.location=pos; q=(Vector(cible)-Vector(pos)).to_track_quat('-Z','Y'); cam.rotation_mode='QUATERNION'; cam.rotation_quaternion=q@Euler((0,0,roulis)).to_quaternion()
def sortie(s,l,h,ech,fmt='PNG'):
    s.render.resolution_x,s.render.resolution_y,s.render.resolution_percentage=l,h,100; s.cycles.samples=ech; k=s.cycles; k.max_bounces,k.glossy_bounces,k.transmission_bounces,k.diffuse_bounces,k.transparent_max_bounces=6,3,4,1,6
    s.render.image_settings.file_format=fmt; s.render.image_settings.color_mode='RGBA'
    if fmt=='WEBP': s.render.image_settings.quality=92
