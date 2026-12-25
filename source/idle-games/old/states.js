// play the real price list in Node and keep the state at the middle and end of every stage
const {Eco}=require('./kit.js');const fs=require('fs');const s=fs.readFileSync('space.js','utf8');
const AT=eval(s.match(/const AT = (\[.*?\]);/)[1]),START=eval(s.match(/const START = (\[.*?\])/)[1]),STG=eval(s.match(/const STG = (\[.*?\]);/)[1]);
const m=s.match(/c0: (\d+) \* (\S+) \*\* k, inc: (\S+) \* (\S+) \*\* k/);const [c0,R,i0,Q]=m.slice(1).map(Number);
let stage=0;const items=STG.map((g,k)=>({c0:c0*R**k,inc:i0*Q**k,need:5,when:()=>stage>=STG[k]}));const e=new Eco(items);e.money=c0;
const li=t=>{let i=0;while(i<AT.length-1&&t>=AT[i+1])i++;return i;};let t=0,n=0,un=[],st=[],gap=0,mg=0;const out=[];let last=-1;
while(t<5000){e.tick(.1);t+=.1;if(t<150&&Math.round(t*10)%3===0)e.gain(Math.max(c0*.12,e.rate*.12));for(let q=0;q<2;q++){const i=e.target();if(e.money>=e.cost(i)){const r=e.buy(i);n++;mg=Math.max(mg,t-gap);gap=t;if(r.first)un.push([r.i,Math.round(t)]);}}
 const L=li(e.total);let g=0;for(let k=0;k<START.length;k++)if(L>=START[k])g=k;if(g>stage){stage=g;st.push([g,Math.round(t)]);}if(L!==last){last=L;out.push({li:L,stage,t:Math.round(t),money:e.money,total:e.total*1.02,lv:[...e.lv]});}if(L===AT.length-1)break;}
fs.writeFileSync('states.json',JSON.stringify(out));console.log('items',un.map(x=>x.join('@')).join(' '));console.log('stages',st.map(x=>x.join('@')).join(' '),'end',(t/60).toFixed(1)+'min presses',n,'longest wait',mg.toFixed(0));console.log('lads',out.map(o=>o.li+'@'+o.t).join(' '));
