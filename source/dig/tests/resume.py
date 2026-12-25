from shot import *
from tour import BOT
from PIL import Image
with sync_playwright() as p:
    b,pg,er=open_page(p,400,720);pg.evaluate("()=>{__dig.paused=true}");print(pg.evaluate("a=>("+BOT+")(400000,a)",[2,.62]));pg.evaluate("()=>{__dig.w.rate=5000;__dig.paused=false}");pg.wait_for_timeout(500);pg.screenshot(path='r0.png')
    before=pg.evaluate("()=>{__dig.save();const s=JSON.parse(localStorage.getItem('dig-to-the-end-1'));s.at-=2.4*3600*1000;s.tut.taps=9;window.__noSave=1;const o=localStorage.setItem.bind(localStorage);o('dig-to-the-end-1',JSON.stringify(s));Storage.prototype.setItem=()=>{};return [__dig.w.cur,Math.round(__dig.w.front),__dig.w.count.join('/'),Object.keys(__dig.w.found).length,JSON.stringify(s).length]}")
    pg.reload();pg.wait_for_timeout(1300);pg.screenshot(path='r1.png');print(before,pg.evaluate("()=>[__dig.w.cur,Math.round(__dig.w.front),__dig.w.count.join('/'),Object.keys(__dig.w.found).length]"))
    pg.locator('#cardok').tap();pg.wait_for_timeout(300)
    # a nugget and the tip that points at it
    pg.evaluate("()=>{__dig.w.nugAt=0;__dig.tut.done={tap:1,ask:1,first:1,save:1,more:1,goal:1,museum:1};for(let i=0;i<9;i++)__dig.tut.done['new'+i]=1}")
    for i in range(30):
        pg.wait_for_timeout(200)
        if pg.evaluate("()=>!!__dig.w.nug"):break
    pg.wait_for_timeout(700);pg.screenshot(path='r2.png');n=pg.evaluate("()=>{const g=__dig.w.nug,v=__dig.view;return g?[g.x*v.scale,(g.y-v.cam)*v.scale]:null}");print('nugget at',n)
    if n:pg.touchscreen.tap(n[0],n[1])
    pg.wait_for_timeout(250);pg.screenshot(path='r3.png');print(pg.evaluate("()=>[!!__dig.w.nug,__dig.tut.nug]"),er);b.close()
ims=[Image.open(f'r{i}.png').convert('RGB') for i in range(4)];w,h=ims[0].size;o=Image.new('RGB',(w*4//2*1,h//2*1));o=Image.new('RGB',(w*4,h))
for i,im in enumerate(ims):o.paste(im,(w*i,0))
o.resize((w*4*2//3,h*2//3),Image.LANCZOS).save('re.png')
