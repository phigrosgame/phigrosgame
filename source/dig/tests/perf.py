from shot import *
from tour import BOT
with sync_playwright() as p:
    b,pg,er=open_page(p,412,800,2.6);c=pg.context.new_cdp_session(pg)
    pg.evaluate("()=>{__dig.paused=true}");print(pg.evaluate("a=>("+BOT+")(400000,a)",[9,.5]))
    for r in (1,4):
        c.send('Emulation.setCPUThrottlingRate',{'rate':r});print('slower x',r,pg.evaluate("""()=>{const v=__dig.view,w=__dig.w;let a=performance.now();for(let i=0;i<120;i++){w.step();w.fx.length=0}const s=(performance.now()-a)/120;const K=['crack','crew','nugget','bits','light','show'],T={};for(const k of K){const f=v[k].bind(v);v[k]=(...q)=>{const t=performance.now(),r=f(...q);T[k]=(T[k]||0)+performance.now()-t;return r}}a=performance.now();for(let i=0;i<60;i++){w.step();v.events(w,{short:x=>''+x});w.fx.length=0;v.draw(w,1/60)}const d=(performance.now()-a)/60;for(const k of K){delete v[k];T[k]=+(T[k]/60).toFixed(2)}return {step:+s.toFixed(2),frame:+d.toFixed(2),...T,parts:v.parts.length}}"""))
    print(er[:3]);b.close()
