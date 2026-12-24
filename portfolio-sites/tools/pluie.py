# blender -b -P pluie.py -- <dossier> <vue large|haut> <temps pluie|neige|soleil> <largeur> <échantillons>
# Toit d'ardoise d'Anjou, ardoises posées une à une, lucarne éclairée. Fond transparent : le ciel est dessiné par la page.
# Matières et ciels Poly Haven (CC0). Sort aussi <vue>.json : passage image -> repère du toit, pour la pluie qui frappe et la neige.
import bpy, bmesh, sys, os, math, random, json
from mathutils import Matrix, Vector, Euler, noise
A=sys.argv[sys.argv.index('--')+1:]; OUT,VUE,TPS,W,SPP=A[0],A[1],A[2],int(A[3]),int(A[4]); os.makedirs(OUT,exist_ok=True); MAT='/home/user/pub3d/toit3/'
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; vl=bpy.context.view_layer; rnd=random.Random(7)
humide=TPS=='pluie'; neige=TPS=='neige'
def img(nt,f,vec,nc=True):
    n=nt.nodes.new('ShaderNodeTexImage'); n.image=bpy.data.images.load(MAT+f,check_existing=True); n.projection='BOX'; n.projection_blend=.25
    if nc: n.image.colorspace_settings.name='Non-Color'
    nt.links.new(vec,n.inputs[0]); return n.outputs[0]
class Mat:
    def __init__(s,n): s.m=bpy.data.materials.new(n); s.m.use_nodes=True; s.t=s.m.node_tree; s.b=s.t.nodes['Principled BSDF']; s.L=s.t.links
    def n(s,t,**k):
        o=s.t.nodes.new('ShaderNode'+t)
        for a,v in k.items(): setattr(o,a,v)
        return o
    def math(s,op,a,b=0):
        o=s.n('Math',operation=op)
        for i,v in enumerate((a,b)):
            if hasattr(v,'links'): s.L.new(v,o.inputs[i])
            else: o.inputs[i].default_value=v
        return o.outputs[0]
    def vec(s,ech,hasard=True,etire=(1,1,1)):
        t=s.n('TexCoord'); mp=s.n('Mapping'); mp.inputs['Scale'].default_value=tuple(ech*e for e in etire); s.L.new(t.outputs['Object'],mp.inputs[0])
        if not hasard: return mp.outputs[0]
        oi=s.n('ObjectInfo'); c=s.n('CombineXYZ'); 
        for i,k in enumerate((17.3,41.7,9.1)): s.L.new(s.math('MULTIPLY',oi.outputs['Random'],k),c.inputs[i])
        a=s.n('VectorMath',operation='ADD'); s.L.new(mp.outputs[0],a.inputs[0]); s.L.new(c.outputs[0],a.inputs[1]); return a.outputs[0]
    def bruit(s,v,ech,det=6): o=s.n('TexNoise'); o.inputs['Scale'].default_value=ech; o.inputs['Detail'].default_value=det; s.L.new(v,o.inputs['Vector']); return o.outputs[0]
    def plage(s,x,a,b,c,d,l=True): o=s.n('MapRange'); s.L.new(x,o.inputs[0]); [setattr(o.inputs[i+1],'default_value',v) for i,v in enumerate((a,b,c,d))]; return o.outputs[0]
    def mel(s,f,a,b,mode='MIX'):
        o=s.n('Mix',data_type='RGBA',blend_type=mode); 
        for i,v in((0,f),(6,a),(7,b)):
            if hasattr(v,'links'): s.L.new(v,o.inputs[i])
            else: o.inputs[i].default_value=v if i==0 else (*v,1)
        return o.outputs[2]
    def col(s,x): 
        if hasattr(x,'links'): s.L.new(x,s.b.inputs['Base Color'])
        else: s.b.inputs['Base Color'].default_value=(*x,1)
    def rug(s,x): 
        if hasattr(x,'links'): s.L.new(x,s.b.inputs['Roughness'])
        else: s.b.inputs['Roughness'].default_value=x
    def bosse(s,h,f,d): o=s.n('Bump'); o.inputs['Strength'].default_value=f; o.inputs['Distance'].default_value=d; s.L.new(h,o.inputs['Height']); s.L.new(o.outputs[0],s.b.inputs['Normal']); return o
