# Séquences 3D : blender -b -P film3d.py -- <seq> <images a-b:pas ou liste> <largeur> <échantillons> <dossier> [gout]
import sys; sys.path.insert(0,'/home/user/pub3d/flonflon')
from scene import *
seq,ims,larg,ech,dos,*opt=sys.argv[sys.argv.index('--')+1:]
FPS=60
def dc(u): return 1-(1-u)**3
def io(u): return 4*u**3 if u<.5 else 1-(-2*u+2)**3/2
def ln(u): return u
def expo(u): return 1 if u>=1 else 1-2**(-10*u)
def acc(u): return u**3
def K(t,cles):
    # cles : (temps, valeur[, courbe vers cette clé])
    if t<=cles[0][0]: return np.array(cles[0][1],float)
    for a,b in zip(cles,cles[1:]):
        if t<=b[0]: u=(t-a[0])/(b[0]-a[0]); e=(b[2] if len(b)>2 else io)(u); return np.array(a[1],float)*(1-e)+np.array(b[1],float)*e
    return np.array(cles[-1][1],float)
def ressort(t,amp,f=3.2,d=5): return 0 if t<0 else amp*math.exp(-d*t)*math.sin(2*math.pi*f*t)
def rot(o,x,y,z,spin=0):
    # inclinaison dans le repère de l'écran, puis rotation propre autour de l'axe de la canette
    q=(Matrix.Rotation(math.radians(y),4,'Y')@Matrix.Rotation(math.radians(x),4,'X')@Matrix.Rotation(math.radians(z),4,'Z')@Matrix.Rotation(math.radians(spin),4,'Z')).to_quaternion()
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=q
def pivot(c):
    p=bpy.data.objects.new('pivot',None); bpy.context.scene.collection.objects.link(p); c.parent=p; c.location=(0,0,-7); return p
def orbite(cam,dist,az,el,cible=(0,0,0),roulis=0):
    a,e=math.radians(az),math.radians(el); c=Vector(cible); vise(cam,c+Vector((math.sin(a)*math.cos(e)*dist,-math.cos(a)*math.cos(e)*dist,math.sin(e)*dist)),c,math.radians(roulis))
def liste(s):
    if ':' in s or '-' in s: a,_,p=s.partition(':'); a,b=a.split('-'); return list(range(int(a),int(b)+1,int(p or 1)))
    return [int(x) for x in s.split(',')]
# rythme du montage : temps du film -> temps de la scène (arrêt sur image et plongée resserrés, liste de l'offre tenue plus longtemps) ; les mêmes nombres sont dans Film.tsx et son.py
RYTHME=[(0,0),(.5,.8),(4.65,4.95),(5.85,6.75),(7,7.9),(8.1,9.6),(25.1,26.6),(27.5,27.5),(40,40)]
def scene(t):
    for (a,x),(b,y) in zip(RYTHME,RYTHME[1:]):
        if t<b: return x+(t-a)*(y-x)/(b-a)
def rythme(t): return scene(t) if seq=='S1' else scene(t+22.5)-24 if seq=='S5' else t
def rend(pose,objs,images,flou=.5):
    import os,time
    s=bpy.context.scene; os.makedirs(dos,exist_ok=True); sortie(s,int(larg),int(int(larg)*16/9),int(ech),'WEBP')
    s.render.use_motion_blur=flou>0; s.render.motion_blur_shutter=flou; s.render.motion_blur_position='CENTER'; s.render.use_persistent_data=os.environ.get('PERS')=='1'
    for f in images:
        o=f'{dos}/{f:04d}.webp'
        if os.path.exists(o): continue
        open(o+'.t','w').close(); t0=time.time()
        for x in objs:
            if x.animation_data: x.animation_data_clear()
            if x.data and getattr(x.data,'animation_data',None): x.data.animation_data_clear()
        for k,d in ((1,-.5),(2,0),(3,.5)):
            pose(rythme((f+d)/FPS))
            for x in objs:
                x.keyframe_insert('location',frame=k); x.keyframe_insert('rotation_quaternion' if x.rotation_mode=='QUATERNION' else 'rotation_euler',frame=k); x.keyframe_insert('scale',frame=k)
        s.frame_set(2); s.render.filepath=o; bpy.ops.render.render(write_still=True); os.remove(o+'.t'); print(f'IMAGE {seq} {f} {time.time()-t0:.1f}s',flush=True)

