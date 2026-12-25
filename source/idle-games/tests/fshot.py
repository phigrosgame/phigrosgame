import sys
from playwright.sync_api import sync_playwright
from shot import open_page
from PIL import Image
g=sys.argv[1];js=sys.argv[2];ims=[]
with sync_playwright() as p:
    for d in (2,2.625,3):
        b,pg,er=open_page(p,g,390,560,d,wait=2500);pg.evaluate("()=>{const S=__sc,K=__k,e=K.eco;K.nolow=1;for(const t of K.G.tips)K.tips[t.id]=1;"+js+"}");pg.wait_for_timeout(2500);pg.screenshot(path='shots/w.png');m=Image.open('shots/w.png').convert('RGB');q=[int(v*d) for v in (100,90,330,330)];ims.append(m.crop(q));print(d,er[:3]);b.close()
S=Image.new('RGB',(sum(m.width for m in ims),max(m.height for m in ims)));x=0
for m in ims:S.paste(m,(x,0));x+=m.width
S.save('/tmp/f.png');print(S.size)
