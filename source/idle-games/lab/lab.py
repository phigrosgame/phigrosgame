# python3 lab/lab.py out.png W H DPR "extra.js,files" script.js
import sys,os
from playwright.sync_api import sync_playwright
out,w,h,dpr,ex,js=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4]),sys.argv[5],sys.argv[6]
html=open('lab/lab.html').read().replace('EXTRA',''.join(f'<script src="../{f}.js"></script>' for f in ex.split(',') if f))
open('lab/_run.html','w').write(html)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr).new_page();er=[]
    pg.on('pageerror',lambda e:er.append('ERR '+str(e)[:900]));pg.on('console',lambda m:print(m.type,m.text[:600]) if 'GPU stall' not in m.text and 'swiftshader' not in m.text.lower() else None)
    pg.goto('file://'+os.path.abspath('lab/_run.html'));pg.wait_for_timeout(500);pg.evaluate("document.fonts.load('11px \"Cubic 11\"','夜市字型雞排')")
    print(er);r=pg.evaluate('(async()=>{'+open(js).read()+'})()');print(r);pg.screenshot(path=out);print(er);b.close()
