import numpy as np,cv2,os
z=np.load('t3.npz');T1,M1,T3,M3=[z[k].astype(np.float32) for k in('T1','M1','T3','M3')]
PD=12;th,tw=M1.shape;l=150-(np.arange(tw)+.5)/PD;b=36-(np.arange(th)+.5)/PD;L,Bb=np.meshgrid(l,b)
def nb(a,m,s):
    w=cv2.GaussianBlur(m,(0,0),s);a=cv2.GaussianBlur(a*(m[...,None] if a.ndim==3 else m),(0,0),s);return a/(np.maximum(w,.02)[...,None] if a.ndim==3 else np.maximum(w,.02)),w
S=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
s=2.6*PD
w1=cv2.GaussianBlur(M1,(0,0),s);l1=cv2.GaussianBlur(T1,(0,0),s)/np.maximum(w1,.05)[...,None];l3,w3=nb(T3.mean(2),M3,s)
# Spiegel fuer l<2: glatter Schein des Zentrums ist annaehernd symmetrisch
il=np.clip(((150-np.abs(l-1.5)-1.5)*PD).astype(int),0,tw-1);m3=l3[:,il]
l3s=np.where(L>2.5,l3,m3);l3s=cv2.GaussianBlur(l3s,(0,0),10)
l3s=np.clip(l3s-6,0,None)*np.exp(-(np.clip(np.abs(Bb)-9,0,None)/7)**2)*(1-.75*S(-L,8,24))
core=np.exp(-(L/22)**2)[...,None]
tint=np.array([.66,.86,1.08],np.float32)*core+np.array([.95,.93,1.0],np.float32)*(1-core)
mix=S(L,16,27)[...,None]
LF=l1*M1[...,None]*mix+l3s[...,None]*tint*1.12*(1-mix)
hp=(T1-l1*M1[...,None])*(1+.75*(1-mix))
hgrey=hp.mean(2,keepdims=True);hp=np.where(mix<1,hp*(.35+.65*mix)+hgrey*.65*(1-mix)*np.array([.85,.95,1.08]),hp)
O=np.clip(LF*1.05+hp,0,None)
# rechts vom Bildrand seiner Fotos (von Oesterreich aus kaum sichtbar): mit gespiegelter eigener Struktur weitergefuehrt
base=cv2.medianBlur(np.clip(l1*M1[...,None]+(T1-l1*M1[...,None]),0,255).astype(np.uint8),5).astype(np.float32)
idx=np.clip(((150-(24-l))*PD).astype(int),0,tw-1)          # l -> 24 - l
fill=base[:,idx]*np.array([.62,.88,1.1],np.float32)*1.05
fr=cv2.GaussianBlur((1-S(M1,.75,1))*(L<4),(0,0),14);fr=np.clip(fr*1.6,0,1)[...,None]
O=O*(1-fr)+fill*fr
# Rand: Breite und Laenge sanft auf null
env=np.clip((34-np.abs(Bb))/10,0,1)*S(L,-24,-13)*(1-S(L,122,146))
O=np.clip(O-7,0,None)*env[...,None]
out=np.clip(255*(1-np.exp(-O/88)),0,255).astype(np.uint8)
cv2.imwrite('milch.png',out)
for q in (74,):
    cv2.imwrite('milch.jpg',out,[cv2.IMWRITE_JPEG_QUALITY,q,cv2.IMWRITE_JPEG_PROGRESSIVE,1]);print(out.shape,os.path.getsize('milch.jpg')//1024)