def monde(m):  # coordonnées du monde (mètres)
    g=m.n('NewGeometry'); return g.outputs['Position']
# ardoise
a=Mat('ardoise'); v=a.vec(1.6); d=img(a.t,'slate_floor_03_Diffuse.jpg',v,False); h=img(a.t,'slate_floor_03_Displacement.jpg',v); oi=a.n('ObjectInfo'); bw=a.n('RGBToBW'); a.L.new(d,bw.inputs[0])
var=a.plage(oi.outputs['Random'],0,1,.62,1.5); val=a.math('MULTIPLY',a.plage(bw.outputs[0],.05,.42,.55,1.5),var); teinte=a.mel(a.plage(oi.outputs['Random'],0,1,0,1),(.052,.062,.082),(.074,.074,.078)); cc=a.n('CombineColor'); [a.L.new(val,cc.inputs[i]) for i in range(3)]; c=a.mel(1,teinte,cc.outputs[0],'MULTIPLY')
w=monde(a); li=a.plage(a.bruit(w,2.1,9),.60,.68,0,.75); li=a.math('MULTIPLY',li,a.plage(a.bruit(w,34,4),.45,.62,0,1)); c=a.mel(li,c,(.23,.235,.16))
if humide:
    fl=a.n('Mapping'); a.L.new(w,fl.inputs[0]); fl.inputs['Scale'].default_value=(5,.7,.7); e=a.plage(a.bruit(fl.outputs[0],1.4,5),.34,.60,0,1); a.col(a.mel(.42,c,(.008,.010,.014))); a.rug(a.plage(e,0,1,.34,.09)); a.b.inputs['Specular IOR Level'].default_value=.62; a.bosse(h,.55,.006)
else: a.col(c); a.rug(a.plage(h,0,1,.72,.42)); a.bosse(h,.8,.008)
# tuffeau, zinc, bois, brique, neige, verre
p=Mat('tuffeau'); w=monde(p); mp=p.n('Mapping'); p.L.new(w,mp.inputs[0]); mp.inputs['Scale'].default_value=(.9,.9,.9); d=img(p.t,'rock_pitted_mossy_Diffuse.jpg',mp.outputs[0],False); bw=p.n('RGBToBW'); p.L.new(d,bw.inputs[0]); s_=p.plage(bw.outputs[0],.08,.5,.72,1.12); cc=p.n('CombineColor'); [p.L.new(s_,cc.inputs[i]) for i in range(3)]
c=p.mel(1,(.62,.56,.45),cc.outputs[0],'MULTIPLY'); cou=p.plage(p.bruit(w,1.1,7),.5,.75,0,.55); c=p.mel(cou,c,(.24,.22,.18)); p.col(p.mel(.38,c,(.12,.11,.09)) if humide else c); p.rug(.5 if humide else .9); p.bosse(img(p.t,'rock_pitted_mossy_Displacement.jpg',mp.outputs[0]),.5,.012)
z=Mat('zinc'); w=monde(z); z.col((.33,.36,.39)); z.b.inputs['Metallic'].default_value=.9; z.rug(z.plage(z.bruit(w,3,7),.3,.7,.22 if humide else .36,.5)); z.bosse(z.bruit(w,2.2,3),.12,.02)
bo=Mat('menuiserie'); bo.col((.62,.62,.58)); bo.rug(.32); bo.bosse(bo.bruit(bo.vec(1,True,(60,60,4)),1),.10,.002)
br=Mat('brique'); w=monde(br); n1=br.bruit(br.vec(3),2,8); br.col(br.mel(n1,(.20,.065,.035),(.36,.15,.085))); br.rug(.45 if humide else .85); br.bosse(br.bruit(br.vec(1),30,6),.5,.004)
jo=Mat('mortier'); jo.col((.34,.31,.26)); jo.rug(.9); jo.bosse(jo.bruit(monde(jo),40,5),.5,.004)
ne=Mat('neige'); ne.col((.86,.89,.93)); ne.rug(.55); ne.b.inputs['Subsurface Weight'].default_value=.25; ne.b.inputs['Subsurface Radius'].default_value=(.05,.06,.08); ne.bosse(ne.bruit(monde(ne),55,5),.25,.006)
no=Mat('sombre'); no.col((.015,.015,.015)); no.rug(.8)
ve=Mat('verre'); ve.b.inputs['Transmission Weight'].default_value=1; ve.rug(.02); ve.b.inputs['IOR'].default_value=1.45
M={k:o.m for k,o in dict(ardoise=a,tuffeau=p,zinc=z,bois=bo,brique=br,mortier=jo,neige=ne,noir=no,verre=ve).items()}
def lien(n,me,mat): me.materials.append(M[mat] if isinstance(mat,str) else mat); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); return o
def maille(n,v,f,mat,lisse=False):
    me=bpy.data.meshes.new(n); me.from_pydata([tuple(x) for x in v],[],f); me.update()
    if lisse: me.shade_smooth()
    return lien(n,me,mat)