s=vide(); cam=camera(85)
if seq.startswith('S1'):
    # 0 à 9,6 s : ouverture, changement de goût, temps figé, plongée
    T_POP,T_SCR,T_GO,T_STOP,T_REP,T_MAC=.80,2.75,4.15,4.95,6.75,7.05
    g=opt[0]; c=canette(g if g=='citron' else 'sanguinem',1.0); p=pivot(c); studio(g,1.0,(0,0,0))
    # rondelles de l'accueil : position, rayon, angles, vitesse de rotation, parallaxe
    H=[((-5.0,5,-.6),2.1,(72,18,20),14,1.2),((5.3,7,1.4),2.3,(98,-30,40),-18,1.1),((4.9,-7,-7.4),2.4,(66,-32,10),20,1.7),((-4.6,-5,-7.8),1.5,(110,34,70),-24,1.5)]
    RH=[(rondelle(g,R,R*.16,i in(1,)),*h) for i,h in enumerate(H) for R in [h[1]]]
    # éclatement : directions réparties autour de la canette
    rg=np.random.default_rng(5); B=[]
    dirs=[(-5.4,3.5,5.6),(5.5,2.5,6.2),(-5.2,-6,-1.0),(5.0,-8,-3.6),(-4.4,5,-6.6),(4.6,6,.8),(-1.6,-11,7.4),(1.4,9,9.0),(2.0,-9,-8.4)]
    for i,d in enumerate(dirs):
        R=[2.3,1.9,1.7,2.0,2.4,2.2,1.15,1.7,1.4][i]; B.append((rondelle(g,R,R*.16,i in(1,4,6)),Vector(d),rg.uniform(-60,60,3)+np.array([80,0,0]),rg.uniform(90,200)*rg.choice([-1,1])))
    W=eau(); G=[]
    for i in range(46):
        bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=3,radius=1); me=bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free(); me.materials.append(W)
        for q in me.polygons: q.use_smooth=True
        o=bpy.data.objects.new('g',me); s.collection.objects.link(o); a=rg.uniform(0,2*math.pi); r=rg.uniform(3.4,8.5); k=rg.choice([.09,.14,.2,.32],p=[.4,.3,.2,.1])
        G.append((o,Vector((math.cos(a)*r*.62,rg.uniform(-9,7),math.sin(a)*r)),k*np.array([rg.uniform(.8,1.1),rg.uniform(.8,1.1),rg.uniform(1,1.5)]),rg.uniform(0,360)))
    def pose(t):
        ouvrir(c,min(max((t-(T_POP-.30))/.75,0),1))
        fr=math.exp(-((t-.62)/.17)**2)*1.5  # frémissement avant l'ouverture
        tr=T_MAC
        loc=K(t,[(0,(0,0,-3.1)),(T_POP,(0,0,-3.2),ln),(T_SCR,(0,0,-3.0),io),(T_GO,(0,0,-2.6),io),(T_GO+.35,(0,0,-1.5),dc),(T_REP,(0,0,-1.7),ln),(T_MAC+.6,(0,0,0),io)])
        loc=loc+np.array([.05*math.sin(t*61)*fr,0,ressort(t-T_POP,-.55)+ressort(t-T_GO,.5,2.2,5)])
        tx=K(t,[(0,(21,-8,0)),(T_SCR,(19,-5,0),ln),(T_GO,(6,7,0),io),(T_STOP,(9,-6,0),dc),(T_REP,(9,-6,0)),(T_MAC+.9,(0,0,0),io)])
        spin=K(t,[(0,-4),(T_SCR,5,ln),(T_GO+.1,176,io),(T_STOP,183,dc),(T_REP,184,ln),(T_MAC+.85,352,io),(8.25,358,ln),(8.95,361,io),(9.6,364,ln)])
        rot(p,tx[0]+ressort(t-T_POP,5),tx[1]+fr*math.sin(t*75),0,-spin); p.location=loc
        # caméra
        az=K(t,[(T_STOP,0),(T_REP,-38,lambda u:.5-.5*math.cos(math.pi*u)),(T_MAC+.55,0,io)]); el=K(t,[(0,8),(T_GO,6),(T_STOP,4),(T_REP,13),(T_MAC+.6,2)])
        di=K(t,[(0,54),(T_SCR,53,ln),(T_GO,57),(T_STOP,55,dc),(T_REP,52),(T_MAC+.85,14.5,io),(8.25,14.0,ln),(8.95,25.5,io),(9.6,24.6,ln)])
        ci=K(t,[(T_MAC,(0,0,0)),(T_MAC+.85,(-.2,0,2.0),io),(8.25,(.15,0,1.0),ln),(8.95,(0,0,.35),io),(9.6,(0,0,.25),ln)])
        orbite(cam,float(di),float(az),float(el),ci,float(K(t,[(T_STOP,0),(T_REP,5),(T_MAC+.6,0)])))
        # accueil : dérive lente, puis monte avec la page
        sc=float(K(t,[(T_SCR,0),(T_GO+.05,1,io)]))
        pop=max(t-T_POP,0); po=1-math.exp(-5*pop)
        for o,l,R,a,v,par in RH:
            o.location=Vector(l)*(1+.10*po)+Vector((0,0,.18*math.sin(t*1.3+R*7)+sc*22*par)); rot(o,a[0]+v*.5*t,a[1]+v*.3*t,a[2],v*t+40*po)
        # éclatement, arrêt, reprise
        def e(t):
            if t<T_GO-.05: return -1,0
            if t<T_STOP: return 1-(1-(t-T_GO+.05)/(T_STOP-T_GO+.05))**2.4,0
            if t<T_REP: return 1+.012*(t-T_STOP),0
            return 1.02+(t-T_REP)*2.3,(t-T_REP)
        q,ch=e(t)
        for o,d,a,v in B:
            o.location=d*max(q,0)*1.0+Vector((0,0,-32*ch*ch)); o.scale=(1,)*3 if q>.03 else (.001,)*3; rot(o,a[0]+v*q*.5,a[1]+v*.3*q,a[2],v*q)
        for o,d,k,a in G:
            o.location=d*max(q,0)*1.05+Vector((0,0,-36*ch*ch)); o.scale=tuple(k*(1 if q>.05 else .001)); rot(o,a,a*.6,0,0)
    objs=[p,cam,bpy.data.objects[c['ax']],bpy.data.objects[c['pv']]]+[x[0] for x in RH]+[x[0] for x in B]+[x[0] for x in G]
    for x in (bpy.data.objects[c['ax']],bpy.data.objects[c['pv']]): x.rotation_mode='XYZ'
    rend(pose,objs,liste(ims))

