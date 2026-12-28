import numpy as np, trimesh, fast_simplification as fs, struct, os, cv2, sys
from cmod import lade
from scipy.spatial import cKDTree
AUS='./bilder/astro/klein/'; os.makedirs(AUS,exist_ok=True)
rng=np.random.default_rng(4)
def ao(M,p,n,k=96):
    a=np.zeros(len(p)); u=rng.standard_normal((k,3)); u/=np.linalg.norm(u,axis=1)[:,None]
    for d in u:
        c=n@d; s=c>0.02; h=M.ray.intersects_any(p[s]+n[s]*M.scale*2e-4+d*M.scale*1e-4,np.tile(d,(s.sum(),1))); a[np.where(s)[0][~h]]+=c[s][~h]*4/k
    return np.clip(a,0,1)
def fertig(name,V,F,ziel,scale=None,cen=None):
    M=trimesh.Trimesh(V,F,process=True,merge_norm=True,merge_tex=True); M.merge_vertices(); 
    if M.volume<0: M.invert()
    if cen is not None: M.apply_translation(-np.asarray(cen))
    HN,HV=M.vertex_normals.copy(),M.vertices.copy(); v,f=M.vertices,M.faces
    if len(f)>ziel: v,f=fs.simplify(np.asarray(v,np.float32),np.asarray(f,np.int32),target_count=ziel)
    m=trimesh.Trimesh(v,f,process=False); v=np.asarray(m.vertices,float); _,i=cKDTree(HV).query(v,k=1); n=HN[i]; a=ao(M,v,n)
    # Reihenfolge für bessere Übertragung
    R=np.abs(v).max() if scale is None else scale; rm=np.linalg.norm(v,axis=1).max(); q=np.clip(np.round(v/rm*32767),-32767,32767).astype('<i2'); nn=np.clip(np.round(n*127),-127,127).astype('i1'); A=np.round(a*255).astype('u1')
    B=np.zeros(len(v),dtype=[('p','<i2',3),('a','<u2'),('n','i1',3),('x','i1')]); B['p']=q; B['a']=(a*65535).astype('<u2'); B['n']=nn; assert len(v)<65536
    open(AUS+name+'.bin','wb').write(struct.pack('<II f',len(v),len(f)*3,rm)+B.tobytes()+np.asarray(f,'<u2').tobytes()); print(name,len(v),len(f),'rmax',round(rm,4),'AO',a.mean().round(2),os.path.getsize(AUS+name+'.bin')//1024,'KB',flush=True)
def stl(p):
    b=open(p,'rb').read(); n=struct.unpack_from('<I',b,80)[0]; d=np.frombuffer(b,np.dtype([('n','<f4',3),('v','<f4',(3,3)),('a','<u2')]),n,84); return d['v'].reshape(-1,3).astype(float),np.arange(n*3).reshape(-1,3)
def karte(p,name,w=2048,kon=1.,mit=.55,gelb=(1,1,1)):
    i=cv2.imread(p).astype(np.float32); i=cv2.resize(i,(w,w//2),interpolation=cv2.INTER_AREA); m=np.median(i.mean(2)); i=((i/m-1)*kon+1)*mit*255; i*=np.array(gelb[::-1],np.float32); cv2.imwrite(AUS+name+'.webp',np.clip(i,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,80]); print(name,os.path.getsize(AUS+name+'.webp')//1024,'KB')
if __name__=='__main__':
    for n,z in(('67p',34000),('bennu',26000),('eros',30000),('itokawa',30000),('apophis',4000)): V,F=lade('cel/%s.cmod'%n); fertig(n,V[:,:3],F,z)
    yz=lambda V: np.stack([V[:,0],V[:,2],-V[:,1]],1)   # z oben -> y oben
    for n,p in(('kleopatra','mod/216 Kleopatra.stl'),('toutatis','mod/4179 Toutatis.stl'),('vesta','mod/4 Vesta (B).stl')): V,F=stl(p); fertig(n,yz(V),F,34000 if n=='vesta' else 8000,cen=None)
    # eigene Kernform: zwei verschmolzene Klumpen mit Mulden
    S=trimesh.creation.icosphere(6); d=np.asarray(S.vertices); r=np.ones(len(d)); g=np.random.default_rng(11)
    r=1/np.sqrt((d[:,0]/1.0)**2+(d[:,1]/.62)**2+(d[:,2]/.6)**2); r*=1-.16*np.exp(-((d[:,0]-.12)/.2)**2)
    for o,am in((2,.055),(4,.035),(8,.02),(16,.011),(32,.005)):
        for _ in range(7): k=g.standard_normal(3); k*=o/np.linalg.norm(k); r*=1+am*.55*np.sin(d@k*1.9+g.uniform(0,6.3))
    for _ in range(170):
        c=g.standard_normal(3); c/=np.linalg.norm(c); s=.035+.22*g.random()**3.2; x=np.arccos(np.clip(d@c,-1,1))/s; r*=1-s*.30*np.where(x<1,1-x**4,0)+s*.05*np.exp(-((x-1.08)/.14)**2)
    fertig('kern',d*r[:,None],S.faces,30000)
    karte('cel/67p.jpg','67p-k',2048,1.5,.52); karte('cel/eros.jpg','eros-k',2048,1.5,.56,(1.08,1,.86)); karte('cel/itokawa.jpg','itokawa-k',2048,1.0,.58,(1.05,1,.9)); karte('cel/bennu.jpg','bennu-k',2048,1.6,.5); 
    c=cv2.imread('tx/ceres.png').astype(np.float32); c=cv2.resize(c,(1024,512),interpolation=cv2.INTER_CUBIC); cv2.imwrite(AUS+'ceres-k.webp',np.clip(c*1.35,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])
