# JS cost per picture with the drawing itself switched off
import sys
from playwright.sync_api import sync_playwright
from shot import open_page
from nj import JS
with sync_playwright() as p:
    b,pg,er=open_page(p,'fair3',390,844,1,wait=2500)
    for a in sys.argv[1:]:
        v=[float(x) for x in a.split(':')];v+=[0]*(7-len(v));pg.evaluate(JS,v[:9]);pg.wait_for_timeout(5000)
        print(a,pg.evaluate("""()=>{const S=__sc,K=__k,g=S.G.gl,keep={};K.paused=true;for(const n of ['drawElementsInstanced','drawArrays','drawArraysInstanced','blitFramebuffer','bufferData','texImage2D','texSubImage2D']){keep[n]=g[n];g[n]=()=>{}}
        const names=['crowd','lights_','draw_','motion','lanterns','oddity','drawTroops','marks','words','bits','trouble','end_'],T={};const wrap=(o,n,k)=>{const f=o[n];o[n]=function(...a){const t=performance.now();const r=f.apply(this,a);T[k]=(T[k]||0)+performance.now()-t;return r};return()=>{o[n]=f}};const un=[];for(const n of ['crowd','motion','lanterns','oddity','drawTroops','marks','words','bits','trouble'])un.push(wrap(S,n,n));un.push(wrap(S.w,'lights','lights'),wrap(S.w,'draw','statics'),wrap(S.G,'end','end'),wrap(S.G,'sunset','sunset'),wrap(S,'man','man'));
        const t=performance.now();for(let i=0;i<120;i++)S.draw(1/60);const tot=(performance.now()-t)/120;for(const f of un)f();for(const n in keep)g[n]=keep[n];K.paused=false;const o={total:tot.toFixed(2)};for(const k in T)o[k]=(T[k]/120).toFixed(2);return JSON.stringify(o)}"""),er[:3])
    b.close()
