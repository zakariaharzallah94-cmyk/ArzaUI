import math,sys,os,io,concurrent.futures as cf,urllib.request,urllib.parse
import numpy as np,cv2
R=6378137; LAT,LON=43.84560,10.50612
X0=R*math.radians(LON); Y0=R*math.log(math.tan(math.pi/4+math.radians(LAT)/2)); N=3072; M=math.pi*R
def get(u):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'carte-3d/1.0'}),timeout=40).read()
        except Exception as e: err=e
    raise err
def dec(b): return cv2.imdecode(np.frombuffer(b,np.uint8),1)
def wms(nom,r):
    H=N*r/2; q=N//2; im=np.zeros((N,N,3),np.uint8)
    def f(a):
        i,j=a; x=X0-H+i*q*r; y=Y0+H-j*q*r
        u='http://www502.regione.toscana.it/ows_ofc/com.rt.wms.RTmap/wms?map=owsofc_rt&'+urllib.parse.urlencode(dict(service='WMS',request='GetMap',version='1.1.1',layers='rt_ofc.5k23.32bit',styles='',srs='EPSG:3857',bbox=f'{x},{y-q*r},{x+q*r},{y}',width=q,height=q,format='image/jpeg'))
        im[j*q:j*q+q,i*q:i*q+q]=dec(get(u))
    with cf.ThreadPoolExecutor(4) as e: list(e.map(f,[(i,j) for i in(0,1) for j in(0,1)]))
    cv2.imwrite(nom,im,[1,93]); print(nom,flush=True)
def tuiles(nom,z,url):
    r=2*M/(256*2**z); px=(X0+M)/r-N/2; py=(M-Y0)/r-N/2; tx0,ty0=int(px//256),int(py//256); n=13; im=np.zeros((n*256,n*256,3),np.uint8)
    def f(a):
        i,j=a; x,y=(tx0+i)%2**z,ty0+j
        if 0<=y<2**z: im[j*256:j*256+256,i*256:i*256+256]=dec(get(url.format(z=z,x=x,y=y)))
    with cf.ThreadPoolExecutor(6) as e: list(e.map(f,[(i,j) for i in range(n) for j in range(n)]))
    a,b=int(round(px-tx0*256)),int(round(py-ty0*256)); cv2.imwrite(nom,im[b:b+N,a:a+N],[1,93]); print(nom,r,flush=True)
S2='https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'
BM='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpg'
W='https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&CRS=EPSG:4326&STYLES=&FORMAT=image/jpeg&LAYERS=VIIRS_SNPP_CorrectedReflectance_TrueColor&TIME=2023-08-20&'
J={'a':lambda:[wms('ph03.jpg',.3),wms('ph12.jpg',1.2),wms('ph48.jpg',4.8)],
 'b':lambda:[tuiles('s14.jpg',14,S2),tuiles('s12.jpg',12,S2)],'c':lambda:[tuiles('s10.jpg',10,S2),tuiles('s8.jpg',8,S2)],
 'd':lambda:[tuiles('b8.jpg',8,BM),tuiles('b6.jpg',6,BM)],
 'e':lambda:[open('nu.jpg','wb').write(get(W+'BBOX=-90,-180,90,180&WIDTH=8192&HEIGHT=4096')),open('nue.jpg','wb').write(get(W+'BBOX=28,-14,60,34&WIDTH=6144&HEIGHT=4096'))]}
J[sys.argv[1]]()
