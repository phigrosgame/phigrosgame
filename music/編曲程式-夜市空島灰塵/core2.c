#include <math.h>
#include <stdlib.h>
#define T 24
#define P 1024
static float tab[P+1][T]; static int ready=0;
static double i0(double x){double s=1,t=1;for(int k=1;k<30;k++){t*=(x/(2*k))*(x/(2*k));s+=t;}return s;}
static void mk(void){ if(ready)return; for(int p=0;p<=P;p++){double f=(double)p/P,sum=0;for(int i=0;i<T;i++){double x=i-(T/2-1)-f,w=i0(8.0*sqrt(fmax(0,1-(x/(T/2))*(x/(T/2)))))/i0(8.0),s=fabs(x)<1e-9?1:sin(M_PI*x*0.94)/(M_PI*x*0.94);tab[p][i]=(float)(s*w*0.94);sum+=tab[p][i];}for(int i=0;i<T;i++)tab[p][i]/=sum;} ready=1;}
// one note of one recording; bend = speed factors spread evenly over the whole note (slides, vibrato, trills); ls..le = part that may be gone over again, with a crossfade of xf
void voiceb(const float*s,long n,int ch,double pos,double ratio,float*L,float*R,long N,long at,long len,long att,long rel,float gl,float gr,float lpc,const float*env,long envn,const float*bend,long bendn,double ls,double le,double xf){
  mk(); float zl=0,zr=0,yl=0,yr=0; long tot=len+rel; double q=pos; int lp=le>ls+2*xf&&xf>0;
  for(long i=0;i<tot;i++){ long o=at+i; double bd=1; if(bend&&bendn>1){double u=(double)i/(tot>1?tot-1:1)*(bendn-1);long a=(long)u;if(a>=bendn-1){a=bendn-2;u=bendn-1;}bd=bend[a]+(bend[a+1]-bend[a])*(u-a);}
    if(lp&&q>=le)q-=le-ls; double q0=q; q+=ratio*bd; if(o<0)continue; if(o>=N)break;
    float l=0,r=0; int two=lp&&q0>le-xf; for(int w=0;w<=two;w++){ double x=w?q0-(le-ls):q0; long b=(long)x; float k_=1; if(two){double u=(q0-(le-xf))/xf;k_=(float)(w?sqrt(u):sqrt(1-u));} if(b+T/2+1>=n||b<0)continue; int p=(int)((x-b)*P); const float*c=tab[p]; float a=0,d=0; long st=b-(T/2-1);
      if(ch==2){for(int k=0;k<T;k++){long j=st+k;if(j<0)continue;a+=c[k]*s[j*2];d+=c[k]*s[j*2+1];}}else{for(int k=0;k<T;k++){long j=st+k;if(j<0)continue;a+=c[k]*s[j];}d=a;} l+=a*k_; r+=d*k_; }
    float g=1; if(i<att){double u=(double)i/att;g=(float)(u*u*(3-2*u));} if(i>=len){double u=(double)(i-len)/rel;g*=(float)((1-u)*(1-u)*(1-u*0.3));}
    if(!lp){double lf=(n-T/2-2-q0)/ratio; if(lf<900)g*=lf>0?(float)(lf/900):0;}
    if(env&&envn>1){double u=(double)i/(double)(len>1?len:1)*(envn-1);long a=(long)u;if(a>=envn-1){a=envn-2;u=envn-1;}g*=env[a]+(env[a+1]-env[a])*(float)(u-a);}
    if(lpc<1){zl+=lpc*(l-zl);yl+=lpc*(zl-yl);zr+=lpc*(r-zr);yr+=lpc*(zr-yr);l=yl;r=yr;}
    L[o]+=l*g*gl; R[o]+=r*g*gr; } }
// a synthesizer filter whose corner may move at every sample: mode 0 low, 1 band, 2 high
void svf(float*x,long n,const float*fc,double res,int mode){double a=0,b=0;double k=2-2*fmin(res,.98);for(long i=0;i<n;i++){double g=tan(M_PI*fmin(fc[i],19000)/44100),a1=1/(1+g*(g+k)),a2=g*a1,a3=g*a2,v3=x[i]-b,v1=a1*a+a2*v3,v2=b+a2*a+a3*v3;a=2*v1-a;b=2*v2-b;x[i]=(float)(mode==0?v2:mode==1?v1:x[i]-k*v1-v2);}}
// saw without the harsh fold-over; f = Hz at every sample
void saw(float*out,long n,const float*f,double ph,double mul,double gain){for(long i=0;i<n;i++){double dt=f[i]*mul/44100;ph+=dt;if(ph>=1)ph-=1;double v=2*ph-1;if(ph<dt){double t=ph/dt;v-=t+t-t*t-1;}else if(ph>1-dt){double t=(ph-1)/dt;v-=t*t+t+t+1;}out[i]+=(float)(v*gain);}}
void sqr(float*out,long n,const float*f,double ph,double mul,double pw,double gain){for(long i=0;i<n;i++){double dt=f[i]*mul/44100;ph+=dt;if(ph>=1)ph-=1;double v=ph<pw?1:-1;double p=ph;if(p<dt){double t=p/dt;v+=t+t-t*t-1;}else if(p>1-dt){double t=(p-1)/dt;v+=t*t+t+t+1;}p=ph-pw;if(p<0)p+=1;if(p<dt){double t=p/dt;v-=t+t-t*t-1;}else if(p>1-dt){double t=(p-1)/dt;v-=t*t+t+t+1;}out[i]+=(float)(v*gain);}}
