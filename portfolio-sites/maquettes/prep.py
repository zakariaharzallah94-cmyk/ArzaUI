# Prépare les images des maquettes : photos redimensionnées, ouvertures étalonnées, cadres de fenêtre recolorés.
import sys, os, glob, numpy as np
from PIL import Image, ImageFilter
from paysage import pose
M='/home/user/ArzaUI/out/maquettes/'; R='/home/user/pub3d/maq/'; S='/home/user/ArzaUI/portfolio-sites/'
os.makedirs(M+'img',exist_ok=True)
AL=dict(porte='porteA',volet='volets1',portebois='n_vau_porte',cuisine='n_vau_cuisine',rabot='n_vau_rabot',chassis='chassisD')
CR=dict(couvreur=('couvreur',(0,.06,.59,1)),chassis2=('chassisB',(0,.05,.66,.62)),carrelage=('carrelage',(.02,.0,1,.47)),panneaux=('panneaux',(.2,.08,1,.52)),isofacade=('facadeiso',(.035,.1,.475,.78)),isomur=('isolant_bois',(0,.08,.42,1)),store=('store',(0,0,1,.56)),portail=('portail',(.0,.28,1,.9)),chassis=('chassisD',(.12,.12,1,1)))
SUP=dict(zinc=('fin-zinc',(0,900,1080,1620)),ardoisepres=('fin-ardoise',(0,1000,1080,1720)),isolant=('etape2',(0,760,1080,1480)),membrane=('etape3',(0,760,1080,1480)))
def photos():
    for p in glob.glob(M+'ph/*.jpg'):
        n=os.path.basename(p)[:-4]; im=Image.open(p).convert('RGB'); im.thumbnail((1400,1400),3); im.save(f'{M}img/{n}.jpg',quality=86)
    for a,b in AL.items():
        im=Image.open(f'{M}ph/{b}.jpg').convert('RGB'); im.thumbnail((1400,1400),3); im.save(f'{M}img/{a}.jpg',quality=86)
    for k,(b,c) in CR.items(): im=Image.open(f'{M}ph/{b}.jpg').convert('RGB'); w,h=im.size; im.crop((int(c[0]*w),int(c[1]*h),int(c[2]*w),int(c[3]*h))).save(f'{M}img/{k}.jpg',quality=88)
    r=R+'roulant/haut_0023.webp'   # le volet roulant à moitié baissé, pris dans notre propre scène
    if os.path.exists(r):
        v=Image.open(r).convert('RGBA'); f=Image.open(M+'ph/pre.jpg').convert('RGBA'); f=f.resize((int(f.width*v.height*.62/f.height),int(v.height*.62)),3); b=Image.new('RGBA',v.size,(188,212,232,255)); b.paste(f,(-int(f.width*.3),int(v.height*.22))); b.alpha_composite(v); w,h=v.size; b.convert('RGB').crop((int(.08*w),int(.33*h),int(.97*w),int(.81*h))).save(M+'img/roulant.jpg',quality=88)
    for b in('chene','erable','noyer'): im=Image.open(f'{S}vauquelot/img/{b}.webp').convert('RGB'); im.thumbnail((1200,1200),3); im.save(f'{M}img/{b}.jpg',quality=86)
T=dict(blanc=None,anthracite=(.205,.235,.26),noir=(.075,.075,.082),rouge=(.42,.075,.06),vert=(.12,.25,.175))
def grain():
    g=Image.open(f'{S}vauquelot/img/chene.webp').convert('RGB'); return g
def cadre(im,ms,t,G):
    if t=='blanc': return im
    a=np.asarray(im).astype(np.float32)/255; m=np.asarray(ms.convert('L').resize(im.size,3)).astype(np.float32)[...,None]/255; c=a[...,:3]; l=c.mean(2,keepdims=True)
    if t=='chene': g=np.asarray(G.rotate(90,expand=True).resize(im.size,3)).astype(np.float32)/255; col=np.clip(l**1.15*g*1.35,0,1)
    else: col=np.clip(l**1.25*np.array(T[t],np.float32)*1.18+(l>.86)*(l-.86)*.5,0,1)
    a[...,:3]=c*(1-m)+col*m; return Image.fromarray((a*255+.5).astype(np.uint8),'RGBA')
def appui(im):   # l'ombre du montant sur l'appui en bois : moins orange, plus claire
    a=np.asarray(im).astype(np.float32)/255; H=a.shape[0]; y0,y1=int(H*.755),int(H*.79); z=a[y0:y1]; r,g,b=z[...,0],z[...,1],z[...,2]
    k=np.clip((r-b-.22)/.12,0,1)*np.clip((.70-r)/.14,0,1); k=np.asarray(Image.fromarray((k*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(H/900))).astype(np.float32)[...,None]/255*.8
    v=z[...,:3].mean(2,keepdims=True)/.36; z[...,:3]=z[...,:3]*(1-k)+np.array([.66,.44,.29],np.float32)*v*k; a[y0:y1]=z; return Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8),'RGBA')
def volets(teintes):
    G=grain()
    for t in teintes:
        d=f'{M}sc/volet-{t}/'; os.makedirs(d,exist_ok=True)
        L=[(R+'fin-volet/haut_0048.webp',R+'fin-masque/haut_0048.webp','fin',None)]+[(f'{R}seq-volet/haut_{n:04d}.webp',f'{R}seq-masque/haut_{n:04d}.webp',f'{n:02d}',576) for n in range(48)]
        for a,m,n,l in L:
            if not os.path.exists(a): continue
            if not os.path.exists(m): m=R+'fin-masque/haut_0048.webp'
            if os.path.exists(d+n+'.webp') and not os.environ.get('REFAIRE') and os.path.getmtime(d+n+'.webp')>max(os.path.getmtime(a),os.path.getmtime(m)): continue
            cadre(appui(Image.open(a).convert('RGBA')),Image.open(m),t,G).save(d+n+'.webp',quality=88,method=3)
V2=dict(parquet='2')   # scènes refaites
def scenes():
    for s in('ardoise','tuile','zinc','parquet','ossature','etanche'):
        d=f'{M}sc/{s}/'; os.makedirs(d,exist_ok=True)
        for a,n in [(f'{R}fin-{s}{V2.get(s,"")}/haut_0048.webp','fin')]+[(f'{R}et-{s}-{n}/haut_0048.webp',f'etape{n}') for n in(1,2,3)]+[(f'{R}seq-{s}{V2.get(s,"")}/haut_{n:04d}.webp',f'{n:02d}') for n in range(48)]:
            if os.path.exists(a) and not(os.path.exists(d+n+'.jpg') and os.path.getmtime(d+n+'.jpg')>os.path.getmtime(a)): (pose(s,Image.open(a),48 if n[0] in 'fe' else int(n)) if s in('ossature','etanche') else Image.open(a).convert('RGB')).save(d+n+'.jpg',quality=90,subsampling=0)
    for k,(src,b) in SUP.items():
        p=f'{M}sc/{src[4:]}/fin.jpg' if src.startswith('fin-') else f'{M}sc/etanche/{src}.jpg'
        if os.path.exists(p): im=Image.open(p).resize((1080,1920),3); im.crop(b).save(f'{M}img/{k}.jpg',quality=88)
if __name__=='__main__':
    q=sys.argv[1:] or ['photos','scenes']
    if 'photos' in q: photos()
    if 'scenes' in q: scenes()
    v=[x[6:] for x in q if x.startswith('volet-')]
    if v: volets(v)
