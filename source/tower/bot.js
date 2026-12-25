// node bot.js 每秒點幾下 分鐘 seed 升加強? 重生幾次
const fs=require('fs');eval(fs.readFileSync('sim.js','utf8').replace(/^(const|let) /gm,'var ').replace(/;const (ks|EX|TG|LC|lvAt|envl|tDm|BD)=/g,';var $1='));
var A=process.argv.slice(2),tap=+A[0],MINS=+A[1],ups=+(A[3]||1),rebN=+(A[4]||0);seed=+A[2]||7;if(process.env.G)Object.assign(G,JSON.parse(process.env.G));
load();S.tut=99;S.mxu=+(process.env.MX||1000);if(process.env.CFG)S.cfg=JSON.parse(process.env.CFG);var tacc=0,marks=[],mk=25,P0={},nx=+(process.env.W||10),HT=[],stat_={ko:0,leave:0,new:0},mxTop=0,sumTop=0,nT=0,cnt={},tb0=0,runs=0;
var prio=['aLv','crit','atk','aBox','critd','gold','aBuild','aSeat','hp','aGear','shop','dbl','iron','boss','exp','aDoor','aMerge','aOdd','rush','cheap','med','lift','keep','join','tap','over','walk','off','tapn'];
var _h=hurt,HN=0,LT=0,LN=0,sumA=0,nA=0,fT={};hurt=function(u,d,b){if(u.st<3&&u.f===S.f){HN++;}_h(u,d,b);};var _lt=0;while(S.time<MINS*60){step();fT[S.f]=(fT[S.f]||0)+DT;for(var e of EV){cnt[e.t]=(cnt[e.t]||0)+1;if(e.t==='ko')cnt[e.u.c===-1?'kt':'kh']=(cnt[e.u.c===-1?'kt':'kh']||0)+1;}if(!isFinite(S.gold)||isNaN(C.dps)||isNaN(S.gold)){console.log('NaN',S.time,S.gold,C.dps);process.exit(1);}EV.length=0;
 tacc+=DT*(S.time-tb0<40?Math.max(tap,3):tap);while(tacc>=1){tacc--;tapAt(S.f,null);}
 var tp=0;for(var u of U)if(u.f===S.f&&u.st<2)tp++;mxTop=Math.max(mxTop,tp);sumTop+=tp;nT++;sumA+=tp;nA++;
 if(S.chest.length&&rnd()<.01)openChest(Object.keys(S.rel).length?null:'gi');
 if(S.door&&rnd()<.01)pickDoor(S.door[Math.floor(rnd()*S.door.length)]);
 if(S.odd&&rnd()<.005){var o=ODD.find(x=>x.k===S.odd);o.q();try{(rnd()<.5?o.a():o.b())[2]();}catch(e){}S.odd=null;stat('odd');}
 if(Math.floor(S.time*1)!==Math.floor((S.time-DT)*1)){
  if(S.offer){var w=wants();pickRoom(S.offer.find(k=>w.includes(k))||S.offer[Math.floor(rnd()*3)]);}if(canBuild()&&S.gold>=roomCost())buyRoom();
  autoBuyStep(60);CLS.forEach((c,i)=>{if(S.lv[i]>0&&!HT[i])HT[i]=c.n+((S.time-tb0)/60).toFixed(1)+'(F'+S.f+')';});
  if(canSeal()&&S.gold*.35>=sealCost())buySeal();
  for(var i=0;i<S.rooms.length;i++)if(shopCost(i)<S.gold*.15){buyShop(i);break;}
  for(var z=0;z<3;z++){var bb=null,bc=1e99;for(var i=0;i<NH;i++)if(S.lv[i]>0)for(var g=0;g<2;g++){var c=gCost(S.gear[i][g])/Math.pow(1.35,i);if(c<bc){bc=c;bb=[i,g];}}if(!bb||!buyGear(bb[0],bb[1]))break;}
  if(ups){var bk=null,bcc=1e9;for(var k of prio){var c=UPK[k].c(upL(k))+prio.indexOf(k)*.25;if(upL(k)<(UPK[k].m||1)&&c<bcc){bcc=c;bk=k;}}if(bk)buyUp(bk);}
  if(S.staff.length&&Math.floor(S.time/15)!==Math.floor((S.time-1)/15)){spareMerge();autoSeat();}}
 while(S.f>=mk){marks.push(mk+'@'+((S.time-tb0)/60).toFixed(1));mk+=mk<100?25:100;}
 if(S.time>nx*60){var q={},sm=0;for(var k in C.dm){q[k]=C.dm[k]-(P0[k]||0);sm+=q[k];}P0=Object.assign({},C.dm);var H=0;for(var k in q)if(CLS[k])H+=q[k];
  console.log(nx+'分 F'+S.f+' 場上均'+(sumTop/nT).toFixed(1)+'最多'+mxTop+' 見習'+S.tl+'×'+(1+S.tn)+' 英雄'+S.lv.filter(x=>x).join(),'| 點'+Math.round((q.t||0)/sm*100)+'% 英雄'+Math.round(H/sm*100)+'% 店'+Math.round((q.s||0)/sm*100)+'% 寶'+Math.round((q.r||0)/sm*100)+'% ['+Object.entries(q).filter(x=>CLS[x[0]]).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,v])=>CLS[k].n+Math.round(v/sm*100)).join(' ')+'] 店'+S.rooms.length+' 連爆'+S.mxch+' 狂'+(C.rage||1).toFixed(1)+' 封'+S.seal+' 起點'+base()+' 身體'+U.length+' 全部'+C.all+'人 見習'+C.nT+'/'+C.tN+' 每分倒 英雄'+Math.round(((cnt.kh||0)-(globalThis.kh0||0))/+(process.env.W||10))+' 見習'+Math.round(((cnt.kt||0)-(globalThis.kt0||0))/+(process.env.W||10))+' 挨幾下倒'+((HN-(globalThis.HN0||0))/Math.max(1,(cnt.kh||0)+(cnt.kt||0)-(globalThis.kk0||0))).toFixed(1)+' 士氣'+C.mor.toFixed(1));globalThis.HN0=HN;globalThis.kk0=(cnt.kh||0)+(cnt.kt||0);globalThis.kh0=cnt.kh;globalThis.kt0=cnt.kt;nx+=+(process.env.W||10);mxTop=0;sumTop=0;nT=0;}
 if(rebN&&S.f>=REBF&&S.stuck>50){var f=S.f,g=rebSoul(f);console.log(`重生${S.tier+1} 第${f}層 ${((S.time-tb0)/60).toFixed(1)}分 `+marks.join(' ')+` 英魂+${g} → ×${fmt(fameOf(S.souls+g))}`);rebirth('none');marks=[];mk=25;tb0=S.time;P0={};HT=[];if(++runs>rebN)break;}
}
console.log(`均人${(sumA/nA).toFixed(0)} 倒${((HN)/Math.max(1,(cnt.kh||0)+(cnt.kt||0))).toFixed(1)}下 終點 F${S.f} `+marks.join(' ')+'\n  '+HT.join(' ')+`\n  員工${S.staff.length} 獎牌${S.med} 鐵${S.iron} 寶物${Object.keys(S.rel).length} KO${cnt.ko||0} 走${cnt.leave||0} 裝備${S.gear.map(g=>g.join('/')).join(' ')}`);

if(process.env.ST){var a=Object.entries(fT).sort((x,y)=>y[1]-x[1]);console.log('最久的層',a.slice(0,8).map(x=>x[0]+'層'+x[1].toFixed(0)+'秒').join(' '),'中位',a[a.length>>1][1].toFixed(1)+'秒');}
if(process.env.DP)console.log('hx',S.hx,'mref',C.mref,'mor',C.mor,'tA',fmt(C.tA),'tX',fmt(C.tX),'tZ',fmt(C.tZ),'dps',fmt(C.dps),C.dp.map(x=>fmt(x)).join(' '));
