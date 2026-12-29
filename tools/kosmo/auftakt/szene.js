/* Auftritt von Luxi: Bilder für bilder/astro/auftakt-*.mp4 (siehe film.py). Eigener Entwurf: Figur aus js/kosmo-figur.js, Raumschiff, Boden und Himmel hier gerechnet. */
'use strict';
var F = KOSMOFIGUR.F;
function er(a, b) { if (F.split(a).length !== 2) throw new Error('Stelle fehlt: ' + a.slice(0, 60)); F = F.replace(a, function () { return b; }); }
F = F.slice(0, F.indexOf('vec4 bild(vec2 f){'));
er('uP,uQ;', 'uP,uQ,uG,uA,uYw,uH,uRa,uLi,uFo,uDu;uniform vec3 uPo,uCa,uCz;');
er('vec2 karte(vec3 p){', 'vec2 karte(vec3 p);\nvec2 figur(vec3 p){');
er('vec3 le=vec3(-.56,-1.06,.10),lh=vec3(-.40,-1.27,.36)', 'float sg=sin(uG)*uA,cg=cos(uG);vec3 le=vec3(-.56,-1.06,.10-.16*sg),lh=vec3(mix(-.40,-.62,uA),-1.27-.05*uA,mix(.36,.20,uA)-.42*sg)');
er('float ar=min(', 'rh.z+=.42*sg*(1.-uW);re.z+=.16*sg*(1.-uW);rh.x+=.2*uA*(1.-uW);float ar=min(');
er('t=smin(t,cap(b,vec3(.19,-1.45,0),vec3(.205,-1.76,.01),.165),.10);', 'vec3 fl=vec3(-.205,-1.76+uA*max(0.,cg)*.17,.01+.36*sg),fr=vec3(.205,-1.76+uA*max(0.,-cg)*.17,.01-.36*sg);t=smin(t,min(cap(p,vec3(-.19,-1.45,0),fl,.165),cap(p,vec3(.19,-1.45,0),fr,.165)),.10);');
er('float bo=smax(ell(b-vec3(.215,-1.90,.09),vec3(.205,.17,.30)),-(p.y+1.985),.03);', 'vec3 b1=p-fl-vec3(-.01,-.14,.08),b2=p-fr-vec3(.01,-.14,.08);float bo=min(smax(ell(b1,vec3(.205,.17,.30)),-(b1.y+.085),.03),smax(ell(b2,vec3(.205,.17,.30)),-(b2.y+.085),.03));');
F += `
/* ---------- Welt ---------- */
const vec3 SC=vec3(0,0,-9.);
vec3 lokal(vec3 p){vec3 q=p-uPo-vec3(0,1.985+.035*uA*abs(cos(uG)),0);q.xz=rot(uYw)*q.xz;q.xy=rot(.045*uA*sin(uG))*q.xy;q.x=-q.x;return q;}
vec3 lokalR(vec3 d){d.xz=rot(uYw)*d.xz;d.x=-d.x;return d;}
float bogen(vec2 q){q.x=abs(q.x);q.y-=1.5;return q.y>2.65?length(q-vec2(0,2.65))-1.55:max(q.x-1.55,-q.y);}
vec2 schiff(vec3 p){vec3 c=p-SC-vec3(0,uH,0);vec2 r=vec2(9e2,0);float gr=ell(c-vec3(0,4.2,0),vec3(6.2,4.6,7.2));if(uRa>.01){vec3 rb=max(abs(c-vec3(0,.7,7.8))-vec3(1.5,1.1,2.3),0.);gr=min(gr,length(rb));}if(gr>1.2)return vec2(gr*.8,10.);
  float d=ell(c-vec3(0,3.9,0),vec3(5.4,2.2,5.4));d=smin(d,ell(c-vec3(0,2.7,0),vec3(3.4,1.35,3.4)),.7);
  float b2=bogen(c.xy),au=smax(b2-.34,max(1.-c.z,c.z-5.75),.16);d=smin(d,au,.45);d=smax(d,-max(b2,2.2-c.z),.05);
  r=vec2(d,10.);if(b2<.03&&c.z>1.9&&c.z<5.62)r.y=14.;
  float ri=length(vec2(length(c.xz)-5.36,c.y-3.9))-.17;if(abs(c.x)>2.05||c.z<0.)r=mn(r,vec2(ri,11.));
  r=mn(r,vec2(smax(ell(c-vec3(0,5.45,0),vec3(2.7,1.95,2.7)),5.3-c.y,.05),12.));
  r=mn(r,vec2(length(vec2(length(c.xz)-2.72,c.y-5.62))-.13,13.));
  r=mn(r,vec2(max(abs(bogen(c.xy)-.17)-.05,abs(c.z-5.76)-.05),11.5));
  vec3 a=vec3(abs(c.x),c.yz);float be=min(kon(a,vec3(3.,2.7,1.6),vec3(4.1,.12-min(uH,.8),2.7),.22,.13),kon(c,vec3(0,2.7,-3.),vec3(0,.12,-4.4),.22,.13));be=min(be,ell(a-vec3(4.1,.10,2.7),vec3(.55,.12,.55)));r=mn(r,vec2(be,13.));
  if(uRa>.01){vec3 q=c-vec3(0,1.44,5.7);q.yz=rot(atan(1.44,3.7))*q.yz;float l=1.985*uRa;vec3 w=abs(q-vec3(0,0,l))-vec3(1.25,.05,l);float ra=length(max(w,0.))+min(max(w.x,max(w.y,w.z)),0.)-.03;r=mn(r,vec2(ra,15.));}
  return r;}
vec2 karte(vec3 p){vec3 q=lokal(p);float g=length(q-vec3(0,-.1,0))-2.45;vec2 r=g>.4?vec2(g,0.):figur(q);r=mn(r,schiff(p));return r;}
vec3 himmel(vec3 d){float h=max(d.y,0.);vec3 c=mix(vec3(.009,.002,.005),vec3(.0012,.0015,.004),S(0.,.30,h));c+=vec3(.085,.009,.016)*exp(-h*15.)*(.45+.9*S(.9,0.,abs(d.x*1.4)));
  vec2 u=d.xy/max(-d.z,.2);vec2 m=rot(.86)*(u-vec2(.05,.42));float n=fbm(m*vec2(5.,9.)+3.),n2=fbm(m*vec2(11.,17.)+11.);float ba=exp(-m.y*m.y*46.);
  vec3 mw=mix(vec3(.10,.13,.26),vec3(.42,.25,.26),S(.25,-.35,m.x))*ba*(.10+1.5*n*n*1.7)*(1.-.82*S(.36,.62,n2+.35*exp(-m.y*m.y*420.)));c+=mw*S(.0,.16,h)*.42;
  for(int k=0;k<3;k++){float sk=k==0?58.:k==1?120.:210.;vec2 z=u*sk,i=floor(z),f=fract(z)-.5;float a=hash(i+float(k)*17.),b=hash(i.yx+5.+float(k));vec2 o=vec2(hash(i+1.3),hash(i+8.1))-.5;float s=S(k==0?.085:.13,.0,length(f-o*.7))*step(k==0?.955:.86-ba*.20,a);
    c+=mix(vec3(.62,.76,1.),vec3(1.,.80,.66),b)*s*(k==0?2.4:.6)*(.35+b)*S(.0,.12,h)*(.8+.2*sin(uT*3.+a*50.));}
  return c;}
float schatten(vec3 p,vec3 l){float r=1.,t=.06;for(int i=0;i<26;i++){float h=karte(p+l*t).x;r=min(r,8.*h/t);t+=clamp(h,.05,.8);if(r<.01||t>14.)break;}return S(0.,1.,r);}
vec3 tuer(){return SC+vec3(0,3.4+uH,5.6);}
/* Licht aus der Tür und unter dem Schiff */
vec3 schiffslicht(vec3 p,vec3 n){vec3 t=tuer()-p;float d=length(t);t/=d;vec3 c=vec3(1.,.80,.64)*uLi*11./(d*d+4.)*(.25+.75*clamp(dot(n,t),0.,1.))*S(-.35,.45,-t.z);
  vec3 u=SC+vec3(0,1.6+uH,1.)-p;float e=length(u);u/=e;c+=vec3(1.,.13,.17)*uDu*46./(e*e+9.)*clamp(dot(n,u)*.8+.2,0.,1.);return c;}
vec3 farbe(vec3 pw,vec3 rd,vec2 h,bool sp){
  float m=h.y;vec3 n=nor(pw,m==2.?.0015:m>=10.?.004:.0025),v=-rd,c;float ao=occ(pw,n);
  vec3 key=normalize(vec3(-.45,.80,.62)),red=normalize(vec3(.95,.25,-.38)),blu=normalize(vec3(-.92,.28,-.52));float sh=sp?1.:schatten(pw+n*.03,key),nk=dot(n,key),fr=pow(1.-clamp(dot(n,v),0.,1.),3.);vec3 re=reflect(rd,n),sl=schiffslicht(pw,n);
  float rl=pow(clamp(dot(n,red)*.75+.42,0.,1.),2.2)*S(.12,.85,1.-dot(n,v)),bl=pow(clamp(dot(n,blu)*.75+.42,0.,1.),2.2)*S(.12,.85,1.-dot(n,v));
  if(m>=10.){vec3 k=pw-SC-vec3(0,uH,0);float w=atan(k.x,k.z),pu=.5+.5*sin(w*18.-uT*7.);
    if(m==11.)return vec3(3.4,.16,.24)*(.35+1.1*pu*pu)*(.4+.6*max(uDu,.35));if(m==11.5)return vec3(3.2,.22,.28)*(.25+.9*max(uRa,uLi));
    if(m==14.){float g=S(1.9,5.9,k.z);return (mix(vec3(1.55,1.22,.98),vec3(.42,.17,.14),g)*uLi*(.55+.45*S(1.3,6.,k.y))*(1.+2.*uFo)+vec3(.05,.006,.010)*(1.-min(uLi,1.))*(1.+2.*S(.04,.0,abs(k.x))+1.5*S(.05,.0,abs(k.y-3.6))))*(.86+.14*S(.05,.0,abs(fract(k.z*1.2)-.5)-.44));}
    vec3 b=vec3(.80,.80,.84);float gz=.55,ro=70.;
    if(m==10.){float r=length(k.xz),li=min(abs(fract(w*12./6.2832)-.5)*r*.52,abs(r-3.9)*step(3.9,k.y));b*=mix(.42,1.,S(.012,.035,li));b*=.93+.10*fbm(vec2(w*7.,k.y*3.));b=mix(b,vec3(.70,.03,.06),S(.05,.03,abs(k.y-4.75))*step(abs(bogen(k.xy)+.9),9.)*step(.5,bogen(k.xy)));
      float fe=S(.17,.14,length(vec2((fract(w*24./6.2832)-.5)*1.25,k.y-3.25)))*step(.6,bogen(k.xy))*step(k.y,3.6);if(fe>.0)b=mix(b,vec3(.02),fe);c=vec3(1.7,1.25,1.05)*fe*(.35+.65*step(.35,hash(vec2(floor(w*24./6.2832),3.))))*max(.4,uDu*.7);}
    else c=vec3(0);
    if(m==12.){b=vec3(.03,.006,.012);gz=2.2;ro=220.;c=vec3(.35,.03,.05)*S(6.9,5.3,k.y)*(.6+.4*fr);}if(m==13.){b=vec3(.10,.10,.115);gz=.8;}
    if(m==15.){b=vec3(.16,.16,.18)*(.7+.3*step(.18,fract(pw.z*2.6)));c+=vec3(3.,.18,.24)*S(.10,.05,abs(abs(k.x)-1.13));}
    float di=clamp(nk*.7+.3,0.,1.)*mix(.4,1.,sh);c+=b*(vec3(.52,.54,.62)*di*di+vec3(.03,.04,.08)*ao+sl)*mix(.35,1.,ao);vec3 hv=normalize(key+v);c+=pow(max(dot(n,hv),0.),ro)*gz*sh*.8;
    vec3 ur=re.y>0.?himmel(re)*2.2+vec3(.30,.34,.44)*S(.25,.95,re.y)*.35:vec3(.02,.006,.01)+vec3(.6,.05,.08)*uDu*S(0.,-1.,re.y)*.5;c+=ur*gz*(.30+.9*fr)*ao;c+=(vec3(1.,.14,.19)*rl*1.1+vec3(.35,.65,1.)*bl*.55)*ao*(m==12.?.6:.5);return c;}
  vec3 p=lokal(pw),q=kopf(p),nl=lokalR(n),rl2=lokalR(rd),rel=lokalR(re);
  if(m==2.){vec3 e=augeL(q);e.x*=sign(q.x);vec3 rf=refract(rl2,nl,.74);vec2 w=e.xy/ER.xy;w.x+=.10*sign(q.x);w-=vec2(uB.x,uB.y)*vec2(.23,.20);w+=(rf.xy-rl2.xy)*.34;c=iris(w*.94,uT)*1.75*(.55+.45*ao);
    c+=vec3(1.,.985,.96)*S(.935,.962,dot(re,normalize(vec3(-.42,.62,.95))))*2.2+vec3(.75,.88,1.)*S(.982,.992,dot(re,normalize(vec3(.50,-.42,.95))))*.85;c+=umw(re)*(.10+.9*fr)+vec3(.35,.45,.6)*S(.35,.95,re.y)*.10+sl*.10;}
  else if(m==1.||m==8.){float g=S(-.55,1.0,q.y),fl=fbm(q.xy*3.1+q.z);vec3 b=mix(vec3(.20,.60,.56),vec3(.035,.27,.36),g*.9);b=mix(b,vec3(.36,.76,.68),S(.55,.0,length(q.xy-vec2(0,-.04)))*S(0.,.5,q.z)*.55);b*=.9+.22*fl;
    float fle=S(.115,.095,length((q.xy-vec2(.0,1.02))*vec2(1.,1.35)))+S(.075,.058,length(q.xy-vec2(-.21,.93)))+S(.058,.042,length(q.xy-vec2(.24,.90)))+S(.045,.032,length(q.xy-vec2(-.10,.82)))+S(.07,.05,length(q.xy-vec2(.42,.98)))+S(.06,.045,length(q.xy-vec2(-.42,1.0)));b=mix(b,vec3(.015,.15,.24),clamp(fle,0.,1.)*.6*step(0.,q.z));
    float wa=S(.24,.02,length((vec2(abs(q.x),q.y)-vec2(.60,-.10))*vec2(1.,1.25)))*step(0.,q.z);b=mix(b,vec3(1.,.30,.32),wa*(.42+.22*uF));b=mix(b,vec3(.95,.36,.40),S(1.02,1.13,abs(q.x))*S(.02,.10,q.z+.13)*.55);if(m==8.)b=mix(vec3(.10,.012,.03),vec3(.80,.18,.24),S(-.19,-.235,q.y)*uM);
    float di=clamp(nk*.62+.38,0.,1.);di*=mix(.45,1.,sh);vec3 sss=vec3(1.,.36,.28)*S(.0,.42,di)*S(.62,.30,di)*.13;c=b*(vec3(1.24,1.16,1.04)*di*di*1.15+vec3(.10,.16,.27)*ao+sl)+sss*ao;c*=mix(.42,1.,ao);vec3 hv=normalize(key+v);c+=(pow(max(dot(n,hv),0.),38.)*.22+pow(max(dot(n,hv),0.),9.)*.10)*sh*(m==8.?.2:1.);
    c+=vec3(1.,.14,.19)*rl*1.5*ao+vec3(.35,.65,1.)*bl*.75*ao+vec3(.5,.9,.9)*fr*.10;}
  else if(m==6.)c=mix(vec3(1.6,.22,.26),vec3(2.2,1.6,1.5),S(.4,1.,dot(n,v)))*(1.05+.35*sin(uT*5.));
  else{vec3 b=vec3(.90,.90,.93);float gz=.35,ro2=30.;if(m==3.){float gu=S(.045,.035,abs(p.y+1.385))*step(abs(p.x),.6);b=mix(b,vec3(.80,.04,.07),gu*step(length(p.xz),.52));b*=.93+.10*fbm(p.xy*9.);}
    if(m==4.){b=vec3(.80,.035,.06);if(p.y>-.72&&p.y<-.44&&length(p.xz)<.42)b=mix(vec3(.92),b,S(.02,.035,abs(p.y+.555)));gz=.6;}if(m==4.5){b=vec3(1.,.1,.12);gz=.8;}if(m==5.||m==5.5){b=vec3(.035,.036,.042);gz=.75;ro2=60.;}if(m==7.){b=vec3(.01);gz=1.6;ro2=140.;}
    float di=clamp(nk*.75+.25,0.,1.)*mix(.35,1.,sh);c=b*(vec3(1.05,1.02,.98)*di*di+vec3(.07,.10,.17)*ao+sl)*mix(.4,1.,ao);vec3 hv=normalize(key+v);c+=pow(max(dot(n,hv),0.),ro2)*gz*sh;c+=umw(re)*gz*(.18+.6*fr)*ao+vec3(1.,.14,.19)*rl*1.25*ao+vec3(.35,.65,1.)*bl*.6*ao;if(m==7.)c+=vec3(.32,.10,.55)*.4;}
  return c;}
bool lauf(vec3 ro,vec3 rd,float mx,out float t,out vec2 h,int n){t=.02;for(int i=0;i<170;i++){if(i>=n)break;h=karte(ro+rd*t);if(h.x<.0009+.00022*t)return true;t+=h.x*.88;if(t>mx)break;}return false;}
vec3 duft(vec3 ro,vec3 rd,float t){vec3 k=tuer()-ro;float a=clamp(dot(k,rd),0.,t),d=length(ro+rd*a-tuer());vec3 c=vec3(1.,.72,.58)*uLi*(.10/(d*d+2.2)+uFo*1.3/(d*d+2.));
  vec3 u=SC+vec3(0,1.5+uH,0)-ro;a=clamp(dot(u,rd),0.,t);vec3 w=ro+rd*a-u-ro;float r=length(w.xz),e=S(2.6+max(0.,-w.y)*.25,.3,r)*S(.6,-.4,w.y)*S(-9.,-1.,w.y);c+=vec3(1.,.16,.20)*uDu*e*.30;return c;}
vec3 bild(vec2 f){vec2 u=(2.*f-uR)/uR.y*uCz.z+vec2(0.,uDuY());vec3 z=normalize(vec3(uCz.xy,0.)-uCa+vec3(0,0,uCaZ())),x=normalize(cross(z,vec3(0,1,0))),y=cross(x,z),rd=normalize(z+x*u.x+y*u.y),ro=uCa,c;
  float t,tb=rd.y<-.0001?-ro.y/rd.y:1e3;vec2 h;
  if(lauf(ro,rd,min(tb,70.),t,h,170)&&t<tb)c=farbe(ro+rd*t,rd,h,false);
  else if(tb<160.){t=tb;vec3 p=ro+rd*tb;float n=fbm(p.xz*.55),n2=fbm(p.xz*2.7+4.),k=S(.30,.52,n+.12*n2);vec3 nn=normalize(vec3((noi(p.xz*vec2(1.3,2.1))-.5)*.030*k+(noi(p.xz*5.)-.5)*.018*k,1.,(noi(p.xz*vec2(1.4,2.6)+7.)-.5)*.045*k+(noi(p.xz*6.+2.)-.5)*.024*k));
    vec3 re=reflect(rd,nn);re.y=abs(re.y)+.002;float t2;vec2 h2;vec3 s;if(lauf(p+vec3(0,.012,0),re,45.,t2,h2,90))s=farbe(p+re*t2,re,h2,true)*S(45.,18.,t2);else s=himmel(re);
    float fr=.10+.90*pow(1.-clamp(-rd.y,0.,1.),4.);float sh=schatten(p+vec3(0,.03,0),normalize(vec3(-.45,.80,.62))),ao=occ(p+vec3(0,.02,0),vec3(0,1,0));
    c=mix(vec3(.030,.026,.034),vec3(.075,.062,.075),n2)*(.35+.65*k)*((.55*sh+.12)*ao+schiffslicht(p,vec3(0,1,0))*3.2*mix(.3,1.,ao))+s*fr*mix(.95,.22,k)*mix(.4,1.,ao);c=mix(c,vec3(.030,.004,.007),S(30.,140.,tb)*.92);}
  else{t=70.;c=himmel(rd);}
  c+=duft(ro,rd,t);
  for(int i=0;i<2;i++){vec3 a=vec3(i==0?.60:-.60,3.64,.1);a.xz=a.xz*rot(uYw);a+=uPo;vec3 w=a-ro;float gd=length(w-rd*dot(w,rd));if(dot(w,rd)<t+.8)c+=vec3(1.,.14,.18)*.012/(gd*gd+.03)*S(1.,.1,gd);}
  return c;}
void main(){vec3 c=bild(gl_FragCoord.xy+uO);gl_FragColor=vec4(min(c,vec3(12.)),1.);}`;
F = F.replace('uDuY()', 'uDY').replace('uCaZ()', 'uCZ').replace('uniform vec3 uPo', 'uniform float uDY,uCZ;uniform vec3 uPo');
var g = c.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false }), P, U, Q, A, FB; g.getExtension('EXT_color_buffer_float');
function prog(fs) { function sh(t, s) { var h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) console.log('FEHLER ' + g.getShaderInfoLog(h)); return h; } var p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, fs)); g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) console.log('LINK ' + g.getProgramInfoLog(p)); return p; }
P = prog('#define SCH 14\n' + F);
Q = prog('precision highp float;uniform sampler2D b,g1,g2;uniform vec2 r;uniform float n,s;vec3 au(vec3 c){c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(.4545));return mix(c,c*c*(3.-2.*c),.30);}float ha(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}void main(){vec2 u=gl_FragCoord.xy/r;vec3 c=texture2D(b,u).rgb/n+texture2D(g1,u).rgb*.55+texture2D(g2,u).rgb*.55;c=au(c);vec2 w=u-.5;c*=1.-.35*dot(w,w);gl_FragColor=vec4(c+(ha(gl_FragCoord.xy+s)-.5)/255.*1.6,1.);}');
var BL = prog('precision highp float;uniform sampler2D b;uniform vec2 d;uniform float n;void main(){vec2 u=gl_FragCoord.xy/vec2(textureSizeX,textureSizeY);vec3 c=vec3(0);float w=0.;for(int i=-12;i<=12;i++){float k=exp(-float(i*i)/50.);vec3 s=texture2D(b,u+d*float(i)).rgb;if(n>0.){s=max(s/n-.85,0.);s=s/(1.+.25*max(s.r,max(s.g,s.b)));}c+=s*k;w+=k;}gl_FragColor=vec4(c/w,1.);}'.replace('textureSizeX', 'TX').replace('textureSizeY', 'TY').replace('void main', 'uniform float TX,TY;void main'));
g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
function ziel(w, h) { var t = g.createTexture(), f = g.createFramebuffer(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w, h, 0, g.RGBA, g.HALF_FLOAT, null); [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER].forEach(function (x) { g.texParameteri(g.TEXTURE_2D, x, g.LINEAR); }); [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach(function (x) { g.texParameteri(g.TEXTURE_2D, x, g.CLAMP_TO_EDGE); }); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return { t: t, f: f, w: w, h: h }; }
/* ---------- Drehbuch ---------- */
function s(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); } function mix(a, b, k) { return a + (b - a) * k; }
function lage(t, quer) {
  var WE = 1.6, x0 = quer ? -14.6 : -7.6, x1 = quer ? 2.6 : 2.1, V = 3.2, po, d, yw, a, tt = Math.min(t, V), k = tt / V, sv = k < .88 ? k / .94 : (.88 + (k - .88) - Math.pow(k - .88, 2) / .24) / .94, w0 = x1 - x0, wx = x0 + w0 * Math.min(1, sv), T1 = 4.75, T2 = 6.0, T3 = 7.25;
  po = [wx, 0, 4.2]; d = wx - x0; a = 1 - s(V - .22, V + .08, t); yw = mix(-.80, .0, s(V - .25, V + .25, t));
  if (t > T1) { var u = Math.min(1, (t - T1) / (T2 - T1)), e = u * u * (1.6 - .6 * u); po = [mix(x1, 0, Math.min(1, e * 1.12) * (2 - Math.min(1, e * 1.12)) ), 0, mix(4.2, 1.25, e)]; d += Math.hypot(x1 - po[0], 4.2 - po[2]); a = s(T1, T1 + .2, t); yw = mix(0, x1 > 3 ? 2.25 : 2.45, s(T1 - .35, T1 + .1, t)); yw = mix(yw, Math.PI, s(T2 - .55, T2 - .05, t)); }
  if (t > T2) { var v = (t - T2) * 3.55; po = [0, Math.min(1.44, v * 1.44 / 3.7), 1.25 - v * .97]; d += v; }
  var h = t < 4.35 ? 36 * Math.pow(1 - s(1.7, 4.35, t), 1.35) : -.10 * Math.sin((t - 4.35) * 9) * Math.exp(-(t - 4.35) * 6), z = s(6.75, 8.35, t), zz = Math.pow(z, 1.35);
  return { t: t, po: po, g: d / 1.32 * 2 * Math.PI, a: a, yw: yw, h: h, ra: s(4.3, 4.85, t), li: s(4.15, 4.8, t) * (1 + 1.2 * z), fo: zz, du: s(2.0, 2.9, t) * (1 - .6 * s(4.3, 5, t)),
    ca: [mix(quer ? -.9 + .25 * Math.min(t, 7) : -.2 + .05 * Math.min(t, 7), 0, z), mix(4.1, 3.75, z), mix(26.2 - .22 * Math.min(t, 7), 1.2, zz)], cz: [0, mix(4.1, 3.75, z), (quer ? .232 : .386) * mix(WE, 1, s(6.35, 7.25, t))], dy: mix(quer ? -.025 : .0, 0, z), 
    k: [mix(mix(-.38, 0, s(V - .1, V + .3, t)), 0, 0) + (t > V && t < T1 ? -.35 * s(3.95, 4.2, t) * (1 - s(4.5, 4.75, t)) : 0), t > V ? -.24 * s(3.95, 4.2, t) * (1 - s(4.55, 4.8, t)) : .02 * Math.sin(t * 9), .05 * Math.sin(t * 5)], w: t < V ? s(.15, .5, t) : 1 - s(4.0, 4.3, t), f: .7 + .3 * s(V, V + .3, t), m: s(V, V + .2, t) * (1 - s(4.1, 4.4, t)) * .9 + .25, l: Math.pow(Math.max(0, Math.cos((t - 2.05) * 2.1)), 90), b: [t < V ? .25 : 0, t < V ? .15 : .1] };
}
var Z = {};
function rechne(o) { /* o: t, W, H, quer, n Teilbilder (Kantenglättung und Bewegungsunschärfe zugleich) */
  var W = o.W, H = o.H, n = o.n || 4, i; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; Z = {}; } if (!Z.a) { Z.a = ziel(W, H); Z.b = ziel(W >> 2, H >> 2); Z.c = ziel(W >> 2, H >> 2); Z.d = ziel(W >> 4, H >> 4); Z.e = ziel(W >> 4, H >> 4); }
  g.bindFramebuffer(g.FRAMEBUFFER, Z.a.f); g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.disable(g.SCISSOR_TEST); g.clear(g.COLOR_BUFFER_BIT); g.useProgram(P); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.enable(g.SCISSOR_TEST);
  function u(k, v) { var l = g.getUniformLocation(P, k); if (!l) return; v.length ? g['uniform' + v.length + 'fv'](l, v) : g.uniform1f(l, v); }
  for (i = 0; i < n; i++) { var L = lage(o.t + (i + .5) / n * .5 / 30, o.quer), J = [(i + .5) / n, ((i * 5 + 2) % n + .5) / n]; u('uR', [W, H]); u('uO', [J[0] - .5, J[1] - .5]); u('uB', L.b); u('uK', L.k); u('uT', L.t); u('uL', L.l); u('uF', L.f); u('uW', L.w); u('uM', L.m); u('uD', 1); u('uP', 0); u('uQ', 0); u('uG', L.g); u('uA', L.a); u('uYw', L.yw); u('uH', L.h); u('uRa', L.ra); u('uLi', L.li); u('uFo', L.fo); u('uDu', L.du); u('uPo', L.po); u('uCa', L.ca); u('uCz', L.cz); u('uDY', L.dy); u('uCZ', -9);
    for (var y = 0; y < H; y += 260) { g.scissor(0, y, W, 260); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); } }
  g.disable(g.BLEND); g.disable(g.SCISSOR_TEST);
  function ver(q, z, dx, dy, m) { g.useProgram(BL); g.bindFramebuffer(g.FRAMEBUFFER, z.f); g.viewport(0, 0, z.w, z.h); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, q.t); g.uniform1i(g.getUniformLocation(BL, 'b'), 0); g.uniform2f(g.getUniformLocation(BL, 'd'), dx / z.w, dy / z.h); g.uniform1f(g.getUniformLocation(BL, 'n'), m); g.uniform1f(g.getUniformLocation(BL, 'TX'), z.w); g.uniform1f(g.getUniformLocation(BL, 'TY'), z.h); g.drawArrays(g.TRIANGLES, 0, 3); }
  ver(Z.a, Z.c, .5, 0, n); ver(Z.c, Z.b, 0, .5, 0); ver(Z.b, Z.e, .7, 0, 0); ver(Z.e, Z.d, 0, .7, 0); g.useProgram(Q); g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H);
  [[Z.a, 'b'], [Z.b, 'g1'], [Z.d, 'g2']].forEach(function (x, j) { g.activeTexture(g.TEXTURE0 + j); g.bindTexture(g.TEXTURE_2D, x[0].t); g.uniform1i(g.getUniformLocation(Q, x[1]), j); }); g.uniform2f(g.getUniformLocation(Q, 'r'), W, H); g.uniform1f(g.getUniformLocation(Q, 'n'), n); g.uniform1f(g.getUniformLocation(Q, 's'), (o.t * 30 % 64)); g.drawArrays(g.TRIANGLES, 0, 3); return c.toDataURL('image/png');
}
document.title = 'ok';
