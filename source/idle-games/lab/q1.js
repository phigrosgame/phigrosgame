const {ST}=Fair;const o=[];const mk=(k,v)=>{const s=ST[k];return FairArt[FairArt.KIND[s.d]]({t:s.n,a:s.a,b:s.b,bg:s.bg,fg:s.fg,food:s.food,dish:s.dish,k},v)};
const T={stall:mk(0,3),booth:mk(6,3),person:Folk.body(0),person2:Folk.body(1),flats:new GPU.Thing([[FairArt.B.flats(1,60,45,6,.5),0]],{}),food:new GPU.Thing([[FairArt.F.chicken(),0]],{})};
for(const k in T){const t=T[k];const r=[];for(const m of [4,2,1]){VX.dbg=m;r.push(VX.mesh(t.parts,{all:t.o.all}).n);}VX.dbg=0;o.push(k+' '+r.join(' '));}
return o.join(' | ');
