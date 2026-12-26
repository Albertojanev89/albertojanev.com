import warnings; warnings.simplefilter('ignore')
import json, os, random
import numpy as np
from datetime import timedelta
from skyfield_data import get_skyfield_data_path
from skyfield.api import load, load_file, wgs84, Star, load_constellation_map
from skyfield import almanac, eclipselib
from skyfield.framelib import true_equator_and_equinox_of_date as TE, ecliptic_frame, ecliptic_J2000_frame
from skyfield.magnitudelib import planetary_magnitude
from skyfield.searchlib import find_maxima, find_minima, find_discrete
OUT=os.path.dirname(os.path.abspath(__file__))
ts=load.timescale(builtin=True)
eph=load_file(os.path.join(get_skyfield_data_path(),'de421.bsp'))
earth,sun,moon=eph['earth'],eph['sun'],eph['moon']
KEY={'Merkur':'mercury','Venus':'venus','Mars':'mars','Jupiter':'jupiter barycenter','Saturn':'saturn barycenter','Uranus':'uranus barycenter','Neptun':'neptune barycenter','Sonne':'sun','Mond':'moon'}
RAD={'Merkur':2440.53,'Venus':6051.8,'Mars':3396.19,'Jupiter':71492,'Saturn':60268,'Uranus':25559,'Neptun':24764,'Sonne':696000.,'Mond':1737.4}
ORTE={'Schärding':wgs84.latlon(48.457,13.431,313),'Wien':wgs84.latlon(48.208,16.373,170),'Bregenz':wgs84.latlon(47.503,9.747,400)}
OBS={k:earth+v for k,v in ORTE.items()}
S=OBS['Schärding']
T0,T1=ts.utc(2026,12,27),ts.utc(2036,1,1)
J0,J1=T0.tt,T1.tt
MON=load_constellation_map()
STB=dict(Ari='Widder',Tau='Stier',Gem='Zwillinge',Cnc='Krebs',Leo='Löwe',Vir='Jungfrau',Lib='Waage',Sco='Skorpion',Oph='Schlangenträger',Sgr='Schütze',Cap='Steinbock',Aqr='Wassermann',Psc='Fische',Cet='Walfisch',Ori='Orion',Sex='Sextant',Crt='Becher',Crv='Rabe',Aur='Fuhrmann',Peg='Pegasus',Oph_='')
def iso(t): return (t.utc_datetime()+timedelta(seconds=30)).strftime('%Y-%m-%dT%H:%MZ')
def r(x,n=1): return round(float(x),n)
def de(x,n=1): return f'{x:.{n}f}'.replace('.',',')
E=[]
def add(t,art,titel,info,oe,daten): E.append(dict(t=iso(t),art=art,titel=titel,info=info,oesterreich=oe,daten=daten))
def alt(ob,t,b): return ob.at(t).observe(b).apparent().altaz()[0].degrees
HOR=-0.833   # Refraktion + Radius
def root(f,a,b):
    fa=f(a)
    for _ in range(45):
        m=(a+b)/2; fm=f(m)
        if (fm>0)==(fa>0): a,fa=m,fm
        else: b=m
    return (a+b)/2
tt=lambda x: ts.tt_jd(x)

# ---------------- Mondfinsternisse
def shadow(x):
    """liefert Abstand, Halbschatten-, Kernschatten-, Mondradius (rad) wie eclipselib"""
    t=tt(x); e=earth.at(t)
    s=e.observe(sun).apparent().xyz.km; m=(moon-earth).at(t).xyz.km
    ds,dm=np.linalg.norm(s,axis=0),np.linalg.norm(m,axis=0)
    c=-(s*m).sum(axis=0)/ds/dm
    cl=np.arctan2(np.linalg.norm(np.cross(s,m,axis=0),axis=0)/ds/dm,c)
    pm,ps,ss=6378.1366/dm,6378.1366/ds,696340/ds
    return cl,1.01*pm+ps+ss,1.01*pm+ps-ss,np.arcsin(1737.1/dm)
