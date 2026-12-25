window.scene=function(vw,cx,cy,opt={}){go(innerWidth,innerHeight,devicePixelRatio,opt.k);const w=new GPU.World(R,-120,-120,240,240);
const gw=1080,gt=new Uint8Array(gw*gw*4);for(let z=0;z<gw;z++)for(let x=0;x<gw;x++){const i=(z*gw+x)*4,e=x%24===0||z%24===0,n=VX.rnd(x>>1,z>>1,2),k=(e?.62:.9+((x/24|0)+(z/24|0)&1)*.08)+n*.06;gt[i]=150*k;gt[i+1]=122*k;gt[i+2]=128*k;gt[i+3]=255;}
R.floor(gw,gw,gt,-120,-120,1/3);R.cam(cx,cy,vw/innerWidth,innerWidth/2,innerHeight/2);R.S.am=[.5,.5,.78];R.S.gr=[.3,.26,.4];R.S.sunC=[.42,.42,.6];return w;};
window.ppl=function(i,x,z,yaw,pose,o){const l=Folk.look(i),q=Folk.POSE[pose||'stand'](i,o);R.put(l.m,x,q.y,z,yaw,{a:q.a,b:q.b,pal:l.pal});R.blob(x,z,3.4,.5);};
