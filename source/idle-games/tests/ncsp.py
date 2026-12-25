# the same page where no helper is allowed: everything must still appear
import re,sys
from playwright.sync_api import sync_playwright
import shot
g=sys.argv[1]
h=open(f'out/{g}/index.html').read();h=h.replace('<meta charset="utf-8">','<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="worker-src \'none\'">',1);import os;os.makedirs('out/csp',exist_ok=True);open('out/csp/index.html','w').write(h)
with sync_playwright() as p:
    b,pg,er=shot.open_page(p,'csp',390,844,1,wait=5000);print(er[:3]);pg.evaluate("()=>{const e=__k.eco;e.money=1e6;if(e.buy)for(let k=0;k<5;k++)e.buy(k,0);__sc.sync(true)}");pg.wait_for_timeout(3500);pg.screenshot(path='/tmp/csp.png');print(er[:4]);b.close()
    b,pg,er=shot.open_page(p,g,390,844,1,wait=5000);pg.evaluate("()=>{const e=__k.eco;e.money=1e6;if(e.buy)for(let k=0;k<5;k++)e.buy(k,0);__sc.sync(true)}");pg.wait_for_timeout(3500);pg.screenshot(path='/tmp/csp2.png');print(er[:4]);b.close()
