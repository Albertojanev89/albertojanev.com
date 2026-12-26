// Panorama-Landschaft: Hoehenfeld spaltenweise abgetastet -> Farbe, Normale+Tiefe, Maske
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define W 4096
#define H 512
#define SS 3
#define A0 -34.0
#define A1 8.0
typedef double d;
static inline unsigned hs(int x,int y,int s){unsigned h=x*374761393u+y*668265263u+s*2147483647u*3u+s*1274126177u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static inline d rn(int x,int y,int s){return (hs(x,y,s)&0xffffff)/16777216.0;}
static d no(d x,d y,int s){int i=floor(x),j=floor(y);d f=x-i,g=y-j;f=f*f*f*(f*(f*6-15)+10);g=g*g*g*(g*(g*6-15)+10);d a=rn(i,j,s),b=rn(i+1,j,s),c=rn(i,j+1,s),e=rn(i+1,j+1,s);return a+(b-a)*f+(c-a)*g+(a-b-c+e)*f*g;}
static d fb(d x,d y,int o,int s){d a=.5,r=0,n=0;for(int i=0;i<o;i++){r+=a*no(x,y,s+i);n+=a;a*=.5;d t=x*1.62-y*1.17;y=x*1.17+y*1.62;x=t+3.1;}return r/n;}
static d ri(d x,d y,int o,int s){d a=.5,r=0,n=0,w=1;for(int i=0;i<o;i++){d v=1-fabs(2*no(x,y,s+i)-1);v*=v;r+=a*v*w;n+=a;w=fmin(1,v*1.6);a*=.5;d t=x*1.62-y*1.17;y=x*1.17+y*1.62;x=t+5.7;}return r/n;}
static d st(d a,d b,d x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
typedef struct{d z,g,tree,wet;}P; // Hoehe, Boden, Baumanteil
static P hoehe(d x,d y,d r,d dr){
  P p={-3,-3,0,0};d ux=x/r,uy=y/r;
  if(r<40){ // Ufer mit Felsen
    d r0=8.2+3.2*(fb(ux*1.6+9,uy*1.6+4,3,11)*2-1)*1.4+1.2*(no(ux*5,uy*5,14)-.5);
    d b=.62*(1-pow(r/r0,2.4))+.10*(fb(x*1.1,y*1.1,4,20)-.5);
    if(b<-3)b=-3; d top=b;
    for(int k=0;k<3;k++){d sc=k==0?1.55:k==1?.62:.24;int ci=floor(x/sc),cj=floor(y/sc);
      for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){int a=ci+i,c=cj+j;if(rn(a,c,31+k)>(k==0?.42:.6))continue;
        d px=(a+.2+.6*rn(a,c,41+k))*sc,py=(c+.2+.6*rn(a,c,51+k))*sc,R=sc*(.26+.3*rn(a,c,61+k)),th=rn(a,c,71+k)*6.28;
        d dx=x-px,dy=y-py,qx=dx*cos(th)+dy*sin(th),qy=(-dx*sin(th)+dy*cos(th))*(1.15+.6*rn(a,c,81+k));
        d wv=1+.42*(fb(x/R*.9+a,y/R*.9+c,3,90)-.5);d q=(qx*qx+qy*qy)/(R*R*wv);if(q<1){
          d pr=sqrt(px*px+py*py),gb=.62*(1-pow(pr/r0,2.4));if(gb<-.42||pr>11.2||(k==0&&pr<2.1))continue;
          d hh=gb+R*(.62+.35*rn(a,c,77+k))*pow(1-q*q,.55)-R*.12;hh+=R*.24*(ri(x/R*1.1+a,y/R*1.1+c,5,95)-.4)+R*.05*(ri(x/R*5,y/R*5,3,97)-.4);if(hh>top){top=hh;}}}}
    p.z=top;p.g=b;p.wet=1-st(.02,.16,top);if(r>14&&top<0)p.z=-3;return p;}
  d th=atan2(y,x);
  d R=1500+1300*(fb(ux*1.4+3,uy*1.4+8,3,101)*2-1)+260*(fb(ux*7,uy*7,4,103)*2-1);
  d hl=st(.62,.78,no(ux*2.6+20,uy*2.6+7,107));R-=hl*(R-430)*.86; if(R<300)R=300;
  d e=r-R;if(e<-60)return p;
  d g=-1+e*.03; if(e>0)g=.6+7*(1-exp(-e/60.))+ (e<4000?e:4000)*.026*(.25+1.3*fb(x/900,y/900,5,111));
  d cap=r*tan((1.25+1.0*fb(ux*3+1,uy*3+2,3,115))/57.3)+2; if(e>0&&g>cap*.6)g=cap*.6+(cap*.4)*(1-exp(-(g-cap*.6)/(cap*.4)));
  if(r>5200){d m=st(5200,9000,r);d rg=ri(x/6500+4,y/6500+1,9,121),big=fb(ux*2.2+5,uy*2.2,3,125);
    d am=r*tan((1.1+2.9*st(.3,.72,big))/57.3)*st(6000,17000,r)*(1-.5*st(22000,30000,r));d hm=am*(.12+1.05*rg);if(hm>g*(1-.3*m))g=g*(1-m)+fmax(hm,g*.7)*m;}
  p.g=g;p.z=g;
  if(e>3&&r<9000){d mk=fb(x/260,y/260,4,131)+.22*hl-.10*st(2500,8000,r);d den=st(.40,.50,mk);if(e<25)den=fmax(den,st(.3,.45,fb(x/60,y/60,3,133)));
    if(den>0){d sc=r<900?6.5:r<2500?8.5:13;int ci=floor(x/sc),cj=floor(y/sc);d best=g;
      for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){int a=ci+i,c=cj+j;if(rn(a,c,141)>den*.93)continue;d px=(a+.1+.8*rn(a,c,142))*sc,py=(c+.1+.8*rn(a,c,143))*sc;
        d th2=(9+20*rn(a,c,144)*rn(a,c,145)*1.6)*(.62+.75*fb(px/120,py/120,3,149)),br=th2*(.13+.05*rn(a,c,146));d dx=x-px,dy=y-py,q=sqrt(dx*dx+dy*dy)/br;if(q>=1)continue;
        d an=atan2(dy,dx);d t=1-q;d tier=(r<2600)?.09*sin(t*34+rn(a,c,147)*6)+.07*sin(an*7+t*20):0;d v=pow(t,.86)+tier*(1-t)*t*2.4;if(rn(a,c,148)>.72)v=pow(1-q*q,.55)*(.5+.2*no(x*.6,y*.6,151));
        d z=g+th2*v;if(z>best){best=z;p.tree=fmin(1,.25+.75*v);}}
      p.z=best;}}
  return p;}
