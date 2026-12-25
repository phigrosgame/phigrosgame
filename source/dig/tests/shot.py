import sys,time,json
from playwright.sync_api import sync_playwright
def open_page(p,w=412,h=800,dpr=2,touch=True):
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,has_touch=touch,is_mobile=touch);pg=c.new_page();er=[]
    pg.on('pageerror',lambda e:er.append('ERR '+str(e)[:400]));pg.on('console',lambda m:er.append(m.type+' '+m.text[:300]) if m.type in('error','warning') and 'GPU stall' not in m.text and 'swiftshader' not in m.text.lower() else None)
    pg.goto('file://'+__import__('os').path.abspath('index.html'));pg.wait_for_timeout(700);return b,pg,er
if __name__=='__main__':
    with sync_playwright() as p:
        b,pg,er=open_page(p);pg.screenshot(path='s0.png');print(er)
        cv=pg.locator('#cv').bounding_box()
        for i in range(10):
            pg.touchscreen.tap(cv['width']*(.35+.03*i),cv['height']*.6);pg.wait_for_timeout(60)
        pg.wait_for_timeout(200);pg.screenshot(path='s1.png')
        print(pg.evaluate("()=>[__dig.w.money,__dig.w.ag.length,__dig.view.gl?1:0,__dig.tut.step,__dig.slow]"),er)
        b.close()