t,y,d=eclipselib.lunar_eclipses(T0,T1,eph)
ARTM=['Halbschatten','partiell','total']
MOFI=[]
for i,ti in enumerate(t):
    x=ti.tt; k=int(y[i]); z={}
    fs={'P':lambda x:(lambda a:a[0]-a[1]-a[3])(shadow(x))}
    if k>=1: fs['U1']=lambda x:(lambda a:a[0]-a[2]-a[3])(shadow(x))
    if k>=2: fs['U2']=lambda x:(lambda a:a[0]-a[2]+a[3])(shadow(x))
    C={'P1':root(fs['P'],x-.2,x),'P4':root(fs['P'],x,x+.2)}
    if k>=1: C['U1']=root(fs['U1'],x-.15,x);C['U4']=root(fs['U1'],x,x+.15)
    if k>=2: C['U2']=root(fs['U2'],x-.08,x);C['U3']=root(fs['U2'],x,x+.08)
    C['Mitte']=x
    zeiten={n:(iso(tt(C[n])) if n in C else None) for n in ['P1','U1','U2','Mitte','U3','U4','P4']}
    hoehen={n:r(alt(S,tt(C[n]),moon)) for n in ['P1','U1','U2','Mitte','U3','U4','P4'] if n in C}
    def frac(a,b):
        g=ts.tt_jd(np.linspace(a,b,200)); return {o:float((alt(OBS[o],g,moon)>HOR).mean()) for o in OBS}
    haupt=frac(C.get('U1',C['P1']),C.get('U4',C['P4'])); ganz=frac(C['P1'],C['P4'])
    tot=frac(C['U2'],C['U3']) if k==2 else None
    oe='sichtbar' if min(haupt.values())>.995 else ('teilweise' if max(ganz.values())>0 else 'nicht sichtbar')
    if (k and max(haupt.values())==0) or (k==0 and max(ganz.values())<.1): oe='nicht sichtbar'
    um,pm=float(d['umbral_magnitude'][i]),float(d['penumbral_magnitude'][i])
    hs=haupt['Schärding']; hm=hoehen['Mitte']
    if oe=='nicht sichtbar' and max(ganz.values())>0: info='In Österreich steht der Mond nur für einen unmerklichen Rest des Halbschattens über dem Horizont: praktisch nicht zu sehen.'
    elif oe=='nicht sichtbar': info='Der Mond steht in Österreich während der ganzen Finsternis unter dem Horizont.'
    elif k==0:
        info=('Tiefer Halbschatten: nur ein zarter grauer Schleier am Mondrand, am besten im Vergleich zweier gleich belichteter Aufnahmen.' if pm>.8 else 'Mit bloßem Auge praktisch nicht zu bemerken, fotografisch höchstens als minimaler Helligkeitsabfall.')
        if oe=='teilweise': info=info[:-1]+'; in Österreich nur teilweise über dem Horizont.'
    elif oe=='sichtbar':
        info=(f'Totalität komplett sichtbar, Mond zur Mitte {de(hm,0)}° hoch: ideal für den kupferroten Mond mit Sternen.' if k==2 else f'Kernschatten bedeckt {de(um*100,0 if um>=.1 else 1)} % des Monddurchmessers, Mond zur Mitte {de(hm,0)}° hoch.')
    else:
        # Auf- oder Untergang
        auf=hoehen['P1']<hoehen['P4']
        w='geht' ; was='auf' if auf else 'unter'
        if max(haupt.values())==0: info=f'Der Mond geht erst nach' if auf else 'Der Mond geht schon vor'; info=(f'Der Mond geht erst nach der Kernschattenphase auf, in Österreich bleibt nur der Halbschatten.' if auf else 'Der Mond geht vor der Kernschattenphase unter, in Österreich bleibt nur der Halbschatten.')
        elif k==2:
            m=min(tot.values());M=max(tot.values())
            tx='die Totalität ist vollständig sichtbar' if m>.995 else ('die Totalität ist nicht sichtbar' if M==0 else 'die Totalität ist nur zum Teil sichtbar')
            info=f'Der Mond geht während der Finsternis {was}, {tx}: Chance auf ein Bild mit Landschaft.'
        else: info=f'Der Mond geht verfinstert {was}: kurzes Fenster für ein Landschaftsbild bei freiem Horizont.'
    tit={0:'Halbschatten-Mondfinsternis',1:'Partielle Mondfinsternis',2:'Totale Mondfinsternis'}[k]
    add(ti,'mofi',tit,info,oe,dict(typ=ARTM[k],groesse_kern=r(um,3),groesse_halbschatten=r(pm,3),zeiten=zeiten,mondhoehe_mitte_schaerding=hm,mondhoehen_schaerding=hoehen,sichtbarer_anteil_hauptphase={o:r(v,2) for o,v in haupt.items()},sichtbarer_anteil_totalitaet=None if tot is None else {o:r(v,2) for o,v in tot.items()},dauer_total_min=r((C['U3']-C['U2'])*1440) if k==2 else None,dauer_partiell_min=r((C['U4']-C['U1'])*1440) if k>=1 else None))
    MOFI.append((ti,k,um,pm,C))

# ---------------- Sonnenfinsternisse
ER=6378.137; F=1/298.257; RS=696000.; KP,KU=0.2725076*ER,0.272281*ER
def geo(x):
    t=tt(x); e=earth.at(t)
    return e.observe(sun).apparent().frame_xyz(TE).km, e.observe(moon).apparent().frame_xyz(TE).km
def achse(x):
    s,m=geo(x); u=(m-s); D=np.linalg.norm(u,axis=0); u=u/D
    q=-(m*u).sum(axis=0); p=m+q*u          # Fußpunkt der Schattenachse
    return s,m,u,D,q,np.linalg.norm(p,axis=0),p
