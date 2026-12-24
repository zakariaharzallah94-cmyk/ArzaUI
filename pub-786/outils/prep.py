import cv2,numpy as np,os,sys
from multiprocessing import Pool
# clip: (début, fin exclus, gains BGR, expo, sat, chaleur)
C={
'porte':(0,81,(.97,1,1.02),1.30,1.08,.5,.75),'enseigne':(81,185,(.95,1.0,1.04),1.30,1.08,.6,1.5),
'gratine':(196,306,(.86,1.13,1.0),1.12,1.16,1),'pan1':(312,345,(.80,1.20,1.06),1.05,1.16,1),
'steakpan':(340,378,(.70,1.20,1.14),1.08,1.12,1),'naan':(400,432,(.85,1.10,1.05),1.12,1.16,1),
'sesame':(424,444,(.84,1.12,1.04),1.12,1.16,1),'rouge':(444,466,(.84,1.16,1.0),1.12,1.14,1),
'crepe':(494,528,(.85,1.08,1.10),1.18,1.14,1),'pates':(530,566,(.80,1.16,1.04),1.12,1.16,1),
'bao':(690,730,(.80,1.24,1.06),1.18,1.16,1),'smash':(726,788,(.84,1.18,1.05),1.22,1.18,1),
'magistral':(786,866,(.78,1.24,1.06),1.18,1.16,1),'korean':(867,940,(.82,1.20,1.03),1.12,1.14,1),
'escalope':(994,1060,(.90,1.09,1.0),1.08,1.18,1),'bavette':(1086,1180,(.70,1.18,1.16),1.10,1.12,1)}
OUT='../../ArzaUI/pub-786/public/clips'
def grade(img,g,expo,sat,warm,leve=0):
    a=img.astype(np.float32)/255; a=a+leve*a*np.exp(-a/.22) if leve else a
    a=np.power(np.clip(a,0,1),2.2)*np.array(g,np.float32)*expo; a[...,2]*=1+.03*warm; a[...,0]*=1-.04*warm
    k=np.maximum(a-.7,0); a=np.minimum(a,.7)+.3*(1-np.exp(-k/.3))
    a=np.power(np.clip(a,0,1),1/2.2); s=a*a*(3-2*a); q=.36 if not leve else .14; a=a*(1-q)+s*q
    Y=(a@np.array([.0722,.7152,.2126],np.float32))[...,None]; v=(a.max(2)-a.min(2))[...,None]
    hl=np.clip((Y-.68)/.24,0,1); hl=hl*hl*(3-2*hl)*np.clip(1-v/.32,0,1)      # assiettes neutres
    a=Y+(a-Y)*(sat+.2*(1-v))*(1-.75*hl)
    return np.clip(a,0,1)
def one(j):
    n,i,o,p=j; im=cv2.imread(f'src/f{i:04d}.jpg'); im=cv2.bilateralFilter(im,5,14,3)
    a=grade(im,*p); a=cv2.resize(a,(1080,1920),interpolation=cv2.INTER_LANCZOS4)
    b=cv2.GaussianBlur(a,(0,0),1.6); c=cv2.GaussianBlur(a,(0,0),14); a=a+(a-b)*.75+(a-c)*.10
    cv2.imwrite(f'{OUT}/{n}/{o:03d}.jpg',np.clip(a*255,0,255).astype(np.uint8),[1,88])
if __name__=='__main__':
    J=[]
    for n,(a,b,*p) in C.items():
        os.makedirs(f'{OUT}/{n}',exist_ok=True); J+=[(n,i,i-a,p) for i in range(a,b)]
    if len(sys.argv)>1: J=[j for j in J if j[0] in sys.argv[1:]]
    with Pool(2) as P: P.map(one,J,chunksize=8)
    print(len(J))
