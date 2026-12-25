import sys,json,os
from playwright.sync_api import sync_playwright
def open_page(p,game,w=412,h=800,dpr=2,touch=True,wait=900):
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,has_touch=touch,is_mobile=touch);pg=c.new_page();er=[]
    pg.on('pageerror',lambda e:er.append('ERR '+str(e)[:600]+' '+str(getattr(e,'stack',''))[:500]))
    pg.on('console',lambda m:er.append(m.type+' '+m.text[:300]) if m.type in('error','warning') and 'GPU stall' not in m.text and 'swiftshader' not in m.text.lower() else None)
    pg.goto('file://'+os.path.abspath(f'out/{game}/index.html'));pg.wait_for_timeout(wait)
    try: pg.wait_for_function("()=>!window.__k||!('G' in window.__k)||window.__k.ready===undefined&&!document.getElementById('lb')||window.__k.ready",timeout=60000)
    except Exception: pass
    return b,pg,er
if __name__=='__main__':
    g=sys.argv[1]
    with sync_playwright() as p:
        b,pg,er=open_page(p,g);pg.screenshot(path='shots/a0.png');print(er)
        for i in range(8):
            pg.locator('#up').dispatch_event('pointerdown',{'pointerId':1});pg.wait_for_timeout(120);pg.locator('#up').dispatch_event('pointerup',{'pointerId':1})
        pg.wait_for_timeout(600);pg.screenshot(path='shots/a1.png')
        print(pg.evaluate("()=>[__k.eco.money,__k.eco.lv.join(),__k.buys]"),er);b.close()