CB={}
def boite(dx,dy,dz,mat,mw,bev=.004):
    k=(mat,round(dx,3),round(dy,3),round(dz,4)); me=CB.get(k)
    if not me:
        bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(dx,dy,dz),verts=bm.verts); bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(bev,dx*.3,dy*.3,dz*.3),segments=2,affect='EDGES',profile=.5); me=bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.materials.append(M[mat]); CB[k]=me
    o=bpy.data.objects.new('b',me); sc.collection.objects.link(o); o.matrix_world=mw if isinstance(mw,Matrix) else Matrix.Translation(mw); return o
def rep(o,u,v): u,v=Vector(u).normalized(),Vector(v).normalized(); n=u.cross(v); return Matrix.Translation(Vector(o))@Matrix((u,v,n)).transposed().to_4x4()
# ardoises fendues : bords irréguliers, 6 gabarits
def gabarit(i,w):
    k=(i,round(w,3))
    if k in GA: return GA[k]
    r=random.Random(i*31+int(w*1000)); hh=.32; N=7; bas=[(-w/2+w*j/N,-hh/2+r.uniform(-.0022,.0022)) for j in range(N+1)]; dr=[(w/2+r.uniform(-.0014,.0014),-hh/2+hh*j/N) for j in range(1,N+1)]; ga=[(-w/2+r.uniform(-.0014,.0014),hh/2-hh*j/N) for j in range(0,N)]
    P=bas+dr+ga; n=len(P); e=.0034; bm=bmesh.new(); hv=[bm.verts.new((x*.985,y*.99,e+r.uniform(-.0004,.0004))) for x,y in P]; bv=[bm.verts.new((x,y,-e)) for x,y in P]; bm.faces.new(hv); bm.faces.new(bv[::-1])
    for j in range(n): bm.faces.new((bv[j],bv[(j+1)%n],hv[(j+1)%n],hv[j]))
    me=bpy.data.meshes.new('ard'); bm.to_mesh(me); bm.free(); me.materials.append(M['ardoise']); GA[k]=me; return me
GA={}; PU=.118; LA=.22
def versant(R,u0,u1,v1,trou=lambda u,v:False,base=.02):
    for r in range(int(v1/PU)):
        n=int(round((u1-u0)/LA)); lw=(u1-u0)/n
        for i in range(n+(r%2)):
            w=lw; u=u0+lw*(i+.5) if r%2==0 else u0+lw*i
            if r%2 and i==0: w=lw/2; u=u0+w/2
            if r%2 and i==n: w=lw/2; u=u1-w/2
            v=base+r*PU
            if trou(u,v+.10): continue
            o=bpy.data.objects.new('a',gabarit(rnd.randrange(6),w-.0035)); sc.collection.objects.link(o); o.matrix_world=R@Matrix.Translation((u,v+.16,.016+rnd.uniform(0,.0022)))@Euler((-.030+rnd.gauss(0,.0035),rnd.gauss(0,.004),rnd.gauss(0,.005))).to_matrix().to_4x4()
