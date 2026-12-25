from shot import open_page
from dj import JS
from playwright.sync_api import sync_playwright
from PIL import Image
def px(pg):
    pg.screenshot(path='shots/b.png');im=Image.open('shots/b.png').convert('RGB');return [im.getpixel((x,y)) for x,y in((60,260),(300,280),(400,300))]
with sync_playwright() as p:
    b,pg,er=open_page(p,'dust',390,760,2);pg.evaluate(JS,[3,14,.5,1,2,0]);pg.wait_for_timeout(600);print('before',px(pg));pg.click('#bookb');pg.wait_for_timeout(900);print('open',px(pg))
    for css in ["#book{height:60%!important}","#book{transition:none!important}","#bookg{overflow:hidden!important}","#cv{will-change:transform}","#bookg{display:none!important}","#book{display:none!important}"]:
        h=pg.add_style_tag(content=css);pg.wait_for_timeout(600);print(css,px(pg));h.evaluate("e=>e.remove()");pg.wait_for_timeout(300)
    print(pg.evaluate("()=>{const c=document.getElementById('cv');return new Promise(r=>requestAnimationFrame(()=>{__sc.draw(0);const g=c.getContext('webgl'),a=new Uint8Array(4);g.readPixels(60,1200,1,1,g.RGBA,g.UNSIGNED_BYTE,a);r([...a,g.isContextLost(),document.querySelectorAll('canvas').length])}))}"))
    b.close()
