# many states at once on one sheet: python3 nshots.py out.png cols "spec|js" ...
import sys
from playwright.sync_api import sync_playwright
from shot import open_page
from nj import JS
from PIL import Image
out,cols=sys.argv[1],int(sys.argv[2]);ims=[]
with sync_playwright() as p:
    b,pg,er=open_page(p,'fair3',390,844,2,wait=2500)
    for n,a in enumerate(sys.argv[3:]):
        s,_,js=a.partition('|');v=[float(x) for x in s.split(':')];v+=[0]*(7-len(v))
        pg.evaluate(JS,v[:9]);pg.wait_for_timeout(2500)
        if js: print(pg.evaluate("()=>{const S=__sc,K=__k,e=K.eco;"+"S.news=S.cat=S.cop=S.out=S.god=null;S.rain=S.wet=0;S.evT=S.godAt=999;"+js+"}"))
        pg.wait_for_timeout(3500);f=f'shots/ns{n}.png';pg.screenshot(path=f);ims.append(Image.open(f).convert('RGB'));print(a[:60],er[:3]);er.clear()
    b.close()
w,h=ims[0].size;r=(len(ims)+cols-1)//cols;S=Image.new('RGB',(w*cols,h*r))
for i,m in enumerate(ims):S.paste(m,(i%cols*w,i//cols*h))
S=S.resize((S.width*2//3,S.height*2//3),Image.LANCZOS) if cols>2 else S
S.save(out);print(S.size)
