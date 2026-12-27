/* Milchstraße von oben (vom galaktischen Nordpol), eigene Berechnung, kein Foto.
   Vier Arme als logarithmische Spiralen (Steigung 12,5 Grad), Radien an der Sonnenlinie 4,9 / 6,9 / 9,8 / 13,9 kpc, Balken 4,5 kpc unter 27 Grad, Sonne bei (0, -8,2) kpc im Orion-Arm.
   gcc -O3 -march=native -ffast-math galaxie.c -lm -o g && ./g  -> licht.ppm (Wurzel der Helligkeit), staub.pgm */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#define N 2048
#define E 17.f
#define PI 3.14159265f
static float L[N*N*3], D[N*N]; static unsigned sd=20261227u;
static float rnd(){sd^=sd<<13;sd^=sd>>17;sd^=sd<<5;return (sd>>8)/16777216.f;}
static float gs(){return sqrtf(-2*logf(rnd()+1e-7f))*cosf(2*PI*rnd());}
static float h(int x,int y){unsigned n=x*374761393u+y*668265263u;n=(n^(n>>13))*1274126177u;return ((n^(n>>16))&0xffffff)/16777215.f;}
static float ns(float x,float y){int i=floorf(x),j=floorf(y);x-=i;y-=j;x=x*x*(3-2*x);y=y*y*(3-2*y);float a=h(i,j),b=h(i+1,j),c=h(i,j+1),d=h(i+1,j+1);return a+(b-a)*x+(c-a)*y+(a-b-c+d)*x*y;}
static float fb(float x,float y,int o){float s=0,a=.5f;while(o--){s+=a*ns(x,y);float t=1.6f*x+1.2f*y+7.3f;y=-1.2f*x+1.6f*y+3.1f;x=t;a*=.5f;}return s;}
static float rg(float x,float y,int o){float s=0,a=.55f;while(o--){float n=1-fabsf(2*ns(x,y)-1);s+=a*n*n;float t=1.6f*x+1.2f*y+7.3f;y=-1.2f*x+1.6f*y+3.1f;x=t;a*=.5f;}return s;}
static float ss(float a,float b,float x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
static const float T=.2217f, ST[4]={1.f,.62f,1.05f,.7f};
/* Abstand vom nächsten Arm in kpc (positiv = außen) und dessen Stärke */
static float arm(float x,float y,float*st){float R=hypotf(x,y)+1e-4f,b=atan2f(-x,-y),p=(logf(R/4.9f)+b*T)/(T*PI/2),n=roundf(p);int k=((int)n%4+4)%4;*st=ST[k];return (p-n)*T*PI/2*R*.976f;}
static float sporn(float x,float y){float R=hypotf(x,y)+1e-4f,b=atan2f(-x,-y),d=(logf(R/8.35f)+b*.2f)*R;return expf(-d*d/.05f)*ss(-.75f,-.2f,b)*ss(1.25f,.6f,b);}
static void fleck(float x,float y,float r,float f,float a,float b,float c){float X=(x/E+1)*.5f*N,Y=(1-y/E)*.5f*N;int q=ceilf(r*3),i,j;for(j=Y-q;j<=Y+q;j++)for(i=X-q;i<=X+q;i++){if(i<0||j<0||i>=N||j>=N)continue;float d=(i-X)*(i-X)+(j-Y)*(j-Y),g=f*expf(-d/(r*r));float*p=L+(j*N+i)*3;p[0]+=g*a;p[1]+=g*b;p[2]+=g*c;}}
int main(){int i,j,k;
 for(j=0;j<N;j++)for(i=0;i<N;i++){float x=((i+.5f)/N*2-1)*E,y=(1-(j+.5f)/N*2)*E,R=hypotf(x,y)+1e-4f,b=atan2f(-x,-y);
  float w1=fb(x*.55f+20,y*.55f,5)-.5f,w2=fb(x*.55f,y*.55f+40,5)-.5f,X=x+w1*1.5f,Y=y+w2*1.5f,st,d=arm(X,Y,&st),wi=.34f+.022f*R;
  float auf=ss(2.3f,5.f,R)*ss(16.2f,9.5f,R),a=expf(-d*d/(wi*wi))*st*auf+sporn(X,Y)*.5f;
  /* Fasern: Rauschen in Spiralkoordinaten, durch die Drehung in die Länge gezogen */
  float lr=logf(R),fa=0,fe=0,nw=.5f*ss(2.3f,PI,fabsf(b));for(int m=0;m<2;m++){float B=m?b-(b>0?2*PI:-2*PI):b,g=m?nw:1-nw;if(g<=0)continue;float u=lr*9+B*9*.36f,v=B-lr*.36f,cu=cosf(v),su=sinf(v);
   fa+=g*rg(u*1.5f+cu*2.2f+w1*4,su*2.2f+u*.3f+w2*4+9,5);fe+=g*rg(u*3.0f+cu*4+w1*9,su*4-u*.5f+w2*9+31,5);}
  float kl=fb(x*1.5f+5,y*1.5f+9,6),kf=fb(x*4.5f,y*4.5f+70,5);
  float old=1.5f*expf(-R/2.25f)*ss(17,12,R)+.02f*ss(16.5f,9,R),jung=a*(.2f+3.1f*powf(kl,2.1f))*(.35f+1.3f*fa)*expf(-(R-4)/7.2f);
  float zw=auf*.055f*fa*(.4f+1.4f*kl)*expf(-(R-4)/6.f);                      /* schwache Fasern zwischen den Armen */
  float ca=cosf(27*PI/180),sa=sinf(27*PI/180),bx=-x*sa-y*ca,by=x*ca-y*sa,q=powf(powf(fabsf(bx)/4.3f,2.6f)+powf(fabsf(by)/1.25f,2.6f),1/2.6f);
  float bar=.85f*ss(1.08f,.1f,q)*(.8f+.3f*kl);
  float*p=L+(j*N+i)*3;float ju=.62f*jung+zw;
  p[0]+=old*1.f+bar*1.f+ju*.60f+a*.07f*expf(-R/6);p[1]+=old*.80f+bar*.77f+ju*.74f+a*.055f*expf(-R/6);p[2]+=old*.57f+bar*.50f+ju*1.05f+a*.045f*expf(-R/6);
  /* Staub: Innenkante der Arme, Fasern, zwei Bahnen am Balken */
  float di=d+.30f+.012f*R,sl=expf(-di*di/(.05f+.004f*R))*st*auf*ss(15.5f,8,R);
  float t=sl*(.35f+2.1f*powf(fa,1.5f))*(.5f+1.5f*kf)+auf*ss(15,6,R)*.9f*powf(fe,2.6f)*(.25f+1.5f*a+.6f*kl);
  float bs=by*(bx>0?1:-1)-.30f-.085f*fabsf(bx)*fabsf(bx)*.55f+.55f*w1;t+=.55f*expf(-bs*bs/.05f)*ss(4.6f,3.4f,fabsf(bx))*ss(.2f,1.0f,fabsf(bx))*(.2f+1.5f*kf);
  D[j*N+i]=t*1.25f;}
 /* Sternhaufen und junge Sterne */
 for(k=0;k<420000;k++){float R=2.5f+14*powf(rnd(),.8f),b=2*PI*rnd(),x=-R*sinf(b),y=-R*cosf(b),st;float w1=fb(x*.55f+20,y*.55f,5)-.5f,w2=fb(x*.55f,y*.55f+40,5)-.5f,d=arm(x+w1*1.5f,y+w2*1.5f,&st),wi=.3f+.02f*R,a=expf(-d*d/(wi*wi))*st*ss(3,4.6f,R)*ss(16.4f,10,R)+.5f*sporn(x+w1*1.5f,y+w2*1.5f);
  float kl=fb(x*1.5f+5,y*1.5f+9,6);if(rnd()>a*powf(kl*1.75f,3)*1.3f+.018f)continue;float f=.05f*powf(rnd()+.003f,-.62f);if(f>1.4f)f=1.4f;float c=rnd();fleck(x,y,.62f+.32f*f,f*.8f,c<.75f?.68f:1,c<.75f?.82f:.86f,c<.75f?1.15f:.7f);
  if(rnd()<.012f){int m=5+rnd()*26;float r=.05f+.09f*rnd();while(m--)fleck(x+gs()*r,y+gs()*r,.65f,.1f+.4f*rnd()*rnd(),.7f,.86f,1.2f);}}
 /* rote Wasserstoffnebel an der Innenkante */
 for(k=0;k<26000;k++){float R=3.2f+12*powf(rnd(),.85f),b=2*PI*rnd(),x=-R*sinf(b),y=-R*cosf(b),st;float w1=fb(x*.55f+20,y*.55f,5)-.5f,w2=fb(x*.55f,y*.55f+40,5)-.5f,d=arm(x+w1*1.5f,y+w2*1.5f,&st)+.12f,a=expf(-d*d/.05f)*st*ss(3,4.5f,R)*ss(15,9,R);
  float kl=fb(x*1.5f+5,y*1.5f+9,6);if(rnd()>a*powf(kl*1.7f,3)*1.1f)continue;float r=1.2f+3.4f*powf(rnd(),4),f=.16f+.4f*rnd();int m=3+rnd()*4;while(m--)fleck(x+gs()*r/100,y+gs()*r/100,r*(.4f+.6f*rnd()),f*.7f,1.f,.22f,.36f);}
 FILE*o=fopen("licht.ppm","wb");fprintf(o,"P6\n%d %d\n255\n",N,N);for(i=0;i<N*N*3;i++){float v=L[i];v=1-expf(-v*1.15f);v=sqrtf(v)*255;v+=rnd()-.5f;fputc(v<0?0:v>255?255:(int)(v+.5f),o);}fclose(o);
 o=fopen("staub.pgm","wb");fprintf(o,"P5\n%d %d\n255\n",N,N);for(i=0;i<N*N;i++){float v=1-expf(-D[i]*.8f);v=v*255;fputc(v>255?255:(int)v,o);}fclose(o);return 0;}