def treffer(x):
    s,m,u,D,q,g,p=achse(x)
    A=np.array([1,1,1/(1-F)]); a=m*A; b=u*A
    aa,bb,cc=b@b,2*a@b,a@a-ER**2; dis=bb*bb-4*aa*cc
    if dis<0: return None
    l=(-bb-np.sqrt(dis))/2/aa; P=m+l*u
    return P,l,D
def topo(o,x):
    t=tt(x); a=OBS[o].at(t); s,m=a.observe(sun).apparent(),a.observe(moon).apparent()
    return s.separation_from(m).radians, np.arcsin(RS/s.distance().km), np.arcsin(KP/m.distance().km), s.altaz()[0].degrees
def deck(sep,rs,rm):
    g=(rs+rm-sep)/(2*rs)
    if sep>=rs+rm: return 0.,0.
    if sep<=abs(rs-rm): return g,min(1.,(rm/rs)**2)
    a=np.arccos((sep**2+rs**2-rm**2)/(2*sep*rs)); b=np.arccos((sep**2+rm**2-rs**2)/(2*sep*rm))
    return g,(rs**2*(a-np.sin(2*a)/2)+rm**2*(b-np.sin(2*b)/2))/(np.pi*rs**2)
GEB={'2027-02-06':'Chile, Argentinien, Südatlantik','2027-08-02':'Südspanien, Nordafrika, Ägypten und Arabien','2028-01-26':'Ecuador, Peru, Brasilien und bei Sonnenuntergang Portugal und Spanien','2028-07-22':'Australien mit Sydney und Neuseelands Süden','2029-01-14':'Nordamerika','2029-06-12':'Arktis, Nordeuropa, Alaska, Nordkanada','2029-07-11':'Südchile, Südargentinien','2029-12-05':'Antarktis und Südspitze Südamerikas','2030-06-01':'Algerien, Tunesien, Griechenland, Türkei, Russland und Nordjapan','2030-11-25':'Namibia, Botswana, Südafrika und Australien','2031-05-21':'Angola, Sambia, Tansania, Südindien und Indonesien','2031-11-14':'Pazifik bis Panama','2032-05-09':'Südatlantik','2032-11-03':'Asien','2033-03-30':'Alaska, Beringstraße','2033-09-23':'südliches Südamerika, Antarktis','2034-03-20':'Nigeria, Tschad, Ägypten, Arabien, Iran, Indien und China','2034-09-12':'Chile, Bolivien, Argentinien und Brasilien','2035-03-09':'Neuseeland, Pazifik','2035-09-02':'China, Nordkorea und Japan'}
def sepf(t):
    e=earth.at(t); return e.observe(sun).apparent().separation_from(e.observe(moon).apparent()).radians
