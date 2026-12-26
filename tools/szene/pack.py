import numpy as np,cv2,os
W,H=4096,512
r=np.fromfile('land.bin',np.float32);a=r[:W*H*3].reshape(H,W,3);b=r[W*H*3:W*H*6].reshape(H,W,3);m=r[W*H*6:].reshape(H,W)
# Raender auffuellen, damit keine schwarzen Saeume entstehen
def fill(x,m):
    y=x*m[...,None];w=m.copy();out=x.copy();z=y.copy();ww=w.copy()
    for s in (1,2,4,8):
        bl=cv2.GaussianBlur(y,(0,0),s);bw=cv2.GaussianBlur(w,(0,0),s)[...,None];t=(ww<.02)&(bw[...,0]>1e-3);out[t]=(bl/np.maximum(bw,1e-6))[t];ww[t]=1
    return out
a=fill(a,m);b=fill(b,m)
A=np.clip(np.sqrt(np.clip(a,0,1))*255,0,255).astype(np.uint8)
B=np.clip(np.stack([b[...,0]*.5+.5,b[...,1]*.5+.5,b[...,2]],-1)*255,0,255).astype(np.uint8)
cv2.imwrite('land-farbe.jpg',A[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,80]);cv2.imwrite('land-form.jpg',B[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,76]);cv2.imwrite('land-maske.png',(m*255).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
alt=-34+(H-np.arange(H)-.5)*42/H
prof=np.array([alt[np.argmax(m[:,x]>.4)] if (m[:,x]>.4).any() else -34 for x in range(W)]);
u=(alt>-1);prof=np.array([max([-.3]+[alt[y] for y in range(H) if u[y] and m[y,x]>.4]) for x in range(W)])
np.save('prof.npy',prof);print('max',prof.max(),'median',np.median(prof),[os.path.getsize(f)//1024 for f in('land-farbe.jpg','land-form.jpg','land-maske.png')])
sun=np.array([.6,.45,.66]);n=b.copy();nz=np.sqrt(np.clip(1-n[...,0]**2-n[...,1]**2,0,1));li=np.clip(n[...,0]*sun[0]+n[...,1]*sun[1]+nz*sun[2],0,1)*1.6+.35
v=np.sqrt(np.clip(a*li[...,None],0,1));v=v*m[...,None]+np.array([.55,.65,.8])*(1-m[...,None])
v=(v*255).astype(np.uint8)[...,::-1];cv2.imwrite('/tmp/x.png',np.vstack([v[:,:2048],v[:,2048:]]))
