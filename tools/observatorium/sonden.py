"""Flugbahnen der NASA-Sonden: zwischen Start, Vorbeiflügen und Ziel gelöste Kepler-Bahnen (Lambert-Problem).
Unter mehreren möglichen Bahnen gewinnt die, bei der die Geschwindigkeit relativ zum Planeten vor und nach dem Vorbeiflug zusammenpasst.
Startdaten: GCAT (J. McDowell, CC BY 4.0). Vorbeiflug- und Ankunftsdaten: Missionsangaben der NASA. Kurskorrekturen und Ionenantrieb sind nicht einzeln abgebildet.
Aufruf: python3 sonden.py -> sonden.json (braucht numpy, lamberthub)"""
import json, itertools, os, sys
from math import *
import numpy as np
from datetime import datetime
MU = 0.01720209895**2; R = pi/180
EL = [[0.38709927,0.20563593,7.00497902,252.2503235,77.45779628,48.33076593,0.00000037,0.00001906,-0.00594749,149472.67411175,0.16047689,-0.12534081],
[0.72333566,0.00677672,3.39467605,181.9790995,131.60246718,76.67984255,0.0000039,-0.00004107,-0.0007889,58517.81538729,0.00268329,-0.27769418],
[1.00000261,0.01671123,-0.00001531,100.46457166,102.93768193,0,0.00000562,-0.00004392,-0.01294668,35999.37244981,0.32327364,0],
[1.52371034,0.0933941,1.84969142,-4.55343205,-23.94362959,49.55953891,0.00001847,0.00007882,-0.00813131,19140.30268499,0.44441088,-0.29257343],
[5.202887,0.04838624,1.30439695,34.39644051,14.72847983,100.47390909,-0.00011607,-0.00013253,-0.00183714,3034.74612775,0.21252668,0.20469106],
[9.53667594,0.05386179,2.48599187,49.95424423,92.59887831,113.66242448,-0.0012506,-0.00050991,0.00193609,1222.49362201,-0.41897216,-0.28867794],
[19.18916464,0.04725744,0.77263783,313.23810451,170.9542763,74.01692503,-0.00196176,-0.00004397,-0.00242939,428.48202785,0.40805281,0.04240589],
[30.06992276,0.00859048,1.77004347,-55.12002969,44.96476227,131.78422574,0.00026291,0.00005105,0.00035372,218.45945325,-0.32241464,-0.00508664],
[39.48211675,0.2488273,17.14001206,238.92903833,224.06891629,110.30393684,-0.00031596,0.0000517,0.00004818,145.20780515,-0.04062942,-0.01183482]]
def tag(s):
    f='%Y-%m-%d %H:%M' if ' ' in s else '%Y-%m-%d'; return (datetime.strptime(s,f)-datetime(2000,1,1,12)).total_seconds()/86400+(0 if ' ' in s else .5)
def kep(a,e,I,O,w,M):
    E=M+e*sin(M)
    for _ in range(30): E-=(E-e*sin(E)-M)/(1-e*cos(E))
    x=a*(cos(E)-e);y=a*sqrt(1-e*e)*sin(E);return np.array([(cos(w)*cos(O)-sin(w)*sin(O)*cos(I))*x+(-sin(w)*cos(O)-cos(w)*sin(O)*cos(I))*y,(cos(w)*sin(O)+sin(w)*cos(O)*cos(I))*x+(-sin(w)*sin(O)+cos(w)*cos(O)*cos(I))*y,sin(w)*sin(I)*x+cos(w)*sin(I)*y])
def planet(i,t):
    T=t/36525;q=EL[i];a,e,I,L,p,O=[q[k]+q[k+6]*T for k in range(6)];M=((L-p+180)%360-180)*R;return kep(a,e,I*R,O*R,(p-O)*R,M)