def manteau(R,u0,u1,v0,v1,ep,trou=None,pas=.045,seuil=.10):  # couche de neige aux bords ronds
    nu,nv=int((u1-u0)/pas),int((v1-v0)/pas); V=[];F=[];ok={}
    for j in range(nv+1):
        for i in range(nu+1):
            u,v=u0+(u1-u0)*i/nu,v0+(v1-v0)*j/nv; b=min(u-u0,u1-u,v-v0+.03,v1-v+.08); q=noise.fractal(Vector((u*.9,v*.9,ep*50)),1,2,4)*.5+.5; g=noise.noise(Vector((u*7,v*7,3)))
            t=ep*(.38+1.05*q+.16*g)*min(1,max(0,b/.10))**.5 - (.03 if q<seuil else 0); V.append(R@Vector((u,v,.018+t)))
            ok[i,j]=not(trou and trou(u,v))
    for j in range(nv):
        for i in range(nu):
            if ok[i,j] and ok[i+1,j] and ok[i,j+1] and ok[i+1,j+1]: k=j*(nu+1)+i; F.append((k,k+1,k+nu+2,k+nu+1))
    o=maille('neige',V,F,'neige',True); return o
TH=math.radians(47); S=5.35; X0,X1=-3.1,9.5; ct,st=math.cos(TH),math.sin(TH); Y0=-S*ct
R0=rep((0,Y0,0),(1,0,0),(0,ct,st)); R1=rep((0,-Y0,0),(-1,0,0),(0,-ct,st))
# lucarne
LX,LW,LV=1.55,1.62,1.50   # centre, largeur, montée du seuil
yl=Y0+LV*ct; zl=LV*st; LH=1.50; TD=math.radians(50); lg=LW/2+.16; hd=lg*math.tan(TD); ze=zl+LH-.02; zr=ze+hd; prof_=(zr/st*ct+Y0)-(yl-.20)
def trouL(u,v): 
    y,zz=Y0+v*ct,v*st; return abs(u-LX)<LW/2+.02 and y>yl-.03 and zz<ze+.05 or (y>yl-.1 and zz<ze+(lg-abs(u-LX))*math.tan(TD)-.02 and abs(u-LX)<lg and zz>ze-.05)
CX=4.95; CV=S-.62
def trouC(u,v): return abs(u-CX)<.60 and v>S-1.32
versant(R0,X0,X1,S-.02,lambda u,v:trouL(u,v) or trouC(u,v)); 
maille('voligeage',[R0@Vector(q) for q in((X0,-.02,0),(X1,-.02,0),(X1,S,0),(X0,S,0))],[(0,1,2,3)],'noir'); maille('voligeage2',[R1@Vector(q) for q in((-X1,-.02,0),(-X0,-.02,0),(-X0,S,0),(-X1,S,0))],[(0,1,2,3)],'noir')
# rive gauche, mur pignon en tuffeau, façade
for r in range(int(S/.30)): boite(.030,.31,.10,'ardoise',R0@Matrix.Translation((X0-.012,.15+r*.30,-.035)))
maille('pignon',[(X0+.22,Y0+.42,-6),(X0+.22,-Y0-.42,-6),(X0+.22,-Y0-.42,.02),(X0+.22,0,-Y0*math.tan(TH)-.12),(X0+.22,Y0+.42,.02)],[(4,3,2,1,0)],'tuffeau')
maille('facade',[(X0+.22,Y0+.42,-6),(X1,Y0+.42,-6),(X1,Y0+.42,.05),(X0+.22,Y0+.42,.05)],[(0,1,2,3)],'tuffeau')
boite(X1-X0-.2,.24,.20,'tuffeau',((X0+X1)/2+.1,Y0+.30,-.12)); boite(X1-X0-.16,.34,.09,'tuffeau',((X0+X1)/2+.08,Y0+.25,-.02))
# gouttière
def goutt(y,zz,x0,x1,r=.085):
    V=[];F=[];n=22
    for i in range(n+1):
        t=math.pi+math.pi*i/n
        for x in(x0,x1): V.append((x,y+r*math.cos(t),zz+r*math.sin(t)))
    for i in range(n): F.append((2*i,2*i+1,2*i+3,2*i+2))
    o=maille('gout',V,F,'zinc',True); q=o.modifiers.new('s','SOLIDIFY'); q.thickness=.005; tube((x0,y-r,zz),(x1,y-r,zz),.012,'zinc')
