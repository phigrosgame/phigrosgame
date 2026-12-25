const D=require('../world.js');const {World,CREW}=D;const w=new World(+(process.argv[3]||1));w._p=w.power();
const stopAt=+(process.argv[2]||500);
for(let s=0;s<stopAt*60;s++){const sec=s/60,tr=sec<180?3:1.2;if(s%Math.round(60/tr)===0){const x=20+Math.random()*140;w.tap(x,w.ground[x|0]);}
 if(s%20===0){let best=-1,bv=1e99;for(let i=0;i<CREW.length;i++){if(i&&!w.count[i-1]&&!w.count[i])continue;const p=w.price(i),c=w.count[i],m=w.mult(i);w.count[i]++;const m2=w.mult(i);const g=CREW[i].pow*((c+1)*m2-c*m);w.count[i]--;const wait=Math.max(0,(p-w.money)/(w.rate+1));const v=p/g*(1+wait*.05);if(v<bv){bv=v;best=i;}}if(best>=0&&w.money>=w.price(best))w.buy(best);}
 w.step();for(const f of w.fx)if(f.t==='ask')f.o.guess=f.o.name;w.fx.length=0;}
const l=w.layers[w.cur];console.log('cur',w.cur,'front',w.front.toFixed(0),'plate',l.plate,'bare',w.bare,'hp',l.hp|0);
let o='';for(let x=0;x<180;x+=4)o+=(w.ground[x]-l.y0)+' ';console.log('ground-y0',o);
console.log('objs',w.objs.filter(o=>o.layer===w.cur).map(o=>o.name+':'+o.state+' '+Math.round(100-o.left/o.total*100)+'% y'+(o.y-l.y0)+'-'+(o.y+o.h-l.y0)).join(' | '));
const by={};for(const a of w.ag){(by[a.k]=by[a.k]||[]).push((a.x|0)+','+((a.y|0)-l.y0)+(a.cl?'c':'')+(a.late?'L':''));}for(const k in by)console.log(k,by[k].length,by[k].slice(0,14).join(' '));
// what is at the surface in a few columns
for(const x of [20,60,100,150]){let t='';for(let y=w.ground[x];y<w.ground[x]+8;y++)t+=(w.mat[y*180+x]&63)+(w.mat[y*180+x]&64?'~':'')+' ';console.log('x',x,t);}
