#include <math.h>
#include <stdlib.h>
#include <string.h>
// one note of one recording, pitched, shaped and added to a stereo track
#define T 24
#define P 1024
static float tab[P+1][T]; static int ready=0;
static double i0(double x){double s=1,t=1;for(int k=1;k<30;k++){t*=(x/(2*k))*(x/(2*k));s+=t;}return s;}
static void mk(void){ if(ready)return; for(int p=0;p<=P;p++){double f=(double)p/P,sum=0;for(int i=0;i<T;i++){double x=i-(T/2-1)-f,w=i0(8.0*sqrt(fmax(0,1-(x/(T/2))*(x/(T/2)))))/i0(8.0),s=fabs(x)<1e-9?1:sin(M_PI*x*0.94)/(M_PI*x*0.94);tab[p][i]=(float)(s*w*0.94);sum+=tab[p][i];}for(int i=0;i<T;i++)tab[p][i]/=sum;} ready=1;}
void voice(const float*s,long n,int ch,double pos,double ratio,float*L,float*R,long N,long at,long len,long att,long rel,float gl,float gr,float lpc,const float*env,long envn){
  mk(); float zl=0,zr=0,yl=0,yr=0; long tot=len+rel; for(long i=0;i<tot;i++){ long o=at+i; double q=pos+i*ratio; long b=(long)q; if(b+T/2+1>=n)break; if(o<0)continue; if(o>=N)break;
    int p=(int)((q-b)*P); const float*c=tab[p]; float l=0,r=0; long st=b-(T/2-1); if(ch==2){for(int k=0;k<T;k++){long j=st+k;if(j<0)continue;l+=c[k]*s[j*2];r+=c[k]*s[j*2+1];}}else{for(int k=0;k<T;k++){long j=st+k;if(j<0)continue;l+=c[k]*s[j];}r=l;}
    float g=1; if(i<att){double u=(double)i/att;g=(float)(u*u*(3-2*u));} if(i>=len){double u=(double)(i-len)/rel;g*=(float)((1-u)*(1-u)*(1-u*0.3));} long left=n-T/2-2-b; double lf=left/ratio; if(lf<900)g*=(float)(lf/900);
    if(env&&envn>0){double u=(double)i/(double)(len>1?len:1)*(envn-1);long a=(long)u;if(a>=envn-1){a=envn-2;u=envn-1;}g*=env[a]+(env[a+1]-env[a])*(float)(u-a);}
    if(lpc<1){zl+=lpc*(l-zl);yl+=lpc*(zl-yl);zr+=lpc*(r-zr);yr+=lpc*(zr-yr);l=yl;r=yr;}
    L[o]+=l*g*gl; R[o]+=r*g*gr; } }
// second-order filter in place
void biq(float*x,long n,double b0,double b1,double b2,double a1,double a2){double z1=0,z2=0;for(long i=0;i<n;i++){double v=x[i],y=b0*v+z1;z1=b1*v-a1*y+z2;z2=b2*v-a2*y;x[i]=(float)y;}}
// gentle bus compressor, both sides together; returns the most it pulled down (dB)
double comp(float*L,float*R,long n,double thr,double ratio,double att,double rel,double knee,double make){double e=0,mx=0;double ca=exp(-1/(44100*att)),cr=exp(-1/(44100*rel));for(long i=0;i<n;i++){double p=fmax(fabs(L[i]),fabs(R[i])),d=20*log10(p+1e-9)-thr,g=0;if(d>knee/2)g=d*(1-1/ratio);else if(d>-knee/2)g=(1-1/ratio)*(d+knee/2)*(d+knee/2)/(2*knee);e=g>e?ca*e+(1-ca)*g:cr*e+(1-cr)*g;if(e>mx)mx=e;double k=pow(10,(make-e)/20);L[i]*=k;R[i]*=k;}return mx;}
// brick wall with look-ahead
void limit(float*L,float*R,long n,double ceil_){int la=220;double*g=malloc(sizeof(double)*(n+la));for(long i=0;i<n+la;i++)g[i]=1;for(long i=0;i<n;i++){double p=fmax(fabs(L[i]),fabs(R[i]));if(p>ceil_){double t=ceil_/p;for(int k=0;k<=la;k++){long j=i-k;if(j<0)break;double u=1-(1-t)*(1-(double)k/la);if(u<g[j])g[j]=u;}}}double e=1;for(long i=0;i<n;i++){e=g[i]<e?g[i]:e+(1-e)*0.00025;if(e>g[i])e=g[i];L[i]*=e;R[i]*=e;}free(g);}
