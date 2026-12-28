import numpy as np, struct
def lade(p):
    b=open(p,'rb').read(); i=b.index(struct.pack('<h',1013)+b[60-6:60-6],54) if 0 else 16+2*19; assert struct.unpack_from('<h',b,i)[0]==1013; n=struct.unpack_from('<i',b,i+2)[0]; o=i+6; V=np.frombuffer(b,'<f4',n*8,o).reshape(-1,8).astype(float); o+=n*32; F=[]
    while True:
        t=struct.unpack_from('<h',b,o)[0]; o+=2
        if t<0 or t>5 and t!=0: break
        m,c=struct.unpack_from('<ii',b,o); o+=8; I=np.frombuffer(b,'<i4',c,o); o+=4*c
        if t==0: F.append(I.reshape(-1,3))
        elif t==1: s=np.stack([I[:-2],I[1:-1],I[2:]],1); s[1::2]=s[1::2,::-1]; F.append(s)
        else: raise Exception(('prim',t))
    return V,np.concatenate(F)
if __name__=='__main__':
    import glob
    for f in sorted(glob.glob('cel/*.cmod')):
        V,F=lade(f); p=V[:,:3]; r=np.linalg.norm(p,axis=1); print(f,V.shape,F.shape,'min',p.min(0).round(3),'max',p.max(0).round(3))
        best=[]
        for ax in range(3):
            for s in(1,-1):
                lat=np.arcsin(p[:,ax]*s/r); v=.5-lat/np.pi
                for a,bx in((0,1),(1,0),(0,2),(2,0),(1,2),(2,1)):
                    if ax in(a,bx): continue
                    for s2 in(1,-1):
                        for s3 in(1,-1):
                            u=np.arctan2(p[:,a]*s2,p[:,bx]*s3)/2/np.pi; d=(V[:,6]-u)%1; z=np.exp(2j*np.pi*d).mean(); off=np.angle(z)/2/np.pi; best.append((np.abs((d-off+.5)%1-.5).mean()+np.abs(V[:,7]-v).mean(),ax,s,a,s2,bx,s3,round(off%1,3)))
        print(sorted(best)[:2])