def tube(p0,p1,ep,mat):
    d=Vector(p1)-Vector(p0); bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=ep,depth=d.length); o=bpy.context.object; o.location=(Vector(p0)+Vector(p1))/2; o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); o.data.materials.append(M[mat]); o.data.shade_smooth(); return o
goutt(Y0-.075,-.045,X0-.05,X1)
for x in [X0+.5*i for i in range(26)]: boite(.022,.20,.006,'zinc',(x,Y0-.07,.045))
# faîtage zinc à ourlet
zf=S*st
for c,R in((0,R0),(1,R1)):
    for i in range(7): xa=X0-.03+i*1.82; boite(1.815,.21,.006,'zinc',R@Matrix.Translation(((xa+.91)*(1 if c==0 else -1),S-.085,.040+.0025*(i%2))))
tube((X0-.03,0,zf+.060),(X1,0,zf+.060),.030,'zinc')
# lucarne : façade, tableau, fronton
def bl(x,y,zz,dx,dy,dz,m='tuffeau',b=.010): return boite(dx,dy,dz,m,(x,y,zz),b)
fw=.86; fh=1.12; fz=zl+.20+fh/2; jw=(LW-fw)/2
for s in(-1,1):
    nb=5
    for i in range(nb): hh=(LH+.10)/nb; bl(LX+s*(fw/2+jw/2),yl,zl-.08+hh*(i+.5),jw-.002+(.0 if i%2 else -.0),.30,hh-.006)
bl(LX,yl-.03,zl+.06,fw+.30,.40,.12); bl(LX,yl,zl+LH-.075,LW,.30,.15); bl(LX,yl-.05,zl+LH+.045,LW+.16,.42,.09)
maille('fronton',[(LX-lg+.05,yl-.15,ze+.09),(LX+lg-.05,yl-.15,ze+.09),(LX,yl-.15,zr+.02)],[(0,1,2)],'tuffeau')
# jouées en ardoise
for s in(-1,1):
    x=LX+s*(LW/2-.02); maille('jouee',[(x,yl,zl-.1),(x,yl,ze+.1),(x,yl+(LH+.2)/math.tan(TH),ze+.1)],[(0,1,2)],'ardoise')
# versants de la lucarne : v monte vers son faîtage, u part vers le fond
sl=lg/math.cos(TD)
Rg=rep((LX-lg,yl-.22+prof_,ze),(0,-1,0),(math.cos(TD),0,math.sin(TD))); Rd=rep((LX+lg,yl-.22,ze),(0,1,0),(-math.cos(TD),0,math.sin(TD)))
def dessous(R): return lambda u,v:(lambda q:q.z<(q.y-Y0)*math.tan(TH)-.06)(R@Vector((u,v,0)))
for R in(Rg,Rd): versant(R,0,prof_,sl-.01,dessous(R)); maille('vl',[R@Vector(q) for q in((0,0,0),(prof_,0,0),(prof_,sl,0),(0,sl,0))],[(0,1,2,3)],'noir')
for R,s in((Rg,-1),(Rd,1)): boite(prof_,.15,.006,'zinc',R@Matrix.Translation((prof_/2,sl-.06,.040)))
tube((LX,yl-.24,zr+.052),(LX,yl-.24+prof_,zr+.052),.024,'zinc')
for s,R in((-1,Rg),(1,Rd)):  # noue de zinc au raccord
    p0=Vector((LX+s*lg,(ze/math.tan(TH))+Y0,ze)); p1=Vector((LX,(zr/math.tan(TH))+Y0,zr)); d=(p1-p0); nn=(R0.to_3x3()@Vector((0,0,1))); w_=d.cross(nn).normalized()*.10*s; maille('noue',[p0-w_*.2+nn*.030,p1-w_*.2+nn*.030,p1+w_+nn*.032,p0+w_+nn*.032],[(0,1,2,3)],'zinc')
