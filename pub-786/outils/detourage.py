import torch,numpy as np,cv2,sys,os,time
from transformers import Sam2VideoModel,Sam2VideoProcessor
torch.set_num_threads(int(os.environ.get('N','4')))
C={'gratine':(240,196,46,[(20,300,720,1280),(20,235,420,520)]),
'bao':(694,690,36,[(0,330,400,860),(400,390,720,1040)]),
'smash':(738,726,38,[(0,420,640,1000),(640,430,720,1000)]),
'magistral':(790,786,60,[(0,380,720,1280),(0,395,200,560)]),
'korean':(869,867,44,[(0,215,720,960)]),
'escalope':(996,994,56,[(10,130,720,985),(400,130,720,300),(0,180,270,470)]),
'bavette':(1092,1086,36,[(0,145,720,1280),(0,140,430,420),(370,150,720,460)])}
m=Sam2VideoModel.from_pretrained('sam2',dtype=torch.float32).eval(); P=Sam2VideoProcessor.from_pretrained('sam2')
OUT='/home/user/ArzaUI/pub-786/public/coupe'; test='-t' in sys.argv; L=[a for a in sys.argv[1:] if a in C] or list(C); pl=[]
for n in L:
    a,base,k,O=C[n]; t=time.time(); os.makedirs(f'{OUT}/{n}',exist_ok=True); M=np.eye(3); pg=None
    for i in range(1 if test else k):
        im=cv2.imread(f'src/f{a+i:04d}.jpg'); g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
        if pg is not None:
            z=np.zeros_like(g); x1,y1,x2,y2=[int(v) for v in B[0]]; z[max(y1,0):y2,max(x1,0):x2]=255
            p=cv2.goodFeaturesToTrack(pg,400,.01,9,mask=z); q,s,_=cv2.calcOpticalFlowPyrLK(pg,g,p,None,winSize=(31,31),maxLevel=4); s=s.ravel()==1
            A,_=cv2.estimateAffinePartial2D(p[s],q[s],ransacReprojThreshold=3); 
            if A is not None: M=np.vstack([A,[0,0,1]])@M
        pg=g; B=[]
        for b in O:
            c=np.array([[b[0],b[1],1],[b[2],b[1],1],[b[0],b[3],1],[b[2],b[3],1]],float)@M.T
            x1,y1,x2,y2=c[:,0].min(),c[:,1].min(),c[:,0].max(),c[:,1].max()
            if b[0]<=2: x1=0
            if b[2]>=718: x2=720
            if b[3]>=1278: y2=1280
            B.append([float(max(0,x1)),float(max(0,y1)),float(min(720,x2)),float(min(1280,y2))])
        B=[b for b in B if b[2]-b[0]>25 and b[3]-b[1]>25]
        with torch.inference_mode():
            s=P.init_video_session(video=[im[...,::-1]],inference_device='cpu',dtype=torch.float32)
            P.add_inputs_to_inference_session(s,frame_idx=0,obj_ids=list(range(1,len(B)+1)),input_boxes=[B])
            o=m(inference_session=s,frame_idx=0); q=P.post_process_masks([o.pred_masks],original_sizes=[[1280,720]],binarize=False)[0].float().numpy().reshape(-1,1280,720).max(0)
        h=(q>0).astype(np.uint8); nb,lab,st,_=cv2.connectedComponentsWithStats(h,connectivity=8)
        for j in range(1,nb):
            if st[j,4]<2500: h[lab==j]=0
        h=np.maximum.accumulate(h,0)*255; h=cv2.morphologyEx(h,cv2.MORPH_OPEN,np.ones((5,9),np.uint8)); f=cv2.resize(h,(1080,1920),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255
        f=cv2.GaussianBlur(f,(0,0),2.2); f=np.clip((f-.4)/.45,0,1)
        c=cv2.imread(f'/home/user/ArzaUI/pub-786/public/clips/{n}/{a-base+i:03d}.jpg'); cv2.imwrite(f'{OUT}/{n}/{i:03d}.webp',np.dstack([c,(f*255).astype(np.uint8)]),[1,88])
        if i in (0,k//3,2*k//3,k-1): pl.append(cv2.resize((c*f[...,None]+np.array([0,200,0])*(1-f[...,None])).astype(np.uint8),(200,356)))
    print(n,k,round(time.time()-t,1),flush=True)
cv2.imwrite('m-'+'-'.join(L)+'.jpg',np.hstack(pl))
