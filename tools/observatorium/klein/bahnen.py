import numpy as np, math, json, warnings
warnings.filterwarnings('ignore')
from scipy.interpolate import CubicSpline
from scipy.integrate import solve_ivp
from jplephem.ephem import Ephemeris
import de421
AE=149597870.7; K=0.01720209895**2; E=Ephemeris(de421); J0=2436100.; J1=2465000.; eps=math.radians(84381.448/3600); c,s=math.cos(eps),math.sin(eps)
rot=lambda v: np.stack([v[0],c*v[1]+s*v[2],-s*v[1]+c*v[2]],-1)/AE
N=['mercury','venus','erde','mars','jupiter','saturn','uranus','neptune','mond']; m=np.array([1/6023600,1/408523.71,1/332946.05,1/3098708,1/1047.3486,1/3497.898,1/22902.98,1/19412.24,1/27068700.])
jd=np.arange(J0,J1,.5); pos=lambda n:rot(E.position(n,jd)); sun=pos('sun'); em=pos('earthmoon'); mo=pos('moon'); mu=81.30056907; erde=em-mo/(1+mu); mond=erde+mo
P=np.stack([pos(n) if n not in('erde','mond') else (erde if n=='erde' else mond) for n in N],1)-sun[:,None]; SP=CubicSpline(jd,P); SS=CubicSpline(jd,sun)
def f(t,y):
    r=y[:3]; p=SP(t); d=p-r; dn=((d**2).sum(1))**1.5; pn=((p**2).sum(1))**1.5; a=-K*r/np.dot(r,r)**1.5+K*((m/dn)[:,None]*d-(m/pn)[:,None]*p).sum(0); return np.concatenate([y[3:],a])
def st(a,e,i,O,w,M,k=K):
    i,O,w=map(math.radians,(i,O,w)); M=math.radians(M)
    if e<1:
        M=(M+math.pi)%(2*math.pi)-math.pi; x=M if e<.9 else math.copysign(math.pi*.9,M) if abs(M)>.3 else M*3
        for _ in range(200):
            d=(x-e*math.sin(x)-M)/(1-e*math.cos(x)); d=max(-.5,min(.5,d)); x-=d
        n=math.sqrt(k/a**3); X=a*(math.cos(x)-e); b=a*math.sqrt(1-e*e); Y=b*math.sin(x); q=n/(1-e*math.cos(x)); VX,VY=-a*math.sin(x)*q,b*math.cos(x)*q
    else:
        x=math.asinh(M/e)
        for _ in range(100): x-=(e*math.sinh(x)-x-M)/(e*math.cosh(x)-1)
        A=-a; n=math.sqrt(k/A**3); b=A*math.sqrt(e*e-1); X=A*(e-math.cosh(x)); Y=b*math.sinh(x); q=n/(e*math.cosh(x)-1); VX,VY=-A*math.sinh(x)*q,b*math.cosh(x)*q
    P_=np.array([math.cos(w)*math.cos(O)-math.sin(w)*math.sin(O)*math.cos(i),math.cos(w)*math.sin(O)+math.sin(w)*math.cos(O)*math.cos(i),math.sin(w)*math.sin(i)]); Q=np.array([-math.sin(w)*math.cos(O)-math.cos(w)*math.sin(O)*math.cos(i),-math.sin(w)*math.sin(O)+math.cos(w)*math.cos(O)*math.cos(i),math.cos(w)*math.sin(i)])
    return np.concatenate([P_*X+Q*Y,P_*VX+Q*VY])
def osk(t,y,k=K):   # -> q,e,i,O,w (rad), Tp
    r,v=y[:3],y[3:]; R=np.linalg.norm(r); h=np.cross(r,v); H=np.linalg.norm(h); ev=np.cross(v,h)/k-r/R; e=np.linalg.norm(ev); i=math.acos(h[2]/H); O=math.atan2(h[0],-h[1]); n=np.array([math.cos(O),math.sin(O),0]); w=math.atan2(np.dot(np.cross(n,ev),h)/H,np.dot(n,ev)); q=H*H/k/(1+e); rv=np.dot(r,v)
    if e<1: a=q/(1-e); x=math.atan2(rv/math.sqrt(k*a),1-R/a); M=x-e*math.sin(x); return [q,e,i,O,w,t-M*math.sqrt(a**3/k)]
    A=q/(e-1); x=math.asinh(rv/math.sqrt(k*A)/e); return [q,e,i,O,w,t-(e*math.sinh(x)-x)*math.sqrt(A**3/k)]