def monde(gs):
    # couleur du décor : mélange pondéré de plusieurs goûts
    r=[n for n in s.world.node_tree.nodes if n.type=='VALTORGB'][0].color_ramp.elements
    f=sum(np.array(COUL[g][0])*w for g,w in gs); c=sum(np.array(COUL[g][1])*w for g,w in gs)
    r[0].color=(*(f*.32),1); r[1].color=(*c,1)
def etiquette(c,m):
    for o in c.children:
        if o.name.startswith('corps'): o.data.materials[0]=m
def passe(m,spin0,spin,part_debut=True):
    # nouvelle étiquette posée au fur et à mesure que le bord passe derrière la canette (rotation croissante = vers la gauche)
    n=m.node_tree.nodes; n['debut'].outputs[0].default_value=(.25+.5+spin0/360)%1; n['part'].outputs[0].default_value=max(0,min(1.0001,(spin-spin0)/360))

if seq=='S2':
    # 0 à 1,45 s : tour sec qui chasse les gouttes, puis l'étiquette se déroule à plat
    c=canette('sanguinem',1.0); p=pivot(c); studio('sanguine',1.0,(0,0,0)); ouvrir(c,1)
    N=140; L=2*math.pi*2.9; nz=40; me=bpy.data.meshes.new('feuille'); V=[(0,0,0)]*((N+1)*(nz+1)); F=[(j*(N+1)+i,j*(N+1)+i+1,(j+1)*(N+1)+i+1,(j+1)*(N+1)+i) for j in range(nz) for i in range(N)]
    me.from_pydata(V,[],F); uv=me.uv_layers.new(name='uv')
    for l in me.loops: i,j=l.vertex_index%(N+1),l.vertex_index//(N+1); uv.data[l.index].uv=(.25-.5+i/N,j/nz)
    for q in me.polygons: q.use_smooth=True
    fe=bpy.data.objects.new('feuille',me); s.collection.objects.link(fe); fe.parent=c; me.materials.append(encre('sanguinem'))
    fa=fe.modifiers.new('ep','SOLIDIFY'); fa.thickness=.02; fa.offset=1; dos_,_=matiere('dos',Base_Color=(.92,.86,.78,1),Metallic=.2,Roughness=.45); me.materials.append(dos_); fa.material_offset=1
    nu=alu(.24); corps=[o for o in c.children if o.name.startswith('corps')][0]; go=[o for o in c.children if o.name.startswith('gouttes')][0]; enc=corps.data.materials[0]
    def feuille(q,t):
        co=np.zeros(((N+1)*(nz+1),3)); s_=np.linspace(-L/2,L/2,N+1); R=2.905
        k=(1-q)/R; bord=np.abs(s_)/(L/2)
        # les bords traînent un peu : courbure plus forte aux extrémités pendant le mouvement
        kk=k*(1+.55*np.sin(math.pi*q)*(bord**2)); th=np.zeros(N+1); ds=L/N; m_=N//2
        for i in range(m_+1,N+1): th[i]=th[i-1]+(kk[i]+kk[i-1])/2*ds
        for i in range(m_-1,-1,-1): th[i]=th[i+1]-(kk[i]+kk[i+1])/2*ds
        x=np.zeros(N+1); y=np.zeros(N+1)
        for i in range(m_+1,N+1): a=(th[i]+th[i-1])/2; x[i]=x[i-1]+math.cos(a)*ds; y[i]=y[i-1]+math.sin(a)*ds
        for i in range(m_-1,-1,-1): a=(th[i]+th[i+1])/2; x[i]=x[i+1]-math.cos(a)*ds; y[i]=y[i+1]-math.sin(a)*ds
        for j in range(nz+1): z=ZB+(ZH-ZB)*j/nz; co[j*(N+1):(j+1)*(N+1)]=np.c_[x,y-R-.03,np.full(N+1,z)]
        me.vertices.foreach_set('co',co.ravel()); me.update()
    def pose(t):
        sp=K(t,[(0,4),(.46,364,io),(1.3,360,io)]); q=float(K(t,[(.42,0),(1.32,1,lambda u:.5-.5*math.cos(math.pi*u))]))
        rot(p,0,0,0,-float(sp)+ (0)); p.location=(0,0,ressort(t-.42,.25))
        go.hide_render=t>.2; dec=t>.33; fe.hide_render=not dec; corps.data.materials[0]=nu if dec else enc
        feuille(q,t)
        d=float(K(t,[(0,24.6),(.10,24.2,ln),(.62,50,io),(.80,50.5,ln),(1.45,33.59,io)])); el=float(K(t,[(0,2),(.6,14,io),(1.4,0,io)])); az=float(K(t,[(.05,0),(.62,-24,io),(1.42,0,io)])); cz=float(K(t,[(0,.25),(1.4,-.15,io)])); orbite(cam,d,az,el,(0,0,cz))
    rend(pose,[p,cam],liste(ims),.5)

