/* Kosmo als 3D-Figur. Eigener Entwurf, vollständig gerechnet (Signed Distance Fields, WebGL), ohne fremde Bilder oder Modelle.
   var f = KOSMOFIGUR(canvas); f.male({ t, blick:[x,y], kopf:[yaw,pitch,roll], lid:0..1, froh:0..1, wink:0..1, mund:0..1, da:0..1 }); liefert null, wenn WebGL fehlt */
(function () {
  'use strict';
  var V = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}', F = `precision highp float;
uniform vec2 uR,uO,uB;uniform vec3 uK;uniform float uT,uL,uF,uW,uM,uD,uZ,uY,uP,uQ;
#define S smoothstep
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/length(p/(r*r));}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float kon(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r,s,h);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noi(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*noi(p)+.25*noi(p*2.1+3.)+.125*noi(p*4.3+7.)+.0625*noi(p*8.7);}
const vec3 EC=vec3(.425,.30,.565),ER=vec3(.355,.395,.30);
vec3 kam(vec3 p){float a=S(.25,.95,uP);vec3 k=p-mix(vec3(0,-1.03,.455),vec3(1.10,-.74,.34),a)-vec3(0,sin(a*3.14)*.22,sin(a*3.14)*.25);k.yz=rot(-.13)*k.yz;if(a>0.){k.xz=rot(-.62*a)*k.xz;k.yz=rot(.60*a)*k.yz;}return k;}
vec3 kopf(vec3 p){p-=vec3(0,-.42,0);p.xz=rot(uK.x)*p.xz;p.yz=rot(uK.y)*p.yz;p.xy=rot(uK.z)*p.xy;return p+vec3(0,-.42,0);}
vec3 augeL(vec3 h){vec3 q=vec3(abs(h.x),h.yz)-EC;q.xz=rot(.34)*q.xz;q.xy=rot(.20)*q.xy;return q;}
vec2 mn(vec2 a,vec2 b){return a.x<b.x?a:b;}
vec2 karte(vec3 p){
  p.x+=.43*S(0.,.35,uP);
  vec3 h=kopf(p),s=vec3(abs(h.x),h.yz);vec2 r=vec2(9.,0.);
  float kn=length(h-vec3(0,.5,0))-1.75;
  if(kn>.25)r.x=kn;else{
  float d=ell(h-vec3(0,.43,-.03),vec3(1.03,.83,.84));
  d=smin(d,ell(vec3(sqrt(h.x*h.x+.012),h.yz)-vec3(.40,-.02,.27),vec3(.50,.37,.46)),.30);
  d=smin(d,ell(h-vec3(0,-.15,.30),vec3(.36,.22,.38)),.22);
  vec3 q=augeL(h);
  d=smax(d,-ell(q-vec3(0,0,.05),ER+vec3(.012,.012,.04)),.10);
  vec3 o=s-vec3(.98,.34,-.12);o.xy=rot(-.95)*o.xy;d=smin(d,smax(ell(o-vec3(.02,.13,0),vec3(.155,.33,.075)),-ell(o-vec3(.02,.15,.085),vec3(.085,.22,.06)),.05),.12);
  d=smin(d,ell(h-vec3(0,.075,.825),vec3(.075,.05,.06)),.10);
  float sw=sin(uT*1.7+h.x*2.)*.035;vec3 a1=vec3(.33,1.17,0),a2=vec3(.42+sw,1.47,.02),a3=vec3(.60+sw*2.2,1.66,.08);
  float an=smin(kon(s,a1-vec3(0,.12,0),a2,.075,.042),kon(s,a2,a3,.042,.034),.05);d=smin(d,an,.12);
  float lo=mix(.372,-.30,uL),wi=q.y-lo+q.x*.10+q.x*q.x*mix(.62,-.35,uL);
  float hu=ell(q,ER+vec3(.030));float lid=smax(hu,-(wi),.03);float un=smax(hu,q.y-mix(-.43,-.345,uF)-q.x*q.x*.95,.04);
  d=smin(d,min(lid,un),.045);
  float mw=.185+.05*uF,yc=-.155+(.9+.7*uF)*h.x*h.x,tp=max(0.,1.-h.x*h.x/(mw*mw)),of=(.012+.085*uM)*tp;
  float g=max(max(h.y-yc-.012*tp,yc-of-.012*tp-h.y),abs(h.x)-mw);g=max(max(g,-(d+.09)),.25-h.z);
  float ha=smax(d,-g,.03);r=vec2(ha,g<.012&&h.z>.3&&d<.0?8.:1.);
  r=mn(r,vec2(ell(q,ER),2.));
  r=mn(r,vec2(length(s-a3)-.095,6.));}
  if(p.y<-.25){vec3 b=vec3(abs(p.x),p.yz);
  float t=kon(p,vec3(0,-.76,0),vec3(0,-1.24,.02),.27,.40);
  float at=sin(uT*1.4)*.008;t-=at;
  vec3 le=vec3(-.56,-1.06,.10),lh=vec3(-.40,-1.27,.36),re=mix(vec3(.56,-1.06,.10),vec3(.74,-.94,.16),uW),rh=mix(vec3(.40,-1.27,.36),vec3(.98+.09*sin(uT*7.),-.56,.32),uW);
  if(uP>0.){float a=S(.45,1.,uP);re=mix(re,vec3(.60,-1.00,.20),a);rh=mix(rh,vec3(.86,-.80+.035*uQ,.36),a);}
  float ar=min(smin(cap(p,vec3(-.29,-.80,0),le,.125),cap(p,le,lh,.115),.06),smin(cap(p,vec3(.29,-.80,0),re,.125),cap(p,re,rh,.115),.06));
  t=smin(t,ar,.09);t=smin(t,cap(b,vec3(.19,-1.45,0),vec3(.205,-1.76,.01),.165),.10);
  r=mn(r,vec2(t,3.));
  vec3 c=p-vec3(0,-.555,.0);float to=length(vec2(length(c.xz)-.27,c.y))-.088;r=mn(r,vec2(to,4.));
  float hd=min(ell(p-lh-vec3(.02,-.03,.05),vec3(.135,.125,.13)),length(p-rh)-.13);
  vec3 f=p-rh;float fi=min(min(cap(f,vec3(0),vec3(-.07,.19,.02),.045),cap(f,vec3(0),vec3(.03,.215,.02),.047)),cap(f,vec3(0),vec3(.125,.17,.02),.045));hd=mix(hd,smin(hd,fi,.04),step(.3,uW));
  float bo=smax(ell(b-vec3(.215,-1.90,.09),vec3(.205,.17,.30)),-(p.y+1.985),.03);
  r=mn(r,vec2(min(hd,bo),4.));
  vec3 k=kam(p);vec3 e=abs(k)-vec3(.185,.115,.055);float ca=length(max(e,0.))+min(max(e.x,max(e.y,e.z)),0.)-.03;
  ca=min(ca,length(max(abs(k-vec3(0,.155,0))-vec3(.055,.02,.035),0.))-.015);
  float cy=max(length(k.xy)-.105,abs(k.z-.10)-.075)-.008;cy=max(cy,-max(length(k.xy)-.082,-(k.z-.13)));
  r=mn(r,vec2(ca,5.));r=mn(r,vec2(cy,5.5));r=mn(r,vec2(length(k-vec3(0,0,.05))-.098,7.));r=mn(r,vec2(length(k-vec3(.135,.155,.0))-.024,4.5));
  if(uP>.02){float st=S(.0,.6,uP);vec3 o=vec3(1.10,-.95,.30);vec3 w=p-vec3(1.10,0,.30);float bz=9.;for(int i=0;i<3;i++){float a=float(i)*2.0944+.5;vec3 fu=vec3(cos(a)*.40*st,mix(-1.95,-1.98,st),sin(a)*.40*st);vec3 tp=vec3(cos(a)*.035,-.98,sin(a)*.035);if(st<1.)tp.y=mix(-1.85,-.98,st);bz=min(bz,kon(w,tp,fu,.036,.024));r=mn(r,vec2(length(w-fu)-.045*st,4.5));}bz=min(bz,cap(w,vec3(0,mix(-1.85,-1.02,st),0),vec3(0,mix(-1.8,-.90,st),0),.042));bz=min(bz,length((w-vec3(0,mix(-1.8,-.99,st),0))*vec3(1.,1.6,1.))-.075);r=mn(r,vec2(bz,5.));}
  if(uP<.2){vec3 g=p-vec3(0,-.80,.18);g.yz=rot(.98)*g.yz;r=mn(r,vec2(length(vec2(length(g.xz*vec2(1.18,.86))-.335,g.y))-.017,5.));}}
  return r;}
