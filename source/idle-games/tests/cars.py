# do the cars keep apart, and does nobody get stuck?  python3 cars.py 2 9 21
import sys,json
from playwright.sync_api import sync_playwright
from shot import open_page
with sync_playwright() as p:
    b,pg,er=open_page(p,'isle3',390,844,1,wait=2500)
    for n in sys.argv[1:]:
        sv=json.load(open(f'/tmp/isave_{n}.json'))
        print(n,pg.evaluate("""sv=>{const S=__sc,K=__k,e=K.eco,G=S.G;e.load(sv);S.build();S.t=5;S.block=null;const o={put:G.put,blob:G.blob},near=S.near;G.put=()=>0;G.blob=()=>0;S.near=()=>false;const dt=1/30;let ov=0,ovp=0,nn=0,still=0,mx=0,t0=performance.now();S.cars=[];S.folk=[];
          for(let i=0;i<30*90;i++){S.traffic(dt);const L=S.cars;mx=Math.max(mx,L.length);if(i<600||i%15)continue;for(let a=0;a<L.length;a++){nn++;if(L[a].s<3)still++;for(let c=a+1;c<L.length;c++){const x=Math.abs(L[a].x-L[c].x)+Math.abs(L[a].z-L[c].z);if(x<8&&(L[a].d-L[c].d)%4===0&&Math.min(Math.abs(L[a].x-L[c].x),Math.abs(L[a].z-L[c].z))<3)ov++;else if(x<6.5&&(L[a].d+L[c].d)%2)ovp++}}}
          G.put=o.put;G.blob=o.blob;S.near=near;return {cars:S.cars.length,max:mx,roads:e.roads,samples:nn,sameLaneOverlap:ov,crossOverlap:ovp,stopped:(still/nn).toFixed(2),ms:Math.round(performance.now()-t0)}}""",sv),er[:2]);er.clear()
    b.close()
