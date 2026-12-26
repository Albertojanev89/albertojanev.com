// Schwarzes Loch (Schwarzschild), Lichtbahnen integriert, duenne Scheibe, Hintergrund = Albertos Milchstrassenkarte
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
typedef double d;typedef struct{d x,y,z;}V;
static V ad(V a,V b){return(V){a.x+b.x,a.y+b.y,a.z+b.z};}static V mu(V a,d s){return(V){a.x*s,a.y*s,a.z*s};}static d dt(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static V cr(V a,V b){return(V){a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}static V nm(V a){return mu(a,1/sqrt(dt(a,a)));}
static unsigned hs(int x,int y,int s){unsigned h=x*374761393u+y*668265263u+s*1274126177u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}static d rn(int x,int y,int s){return(hs(x,y,s)&0xffffff)/16777216.;}
static d no(d x,d y,int s,int per){int i=floor(x),j=floor(y);d f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);int j0=((j%per)+per)%per,j1=(j0+1)%per;d a=rn(i,j0,s),b=rn(i+1,j0,s),c=rn(i,j1,s),e=rn(i+1,j1,s);return a+(b-a)*f+(c-a)*g+(a-b-c+e)*f*g;}
static unsigned char*bg;static int bw=2048,bh=1024;
static d st(d a,d b,d x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
int main(int c,char**v){int W=atoi(v[1]),H=atoi(v[2]);d fov=atof(v[3]),cx=atof(v[4]),cy=atof(v[5]);FILE*f=fopen("bg.bin","rb");bg=malloc(bw*bh*3);if(fread(bg,1,bw*bh*3,f)<1)return 1;fclose(f);
 float*o=malloc((size_t)W*H*12);d D=30,inc=6.2/57.3,roll=-.10;V cam={0,-D*cos(inc),D*sin(inc)},fw=nm(mu(cam,-1)),rt=nm(cr(fw,(V){sin(roll),0,cos(roll)})),up=cr(rt,fw);
 #pragma omp parallel for schedule(dynamic,4)
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){d A[3]={0,0,0};for(int s=0;s<4;s++){d px=((x+.25+.5*(s&1))/W-.5-cx)*2*tan(fov/114.6),py=-((y+.25+.5*(s>>1))/H-.5-cy)*2*tan(fov/114.6)*H/W;
  V p=cam,q=nm(ad(fw,ad(mu(rt,px),mu(up,py))));V h=cr(p,q);d h2=dt(h,h),T=1,C[3]={0,0,0};int in=0;
  for(int i=0;i<900;i++){d r2=dt(p,p),r=sqrt(r2);if(r<1.0){in=1;break;}if(r>42&&dt(p,q)>0)break;d ds=.035*r;if(r<4)ds=.02*r;if(fabs(p.z)<ds*1.2&&r<15)ds=fmax(.012*r*.5,ds*.4);
   V a=mu(p,-1.5*h2/(r2*r2*r)),q2=ad(q,mu(a,ds)),p2=ad(p,mu(ad(q,q2),.5*ds));
   if(p.z*p2.z<0){d t=p.z/(p.z-p2.z);V k=ad(p,mu(ad(p2,mu(p,-1)),t));d R=sqrt(k.x*k.x+k.y*k.y);if(R>3.0&&R<14.5){d an=atan2(k.y,k.x)/6.2831853+.5;d sp=R*1.0;
      d n=.42*no(R*2.1,an*24+R*.9,1,24)+.28*no(R*5.2,an*48+R*1.7,2,48)+.2*no(R*12,an*60+R*2.5,3,60)+.14*no(R*27,an*96+R*4,4,96);
      d den=st(3.0,3.45,R)*(1-st(7.5,14.5,R))*(.18+1.35*pow(n,1.7));d be=sqrt(.5/(R-1));V vt={-k.y/R,k.x/R,0};d g=sqrt(1-1.5/R)/(1+be*.55*dt(vt,q)/sqrt(dt(q,q)));
      d te=pow(3.5/R,.75)*g;d br=4.6*pow(3.3/R,2.0)*pow(g,2.2);d cr_=1,cg=.30+.42*te,cb=.02+.52*te*te;if(cb<.03)cb=.03;if(cg>.86)cg=.86;if(cb>.68)cb=.68;d al=fmin(1,den*1.25);
      C[0]+=T*al*br*cr_;C[1]+=T*al*br*cg;C[2]+=T*al*br*cb;T*=1-al*.93;(void)sp;}}
   p=p2;q=q2;}
  if(!in){V e=nm(q);d b=asin(fmax(-1,fmin(1,e.z*.93+e.x*.30))),l=atan2(e.x*.95-e.z*.3,e.y);d gl=22-l*57.3,gb=b*57.3;d u=(150-gl)/174*bw,w=(36-gb)/72*bh;if(u>1&&u<bw-2&&w>1&&w<bh-2){int i=u,j=w;d fx=u-i,fy=w-j;for(int q_=0;q_<3;q_++){d z=(bg[(j*bw+i)*3+q_]*(1-fx)+bg[(j*bw+i+1)*3+q_]*fx)*(1-fy)+(bg[((j+1)*bw+i)*3+q_]*(1-fx)+bg[((j+1)*bw+i+1)*3+q_]*fx)*fy;z/=255;C[q_]+=T*z*z*z*.34;}}}
  for(int k=0;k<3;k++)A[k]+=C[k]*.25;}for(int k=0;k<3;k++)o[((size_t)y*W+x)*3+k]=A[k];}
 f=fopen(v[6],"wb");fwrite(o,4,(size_t)W*H*3,f);fclose(f);}
