# the city with a real finger: build, drag, draw a road, upgrade, hold, move, tear, swap, land, stories, save, offline, start over
import sys,json
from playwright.sync_api import sync_playwright
from shot import open_page
ok=lambda n,v,x='':print(('  ok ' if v else 'FAIL ')+n,x,flush=True)
with sync_playwright() as p:
    b,pg,er=open_page(p,'isle3',390,844,1,wait=3000);cd=pg.context.new_cdp_session(pg);ev=pg.evaluate
    LOW="()=>{const S=__sc,K=__k;K.nolow=1;S.tune=()=>{};S.size=function(w,h,d,ph){this.view=[w,h,d,ph];this.fyT=(56+h-ph)/2};S.G.ql=0;S.G.size(390,844,1,.4);for(const t of K.G.tips)K.tips[t.id]=1;S.evT=1e9;S.calfAt=1e9;S.wishT=S.chatT=1e9}"
    pg.wait_for_function("()=>__k.ready");ev(LOW)
    def T(kind,*pts): cd.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    st="()=>{const e=__k.eco,S=__sc;return {n:e.list.length,roads:e.roads,m:e.money,ups:__k.ups||0,x:S.c.x,y:S.c.y,vw:S.vw,tool:__ui.tool,sel:!!__ui.sel,tab:__k.tab,own:e.owned}}"
    def cell(i): return ev("i=>{const c=document.getElementById('t_'+i);if(!c||c.hidden)return null;const r=c.getBoundingClientRect();return [r.left+r.width/2,r.top+30]}",i)
    def tapcell(i):
        q=cell(i)
        if not q: print('   no tile',i,ev("()=>[...document.querySelectorAll('.t')].filter(b=>!b.hidden).map(b=>b.id).join()"));return
        pg.touchscreen.tap(*q);pg.wait_for_timeout(350)
    spot="()=>{const p=__sc.best();return p}"
    # build two houses
    tapcell('b_house');ok('tool picked',ev(st)['tool']=='house')
    for i in range(2):
        q=ev(spot);pg.touchscreen.tap(*q);pg.wait_for_timeout(300)
    s=ev(st);ok('two houses',s['n']==2,s)
    # dragging with a tool in hand moves the map and builds nothing
    a=ev(st);T('touchStart',(200,300))
    for i in range(1,12): T('touchMove',(200-i*8,300-i*4));pg.wait_for_timeout(16)
    T('touchEnd');pg.wait_for_timeout(400);c=ev(st);ok('drag with tool pans only',c['n']==a['n'] and abs(c['x']-a['x'])>15,(c['n'],round(c['x']-a['x'])))
    # draw a road
    ev("()=>{const e=__k.eco;e.money=1e7;let p=e.plots.find(p=>e.canPlot(p)&&p.k===0);__sc.buyLand(p)}");pg.wait_for_timeout(900);tapcell('b_road');a=ev(st);ok('road tool',a['tool']=='road',a['tool'])
    q=ev("()=>{const S=__sc,e=__k.eco;let b=null;for(const s of S.cand.L){for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){let n=0;for(let i=1;i<4;i++)if(e.in(s[0]+dx*i,s[1]+dz*i)&&e.own(s[0]+dx*i,s[1]+dz*i)&&!e.road[(s[1]+dz*i)*GW+s[0]+dx*i])n++;if(n>=3){const p=S.toScr(mid(s[0]),0,mid(s[1])),q=S.toScr(mid(s[0]+dx*3),0,mid(s[1]+dz*3));if([p,q].every(v=>v[0]>20&&v[0]<370&&v[1]>110&&v[1]<520)){b=[p,q];break}}}if(b)break}return b}")
    if q:
        T('touchStart',q[0]);
        for i in range(1,13): T('touchMove',(q[0][0]+(q[1][0]-q[0][0])*i/12,q[0][1]+(q[1][1]-q[0][1])*i/12));pg.wait_for_timeout(20)
        T('touchEnd');pg.wait_for_timeout(400);c=ev(st);ok('road drawn by dragging, camera still',c['roads']-a['roads']>=3 and abs(c['x']-a['x'])<2,(c['roads']-a['roads'],round(c['x']-a['x'],1)))
    else: print('   no road place found')
    pg.screenshot(path='shots/IT1.png');tapcell('b_road');ok('tool put away',ev(st)['tool'] is None)
    # upgrade by tapping the house itself
    ev("()=>{const e=__k.eco;const b=e.list[0];__sc.jump(mid(b.x),6,mid(b.z));for(const o of e.list){o.p=9}e.dirty=true;e.score=()=>{};__sc.rent=[];__sc.rentT=1e9}");pg.wait_for_timeout(500)
    h="()=>{const b=__k.eco.list[0],S=__sc;return S.toScr(mid(b.x),b.top*.5,mid(b.z))}"
    a=ev("()=>__k.eco.list[0].lv");q=ev(h);r=ev("()=>[__k.eco.ready(__k.eco.list[0]),__k.eco.lvCost(__k.eco.list[0]),__k.eco.money]");pg.touchscreen.tap(*q);pg.wait_for_timeout(400);c=ev("()=>__k.eco.list[0].lv");ok('tap on a house upgrades',c==a+1,(a,c,r))
    q=ev(h);T('touchStart',q);pg.wait_for_timeout(1500);T('touchEnd');c2=ev("()=>__k.eco.list[0].lv");ok('hold keeps upgrading',c2>c,(c,c2))
    # a house that cannot grow: a tap shows what the neighbours are worth and earns a little; the small sign opens the card
    ev("()=>{const e=__k.eco;for(const o of e.list)o.p=0;__sc.grow=[];e.money=500}");pg.wait_for_timeout(500);a=ev(st);q=ev(h);pg.touchscreen.tap(*q);pg.wait_for_timeout(500);c=ev(st);ok('otherwise peeks and earns, no menu',ev("()=>!!__sc.peek") and not c['sel'] and c['m']>a['m'],(round(c['m']-a['m'],1),));pg.screenshot(path='shots/IT2a.png')
    q=ev("()=>{const h=__sc.hot.filter(h=>h.card)[1];return h?[h.x,h.y]:null}");ok('small sign is there',bool(q),q)
    if q: pg.touchscreen.tap(*q);pg.wait_for_timeout(500);c=ev(st);ok('small sign opens the card',c['sel']);print('   tiles',ev("()=>[...document.querySelectorAll('.t')].filter(b=>!b.hidden).map(b=>b.innerText.replace(/\\n/g,' ')).join(' | ')"),'title',ev("()=>document.getElementById('ttl').textContent"));pg.screenshot(path='shots/IT2.png')
    # move it, then tear it down
    if cell('mv'):
        o=ev("()=>{const b=__k.eco.list[0];return [b.x,b.z]}");tapcell('mv');q=ev(spot);pg.touchscreen.tap(*q);pg.wait_for_timeout(500);n=ev("()=>{const L=__k.eco.list;return L.map(b=>[b.x,b.z,b.lv])}");ok('moved',[*o] not in [x[:2] for x in n],(o,n))
    ev("()=>{const b=__k.eco.list[0];__sc.jump(mid(b.x),6,mid(b.z))}");pg.wait_for_timeout(300)
    if ev(st)['sel']: tapcell('cl')
    ev("()=>{__ui.sel=null;__ui.tool=null;__ui.mv=null;__k.eco.money=1e6;const e=__k.eco;for(let i=0;i<4;i++){__ui.tool='house';__sc.plan();const L=__sc.cand.L;if(L.length)__sc.lay('house',L[0][0],L[0][1])}__ui.tool=null;__k.paint(true)}");pg.wait_for_timeout(500);a=ev(st);print('   built',a['n']);tapcell('b_tear');q=ev(h);pg.touchscreen.tap(*q);pg.wait_for_timeout(400);c=ev(st);ok('torn down',c['n']==a['n']-1,(a['n'],c['n'],c['tool']));tapcell('b_tear')
    # pinch, zoom button, book
    a=ev(st);T('touchStart',(180,300),(210,300))
    for i in range(1,12): T('touchMove',(180-i*6,300),(210+i*6,300));pg.wait_for_timeout(16)
    T('touchEnd');pg.wait_for_timeout(200);c=ev(st);ok('pinch zooms in',c['vw']<a['vw']*.8,(a['vw'],c['vw']))
    for i in range(3): pg.locator('#zoomb').tap();pg.wait_for_timeout(1100);print('   zoom',round(ev(st)['vw']),end=' ')
    print();pg.locator('#bookb').tap();pg.wait_for_timeout(700);ok('book opens',ev("()=>document.getElementById('book').classList.contains('on')"),ev("()=>document.getElementById('bookd').innerText.replace(/\\n/g,' / ')"));pg.screenshot(path='shots/IT3.png');pg.locator('#bookx').tap();pg.wait_for_timeout(400)
    # save, reload, offline, start over
    ev("()=>{__k.save()}");a=ev(st);pg.reload();pg.wait_for_function("()=>window.__k&&__k.ready",timeout=30000);c=ev(st);ok('reload keeps',c['n']==a['n'] and c['roads']==a['roads'] and c['own']==a['own'],(a['n'],c['n']));ev(LOW)
    raw=ev("()=>{__k.save();const s=JSON.parse(localStorage.getItem('sky-3'));s.at-=3*3600*1000;return JSON.stringify(s)}");ev("r=>{const o=Storage.prototype.setItem;o.call(localStorage,'sky-3',r);Storage.prototype.setItem=function(){}}",raw);pg.reload();pg.wait_for_function("()=>window.__k&&__k.ready",timeout=30000);pg.wait_for_timeout(500);ok('offline card',ev("()=>document.getElementById('over').classList.contains('on')"),ev("()=>document.getElementById('card').innerText.replace(/\\n+/g,' / ')"));pg.screenshot(path='shots/IT4.png');pg.locator('#cardok').tap();pg.wait_for_timeout(400);ev(LOW)
    pg.locator('#bookb').tap();pg.wait_for_timeout(600);ev("()=>document.querySelector('.again').scrollIntoView()");pg.locator('.again').tap();pg.wait_for_timeout(500);pg.locator('#cardok').tap();pg.wait_for_timeout(1500);c=ev(st);ok('start over',c['n']==0 and c['m']<=60 and c['own']==1,c);pg.screenshot(path='shots/IT5.png');print(er[:6]);b.close()
