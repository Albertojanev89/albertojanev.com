from fit4 import *
import json
pp=np.load('pa0.npy');z=np.load('pano_w.npz');C,D=z['C'],int(z['D'])
im=cv2.imread(B+'pano-nachher.jpg').astype(np.float32);H,W=im.shape[:2]
def topix(V):
    A=pano(pp,V,W,H,0);return A+poly(A,W,H,D)@C
L0,L1,B0,B1,PD=-24.,150.,-36.,36.,12
tw,th=int((L1-L0)*PD),int((B1-B0)*PD)
l=np.radians(L1-(np.arange(tw)+.5)/PD);b=np.radians(B1-(np.arange(th)+.5)/PD);l,b=np.meshgrid(l,b)
g=np.stack([np.cos(b)*np.cos(l),np.cos(b)*np.sin(l),np.sin(b)],-1).reshape(-1,3);V=g@G
P=topix(V).astype(np.float32);mx=P[:,0].reshape(th,tw);my=P[:,1].reshape(th,tw)
# Vordergrundmaske: Horizontlinie je Spalte
hor=np.interp(np.arange(W),[0,300,600,625,640,700,760,900,1100,1180,1240,1330,1400,1480,1560,1740,1900,2000],[935,918,905,820,800,795,805,785,805,770,745,745,770,820,880,880,880,900])-14
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
sky=np.clip((hor[None]-yy)/45,0,1);edge=np.clip(np.minimum(xx,W-1-xx)/70,0,1)*np.clip(yy/50+.0,0,1);mask=(sky*edge).astype(np.float32)
# Hintergrund (Lichtverschmutzung) aus Flaechen ohne Milchstrasse
s=8;sm=cv2.resize(cv2.erode(cv2.GaussianBlur(im,(0,0),2),np.ones((3,3))),(W//s,H//s),interpolation=cv2.INTER_AREA)
# galaktische Breite je Bildpunkt per Rueckabbildung
from scipy.interpolate import LinearNDInterpolator
gl=np.random.default_rng(1).normal(size=(60000,3));gl/=np.linalg.norm(gl,axis=1)[:,None];pp_=topix(gl);k=(np.abs(pp_[:,0]-W/2)<W*.6)&(np.abs(pp_[:,1]-H/2)<H*.6);c=Ro.from_rotvec(pp[:3]).apply(gl);k&=c[:,2]>-.6
gc=gl@G.T;bb=LinearNDInterpolator(pp_[k],np.degrees(np.arcsin(gc[k,2])))(*np.meshgrid((np.arange(W//s)+.5)*s,(np.arange(H//s)+.5)*s))
yy2,xx2=np.mgrid[0:H//s,0:W//s];X=(xx2*s/W*2-1);Y=(yy2*s/H*2-1)
mm=cv2.resize(mask,(W//s,H//s))>.5
F=np.stack([X**i*Y**j for i in range(6) for j in range(6-i)],-1)
lim=13+7*np.clip(X-.45,0,1)
sel=mm&(np.abs(bb)>lim)&np.isfinite(bb)
bg=np.zeros(sm.shape,np.float32)
for ch in range(3):
    A=F[sel];y=sm[...,ch][sel];w=np.ones(len(y))
    for _ in range(12):
        co=np.linalg.solve((A*w[:,None]).T@A+np.eye(A.shape[1])*3,(A*w[:,None]).T@y);r=y-A@co;w=np.where(r>0,1/(1+(r/4)**2),1)
    bg[...,ch]=F@co
np.save('bgdbg.npy',bg);cv2.imwrite('bg.png',np.clip(bg,0,255))
sig=im-cv2.resize(bg,(W,H),interpolation=cv2.INTER_CUBIC)
T=cv2.remap(sig,mx,my,cv2.INTER_CUBIC,borderValue=0);M=cv2.remap(mask,mx,my,cv2.INTER_LINEAR,borderValue=0)
bd=np.degrees(np.abs(b));M=M*np.clip((36-bd)/9,0,1)
T=np.clip(T,0,None)*M[...,None]
lum=T.mean(2);print('p99',np.percentile(lum[(M>.9)&(bd<10)],[50,90,99]))
out=255*(1-np.exp(-T*1.0/105));cv2.imwrite('tex.png',out);cv2.imwrite('mask.png',M*255)
cv2.imwrite('tex.jpg',out,[cv2.IMWRITE_JPEG_QUALITY,78]);import os;print(tw,th,os.path.getsize('tex.jpg')//1024)
