# plays quickly without drawing and takes a picture inside every layer
import sys
from shot import *
from PIL import Image
BOT="""(limit,stop)=>{const G=__dig,w=G.w,C=Dig.CREW;let n=0;G.w.fx.length=0;while(n<limit){n++;if(n%(w.time<180?20:50)===0){const x=20+Math.random()*140;w.tap(x,w.ground[x|0])}
 if(n%20===0){let best=-1,bv=1e99;for(let i=0;i<C.length;i++){if(i&&!w.count[i-1]&&!w.count[i])continue;const p=w.price(i),c=w.count[i],m=w.mult(i);w.count[i]++;const m2=w.mult(i);w.count[i]--;const g=C[i].pow*((c+1)*m2-c*m),wait=Math.max(0,(p-w.money)/(w.rate+1)),v=p/g*(1+wait*.05);if(v<bv){bv=v;best=i}}if(best>=0&&w.money>=w.price(best))w.buy(best)}
 w.step();for(const f of w.fx)if(f.t==='ask')f.o.guess=f.o.name;w.fx=w.fx.filter(f=>f.t==='layer');const l=w.layers[w.cur];if(w.cur>=stop[0]&&(w.front-l.body)/(l.plate-l.body)>=stop[1])break;w.fx.length=0}return [w.cur,w.time|0,w.front|0,w.count.join('/')]}"""
if __name__=='__main__':
    stops=[(0,.45),(1,.45),(2,.52),(3,.5),(4,.55),(5,.5),(6,.52),(7,.5),(8,.5),(9,.5)]
    with sync_playwright() as p:
        b,pg,er=open_page(p);ims=[]
        pg.evaluate("()=>{__dig.tut.on=false;document.getElementById('finger').hidden=document.getElementById('hint').hidden=true}")
        for k,(L,f) in enumerate(stops):
            pg.evaluate("()=>{__dig.paused=true}");r=pg.evaluate("a=>("+BOT+")(400000,a)",[L,f]);pg.evaluate("()=>{const v=__dig.view,w=__dig.w;v.cam=w.front-v.vh*.5;__dig.paused=false}");pg.wait_for_timeout(1300);pg.screenshot(path=f't{k}.png');ims.append(Image.open(f't{k}.png').convert('RGB'));print(r,pg.evaluate("()=>[__dig.slow.toFixed(1),__dig.w.ag.length]"))
        print(er[:6]);b.close()
    w,h=ims[0].size;W=5;s=Image.new('RGB',(w//2*W+0,h//2*2))
    for i,im in enumerate(ims):s.paste(im.resize((w//2,h//2),Image.LANCZOS),((i%W)*(w//2),(i//W)*(h//2)))
    s.save('tour.png');print(s.size)