if seq=='S3':
    # 0 à 3,1 s : la canette sort, change deux fois de goût, puis saute hors du cadre
    c=canette('sanguine',1.0); p=pivot(c); studio('sanguine',1.0,(0,0,0)); ouvrir(c,0)
    m1,m2=encre2('sanguine','vert'),encre2('vert','citron'); C1,C2,ST=.95,1.80,2.62
    def pose(t):
        sp=float(K(t,[(0,-300),(.62,-5,dc),(C1,2,ln),(C1+.58,357,io),(C2,363,ln),(C2+.58,717,io),(ST,723,ln),(3.1,900,acc)]))
        z=float(K(t,[(0,-22),(.50,1.9,dc),(.66,1.2,io)]))
        for k in (C1,C2):
            u=(t-k)/.58
            if 0<u<1: z+=1.5*math.sin(math.pi*u)
            z+=ressort(t-k-.58,-.5,4,8)
        if t>ST: u=t-ST; z+=-.9*math.sin(min(u/.16,1)*math.pi)*(u<.16)+max(0,u-.14)*70*max(0,u-.14)**.35
        w=max(math.sin(math.pi*max(0,min(1,(t-k)/.58))) for k in (C1,C2))
        rot(p,8,-5+9*w*math.sin(t*3),0,-sp); p.location=(0,0,z)
        etiquette(c,m1 if t<C2-.02 else m2); passe(m1,2,sp); passe(m2,363,sp)
        a=float(K(t,[(C1+.1,0),(C1+.45,1)])); b=float(K(t,[(C2+.1,0),(C2+.45,1)])); monde([('sanguine',1-a),('vert',a*(1-b)),('citron',a*b)])
        orbite(cam,60,0,6)
    rend(pose,[p,cam],liste(ims))

