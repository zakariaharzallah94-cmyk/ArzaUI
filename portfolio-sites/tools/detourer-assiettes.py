import cv2, numpy as np
from PIL import Image
out='/home/user/ArzaUI/portfolio-sites/restaurant/img/'
P={'boscaiola':((1088,1658,977),None),
   'pomodoro':((1128,1962,882),[(1240,1140),(1420,1110),(1560,1330),(1790,1900),(2170,2480),(2060,2620),(1900,2480),(1560,1750),(1250,1330)]),
   'spinaci':((1092,1820,994),[(1360,1240),(1400,980),(1560,700),(1880,60),(1980,20),(2080,60),(2060,200),(1760,820),(1720,1050),(1600,1300)]),
   'ragu':((1072,1139,903),None)}
for n,((cx,cy,r),poly) in P.items():
    im=cv2.imread(f'it/{n}.jpg'); h,w=im.shape[:2]
    m=np.full((h,w),cv2.GC_BGD,np.uint8)
    cv2.circle(m,(cx,cy),r+22,cv2.GC_PR_BGD,-1); cv2.circle(m,(cx,cy),r-4,cv2.GC_PR_FGD,-1); cv2.circle(m,(cx,cy),r-26,cv2.GC_FGD,-1)
    a=np.zeros((h,w),np.uint8); cv2.circle(a,(cx*8,cy*8),(r-5)*8,255,-1,cv2.LINE_AA,3)
    if poly:
        pm=np.zeros((h,w),np.uint8); cv2.fillPoly(pm,[np.array(poly)],1)
        s=.4; sm=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
        g=np.full((h,w),cv2.GC_BGD,np.uint8); g[pm==1]=cv2.GC_PR_FGD; 
        hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); 
        metal=(hsv[...,1]<60)&(hsv[...,2]>95 if n=='spinaci' else hsv[...,2]>0)
        g[(pm==1)&~metal]=cv2.GC_PR_BGD
        gs=cv2.resize(g,sm.shape[1::-1],interpolation=cv2.INTER_NEAREST)
        cv2.grabCut(sm,gs,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK)
        f=((gs==1)|(gs==3)).astype(np.uint8)*255
        f=cv2.morphologyEx(f,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)); f=cv2.morphologyEx(f,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
        nb,lab,st,_=cv2.connectedComponentsWithStats(f); 
        if nb>1: f=((lab==1+np.argmax(st[1:,4]))*255).astype(np.uint8)
        f=cv2.GaussianBlur(cv2.resize(f,(w,h),interpolation=cv2.INTER_CUBIC),(0,0),2.2); f=np.clip((f.astype(float)-110)*3,0,255).astype(np.uint8)
        a=np.maximum(a,f)
    R=int(r*1.42) if poly else int(r*1.42)
    # carré centré sur l'assiette pour qu'elle tourne sur son centre
    big=np.zeros((2*R,2*R,4),np.uint8); x0,y0=cx-R,cy-R
    ax,ay=max(0,x0),max(0,y0); bx,by=min(w,x0+2*R),min(h,y0+2*R)
    big[ay-y0:by-y0,ax-x0:bx-x0,:3]=cv2.cvtColor(im,cv2.COLOR_BGR2RGB)[ay:by,ax:bx]; big[ay-y0:by-y0,ax-x0:bx-x0,3]=a[ay:by,ax:bx]
    Image.fromarray(big).resize((1700,1700),Image.LANCZOS).save(out+n+'.webp',quality=84,alpha_quality=92)
for n,box,sz in [('machine',None,(2200,)),('salle',None,(2200,)),('nids',None,(1200,)),('terrasse',None,(2000,)),('tiramisu',None,(1200,))]:
    i=Image.open(f'it/{n}.jpg'); i=i.resize((sz[0],round(i.height*sz[0]/i.width)),Image.LANCZOS); i.save(out+n+'.webp',quality=80)
