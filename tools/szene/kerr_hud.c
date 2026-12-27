/* Schwarzes Loch für den Hintergrund von /astro/: Lichtwege nach Schwarzschild (M = 1), Scheibe 5.2 bis 30 M, Cyan nach Gold.
   gcc -O3 -march=native -ffast-math -fopenmp kerr_hud.c -lm -o k && ./k 2000 1150 > loch.ppm */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
typedef struct{float x,y,z;}V;
static V v(float a,float b,float c){V r={a,b,c};return r;}
static V ad(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static V mu(V a,float s){return v(a.x*s,a.y*s,a.z*s);}
static float dt(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static V cr(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static float hs(int x,int y){unsigned n=x*374761393u+y*668265263u;n=(n^(n>>13))*1274126177u;return((n^(n>>16))&0xffff)/65535.f;}
static float ns(float x,float y,int py){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);int j1=((j%py)+py)%py,j2=(j1+1)%py;return (hs(i,j1)*(1-a)+hs(i+1,j1)*a)*(1-b)+(hs(i,j2)*(1-a)+hs(i+1,j2)*a)*b;}
static float cl(float x){return x<0?0:x>1?1:x;}
static float ss(float a,float b,float x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}
int main(int c,char**g){int W=atoi(g[1]),H=atoi(g[2]);unsigned char*o=malloc(W*H*3);
 float inc=84.5*M_PI/180,D=40;V cam=v(0,-D*sinf(inc),D*cosf(inc));V f=mu(cam,-1/D),r=v(1,0,0),u=cr(r,f);u=mu(u,1);float roll=-0.33,ca=cosf(roll),sa=sinf(roll);
 #pragma omp parallel for schedule(dynamic,8)
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){float R=0,G=0,B=0;for(int s=0;s<4;s++){
  float px=(x+.25f+.5f*(s&1)-W*.5f)/W,py=(H*.36f-(y+.25f+.5f*(s>>1)))/W;float a=px*ca-py*sa,b=px*sa+py*ca;
  V d=ad(f,ad(mu(r,a*1.18f),mu(u,b*1.18f)));d=mu(d,1/sqrtf(dt(d,d)));V p=cam;V hh=cr(p,d);float h2=dt(hh,hh),T=1,cr_=0,cg=0,cb=0,mn=99;
  for(int i=0;i<900&&T>.02f;i++){float r2=dt(p,p),rr=sqrtf(r2);if(rr<mn)mn=rr;if(rr<2.02f){T=0;break;}if(rr>60&&dt(p,d)>0)break;float st=.035f*rr;if(rr<5)st=.02f*rr;
   V ac=mu(p,-3*h2/(r2*r2*rr));V m=ad(p,mu(d,st*.5f));V dm=ad(d,mu(ac,st*.5f));float q2=dt(m,m);V am=mu(m,-3*h2/(q2*q2*sqrtf(q2)));V n=ad(p,mu(dm,st));V dn=ad(d,mu(am,st));
   if(p.z*n.z<0){float k=p.z/(p.z-n.z);V q=ad(p,mu(ad(n,mu(p,-1)),k));float rd=sqrtf(dt(q,q));if(rd>4.6f&&rd<34){float ph=atan2f(q.y,q.x)/(2*M_PI)+.5f;float sp=ph+.9f*logf(rd);sp-=floorf(sp);
     float n1=ns(rd*1.7f,sp*7,7),n2=ns(rd*4.6f+9,sp*16,16),n3=ns(rd*11+40,sp*30,30);float t=.5f*n1+.32f*n2+.18f*n3;float fall=ss(4.6f,6.4f,rd)*powf(6.2f/rd,1.55f)*(1-ss(19,34,rd));
     float al=cl(fall*2.1f*ss(.22f,.72f,t)+.10f*fall);float be=sqrtf(1/rd);V tv=mu(v(-q.y,q.x,0),1/rd);float dop=1/(1-be*dt(tv,mu(d,-1/sqrtf(dt(d,d)))));dop=dop*dop*sqrtf(dop);
     float e=fall*(.35f+1.75f*t*t)*2.5f*(.55f+.45f*dop);float w=ss(-9,15,q.x+1.5f);float hot=ss(10,5,rd);
     float c1[3]={.05f+.42f*hot,.62f+.24f*hot,1.f},c2[3]={1.f,.60f+.18f*hot,.14f+.34f*hot},mid[3]={.50f,.62f,.92f};float col[3];for(int z=0;z<3;z++){col[z]=w<.5f?c1[z]*(1-2*w)+mid[z]*2*w:mid[z]*(2-2*w)+c2[z]*(2*w-1);}
     cr_+=T*e*col[0];cg+=T*e*col[1];cb+=T*e*col[2];T*=1-al*.85f;}}
   p=n;d=dn;}
  if(T>.02f){d=mu(d,1/sqrtf(dt(d,d)));float lo=atan2f(d.y,d.x)*240,la=asinf(d.z)*240;for(int z=0;z<2;z++){float k=z?1.f:2.3f;int i=floorf(lo*k),j=floorf(la*k);float q=hs(i+z*977,j+311);if(q>.985f){float dx=lo*k-i-.5f,dy=la*k-j-.5f;float e=expf(-(dx*dx+dy*dy)*(z?26:16))*(q-.985f)*66*(z?1.3f:.6f)*T;float m=hs(j,i);cr_+=e*(.75f+.25f*m);cg+=e*.88f;cb+=e*(1.05f-.25f*m);}}
   float glow=expf(-powf(fabsf(mn-3)/1.1f,1))*.10f;cr_+=glow*.5f;cg+=glow*.8f;cb+=glow;}
  R+=cr_;G+=cg;B+=cb;}
  R/=4;G/=4;B/=4;float bx=.020f,by=.030f,bz=.055f;R=1-expf(-.42f*R);G=1-expf(-.42f*G);B=1-expf(-.42f*B);unsigned char*q=o+3*(y*W+x);float dd=(hs(x,y+7)-.5f)/255;
  q[0]=255*powf(cl(R+bx*.12f+dd),.4545f)*.98f;q[1]=255*powf(cl(G+by*.12f+dd),.4545f)*.98f;q[2]=255*powf(cl(B+bz*.14f+dd),.4545f);}
 printf("P6 %d %d 255\n",W,H);fwrite(o,1,W*H*3,stdout);}
