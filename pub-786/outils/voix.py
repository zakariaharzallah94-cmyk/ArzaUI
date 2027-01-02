import subprocess as sp,json,numpy as np,soundfile as sf
P={'v0':(0.30,1.16),'v1':(3.70,7.62),'v2a':(8.90,9.60),'v2b':(10.62,12.10),'v3':(28.70,30.02),'v4':(30.62,32.56),'v5':(36.02,37.10),'v6':(41.45,44.95),'v7':(46.06,48.36),'v8':(33.02,35.48)}
V=1.1
for n,(a,b) in P.items():
    f=f"atrim={a}:{b},asetpts=N/SR/TB,highpass=f=95,equalizer=f=280:t=q:w=1:g=-2.5,equalizer=f=3300:t=q:w=1.1:g=3,highshelf=f=7500:g=2.5,acompressor=threshold=0.05:ratio=3.5:attack=6:release=90:makeup=2,rubberband=tempo={V}:formant=preserved,afade=t=in:d=0.02"
    sp.run(['ffmpeg','-v','error','-y','-i','net/df26/mono.wav','-af',f,'-ar','48000','-ac','1',f'voix/{n}.wav'],check=True)
    x,sr=sf.read(f'voix/{n}.wav'); h=int(.05*sr); e=np.array([(x[i:i+h]**2).mean() for i in range(0,len(x)-h,h)]); act=e[e>e.max()*.02].mean()
    x=x*(10**(-17/20)/np.sqrt(act)); k=int(.03*sr); x[-k:]*=np.linspace(1,0,k); p=np.abs(x).max()
    x=np.tanh(x*1.0/0.9)*0.9; sf.write(f'voix/{n}.wav',x,sr); fl=10*np.log10(np.sort(e)[:max(2,len(e)//10)].mean()+1e-12)+20*np.log10(10**(-17/20)/np.sqrt(act))
    print(n,round(len(x)/sr,2),'crête',round(p,2),'fond',round(fl,1))