vec3 nor(vec3 p,float e){vec2 k=vec2(1,-1);return normalize(k.xyy*karte(p+k.xyy*e).x+k.yyx*karte(p+k.yyx*e).x+k.yxy*karte(p+k.yxy*e).x+k.xxx*karte(p+k.xxx*e).x);}
float occ(vec3 p,vec3 n){float o=0.,w=1.;for(int i=1;i<5;i++){float h=.055*float(i);o+=(h-karte(p+n*h).x)*w;w*=.72;}return clamp(1.-1.9*o,0.,1.);}
float scha(vec3 p,vec3 l){float r=1.,t=.05;for(int i=0;i<SCH;i++){float h=karte(p+l*t).x;r=min(r,7.*h/t);t+=clamp(h,.03,.22);if(r<.01||t>2.6)break;}return S(0.,1.,r);}
vec3 umw(vec3 r){vec3 c=mix(vec3(.012,.014,.02),vec3(.10,.12,.16),S(-.2,1.,r.y));
  c+=vec3(1.5,.10,.13)*S(.55,.98,dot(r,normalize(vec3(-.95,.12,-.25))))*.9;c+=vec3(.25,.5,1.)*S(.6,1.,dot(r,normalize(vec3(.95,.1,-.3))))*.6;return c;}
