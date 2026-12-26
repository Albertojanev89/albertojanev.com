exec(open('ganz.py').read().split("# Umrisse der")[0].replace("ci=np.where(np.isfinite(a[:,3]),a[:,3],.6)","exec(open('korr.py').read())"))
K=np.zeros((1024,2048),np.float32)
mw=json.load(open('d3-celestial/data/mw.json'))
def fill(ring):
    r=np.array(ring);u=np.degrees(np.unwrap(np.radians(r[:,0])));pts=np.stack([u,r[:,1]],1);w=u[-1]-u[0];t=np.zeros((1024,2048),np.uint8)
    if abs(w)>180: pts=np.vstack([pts,[u[-1],90.5],[u[0],90.5]])
    for k in(-720,-360,0,360,720):
        q=np.stack([(pts[:,0]+k+180)/360*2048,(90-pts[:,1])/180*1024],1).round().astype(np.int32);z=np.zeros_like(t);cv2.fillPoly(z,[q],1);t|=z
    return t
for f_ in mw['features']:
    lay=np.zeros((1024,2048),np.uint8)
    for poly in f_['geometry']['coordinates']:
        for ring in poly: lay^=fill(ring)
    if lay[:, :].mean()>.5: lay=1-lay
    K+=lay
gy,gx=np.mgrid[0:H,0:W];L=np.radians(180-(gx+.5)/W*360);Bt=np.radians(90-(gy+.5)/H*180)
g=np.stack([np.cos(Bt)*np.cos(L),np.cos(Bt)*np.sin(L),np.sin(Bt)],-1)@G
rr=np.degrees(np.arctan2(g[...,1],g[...,0]));dd=np.degrees(np.arcsin(g[...,2].clip(-1,1)));bd=np.degrees(Bt);ld=np.degrees(L)
K=cv2.remap(K,((rr+180)/360*2048).astype(np.float32),((90-dd)/180*1024).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
def bl(im,deg):
    s=deg*W/360;p=int(4*s)+8;q=np.concatenate([im[:,-p:],im,im[:,:p]],1);return cv2.GaussianBlur(q,(0,0),s)[:,p:-p]
Ks=bl(K,.7)*.6+bl(K,2.0)*.4
# Grundlicht: Dichte ueber dem Himmelshintergrund, nach galaktischer Breite gedaempft
bg=np.stack([np.median(D[...,c][np.abs(bd)>50]) for c in range(3)]);S=np.clip(D-bg*1.05,0,None);ref=np.percentile(S.mean(2)[np.abs(bd)<6],90);S=S/ref
lum=S.mean(2,keepdims=True);S=lum+(S-lum)*.75
env=np.exp(-(np.clip(np.abs(bd)-6,0,None)/11)**2)[...,None]
diff=(Ks/5)[...,None]*np.array([1.0,.93,.86],np.float32)
Sw=np.stack([bl(S[...,c].astype(np.float32),.45) for c in range(3)],-1);Sc=np.clip((S*.35+Sw*.65)/1.0,0,1.7);sm_=Sc.mean(2,keepdims=True);Sc=np.clip(sm_+(Sc-sm_)*1.35,0,None)
E=(Sc**1.9)*.34*(.25+Ks[...,None]/5*1.5)+(Ks/5)[...,None]**1.5*np.array([1.0,.90,.78],np.float32)*.62*(.35+.75*np.clip(Sc,0,1.3))
E=E*np.array([1.0,.955,.93])*(env*.97+.03)
# feine Sterne 6,5 bis 11,5 mag
st=(m>6.5)&(m<11.6);P=np.stack([acc(st,(10**(-.33*(m-6.5))*(1+[.9,0,-.9][c]*(tb-.42))).astype(np.float32)) for c in range(3)],-1)
P=np.stack([cv2.GaussianBlur(P[...,c],(0,0),.72) for c in range(3)],-1)/cosb[...,None]
E=E+np.clip(P*1.0,0,.6)*(.4+.6*env)
O=E
np.save('O.npy',O.astype(np.float32))
img=1-np.exp(-O*2.6);img=np.clip(img,0,1)**.95
cv2.imwrite('ganz.png',(img*255).astype(np.uint8)[...,::-1]);cv2.imwrite('/tmp/x.png',cv2.resize((img*255).astype(np.uint8)[560:1488][...,::-1],(2048,464),interpolation=cv2.INTER_AREA))
