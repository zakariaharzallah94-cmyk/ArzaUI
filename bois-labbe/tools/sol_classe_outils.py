import numpy as np, cv2
R=700; k=2; N=2*R*k
def remplir(M,g,v,k=k):
    px=lambda l:np.round((np.asarray(l,float)[:,:2]+R)*k*16-8).astype(np.int32)
    for q in (g.geoms if hasattr(g,'geoms') else [g]):
        if q.geom_type!='Polygon' or q.is_empty: continue
        x0,z0,x1,z1=q.bounds; a,b=max(0,int((z0+R)*k)-2),min(M.shape[0],int((z1+R)*k)+3); c,d=max(0,int((x0+R)*k)-2),min(M.shape[1],int((x1+R)*k)+3)
        if a>=b or c>=d: continue
        m=np.zeros((b-a,d-c),np.uint8); o=np.array([c*16,a*16]); cv2.fillPoly(m,[px(q.exterior.coords)-o]+[px(i.coords)-o for i in q.interiors],1,shift=4); M[a:b,c:d][m>0]=v
def masque(g,k=k,n=None):
    M=np.zeros((n or 2*R*k,)*2,np.uint8); remplir(M,g,1,k); return M>0
