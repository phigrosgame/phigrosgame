import sys
from shot import open_page
from dj import JS
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b,pg,er=open_page(p,'dust',390,760,2);pg.evaluate(JS,[3,14,.5,1,2,0]);pg.evaluate("()=>{const e=__k.eco;Dust.ALL.forEach((a,i)=>{if(i%3&&i<30)e.got[a.id]=1});e.dirty=true;e.life=1;e.hairs=40;e.hand.fist=6;e.hand.crit=3}")
    pg.click('#bookb');pg.wait_for_timeout(1500);pg.screenshot(path='shots/u0.png');pg.locator('.bc.no').nth(2).click();pg.wait_for_timeout(200);pg.screenshot(path='shots/u1.png');pg.click('#bookx');pg.click('#tab_hand');pg.wait_for_timeout(400);pg.screenshot(path='shots/u2.png');pg.click('#tab_ever');pg.wait_for_timeout(300);pg.click('#t_e_root');pg.wait_for_timeout(300);pg.screenshot(path='shots/u3.png');pg.click('#fold');pg.wait_for_timeout(900);pg.screenshot(path='shots/u4.png');print(er[:3]);b.close()
    b,pg,er=open_page(p,'dust',360,600,2);pg.evaluate(JS,[3,14,.5,1,2,0]);pg.wait_for_timeout(800);pg.screenshot(path='shots/u5.png');b.close()
    b,pg,er=open_page(p,'dust',1280,760,1,touch=False);pg.evaluate(JS,[3,24,.7,1,3,0]);pg.wait_for_timeout(1500);pg.screenshot(path='shots/u6.png');print(pg.evaluate("()=>[__sc.G.W,__sc.G.H,__k.cost.toFixed(1)]"),er[:3]);b.close()
