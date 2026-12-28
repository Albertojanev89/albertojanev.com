import os, sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import json, math, numpy as np, os, bahnen as nk
A,Z=2436200.,2464700.; D=json.load(open('bahnen.json')); J=2451545.
e=(2460342.5,.3914,1.00012,139.11,21.56,308.49,2460581.24); y=nk.ausEl([e[1],e[2],*map(math.radians,(e[3],e[4],e[5])),e[6]],e[0]); D['tsuchinshan']=nk.stuecke(nk.lauf(e[0],y,A,Z),A,Z)
D['ceres']=nk.stuecke(nk.lauf(2457087.5,nk.st(2.767677892029369,.075823549018329,10.59298957835918,80.32901951983351,72.57244735702379,114.5600765346728),A,Z),A,Z)
o={};per={}
for n in ['halley','encke','tschuri','tempel','swift','pons','halebopp','neowise','tsuchinshan','atlas3i','ceres','vesta','eros','itokawa','bennu','kleopatra','toutatis','apophis','phaethon']:
    L=D[n]; o[n]=[[round(x[0]-J,2),float('%.8g'%x[1]),round(x[2],8),round(x[3],6),round(x[4],6),round(x[5],6),round(x[6]-J,4)] for x in L]; s=set()
    for i,x in enumerate(L):
        a=x[1]/(1-x[2]); P=2*math.pi*math.sqrt(a**3/nk.K) if a>0 else 1e9; lo=L[i-1][0]/2+x[0]/2 if i else A; hi=(x[0]+L[i+1][0])/2 if i<len(L)-1 else Z
        for k in range(-40,41):
            t=x[6]+k*P
            if lo-20<=t<=hi+20: s.add(round(t-J))
    l=sorted(s); per[n]=[l[0]] if l else []
    for t in l[1:]:
        if t-per[n][-1]>60: per[n].append(t)
    print(n,len(L),[nk.tag(t+J)[:10] for t in per[n]][-4:])
g=D['apoGeo']; geo=[float('%.8g'%g[0]),round(g[1],6),round(g[2],6),round(g[3],6),round(g[4],6),round(D['apoT']-J,5)]
open('daten.js','w').write('  var BA = '+json.dumps(o,separators=(',',':'))+',\n    PE = '+json.dumps(per,separators=(',',':'))+',\n    AG = '+json.dumps(geo,separators=(',',':'))+';\n'); print(os.path.getsize('daten.js'))
