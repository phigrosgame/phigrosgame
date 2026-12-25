# many states of the city on one sheet: python3 ishots.py out.png cols [WxHxD] "save:vw:tx:tz:day|js" ...
import sys,json
from playwright.sync_api import sync_playwright
from shot import open_page
from PIL import Image
out,cols=sys.argv[1],int(sys.argv[2]);a0=sys.argv[3:];W,H,D=390,844,2
if 'x' in a0[0] and ':' not in a0[0]: q=a0[0].split('x');W,H,D=int(q[0]),int(q[1]),float(q[2]);a0=a0[1:]
ims=[]
with sync_playwright() as p:
    b,pg,er=open_page(p,'isle3',W,H,D,wait=3500);print(er[:4]);er.clear()
    for n,a in enumerate(a0):
        s,_,js=a.partition('|');v=s.split(':');sv=json.load(open(f'/tmp/isave_{v[0]}.json')) if v[0] not in('','0') else None
        pg.evaluate("([sv,vw,x,z,day])=>{const S=__sc,K=__k,e=K.eco;K.nolow=1;if(!K.tk){K.tk=1;e.tick=function(d){this.time+=d}}if(sv)e.load(sv);K.tips={};for(const t of K.G.tips)K.tips[t.id]=1;S.evT=999;S.calfAt=1e9;S.calf=null;for(const q of ['fireB','thief','star','block','wish'])S[q]=null;__ui.tool=__ui.sel=__ui.mv=null;e.time=500;S.build();S.t=0;S.calfAt=1e9;S.vw=vw;S.zt=0;S.lens();if(x>=0)S.jump(mid(x),4,mid(z));S.day=day;K.paint(true)}",[sv,float(v[1]) if len(v)>1 else 196,float(v[2]) if len(v)>2 else -1,float(v[3]) if len(v)>3 else -1,float(v[4]) if len(v)>4 else .1])
        pg.wait_for_timeout(2000)
        if js: print(pg.evaluate("()=>{const S=__sc,K=__k,e=K.eco,U=__ui;"+js+"}"))
        pg.wait_for_timeout(4500);f=f'shots/is{n}.png';pg.screenshot(path=f);ims.append(Image.open(f).convert('RGB'));print(a[:60],pg.evaluate("()=>[__sc.G.tri,__sc.w.list.length,__sc.vw|0,e=__k.eco.list.length]"),er[:3]);er.clear()
    b.close()
w,h=ims[0].size;r=(len(ims)+cols-1)//cols;S=Image.new('RGB',(w*cols,h*r))
for i,m in enumerate(ims):S.paste(m,(i%cols*w,i//cols*h))
if cols>2:S=S.resize((S.width*2//3,S.height*2//3),Image.LANCZOS)
S.save(out);print(S.size)
