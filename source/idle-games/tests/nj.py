# python3 nj.py [WxHxDPR] "stalls:level:big:width:district:life:time[:x:z]" ...
import sys
from playwright.sync_api import sync_playwright
from shot import open_page
JS="""([n,l,b,z,at,life,tm,ax,az])=>{const K=__k,S=__sc,e=K.eco;K.nolow=1;if(!K.tk){K.tk=1;e.tick=function(d){this.time+=d}}e.life=life||0;for(let i=0;i<36;i++){const o=i<n;const v=o?Math.max(1,Math.round(l*(1-i*.012))):0;e.st[i]={d:[v,o?Math.max(0,v-6):0,o?Math.max(0,v-14):0,o?Math.max(0,v-24):0],k:o?[Math.min(10,v/6|0),Math.min(4,v/12|0),Math.min(5,v/11|0),Math.min(6,v/9|0)]:[0,0,0,0]}}
for(let d=0;d<6;d++){e.land[d]=n>d*6||d===0;e.big[d]=e.land[d]&&n>=d*6+4?b:0}const T=Fair.TOWN;T.forEach((t,i)=>{e.town[t[0]]=n>i*4+3?Math.min(t[3],b*1.5|0):0});e.dirty=true;e.money=e.rate*200+30;e.total=e.rate*2000+10;e.time=tm||60;K.tips={};for(const t of K.G.tips)K.tips[t.id]=1;S.film=0;S.god=null;S.evT=999;S.godAt=999;S.aw=-1;S.build();S.vw=z;S.zt=0;S.lens();const a=at>=0?at:0;if(ax!==undefined)S.jump(ax,8,az);else S.jump(X0[a]+75,8,Z0[a]+70);K.paint(true);return [e.count,e.rate.toExponential(2),S.walk.length,S.goal()]}"""
if __name__=="__main__":
  with sync_playwright() as p:
      a0=sys.argv[1:];w,h,d=390,844,2
      if a0 and 'x' in a0[0] and ':' not in a0[0]:
          q=a0[0].split('x');w,h=int(q[0]),int(q[1]);d=float(q[2]) if len(q)>2 else 2;a0=a0[1:]
      b,pg,er=open_page(p,'fair3',w,h,d,wait=2500);print('start',er[:5])
      if not a0: pg.screenshot(path='shots/n0.png')
      for n,a in enumerate(a0):
          v=[float(x) for x in a.split(':')];v+= [0]*(7-len(v))
          try: print(a,pg.evaluate(JS,v[:9]),end=' ')
          except Exception as x: print('FAIL',str(x)[:900]);break
          pg.wait_for_timeout(4500);pg.screenshot(path=f'shots/n{n}.png');print(pg.evaluate("()=>[__k.cost.toFixed(1),__sc.G.W,__sc.G.H,__sc.G.tri,__sc.w.list.length,__sc.G.act.length]"),er[:4])
      b.close()
