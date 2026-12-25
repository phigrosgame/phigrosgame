// same robot on many different worlds, looking for any layer that takes strangely long
const D=require('../world.js');const {World,CREW,LAYERS}=D;const out=[];
for(let seed=11;seed<11+(+process.argv[2]||6);seed++){const w=new World(seed);w._p=w.power();let last=0,row=[];
 for(let s=0;s<70*3600&&!w.done;s++){const sec=s/60,tr=sec<180?3:1.2;if(s%Math.round(60/tr)===0){const x=20+Math.random()*140;w.tap(x,w.ground[x|0]);}
  if(s%20===0){let best=-1,bv=1e99;for(let i=0;i<CREW.length;i++){if(i&&!w.count[i-1]&&!w.count[i])continue;const p=w.price(i),c=w.count[i],m=w.mult(i);w.count[i]++;const m2=w.mult(i);const g=CREW[i].pow*((c+1)*m2-c*m);w.count[i]--;const wait=Math.max(0,(p-w.money)/(w.rate+1));const v=p/g*(1+wait*.05);if(v<bv){bv=v;best=i;}}if(best>=0&&w.money>=w.price(best))w.buy(best);}
  w.step();for(const f of w.fx){if(f.t==='ask')f.o.guess=Math.random()<.6?f.o.name:'x';if(f.t==='layer'||f.t==='through'){row.push(Math.round(sec-last));last=sec;}}w.fx.length=0;}
 console.log('seed',seed,row.join(' '),'total',(last/60).toFixed(1)+'min','found',Object.keys(w.found).length+'/'+w.objs.length);}
