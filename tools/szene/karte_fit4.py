from fit import *
def poly(q,W,H,d):
    x=(q[:,0]-W/2)/(W/2);y=(q[:,1]-H/2)/(W/2);return np.stack([x**i*y**j for i in range(d+1) for j in range(d+1-i)],1)
def pano(p,V,W,H,mode):
    c=Ro.from_rotvec(p[:3]).apply(V); a=np.arctan2(c[:,0],c[:,2]);h=np.arcsin(np.clip(-c[:,1],-1,1))
    g=h if mode==0 else np.arctanh(np.sin(np.clip(h,-1.45,1.45))) if mode==1 else np.tan(np.clip(h,-1.3,1.3))
    return np.c_[W/2+p[3]*a,p[5]-p[4]*g]
def warp(f,base,out,steps,mk=3.8):
    im,PA=cents(f,3500);H,W=im.shape[:2];A=base(XYZ,W,H);fin=np.isfinite(A).all(1)&(np.abs(A)<1e4).all(1);C=None;D=0
    def ap(A,C,D): return A+(poly(A,W,H,D)@C if C is not None else 0)
    for m,rad,n,d in steps:
        T=cKDTree(PA[:n]);sel=fin&(MAG<m)
        for _ in range(8):
            Q=ap(A[sel],C,D);ok=(Q>0).all(1)&(Q[:,0]<W)&(Q[:,1]<H);dd,i=T.query(Q[ok]);g=dd<rad;s=A[sel][ok][g];t=PA[:n][i[g]]-s
            w=np.ones(g.sum());B=poly(s,W,H,d)
            for _ in range(8):
                sw=np.sqrt(w)[:,None];lam=np.eye(B.shape[1])*.05;c=np.linalg.solve((B*w[:,None]).T@B+lam,(B*w[:,None]).T@t);r=np.linalg.norm(B@c-t,axis=1);w=1/(1+(r/(rad/3))**2)
            C,D=c,d
        print(' ',m,rad,'deg',d,'match',g.sum(),'/',ok.sum(),'med/rad',(np.median(dd[g])/rad).round(2))
    Q=ap(A,C,D)
    for a in Q[fin&(MAG<mk)]:
        if (a>0).all() and a[0]<W and a[1]<H: cv2.circle(im,(int(a[0]),int(a[1])),9,(0,255,0),1)
    cv2.imwrite(out+'chk.png',im);np.savez(out+'_w.npz',C=C,D=D);return C,D
if __name__=='__main__':
    p=np.load('p3.npy');print('p3');warp('p3-stack.jpg',lambda V,W,H:rect(p,V,W,H),'p3',((5,8,500,2),(5.5,6,900,3),(6,4,1500,3),(6.5,3,2500,3)))
    p2=np.load('p2.npy');print('p2');warp('p2-stack.jpg',lambda V,W,H:rect(p2,V,W,H),'p2',((3.2,26,40,1),(3.6,20,90,2),(4.2,15,180,2),(4.8,10,350,3),(5.3,7,700,3),(6,4.5,1500,3),(6.5,3,2500,4)))
    M=dict(vega=(970,20),deneb=(522,272),altair=(1247,429),m31=(252,762),m8=(1733,640));V=np.array([S[k] for k in M]);q=np.array(list(M.values()),float);W,H=2000,1020
    for mode in (0,1,2):
        b=None
        for s in range(80):
            o=least_squares(lambda x:(pano(x,V,W,H,mode)-q).ravel(),np.r_[Ro.random(random_state=s).as_rotvec(),700,700,900],x_scale=np.r_[.1,.1,.1,100,100,100],max_nfev=80)
            if o.x[3]>0 and o.x[4]>0 and (b is None or o.cost<b.cost): b=o
        print(mode,np.sqrt(b.cost*2/10),b.x.round(3));np.save(f'pa{mode}.npy',b.x)
