import json
from shot import open_page
from dj import JS
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b,pg,er=open_page(p,'dust',390,760,2);c=pg.context.new_cdp_session(pg)
    def t(k,pts):c.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    pg.evaluate(JS,[3,14,.5,1,2,0]);pg.wait_for_timeout(500);q=lambda:pg.evaluate("()=>[__sc.Q.slice(0,3).map(v=>+v.toFixed(2)),+__sc.zm.toFixed(2),__sc.ox.toFixed(0),__sc.oy.toFixed(0),__k.taps,__k.drags|0,+__k.zooms.toFixed(1),__k.eco.spots]")
    print('start',q());t('touchStart',[(150,300)])
    for i in range(12):t('touchMove',[(150+i*9,300+i*2)]);pg.wait_for_timeout(16)
    t('touchEnd',[]);print('drag',q());pg.wait_for_timeout(600);print('after inertia',q())
    t('touchStart',[(150,300),(230,300)])
    for i in range(14):t('touchMove',[(150-i*5,300),(230+i*5,300)]);pg.wait_for_timeout(16)
    t('touchEnd',[]);pg.wait_for_timeout(300);print('pinch',q())
    t('touchStart',[(190,330)]);pg.wait_for_timeout(40);t('touchEnd',[]);pg.wait_for_timeout(200);print('tap',q())
    t('touchStart',[(190,330)]);pg.wait_for_timeout(1200);t('touchEnd',[]);pg.wait_for_timeout(200);print('hold',q())
    pg.evaluate("()=>{__k.eco.money=1e60}");pg.wait_for_timeout(300);h=pg.evaluate("()=>{const s=__sc,c=s.G.css;const h=s.hot.find(h=>h.k==='spot'&&h.ok&&h.x*c>20&&h.x*c<370&&h.y*c>120&&h.y*c<500);return h&&[h.x*c,h.y*c]}");print(h)
    if h:t('touchStart',[h]);pg.wait_for_timeout(40);t('touchEnd',[]);pg.wait_for_timeout(200);print('spot',q())
    r=pg.locator('#t_tree').bounding_box();x,y=r['x']+30,r['y']+30;l0=pg.evaluate("()=>__k.eco.lv.tree");t('touchStart',[(x,y)]);pg.wait_for_timeout(1300);t('touchEnd',[]);print('hold tile',l0,pg.evaluate("()=>__k.eco.lv.tree"))
    s=pg.evaluate("()=>{__k.save();return [__k.eco.lv.tree,__k.eco.spots,__k.eco.total]}");pg.evaluate("()=>{const s=JSON.parse(localStorage.getItem('speck-3'));s.at-=3600e3*5;localStorage.setItem('speck-3',JSON.stringify(s));localStorage.setItem=()=>{};__k.save=()=>{}}")
    pg.reload();pg.wait_for_timeout(1500);print('saved',s,'loaded',pg.evaluate("()=>[__k.eco.lv.tree,__k.eco.spots,__k.eco.total,document.getElementById('card').innerText.replace(/\\n+/g,' | ')]"));pg.screenshot(path='shots/away.png');print(er[:4]);b.close()