sepf.step_days=5
tm,ym=find_minima(T0,T1,sepf)
SOFI=[]
for ti in tm:
    x0=ti.tt; g=np.linspace(x0-.1,x0+.1,2881); gg=achse(g)[5]; x=g[gg.argmin()]
    for h in (1e-4,2e-6): 
        g=np.linspace(x-h,x+h,401); x=g[achse(g)[5].argmin()]
    s,m,u,D,q,gam,p=achse(x)
    dm=q  # Mond -> Bezugsebene
    l1=(RS+KP)/D*(dm)+KP; l2=KU-(RS-KU)/D*dm   # Halbschatten-/Kernschattenradius in der Bezugsebene
    # Erdrand in Richtung des Fußpunkts (abgeplattet)
    ph=p/gam; A=np.array([1,1,1/(1-F)]); 
    aa,bb,cc=(u*A)@(u*A),2*(ph*A)@(u*A),(ph*A)@(ph*A); rho=ER/np.sqrt(cc-bb*bb/4/aa)
    if gam>rho+l1: continue
    grid=np.linspace(x-.13,x+.13,1500); H=[treffer(v) for v in grid]; H=[h for h in H if h]
    ort=None
    if H:
        def rat(h,k): 
            P,l,DD=h; return np.arcsin(k/l)/np.arcsin(RS/(DD+l))
        rr=np.array([rat(h,KU) for h in H]); typ='total' if rr.min()>=1 else 'ringförmig' if rr.max()<1 else 'hybrid'
        h=treffer(x); mag=rat(h,KU if rat(h,KU)<1 else KP) if h else None
        P=h[0]; lat=np.degrees(np.arctan2(P[2],np.hypot(P[0],P[1])*(1-F)**2)); lon=(np.degrees(np.arctan2(P[1],P[0]))-tt(x).gast*15+540)%360-180
        ort=dict(breite=r(lat,1),laenge=r(lon,1))
    else:
        if gam<rho+abs(l2): typ='nichtzentral PRÜFEN'
        else: typ='partiell'
        mag=(l1-(gam-rho))/(l1-l2)
    lok={}
    for o in OBS:
        f=lambda v:topo(o,v)[0]-topo(o,v)[1]-topo(o,v)[2]
        G=np.linspace(x-.16,x+.16,1601); T=topo(o,G); sp=T[0]
        # Minimum getrennt fein
        xm=G[sp.argmin()]; g2=np.linspace(xm-3e-4,xm+3e-4,601); xm=g2[topo(o,g2)[0].argmin()]
        if f(xm)>=0: lok[o]=None; continue
        a,b=root(f,xm-.12,xm),root(f,xm,xm+.12)
        w=topo(o,xm); gr,fl=deck(*w[:3])
        h1,h2=topo(o,a)[3],topo(o,b)[3]
        L=np.linspace(a,b,1500); q4=topo(o,L); up=q4[3]>HOR
        best=None
        if up.any():
            gs=[deck(q4[0][j],q4[1][j],q4[2][j]) if up[j] else (-1,-1) for j in range(len(L))]
            j=int(np.argmax([v[0] for v in gs])); best=dict(t=iso(tt(L[j])),groesse=r(gs[j][0],3),flaeche=r(gs[j][1],3),sonnenhoehe=r(q4[3][j]))
        lok[o]=dict(beginn=iso(tt(a)),maximum=iso(tt(xm)),ende=iso(tt(b)),groesse=r(gr,3),flaeche=r(fl,3),sonnenhoehe_beginn=r(h1),sonnenhoehe_maximum=r(w[3]),sonnenhoehe_ende=r(h2),anteil_ueber_horizont=r(up.mean(),2),sichtbares_maximum=best)
    an=[v['anteil_ueber_horizont'] if v else 0 for v in lok.values()]
    oe='nicht sichtbar' if max(an)==0 else ('sichtbar' if min(an)>.995 else 'teilweise')
    for o in lok:
        if lok[o] and lok[o]['anteil_ueber_horizont']==0: lok[o]=None
    dat=iso(tt(x))[:10]; geb=GEB.get(dat,'?')
    if oe!='nicht sichtbar':
        L=[v['sichtbares_maximum']['flaeche']*100 for v in lok.values() if v and v['sichtbares_maximum']]
        M_=max(L); bo=max((o for o in lok if lok[o]),key=lambda o:lok[o]['sichtbares_maximum']['flaeche'])
        if oe=='teilweise': info=(f'Die Sonne geht verfinstert '+('unter' if max(v['sonnenhoehe_ende'] for v in lok.values() if v)<0 else 'auf')+f': am Horizont höchstens {de(M_,0)} % der Fläche bedeckt ({bo}), Schärding {de(lok["Schärding"]["sichtbares_maximum"]["flaeche"]*100,0) if lok["Schärding"] else 0} %; Sonnenfilter und freier Horizont nötig.')
        else: info=(f'In Österreich partiell, je nach Ort {de(min(L),0)} bis {de(max(L),0)} % der Sonnenfläche bedeckt' + ('; die Sonne geht dabei unter.' if oe=='teilweise' and lok['Schärding']['sonnenhoehe_ende']<0 else '; die Sonne geht dabei auf.' if oe=='teilweise' else '; nur mit Sonnenfilter fotografieren.'))
    else: info=(f'Partielle Zone: {geb}; in Österreich nicht sichtbar.' if typ=='partiell' else f'Zentrallinie: {geb}; in Österreich nicht sichtbar.')
    tit={'total':'Totale Sonnenfinsternis','ringförmig':'Ringförmige Sonnenfinsternis','hybrid':'Hybride Sonnenfinsternis'}.get(typ,'Partielle Sonnenfinsternis')
    add(tt(x),'sofi',tit,info,oe,dict(typ=typ,groesse=r(mag,3),gamma_erdradien=r(gam/ER*np.sign(p[2]),4),gebiet=geb,ort_mitte=ort,orte=lok))
    SOFI.append((x,typ,mag))

