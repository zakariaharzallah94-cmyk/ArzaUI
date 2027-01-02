# netteté des images intermédiaires, comparée à celle des deux vraies images voisines : <1 = flou ou bavure
import cv2, glob, os, sys, numpy as np
from concurrent.futures import ProcessPoolExecutor
R='/home/user/pub3d/dix/rendus'; PAS=.75; FM=os.environ.get("FM","large")
def lap(p):
    g=cv2.cvtColor(cv2.imread(p),cv2.COLOR_BGR2GRAY).astype(np.float32); g=cv2.resize(g,((1280,720) if FM=="large" else (720,1280))) ; l=np.abs(cv2.Laplacian(cv2.GaussianBlur(g,(0,0),.8),cv2.CV_32F))
    return cv2.resize(l,((16,9) if FM=="large" else (9,16)),interpolation=cv2.INTER_AREA)
def site(s):
    N=sorted(float(os.path.basename(p)[len(FM)+1:-5]) for p in glob.glob(f'{R}/{s}/{FM}_????.webp')+glob.glob(f'{R}/{s}/{FM}_????.??.webp'))
    F=sorted(glob.glob(f'{R}/{s}/flu-{FM}/????.webp')); L=[lap(p) for p in F]; o=[]
    for k in range(len(F)):
        x=k*PAS
        if any(abs(n-x)<1e-3 for n in N): continue
        a=max(n for n in N if n<=x); b=min([n for n in N if n>=x] or [N[-1]]); i,j=int(round(a/PAS)),min(len(F)-1,int(round(b/PAS)))
        m=np.minimum(L[i],L[j]); z=m>1.2
        if z.sum()<6: continue
        r=(L[k]/np.maximum(m,.01))[z]; o.append((round(float(np.percentile(r,15)),2),x,a,b))
    return s,sorted(o)[:26]
if __name__=='__main__':
    with ProcessPoolExecutor(4) as e:
        for s,o in e.map(site,sys.argv[1:] or 'lormeau trattoria vauquelot lagrive piscine altana cape lunettes'.split()): print(s,' '.join(f'{x:g}:{r}' for r,x,a,b in sorted(o,key=lambda t:t[1])))
