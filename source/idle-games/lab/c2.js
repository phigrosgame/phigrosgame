const w=scene(172,0,20);R.S.am=[.86,.86,.9];R.S.gr=[.5,.48,.5];R.S.sunC=[.62,.58,.5];R.S.dark=0;R.S.win=0;w.nightK=0;w.lights();R.begin();const info=[];
const I=IsleArt;const L=[['house',0,0],['house',1,1],['house',2,2],['shop',0,0],['shop',1,1],['shop',2,4],['house',0,2],['house',1,4],['shop',3,3]];
L.forEach(([k,l,v],n)=>{const X=(n%3-1)*46,Y=(n/3|0)*44-22,x=(X+Y/.643)/2,z=(Y/.643-X)/2;try{const th=new GPU.Thing([[I.make[k][l](v),0]],{});R.sync=1;R.put(th,x,0,z);}catch(e){info.push(k+l+e.message)}});
for(let i=0;i<6;i++)ppl(i+3,(-60+i*22+80)/2,(80+60-i*22)/2,.6*i,'stand');
R.end(w.list);return info.join(' ');
