const DD=[['原味雞排','cutlet','#d8923a'],['起司雞排','cutlet','#d8923a','#ffd84a'],['甘梅薯條','fries','#c878c8'],['大雞腿','leg','#b8682c']];
const w=scene(118,-6,-2),T=performance.now();const o={t:'雞排',a:'#e8504a',b:'#fff4e4',bg:'#d82a2a',fg:'#fff07a',food:'chicken',dish:DD};
w.add(FairArt.stall(o,1),0,0,0);w.lamp(0,0,8,[1,.76,.46],34,{k:.9});w.lights();R.begin();w.draw();const T1=performance.now();
ppl(3,-10,14,Math.PI,'stand');ppl(7,-3,16,Math.PI,'stand',{r:-1.2});ppl(12,8,20,Math.PI/2,'walk');ppl(21,20,24,0,'walk');ppl(30,-16,30,Math.PI/2,'walk');ppl(41,4,34,0,'cheer');ppl(5,-4,-4.4,0,'cook');
R.end(w.list);return [T1-T|0,performance.now()-T1|0,R.tri,R.px];
