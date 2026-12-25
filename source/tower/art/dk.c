#include "core.h"
SI int mixh(int h){return ((h>>16&255)*3/5)<<16|((h>>8&255)*3/5)<<8|((h&255)*2/3);}
#include "hero.h"
#include "mon.h"
#include "item.h"
static V f_,s_;
static float map(V p){bd=1e9;V q=v(dot(p,s_),dot(p,f_),p.z);if(KIND==0)hero(q);else if(KIND==1)mon(q);else item(p);return bd;}
/* dk kind id ev lg at fx W H scale yaw el */
static int FL=1;
int main(int c,char**a){if(getenv("FL"))FL=atoi(getenv("FL"));KIND=atoi(a[1]);ID=atoi(a[2]);EV=atoi(a[3]);LG=atof(a[4]);AT=atoi(a[5]);FX=atof(a[6]);int W=atoi(a[7]),H=atoi(a[8]);float S=atof(a[9]),yaw=atof(a[10])*.0174533f,el=atof(a[11])*.0174533f;int ax=atoi(a[12]),ay=atoi(a[13]);px=1/S;
 f_=v(cosf(yaw),-sinf(yaw),0);s_=v(-sinf(yaw),-cosf(yaw),0);V R=v(1,0,0),D=v(0,cosf(el),-sinf(el)),U=v(0,sinf(el),cosf(el));
 V Lk=nrm(v(-.45f,-.75f,1.f)),Lr=nrm(v(.75f,.62f,.55f));int n=W*H;const int Q=3;
 float*O=calloc(n*5,4),*Z=malloc(n*4);
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){V sum=v(0,0,0);float al=0,em=0,zz=1e9;for(int j=0;j<Q;j++)for(int i=0;i<Q;i++){float sx=(x+(i+.5f)/Q-ax)*px,sy=(ay-(y+(j+.5f)/Q))*px;V o=add(mul(R,sx),mul(U,sy));o=sub(o,mul(D,6));float t=0;int hit=0;V p=o;for(int k=0;k<130&&t<12;k++){p=add(o,mul(D,t));float d=map(p);if(d<.0015f){hit=1;break;}t+=mx(d*.8f,.0012f);}if(!hit)continue;int cc=bc,m=bm;zz=mn(zz,t);
   float e=.006f;V nn=nrm(v(map(add(p,v(e,0,0)))-map(sub(p,v(e,0,0))),map(add(p,v(0,e,0)))-map(sub(p,v(0,e,0))),map(add(p,v(0,0,e)))-map(sub(p,v(0,0,e)))));V A=rgb(cc);
   float ao=0;for(int k=1;k<5;k++){float h=.05f*k;ao+=(h-map(add(p,mul(nn,h))))/(1<<k)*2.4f;}ao=cl(1-ao*2.f,.25f,1);
   float sh=1;if(m!=EMI){V q=add(p,mul(nn,.02f));float tt=.03f;for(int k=0;k<34&&tt<2.2f;k++){float d=map(add(q,mul(Lk,tt)));if(d<.002f){sh=.15f;break;}sh=mn(sh,.15f+8*d/tt);tt+=mx(d,.02f);}}
   float df=dot(nn,Lk);float hot=mx(-dot(nn,D),0);(void)Lr;V c3;
   if(m==EMI){c3=hot>.86f?mixv(A,v(1,1,1),FL>1?.35f:.5f):A;em+=1;}
   else{float li=df*.5f+.5f;if(sh<.4f)li=mn(li,.55f);li-=(1-ao)*.22f;float t1=FL>1?.5f:.56f,t2=FL>1?2.f:.86f;
    V dk=had(A,v(.56f,.46f,.70f)),lt=add(mul(A,1.10f),v(.07f,.055f,.02f));c3=li<t1?dk:li<t2?A:lt;if(FL==1&&li<.3f)c3=mul(dk,.78f);
    if(m==MET&&FL==1){V hv=nrm(sub(Lk,D));if(dot(nn,hv)>.965f&&sh>.4f)c3=mixv(A,v(1,1,1),.62f);}}
   sum=add(sum,c3);al+=1;}
  int k=y*W+x;Z[k]=zz;if(al>0){O[k*5]=sum.x/al;O[k*5+1]=sum.y/al;O[k*5+2]=sum.z/al;}O[k*5+3]=al/(Q*Q);O[k*5+4]=al>0?em/al:0;}
 fwrite(O,4,n*5,stdout);fwrite(Z,4,n,stdout);return 0;}
