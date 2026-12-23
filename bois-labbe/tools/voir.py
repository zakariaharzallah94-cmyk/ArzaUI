import json, requests, cv2, numpy as np, sys, os, time
from concurrent.futures import ThreadPoolExecutor
P=json.load(open('photos.json')); S=requests.Session()
def d(i,q='sd'):
    f=f'ph/{i}_{q}.jpg'
    for k in range(4):
        if os.path.exists(f) and os.path.getsize(f)>5000: break
        try: open(f,'wb').write(S.get(P[i][4].replace('/sd.jpg','/'+q+'.jpg'),timeout=30).content)
        except Exception: time.sleep(1+k)
    return cv2.imread(f)
def planche(ids,nom,col=4,w=480):
    with ThreadPoolExecutor(4) as e: I=list(e.map(d,ids))
    t=[]
    for i,im in zip(ids,I):
        h=int(w*.75); j=np.zeros((h,w,3),np.uint8)
        if im is not None: k=min(w/im.shape[1],h/im.shape[0]); r=cv2.resize(im,None,fx=k,fy=k,interpolation=3); j[:r.shape[0],:r.shape[1]]=r
        cv2.putText(j,f'{i} {P[i][0]:.0f},{P[i][1]:.0f} az{P[i][2]}',(6,h-8),0,.55,(0,255,255),2); t.append(j)
    while len(t)%col: t.append(np.zeros_like(t[0]))
    cv2.imwrite(nom,np.vstack([np.hstack(t[k:k+col]) for k in range(0,len(t),col)]))
if __name__=='__main__':
    if sys.argv[1]=='auto':
        sel=[]
        for i in sorted(range(len(P)),key=lambda i:P[i][0]**2+P[i][1]**2):
            p=P[i]
            if all((p[0]-P[j][0])**2+(p[1]-P[j][1])**2>75**2 for j in sel): sel.append(i)
            if len(sel)==20: break
        planche(sel,'planche1.jpg')
    else: planche(list(map(int,sys.argv[2:])),sys.argv[1])
