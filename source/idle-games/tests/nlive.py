# a new player who follows the pointing finger with real touches, and taps around in between
import sys,time
from playwright.sync_api import sync_playwright
from shot import open_page
T=float(sys.argv[1]) if len(sys.argv)>1 else 90
F="()=>{const f=document.getElementById('finger'),h=document.getElementById('hint');const m=/translate\\(([-\\d.]+)px, ?([-\\d.]+)px\\)/.exec(f.style.transform);const over=document.getElementById('over').classList.contains('on');return {f:f.hidden||!m?null:[+m[1],+m[2]],h:h.hidden?'':h.textContent,k:f.className,over,m:__k.eco.money,r:__k.eco.rate,n:__k.eco.count,t:__k.eco.time,buys:__k.buys,taps:__k.taps,ppl:__sc.walk.length,odd:__sc.odd.length,vw:__sc.vw}}"
with sync_playwright() as p:
    b,pg,er=open_page(p,'fair3',390,844,1,wait=2500);t0=time.time();last='';i=0;pg.evaluate("()=>{const S=__sc;__k.nolow=1;S.tune=()=>{};S.size0=S.size;S.size=function(w,h,d,ph){this.view=[w,h,d,ph];this.fyT=(56+h-ph)/2};S.G.ql=0;S.G.size(390,844,1,.4);__k.speed=+(new URLSearchParams(location.search).get('sp')||1)}")
    while time.time()-t0<T:
        s=pg.evaluate(F);i+=1
        if s['h']!=last and s['h']: print(f"{time.time()-t0:5.1f}s game {s['t']:.0f}s 攤{s['n']} ${s['m']:.0f} +{s['r']:.1f} 買{s['buys']} | {s['h']}");pg.screenshot(path=f"shots/L{int(time.time()-t0):03d}.png")
        last=s['h'] or last
        if s['over']: pg.locator('#cardok').click();pg.wait_for_timeout(300);continue
        if s['f']:
            x,y=s['f']
            if s['k']=='swipe':
                c=pg.context.new_cdp_session(pg);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':300,'y':300}]})
                for q in range(10):c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':300-q*20,'y':300}]});pg.wait_for_timeout(16)
                c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            else: pg.touchscreen.tap(x,y)
        else:
            q=pg.evaluate("()=>{const S=__sc,e=__k.eco;const L=S.hot.filter(h=>h.p>=1&&h.ok!==false&&h.x>20&&h.x<370&&h.y>90&&h.y<520);if(L.length)return [L[0].x,L[0].y];const s=S.st.filter(s=>e.opened(s.k)).map(s=>S.toScr(s.x,12,s.z+4)).filter(p=>p[0]>20&&p[0]<370&&p[1]>90&&p[1]<520);return s.length?s[Math.random()*s.length|0]:null}")
            if q: pg.touchscreen.tap(*q)
        pg.wait_for_timeout(260)
    s=pg.evaluate(F);print(s);pg.screenshot(path='shots/Lend.png');print(er[:5],pg.evaluate('()=>__sc.hot.map(h=>[h.x|0,h.y|0,h.r|0,h.p,h.ok])'));b.close()
