go(innerWidth,innerHeight,devicePixelRatio);
const w=new GPU.World(R,-80,-80,160,160),T=performance.now();
const gw=720,gt=new Uint8Array(gw*gw*4);for(let z=0;z<gw;z++)for(let x=0;x<gw;x++){const i=(z*gw+x)*4,e=x%24===0||z%24===0,n=VX.rnd(x>>1,z>>1,2),k=(e?.62:.9+((x/24|0)+(z/24|0)&1)*.08)+n*.06;gt[i]=150*k;gt[i+1]=122*k;gt[i+2]=128*k;gt[i+3]=255;}
R.floor(gw,gw,gt,-80,-80,1/3);
w.lamp(20,0,30,[1,.76,.46],60,{k:1});w.lamp(50,0,0,[1,.5,.3],50,{k:.8});
R.cam(0,20,120/innerWidth,innerWidth/2,innerHeight/2);R.S.am=[.5,.5,.78];R.S.gr=[.3,.26,.4];R.S.sunC=[.42,.42,.6];
w.lights();R.begin();
for(let i=0;i<28;i++){const x=(i%7)*14-20+(i/7|0)*3,z=(i/7|0)*17-14-(i%7)*3,l={j:i,m:Folk.body(i),pal:Folk.look(i*13+i).pal};const o=i%4===1?Folk.POSE.walk(i):i%4===2?Folk.POSE.stand(i,{r:-1.2}):i%4===3?Folk.POSE.cheer(i):Folk.POSE.stand(i);R.put(l.m,x,o.y,z,i%5===4?Math.PI/2:i%5===3?.4:0,{a:o.a,b:o.b,pal:l.pal});R.blob(x,z,3.4,.5);}
R.end(w.list);return [performance.now()-T|0,R.tri,R.px];
