# blender -b -P coupe.py -- <dossier> <largeur> <échantillons> [couche…]
# Coupe de toit (sarking) en six couches, vue orthographique : chaque couche est une image, la page les écarte.
# <n>-f.png = toit fermé (ombre des couches du dessus), <n>-o.png = couche seule, <n> de 1 (ardoises) à 6 (chevrons). echelle.json : pixels par mètre d'écart.
import sys, os
_A=sys.argv[sys.argv.index('--')+1:]; SORTIE=_A[0]; NUM=[int(x) for x in _A[3:]] or [1,2,3,4,5,6]
sys.argv=sys.argv[:sys.argv.index('--')+1]+[SORTIE,'large','soleil',_A[1],_A[2]]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'pluie.py')).read().split('TH=math.radians(47)')[0].replace('c=a.mel(li,c,(.23,.235,.16))',''))
U,V=2.64,2.36; PEN=math.radians(27); BASE=Matrix.Rotation(math.radians(0),4,'Z')@Matrix.Rotation(PEN,4,'X')@Matrix.Translation((-U/2,-V/2,0))
def bois(nom,c0,c1,ech=1.0,sens=(26,26,1.6)):
    m=Mat(nom); v=m.vec(ech,True,sens); f=m.bruit(v,1.0,9); g=m.bruit(m.vec(ech,True,(3,3,1.2)),1.3,4); c=m.mel(m.plage(f,.32,.70,0,1),c0,c1); c=m.mel(m.plage(g,.55,.8,0,.35),c,tuple(x*.55 for x in c0)); m.col(c); m.rug(.62); m.bosse(f,.25,.002); M[nom]=m.m
bois('sapin',(.50,.31,.155),(.66,.46,.26),1.0,(1.4,34,34)); bois('sapinv',(.49,.30,.15),(.65,.45,.25),1.0,(34,1.4,34)); bois('douglas',(.40,.20,.095),(.60,.34,.17),1.0,(26,1.1,26))
i=Mat('fibre'); w=monde(i); n1=i.bruit(i.vec(1,True,(90,14,90)),1.4,10); n2=i.bruit(i.vec(1),7,5); i.col(i.mel(n2,i.mel(n1,(.20,.115,.055),(.47,.315,.175)),(.36,.235,.125))); i.rug(.95); i.bosse(n1,.75,.006); M['fibre']=i.m
e=Mat('ecran'); w=e.vec(1); tr=e.bruit(e.vec(1,True,(420,420,1)),1.5,2); e.col(e.mel(tr,(.075,.115,.165),(.105,.155,.215))); e.rug(.55); e.bosse(tr,.12,.001); M['ecran']=e.m
x=Mat('inox'); x.col((.62,.62,.60)); x.b.inputs['Metallic'].default_value=1; x.rug(.28); M['inox']=x.m
C={k:[] for k in range(1,7)}
def pose(k,f):
    a=set(sc.objects); f(); C[k]+=[o for o in sc.objects if o not in a]
T=lambda u,v,n: BASE@Matrix.Translation((u,v,n))
PCH=.60; ch=[.12+PCH*j for j in range(5)]; EI=.14; PUR=PU
def chevrons():
    for u in ch: boite(.075,V+.10,.20,'douglas',T(u+.02,V/2,-.10),.004)
def isolant():
    for j,(a,b) in enumerate(((0,.93),(.934,1.86),(1.864,V))): 
        for p,(c,d) in enumerate(((0,1.62),(1.623,U)) if j%2==0 else ((0,.82),(.823,U))): boite(d-c,b-a,EI,'fibre',T((c+d)/2,(a+b)/2,EI/2),.006)
