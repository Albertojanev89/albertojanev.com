import numpy as np,cv2
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Ro
B='/home/claude/albertojanev.com/bilder/astro/'
st=np.load('tetra3/tetra3/data/default_database.npz',allow_pickle=True)['star_table']; XYZ=st[:,2:5].astype(float); MAG=st[:,5]
def v(ra,de): ra,de=np.radians(ra),np.radians(de); return np.array([np.cos(de)*np.cos(ra),np.cos(de)*np.sin(ra),np.sin(de)])
S=dict(vega=v(279.235,38.784),deneb=v(310.358,45.280),altair=v(297.696,8.868),m31=v(10.685,41.269),m8=v(270.9,-24.38),sadr=v(305.557,40.257),antares=v(247.352,-26.432),m24=v(274.2,-18.5),rasal=v(263.734,12.56))
G=np.array([[-.0548755604,-.8734370902,-.4838350155],[.4941094279,-.4448296300,.7469822445],[-.8676661490,-.1980763734,.4559837762]])
def cents(f,n):
    im=cv2.imread(B+f); g=im.astype(np.float32).mean(2); d=cv2.GaussianBlur(g,(0,0),1.2)-cv2.GaussianBlur(g,(0,0),7)
    mx=cv2.dilate(d,np.ones((9,9))); y,x=np.where((d==mx)&(d>4)); o=np.argsort(-d[y,x])[:n]; y,x=y[o],x[o]
    P=[]
    for a,b in zip(x,y):
        w=np.clip(d[max(0,b-3):b+4,max(0,a-3):a+4],0,None); yy,xx=np.mgrid[max(0,b-3):max(0,b-3)+w.shape[0],max(0,a-3):max(0,a-3)+w.shape[1]]; P.append(((w*xx).sum()/w.sum(),(w*yy).sum()/w.sum()))
    return im,np.array(P)
def rect(p,V,W,H):
    c=Ro.from_rotvec(p[:3]).apply(V); z=np.where(c[:,2]>.05,c[:,2],np.nan); x,y=c[:,0]/z,c[:,1]/z; r=x*x+y*y; k=1+p[4]*r+p[5]*r*r
    return np.c_[W/2+p[6]+p[3]*x*k,H/2+p[7]+p[3]*y*k]
def solve(f,M,f0,n=700,proj=rect,extra=4,steps=((6,40),(6.5,18),(7,8),(7,5),(7,4))):
    im,P=cents(f,n); H,W=im.shape[:2]; names=list(M); V=np.array([S[k] for k in names]); q=np.array([M[k] for k in names],float)
    best=None
    for s in range(60):
        r=Ro.random(random_state=s).as_rotvec(); x=np.r_[r,f0]
        fn=lambda x:np.nan_to_num(proj(np.r_[x,np.zeros(extra)],V,W,H)-q,nan=3000).ravel()
        o=least_squares(fn,x,x_scale=np.r_[.1,.1,.1,100]);
        if best is None or o.cost<best.cost: best=o
    print(f,'init rms',np.sqrt(2*best.cost/len(names)),best.x[3]); p=np.r_[best.x,np.zeros(extra)]; T=cKDTree(P)
    for m,rad in steps:
        sel=MAG<m
        for _ in range(4):
            Q=proj(p,XYZ[sel],W,H); ok=np.isfinite(Q).all(1); ok[ok]&=(Q[ok]>0).all(1)&(Q[ok,0]<W)&(Q[ok,1]<H); Vv=XYZ[sel][ok]; d,i=T.query(Q[ok]); g=d<rad
            o=least_squares(lambda x:np.nan_to_num(proj(x,Vv[g],W,H)-P[i[g]],nan=300).ravel(),p,loss='soft_l1',f_scale=2,x_scale=np.r_[.01,.01,.01,10,.01,.01,5,5][:len(p)]); p=o.x
        print(m,rad,'match',g.sum(),'/',ok.sum(),'med',np.median(d[g]).round(2))
    return im,p
if __name__=='__main__':
    im,p=solve('p2-stack.jpg',dict(vega=(729,185),deneb=(472,409),altair=(947,647)),1000); print(p); np.save('p2.npy',p)
    im,p=solve('p3-stack.jpg',dict(vega=(645,85),altair=(359,556),m8=(670,1045)),900); print(p); np.save('p3.npy',p)
