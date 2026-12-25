from shot import *
from tour import BOT
from PIL import Image
shots=[]
def go(p,w,h,tag,L,f,acts,dpr=2,touch=True):
    b,pg,er=open_page(p,w,h,dpr,touch);pg.evaluate("()=>{__dig.paused=true}");r=pg.evaluate("a=>("+BOT+")(400000,a)",[L,f]);pg.evaluate("()=>{const v=__dig.view,w=__dig.w;v.cam=w.front-v.vh*.5;__dig.paused=false}");pg.wait_for_timeout(900)
    for n,js,ms in acts:
        pg.evaluate(js);pg.wait_for_timeout(ms);pg.screenshot(path=f'u_{tag}_{n}.png');shots.append(f'u_{tag}_{n}.png')
    print(tag,r,er[:3],pg.evaluate("()=>[document.documentElement.scrollWidth,innerWidth]"));b.close()
with sync_playwright() as p:
    go(p,390,660,'small',3,.55,[('play','()=>0',100),('mus','()=>__dig.show("museum")',400),('tap','()=>{document.querySelectorAll(".item.have")[4].click()}',300)])
    go(p,390,660,'end',9,.7,[('play','()=>0',100),('card','()=>{const o=__dig.w.objs.find(o=>o.key==="egg");__dig.found({o,ok:true,v:1e12,first:true})}',700),('end','()=>{document.getElementById("over").classList.remove("on");__dig.w.breakPlate(__dig.w.layers[9]);}',2600)])
    go(p,1280,800,'desk',5,.5,[('play','()=>0',300)],1,False)
ims=[Image.open(s).convert('RGB') for s in shots];H=900
ims=[i.resize((round(i.width*H/i.height),H),Image.LANCZOS) for i in ims];W=sum(i.width+8 for i in ims);o=Image.new('RGB',(W,H),(90,90,90));x=0
for i in ims:o.paste(i,(x,0));x+=i.width+8
o.save('ui.png');print(o.size)
