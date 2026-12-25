import sys,time
from playwright.sync_api import sync_playwright
import shot
with sync_playwright() as p:
    for g in sys.argv[1:]:
        b,pg,er=shot.open_page(p,g,390,844,1,wait=200);t=time.time()
        for i in range(24):
            r=pg.evaluate("()=>[__k.ready||0,__sc.G.late,__sc.G.fr]")
            if i<3 or i%4==0: print(round(time.time()-t,1),r)
            if r[0]: break
            pg.wait_for_timeout(300)
        print(g,'ready',round(time.time()-t,1),r,pg.evaluate("()=>{const o=[];things.forEach((t,k)=>{if(!t.near&&t.asked)o.push(k+(t.parts?'p':''))});return o.slice(0,12)}"),er[:3]);b.close()
