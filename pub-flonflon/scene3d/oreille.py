# écoute : durée, attaques (heure, force), couleur du son (grave / médium / aigu) de chaque bruitage
import glob,subprocess,numpy as np,sys
from concurrent.futures import ProcessPoolExecutor as P
def f(p):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar','24000','-f','f32le','-'],capture_output=True).stdout,np.float32); x=x[:24000*60]
    n=240; e=np.sqrt(np.convolve(x**2,np.ones(n)/n,'same')[::n]); d=np.diff(np.maximum(e,1e-5)); m=x.max() if len(x) else 1
    pk=[]; 
    for i in np.argsort(-d):
        if all(abs(i-j)>12 for j in pk): pk.append(i)
        if len(pk)>=12: break
    S=np.abs(np.fft.rfft(x))**2; fr=np.fft.rfftfreq(len(x),1/24000); b=[S[(fr>=a)&(fr<z)].sum() for a,z in ((20,250),(250,2000),(2000,12000))]; s=sum(b)
    return f"{p[:4]} {len(x)/24000:5.1f}s pic {abs(x).max():.2f} grave/med/aigu {b[0]/s:.2f}/{b[1]/s:.2f}/{b[2]/s:.2f} | "+' '.join(f'{i/100:.2f}:{e[i:i+6].max():.2f}' for i in sorted(pk))
if __name__=='__main__':
    with P(2) as q:
        for l in q.map(f,sorted(glob.glob('*.mp3'))): print(l)