def ecran():
    for a,b,h in((-.03,1.42,.002),(1.32,V+.02,.006)):
        nu,nv=130,70; P=[];F=[]
        for q in range(nv+1):
            for p in range(nu+1):
                u,v=-.02+(U+.04)*p/nu,a+(b-a)*q/nv; z_=EI+h+.004*noise.noise(Vector((u*2.1,v*2.6,h*90)))+.0022*noise.noise(Vector((u*9,v*7,2)))+.004; P.append(BASE@Vector((u,v,z_)))
        for q in range(nv):
            for p in range(nu): k=q*(nu+1)+p; F.append((k,k+1,k+nu+2,k+nu+1))
        o=maille('ecran',P,F,'ecran',True); s_=o.modifiers.new('s','SOLIDIFY'); s_.thickness=.0016
    maille('bande',[BASE@Vector(q) for q in((-.02,1.335,EI+.0135),(U+.02,1.335,EI+.0135),(U+.02,1.36,EI+.0135),(-.02,1.36,EI+.0135))],[(0,1,2,3)],'zinc')
CL=EI+.010; LI=CL+.030
def contre():
    for u in ch: boite(.045,V+.02,.030,'sapinv',T(u+.02,V/2,CL+.015),.0025)
def liteaux():
    for r in range(int(V/PUR)): boite(U+rnd.uniform(-.02,.02),.040,.020,'sapin',T(U/2+rnd.uniform(-.01,.01),.035+r*PUR,LI+.010),.002)
AR=LI+.020
def ardoises():
    R=T(0,0,AR); versant(R,0,U,V-.20,base=-.03)
    for r in range(int((V-.20)/PU)):
        n=int(round(U/LA)); lw=U/n
        for q in range(n+(r%2)):
            u=lw*(q+.5) if r%2==0 else lw*q
            if r%2 and q in(0,n): continue
            v=-.03+r*PU; boite(.0028,.030,.0026,'inox',R@Matrix.Translation((u,v+.012,.0235)),.0008); boite(.0028,.0026,.012,'inox',R@Matrix.Translation((u,v-.003,.018)),.0008)
for k,f in((6,chevrons),(5,isolant),(4,ecran),(3,contre),(2,liteaux),(1,ardoises)): pose(k,f)
# lumière de studio, caméra orthographique : écarter à la verticale = glisser l'image
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.80,.88,1,1); bg.inputs[1].default_value=.62
def lampe(ty,en,co,rot,**k):
    l=bpy.data.lights.new('l',ty); l.energy=en; l.color=co; [setattr(l,a,v) for a,v in k.items()]; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.rotation_euler=Euler([math.radians(q) for q in rot])
lampe('SUN',3.6,(1,.90,.76),(46,0,-58),angle=.10); lampe('SUN',.7,(.72,.84,1),(62,0,60),angle=.5)
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
az,elv=math.radians(-33),math.radians(20); dire=Vector((math.sin(az)*math.cos(elv),-math.cos(az)*math.cos(elv),math.sin(elv))); co.location=dire*12+Vector((0,0,0)); co.rotation_euler=(-dire).to_track_quat('-Z','Y').to_euler()
r=sc.render; ra=1.42; cam.ortho_scale=3.72; cam.sensor_fit='HORIZONTAL'; r.engine='CYCLES'; q=sc.cycles; q.device='CPU'; q.samples=SPP; q.use_adaptive_sampling=True; q.adaptive_threshold=.015; q.max_bounces=5; q.use_denoising=True; r.film_transparent=True; r.resolution_x=W; r.resolution_y=int(round(W/ra/2)*2); r.threads_mode='FIXED'; r.threads=int(os.environ.get('FILS','4')); r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.25
json.dump(dict(w=W,h=r.resolution_y,metre=W/cam.ortho_scale*math.cos(elv)),open(SORTIE+'/echelle.json','w'))
for k in NUM:
    for etat in('f','o') if k>1 else('o',):
        for j,obs in C.items():
            for o in obs: o.hide_render=(etat=='o' and j<k); o.visible_camera=(j==k)
        r.filepath=f'{SORTIE}/{k}-{etat}'; bpy.ops.render.render(write_still=True); print('FAIT',r.filepath)
