const T=performance.now();const w=scene(420,0,60);R.S.am=[.86,.86,.9];R.S.gr=[.5,.48,.5];R.S.sunC=[.62,.58,.5];R.S.dark=0;R.S.win=0;R.S.pow=1;w.nightK=0;w.lights();R.begin();const info=[];
const I=IsleArt;R.sync=1;const at=(X,Y)=>[(X+Y/.643)/2,(Y/.643-X)/2];
['zoo','mall','stad','wheel','uni','port','dome','lift'].forEach((k,n)=>{const [x,z]=at((n%4-1.5)*100,(n/4|0)*92-40);try{const t0=performance.now(),m=I.PUB[k](3,0),t1=performance.now();const th=new GPU.Thing([[m,0]],{});R.put(th,x,0,z);info.push(k+':'+(t1-t0|0)+'/'+(performance.now()-t1|0));}catch(e){info.push(k+'!! '+e.message+e.stack.slice(0,300))}});
const row=(L,Y,sp)=>L.forEach(([f,yaw,y,s],n)=>{const [x,z]=at((n-(L.length-1)/2)*sp,Y);try{let t=f();if(t instanceof VX.Vx)t=new GPU.Thing([[t,0]],{all:1});R.put(t,x,y||0,z,yaw||0,{s:s||1,all:1});}catch(e){info.push(Y+':'+n+'!! '+e.message+e.stack.slice(0,200))}});
const M=I.M;row([0,1,2,3,4,5,6].map(i=>[()=>M.car(i),i*.8]).concat([[()=>M.bus(),.6],[()=>M.clean(),.6],[()=>M.truck(),.6],[()=>M.rider(1),.6],[()=>M.train(0,1),.8],[()=>M.train(0,0),.8]]),118,26);
row([[()=>M.ship(0),.8,0],[()=>M.balloon(0),0,0],[()=>M.calf(),.6,8],[()=>M.blades(),0,8],[()=>I.W.t(0)],[()=>I.W.p(1)],[()=>I.W.o(1)],[()=>I.W.s()],[()=>I.W.r(0)]],170,44);
row([[()=>I.lampR()],[()=>I.treeR(0)],[()=>I.treeR(1)],[()=>I.treeR(2)],[()=>I.light3()],[()=>I.stopR()],[()=>I.W.g(1)],[()=>I.W.g(3)],[()=>I.sail(26)],[()=>M.cloud(1),0,0,1]],206,40);
R.end(w.list);return [performance.now()-T|0,R.tri,info.join(' ')];
