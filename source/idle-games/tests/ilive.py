# the city: a new player who follows the pointing finger with real touches, and taps around in between
import sys,time
from playwright.sync_api import sync_playwright
from shot import open_page
T=float(sys.argv[1]) if len(sys.argv)>1 else 90;SP=float(sys.argv[2]) if len(sys.argv)>2 else 1
F="()=>{const f=document.getElementById('finger'),h=document.getElementById('hint');const m=/translate\\(([-\\d.]+)px, ?([-\\d.]+)px\\)/.exec(f.style.transform);const over=document.getElementById('over').classList.contains('on'),e=__k.eco;return {f:f.hidden||!m?null:[+m[1],+m[2]],h:h.hidden?'':h.textContent,k:f.className,over,m:e.money,r:e.rate,n:e.list.length,t:e.time,p:e.people,step:e.step,buys:__k.buys,tool:__ui.tool,own:e.owned,roads:e.roads,st:e.stories,tab:__k.tab}}"
with sync_playwright() as p:
    b,pg,er=open_page(p,'isle3',390,844,1,wait=3500);t0=time.time();last='';ls=-1;cd=pg.context.new_cdp_session(pg)
    pg.evaluate("sp=>{const S=__sc;__k.nolow=1;S.tune=()=>{};S.size=function(w,h,d,ph){this.view=[w,h,d,ph];this.fyT=(56+h-ph)/2};S.G.ql=0;S.G.size(390,844,1,.4);__k.speed=sp}",SP)
    def drag(a,c,n=12):
        cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':a[0],'y':a[1]}]})
        for q in range(1,n+1): cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':a[0]+(c[0]-a[0])*q/n,'y':a[1]+(c[1]-a[1])*q/n}]});pg.wait_for_timeout(16)
        cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    while time.time()-t0<T:
        s=pg.evaluate(F)
        if (s['h']!=last and s['h']) or s['step']!=ls: print(f"{time.time()-t0:5.1f}s game {s['t']:.0f}s 人口{s['p']:.0f} 第{s['step']}階 棟{s['n']} 路{s['roads']} 地{s['own']} 小事{s['st']} ${s['m']:.0f} +{s['r']:.1f} 買{s['buys']} 工具{s['tool']} | {s['h']}",flush=True);pg.screenshot(path=f"shots/C{int(time.time()-t0):03d}.png")
        last=s['h'] or last;ls=s['step']
        if s['over']: pg.locator('#cardok').click();pg.wait_for_timeout(300);continue
        if s['f']:
            x,y=s['f']
            if s['k']=='swipe': drag((300,300),(100,300))
            elif s['k']=='road': d=pg.evaluate("()=>{const c=getComputedStyle(document.getElementById('finger'));return ['--dx','--dy'].map(k=>parseFloat(c.getPropertyValue(k))||0)}");drag((x,y),(x+d[0],y+d[1]))
            else: pg.touchscreen.tap(x,y)
        else:
            q=pg.evaluate("""()=>{const S=__sc,e=__k.eco,U=__ui,low=S.fyT*2-70;const L=S.hot.filter(h=>h.x>10&&h.x<380&&h.y>120&&h.y<low&&h.ok!==false);if(U.tool){const p=S.best&&S.best();if(p&&(U.tool==='road'?e.money>e.price('road')*6:e.money>=e.price(U.tool)&&(__.s||e.room(__TY(U.tool).g)>=1)))return [p[0],p[1]];const c=__k.cell('b_'+U.tool);if(c){const r=c.getBoundingClientRect();return [r.left+r.width/2,r.top+20]}U.tool=null;return null}
              const ev=L.find(h=>h.p>=3);if(ev)return [ev.x,ev.y];const ld=L.find(h=>h.land&&h.ok);if(ld&&Math.random()<.5)return [ld.x,ld.y];const up=L.find(h=>h.up);if(up&&Math.random()<.6)return [up.x,up.y];if(Math.random()<.3){const c=__k.firstOk();if(c&&!c.id.includes('tear')&&!c.id.includes('road')){const r=c.getBoundingClientRect();return [r.left+r.width/2,r.top+20]}}
              if(Math.random()<.15){for(const t of ['build','better','hand']){const b=document.getElementById('tab_'+t);if(b&&!b.hidden&&!b.classList.contains('on')&&(t==='build'||b.classList.contains('dot'))){const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+20]}}}
              if(L.length)return [L[0].x,L[0].y];return [100+Math.random()*190,220+Math.random()*180]}""".replace('__.s','TY[U.tool].s').replace('__TY(U.tool)','TY[U.tool]'))
            if q: pg.touchscreen.tap(*q)
        pg.wait_for_timeout(200)
    s=pg.evaluate(F);print(s);pg.screenshot(path='shots/Cend.png');print(er[:6],pg.evaluate('()=>__sc.hot.map(h=>[h.x|0,h.y|0,h.r|0,h.p])'));b.close()
