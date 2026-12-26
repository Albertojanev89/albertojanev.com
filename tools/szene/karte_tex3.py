exec(open('tex.py').read().split("out=255*")[0])
T1,M1=T.copy(),M.copy()
p3=np.load('p3.npy');z=np.load('p3_w.npz');C3,D3=z['C'],int(z['D'])
im=cv2.imread(B+'p3-stack.jpg').astype(np.float32);H,W=im.shape[:2]
im=cv2.fastNlMeansDenoisingColored(im.astype(np.uint8),None,5,9,5,15).astype(np.float32)*.75+im*.25
def tp(V):
    A=rect(p3,V,W,H);A[~np.isfinite(A).all(1)]=-9999;A=np.clip(A,-3000,5000);return A+poly(A,W,H,D3)@C3
P=tp(V);P[~np.isfinite(P).all(1)]=-9999
far=(Ro.from_rotvec(p3[:3]).apply(V)[:,2]<.35);P[far]=-9999
mx=P[:,0].astype(np.float32).reshape(th,tw);my=P[:,1].astype(np.float32).reshape(th,tw)
print('GC px',tp(G[0:1]*1.))
hor=np.interp(np.arange(W),[0,60,130,200,290,370,470,520,620,680,760,840,900,953],[960,1010,1065,1080,1140,1180,1240,1215,1185,1175,1172,1195,1220,1225])-10
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
mask=np.clip((hor[None]-yy)/40,0,1)*np.clip(np.minimum(xx-10,W-22-xx)/70,0,1)*np.clip((yy-5)/60,0,1);mask*=1-cv2.GaussianBlur(((xx>640)&(yy<115)).astype(np.float32),(0,0),14)
s=8;w8,h8=W//s,H//s;sm=cv2.resize(cv2.erode(cv2.GaussianBlur(im,(0,0),3),np.ones((5,5))),(w8,h8),interpolation=cv2.INTER_AREA)
c=Ro.from_rotvec(p3[:3]).apply(gl);k=c[:,2]>.35;q=tp(gl[k]);gcc=gl[k]@G.T
bb=LinearNDInterpolator(q,np.degrees(np.arcsin(gcc[:,2])))(*np.meshgrid((np.arange(w8)+.5)*s,(np.arange(h8)+.5)*s))
yy2,xx2=np.mgrid[0:h8,0:w8];X=xx2*s/W*2-1;Y=yy2*s/H*2-1;mm=cv2.resize(mask,(w8,h8))>.6
F=np.stack([X**i*Y**j for i in range(5) for j in range(5-i)],-1);sel=mm&(np.abs(bb)>12+4*np.clip(Y,0,1))&np.isfinite(bb)
bg=np.zeros(sm.shape,np.float32)
for ch in range(3):
    A=F[sel];y=sm[...,ch][sel];w=np.ones(len(y))
    for _ in range(12):
        co=np.linalg.solve((A*w[:,None]).T@A+np.eye(A.shape[1])*3,(A*w[:,None]).T@y);r=y-A@co;w=np.where(r>0,1/(1+(r/4)**2),1)
    bg[...,ch]=F@co
sig=im-cv2.resize(bg,(W,H),interpolation=cv2.INTER_CUBIC)
T3=cv2.remap(sig,mx,my,cv2.INTER_CUBIC,borderValue=0);M3=cv2.remap(mask,mx,my,cv2.INTER_LINEAR,borderValue=0)*np.clip((36-bd)/9,0,1)
ld=np.degrees(l)
ov=(ld>17)&(ld<34)&(bd<9)&(M3>.9)&(M1>.9);bl=lambda a:cv2.GaussianBlur(a,(0,0),10)
g3=[np.sum(bl(T1)[...,i][ov])/np.sum(bl(T3)[...,i][ov]) for i in range(3)];print('gain',g3)
T3=T3*np.array(g3,np.float32)
np.savez('t3.npz',T1=T1,M1=M1,T3=T3,M3=M3)
sm3=np.clip(T3,0,None)*M3[...,None]
cv2.imwrite('t3.png',np.clip(255*(1-np.exp(-sm3/105)),0,255).astype(np.uint8)[:, 900:])
