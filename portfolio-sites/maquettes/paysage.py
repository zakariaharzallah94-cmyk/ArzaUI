# Pose la charpente et le toit-terrasse (rendus sur fond transparent) devant une vraie photo de paysage.
import numpy as np
from PIL import Image, ImageFilter
P='/home/user/ArzaUI/out/maquettes/ph/'
# photo, hauteur de l'horizon dans la photo, hauteur voulue dans l'image, échelle, décalage horizontal, flou, saturation, lumière
R=dict(ossature=('pre',.505,.712,1.42,-.30,1.6,.72,.93),etanche=('village',.33,.352,2.02,-.61,5.,.80,1.04))
_C={}
def fond(s,w,h):
    if (s,w) in _C: return _C[s,w]
    n,hp,hi,e,dx,fl,sa,lu=R[s]; W,H=1080,1920; im=Image.open(P+n+'.jpg').convert('RGB'); im=im.resize((round(im.width*e),round(im.height*e)),3); y=round(H*hi-im.height*hp); x=round((W-im.width)/2+dx*(im.width-W)/2)
    a=np.asarray(im).astype(np.float32)/255; out=np.zeros((H,W,3),np.float32); hb=min(H-y,a.shape[0]); src=a[:hb,-x:-x+W]; out[max(y,0):y+hb]=src[max(-y,0):]
    if y+hb<H: out[y+hb:]=src[-1:]
    if y>0:   # ciel prolongé : on part des vraies couleurs du haut de la photo et on fonce vers le zénith
        q=src[:60].reshape(-1,3); bas=q[np.argsort(q[:,0]-q[:,2])[:len(q)//3]].mean(0); zen=bas*np.array([.60,.72,.88],np.float32); t=(np.arange(y)/y)[:,None,None]**.8; ciel=zen*(1-t)+bas*t; out[:y]=ciel
        k=int(170*e); k=min(k,hb); u=np.linspace(0,1,k)[:,None,None]; u=u*u*(3-2*u); out[y:y+k]=bas*(1-u)+out[y:y+k]*u
    g=out.mean(2,keepdims=True); out=np.clip((g+(out-g)*sa)*lu,0,1); im=Image.fromarray((out*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(fl)); b=np.asarray(im).astype(np.float32); b=np.clip(b+np.random.default_rng(1).normal(0,1.6,b.shape[:2])[...,None],0,255); im=Image.fromarray(b.astype(np.uint8)).resize((w,h),3); _C[s,w]=im.convert('RGBA'); return _C[s,w]
def pose(s,im,n=48):
    im=im.convert('RGBA')
    if s=='ossature':   # bois un peu plus chaud et contrasté, ombre au sol plus franche
        w,h=im.size; k=.84; p=im.convert('RGBa').resize((round(w*k),round(h*k)),3); q=Image.new('RGBa',im.size); q.paste(p,(round(w*(1-k)/2),round(h*(.712-.675*k)))); im=q.convert('RGBA')   # plus petite et plus bas : le texte reste dans le ciel
        a=np.asarray(im).astype(np.float32)/255; A=a[...,3:]; c=a[...,:3]; c=c**1.22*np.array([1.03,.985,.90],np.float32); o=((c.max(2,keepdims=True)<.06)&(A<.93)).astype(np.float32); O=Image.fromarray((np.clip(A*o*1.8,0,.8)*255).astype(np.uint8)[...,0]).filter(ImageFilter.GaussianBlur(im.width/260)); om=Image.new('RGBA',im.size,(6,10,4,0)); om.putalpha(O); A=A*(1-o)
        # l'herbe monte devant le bas de la dalle, brin par brin
        H,W=A.shape[:2]; k=W/1080; op=A[...,0]>.5; op[:int(H*.72)]=False; col=op.any(0); yb=H-1-np.argmax(op[::-1],0); g_=np.random.default_rng(4); br=np.interp(np.arange(W)/k,np.arange(0,1100,2.2),6+g_.gamma(2.,1.9,500))*k; yy=np.arange(H)[:,None]
        A[...,0]=np.where(col&(yy>yb-np.minimum(br,26*k))&(yy<=yb+2),0,A[...,0]); sol=np.where(col&(yy>=yb-27*k),.46*np.exp(-np.clip(yy-yb+8*k,0,None)/(13*k)),0); S_=Image.new('RGBA',im.size,(5,12,2,0)); S_.putalpha(Image.fromarray((sol*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2*k))); om.alpha_composite(S_)
        im=Image.fromarray((np.clip(np.concatenate([c,A],2),0,1)*255+.5).astype(np.uint8),'RGBA')
    else: om=None
    f=fond(s,im.width,im.height); d=round((48-n)/48*im.width*.02); g=f.copy()
    if d: g.paste(f,(d,0)); g.paste(f.crop((0,0,d,f.height)).transpose(0),(0,0))
    if om: g.alpha_composite(om)
    g.alpha_composite(im); return g.convert('RGB')
if __name__=='__main__':
    import sys; I=[pose(s,Image.open(f'/home/user/pub3d/maq/essai-{s}/haut_0048.webp')).resize((720,1280),3) for s in R]; W=Image.new('RGB',(1450,1280)); W.paste(I[0],(0,0)); W.paste(I[1],(730,0)); W.save(sys.argv[1],quality=88)
