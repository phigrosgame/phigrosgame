# follows only the pointing finger, like someone who has never seen the game
from shot import *
from PIL import Image
import math
with sync_playwright() as p:
    b,pg,er=open_page(p);ims=[];last=None;t0=time.time();log=[];frames=0
    def snap(n):
        pg.screenshot(path=f'h{len(ims)}.png');ims.append(Image.open(f'h{len(ims)}.png').convert('RGB'));log.append((round(time.time()-t0,1),n))
    while time.time()-t0<165:
        s=pg.evaluate("""()=>{const f=document.getElementById('finger'),h=document.getElementById('hint'),o=document.getElementById('over').classList.contains('on'),m=/translate\\(([-\\d.]+)px, ?([-\\d.]+)px\\)/.exec(f.style.transform||'');return {hid:f.hidden,x:m?+m[1]:0,y:m?+m[2]:0,t:h.hidden?'':h.textContent,step:__dig.tut.now,over:o,cur:__dig.w.cur,ask:document.getElementById('ask').classList.contains('on'),toast:document.getElementById('toast').classList.contains('on'),money:Math.floor(__dig.w.money),cnt:__dig.w.count.join('/'),gt:Math.round(__dig.w.time)}}""")
        k=(s['step'] if s['step'] not in(None,'more') else 0,s['over'],s['cur'],s['toast'])
        if k!=last and len(ims)<21:pg.wait_for_timeout(120);snap((s['step'],s['t'],s['over'],s['cur'],s['cnt'],s['gt']));last=k
        if s['over']:pg.wait_for_timeout(900);pg.locator('#cardok').tap();continue
        if not s['hid'] and s['step'] not in('goal','museum'):pg.touchscreen.tap(s['x']+2,s['y']+(8 if s['step'] in('tap','save') else 2)) if s['step'] not in('tap','save') else pg.touchscreen.tap(120+(time.time()*90)%180,s['y']+8)
        else:pg.touchscreen.tap(200+130*math.sin(time.time()*1.7),300)
        pg.wait_for_timeout(230)
        if s['cur']>=1 and s['gt']>150:break
    for l in log:print(l)
    print(er[:5],s);b.close()
w,h=ims[0].size;W=7;s=Image.new('RGB',(w//2*W,h//2*3))
for i,im in enumerate(ims[:21]):s.paste(im.resize((w//2,h//2),Image.LANCZOS),((i%W)*(w//2),(i//W)*(h//2)))
s.save('human.png');print(s.size)