boite(LW+.2,.30,.006,'zinc',R0@Matrix.Translation((LX,LV-.12,.040)))
# fenêtre : dormant, deux vantaux, petits bois
yf=yl+.04
for dx,dz,ww,hh in((0,fh/2-.03,fw,.06),(0,-fh/2+.03,fw,.06),(-fw/2+.03,0,.06,fh),(fw/2-.03,0,.06,fh)): bl(LX+dx,yf,fz+dz,ww,.07,hh,'bois',.005)
for s in(-1,1):
    cx=LX+s*(fw/4-.012)
    for dx,dz,ww,hh in((0,fh/2-.085,fw/2-.05,.05),(0,-fh/2+.095,fw/2-.05,.07),(-fw/4+.05,0,.045,fh-.12),(fw/4-.05,0,.045,fh-.12)): bl(cx+dx,yf-.018,fz+dz,ww,.05,hh,'bois',.006)
    for k in(-1,1): bl(cx,yf-.014,fz+k*fh*.155,fw/2-.09,.026,.022,'bois',.003)
bl(LX,yf-.045,fz,.035,.022,fh-.13,'bois',.006)
maille('vitre',[(LX-fw/2+.05,yf-.012,fz-fh/2+.05),(LX+fw/2-.05,yf-.012,fz-fh/2+.05),(LX+fw/2-.05,yf-.012,fz+fh/2-.05),(LX-fw/2+.05,yf-.012,fz+fh/2-.05)],[(0,1,2,3)],'verre')
# pièce éclairée : fond chaud, lampe, rideaux, chat qui regarde la pluie
pi=bpy.data.materials.new('piece'); pi.use_nodes=True; N,L=pi.node_tree.nodes,pi.node_tree.links; N.clear(); g=N.new('ShaderNodeNewGeometry'); d=N.new('ShaderNodeVectorMath'); d.operation='DISTANCE'; L.new(g.outputs['Position'],d.inputs[0]); d.inputs[1].default_value=(LX+.30,yf+.9,fz+.26); r_=N.new('ShaderNodeValToRGB'); mr=N.new('ShaderNodeMapRange'); L.new(d.outputs['Value'],mr.inputs[0]); mr.inputs[2].default_value=1.15; L.new(mr.outputs[0],r_.inputs[0])
el=r_.color_ramp.elements; el[0].color=(1,.74,.40,1); el[1].color=(.13,.040,.012,1); e2=el.new(.30); e2.color=(.95,.43,.14,1); em=N.new('ShaderNodeEmission'); L.new(r_.outputs[0],em.inputs[0]); em.inputs[1].default_value=5.5; ou=N.new('ShaderNodeOutputMaterial'); L.new(em.outputs[0],ou.inputs[0])
PL=LW/2-.06; fo=maille('piece',[(LX-PL,yf+.9,fz-.60),(LX+PL,yf+.9,fz-.60),(LX+PL,yf+.9,ze+.02),(LX-PL,yf+.9,ze+.02)],[(0,1,2,3)],pi)
ri=Mat('rideau'); ri.col((.75,.66,.52)); ri.rug(.9); ri.b.inputs['Transmission Weight'].default_value=.0; ri.b.inputs['Emission Color'].default_value=(1,.50,.20,1); ri.b.inputs['Emission Strength'].default_value=.55
for s in(-1,1):
    V=[];F=[];n=40
    for i in range(n+1):
        t=i/n; x=LX+s*(fw/2-.02-t*.17); y=yf+.10+.018*math.sin(t*32)
        for zz in(fz-fh/2,fz+fh/2): V.append((x+(s*-.05*(1-abs(zz-fz)/fh) if 0 else 0),y,zz))
    for i in range(n): F.append((2*i,2*i+1,2*i+3,2*i+2))
    maille('rideau',V,F,ri.m,True)
