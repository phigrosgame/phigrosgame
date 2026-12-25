# JS time of one picture, without the graphics card part, per stage and zoom
import sys
from playwright.sync_api import sync_playwright
from shot import open_page
from dj import JS
with sync_playwright() as p:
    b,pg,er=open_page(p,'dust',390,760,3)
    for s in range(8):
        r=[]
        for z in (1,2.2,3.4):
            pg.evaluate(JS,[s,30,.8,z,5,0]);pg.wait_for_timeout(700)
            r.append(pg.evaluate("""()=>{const S=__sc;__k.paused=true;const sh=S.G.show;S.G.show=()=>{};const P={},O={};for(const n of ['things','spots','d'+S.stage,'sky','air','halo','finds','infall','souvenirs','badges','floating','brush']){const f=O[n]=S[n];S[n]=function(...a){const t=performance.now();const q=f.apply(this,a);P[n]=(P[n]||0)+performance.now()-t;return q}}const t=performance.now();for(let i=0;i<60;i++)S.draw(1/60);const m=(performance.now()-t)/60;S.G.show=sh;for(const n in O)S[n]=O[n];__k.paused=false;return [m.toFixed(1),Object.entries(P).map(([k,v])=>[k,+(v/60).toFixed(1)]).filter(a=>a[1]>.6).sort((a,b)=>b[1]-a[1]).map(a=>a.join(' ')).join(', '),S.G.W+'x'+S.G.H]}"""))
        print(s,r)
    print(er[:5]);b.close()
