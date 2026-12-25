# python3 dj.py "stage:lv:frac:zoom:spotlv" ...   jump to states of the dust game and picture them
import sys
from playwright.sync_api import sync_playwright
from shot import open_page
JS="""([s,l,f,z,sp,tm])=>{__k.nolow=1;if(!__k.eco.tk){__k.eco.tk=1;__k.eco.tick=function(d){this.time+=d}}const e=__k.eco,S=__sc,D=Dust;for(const u of D.UPS)e.lv[u.id]=u.s<s?40:u.s===s?l:0;const a=D.START[s],b=D.START[s+1]??D.LAST;const r=a+(b-a)*f,i=Math.min(D.LAST-1,Math.floor(r)),q=r-i;e.total=Math.exp(Math.log(D.AT[i]+5)+(Math.log(D.AT[i+1]+5)-Math.log(D.AT[i]+5))*q);e.money=e.total*.3+50;e.time=tm||30;e.sp=e.sp.map((r,j)=>r.map((_, k)=>j<s?5:j===s?Math.min(5,Math.max(0,sp+(k%3)-1)):0));e.dirty=true;__k.tips={};for(const t of __k.G.tips)__k.tips[t.id]=1;S.mor=0;S.ready();S.zt=S.zm=z;__ui.pg=s;__k.paint(true);return S.stage}"""
if __name__=="__main__":
  with sync_playwright() as p:
      w,h=(int(v) for v in (sys.argv[1].split('x') if 'x' in sys.argv[1] and ':' not in sys.argv[1] else ('390','760')));args=[a for a in sys.argv[1:] if ':' in a]
      b,pg,er=open_page(p,'dust',w,h,2)
      for n,a in enumerate(args):
          v=[float(x) for x in a.split(':')]+[0]*6;s=int(v[0]);print(a,pg.evaluate(JS,[s,int(v[1]),v[2],v[3] or 1,int(v[4]),v[5]]),end=' ')
          pg.wait_for_timeout(2600);pg.screenshot(path=f'shots/j{n}.png');print(pg.evaluate("()=>[__k.cost.toFixed(1),__sc.G.W,__sc.G.H,__sc.r.toFixed(0)]"))
      print(er[:6]);b.close()