static float *A,*B,*M;
int main(){int w=W*SS,h=H*SS;A=calloc((size_t)w*h*3,4);B=calloc((size_t)w*h*3,4);M=calloc((size_t)w*h,4);
 #pragma omp parallel for schedule(dynamic,16)
 for(int c=0;c<w;c++){d az=(c+.5)/w*2*M_PI,ux=sin(az),uy=cos(az),cam=2.25;int top=-1;d r=1.1,pr=r;
  while(r<32000){d dr=r*(r<40?.0011:.00095);if(r>13.5&&r<290){r=290;pr=r;}
   d x=ux*r,y=uy*r;P p=hoehe(x,y,r,dr);
   if(p.z>0||0){d zz=p.z-cam-(r*r)/(2*7.4e6);d al=atan2(zz,r)*57.29578;int row=(int)floor((al-A0)/(A1-A0)*h);if(row>=h)row=h-1;
    if(row>top){d ep=fmax(r*.0016,.012);P a=hoehe(x+ep,y,sqrt((x+ep)*(x+ep)+y*y),dr),b=hoehe(x,y+ep,sqrt(x*x+(y+ep)*(y+ep)),dr);
     d nx=-(a.z-p.z)/ep,ny=-(b.z-p.z)/ep;d lim=2.6;nx=fmax(-lim,fmin(lim,nx));ny=fmax(-lim,fmin(lim,ny));d l=sqrt(nx*nx+ny*ny+1);nx/=l;ny/=l;d nz=1/l;
     d C[3],n1=fb(x*(r<40?6:.05),y*(r<40?6:.05),4,200);
     if(r<40){d k=.55+1.0*(n1-.5)+.45*(ri(x*2.6,y*2.6,5,210)-.4)+.35*(fb(x*30,y*30,3,212)-.5);C[0]=.36*k;C[1]=.345*k;C[2]=.325*k;d mo=st(.62,.76,fb(x*1.7,y*1.7,4,215))*.7*st(.55,.9,nz)*st(.18,.4,p.z);C[0]+=mo*(.12-C[0]);C[1]+=mo*(.15-C[1]);C[2]+=mo*(.06-C[2]);d wt=.45+.55*(1-p.wet);d cav=st(-.03,.10,p.z-p.g);wt*=.45+.55*cav;for(int q=0;q<3;q++)C[q]*=wt;}
     else if(p.tree>0){d k=(.35+.65*p.tree)*(.75+.5*n1);C[0]=.062*k;C[1]=.088*k;C[2]=.045*k;}
     else{d gr=fb(x/70,y/70,4,220);C[0]=.15+.07*gr;C[1]=.17+.06*gr;C[2]=.075;d be=1-st(2,16,p.z);if(r<4000)for(int q=0;q<3;q++)C[q]+=be*(.27-C[q])*.7;
       d rk=st(6500,10000,r)*st(.35,.7,1-nz+.35*gr);C[0]+=rk*(.27-C[0]);C[1]+=rk*(.265-C[1]);C[2]+=rk*(.26-C[2]);
       d fo=st(5000,9000,r)*(1-st(280,620,p.z+160*(n1-.5)))*(1-rk*.6);C[0]+=fo*(.055-C[0]);C[1]+=fo*(.075-C[1]);C[2]+=fo*(.045-C[2]);
       d sn=st(760,1180,p.z+420*(n1-.5))*st(.30,.62,nz)*st(8000,11000,r);for(int q=0;q<3;q++)C[q]+=sn*((q==2?.86:.8)-C[q]);}
     d dep=log(r/1.0)/log(32000.);
     for(int j=top+1;j<=row;j++){size_t o=(size_t)(h-1-j)*w+c;A[o*3]=C[0];A[o*3+1]=C[1];A[o*3+2]=C[2];B[o*3]=nx;B[o*3+1]=ny;B[o*3+2]=dep;M[o]=1;}
     top=row;}}
   else if(p.z<=0&&r<290){ // Wasser verdeckt nichts, haelt aber die Zeile
     d al=atan2(-cam,r)*57.29578;int row=(int)floor((al-A0)/(A1-A0)*h);if(row>top)top=row;}
   else { d al=atan2(-cam-(r*r)/(2*7.4e6),r)*57.29578;int row=(int)floor((al-A0)/(A1-A0)*h);if(row>top)top=row;}
   pr=r;r+=dr;}}
 // verkleinern (Farbe/Normale nur ueber bedeckte Punkte mitteln)
 float *oa=calloc(W*H*3,4),*ob=calloc(W*H*3,4),*om=calloc(W*H,4);
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){d s=0;for(int j=0;j<SS;j++)for(int i=0;i<SS;i++){size_t o=(size_t)(y*SS+j)*w+x*SS+i;if(M[o]>0){s++;for(int q=0;q<3;q++){oa[(y*W+x)*3+q]+=A[o*3+q];ob[(y*W+x)*3+q]+=B[o*3+q];}}}
   if(s>0)for(int q=0;q<3;q++){oa[(y*W+x)*3+q]/=s;ob[(y*W+x)*3+q]/=s;}om[y*W+x]=s/(SS*SS);}
 FILE*f=fopen("land.bin","wb");fwrite(oa,4,W*H*3,f);fwrite(ob,4,W*H*3,f);fwrite(om,4,W*H,f);fclose(f);return 0;}
