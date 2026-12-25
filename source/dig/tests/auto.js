// A patient robot plays from the start and reports how long every layer takes.
const D=require('../world.js');const {World,LAYERS,CREW}=D;
const mins=+(process.argv[2]||60),taps=+(process.argv[3]||3);
const w=new World(1);w._p=w.power();let last=0,t0=Date.now(),spent=0;const fmt=n=>n<1e4?n.toFixed(0):n.toExponential(1);
let maxStep=0,sum=0,steps=0,wall=0,wallAt=0;
for(let s=0;s<mins*3600&&!w.done;s++){
  const sec=s/60;const tr=sec<180?taps:taps*0.4;if(s%Math.round(60/tr)===0){const x=20+Math.random()*140;w.tap(x,w.ground[x|0]);}
  if(s%20===0){ // buy whatever pays back soonest, if it can be afforded within a short wait
    let best=-1,bv=1e99;for(let i=0;i<CREW.length;i++){if(i&&!w.count[i-1]&&!w.count[i])continue;const p=w.price(i);const c=w.count[i];const m=w.mult(i);w.count[i]++;const m2=w.mult(i);const g=CREW[i].pow*((c+1)*m2-c*m);w.count[i]--;const wait=Math.max(0,(p-w.money)/(w.rate+1));const v=p/g+wait*p/g*0.05;if(v<bv){bv=v;best=i;}}
    if(best>=0&&w.money>=w.price(best))w.buy(best);
  }
  const a=process.hrtime.bigint();w.step();const d=Number(process.hrtime.bigint()-a)/1e6;sum+=d;steps++;if(d>maxStep)maxStep=d;
  const l=w.layers[w.cur];if(!wall&&w.front>l.plate-14){wall=1;wallAt=sec;}
  for(const f of w.fx){if(f.t==='ask')f.o.guess=Math.random()<.7?f.o.name:'x';if(f.t==='layer'||f.t==='through'){const L=f.t==='layer'?w.cur-1:9;console.log(`${LAYERS[L].name}  ${(sec-last).toFixed(0)}s (岩盤 ${(sec-wallAt).toFixed(0)}s)  總 ${(sec/60).toFixed(1)}分  隊伍 ${w.count.join('/')}  挖力 ${fmt(w._p)} 每秒 ${fmt(w.rate)} 錢 ${fmt(w.money)}  px/s ${(w.stat.px/(sec-last)).toFixed(0)}`);last=sec;w.stat.px=0;wall=0;}
    if(process.argv[4]&&(f.t==='found'||f.t==='ask'))console.log('   ',sec.toFixed(0)+'s',f.t,f.o.name,Math.round(100-f.o.left/f.o.total*100)+'%');}
  w.fx.length=0;
}
console.log('step avg',(sum/steps).toFixed(3),'max',maxStep.toFixed(1),'ms; ran',((Date.now()-t0)/1000).toFixed(0)+'s','cur',w.cur,'plate',w.layers[w.cur].hp.toFixed(0)+'/'+w.layers[w.cur].max,'front',w.front.toFixed(0),'plateY',w.layers[w.cur].plate);