def ausEl(el,t,k=K):
    q,e,i,O,w,T=el; a=q/(1-e); return st(a,e,math.degrees(i),math.degrees(O),math.degrees(w),math.degrees((t-T)*math.sqrt(k/abs(a)**3)),k)
def lauf(t0,y0,A,Z):
    o=dict(method='DOP853',rtol=1e-11,atol=1e-14,dense_output=True); a=solve_ivp(f,(t0,Z),y0,**o) if Z>t0 else None; b=solve_ivp(f,(t0,A),y0,**o) if A<t0 else None
    return lambda t:(a.sol(t) if a is not None and t>=t0 or b is None else b.sol(t))
def stuecke(F,A,Z,tol=4e-4):
    l=[]; t=A; el=osk(t,F(t)); l.append([t]+el)
    while t<Z-1:
        for d in(6000,4000,2500,1600,1000,600,400,250,150,90,50,25,12,6,3):
            u=min(Z,t+d); e2=osk(u,F(u)); ok=True
            for g in np.linspace(.08,.92,9):
                x=t+(u-t)*g; w=g*g*(3-2*g); p=ausEl(el,x)[:3]*(1-w)+ausEl(e2,x)[:3]*w; W=F(x)[:3]; R=np.linalg.norm(W)
                if np.linalg.norm(p-W)>tol*max(1,R)*(1 if tol<1 else 1): ok=False;break
            if ok or d==3: break
        t=u; el=e2; l.append([t]+el)
    return l
KP={ # Epoche, a, e, i, Knoten, w, M  (NASA/JPL)
'halley':(2446490.5,17.94094685179662,.9672757898726535,162.2421962391025,58.86005589158905,111.8655597748925,.2534454506522262),
'encke':(2459778.5,2.219615840608303,.8482725906683406,11.47161933834569,334.2766853943025,187.0513231009979,222.6741878267107),
'tschuri':(2456875.5,3.463061072582565,.6410215736667755,7.040641689791556,50.14709747094515,None,None),
'tempel':(2451040.5,10.3383382297577,.905552720972412,162.486575379434,235.270989149082,172.5002736828059,4.97833968468816),
'swift':(2450000.5,26.0920694978266,.963225755046038,113.453816997171,139.3811920815948,152.9821676305871,7.631696167124212),
'halebopp':(2459837.5,177.4333839117583,.9949810027633206,89.28759424740302,282.7334213961641,130.4146670659176,3.878386339423241),
'neowise':(2459036.5,358.4679565529321,.9991780262531292,128.9375027594809,61.01042818536988,37.2786584481257,.0003370720801246702),
'atlas3i':(2460857.5,-.2599636435166625,6.297880223569178,175.1184534160558,322.3053240978721,127.7776677558638,-893.5472819943519),
'phaethon':(2459000.5,1.2713678841019822,.8898311206936256,22.25951171307781,265.2176958865816,322.1867098330639,228.9572432413808),
'pons':(2460207.5,.7809/(1-.9546),.9546,74.1861,255.8437,198.9826,None),
}
import re
def ssc(fn,k):
    s=open('roh/'+fn,encoding='utf-8').read(); b=re.search(r'\n("[^"\n]*'+re.escape(k)+r'[^\n]*\n\{.*?\n\})',s,re.S).group(1); g=lambda n:float(re.search(n+r'\s+(-?[\d.eE+-]+)',b).group(1)); return tuple(g(n) for n in('Epoch','SemiMajorAxis','Eccentricity','Inclination','AscendingNode','ArgOfPericenter','MeanAnomaly'))
KP['tschuri']=ssc('comets.ssc','67P Ch')
for n,k in(('ceres','1 Ceres'),('vesta','4 Vesta'),('eros','433 Eros'),('itokawa','25143 Itokawa'),('bennu','101955 Bennu'),('kleopatra','216 Kleopatra'),('toutatis','4179 Toutatis')):
    try: KP[n]=ssc('ast.ssc',k)
    except Exception as x: print('fehlt',n,x)
