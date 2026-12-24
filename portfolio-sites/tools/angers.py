# python angers.py <dossier avec b-ORTHOPHOTOS.jpg et bati.json> <couvreur/img> : photo aérienne IGN + contour et surface de chaque toit
import json,sys,math,numpy as np,cv2
D,S=sys.argv[1:3]; X,Y,W,H=432152,6713554,300,170; im=cv2.imread(D+'/b-ORTHOPHOTOS.jpg'); h,w=im.shape[:2]; k=w/W
f=json.load(open(D+'/bati.json'))['features']; dx,dy=(float(sys.argv[3]),float(sys.argv[4])) if len(sys.argv)>4 else (0,0); R=[]
for q in f:
    p=q['properties']
    for g in q['geometry']['coordinates']:
        P=np.array([[c[0]-(X-W/2)+dx,(Y+H/2)-c[1]+dy] for c in g[0]]); a=abs(sum(P[i][0]*P[i-1][1]-P[i-1][0]*P[i][1] for i in range(len(P))))/2; c=P.mean(0)
        if a<28 or not(3<c[0]<W-3 and 3<c[1]<H-3): continue
        for t in g[1:]: Q=np.array([[c[0],c[1]] for c in t]); a-=abs(sum(Q[i][0]*Q[i-1][1]-Q[i-1][0]*Q[i][1] for i in range(len(Q))))/2
        dz=(p.get('altitude_maximale_toit') or 0)-(p.get('altitude_minimale_toit') or 0); pente=1.36 if dz>2.4 else 1.18 if dz>1.2 else 1.02
        e=cv2.approxPolyDP((P*100).astype(np.int32)[:,None],14,True)[:,0]/100; R.append((round(a*pente),pente>1.1,[[round(float(v),1) for v in z] for z in e]))
R.sort(key=lambda r:-r[0]); json.dump(dict(w=W,h=H,t=[dict(s=r[0],p=r[1],d='M'+'L'.join(f'{x} {y}' for x,y in r[2])+'Z') for r in R]),open(S+'/angers.json','w'),separators=(',',':'))
g=cv2.GaussianBlur(im,(0,0),2.2); im2=np.clip(im.astype(np.float32)*1.55-g.astype(np.float32)*.55,0,255); im2=np.clip((im2/255)**.86*255*1.03,0,255).astype(np.uint8); cv2.imwrite(S+'/angers.webp',cv2.resize(im2,(2000,int(2000*h/w)),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,74])
if len(sys.argv)>5:
    v=im2.copy(); [cv2.polylines(v,[(np.array(r[2])*k).astype(np.int32)],True,(0,190,255),3) for r in R]; cv2.imwrite(sys.argv[5],cv2.resize(v,(1500,850),interpolation=cv2.INTER_AREA))
print(len(R),[r[0] for r in R[:12]])
