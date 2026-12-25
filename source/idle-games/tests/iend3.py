import json
from playwright.sync_api import sync_playwright
from shot import open_page
from PIL import Image
with sync_playwright() as p:
    b,pg,er=open_page(p,'isle3',390,844,1,wait=2500);pg.wait_for_function("()=>__k.ready",timeout=40000);sv=json.load(open('/tmp/isave_21.json'))
    pg.evaluate("sv=>{const S=__sc,K=__k,e=K.eco;K.nolow=1;S.tune=()=>{};S.size=function(w,h,d,ph){this.view=[w,h,d,ph];this.fyT=(56+h-ph)/2};S.G.ql=0;S.G.size(390,844,1,.6);e.tick=function(d){this.time+=d};e.load(sv);for(const t of K.G.tips)K.tips[t.id]=1;S.evT=S.calfAt=1e9;S.build();S.finish()}",sv)
    ims=[]
    for t in (2.5,5.5,8.5,10,12.5,15):
        pg.wait_for_function(f"()=>__sc.end>{t}||!__sc.end",timeout=60000);pg.screenshot(path='shots/w.png');ims.append(Image.open('shots/w.png').convert('RGB'));print(t,pg.evaluate("()=>[__sc.end.toFixed(1),__sc.vw|0,__sc.G.late,__sc.G.tri]"),er[:3])
    pg.wait_for_function("()=>document.getElementById('over').classList.contains('on')",timeout=60000);pg.wait_for_timeout(700);pg.screenshot(path='shots/w.png');ims.append(Image.open('shots/w.png').convert('RGB'));print(pg.evaluate("()=>document.getElementById('card').innerText.replace(/\\n+/g,' / ')"))
    pg.locator('#card .no').click();pg.wait_for_timeout(2500);pg.screenshot(path='shots/w.png');ims.append(Image.open('shots/w.png').convert('RGB'));print('stay',pg.evaluate("()=>[__sc.end,__k.eco.list.length,!document.getElementById('tab_ever').hidden]"))
    pg.locator('#tab_ever').tap();pg.wait_for_timeout(300);pg.locator('#t_go').tap();pg.wait_for_timeout(400);print(pg.evaluate("()=>document.getElementById('card').innerText.replace(/\\n+/g,' / ')"));pg.locator('#cardok').click();pg.wait_for_timeout(3500);pg.screenshot(path='shots/w.png');ims.append(Image.open('shots/w.png').convert('RGB'));print('again',pg.evaluate("()=>[__k.eco.life,__k.eco.fame,__k.eco.list.length,__k.eco.money]"),er[:5]);b.close()
S=Image.new('RGB',(390*5,844*2))
for i,m in enumerate(ims):S.paste(m,(i%5*390,i//5*844))
S.save('/tmp/w.png')