KL={'Vesta':(2.36142,.0901,7.1422,103.81,151.54,26.81,2461000.5),'Ceres':(2.76562,.0796,10.588,80.25,73.3,231.54,2461000.5),'Eurybates':(5.21,.091,8.05,43.55,27.9,131.3,tag('2027-08-12')+2451545),'Eros':(1.458121,.222836,10.82847,304.27008,178.92978,310.55432,2461000.5)}
for _k,_q,_e,_i,_O,_w,_t in (('81P',1.5905,.5386,3.24,136.1,41.7,'2003-09-25 22:00'),('9P/',1.5061,.5175,10.53,68.94,178.84,'2005-07-05 08:00'),('103P',1.0587,.695,13.62,219.76,181.2,'2010-10-28 07:00'),('19P/',1.358,.6239,30.32,75.42,353.37,'2001-09-14 18:00')): KL[_k]=(_q/(1-_e),_e,_i,_O,_w,0.,tag(_t)+2451545)
def ini():
    import re;D=os.environ.get('STELL','/tmp/dl/sat/st/s/data/')
    if not os.path.isdir(D): return
    for f in ('ssystem_minor.ini',):
        for b in open(D+f,encoding='latin-1').read().split('\n['):
            g=lambda k:(re.search(r'^'+k+r'\s*=\s*(\S.*)$',b,re.M) or [0,None])[1]
            n=g('name')
            if not n: continue
            for k in ('Vesta','Ceres','Eros','Bennu','Mathilde','Psyche','Eurybates','Apophis'):
                if n==k or n.startswith(k) and k[-1] in 'P/':
                    e=float(g('orbit_Eccentricity'));q=g('orbit_PericenterDistance');a=g('orbit_SemiMajorAxis');a=float(a) if a else float(q)/(1-e);tp=g('orbit_TimeAtPericenter');M=float(g('orbit_MeanAnomaly') or 0);ep=float(tp or g('orbit_Epoch'))
                    KL[k]=(a,e,float(g('orbit_Inclination')),float(g('orbit_AscendingNode')),float(g('orbit_ArgOfPericenter')),M,ep)
ini()
def ort(b,t):
    if isinstance(b,int): return planet(b,t)
    a,e,I,O,w,M,ep=KL[b];return kep(a,e,I*R,O*R,w*R,((M*R+(t-(ep-2451545))*sqrt(MU/a**3)+pi)%(2*pi))-pi)
def vel(b,t): return (ort(b,t+.02)-ort(b,t-.02))/.04
KMS=149597870.7/86400
from lamberthub import izzo2015
def wege(r1,r2,dt):
    o=[]
    for M in range(0,5):
        for lp in ((True,) if M==0 else (True,False)):
            try:
                v1,v2=izzo2015(MU,r1,r2,dt,M=M,prograde=True,low_path=lp);r=np.linalg.norm(r1);E=v1@v1/2-MU/r;h=np.linalg.norm(np.cross(r1,v1));a=-MU/2/E if E<0 else 1e9;ec=sqrt(max(0,1+2*E*h*h/MU**2));q=h*h/MU/(1+ec);o.append((v1,v2,M,q,a))
            except Exception: pass
    return o
def reso(b,t1,dt,N,q,aus):
    """Umlauf in Resonanz: N Umläufe bis zum nächsten Vorbeiflug am selben Ort, Perihel q; aus=+1 vom Perihel weg, -1 darauf zu"""
    r=ort(b,t1);v=vel(b,t1);a=(MU*(dt/N)**2/4/pi/pi)**(1/3);rr=np.linalg.norm(r);Q=2*a-q;h=sqrt(2*MU*q*Q/(q+Q));vt=h/rr;vr=aus*sqrt(max(0,2*MU/rr-MU/a-vt*vt));u=r/rr;k=np.cross(r,v);k/=np.linalg.norm(k);return np.cross(k,u)*vt+u*vr,q,a
def spirale(b1,t1,b2,t2,n=14):
    """Ionenantrieb: gleichmäßig gewundene Bahn, in kurze Kepler-Stücke zerlegt"""
    def pol(b,t): x=ort(b,t);return np.array([log(hypot(x[0],x[1])),atan2(x[1],x[0]),x[2]])
    def abl(b,t): d=pol(b,t+.5)-pol(b,t-.5);d[1]=(d[1]+pi)%(2*pi)-pi;return d
    A,B=pol(b1,t1),pol(b2,t2);a,b=abl(b1,t1)*(t2-t1),abl(b2,t2)*(t2-t1);soll=sum(sqrt(MU/exp(3*(A[0]+(B[0]-A[0])*(i+.5)/50))) for i in range(50))*(t2-t1)/50;d=B[1]-A[1];B[1]=A[1]+d+2*pi*round((soll-d)/2/pi);P=[]
    for i in range(n+1):
        x=i/n;P.append((2*x**3-3*x*x+1)*A+(x**3-2*x*x+x)*a+(3*x*x-2*x**3)*B+(x**3-x*x)*b)
    P=[np.array([exp(p[0])*cos(p[1]),exp(p[0])*sin(p[1]),p[2]]) for p in P];o=[]
    for i in range(n): dt=(t2-t1)/n;w=min(wege(P[i],P[i+1],dt),key=lambda z:abs(np.linalg.norm(z[0])-sqrt(MU/np.linalg.norm(P[i]))));o.append([t1+i*dt,t1+(i+1)*dt,P[i],w[0]])
    return o