if seq=='S4':
    # 0 à 2,1 s : vue de dessus, six canettes tombent dans la caisse, qui se referme
    studio('citron',.8,(0,0,22)); monde([('citron',.34),('sanguine',.22),('vert',.44)])
    for o in s.objects:
        if o.name=='haut': o.visible_glossy=False
        if o.name in('gauche','droite'): o.location.z=34; o.data.energy*=1.5; o.rotation_euler=(Vector((0,0,13))-o.location).to_track_quat('-Z','Y').to_euler()
        if o.type=='LIGHT' and o.name=='face': o.location=(0,-30,70); o.rotation_euler=(Vector((0,0,14))-o.location).to_track_quat('-Z','Y').to_euler()
    kr,_=matiere('kraft',Base_Color=(.72,.52,.33,1),Roughness=.75); kb,bb=matiere('imprime',Roughness=.7,Specular_IOR_Level=.12)
    ti=noeud(kb,'ShaderNodeTexImage'); ti.image=img('boite.png'); lien(kb,ti.outputs[0],bb.inputs[0])
    BX,BY,BZ=6.2,9.2,14.75; caisse=bpy.data.objects.new('caisse',None); s.collection.objects.link(caisse); caisse.rotation_mode='QUATERNION'
    def panneau(nom,co,uvs,m):
        me=bpy.data.meshes.new(nom); me.from_pydata(co,[],[(0,1,2,3)]); u=me.uv_layers.new(name='uv')
        for l,w in zip(u.data,uvs): l.uv=w
        o=bpy.data.objects.new(nom,me); s.collection.objects.link(o); me.materials.append(m); me.materials.append(kr); so=o.modifiers.new('e','SOLIDIFY'); so.thickness=.16; so.offset=-1; so.material_offset=1; so.material_offset_rim=1
        bv=o.modifiers.new('b','BEVEL'); bv.width=.03; bv.segments=2; return o
    for x0,y0,x1,y1 in ((-BX,-BY,BX,-BY),(BX,-BY,BX,BY),(BX,BY,-BX,BY),(-BX,BY,-BX,-BY)):
        w=panneau('mur',[(x0,y0,0),(x1,y1,0),(x1,y1,BZ),(x0,y0,BZ)],[(0,0)]*4,kr); w.parent=caisse
    f=panneau('sol',[(-BX,-BY,0),(BX,-BY,0),(BX,BY,0),(-BX,BY,0)],[(0,0)]*4,kr); f.parent=caisse
    V_=[]
    def volet(nom,loc,co,uvs,axe,sens,m=kb):
        a=bpy.data.objects.new(nom+'-axe',None); s.collection.objects.link(a); a.parent=caisse; a.location=loc; o=panneau(nom,co,uvs,m); o.parent=a; V_.append((a,axe,sens)); return a
    H2=5.4
    volet('haut',(0,BY,BZ),[(-BX+.1,0,0),(-BX+.1,-H2,0),(BX-.1,-H2,0),(BX-.1,0,0)],[(0,0)]*4,'x',-1,kr); volet('bas',(0,-BY,BZ),[(-BX+.1,H2,0),(-BX+.1,0,0),(BX-.1,0,0),(BX-.1,H2,0)],[(0,0)]*4,'x',1,kr)
    volet('gauche',(-BX,0,BZ+.18),[(0,-BY,0),(BX,-BY,0),(BX,BY,0),(0,BY,0)],[(0,0),(.5,0),(.5,1),(0,1)],'y',-1); volet('droite',(BX,0,BZ+.18),[(-BX,-BY,0),(0,-BY,0),(0,BY,0),(-BX,BY,0)],[(.5,0),(1,0),(1,1),(.5,1)],'y',1)
    A_=[.24,.47,.67,.84,.98,1.10]; ordre=[(0,0,'citron'),(1,2,'sanguine'),(1,1,'vert'),(0,2,'vert'),(1,0,'sanguine'),(0,1,'citron')]; CN=[]
    rg=np.random.default_rng(3)
    for i,(cx,cy,g) in enumerate(ordre):
        c=canette(g,.35,i+1); ouvrir(c,0); q=pivot(c); CN.append((q,(-3.02+6.04*cx,-6.04+6.04*cy,7.1),float(rg.uniform(-40,40)),A_[i]))
    def pose(t):
        ch=sum(ressort(t-a-.0,-.30,7,11) for a in A_); caisse.location=(0,0,ch*2.2); rot(caisse,0,0,sum(ressort(t-a,(.9,-.9)[i%2],6,9) for i,a in enumerate(A_)))
        for q,l,r,a in CN:
            u=a-t; z=l[2]+(78*(u/.34)**1.15 if u>0 else abs(ressort(-u,.9,4.5,12))); w=max(0,u)
            q.location=(l[0]*(1+w*.5),l[1]*(1+w*.5),z+ch*2.2); rot(q,55*min(1,w*3),38*min(1,w*3)*(1 if l[0]>0 else -1),0,r+420*w)
        q1=float(K(t,[(1.22,0),(1.50,1)])); q2=float(K(t,[(1.34,0),(1.68,1)]))
        for k,(a,axe,sn) in enumerate(V_):
            v=q1 if k<2 else q2; ang=math.radians((1-v)*(202 if k<2 else 196)+ressort(t-(1.5 if k<2 else 1.68),5,5,11)*(1 if v>=1 else 0)); a.rotation_mode='XYZ'
            if axe=='x': a.rotation_euler=(-sn*ang*-1,0,0) if False else (sn*ang,0,0)
            else: a.rotation_euler=(0,sn*ang,0)
        d=float(K(t,[(0,100),(1.2,97,io),(2.1,94,io)])); cam.location=(0,0,14.8+d*.86); cam.rotation_mode='QUATERNION'; cam.rotation_quaternion=(1,0,0,0)
    rend(pose,[caisse,cam]+[q[0] for q in CN]+[v[0] for v in V_],liste(ims))