chat=[(-.10,0),(-.115,.05),(-.105,.11),(-.080,.165),(-.062,.205),(-.066,.235),(-.074,.275),(-.071,.318),(-.050,.300),(-.036,.292),(-.018,.294),(.000,.318),(.006,.276),(.000,.236),(-.006,.212),(.022,.170),(.050,.115),(.064,.055),(.066,.022),(.115,.020),(.165,.038),(.178,.030),(.150,.004),(.08,0)]
cb=bmesh.new(); cb.faces.new([cb.verts.new((LX-.20+x*.98,yf+.075,fz-fh/2+.125+q*.98)) for x,q in chat]); me=bpy.data.meshes.new('chat'); cb.to_mesh(me); cb.free(); lien('chat',me,'noir')
# cheminée de brique
cy_=Y0+CV*ct; zc=CV*st
for k in range(26):
    zz=zc-.55+k*.068; px=k%2
    for i in range(5):
        for s in(-1,1): boite(.205,.10,.060,'brique',(CX-.42+.21*i+(.05 if px else -.0)*0,cy_+s*.31,zz),.004)
    for i in range(3):
        for s in(-1,1): boite(.10,.205,.060,'brique',(CX+s*.47,cy_-.21+.21*i,zz),.004)
boite(1.02,.70,1.80,'mortier',(CX,cy_,zc+.32)); 
for dz,e in((1.24,.10),(1.33,.16)): boite(1.04+e,.72+e,.085,'tuffeau',(CX,cy_,zc+dz),.012)
for s in(-1,0,1): 
    bpy.ops.mesh.primitive_cone_add(vertices=40,radius1=.115,radius2=.088,depth=.40,location=(CX+s*.30,cy_,zc+1.56)); o=bpy.context.object; o.data.materials.append(M['brique']); o.data.shade_smooth(); tube((CX+s*.30,cy_,zc+1.70),(CX+s*.30,cy_,zc+1.755),.108,'brique'); tube((CX+s*.30,cy_,zc+1.70),(CX+s*.30,cy_,zc+1.757),.076,'noir')
boite(1.30,.26,.006,'zinc',R0@Matrix.Translation((CX,S-1.36,.040))); 
for s in(-1,1): boite(.13,1.0,.006,'zinc',R0@Matrix.Translation((CX+s*.57,S-.86,.040)))
if neige:
    t=lambda u,v:trouL(u,v) or (abs(u-CX)<.52 and v>S-1.27)
    manteau(R0,X0-.01,X1,-.03,S+.03,.085,t); 
    for R in(Rg,Rd): manteau(R,-.03,prof_,-.02,sl+.03,.080,dessous(R),.04)
    def dessus(x,y,zz,dx,dy,ep): manteau(rep((x-dx/2,y-dy/2,zz-.018),(1,0,0),(0,1,0)),0,dx,0,dy,ep,None,.025,-9)
    dessus(LX,yl-.12,zl+.12,fw+.28,.22,.07); dessus(CX,cy_,zc+1.375,1.20,.88,.075); dessus((X0+X1)/2,Y0-.075,-.005,X1-X0,.16,.045)
    manteau(rep((X0-.02,-.13,zf+.035),(1,0,0),(0,1,0)),0,X1-X0,0,.26,.07,None,.04,-9)
