# pictures of the new city: python3 ishot.py out.png "js to run" [WxHxDPR] [wait ms]
import sys
from playwright.sync_api import sync_playwright
from shot import open_page
out=sys.argv[1];js=sys.argv[2] if len(sys.argv)>2 else '';q=(sys.argv[3] if len(sys.argv)>3 else '390x844x2').split('x');wt=int(sys.argv[4]) if len(sys.argv)>4 else 4000
with sync_playwright() as p:
    b,pg,er=open_page(p,'isle3',int(q[0]),int(q[1]),float(q[2]),wait=4000);print('start',er[:4]);er.clear()
    if js: print(pg.evaluate("()=>{const S=__sc,K=__k,e=K.eco;K.nolow=1;"+js+"}"))
    pg.wait_for_timeout(wt);pg.screenshot(path=out);print(pg.evaluate("()=>[__k.cost.toFixed(1),__sc.G.tri,__sc.w.list.length]"),er[:5]);b.close()