if seq=='S5':
    # 0 à 6,6 s : les sites tournent autour de la canette, elle freine sur ARZA, puis redevient celle de l'accueil
    D=6.6; T1,T2=1.25,5.25; c=canette('arza',1.0); p=pivot(c); studio('citron',1.0,(0,0,0)); ouvrir(c,0); m1,m2=encre2('sites','arza'),encre2('arza','citron')
    H=[((-5.0,5,-.6),2.1,(72,18,20),14,1.2),((5.3,7,1.4),2.3,(98,-30,40),-18,1.1),((4.9,-7,-7.4),2.4,(66,-32,10),20,1.7),((-4.6,-5,-7.8),1.5,(110,34,70),-24,1.5)]
    RH=[(rondelle('citron',R,R*.16,i in(1,)),*h) for i,h in enumerate(H) for R in [h[1]]]
    def pose(t):
        sp=float(K(t,[(0,-1420),(T1,-6,lambda u:1-(1-u)**2.6),(T2,7,ln),(D-.12,356,io),(D,356,ln)]))
        q=float(K(t,[(T2,0),(D-.05,1,io)])); z=K(t,[(0,-2.3),(T2,-2.3),(D-.05,-3.1,io)])+(1.6*math.sin(math.pi*max(0,min(1,(t-T2)/(D-.05-T2)))))
        rot(p,float(K(t,[(0,6),(T1,9,io),(T2,9),(D-.05,21,io)]))+ressort(t-T1+.25,2.2,2.2,4),float(K(t,[(0,0),(T1,-4,io),(T2,-3),(D-.05,-8,io)])),0,-sp); p.location=(0,0,float(z))
        etiquette(c,m1 if t<T2-.02 else m2); passe(m1,-560,sp); passe(m2,7,sp)
        orbite(cam,float(K(t,[(0,56),(T1,53,io),(T2,51.5,ln),(D-.05,54,io)])),0,float(K(t,[(0,4),(T2,5),(D-.05,8,io)])))
        for i,(o,l,R,a,v,par) in enumerate(RH):
            u=float(K(t,[(T2+.25+.06*i,0),(D-.08+.02*i,1,dc)])) if i<3 else float(K(t,[(T2+.4,0),(D-.02,1,dc)])); tt=t-D
            o.location=Vector(l)+Vector((0,0,.18*math.sin(tt*1.3+R*7)))+Vector((l[0]*1.7,0,-6))*(1-u); rot(o,a[0]+v*.5*tt-160*(1-u),a[1]+v*.3*tt,a[2],v*tt)
    rend(pose,[p,cam]+[x[0] for x in RH],liste(ims))
