const {ST}=Fair;const w=scene(122,18,-4);const mk=(k,v,x,z)=>{const s=ST[k],o={t:s.n,a:s.a,b:s.b,bg:s.bg,fg:s.fg,food:s.food,dish:s.dish,k};w.add(FairArt[FairArt.KIND[s.d]](o,v),x,0,z);w.lamp(x,0,z+10,[1,.72,.42],40,{k:.62});};
mk(0,3,0,0);mk(1,2,45,0);mk(3,1,-45,2);mk(2,2,0,-62);mk(4,2,45,-60);
R.S.am=[.5,.5,.72];w.lights();R.begin();w.draw();
const L=[[3,-12,14,Math.PI,'stand'],[7,-4,15,Math.PI,'stand',{r:-1.2}],[12,6,16,Math.PI,'stand'],[21,16,24,0,'walk'],[30,-18,28,Math.PI/2,'walk'],[41,6,34,0,'cheer'],[17,30,17,Math.PI,'stand'],[52,38,15,Math.PI,'stand'],[60,46,16,Math.PI,'stand',{r:-1.2}],[33,28,32,-Math.PI/2,'walk'],[45,40,38,Math.PI/2,'walk'],[28,-30,20,Math.PI/2,'walk'],[70,-6,44,Math.PI/2,'walk'],[81,18,46,-Math.PI/2,'walk'],[90,-40,16,Math.PI,'stand'],[101,58,28,-Math.PI/2,'walk']];
for(const q of L)ppl(...q);const ck=Folk.person({cut:'short',wear:'tee',apron:1,hat:'chef'});for(const[x,z,i]of[[-2,-4.6,1],[43,-4.6,2]]){const q=Folk.POSE.cook(i);R.put(ck,x,2.2,z,0,{a:q.a,b:q.b,pal:Folk.look(i*31).pal});}
const D=[[0,1],[1,0],[0,-1],[-1,0]];const h=FairArt.thing(FairArt.hold.fry(),[],{all:1});R.put(h,-4+3.2,7.6,15-4.6,0);
R.end(w.list);return [R.tri,R.px];