# ---------------- Oppositionen
for n in ['Mars','Jupiter','Saturn','Uranus','Neptun']:
    b=eph[KEY[n]]; tl,yl=almanac.find_discrete(T0,T1,almanac.oppositions_conjunctions(eph,b))
    for ti in tl[yl==1]:
        a=earth.at(ti).observe(b); ap=a.apparent(); ra,dec,dist=ap.radec('date'); c=str(MON(a))
        dm=2*np.degrees(np.arcsin(RAD[n]/dist.km))*3600; mg=float(planetary_magnitude(a))
        g=ts.tt_jd(ti.tt+np.linspace(-20,20,4001)); dd=earth.at(g).observe(b).distance().au; j=dd.argmin()
        kul=90-48.457+dec.degrees
        tip={'Mars':'Oberfläche und Polkappe mit langer Brennweite und Video-Stacking.','Jupiter':'Wolkenbänder, Großer Roter Fleck und Monde per Video-Stacking.','Saturn':'Ringe mit langer Brennweite, rund um die Opposition besonders hell.','Uranus':'im Tele ein grünlicher Lichtpunkt, im Teleskop ein Scheibchen.','Neptun':'nur mit Tele oder Teleskop als bläulicher Punkt.'}[n]
        d=dict(planet=n,durchmesser_bogensek=r(dm,1),helligkeit_mag=None if np.isnan(mg) else r(mg,1),sternbild=STB[c],deklination=r(dec.degrees,1),entfernung_ae=r(dist.au,3),hoechststand_schaerding=r(kul,0),erdnaehe=dict(t=iso(g[j]),entfernung_ae=r(dd[j],4),durchmesser_bogensek=r(2*np.degrees(np.arcsin(RAD[n]/149597870.7/dd[j]))*3600,1)))
        add(ti,'opposition',f'{n} in Opposition',f'Die ganze Nacht sichtbar im Sternbild {STB[c]}, bis {de(kul,0)}° hoch: {tip}','sichtbar',d)
# ---------------- Elongationen
for n in ['Merkur','Venus']:
    b=eph[KEY[n]]
    def f(t): e=earth.at(t); return e.observe(b).apparent().separation_from(e.observe(sun).apparent()).degrees
    f.step_days=8 if n=='Merkur' else 25
    tl,yl=find_maxima(T0,T1,f,num=12)
    for ti,w in zip(tl,yl):
        if w<15 or ti.tt-J0<.01 or J1-ti.tt<.01: continue
        e=earth.at(ti); a=e.observe(b); lo=a.apparent().frame_latlon(ecliptic_frame)[1].degrees-e.observe(sun).apparent().frame_latlon(ecliptic_frame)[1].degrees
        ost=(lo%360)<180
        g=ts.tt_jd(ti.tt+np.linspace(-.5,.5,1441)); sa=alt(S,g,sun); pa=alt(S,g,b); 
        sgn=np.where(np.diff(np.sign(sa+6)))[0]; sgn=[j for j in sgn if (sa[j+1]<sa[j])==ost]; j=sgn[0]; h=float(pa[j])
        oe='sichtbar' if h>5 else 'teilweise' if h>0 else 'nicht sichtbar'
        u='günstig' if h>=9.5 else 'mäßig' if h>5 else 'ungünstig'
        ap=a.apparent(); dm=2*np.degrees(np.arcsin(RAD[n]/ap.distance().km))*3600
        add(ti,'elongation',f'{n}: größte {"östliche" if ost else "westliche"} Elongation',f'{"Abend" if ost else "Morgen"}himmel, {de(w,1)}° neben der Sonne; in Schärding {(de(h,0)+"° hoch") if h>=.5 else "am Horizont" if h>-.5 else "schon unter dem Horizont" if ost else "noch unter dem Horizont"} {"am Ende" if ost else "zu Beginn"} der bürgerlichen Dämmerung ({u}).',oe,dict(planet=n,richtung='Ost' if ost else 'West',himmel='Abendhimmel' if ost else 'Morgenhimmel',winkel=r(w,1),helligkeit_mag=r(planetary_magnitude(a),1),durchmesser_bogensek=r(dm,1),beleuchtet=r(a.apparent().fraction_illuminated(sun),2),hoehe_schaerding_buergerliche_daemmerung=r(h),beurteilung=u,beobachtung_utc=iso(g[j]),deklination=r(ap.radec('date')[1].degrees)))

# ---------------- Konjunktionen (topozentrisch Schärding, beobachtbares Minimum)
PLE=Star(ra_hours=3+47/60,dec_degrees=24+7/60)
PL=['Merkur','Venus','Mars','Jupiter','Saturn','Uranus','Neptun']
BD={**{n:eph[KEY[n]] for n in PL},'Mond':moon,'Plejaden':PLE}
def pos(t,names):
    a=S.at(t); o={}
    for n in names:
        q=a.observe(BD[n]).apparent(); z=q.xyz.au; o[n]=(z/np.linalg.norm(z,axis=0),q.altaz()[0].degrees)
    return o
def sepv(a,b): return np.degrees(np.arctan2(np.linalg.norm(np.cross(a,b,axis=0),axis=0),(a*b).sum(axis=0)))
pairs=[(PL[i],PL[j],1.) for i in range(7) for j in range(i+1,7)]+[('Mond',p,1.5) for p in ['Venus','Mars','Jupiter','Saturn']]+[('Mond','Plejaden',1.)]
hits={p:[] for p in pairs}
x=J0-.5
while x<J1:
    g=np.arange(x,min(x+60,J1),5/1440); x+=60
    g=g[alt(S,ts.tt_jd(g),sun)<-6]; 
    if not len(g): continue
    P=pos(ts.tt_jd(g),list(BD))
    for p in pairs:
        s=sepv(P[p[0]][0],P[p[1]][0]); ok=(s<p[2]+.06)&(P[p[0]][1]>5)&(P[p[1]][1]>5)
        hits[p]+=list(zip(g[ok],s[ok]))
