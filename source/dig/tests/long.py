from shot import *
from PIL import Image
import math
with sync_playwright() as p:
    b,pg,er=open_page(p);ims=[];t0=time.time();nxt=30;info=[]
    while time.time()-t0<230 and len(ims)<12:
        s=pg.evaluate("""()=>{const f=document.getElementById('finger'),o=document.getElementById('over').classList.contains('on'),m=/translate\\(([-\\d.]+)px, ?([-\\d.]+)px\\)/.exec(f.style.transform||'');return {hid:f.hidden,x:m?+m[1]:0,y:m?+m[2]:0,step:__dig.tut.now,over:o,tab:document.getElementById('museum').hidden?0:1,gt:Math.round(__dig.w.time),cnt:__dig.w.count.join('/'),cur:__dig.w.cur,lag:+__dig.view.lag.toFixed(3)}}""")
        if s['gt']>=nxt:pg.screenshot(path=f'l{len(ims)}.png');ims.append(Image.open(f'l{len(ims)}.png').convert('RGB'));info.append((s['gt'],s['cur'],s['cnt'],s['step'],s['lag']));nxt=s['gt']+16
        if s['over']:pg.wait_for_timeout(700);pg.locator('#cardok').tap();continue
        if s['tab']:pg.wait_for_timeout(500);pg.locator('#tab-crew').tap();continue
        if not s['hid'] and s['step'] not in('goal','tap','save'):pg.touchscreen.tap(s['x']+2,s['y']+2)
        else:
            pg.touchscreen.tap(90+(time.time()*90)%230,300)
            if int(time.time()*2)%3==0:
                k=pg.evaluate("()=>{const w=__dig.w;for(let i=8;i>=0;i--)if(w.money>=w.price(i)&&(i==0||w.count[i-1]))return i;return -1}")
                if k>=0:pg.evaluate("k=>{__dig.w.buy(k)}",k)
        pg.wait_for_timeout(170)
    print(*info,sep='\n');print(er);b.close()
w,h=ims[0].size;W=6;s=Image.new('RGB',(w//2*W,h//2*2))
for i,im in enumerate(ims):s.paste(im.resize((w//2,h//2),Image.LANCZOS),((i%W)*(w//2),(i//W)*(h//2)))
s.save('long.png')
