import json
from playwright.sync_api import sync_playwright
from shot import open_page
from PIL import Image
with sync_playwright() as p:
    b,pg,er=open_page(p,'isle3',390,844,2,wait=1500);sv=json.load(open('/tmp/isave_12.json'))
    pg.evaluate("sv=>{const S=__sc,K=__k,e=K.eco;K.nolow=1;S.tune=()=>{};S.size=function(w,h,d,ph){this.view=[w,h,d,ph];this.fyT=(56+h-ph)/2};S.G.ql=0;S.G.size(390,844,2,.4);sv.life=1;sv.fame=20;e.load(sv);e.tick=function(d){this.time+=d};S.build();for(const t of K.G.tips)K.tips[t.id]=1;S.evT=1e9;e.got={cat:1,quilt:1,noodle:1};K.paint(true)}",sv);pg.wait_for_timeout(1500);ims=[]
    def shot(js):
        pg.evaluate("()=>{const S=__sc,K=__k,e=K.eco,U=__ui;"+js+";K.paint(true)}");pg.wait_for_timeout(900);pg.screenshot(path='shots/w.png');ims.append(Image.open('shots/w.png').convert('RGB'))
    shot("K.tab='better';U.bt=0");shot("U.bt=99*7");shot("K.tab='better';U.bt=6");shot("K.tab='hand'");shot("K.tab='ever'");shot("K.tab='build';U.pg=2");pg.locator('#bookb').tap();shot("")
    print(er[:4]);b.close()
ims=[m.crop((0,1100 if i<6 else 300,780,1688)) for i,m in enumerate(ims)]
S=Image.new('RGB',(780*3,588*2+1388))
for i,m in enumerate(ims[:6]):S.paste(m,(i%3*780,i//3*588))
S.paste(ims[6],(0,1176));S=S.resize((S.width*2//3,S.height*2//3),Image.LANCZOS);S.save('/tmp/u.png');print(S.size)
