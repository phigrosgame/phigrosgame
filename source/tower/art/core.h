#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;
#define F static inline float
#define SI static inline
SI V v(float x,float y,float z){V a={x,y,z};return a;}
SI V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} SI V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
SI V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);} SI V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} F len(V a){return sqrtf(dot(a,a));} SI V nrm(V a){return mul(a,1/(len(a)+1e-9f));}
SI V crs(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
F mx(float a,float b){return a>b?a:b;} F mn(float a,float b){return a<b?a:b;} F cl(float x,float a,float b){return mn(mx(x,a),b);}
F ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
F h2(int x,int y){unsigned n=x*374761393u+y*668265263u;n=(n^(n>>13))*1274126177u;return ((n^(n>>16))&0xffff)/65535.f;}
F ns(float x,float y){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return (h2(i,j)*(1-a)+h2(i+1,j)*a)*(1-b)+(h2(i,j+1)*(1-a)+h2(i+1,j+1)*a)*b;}
F fbm(float x,float y){return .5f*ns(x,y)+.3f*ns(x*2.1f+7,y*2.1f)+.2f*ns(x*4.3f,y*4.3f+3);}
F ell(V p,V c,V r){p=sub(p,c);V a=v(p.x/r.x,p.y/r.y,p.z/r.z);float k=len(a);V b=v(a.x/r.x,a.y/r.y,a.z/r.z);return k<1e-4f?-r.x:k*(k-1)/len(b);}
F box(V p,V c,V b,float r){p=sub(p,c);V q=v(fabsf(p.x)-b.x+r,fabsf(p.y)-b.y+r,fabsf(p.z)-b.z+r);return len(v(mx(q.x,0),mx(q.y,0),mx(q.z,0)))+mn(mx(q.x,mx(q.y,q.z)),0)-r;}
F cap(V p,V a,V b,float r0,float r1){V pa=sub(p,a),ba=sub(b,a);float h=cl(dot(pa,ba)/dot(ba,ba),0,1);return len(sub(pa,mul(ba,h)))-(r0+(r1-r0)*h);}
F tor(V p,V c,float R,float r){p=sub(p,c);float a=sqrtf(p.x*p.x+p.y*p.y)-R;return sqrtf(a*a+p.z*p.z)-r;}
F smin(float a,float b,float k){float h=mx(k-fabsf(a-b),0)/k;return mn(a,b)-h*h*k*.25f;}
/* flat blade: from a to b, half width w0->w1 along axis u, thickness t */
F blade(V p,V a,V b,V u,float w0,float w1,float t){V d=sub(b,a);float L=len(d);d=mul(d,1/L);V q=sub(p,a);float z=dot(q,d);u=nrm(sub(u,mul(d,dot(u,d))));V w=crs(d,u);float x=dot(q,u),y=dot(q,w);float h=cl(z/L,0,1);float ww=w0+(w1-w0)*h;if(h>.86f)ww*=(1-h)/.14f;return mx(mx(fabsf(x)-ww,fabsf(y)-t*(1-.6f*fabsf(x)/(ww+.001f))),mx(-z,z-L))*.8f;}
enum{MAT,MET,CLO,EMI,SKN};
static int ID=0,EV=0,AT=0,KIND=0;static float LG=0,FX=0,px=.03f;
static float bd;static int bc,bm;static V bq;static float bo;
SI void P(float d,int c,int m){if(d<bd){bd=d;bc=c;bm=m;}}
SI V rgb(int h){return v((h>>16&255)/255.f,(h>>8&255)/255.f,(h&255)/255.f);}
SI V mixv(V a,V b,float t){return add(mul(a,1-t),mul(b,t));}
