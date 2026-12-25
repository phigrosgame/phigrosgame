// a robot with human hands: about 1.4 purchases and 2 taps a second, not always the best choice
const D=require('../dustdata.js');const T=process.argv[2]?eval('['+process.argv[2]+']'):null;
function play(at,o={}){const e=new D.Eco(),out=[],un={},st=[];if(o.life){e.life=o.life;Object.assign(e.ever,o.ever||{});}let t=0,cd=0,tap=0,waits=0,mg=0,lastBuy=0,n=0;const dt=.1,tot=[];const lim=(o.mins||70)*60;let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 while(t<lim){e.tick(dt);t+=dt;tap+=dt*(o.taps??1.2);while(tap>1){tap--;let v=e.tapBase;if(rnd()<.05+e.hand.crit*.02)v*=5+e.hand.big;e.gain(v);}cd-=dt;
  if(cd<=0){let best=null,bv=1e99;for(const u of D.UPS){if(!e.open(u))continue;const c=e.cost(u);if(c>e.money)continue;const l=e.lv[u.id];let v=(e.inc(u,l+1)-e.inc(u,l));const m=D.MILE.find(k=>k>l);if(m&&m-l<=8)v=Math.max(v,(e.inc(u,m)-e.inc(u,l))/(m-l));const p=c/v*(l?1:.2)*(.7+rnd()*.6);if(p<bv){bv=p;best=['u',u];}}
   for(let s=0;s<=e.stage;s++)for(let i=0;i<8;i++)if(e.sp[s][i]<5){const c=e.spotCost(s,i);if(c<=e.money*.6){const p=c/(e.base*.07+.01)*(.7+rnd()*.6);if(p<bv){bv=p;best=['s',s,i];}}}
   for(const h of D.HANDS)if(e.hand[h[0]]<h[3]&&t>90){const c=e.handCost(h);if(c<=e.money*.35){const p=c/(e.base*.06+.01)*(.7+rnd()*.9);if(p<bv){bv=p;best=['h',h];}}}
   if(best){if(best[0]==='u'){const r=e.buy(best[1]);if(r&&r.first){un[best[1].id]=Math.round(t);}}else if(best[0]==='s')e.buySpot(best[1],best[2]);else e.buyHand(best[1]);n++;mg=Math.max(mg,t-lastBuy);lastBuy=t;cd=.55+rnd()*.35;}}
  if(o.finds&&Math.round(t*10)%Math.round(600/o.finds)===0&&e.finds<48)e.got['x'+e.finds]=1,e.dirty=true;
  if(Math.round(t*10)%20===0)tot.push([t,e.total]);
  if(at){const s=D.stageOf((()=>{let i=0;while(i<at.length-1&&e.total>=at[i+1])i++;return i;})());if(s>e.stage){e.stage=s;st.push([s,Math.round(t),n]);}if(e.total>=at[at.length-1])break;}else if(o.times){const s=D.stageOf(o.times.filter(x=>x<=t).length-1);if(s>e.stage){e.stage=s;}}}
 return{e,t,n,mg,un,st,tot};}
module.exports=play;
if(require.main===module){const times=T;const r=play(null,{times,mins:times[times.length-1]/60+.2,finds:.9});const at=times.map(x=>{if(!x)return 0;let a=[0,1];for(const q of r.tot){if(q[0]>=x){const f=(x-a[0])/(q[0]-a[0]||1);return +Math.exp(Math.log(a[1]+1)+(Math.log(q[1]+1)-Math.log(a[1]+1))*f).toPrecision(3);}a=q;}return +a[1].toPrecision(3);});
 console.log(JSON.stringify(at));const q=play(at,{finds:.9});console.log('stages',q.st.map(s=>s.join('@')).join('  '),'end',(q.t/60).toFixed(1),'min, bought',q.n,'longest wait',q.mg.toFixed(0)+'s','spots',q.e.spots,'hands',Object.values(q.e.hand).join());
 const per=D.STAGES.map((s,i)=>s.ups.map(u=>u[1]+(q.un[u[0]]??'-')).join(' '));console.log(per.join('\n'));console.log('levels',D.STAGES.map(s=>s.ups.map(u=>q.e.lv[u[0]]).join('/')).join(' | '));}
