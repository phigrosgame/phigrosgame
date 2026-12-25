import sys,json
from playwright.sync_api import sync_playwright
import shot
g=sys.argv[1];step=sys.argv[2];vw=float(sys.argv[3])
with sync_playwright() as p:
    b,pg,er=shot.open_page(p,g,390,844,1,wait=1500);cd=pg.context.new_cdp_session(pg)
    pg.evaluate("([sv,vw])=>{const S=__sc,K=__k;K.nolow=1;S.tune=()=>{};S.size=function(w,h,d,ph){this.view=[w,h,d,ph];this.fyT=(56+h-ph)/2};S.G.ql=0;S.G.size(390,844,1,.3);if(sv){K.eco.load(sv);S.build()}S.vw=vw;S.lens()}",[json.load(open(f'/tmp/isave_{step}.json')) if step!='0' else None,vw])
    pg.wait_for_timeout(5000);cd.send('Profiler.enable');cd.send('Profiler.setSamplingInterval',{'interval':300});f0=pg.evaluate("()=>__sc.G.fr");cd.send('Profiler.start');pg.wait_for_timeout(6000);r=cd.send('Profiler.stop')['profile'];n=pg.evaluate("()=>__sc.G.fr")-f0
    N={q['id']:q for q in r['nodes']};S={};
    for i,s in enumerate(r['samples']):
        f=N[s]['callFrame'];k=f"{f['functionName'] or '(anon)'}:{f['lineNumber']}";S[k]=S.get(k,0)+r['timeDeltas'][i]/1000
    js=sum(v for k,v in S.items() if not k.startswith('(prog') and not k.startswith('(idle'))
    print('frames',n,'js ms/frame',round(js/n,2),'cost',pg.evaluate("()=>__k.cost.toFixed(1)"));print([(k,round(v/n,2)) for k,v in sorted(S.items(),key=lambda a:-a[1])[:22]]);b.close()