def bahn(n,ev,qs=None,vmax=None):
    """ev: [(Körper, Datum), ...]; liefert Bahnstücke"""
    RS={i:x[2] for i,x in enumerate(ev) if len(x)>2};ev=[x[:2] for x in ev];t=[tag(d) for b,d in ev];r=[ort(b,x) for (b,d),x in zip(ev,t)];V=[vel(b,x) for (b,d),x in zip(ev,t)];W=[wege(r[i],r[i+1],t[i+1]-t[i]) for i in range(len(t)-1)]
    for i,(N_,q_,s_) in RS.items(): v_,q2,a_=reso(ev[i][0],t[i],t[i+1]-t[i],N_,q_,s_);W[i]=[(v_,V[i+1]+(v_-V[i]),0,q2,a_)]
    if any(not w for w in W): print('KEINE BAHN',n);return []
    best={-1:(0,[])};lagen=[{None:(0,[])}]
    for i,w in enumerate(W):
        neu={}
        for j,x in enumerate(w):
            c=0 if x[3]>.04 else 9
            if qs and qs[i]: c+=abs(x[3]-qs[i])*400
            for k,(cc,p) in lagen[-1].items():
                if k is None: s=max(0,np.linalg.norm(x[0]-V[0])*KMS-4)*1.
                else: s=abs(np.linalg.norm(W[i-1][k][1]-V[i])-np.linalg.norm(x[0]-V[i]))*KMS
                g=cc+c+s+x[2]*.3
                if j not in neu or g<neu[j][0]: neu[j]=(g,p+[j])
        lagen.append(neu)
    g,p=min(lagen[-1].values(),key=lambda z:z[0]);txt=[]
    for i,j in enumerate(p):
        x=W[i][j];txt.append(f"v0={np.linalg.norm(x[0]-V[i])*KMS:.1f} v1={np.linalg.norm(x[1]-V[i+1])*KMS:.1f} q={x[3]:.2f} M{x[2]}")
    print(f'{n:22s} {g:5.1f}',' | '.join(txt));return [[t[i],t[i+1],r[i],W[i][j][0]] for i,j in enumerate(p)],W[-1][p[-1]][1],r[-1],t[-1]
def frei(d,q,Q,innen=None):
    """Bahn um die Sonne ab der Erde, bekannt über Perihel q und Aphel Q"""
    t=tag(d);r=planet(2,t);v=vel(2,t);rr=np.linalg.norm(r);q=min(q,rr*.9999);Q=max(Q,rr*1.0001);a=(q+Q)/2;h=sqrt(2*MU*q*Q/(q+Q));vv=2*MU/rr-MU/a;vt=h/rr;vr=sqrt(max(0,vv-vt*vt));u=r/rr;k=np.cross(r,v);k/=np.linalg.norm(k);s=np.cross(k,u);return [[t,None,r,s*vt+u*vr*(-1 if rr-q>Q-rr else 1)]]
S=[]
def dazu(n,start,seg,bis=None,am=None,zu=None,h=None):
    """bis: Ende der Mission; am: (Körper, [Peri km, Apo km, Neigung]) am Ziel; zu: Stand (akt, ende, still, weg, land)"""
    S.append(dict(n=n,t=tag(start),seg=[[round(a,2),None if b is None else round(b,2)]+[round(float(x),6) for x in c]+[round(float(x),9) for x in d] for a,b,c,d in seg],bis=None if bis is None else round(tag(bis),2),am=am,zu=zu,h=[[round(tag(x[1]),2),x[0]] for x in (h or [])]))
def fl(n,ev,bis=None,am=None,zu='ende',weiter=False,qs=None,mitte=None):
    b=bahn(n,ev,qs);
    if not b: return
    seg,v,r,t=b
    if weiter is True: seg=seg+[[t,None,r,v]]
    elif weiter=='P':                 # Parker: Perihel 0,0459 AE am 24.12.2024, Umlauf 88 Tage
        rr=np.linalg.norm(r);q=.0459;a=(88./365.25)**(2/3);Q=2*a-q;h=sqrt(2*MU*q*Q/(q+Q));vt=h/rr;vr=sqrt(max(0,2*MU/rr-MU/a-vt*vt));u=r/rr;k=np.cross(r,v);k/=np.linalg.norm(k);seg=seg+[[t,None,r,np.cross(k,u)*vt+u*vr]]
    dazu(n,ev[0][1],seg,bis,am,zu,ev[1:])