# lumière
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; en=nt.nodes.new('ShaderNodeTexEnvironment'); en.image=bpy.data.images.load(MAT+('kloppenheim_07_puresky.hdr' if TPS=='soleil' else 'kloofendal_overcast_puresky.hdr')); tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); nt.links.new(tc.outputs['Generated'],mp.inputs[0]); nt.links.new(mp.outputs[0],en.inputs[0]); mp.inputs['Rotation'].default_value=(0,0,math.radians(120))
mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; nt.links.new(en.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=dict(pluie=(.66,.82,1.10,1),neige=(.74,.86,1.08,1),soleil=(.80,.95,1.15,1))[TPS]; nt.links.new(mx.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=dict(pluie=.42,neige=.42,soleil=.55)[TPS]
for n in('ciel','fenetre','eclair'): vl.lightgroups.add(name=n)
w.lightgroup='ciel'; fo.lightgroup='fenetre'
for o in bpy.data.objects:
    if o.name.startswith('rideau'): o.lightgroup='fenetre'
def lampe(ty,en,co,rot=None,loc=None,gr='ciel',**k):
    l=bpy.data.lights.new('l',ty); l.energy=en; l.color=co
    for a,v in k.items(): setattr(l,a,v)
    o=bpy.data.objects.new('l',l); sc.collection.objects.link(o); o.lightgroup=gr
    if rot: o.rotation_euler=Euler([math.radians(q) for q in rot])
    if loc: o.location=loc
    return o
lampe('AREA',16,(1,.50,.20),(90,0,0),(LX,yf-.03,fz),'fenetre',size=.75,shape='SQUARE')  # la fenêtre éclaire son appui et la pluie
if TPS=='soleil': lampe('SUN',5.4,(1,.80,.56),(58,0,-52),angle=.012)
if neige: lampe('SUN',1.9,(1,.86,.70),(64,0,-62),angle=.10)
if TPS=='pluie': lampe('SUN',5.5,(.78,.86,1),(38,0,74),gr='eclair',angle=.03)
# caméra
p,c,l,ra=dict(large=((-4.7,-10.4,3.35),(1.45,-1.75,3.62),42,1920/1080),haut=((-3.3,-11.6,3.5),(1.35,-1.9,4.35),45,1080/1560))[VUE]
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; co.location=p; co.rotation_euler=(Vector(c)-Vector(p)).to_track_quat('-Z','Y').to_euler(); cam.lens=l; cam.sensor_fit='HORIZONTAL'
r=sc.render; r.engine='CYCLES'; q=sc.cycles; q.device='CPU'; q.samples=SPP; q.use_adaptive_sampling=True; q.adaptive_threshold=.015; q.max_bounces=6; q.sample_clamp_indirect=5; q.caustics_reflective=q.caustics_refractive=False; r.film_transparent=True; r.resolution_x=W; r.resolution_y=int(round(W/ra/2)*2); r.threads_mode='FIXED'; r.threads=int(os.environ.get('FILS','4'))
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; r.image_settings.color_mode='RGBA'
from bpy_extras.object_utils import world_to_camera_view as proj
vl.update(); pt=lambda q:(lambda v:[round(v.x,5),round(1-v.y,5)])(proj(sc,co,R0@Vector(q)))
json.dump(dict(w=W,h=r.resolution_y,uv=[[u,v] for u,v in((X0,0),(6,0),(6,S),(X0,S))],px=[pt((u,v,.02)) for u,v in((X0,0),(6,0),(6,S),(X0,S))],fumee=[pt(R0.inverted()@Vector((CX+s*.30,cy_,zc+1.76))) for s in(-1,0,1)],goutt=[pt(R0.inverted()@Vector((x,Y0-.16,-.05))) for x in(X0,6)],fenetre=pt(R0.inverted()@Vector((LX,yf,fz)))),open(f'{OUT}/{VUE}.json','w'))
q.use_denoising=True; r.image_settings.file_format='PNG'; nom=f'{OUT}/{VUE}-{TPS}'
if len(A)>5:  # groupes de lumière séparés + matière (masque du toit)
    q.use_denoising=False; vl.cycles.denoising_store_passes=True; g=bpy.data.node_groups.new('compo','CompositorNodeTree'); sc.compositing_node_group=g; r.use_compositing=True; rl=g.nodes.new('CompositorNodeRLayers'); rl.scene=sc
    fo=g.nodes.new('CompositorNodeOutputFile'); fo.directory=nom+'/'; fo.file_name=''; fo.format.media_type='IMAGE'; fo.format.file_format='OPEN_EXR'; fo.format.color_mode='RGBA'; fo.format.color_depth='16'; so={o.name:o for o in rl.outputs}
    for n in('ciel','fenetre')+(('eclair',) if TPS=='pluie' else ()):
        d=g.nodes.new('CompositorNodeDenoise'); g.links.new(next(o for k,o in so.items() if k.endswith(n)),d.inputs['Image']); g.links.new(so['Denoising Normal'],d.inputs['Normal']); g.links.new(so['Denoising Albedo'],d.inputs['Albedo']); fo.file_output_items.new('RGBA',n); g.links.new(d.outputs[0],fo.inputs[n])
    fo.file_output_items.new('FLOAT','alpha'); g.links.new(so['Alpha'],fo.inputs['alpha']); fo.file_output_items.new('RGBA','normale'); g.links.new(so['Denoising Normal'],fo.inputs['normale'])
r.filepath=nom; bpy.ops.render.render(write_still=True); print('FAIT',nom,len(bpy.data.objects),'objets')
