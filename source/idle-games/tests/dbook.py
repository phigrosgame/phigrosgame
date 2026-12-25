from shot import open_page
from dj import JS
from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as p:
    b,pg,er=open_page(p,'dust',390,760,2);pg.evaluate(JS,[3,14,.5,1,2,0]);pg.wait_for_timeout(600)
    for n in range(8):
        if n==2:pg.click('#bookb')
        if n==6:pg.click('#bookx')
        pg.wait_for_timeout(500);pg.screenshot(path='shots/b.png');im=Image.open('shots/b.png').convert('RGB');print(n,[im.getpixel((x,y)) for x,y in((60,260),(300,280),(400,300))],pg.evaluate("()=>[__sc.G.flash,__sc.shake,__sc.G.tint.join(),__k.eco.time.toFixed(1)]"))
    print(er[:3]);b.close()