vec3 iris(vec2 q,float t){float r=length(q),a=atan(q.y,q.x);vec3 c=vec3(.004,.005,.014);
  float n=fbm(q*4.+vec2(t*.05,0)),ar=.5+.5*cos(2.*a-5.2*log(r+.10)+t*.35+n*3.2),sc=S(.93,.30,r);
  vec3 g=mix(vec3(.10,.06,.42),vec3(.85,.10,.32),S(.2,.8,n+.35*ar));g=mix(g,vec3(1.,.62,.32),S(.45,.18,r)*.8);g=mix(g,vec3(.12,.55,.95),S(.45,.95,r+n*.3)*.65);
  c+=g*sc*(.30+1.5*ar*ar)*(.65+.75*S(.35,-.8,q.y));
  vec2 z=q*13.,i=floor(z);vec2 f=fract(z)-.5-vec2(hash(i)-.5,hash(i+7.)-.5)*.6;float st=hash(i+3.);c+=vec3(1.,.95,.9)*S(.13*st,0.,length(f))*step(.62,st)*(.7+.5*sin(t*2.+st*40.))*S(1.,.7,r)*1.6;
  c*=S(.29,.42,r)*.992+.008;c*=1.-.85*S(.80,1.,r);return c;}
vec4 bild(vec2 f){
  vec2 u=(2.*f-uR)/uR.y;u=u*uZ+vec2(0.,uY);vec3 ro=vec3(0,0,7.2),rd=normalize(vec3(u.x,u.y,-7.2)+vec3(0,0,0));
  float t=4.9,gl=0.,na=9.,nt=0.;vec2 h=vec2(9.,0.);bool tr=false;vec3 p;float px=2.*uZ/uR.y;
  for(int i=0;i<SCHR;i++){p=ro+rd*t;h=karte(p);if(h.x<.0012){tr=true;break;}if(h.x<na){na=h.x;nt=t;}t+=h.x*.9;if(t>9.4)break;}
  float gd=9.;for(int i=0;i<2;i++){float sx=i==0?1.:-1.;vec3 z=vec3(sx*.60,2.08,.08);z.x+=sin(uT*1.7+sx*.6)*.077*sx;z.xy=z.xy*rot(uK.z);z.yz=z.yz*rot(uK.y);z.xz=z.xz*rot(uK.x);z.y-=.42;z.x-=.43*S(0.,.35,uP);vec3 w=z-ro;gd=min(gd,length(w-rd*dot(w,rd)));}float pul=.8+.2*sin(uT*2.2);gl=pul*(.030/(gd*gd+.035));
  vec3 glow=vec3(1.,.16,.20)*gl*.42;float ga=clamp(gl*.20,0.,1.)*S(.75,.1,gd);glow*=S(.75,.1,gd);
  float al=1.;if(!tr){al=1.-S(0.,px*1.4,na);if(al<=.01)return vec4(glow,ga);t=nt;p=ro+rd*t;h=karte(p);}
  vec3 n=nor(p,h.y==2.?.001:.0022),v=-rd,c;float ao0=occ(p,n);vec3 p0=p;p.x+=.43*S(0.,.35,uP);vec3 q=kopf(p);float m=h.y;vec3 key=normalize(vec3(.45,.75,.85)),red=normalize(vec3(-.95,.25,-.38)),blu=normalize(vec3(.92,.28,-.52));
  float ao=ao0,sh=scha(p0+n*.012,key),fr=pow(1.-clamp(dot(n,v),0.,1.),3.),nk=dot(n,key);vec3 re=reflect(rd,n);
  float rl=pow(clamp(dot(n,red)*.75+.42,0.,1.),2.2)*S(.12,.85,1.-dot(n,v)),bl=pow(clamp(dot(n,blu)*.75+.42,0.,1.),2.2)*S(.12,.85,1.-dot(n,v));
  if(m==2.){vec3 e=augeL(q);e.x*=sign(q.x);vec3 rf=refract(rd,n,.74);vec2 w=e.xy/ER.xy;w.x+=.10*sign(q.x);w-=vec2(uB.x,uB.y)*vec2(.23,.20);w+=(rf.xy-rd.xy)*.34;
    c=iris(w*.94,uT)*1.75*(.55+.45*ao);
    vec3 l1=normalize(vec3(-.42,.62,.95)),l2=normalize(vec3(.50,-.42,.95));float r1=dot(re,l1),r2=dot(re,l2);
    c+=vec3(1.,.985,.96)*S(.935,.962,r1)*2.2+vec3(.75,.88,1.)*S(.982,.992,r2)*.85+vec3(1.)*S(.9925,.997,dot(re,normalize(vec3(-.02,.40,.95))))*1.1;
    c+=umw(re)*(.10+.9*fr)+vec3(.35,.45,.6)*S(.35,.95,re.y)*.10;}
  else if(m==1.||m==8.){
    float g=S(-.55,1.0,q.y),fl=fbm(q.xy*3.1+q.z),oh=S(.95,1.12,abs(q.x))*S(-.2,.5,q.z+.4);
    vec3 b=mix(vec3(.20,.60,.56),vec3(.035,.27,.36),g*.9);b=mix(b,vec3(.36,.76,.68),S(.55,.0,length(q.xy-vec2(0,-.04)))*S(0.,.5,q.z)*.55);b*=.9+.22*fl;
    float fle=S(.115,.095,length((q.xy-vec2(.0,1.02))*vec2(1.,1.35)))+S(.075,.058,length(q.xy-vec2(-.21,.93)))+S(.058,.042,length(q.xy-vec2(.24,.90)))+S(.045,.032,length(q.xy-vec2(-.10,.82)))+S(.040,.028,length(q.xy-vec2(.12,.79)))+S(.07,.05,length(q.xy-vec2(.42,.98)))+S(.06,.045,length(q.xy-vec2(-.42,1.0)));b=mix(b,vec3(.015,.15,.24),clamp(fle,0.,1.)*.6*step(0.,q.z));
    float wa=S(.24,.02,length((vec2(abs(q.x),q.y)-vec2(.60,-.10))*vec2(1.,1.25)))*step(0.,q.z);b=mix(b,vec3(1.,.30,.32),wa*(.42+.22*uF));
    b=mix(b,vec3(.95,.36,.40),S(1.02,1.13,abs(q.x))*S(.02,.10,q.z+.13)*.55);
    if(m==8.)b=mix(vec3(.10,.012,.03),vec3(.80,.18,.24),S(-.19,-.235,q.y)*uM);
    float di=clamp(nk*.62+.38,0.,1.);di*=mix(.45,1.,sh);vec3 sss=vec3(1.,.36,.28)*S(.0,.42,di)*S(.62,.30,di)*.13;
    c=b*(vec3(1.24,1.16,1.04)*di*di*1.22+vec3(.10,.16,.27)*ao)+sss*ao;c*=mix(.42,1.,ao);
    vec3 hv=normalize(key+v);float sp=pow(max(dot(n,hv),0.),38.)*.22+pow(max(dot(n,hv),0.),9.)*.10;c+=sp*sh*vec3(1.,.98,.95)*(m==8.?.2:1.);
    c+=vec3(1.,.14,.19)*rl*1.55*ao+vec3(.35,.65,1.)*bl*.75*ao;c+=vec3(.5,.9,.9)*fr*.10;
    float ck=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(.50,-.055):i==1?vec2(.565,-.125):i==2?vec2(.635,-.07):i==3?vec2(.69,-.155):vec2(.605,-.20);ck+=S(.020,.006,length(vec2(abs(q.x),q.y)-o));}c+=vec3(1.,.93,.85)*ck*step(.0,q.z)*.75*(.75+.25*sin(uT*2.+q.x*30.));}
  else if(m==6.){c=mix(vec3(1.6,.22,.26),vec3(2.2,1.6,1.5),S(.4,1.,dot(n,v)))*pul;}
  else{vec3 b=vec3(.90,.90,.93);float gz=.35,ro2=30.;
    if(m==3.){float gu=S(.045,.035,abs(p.y+1.385))*step(abs(p.x),.6);b=mix(b,vec3(.80,.04,.07),gu*step(length(p.xz),.52));b*=.93+.10*fbm(p.xy*9.);float st=S(.022,.012,abs(length(p-vec3(sign(p.x)*.45,-.93,.05))-.17))*step(.38,abs(p.x))*step(p.y,-.7)*(1.-uW*step(0.,p.x));b=mix(b,vec3(.80,.04,.07),st*.9);}
    if(m==4.){b=vec3(.80,.035,.06);if(p.y>-.72&&p.y<-.44&&length(p.xz)<.42){b=mix(vec3(.92),b,S(.02,.035,abs(p.y+.555)));}gz=.6;}
    if(m==4.5){b=vec3(1.,.1,.12);gz=.8;}if(m==5.||m==5.5){b=vec3(.035,.036,.042);gz=.75;ro2=60.;if(m==5.5){vec3 k=kam(p);b=mix(b,vec3(.85,.04,.07),S(.018,.010,abs(k.z-.135)));}}
    if(m==7.){b=vec3(.01);gz=1.6;ro2=140.;}
    float di=clamp(nk*.75+.25,0.,1.)*mix(.35,1.,sh);c=b*(vec3(1.05,1.02,.98)*di*di+vec3(.07,.10,.17)*ao)*mix(.4,1.,ao);vec3 hv=normalize(key+v);c+=pow(max(dot(n,hv),0.),ro2)*gz*sh;c+=umw(re)*gz*(.18+.6*fr)*ao;c+=vec3(1.,.14,.19)*rl*1.35*ao+vec3(.35,.65,1.)*bl*.6*ao;
    if(m==7.){c+=vec3(3.,2.7,2.5)*uQ;c+=vec3(.32,.10,.55)*S(.3,1.,dot(n,normalize(vec3(-.4,.5,.8))))*.5+vec3(1.)*S(.965,.985,dot(re,normalize(vec3(-.3,.6,.8))));}}
  float fu=S(-2.02,-1.9,p.y);c*=.55+.45*fu;
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(.4545));c=mix(c,c*c*(3.-2.*c),.35);
  if(uD<1.){float w=noi(q.xy*16.)*.55+noi(q.xy*47.+9.)*.25+.2*S(-2.,1.7,p.y),k=uD*1.12-.06,a=S(k+.03,k-.03,w);c+=vec3(1.,.25,.28)*S(.09,0.,abs(w-k))*1.2;al*=a;}
  return vec4(c*al+glow*(1.-al*.55)*S(0.,.4,uD),min(1.,al+ga));}
