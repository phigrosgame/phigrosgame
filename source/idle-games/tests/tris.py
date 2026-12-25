import sys
from playwright.sync_api import sync_playwright
import shot
g=sys.argv[1];js=sys.argv[2] if len(sys.argv)>2 else ''
with sync_playwright() as p:
    b,pg,er=shot.open_page(p,g,390,844,3,wait=3000)
    pg.wait_for_function("()=>__k.ready",timeout=60000)
    import json
    if len(sys.argv)>3: pg.evaluate("sv=>{const e=__k.eco;e.load(sv);__sc.build()}",json.load(open(f'/tmp/isave_{sys.argv[3]}.json')))
    if js: pg.evaluate("()=>{const S=__sc,K=__k,e=K.eco;"+js+"}")
    pg.wait_for_timeout(9000)
    print(pg.evaluate("""()=>{const G=__sc.G,far=G.px<G.lod,names=new Map();things.forEach((t,k)=>names.set(t,k.replace(/[\\d_@~]+.*$/,'')));const T={};let sum=0;const o=G.meshes;return new Promise(r=>{G.meshes=function(P,L,sh){for(const [m] of this.act.filter(a=>a[1]===L)){const M=m.make(sh?this.px<3:far);if(!M||!M.n)continue;const n=M.n*2*m.N[L],k=(sh?'影:':'')+(names.get(m)||'?');T[k]=(T[k]||0)+n;sum+=n;}o.call(this,P,L,sh)};requestAnimationFrame(()=>setTimeout(()=>{G.meshes=o;r([G.px.toFixed(2),far,sum,Object.entries(T).sort((a,b)=>b[1]-a[1]).slice(0,22).map(q=>q[0]+' '+(q[1]/1000|0)+'k').join(', ')])},900))})}"""),er[:3]);b.close()
