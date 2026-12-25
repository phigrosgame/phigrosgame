# follows the pointing finger like a new player, in real time: python3 dlive.py "3,8,15" [w h]
import sys,time
from shot import open_page
from playwright.sync_api import sync_playwright
marks=[float(x) for x in sys.argv[1].split(',')];w=int(sys.argv[2]) if len(sys.argv)>2 else 390;h=int(sys.argv[3]) if len(sys.argv)>3 else 760
FIND="()=>{const f=document.getElementById('finger');if(f.hidden)return null;const m=/translate\\(([-\\d.]+)px, ?([-\\d.]+)px\\)/.exec(f.style.transform);return m?[+m[1],+m[2],document.getElementById('hint').textContent,f.className]:null}"
with sync_playwright() as p:
    b,pg,er=open_page(p,'dust',w,h,2,touch=False);pg.evaluate("()=>{__k.nolow=1}");t0=time.time();log=[];k=0;last=None
    while k<len(marks):
        t=time.time()-t0
        if t>=marks[k]:pg.screenshot(path=f'shots/v{k}.png');k+=1
        f=pg.evaluate(FIND)
        if f:
            if f[2]!=last:last=f[2];log.append(f'{t:.0f}s {last}')
            if f[3]=='swipe':
                pg.mouse.move(f[0]-60,f[1]);pg.mouse.down();
                for i in range(8):pg.mouse.move(f[0]-60+i*16,f[1]+i);pg.wait_for_timeout(16)
                pg.mouse.up()
            else:pg.mouse.click(f[0],f[1])
            pg.wait_for_timeout(250)
        else:
            c=pg.evaluate("()=>{const l=[...document.querySelectorAll('.t.ok')].filter(e=>!e.hidden);if(!l.length)return null;const r=l[Math.random()*l.length|0].getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]}")
            if c:pg.mouse.click(*c)
            else:pg.mouse.click(w/2+40,h*.38)
            pg.wait_for_timeout(300)
    print('\n'.join(log));print(pg.evaluate("()=>[Math.round(__k.eco.time),__k.buys,__sc.stage,__k.eco.spots,__k.eco.finds]"),er[:4]);b.close()
