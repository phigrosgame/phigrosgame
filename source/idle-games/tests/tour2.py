# load a saved moment of any game and take its picture: tour2.py game key "lv,lv,..:total:time" ...
import sys,json
from shot import open_page
from playwright.sync_api import sync_playwright
g=sys.argv[1];key=sys.argv[2];wait=int(sys.argv[3]);js=sys.argv[4]
with sync_playwright() as p:
    b,pg,er=open_page(p,g)
    for k,a in enumerate(sys.argv[5:]):
        lv,tot,t=a.split(':');lv=[int(x) for x in lv.split(',')];lv+=[0]*(24-len(lv))
        d={'v':1,'at':0,'money':float(tot)*.02,'total':float(tot),'lv':lv,'mul':1,'time':float(t),'tips':{'press':1,'tap':1,'gold':1,'god':1,'auto':1},'taps':9,'buys':200,'auto':False,'ao':True,'snd':True,'x':{'life':0}}
        pg.evaluate("([k,d])=>{d.at=Date.now();Storage.prototype._s=Storage.prototype._s||Storage.prototype.setItem;Storage.prototype._s.call(localStorage,k,JSON.stringify(d));Storage.prototype.setItem=function(){}}",[key,d]);pg.reload();pg.wait_for_timeout(wait)
        if js!='-':pg.evaluate(js);pg.wait_for_timeout(700)
        pg.screenshot(path=f'shots/v{k}.png')
    print(er);b.close()