def tag(j): import datetime; return (datetime.datetime(2000,1,1,12)+datetime.timedelta(days=j-2451545)).strftime('%Y-%m-%d %H:%M')
if __name__=='__main__':
    A,Z=2436200.,2464700.; aus={}
    for n,p in KP.items():
        if n=='pons': y=ausEl([.7809,.9546,math.radians(74.1861),math.radians(255.8437),math.radians(198.9826),2460421.6309],p[0])
        else: y=st(*p[1:])
        F=lauf(p[0],y,A,Z); L=stuecke(F,A,Z); aus[n]=L; per=[]
        ts=np.arange(A,Z,1.); r=np.array([np.linalg.norm(F(t)[:3]) for t in ts[::1]]); i=np.where((r[1:-1]<r[:-2])&(r[1:-1]<=r[2:]))[0]+1
        # Erdnähe
        W=np.array([F(t)[:3] for t in ts]); de=np.linalg.norm(W-SP(ts)[:,2],axis=1); j=np.argsort(de)[0]
        print(n,len(L),'Perihele',[tag(osk(ts[k],F(ts[k]))[5])[:10] for k in i][-9:],'Erde %.4f %s'%(de[j],tag(ts[j])[:10]),flush=True)
    # Tsuchinshan-ATLAS: baryzentrisch
    e=(2460570.625,2065.08886494021,.9998133246305106,138.9767058917233,21.50257662712503,309.3893250633092,359.99998857859469); kb=K*(1+m.sum()); y=st(*e[1:],k=kb); y[:3]-=SS(e[0]); y[3:]-=SS(e[0],1); F=lauf(e[0],y,A,Z); aus['tsuchinshan']=stuecke(F,A,Z); print('tsu',len(aus['tsuchinshan']),tag(osk(e[0],F(e[0]))[5]),osk(e[0],F(e[0]))[:2])
    # Apophis: JPL-Bahn 2028-2030 (Horizons), davor/danach weitergerechnet
    import subprocess; T=np.array([[float(x) for x in z.split()] for z in subprocess.run(['git','-C','roh/CelestiaContent','show','HEAD:extras-standard/99942_apophis/data/99942_apophis.xyzv'],capture_output=True,text=True).stdout.splitlines() if z[:2]=='24']); print(T.shape,np.diff(T[:,0]).min())
    from scipy.interpolate import CubicHermiteSpline; H=CubicHermiteSpline(T[:,0],T[:,1:4]/AE,T[:,4:7]*86400/AE); np.save('apo.npy',T)
    te=np.arange(2462239,2462242,1/1440.); g=H(te)-SP(te)[:,2]; d=np.linalg.norm(g,axis=1)*AE; k=d.argmin(); print('Apophis',tag(te[k]),d[k])
    GE=K*m[2]; v=(H(te[k],1)-SP(te[k],1)[2]); el=osk(te[k],np.concatenate([g[k],v]),GE); print('geozentrisch q',el[0]*AE,'e',el[1]); 
    for q in(-2,-1,-.5,.5,1,2): x=te[k]+q; print(q,np.linalg.norm(ausEl(el,x,GE)[:3]-(H(x)-SP(x)[2]))*AE)
    a=st(.9223572143646787,.19119303651035563,3.3411603165696278,203.88565203376578,126.70637780154587,90.66025867530743); F1=lauf(2461771.5,a,A,2462230.); L1=stuecke(F1,A,2462230.); t2=2462250.; y2=np.concatenate([H(t2),H(t2,1)]); F2=lauf(t2,y2,t2-1e-6,Z); L2=stuecke(F2,t2,Z); aus['apophis']=[L1,L2]; aus['apoGeo']=el
    zw=stuecke(lambda t:np.concatenate([H(t),H(t,1)]),2462230.,te[k]-1.2,3e-5); zw2=stuecke(lambda t:np.concatenate([H(t),H(t,1)]),te[k]+1.2,2462250.,3e-5); print(len(L1),len(L2),len(zw),len(zw2)); aus['apophis']=L1[:-1]+zw+zw2[:-1]+L2; aus['apoT']=te[k]
    json.dump(aus,open('bahnen.json','w'))