void main(){vec4 s=vec4(0);vec2 f=gl_FragCoord.xy+uO;
for(int i=0;i<AA;i++)for(int j=0;j<AA;j++)s+=bild(f+(vec2(float(i),float(j))+.5)/float(AA)-.5);gl_FragColor=s/float(AA*AA);}`;
  window.KOSMOFIGUR = function (cv, o) {
    o = o || {}; var g = null, e = { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: !!o.fest, failIfMajorPerformanceCaveat: !o.fest && !window.KOSMOTEST, powerPreference: 'low-power' };
    try { g = cv.getContext('webgl', e); } catch (x) { g = null; } if (!g) return null;
    function sh(t, s) { var h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); return h; }
    var P = g.createProgram(), U = {}, b; g.attachShader(P, sh(g.VERTEX_SHADER, V)); b = sh(g.FRAGMENT_SHADER, '#define AA ' + (o.aa || 1) + '\n#define SCHR ' + (o.fest ? 150 : 64) + '\n#define SCH ' + (o.fest ? 40 : 14) + '\n' + F); g.attachShader(P, b); g.linkProgram(P);
    if (!g.getProgramParameter(P, g.LINK_STATUS)) { if (window.KOSMOTEST || o.fest) console.log(g.getShaderInfoLog(b)); return null; }
    g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(P, 0, 'a'); b = g.getAttribLocation(P, 'a'); g.enableVertexAttribArray(b); g.vertexAttribPointer(b, 2, g.FLOAT, false, 0, 0);
    ['uR', 'uO', 'uB', 'uK', 'uT', 'uL', 'uF', 'uW', 'uM', 'uD', 'uZ', 'uY', 'uP', 'uQ'].forEach(function (n) { U[n] = g.getUniformLocation(P, n); });
    return { gl: g, male: function (s) { var R = s.R || [cv.width, cv.height], O = s.O || [0, 0]; g.viewport(0, 0, cv.width, cv.height); g.uniform2f(U.uR, R[0], R[1]); g.uniform2f(U.uO, O[0], O[1]); g.uniform2f(U.uB, s.blick[0], s.blick[1]); g.uniform3f(U.uK, s.kopf[0], s.kopf[1], s.kopf[2]); g.uniform1f(U.uT, s.t); g.uniform1f(U.uL, s.lid); g.uniform1f(U.uF, s.froh); g.uniform1f(U.uW, s.wink); g.uniform1f(U.uM, s.mund); g.uniform1f(U.uP, s.foto || 0); g.uniform1f(U.uQ, s.klick || 0); g.uniform1f(U.uD, s.da === undefined ? 1 : s.da); g.uniform1f(U.uZ, s.zoom || 2.05); g.uniform1f(U.uY, s.mitte === undefined ? -.1 : s.mitte); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); } };
  };
  window.KOSMOFIGUR.F = F;
}());
