# other screens, and the ending in pictures
import sys
from playwright.sync_api import sync_playwright
from shot import open_page
from nj import JS
with sync_playwright() as p:
    for (w,h,d,n) in [(360,640,2,'small'),(1280,800,1,'desk')]:
        b,pg,er=open_page(p,'fair3',w,h,d,wait=2500,touch=n!='desk');pg.screenshot(path=f'shots/Z_{n}0.png')
        pg.evaluate(JS,[20,40,6,118,0,1,0]);pg.wait_for_timeout(5000);pg.screenshot(path=f'shots/Z_{n}1.png');print(n,er[:3]);b.close()
    b,pg,er=open_page(p,'fair3',390,844,1,wait=2500);pg.evaluate(JS,[36,60,8,118,0,0,0]);pg.wait_for_timeout(1500);pg.evaluate("()=>{const K=__k,S=__sc;K.eco.total=2e39;S.li=16}")
    pg.wait_for_function("()=>__sc.ufo",timeout=20000)
    for i,t in enumerate([4,8,11,15]):
        pg.wait_for_function(f"()=>__sc.ufo&&__sc.ufo.t>{t}",timeout=90000);pg.screenshot(path=f'shots/Z_e{i}.png')
    pg.wait_for_function("()=>document.getElementById('over').classList.contains('on')",timeout=90000);pg.wait_for_timeout(400);pg.screenshot(path='shots/Z_e4.png');pg.locator('#cardok').tap();pg.wait_for_timeout(3500);pg.screenshot(path='shots/Z_e5.png');print(pg.evaluate("()=>[__k.eco.life,__k.eco.fame,__k.eco.count,__k.tab]"),er[:4]);b.close()