NK=0
for p,h in hits.items():
    grp=[]
    for q in h:
        if grp and q[0]-grp[-1][-1][0]<(5 if p[0]=='Mond' else 12): grp[-1].append(q)
        else: grp.append([q])
    for G in grp:
        xb=min(G,key=lambda q:q[1])[0]; g=np.arange(xb-6/1440,xb+6/1440,.25/1440); t_=ts.tt_jd(g); P=pos(t_,p[:2])
        s=sepv(P[p[0]][0],P[p[1]][0]); a0,a1=P[p[0]][1],P[p[1]][1]; sa=alt(S,t_,sun)
        s=np.where((sa<-6)&(a0>5)&(a1>5),s,99); j=s.argmin(); w=float(s[j])
        if w>=p[2]: continue
        t0=tt(g[j])
        if t0.tt<J0 or t0.tt>=J1: continue
        hm=float(min(a0[j],a1[j])); az=S.at(t0).observe(BD[p[1]]).apparent().altaz()[1].degrees
        ri=['Norden','Nordosten','Osten','Südosten','Süden','Südwesten','Westen','Nordwesten'][int((az+22.5)//45)%8]
        c=STB.get(str(MON(earth.at(t0).observe(BD[p[1]]))),str(MON(earth.at(t0).observe(BD[p[1]]))))
        naechte=len(set(int(q[0]+.0) for q in G if q[1]<p[2]))
        d=dict(objekte=list(p[:2]),abstand_grad=r(w,2),hoehe_grad=r(hm),richtung=ri,azimut=r(az,0),sonnenhoehe=r(sa[j]),sternbild=c)
        mags={}
        for n in p[:2]:
            if n in PL:
                m_=float(planetary_magnitude(earth.at(t0).observe(BD[n]))); mags[n]=None if np.isnan(m_) else r(m_)
        d['helligkeit_mag']=mags
        if p[0]=='Mond':
            q=S.at(t0).observe(moon).apparent(); il=float(q.fraction_illuminated(sun)); rm=np.degrees(np.arcsin(1737.4/q.distance().km))
            d['mond_beleuchtet']=r(il,2); bed=w<rm and p[1]!='Plejaden'
            if bed:
                d['bedeckung']=True
                gg=np.arange(g[j]-.08,g[j]+.08,.25/1440); PP=pos(ts.tt_jd(gg),p[:2]); ss=sepv(PP[p[0]][0],PP[p[1]][0]); ii=np.where(ss<rm)[0]
                d['bedeckung_beginn'],d['bedeckung_ende']=iso(tt(gg[ii[0]])),iso(tt(gg[ii[-1]]))
                d['hoehe_beginn'],d['hoehe_ende']=r(PP[p[1]][1][ii[0]]),r(PP[p[1]][1][ii[-1]])
                d['sonne_beginn'],d['sonne_ende']=r(alt(S,tt(gg[ii[0]]),sun)),r(alt(S,tt(gg[ii[-1]]),sun))
            ti=f'Mond bedeckt {p[1]}' if bed else (('Mond in den Plejaden' if w<.6 else 'Mond bei den Plejaden') if p[1]=='Plejaden' else f'Mond bei {p[1]}')
            info=(f'Der Mond ({de(il*100,0)} % beleuchtet) schiebt sich vor {p[1]}, {de(hm,0)}° hoch im {ri}.' if bed else f'Mond ({de(il*100,0)} % beleuchtet) nur {de(w,1)}° neben {"der Mitte des Sternhaufens" if p[1]=="Plejaden" else p[1]}, {de(hm,0)}° hoch im {ri}.')
        else:
            ti=f'{p[0]} trifft {p[1]}'; schwach=[n for n in p[:2] if n in('Uranus','Neptun')]
            info=f'Nur {de(w,2)}° Abstand, {de(hm,0)}° hoch im {ri}; '+(f'{schwach[0]} braucht Tele oder Fernglas.' if schwach else 'beide passen in ein Teleskopbild.')
            d['naechte_unter_1_grad']=naechte
        add(t0,'konjunktion',ti,info,'sichtbar',d); NK+=1

# ---------------- Jahreszeiten
tl,yl=almanac.find_discrete(T0,T1,almanac.seasons(eph))
JZ=[('Frühlings-Tagundnachtgleiche','Tag und Nacht fast gleich lang; Sonne geht fast genau im Osten auf, Zeit der Milchstraße am Morgenhimmel beginnt.'),('Sommersonnenwende','Kürzeste Nacht: in Schärding wird es kaum astronomisch dunkel, gute Zeit für leuchtende Nachtwolken.'),('Herbst-Tagundnachtgleiche','Die Nächte werden wieder länger als die Tage; Sommermilchstraße früh am Abend im Südwesten.'),('Wintersonnenwende','Längste Nacht des Jahres, ideal für Orion und lange Belichtungsreihen.')]
for ti,k in zip(tl,yl): add(ti,'jahreszeit',JZ[k][0],JZ[k][1],None,dict(sonnenlaenge=int(k)*90))
# ---------------- Super-/Minimond
tl,yl=almanac.find_discrete(T0,T1,almanac.moon_phases(eph)); vm=tl[yl==2]
km=earth.at(vm).observe(moon).distance().km; J=np.array([q.year for q in vm.utc_datetime()])
VM=list(zip([iso(q) for q in vm],km))
for Y in range(2026,2036):
    I=np.where(J==Y)[0]
    if not len(I): continue
    for i,art in((I[km[I].argmin()],'supermond'),(I[km[I].argmax()],'minimond')):
        if (art=='supermond' and km[i]>=360000) or (art=='minimond' and km[i]<=404000): print('kein',art,Y,km[i]); continue
        dm=2*np.degrees(np.arcsin(1737.4/km[i]))*60
        add(vm[i],art,'Supermond' if art=='supermond' else 'Minimond',f'{"Größter" if art=="supermond" else "Kleinster"} Vollmond des Jahres, {km[i]:,.0f} km entfernt'.replace(',','.').replace('Jahres.','Jahres,')+('; am besten beim Aufgang mit langer Brennweite.' if art=='supermond' else '; mit gleicher Brennweite ein schönes Vergleichsbild zum Supermond.'),None,dict(entfernung_km=int(round(km[i])),durchmesser_bogenmin=r(dm,1)))
# ---------------- Meteore (IMO Meteor Shower Calendar 2027)
MET=[('Quadrantiden',283.15,80,230,49,41),('Lyriden',32.32,18,271,34,49),('Eta-Aquariiden',45.5,50,338,-1,66),('Delta-Aquariiden',128.0,25,340,-16,41),('Perseiden',140.0,110,48,58,59),('Orioniden',208.0,20,95,16,66),('Leoniden',235.27,15,152,22,71),('Geminiden',262.2,150,112,33,35),('Ursiden',270.7,10,217,76,33)]
gx=np.arange(J0-2,J1+2,.5); L=np.unwrap(np.radians(earth.at(ts.tt_jd(gx)).observe(sun).frame_latlon(ecliptic_J2000_frame)[1].degrees)); L=np.degrees(L)
def slon(x): return earth.at(tt(x)).observe(sun).frame_latlon(ecliptic_J2000_frame)[1].degrees
for n,lam,zhr,ra,dc,v in MET:
    for k in range(-1,12):
        tg=lam+360*k
        if not L[0]<tg<L[-1]: continue
        x=np.interp(tg,L,gx); x=root(lambda v:((slon(v)-lam+180)%360)-180,x-.05,x+.05)
        if not J0<=x<J1: continue
        st=Star(ra_hours=ra/15,dec_degrees=dc)
        g=np.arange(x-1.5,x+1.5,1/1440); T=ts.tt_jd(g); sa=alt(S,T,sun); dark=sa<-12
        ed=np.where(np.diff(dark.astype(int)))[0]; runs=[]
        for a,b in zip(ed[:-1],ed[1:]):
            if dark[a+1]: runs.append((a+1,b))
        K=[]
        for a,b in runs:
            TT=ts.tt_jd(g[a:b+1]); ah=alt(S,TT,st); mh=alt(S,TT,moon); il=S.at(TT).observe(moon).apparent().fraction_illuminated(sun)
            s0=np.sin(np.radians(np.clip(ah,0,90))); s1=s0*np.where(mh>HOR,1-.8*il,1); jb=int(s1.argmax())
            if b-a<60 or a==0: continue
            K.append((abs(g[a+jb]-x),a,TT,ah,mh,il,s0,s1))
        _,a,TT,ah,mh,il,s0,s1=min(K,key=lambda q:q[0]); j=int(s1.argmax()); q=float(s1[j]/s0.max())
        ur='mondfrei' if q>=.9 else 'etwas Mond' if q>=.6 else 'Mond stört'
        def u5(q): return iso(q)
        bh=float(ah[j]); mo=float(mh[j]); d=dict(strom=n,sonnenlaenge=lam,zhr=zhr,radiant=dict(ra=ra,de=dc),geschwindigkeit_kms=v,mond_beleuchtet_prozent=int(round(il[j]*100)),urteil=ur,beste_zeit_utc=u5(TT[j]),radianthoehe_beste_zeit=r(bh,0),mondhoehe_beste_zeit=r(mo,0),dunkel_von=iso(TT[0]),dunkel_bis=iso(TT[-1]),abstand_beste_zeit_zum_maximum_h=r((g[a+j]-x)*24))
        txt={'mondfrei':'Kein störendes Mondlicht zur besten Zeit' if mo>HOR or il[j]<.2 else f'Mond ({de(il[j]*100,0)} % beleuchtet) steht zur besten Zeit unter dem Horizont','etwas Mond':'Etwas Mondlicht hellt den Himmel auf' if mo>HOR else 'Mondlicht verkürzt das dunkle Zeitfenster','Mond stört':'Helles Mondlicht überstrahlt schwache Meteore' if mo>HOR else 'Mondlicht stört den größten Teil der Nacht'}[ur]
        add(tt(x),'meteore',f'{n} Maximum',f'{txt}, Radiant dann {de(bh,0)}° hoch; bis zu {zhr} Meteore pro Stunde unter Idealbedingungen.','sichtbar',d)
E.sort(key=lambda e:e['t'])
json.dump(E,open(OUT+'/ereignisse.json','w'),ensure_ascii=False,indent=1)
# ---------------- Testwerte
random.seed(20261227); R=[]; a,b=ts.utc(2026,1,1).utc_datetime(),ts.utc(2037,1,1).utc_datetime(); N=list(KEY)
for i in range(400):
    q=a+timedelta(minutes=random.randrange(int((b-a).total_seconds()//60))); n=N[i%9]; t=ts.from_datetime(q)
    ap=earth.at(t).observe(eph[KEY[n]]).apparent(); ra,dec,di=ap.radec('date')
    R.append(dict(t=q.strftime('%Y-%m-%dT%H:%MZ'),planet=n,ra=round(ra._degrees,5),de=round(dec.degrees,5),entfernung_ae=round(di.au,8 if n=='Mond' else 6),durchmesser_bogensek=round(2*np.degrees(np.arcsin(RAD[n]/di.km))*3600,3),beleuchtet=1.0 if n=='Sonne' else round(float(ap.fraction_illuminated(sun)),5)))
R.sort(key=lambda e:e['t']); json.dump(R,open(OUT+'/planeten_test.json','w'),ensure_ascii=False,indent=1)

# ---------------- Bericht
from collections import Counter
print(Counter(e['art'] for e in E),len(E),len(R))
NM='''2027-02-20 23:14:06 -.057|2027-07-18 16:04:09 -1.068|2027-08-17 07:14:59 -.525|2028-01-12 04:14:13 .066|2028-07-06 18:20:57 .389|2028-12-31 16:53:15 1.246|2029-06-26 03:23:22 1.844|2029-12-20 22:43:12 1.117|2030-06-15 18:34:34 .502|2030-12-09 22:28:51 -.163|2031-05-07 03:52:02 -.0904|2031-06-05 11:45:17 -.8199|2031-10-30 07:46:45 -.3204|2032-04-25 15:14:51 1.1913|2032-10-18 19:03:40 1.1028|2033-04-14 19:13:51 1.0944|2033-10-08 10:56:23 1.3497|2034-04-03 19:06:59 -.2274|2034-09-28 02:47:37 .0144|2035-02-22 09:06:12 -.0535|2035-08-19 01:12:15 .1037'''
NS='''2027-02-06 16:00:47 ringförmig .928|2027-08-02 10:07:49 total 1.079|2028-01-26 15:08:58 ringförmig .921|2028-07-22 02:56:39 total 1.056|2029-01-14 17:13:47 partiell .871|2029-06-12 04:06:13 partiell .458|2029-07-11 15:37:18 partiell .230|2029-12-05 15:03:57 partiell .891|2030-06-01 06:29:13 ringförmig .944|2030-11-25 06:51:37 total 1.047|2031-05-21 07:16:04 ringförmig .959|2031-11-14 21:07:30 hybrid 1.011|2032-05-09 13:26:42 ringförmig .996|2032-11-03 05:34:12 partiell .855|2033-03-30 18:02:35 total 1.046|2033-09-23 13:54:31 partiell .689|2034-03-20 10:18:45 total 1.046|2034-09-12 16:19:27 ringförmig .974|2035-03-09 23:05:53 ringförmig .992|2035-09-02 01:56:46 total 1.032'''
def J(d,h): 
    y,m,dd=map(int,d.split('-')); H,M,s=map(int,h.split(':')); return ts.tt(y,m,dd,H,M,s).tt
print(len(MOFI),len(NM.split('|')),len(SOFI),len(NS.split('|')))
for l,mm in zip(NM.split('|'),MOFI): 
    d_,h_,u_=l.split(); print(d_,ARTM[mm[1]],'dt[min] %.2f'%((mm[0].tt-J(d_,h_))*1440),'dMag %.3f'%(mm[2]-float(u_)))
for l,mm in zip(NS.split('|'),SOFI):
    d_,h_,ty,u_=l.split(); print(d_,ty,mm[1],'dt[min] %.2f'%((mm[0]-J(d_,h_))*1440),'dMag %.3f'%(mm[2]-float(u_)))
