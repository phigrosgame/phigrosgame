// press the button whenever it can be paid for, and note when every new thing arrives
const {Eco}=require('./kit.js');
function run(N,c0,R,i0,Q,g,mins,press=0){const items=[...Array(N)].map((_,k)=>({c0:c0*Math.pow(R,k),inc:i0*Math.pow(Q,k),g,need:5}));const e=new Eco(items),un=[],buys=[];let t=0,n=0,gap=0,mg=0,lastBuy=0;const dt=.1,tot=[];
 while(t<mins*60){e.tick(dt);t+=dt;if(press&&t<150&&Math.round(t*10)%3===0)e.gain(Math.max(c0*.12,e.rate*.12)*press);for(let q=0;q<2;q++){const i=e.target();if(e.money>=e.cost(i)){const r=e.buy(i);n++;mg=Math.max(mg,t-lastBuy);lastBuy=t;if(r.first)un.push(Math.round(t));}}if(Math.round(t*10)%50===0)tot.push([Math.round(t),e.total]);if(un.length===N&&e.lv[N-1]>=60)break;}
 return {un,n,mg,t:t/60,lv:e.lv.join('/'),tot,e};}
if(require.main===module)for(const [c0,R,i0,Q,g] of [[10,7,.6,5.2,1.09],[10,8,.6,5.6,1.09],[10,8,.6,5.4,1.1],[10,9,.6,6,1.1]]){const r=run(24,c0,R,i0,Q,g,90,1);console.log(`R${R} Q${Q} g${g}`,r.un.join(' '),'| presses',r.n,'longest wait',r.mg.toFixed(0)+'s','end',r.t.toFixed(0)+'min',r.lv.slice(0,60),'total',r.e.total.toExponential(1));}
module.exports=run;
