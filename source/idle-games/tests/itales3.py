# all the little stories, each next to its building
import sys,json
from playwright.sync_api import sync_playwright
from shot import open_page
from PIL import Image,ImageDraw,ImageFont
a,b_=int(sys.argv[1]),int(sys.argv[2]);out=sys.argv[3]
with sync_playwright() as p:
    b,pg,er=open_page(p,'isle3',390,560,1.5,wait=2500);pg.wait_for_function("()=>__k.ready",timeout=40000);sv=json.load(open('/tmp/isave_20.json'))
    ids=pg.evaluate("""sv=>{const S=__sc,K=__k,e=K.eco;K.nolow=1;e.tick=function(d){this.time+=d};e.load(sv);K.tips={};for(const t of K.G.tips)K.tips[t.id]=1;S.evT=S.calfAt=1e9;e.news=()=>null;e.money=1e40;for(let q=0;q<60;q++){const pl=e.plots.find(p=>e.canPlot(p));if(!pl)break;e.money=1e40;e.buyPlot(pl)}
      for(const t of Object.keys(TY)){if(t==='road'||e.num[t]>0)continue;const has0=e.has;e.has=()=>true;let L=e.spots(t);if(!L.length){const w=TY[t].w;out:for(let z=0;z<GH-1;z++)for(let x=0;x<GW-1;x++){const c=[];let ok=true;for(let q=0;q<w&&ok;q++)for(let a=0;a<w;a++){const i=(z+q)*GW+x+a;if(!e.own(x+a,z+q)||e.road[i]||'wsr'.includes(e.tile[i]))ok=false;else if(e.cell[i]){if(TY[e.cell[i].t].w>1||TY[e.cell[i].t].s&&e.cell[i].t!=='tree')ok=false;else c.push(e.cell[i])}}if(!ok)continue;const rd=[[x,z-1],[x-1,z],[x+w,z],[x,z+w]].some(([p,q])=>e.in(p,q)&&e.road[q*GW+p]);if(!rd)continue;for(const b of new Set(c))e.remove(b);if(e.can(t,x,z)){L=[[x,z,0]];break out}}}e.has=has0;if(!L.length){for(const r of e.list.filter(b=>b.t==='house').slice(0,0))e.remove(r)}if(L.length){const s=L[0];e.money=1e40;const o=e.has;e.has=()=>true;const b=e.place(t,s[0],s[1]);e.has=o;}}
      S.build();document.getElementById('panel').style.display='none';document.getElementById('head').style.display='none';document.getElementById('side').style.display='none';document.getElementById('sq').style.display='none';e.got={};
      return [Town.TALE.map(s=>s.id+':'+s.on+':'+(e.num[s.on]||0)),Object.keys(TY).filter(k=>!e.num[k])]}""",sv)
    print(ids[1],len(ids[0]));ims=[]
    f=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',22) if __import__('os').path.exists('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc') else None
    for q in ids[0][a:b_]:
        i=q.split(':')[0];r=pg.evaluate("""i=>{const S=__sc,e=__k.eco,s=Town.TALE.find(s=>s.id===i);e.tale={};let b=e.list.filter(b=>b.t===s.on&&b.o).sort((p,q)=>(e.arms(q.x,q.z+1)-e.arms(p.x,p.z+1)))[0];const L=e.list.filter(b=>b.t===s.on);const g=L.find(b=>{try{return s.ok(e,b)}catch(x){return false}});b=g||L[0];if(!b)return 'none';e.tale[i]=[b.x,b.z];S['s'+i]=0;for(const c of e.list)for(const k in c)if(k[0]==='s'&&k.startsWith('s'+i))delete c[k];const n=TY[b.t].w;S.vw=n>1?130:96;S.zt=0;S.lens();S.fyT=S.fy=290;S.jump(mid(b.x,n),i==='climb'?50:i==='ring'?40:8,mid(b.z,n));S.show={b,t:1e9};S.day=i==='wish'||i==='piano'?.78:.2;S.parts=[];return (g?'ok ':'forced ')+s.n}""",i)
        pg.wait_for_timeout(2200);fn=f'shots/tl_{i}.png';pg.screenshot(path=fn);m=Image.open(fn).convert('RGB');d=ImageDraw.Draw(m);d.text((8,8),i+' '+str(r),fill=(255,255,255),font=f,stroke_width=3,stroke_fill=(0,0,0));ims.append(m);print(i,r,er[:2]);er.clear()
    b.close()
c=5;w,h=ims[0].size;S=Image.new('RGB',(w*c,h*((len(ims)+c-1)//c)))
for k,m in enumerate(ims):S.paste(m,(k%c*w,k//c*h))
S=S.resize((S.width*2//3,S.height*2//3),Image.LANCZOS);S.save(out);print(S.size)
