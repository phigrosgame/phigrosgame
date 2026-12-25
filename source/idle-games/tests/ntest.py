# does everything answer to a real finger? tap, hold, drag, pinch, lots, land, tray, save, offline, start over
import sys,json
from playwright.sync_api import sync_playwright
from shot import open_page
from nj import JS
ok=lambda n,v,x='':print(('  ok ' if v else 'FAIL ')+n,x)
with sync_playwright() as p:
    b,pg,er=open_page(p,'fair3',390,844,1,wait=2500);cd=pg.context.new_cdp_session(pg);pg.wait_for_function("()=>window.__k&&__k.ready",timeout=60000)
    pg.evaluate("()=>{const S=__sc;__k.nolow=1;S.tune=()=>{};S.size=()=>{};S.G.ql=0;S.G.size(390,844,1,.42)}")
    def T(kind,*pts): cd.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    ev=pg.evaluate
    st="()=>{const e=__k.eco,S=__sc;return {n:e.count,b:__k.buys,m:e.money,u:__k.ups||0,x:S.c.x,y:S.c.y,vw:S.vw,sel:__ui.sel,tab:__k.tab,t:__k.taps}}"
    at="k=>{const S=__sc,s=S.st[k];return S.toScr(s.x,12,s.z+4)}"
    # opening by touch
    h=ev("()=>__sc.hot.filter(h=>h.lot).map(h=>[h.x,h.y])");pg.touchscreen.tap(*h[0]);pg.wait_for_timeout(700);s=ev(st);ok('open first stall',s['n']==1,s)
    ev("()=>{__k.eco.money=5000}");pg.wait_for_timeout(300);q=ev(at,0);a=ev(st);pg.touchscreen.tap(*q);pg.wait_for_timeout(200);c=ev(st);ok('tap buys',c['u']==a['u']+1,(a['u'],c['u']));ok('camera still',abs(c['x']-a['x'])<1.5 and abs(c['y']-a['y'])<1.5,(a['x'],c['x']))
    a=ev(st);T('touchStart',q);pg.wait_for_timeout(1800);T('touchEnd');c=ev(st);ok('hold keeps buying',c['u']-a['u']>4,c['u']-a['u']);ok('hold camera still',abs(c['x']-a['x'])<1.5,(a['x'],c['x']))
    # finger wobble while holding must not pan
    ev("()=>{__k.eco.money=1e6}");a=ev(st);T('touchStart',q);pg.wait_for_timeout(600)
    for i in range(12): T('touchMove',(q[0]+i*3,q[1]+i));pg.wait_for_timeout(40)
    T('touchEnd');c=ev(st);ok('wobble keeps buying, no pan',c['u']>a['u'] and abs(c['x']-a['x'])<1.5,(c['u']-a['u'],c['x']-a['x']))
    # drag from a stall must pan and not buy
    a=ev(st);T('touchStart',q)
    for i in range(1,14): T('touchMove',(q[0]-i*8,q[1]-i*3));pg.wait_for_timeout(16)
    T('touchEnd');pg.wait_for_timeout(600);c=ev(st);ok('drag pans, buys nothing',c['u']==a['u'] and abs(c['x']-a['x'])>15,(c['u']-a['u'],round(c['x']-a['x'],1)))
    # pinch
    a=ev(st);T('touchStart',(180,300),(210,300))
    for i in range(1,12): T('touchMove',(180-i*6,300),(210+i*6,300));pg.wait_for_timeout(16)
    T('touchEnd');pg.wait_for_timeout(200);c=ev(st);ok('pinch zooms in, buys nothing',c['vw']<a['vw']*.7 and c['u']==a['u'],(a['vw'],c['vw']))
    ev("()=>{__sc.zt=118}");pg.wait_for_timeout(1500)
    # poor: a tap shouts and earns
    ev("()=>{__k.eco.money=0;__sc.jump(30,14,36)}");pg.wait_for_timeout(300);q=ev(at,0);a=ev(st);pg.touchscreen.tap(*q);pg.wait_for_timeout(100);c=ev(st);ok('poor tap earns',c['m']>a['m'] and c['u']==a['u'],(a['m'],c['m']))
    # tray: tap and hold
    ev("()=>{__k.eco.money=1e7;__k.paint(true)}");pg.wait_for_timeout(300);r=ev("()=>{const b=document.getElementById('t_d0_0').getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]}");a=ev(st);pg.touchscreen.tap(*r);pg.wait_for_timeout(100);c=ev(st);ok('tray tap buys one',c['b']-a['b']==1,c['b']-a['b'])
    a=ev(st);T('touchStart',r);pg.wait_for_timeout(1500);T('touchEnd');c=ev(st);ok('tray hold keeps buying',c['b']-a['b']>5,c['b']-a['b'])
    # tabs, fold, book
    for t in ['street','hand','shop']: pg.locator('#tab_'+t).tap();pg.wait_for_timeout(250);ok('tab '+t,ev("()=>__k.tab")==t,ev("()=>[...document.querySelectorAll('.t')].filter(b=>!b.hidden).length"))
    pg.locator('#fold').tap();pg.wait_for_timeout(500);ok('fold',ev("()=>__k.fold"),ev("()=>[__sc.view[3],__sc.fyT]"));pg.locator('#fold').tap();pg.wait_for_timeout(300)
    pg.locator('#bookb').tap();pg.wait_for_timeout(700);ok('book opens',ev("()=>document.getElementById('book').classList.contains('on')"));pg.screenshot(path='shots/T_book.png');pg.locator('#bookx').tap();pg.wait_for_timeout(500)
    # next land
    ev("()=>{const e=__k.eco;e.money=1e6;for(let k=1;k<4;k++)e.buy(k,0);__sc.sync(true);__sc.vw=200;__sc.lens();__sc.jump(150,8,70)}");pg.wait_for_timeout(1200);l=ev("()=>__sc.hot.filter(h=>h.land).map(h=>[h.x,h.y,h.ok])");ok('land sign shown',len(l)>0,l)
    if l:
        pg.touchscreen.tap(l[0][0],l[0][1]);pg.wait_for_timeout(1500);l2=ev("()=>__sc.hot.filter(h=>h.land).map(h=>[h.x,h.y,h.edge||0])")
        if l2: pg.touchscreen.tap(l2[0][0],l2[0][1]);pg.wait_for_timeout(1200)
        ok('land opens',ev("()=>__k.eco.land[1]"),(l,l2))
    # save, reload, offline
    ev("()=>{__k.eco.money=777;__k.save()}");a=ev(st);pg.reload();pg.wait_for_function("()=>window.__k&&__k.ready",timeout=60000);pg.wait_for_timeout(600);c=ev(st);ok('reload keeps',c['n']==a['n'],(a['n'],c['n']))
    ev("()=>{__k.save();const s=JSON.parse(localStorage.getItem('market-3'));s.at-=3*3600*1000;window.__raw=JSON.stringify(s);__k.save=()=>{};}")
    raw=ev("()=>window.__raw");pg.evaluate("r=>{const o=Storage.prototype.setItem;o.call(localStorage,'market-3',r);Storage.prototype.setItem=function(){}} ",raw);pg.reload();pg.wait_for_function("()=>window.__k&&__k.ready",timeout=60000);pg.wait_for_timeout(600);ok('offline card',ev("()=>document.getElementById('over').classList.contains('on')"),ev("()=>document.getElementById('card').innerText.replace(/\\n/g,' / ')"));pg.screenshot(path='shots/T_off.png');pg.locator('#cardok').tap();pg.wait_for_timeout(400)
    # start over
    pg.locator('#bookb').tap();pg.wait_for_timeout(600);ev("()=>document.querySelector('.again').scrollIntoView()");pg.locator('.again').tap();pg.wait_for_timeout(500);pg.screenshot(path='shots/T_again.png');pg.locator('#cardok').tap();pg.wait_for_timeout(1500);c=ev(st);ok('start over',c['n']==0 and c['m']<=70,c);print(ev("()=>[__k.eco.land.join(),__sc.walk.length,__sc.odd.length]"),er[:6]);pg.screenshot(path='shots/T_zero.png');b.close()
