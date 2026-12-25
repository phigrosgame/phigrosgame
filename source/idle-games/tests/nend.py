# the ending: film, card, staying, and leaving later from the fame page
from playwright.sync_api import sync_playwright
from shot import open_page
from nj import JS
with sync_playwright() as p:
    b,pg,er=open_page(p,'fair3',390,844,1,wait=2500);ev=pg.evaluate
    ev(JS,[36,30,8,118,0,0,300,0,0]);ev("()=>{const S=__sc,K=__k;K.nolow=1;S.tune=()=>{};S.size=function(w,h,d,ph){this.view=[w,h,d,ph];this.fyT=(56+h-ph)/2};S.G.ql=0;S.G.size(390,844,1,.4);for(const t of K.G.tips)K.tips[t.id]=1;S.evT=S.godAt=1e9;K.eco.total=2e39;}")
    for i in range(40):
        pg.wait_for_timeout(1000)
        if ev("()=>document.getElementById('over').classList.contains('on')"): break
    print('card after',i,'s',ev("()=>document.getElementById('card').innerText.replace(/\\n+/g,' / ')"));pg.screenshot(path='shots/E1.png')
    pg.locator('#card .no').click();pg.wait_for_timeout(6500);print('stay',ev("()=>[__sc.end,!!__sc.ufo,__k.eco.count,document.getElementById('app').className,!document.getElementById('tab_ever').hidden]"))
    pg.locator('#tab_ever').tap();pg.wait_for_timeout(400);pg.screenshot(path='shots/E2.png');pg.locator('#t_go').tap();pg.wait_for_timeout(500);print('ask',ev("()=>document.getElementById('card').innerText.replace(/\\n+/g,' / ')"));pg.screenshot(path='shots/E3.png');pg.locator('#card .no').click();pg.wait_for_timeout(300);print(ev("()=>__k.eco.life"));pg.locator('#t_go').tap();pg.wait_for_timeout(300);pg.locator('#cardok').click();pg.wait_for_timeout(2500);print('left',ev("()=>[__k.eco.life,__k.eco.count,__k.eco.fame,__k.eco.money,__k.tab]"));pg.screenshot(path='shots/E4.png')
    # events far away: a sign at the edge; the lights come back and so does the camera
    ev("()=>{const S=__sc,e=__k.eco;for(let k=0;k<4;k++){e.money=1e9;e.buy(k,0)}S.sync(true);S.end=0;S.jump(30,14,36);S.out={t:0};__k.fused=1}");pg.wait_for_timeout(500);print('2nd outage',ev("()=>__sc.hot.filter(h=>h.fuse).map(h=>[h.x|0,h.y|0,h.edge])"));pg.screenshot(path='shots/E5.png')
    h=ev("()=>__sc.hot.filter(h=>h.fuse).map(h=>[h.x,h.y])");pg.touchscreen.tap(*h[0]);pg.wait_for_timeout(1500);h=ev("()=>__sc.hot.filter(h=>h.fuse).map(h=>[h.x,h.y,h.edge||0])");print(h);pg.touchscreen.tap(h[0][0],h[0][1]);pg.wait_for_timeout(500);print('fixed',ev("()=>!__sc.out"),er[:5]);b.close()