def richt(ra,de,d):
    c,s=cos(23.43928*R),sin(23.43928*R);x,y,z=cos(de*R)*cos(ra*R),cos(de*R)*sin(ra*R),sin(de*R);return d*np.array([x,y*c+z*s,-y*s+z*c])
def fern(n,ev,d,ra,de,au,qs=None,ende=None):
    """letzter Vorbeiflug, danach gemessener Ort am Tag d"""
    b=bahn(n,ev,qs);seg,v,r,t=b;t2=tag(d);w=wege(r,richt(ra,de,au),t2-t)[0];i=ev[-1][0];print('   ab',np.linalg.norm(v-vel(i,t))*KMS,'nach',np.linalg.norm(w[0]-vel(i,t))*KMS);dazu(n,ev[0][1],seg+[[t,None,r,w[0]]],ende,None,'akt' if not ende else 'still',ev[1:])
ME,VE,ER,MA,JU,SA,UR,NE,PL=range(9)
dazu('Pioneer 5','1960-03-11 13:00',frei('1960-03-11 13:00',.806,.995),'1960-06-26',None,'still')
fl('Mariner 2',[(ER,'1962-08-27 06:53'),(VE,'1962-12-14 19:59')],'1963-01-03',zu='still')
fl('Mariner 4',[(ER,'1964-11-28 14:22'),(MA,'1965-07-15 01:00')],'1967-12-21',zu='still')
for n,d,q,Q,e in (('Pioneer 6','1965-12-16 07:31',.814,.985,'2000-12-08'),('Pioneer 7','1966-08-17 15:20',1.01,1.125,'1995-03-31'),('Pioneer 8','1967-12-13 14:08',.99,1.088,'1996-08-22'),('Pioneer 9','1968-11-08 09:46',.754,.99,'1983-05-18')): dazu(n,d,frei(d,q,Q),e,None,'still')
fl('Mariner 5',[(ER,'1967-06-14 06:01'),(VE,'1967-10-19 17:35')],'1967-12-04',zu='still')
fl('Mariner 6',[(ER,'1969-02-25 01:29'),(MA,'1969-07-31 05:19')],'1970-12-23',zu='still')
fl('Mariner 7',[(ER,'1969-03-27 22:22'),(MA,'1969-08-05 05:01')],'1970-12-28',zu='still')
fl('Mariner 9',[(ER,'1971-05-30 22:23'),(MA,'1971-11-14 00:18')],'1972-10-27',(MA,[1650,16860,64]))
fern('Pioneer 10',[(ER,'1972-03-03 01:49'),(JU,'1973-12-04 02:26')],'2003-01-23',76.0,26.0,80.2,ende='2003-01-23')
fern('Pioneer 11',[(ER,'1973-04-06 02:11'),(JU,'1974-12-03 05:21'),(SA,'1979-09-01 16:31')],'1995-09-30',282.0,-8.6,43.4,ende='1995-09-30')
fl('Mariner 10',[(ER,'1973-11-03 05:45'),(VE,'1974-02-05 17:01'),(ME,'1974-03-29 20:47'),(ME,'1974-09-21 20:59'),(ME,'1975-03-16 22:39')],'1975-03-24',zu='ende',weiter=True,qs=[None,None,.46,.46])
fl('Viking 1',[(ER,'1975-08-20 21:22'),(MA,'1976-06-19 22:00')],'1982-11-11',(MA,[1500,32800,39]),'land')
fl('Viking 2',[(ER,'1975-09-09 18:39'),(MA,'1976-08-07 12:00')],'1980-04-12',(MA,[300,33000,55]),'land')
fern('Voyager 2',[(ER,'1977-08-20 14:29'),(JU,'1979-07-09 22:29'),(SA,'1981-08-26 03:24'),(UR,'1986-01-24 17:59'),(NE,'1989-08-25 03:56')],'2018-11-05',300.0,-58.2,119.0)
fern('Voyager 1',[(ER,'1977-09-05 12:56'),(JU,'1979-03-05 12:05'),(SA,'1980-11-12 23:46')],'2012-08-25',257.5,12.2,121.6)
fl('Pioneer Venus 1',[(ER,'1978-05-20 13:13'),(VE,'1978-12-04 17:00')],'1992-10-08',(VE,[150,66900,105]))
fl('Pioneer Venus 2',[(ER,'1978-08-08 07:33'),(VE,'1978-12-09 20:00')],'1978-12-09 21:00',None)
fl('Magellan',[(ER,'1989-05-04 18:47'),(VE,'1990-08-10 17:00')],'1994-10-13',(VE,[295,8472,86]))
fl('Galileo',[(ER,'1989-10-18 16:53'),(VE,'1990-02-10 05:59'),(ER,'1990-12-08 20:35',(1,.905,1)),(ER,'1992-12-08 15:09'),(JU,'1995-12-08 01:00')],'2003-09-21',(JU,[600000,8000000,2]),qs=[None,None,.905,None])
fl('Mars Observer',[(ER,'1992-09-25 17:05'),(MA,'1993-08-24 20:00')],'1993-08-21',None,'still')
fl('NEAR Shoemaker',[(ER,'1996-02-17 20:43'),('Mathilde','1997-06-27 12:56'),(ER,'1998-01-23 07:23'),('Eros','2000-02-14 15:33')],'2001-02-28',('Eros',None))
fl('Mars Global Surveyor',[(ER,'1996-11-07 17:00'),(MA,'1997-09-12 01:17')],'2006-11-02',(MA,[370,430,93]))
fl('Mars Pathfinder',[(ER,'1996-12-04 06:58'),(MA,'1997-07-04 16:57')],'1997-09-27',(MA,None),'land')
fl('Cassini',[(ER,'1997-10-15 08:43'),(VE,'1998-04-26 13:45'),(VE,'1999-06-24 20:30'),(ER,'1999-08-18 03:28'),(JU,'2000-12-30 10:05'),(SA,'2004-07-01 02:48')],'2017-09-15 11:55',(SA,[500000,2500000,20]))
dazu('Deep Space 1','1998-10-24 12:08',spirale(ER,tag('1998-10-24 12:08'),'19P/',tag('2001-09-22 22:30')),'2001-12-18',None,'ende',[('19P/','2001-09-22 22:30')])
fl('Mars Climate Orbiter',[(ER,'1998-12-11 18:45'),(MA,'1999-09-23 09:00')],'1999-09-23 09:05',None)
fl('Mars Polar Lander',[(ER,'1999-01-03 20:21'),(MA,'1999-12-03 20:15')],'1999-12-03 20:39',None)
fl('Stardust',[(ER,'1999-02-07 21:04'),(ER,'2001-01-15 11:14'),('81P','2004-01-02 19:22'),(ER,'2006-01-15 10:00'),(ER,'2009-01-14 19:40'),('9P/','2011-02-15 04:39')],'2011-03-24',zu='ende',weiter=True)
fl('Mars Odyssey',[(ER,'2001-04-07 15:02'),(MA,'2001-10-24 02:30')],'2026-12-07',(MA,[370,432,93]))
fl('Spirit',[(ER,'2003-06-10 17:58'),(MA,'2004-01-04 04:35')],'2010-03-22',(MA,None),'land')
fl('Opportunity',[(ER,'2003-07-08 03:18'),(MA,'2004-01-25 05:05')],'2018-06-10',(MA,None),'land')
dazu('Spitzer','2003-08-25 05:35',frei('2003-08-25 05:35',.998,1.026),'2020-01-30',None,'ende')
fl('MESSENGER',[(ER,'2004-08-03 06:15',(1,.92,-1)),(ER,'2005-08-02 19:13'),(VE,'2006-10-24 08:34',(1,.55,-1)),(VE,'2007-06-05 23:08'),(ME,'2008-01-14 19:04'),(ME,'2008-10-06 08:40'),(ME,'2009-09-29 21:54'),(ME,'2011-03-18 00:45')],'2015-04-30 19:26',(ME,[200,15193,82.5]))
fl('Deep Impact',[(ER,'2005-01-12 18:47'),('9P/','2005-07-04 05:52'),(ER,'2007-12-31 19:29'),('103P','2010-11-04 13:59')],'2013-08-08',zu='still')
fl('Mars Reconnaissance Orbiter',[(ER,'2005-08-12 11:43'),(MA,'2006-03-10 21:24')],None,(MA,[250,316,93]),'akt')
fl('New Horizons',[(ER,'2006-01-19 19:00'),(JU,'2007-02-28 05:43'),(PL,'2015-07-14 11:49')],None,None,'akt',weiter=True)
dazu('STEREO-A','2006-10-26 00:52',frei('2007-01-20',.956,.967),None,None,'akt');dazu('STEREO-B','2006-10-26 00:52',frei('2007-01-20',.999,1.086),'2014-10-01',None,'still')
fl('Phoenix',[(ER,'2007-08-04 09:26'),(MA,'2008-05-25 23:38')],'2008-11-02',(MA,None),'land')
dazu('Dawn','2007-09-27 11:34',bahn('Dawn',[(ER,'2007-09-27 11:34'),(MA,'2009-02-18 00:28')])[0]+spirale(MA,tag('2009-02-18 00:28'),'Vesta',tag('2011-07-16 04:47')),'2012-09-05',('Vesta',None),'ende',[(MA,'2009-02-18 00:28'),('Vesta','2011-07-16 04:47')])
dazu('Dawn ','2012-09-05 06:26',spirale('Vesta',tag('2012-09-05 06:26'),'Ceres',tag('2015-03-06 12:39')),'2018-11-01',('Ceres',None),'ende',[('Ceres','2015-03-06 12:39')])
dazu('Kepler','2009-03-07 03:49',frei('2009-03-07 03:49',.977,1.049),'2018-11-15',None,'ende')
fl('Juno',[(ER,'2011-08-05 16:25'),(ER,'2013-10-09 19:21'),(JU,'2016-07-05 02:53')],None,(JU,[4000,2900000,105]),'akt')
fl('Curiosity',[(ER,'2011-11-26 15:02'),(MA,'2012-08-06 05:17')],None,(MA,None),'landakt')
fl('MAVEN',[(ER,'2013-11-18 18:28'),(MA,'2014-09-22 02:24')],'2025-12-06',(MA,[180,4500,75]),'still')
fl('OSIRIS-REx / APEX',[(ER,'2016-09-08 23:05',(1,.82,-1)),(ER,'2017-09-22 16:52'),('Bennu','2018-12-03 17:00')],'2021-05-10',('Bennu',None),'akt')
fl('OSIRIS-REx / APEX ',[('Bennu','2021-05-10 20:23'),(ER,'2023-09-24 14:52'),(ER,'2025-09-23 16:00')],None,None,'akt',weiter=True,qs=[None,.5])
fl('InSight',[(ER,'2018-05-05 11:05'),(MA,'2018-11-26 19:52')],'2022-12-21',(MA,None),'land')
fl('Parker Solar Probe',[(ER,'2018-08-12 07:31'),(VE,'2018-10-03 08:44',(3,.166,-1)),(VE,'2019-12-26 18:14'),(VE,'2020-07-11 03:22',(2,.0954,1)),(VE,'2021-02-20 20:05'),(VE,'2021-10-16 09:30',(7,.0617,-1)),(VE,'2023-08-21 12:03'),(VE,'2024-11-06 18:13')],None,None,'akt',qs=[.2,.166,.13,.0954,.0742,.0617,.053],weiter='P')
fl('Perseverance',[(ER,'2020-07-30 11:50'),(MA,'2021-02-18 20:55')],None,(MA,None),'landakt')
fl('Lucy',[(ER,'2021-10-16 09:34',(1,.84,-1)),(ER,'2022-10-16 11:04'),(ER,'2024-12-13 04:15')]+([('Eurybates','2027-08-12')] if 'Eurybates' in KL else [(JU,'2027-08-12')]),None,None,'akt',qs=[None,.95,None])
dazu('DART','2021-11-24 06:21',frei('2021-11-24 06:21',.93,1.03),'2022-09-26 23:14',None,'ende')
dazu('Psyche','2023-10-13 14:19',spirale(ER,tag('2023-10-13 14:19'),MA,tag('2026-05-15 12:00'))+spirale(MA,tag('2026-05-15 12:00'),'Psyche',tag('2029-08-01'),18),None,None,'akt',[(MA,'2026-05-15 12:00'),('Psyche','2029-08-01')])
fl('Europa Clipper',[(ER,'2024-10-14 16:06'),(MA,'2025-03-01 17:57'),(ER,'2026-12-03 20:14'),(JU,'2030-04-11')],None,None,'akt')
fl('ESCAPADE',[(ER,'2026-11-13'),(MA,'2027-09-10')],None,None,'akt')
for x in S:
    if x['n']=='ESCAPADE': x['t']=tag('2025-11-13 20:55');x['seg']=[['am',x['t'],x['seg'][0][0],2]]+x['seg'];x['h']=[[round(tag('2026-11-13'),2),2]]+x['h']
if __name__=='__main__': json.dump(S,open('/tmp/sonden.json','w'));print(len(S),os.path.getsize('/tmp/sonden.json'))
