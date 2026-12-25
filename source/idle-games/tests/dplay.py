# a robot plays the dust game through its buttons: python3 dplay.py seconds speed shotEvery [life]
import sys,time
from shot import open_page
from playwright.sync_api import sync_playwright
T=float(sys.argv[1]);SP=float(sys.argv[2]);EV=float(sys.argv[3])
BOT="""(sp)=>{const K=__k,S=__sc,e=K.eco;K.nolow=1;K.speed=sp;window.__log=[];window.__st=[];let last=-1,cd=0;const sh=S.G.show;let fr=0;S.G.show=function(...a){if(window.__shot||(fr++%20===0))return sh.apply(this,a)};window.__bot=setInterval(()=>{if(document.getElementById('over').classList.contains('on')){window.__modal=e.time;return}if(S.end)return;const n=Math.max(1,Math.round(sp*.1/.75*.75));for(let q=0;q<n;q++){let best=null,bv=1e99;for(const u of Dust.UPS){if(!e.open(u))continue;const c=e.cost(u);if(c>e.money)continue;const l=e.lv[u.id];const p=c/(e.inc(u,l+1)-e.inc(u,l))*(l?1:.2)*(.7+Math.random()*.6);if(p<bv){bv=p;best=u}}if(best){const r=e.buy(best);if(r){K.buys++;S.bought(r)}}}
if(Math.random()<.5)for(const h of Dust.HANDS)if(e.money>e.handCost(h)*3)e.buyHand(h);
for(const h of S.hot.slice()){if(h.k==='spot'&&h.ok&&Math.random()<.4){S.buySpot(h.i,h.x,h.y);break}if(h.k==='cat')S.meow();if(h.k==='big'&&Math.random()<.8)S.hit();if(h.k==='find'&&Math.random()<.02*sp/6)S.found(h.f,h.x,h.y)}
for(let q=0;q<Math.min(6,sp*.12);q++)S.toss(S.G.W*Math.random(),S.G.H*Math.random()*.7);
if(S.stage!==last){last=S.stage;window.__st.push([S.stage,Math.round(e.time),K.buys,e.spots,e.finds])}},100)}"""
if __name__=='__main__':
  with sync_playwright() as p:
    b,pg,er=open_page(p,'dust',390,760,2);pg.evaluate(BOT,SP);t0=time.time();n=0;nx=0
    while time.time()-t0<T:
        pg.wait_for_timeout(500);t=pg.evaluate("()=>[__k.eco.time,__sc.stage,window.__modal||0,__sc.end]")
        if t[0]>=nx:
            pg.evaluate("()=>{window.__shot=1}");pg.wait_for_timeout(120);pg.screenshot(path=f'shots/p{n:02d}.png');pg.evaluate("()=>{window.__shot=0}");n+=1;nx+=EV
        if t[2] or len(er)>4:break
    print(pg.evaluate("()=>[JSON.stringify(window.__st),Math.round(__k.eco.time),__k.buys,__k.eco.finds,__k.eco.spots,Object.values(__k.eco.hand).join(),window.__modal]"),n);print(er[:5]);pg.screenshot(path='shots/pend.png');b.close()
