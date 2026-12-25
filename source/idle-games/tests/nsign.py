# do taps on the sign, the giant dish, the roof and the counter all upgrade the stall?
from playwright.sync_api import sync_playwright
from shot import open_page
with sync_playwright() as p:
    b,pg,er=open_page(p,'fair3',390,844,1,wait=2500);ev=pg.evaluate
    ev("()=>{const S=__sc,K=__k,e=K.eco;K.nolow=1;S.tune=()=>{};S.size=()=>{};S.G.ql=0;S.G.size(390,844,1,.42);for(const t of K.G.tips)K.tips[t.id]=1;S.evT=S.godAt=1e9;e.tick=function(){};}")
    for lv in (3,8,14):
        ev("l=>{const e=__k.eco,S=__sc;e.st.forEach((s,i)=>{s.d=i<6?[Math.max(1,l),l>7?3:0,0,0]:[0,0,0,0];s.k=i<6?[0,0,l>2?Math.min(8,l/2|0):0,0]:[0,0,0,0]});e.dirty=true;S.sync(true);S.odd.length=0;S.walk.length=0}",lv);pg.wait_for_timeout(900)
        for k in (1,4):
            r=[]
            for name,y,dz in (('輪子',3,10),('檯面',12,8),('棚頂',24,2),('招牌中',None,.62),('最高處',None,.9)):
                q=ev("([k,y,z])=>{const S=__sc,s=S.st[k];S.jump(s.x,16,s.z+4);const t=s.o.s.tall;S.edges=[];S.hot=[];__k.eco.money=1e9;return [S.toScr(s.x,y===null?t*z:y,s.z+(y===null?3:z)),t,__k.ups||0]}",[k,y,dz])
                pg.wait_for_timeout(260);pg.touchscreen.tap(*q[0]);pg.wait_for_timeout(160);n=ev("()=>[__k.ups||0,__ui.sel]");r.append(f"{name}{'○' if n[0]>q[2] and n[1]==k else '×'}")
            print(lv,'stall',k,'top',round(q[1]),' '.join(r))
    print(er[:3]);b.close()
