// a robot with human hands for the night market: about 1.3 purchases and 1.2 taps a second
const F=require('../nightdata.js');
function play(at,o={}){const e=new F.Eco();if(o.life){e.life=o.life;Object.assign(e.ever,o.ever||{});e.money=14+F.SEED[e.ever.seed];}let t=0,cd=0,tap=0,n=0,mg=0,lb=0;const op=[],ld=[],tot=[],dt=.1,lim=(o.mins||70)*60;let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 while(t<lim){if(o.hook)o.hook(e,t);e.tick(dt);t+=dt;tap+=dt*(o.taps??1.2);while(tap>1){tap--;let v=e.tapBase;if(rnd()<.05+e.hand.luck*.02)v*=5+e.hand.rich;e.gain(v);}cd-=dt;
  if(cd<=0){let b=null,bv=1e99;const T=(c,g,f)=>{if(c>e.money)return;const p=(c+e.money*.12)/g*(.7+rnd()*.6);if(p<bv){bv=p;b=f;}};const m=e.mul;
   for(let i=0;i<F.ST.length;i++)for(let w=0;w<8;w++)if(e.open(i,w)&&!e.top(i,w))T(e.cost(i,w)*(w===0&&!e.st[i].d[0]?.25:1),e.worth(i,w)*m,()=>{const r=e.buy(i,w);if(r&&r.fresh)op.push([F.ST[i].n,Math.round(t)]);});
   for(let d=1;d<6;d++)if(e.canLand(d)&&e.money>=e.landCost(d)){bv=-1;b=()=>{if(e.buyLand(d))ld.push([F.DIST[d].n,Math.round(t)]);};}
   const r=e.rate;for(let d=0;d<6;d++)if(e.land[d]&&e.big[d]<8)T(e.bigCost(d),r*.25/(1+e.big[d]*.25),()=>e.buyBig(d));for(const h of F.TOWN)if(e.town[h[0]]<h[3])T(e.townCost(h),r*h[4]/(1+e.town[h[0]]*h[4]),()=>e.buyTown(h));
   for(const h of F.HANDS)if(e.hand[h[0]]<h[3]&&t>90&&e.handCost(h)<e.money*.35)T(e.handCost(h),e.base*.06,()=>e.buyHand(h));
   for(let i=0;i<36;i++)if(!e.opened(i)&&e.open(i,0)&&e.money>=e.cost(i,0)){b=()=>{const r=e.buy(i,0);op.push([F.ST[i].n,Math.round(t)]);};break;}
   if(b){b();n++;mg=Math.max(mg,t-lb);lb=t;cd=.55+rnd()*.35;}}
  if(o.finds&&Math.round(t*10)%Math.round(600/o.finds)===0&&e.finds<36){e.got['x'+e.finds]=1;e.dirty=true;}
  if(Math.round(t*10)%20===0)tot.push([t,e.total]);if(at&&e.total>=at[at.length-1])break;}
 return{e,t,n,mg,op,ld,tot};}
module.exports=play;
if(require.main===module){const mins=+process.argv[2]||60,r=play(null,{mins,finds:.8});console.log('open',r.op.map(a=>a.join(' ')).join(' '));console.log('land',r.ld.join(' '),'n',r.n,'gap',r.mg.toFixed(0));console.log('end',r.t|0,'total',r.e.total.toExponential(2),'rate',r.e.rate.toExponential(2),'count',r.e.count,'big',r.e.big.join(),'town',Object.values(r.e.town).join(),'hand',Object.values(r.e.hand).join());console.log(r.e.st.map(s=>s.d.join('/')+'+'+s.k.join('')).join(' '));
 const T=(process.argv[3]||'0,25,60,110,170,240,320,410,510,620,740,870,1010,1180,1370,1600,1850,2150,2600').split(',').map(Number);console.log(JSON.stringify(T.map(x=>{if(!x)return 0;let a=[0,1];for(const q of r.tot){if(q[0]>=x){const f=(x-a[0])/(q[0]-a[0]||1);return +Math.exp(Math.log(a[1]+1)+(Math.log(q[1]+1)-Math.log(a[1]+1))*f).toPrecision(3);}a=q;}return +a[1].toPrecision(3);})));}
