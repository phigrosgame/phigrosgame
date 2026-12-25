// ---------- 畫面、聲音、介面 ----------
const $=q=>document.querySelector(q),SPD=+((location.hash.match(/t=(\d+)/)||[])[1]||1);
const GN={Bslime:'史萊姆王',Bmush:'大蘑菇',Bbone:'骷髏隊長',Bmimic:'貪吃寶箱',Bgolem:'石頭巨人',Beye:'飛天大眼',Bdrake:'紫龍',Bboss:'怪物公司老闆',Bdragon:'火龍',Bghost:'大幽靈',Bbat:'蝙蝠女王'};
let AT={},RM,nb=$('#cv'),nx=nb.getContext('2d',{alpha:false}),cv=$('#cl'),cx=cv.getContext('2d'),VW=260,VH=300,SC=3,DPR=1;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
function img(src){return new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=src;});}
function hue(px,k){for(let i=0;i<px.length;i+=4){if(!px[i+3])continue;let r=px[i],g=px[i+1],b=px[i+2];const mx=Math.max(r,g,b),mn=Math.min(r,g,b),sat=mx-mn,lit=mx>215&&sat>90; // 發光的地方另外上色
 if(k===3){const l=(r*.3+g*.5+b*.2)/255;if(lit){px[i]=255;px[i+1]=50;px[i+2]=70;}else{px[i]=26+l*150;px[i+1]=20+l*120;px[i+2]=40+l*170;}continue;}
 if(lit){const c=k===1?[120,240,255]:[255,190,70];px[i]=c[0];px[i+1]=c[1];px[i+2]=c[2];continue;}if(sat<26)continue;const a=k===1?[b*.9,r*.6+g*.2,g*.5+b*.7]:[r*.4+b*.2,g*.5+b*.5,r*.6+g*.6];px[i]=a[0];px[i+1]=a[1];px[i+2]=a[2];}}
function variant(src,fn){const c=mk(src.width,src.height),x=c.getContext('2d');x.drawImage(src,0,0);fn(x,c);return c;}
async function assets(){const a=await img(A_PNG),b=await img(M_PNG),r=await img(R_PNG);AT[0]=[variant(a,()=>{}),variant(b,()=>{})];RM=variant(r,()=>{});
 for(const k of[1,2,3])AT[k]=[AT[0][0],variant(b,(x,c)=>{const d=x.getImageData(0,0,c.width,c.height);hue(d.data,k);x.putImageData(d,0,0);})];
 const sol=(q,col)=>variant(q,(x,c)=>{x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,c.width,c.height);});
 AT.b=[variant(a,(x,c)=>{x.globalCompositeOperation='source-atop';x.fillStyle='rgba(20,13,44,.6)';x.fillRect(0,0,c.width,c.height);}),AT[0][1]];
 AT.s=[sol(a,'#05030c'),sol(b,'#05030c')];
 AT.w=[sol(a,'#fff'),sol(b,'#fff')];AT.i=[AT[0][0],sol(b,'#8fd0ff')];AT.k=[AT[0][0],sol(b,'#0c0818')];}
const pg=(m,at)=>(at||AT[0])[m[6]|0];
function sp(n,x,y,o){const m=A_JSON[n];if(!m)return;o=o||{};const at=pg(m,o.at),k=o.k||1;x=Math.round(x);y=Math.round(y);if(o.a!=null)nx.globalAlpha=o.a;
 if(o.fl){nx.setTransform(-1,0,0,1,x,0);nx.drawImage(at,m[0],m[1],m[2],m[3],m[4]*k,y+m[5]*k,m[2]*k,m[3]*k);nx.setTransform(1,0,0,1,0,0);}
 else nx.drawImage(at,m[0],m[1],m[2],m[3],x+Math.round(m[4]*k),y+Math.round(m[5]*k),m[2]*k,m[3]*k);if(o.a!=null)nx.globalAlpha=1;}
function rm(n,x,y){const m=R_JSON[n];nx.drawImage(RM,m[0],m[1],m[2],m[3],x,y,m[2],m[3]);}
function icon(c,n,o){const m=A_JSON[n],x=c.getContext('2d'),W=c.width,H=c.height;x.imageSmoothingEnabled=false;x.clearRect(0,0,W,H);if(!m)return;const at=pg(m,o&&o.at);if(/^(rec|[a-z]+[012])_\d$/.test(n)&&!m[6]){x.drawImage(at,m[0],m[1],m[2],m[3],Math.round(W*.42)+m[4],H-3+m[5],m[2],m[3]);return;}
 const k=Math.max(m[2]>W||m[3]>H?Math.min(W/m[2],H/m[3]):1,Math.floor(Math.min(W/m[2],H/m[3])));x.drawImage(at,m[0],m[1],m[2],m[3],Math.floor((W-m[2]*k)/2),Math.floor((H-m[3]*k)/2),m[2]*k,m[3]*k);}
const LB=new Map();let skyC=null;
function size(){const v=$('#view'),w=v.clientWidth,h=v.clientHeight;DPR=Math.min(3,window.devicePixelRatio||1);const W=Math.round(w*DPR),H=Math.round(h*DPR);SC=Math.max(1,Math.floor(W/232));VW=Math.ceil(W/SC);VH=Math.ceil(H/SC);cv.width=W;cv.height=H;nb.width=VW;nb.height=VH;nb.style.width=VW*SC/DPR+'px';nb.style.height=VH*SC/DPR+'px';nx.imageSmoothingEnabled=false;skyC=null;LB.clear();OX=Math.floor((VW-RW)/2);}
let OX=20,cam=0,camT=0,camHold=0,camMode=0,shake=0,P=[],TX=[],now=0;
const FHt=64,GR=30;
const GLW={};let chS=null,dirtyT=0;
const top_=f=>VH-GR-f*FHt+cam; // 第 f 層畫面上緣
const hudN=()=>94*DPR/SC;
function camAuto(){const want=(S.f+.32)*FHt+GR+hudN()-VH;return Math.max(0,want);}
// 聲音
let AC=null,snd=1,mus=1,lastS={},mt=0,mi=0;
function au(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();loadSnd();}
function tone(f,d,ty,v,sl,dl){if(!AC)return;const t=AC.currentTime+(dl||0),o=AC.createOscillator(),g=AC.createGain();o.type=ty||'square';o.frequency.setValueAtTime(f,t);if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(30,f*sl),t+d);g.gain.setValueAtTime(v||.04,t);g.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.02);}
function sfx(k){if(!snd||!AC)return;const t=performance.now();{const m={hit:['light',90],shot:['light',120],ko:['ko',180],tap:['swish',60],slam:['boomb',250],warn:['warn',400],cannon:['thud',80],bolt:['swish',120]}[k];if(m){hitS(m[0],m[1]);return;}}const gap={hit:70,coin:80,tap:35,shot:90,ko:140}[k]||0;if(gap&&t-(lastS[k]||0)<gap)return;lastS[k]=t;
 const seq=(a,d,ty,v,gp)=>a.forEach((f,i)=>tone(f,d,ty,v,0,i*gp));
 ({tap:()=>tone(420+Math.random()*120,.07,'square',.03,1.5),hit:()=>tone(170+Math.random()*60,.05,'square',.014,.6),coin:()=>{tone(1050+Math.random()*200,.05,'square',.014);tone(1500,.08,'square',.012,0,.045);},shot:()=>tone(700,.06,'triangle',.02,.5),ko:()=>tone(300,.14,'triangle',.025,.5),
  buy:()=>seq([520,780],.08,'square',.03,.05),evo:()=>seq([392,523,659,784,1047],.16,'square',.04,.08),room:()=>seq([196,262,330,392,523],.18,'triangle',.08,.09),clear:()=>seq([523,659,784],.12,'square',.03,.07),
  chest:()=>seq([330,392,494,587,740,988],.18,'square',.04,.09),slam:()=>tone(90,.35,'sawtooth',.09,.4),warn:()=>tone(240,.18,'square',.03,1.3),rush:()=>seq([392,392,523,659,784,1047],.14,'sawtooth',.045,.07),win:()=>seq([523,659,784,1047,784,1047,1319],.24,'square',.05,.14),bolt:()=>tone(1400,.2,'sawtooth',.04,.1),cannon:()=>tone(140,.2,'square',.05,.4),no:()=>tone(160,.08,'square',.03)}[k]||(()=>{}))();}
const SB={};let MSRC=null,MG=null,MIX=null,sndL=0;
function out(){if(!MIX){MIX=AC.createDynamicsCompressor();MIX.threshold.value=-14;MIX.ratio.value=5;MIX.attack.value=.003;MIX.release.value=.15;MIX.connect(AC.destination);}return MIX;}
function loadSnd(){if(sndL||!AC)return;sndL=1;for(const k in SND){const b=atob(SND[k]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);AC.decodeAudioData(u.buffer,x=>{SB[k]=x;},()=>{});}}
function play(k,v,r){const b=SB[k];if(!b||!AC||AC.state!=='running')return;const n=AC.createBufferSource(),g=AC.createGain();n.buffer=b;n.playbackRate.value=(r||1)*(.95+Math.random()*.1);g.gain.value=v*.42;n.connect(g);g.connect(out());n.start();}
const one=a=>a[Math.random()*a.length|0];
const FXS={slash:()=>play(one(['a0','a1','a2']),.3),thud:()=>play(one(['b0','b1']),.34),punch:()=>play(one(['c0','c1']),.3),light:()=>play(one(['d0','d1']),.24),swish:()=>play(one(['s0','s1']),.12),crit:()=>{play(one(['a0','a1','a2']),.42,.85);play('b0',.3,.9);},die:()=>play(one(['b0','b1']),.34,1.15),boomb:()=>play('big',.6),ko:()=>play('ko',.26),warn:()=>play('warn',.5)};
const hitS=(k,gap)=>{if(!snd||!AC)return;const t=performance.now();if(t-(lastS['x'+k]||0)<gap)return;lastS['x'+k]=t;FXS[k]();};
const vib=n=>{if(S.novib||!navigator.vibrate)return;const t=performance.now();if(t-(lastS.vb||0)<70&&n<20)return;lastS.vb=t;try{navigator.vibrate(n);}catch(e){}};
let slowT=0,frz=0,frzL=0;
// 背景音樂：一整段錄好的，頭尾接起來一直放
const MLEN=30.47619;
function music(){if(!AC||!SB.m8)return;const on=mus&&!document.hidden;if(on&&!MSRC){MG=AC.createGain();MG.gain.value=0;MG.connect(AC.destination);MSRC=AC.createBufferSource();MSRC.buffer=SB.m8;MSRC.loop=true;MSRC.loopStart=.1;MSRC.loopEnd=.1+MLEN;MSRC.connect(MG);MSRC.start(0,.02);MG.gain.setTargetAtTime(.55,AC.currentTime,.6);}else if(!on&&MSRC){try{MSRC.stop();}catch(e){}MSRC=null;}}
// 特效
const fpos=(f,x)=>[OX+wx(f,x),(f-1)*FHt+FHt]; // 回傳世界座標：y 是樓層上緣高度
const add=o=>{if(P.length<130)P.push(o);};
const txt=(s,x,wy,c,z,l)=>{if(TX.length<16)TX.push({s,x,y:wy,c,z:z||12,t:0,l:l||.8});};
const FEET=51;
function dust(x,wy,n,c){n=Math.min(n,8);for(let i=0;i<n;i++)add({k:'d',x,y:wy,vx:(Math.random()-.5)*70,vy:Math.random()*50,g:-120,t:0,l:.35+Math.random()*.3,c:c||'#e8dcc8',s:1+Math.random()*2.4});}
function events(){const vis=f=>{const y=top_(f);return y>-90&&y<VH+30;};
 for(const e of EV){const f=e.f||(e.u&&e.u.f);let x,wy;if(f){[x,wy]=fpos(f,e.m?e.m.x:e.u?e.u.x:e.x||100);wy-=FEET;}
  switch(e.t){
  case'crit':if(vis(f)){e.m.cf=(e.m.cf||0)+e.d;hitS('crit',150);if(P.length<60)add({k:'u',x,y:wy+16,t:0,l:.16,c:'#ffb03a',r:17,s:Math.random()*3});}break;
  case'ik':if(vis(f)&&TX.length<8)txt('秒殺',x,wy+38,'#ff6a8a',15,.7);break;
  case'boom2':if(vis(f)&&P.length<100){add({k:'r',x,y:wy+8,t:0,l:.18,c:'#ffb04a',r:Math.min(26,e.r*.45)});hitS('thud',110);dust(x,wy+6,4,'#ffcf7a');}break;
  case'mhit':if(vis(f)&&P.length<100){const ux=OX+wx(f,e.u.x);add({k:'u',x:ux,y:wy+12,t:0,l:.13,c:'#ff8a8a',r:9,s:Math.random()*3});hitS('punch',130);}break;
  case'frog':if(vis(f)){dust(x,wy+10,10,'#8ff07a');txt('變青蛙',x,wy+36,'#8ff07a',13,.9);}break;
  case'tp':if(vis(e.u.f))dust(OX+wx(e.u.f,e.u.x),wy+10,5,'#5a6ac8');break;
  case'med':txt('獎牌 +'+e.n,e.big?VW/2:x,e.big?cam+VH*.5:wy+40,'#ffe27a',e.big?20:14,1.6);sfx('coin');break;
  case'iron':if(vis(f))for(let i=0;i<Math.min(5,1+e.n/8);i++)add({k:'e',x:x+(Math.random()-.5)*10,y:wy+16,vx:(Math.random()-.5)*90,vy:80+Math.random()*50,g:-330,fl:wy+Math.random()*6-3,t:0,l:.9});break;
  case'ach':toast(`成就「${e.n}」${e.i} 級！獎牌 +${e.r}`);sfx('clear');log('H');break;
  case'mklv':toast(`${SPC[e.k].n}研究 ${e.l} 級：打牠更痛、錢更多`);sfx('clear');break;
  case'open':toast('開放：'+e.n);sfx('evo');break;
  case'mile10':txt(`新高 ${Math.floor(e.f/100)*100} 層！全部能力 ×1.4`,VW/2,cam+VH*.5,'#6fe0d0',19,2.2);break;
  case'lord':sfx('win');shake=9;toast('塔主倒了！');log('W');for(let i=0;i<24;i++)setTimeout(()=>dust(OX+Math.random()*RW,e.f*FHt-10-Math.random()*50,3,['#ffd84a','#ec4a5f','#6fe0d0','#fff'][i&3]),i*30);break;
  case'star':toast(`${SPC[e.m.k].n}店長做久了，升到 ${e.m.s} 星！`);sfx('evo');break;
  case'phase':setNews(PH[e.p].n+'了：'+PH[e.p].d,1);break;
  case'weather':if(S.top>=40)setNews('天氣變了，'+WT[e.k].n+'：'+WT[e.k].d,1);break;
  case'auto':{const c=CLS[e.i];toast(c.n+(e.r.first?'加入！':e.r.tal>=0?`學會「${c.t[e.r.tal*2+(S.tal[e.i][e.r.tal]?1:0)][0]}」`:'換新裝備！'));sfx('evo');break;}
  case'box':toast('開寶箱：'+REL[e.k].n+(S.rel[e.k]>1?` ${S.rel[e.k]} 級`:''));sfx('chest');break;
  case'oddr':toast(e.t);break;
  case'found':toast(`發現 ${e.n} 間新怪店`);sfx('chest');break;
  case'miss':if(vis(f)&&TX.length<2)txt('閃開',x,wy+34,'#b8a8e0',11,.5);break;
  case'split':if(vis(f))dust(x,wy+8,10,'#8ff0b0');break;
  case'rise':if(vis(f)){txt('又爬起來了',x,wy+36,'#a8ffc8',12,.9);dust(x,wy+4,8,'#a8ffc8');}break;
  case'grow':if(vis(f)){txt('長大了',x,wy+36,'#ffd84a',12,.8);dust(x,wy+4,6,'#ffb0a0');}break;
  case'crash':if(vis(f)){sfx('slam');shake=Math.max(shake,2);dust(x,wy+10,10,'#d8f4ff');}break;
  case'rock':if(vis(f)){add({k:'o',x:OX+wx(f,e.x),y:wy,t:0,l:.42});}break;
  case'scan':if(vis(f))add({k:'l',x:OX,y:wy+12,t:0,l:.8,w:1,c:'#ff5a7a'});break;
  case'sweep':if(vis(f)){sfx('bolt');add({k:'l',x:OX,y:wy+12,t:0,l:.3,w:9,c:'#ff7ab8'});}break;
  case'wheel':txt('輪盤轉到：'+e.n,VW/2,f*FHt-20,'#ffd84a',18,1.8);sfx('chest');break;
  case'join':if(e.f){const[X,Y]=fpos(e.f,120);add({k:'j',x:X,y:Y-FEET,t:0,l:2.2,n:e.m.k+'_'});}toast(SPC[e.m.k].n+(e.m.s>1?` ${e.m.s} 星`:'')+'來上班了！');sfx('evo');pop=1;break;
  case'shop':shopFx(e);break;
  case'chend':if(chS)chS.t=1.1;break;
  case'chmile':toast(`連爆 ${e.n}！國王聽到了，送來寶箱`);sfx('win');log('X'+e.n);shake=6;break;
  case'king':if(e.ok){toast('國王看得超開心！送你兩個寶箱');sfx('win');}else toast('時間到，國王打個呵欠走了');break;
  case'odd':sfx('warn');break;
  case'door':doorAt=now+1.3;break;
  case'enter':{const q=e.k.split('+');setNews(q.map(k=>REG[k].n+'：'+REG[k].r).join('；'),1);sfx('rush');break;}
  case'quake':shake=Math.max(shake,3);break;

  case'tap':{sfx('tap');hitS('thud',60);const X=OX+wx(f,e.x),Y=f*FHt-FEET;TF.push({x:X,y:Y,c:e.ty==null?Y+e.z+14:e.ty,z:e.z,t:0,nw:e.nw,m:e.mt?[OX+wx(e.mf,e.mt.x),e.mf*FHt-FEET+14]:null,r:Math.random()*6});if(TF.length>10)TF.shift();break;}
  case'poof':if(vis(f)&&P.length<100)for(let i=0;i<4;i++)add({k:'d',x:x+(Math.random()-.5)*10,y:wy+4+Math.random()*18,vx:0,vy:30,g:0,t:0,l:.25,c:'#9ad8ff',s:2});break;
  case'sw':if(vis(f))swing(e,x,wy);break;
  case'hit':if(vis(f)&&e.src>=20&&P.length<90&&now-(e.m.sT||0)>.1&&(e.m.sT=now))add({k:'s',x:x+(Math.random()-.5)*16,y:wy+8+Math.random()*18,t:0,l:.12});break;
  case'kill':if(vis(f)){fling(e.m,f,x,wy);dust(x,wy+10,e.m.b?8:4,'#fff');const n=C.skn>3?1:e.big?7:e.m.b?9:2;for(let i=0;i<n;i++)add({k:'c',x:x+(Math.random()-.5)*8,y:wy+14,vx:(Math.random()-.5)*110,vy:60+Math.random()*80,g:-330,fl:wy+Math.random()*8-4,t:-Math.random()*.1,l:.75+Math.random()*.4,big:e.big});if(e.m.b||e.big)txt('+'+fmt(e.g),x,wy+44,'#ffd84a',e.big?17:20,1.3);if(e.m.b&&!(C.skn>2)){shake=e.m.b>1?8:4;slowT=e.m.b>1?.8:.12;hitS('boomb',100);vib(60);for(let i=0;i<3;i++)add({k:'r',x,y:wy+14,t:-i*.08,l:.4,c:['#fff','#ffd84a','#ff7a3a'][i],r:40+i*18});}}break;
  case'shot':if(vis(f)){sfx('shot');const x1=OX+wx(f,e.m.x),x0=OX+wx(f,e.u.x);add({k:'p',x:x0,y:wy0(e.u)+13,x1,y1:wy0(e.m)+12,t:0,l:.16,c:PCO[e.u.c]||'#fff0a0',w:e.c===1?1:3,b:e.c===3});if(e.c===5&&TX.length<18)txt('♪',x1*.3+x0*.7,wy+34,['#ffd84a','#6fe0d0','#ff9ad0'][Math.floor(Math.random()*3)],15,.8);}break;
  case'ko':if(P.length<110){if(e.u.c!==-1||P.length<50)sfx('ko');add({k:'k',x,y:wy,vx:(right(f)?-1:1)*(30+Math.random()*40),vy:120,g:-260,t:0,l:.8,n:sprN(e.u,0),fl:!right(f)});}break;
  case'phx':add({k:'r',x,y:wy+10,t:0,l:.4,c:'#ffa03a',r:18});break;
  case'boom':add({k:'r',x,y:wy+10,t:0,l:.35,c:'#ff7a3a',r:40});dust(x,wy+8,10,'#ffb04a');break;
  case'leave':if(vis(f)){const n=sprN(e.u,3),d=right(f)?1:-1;add({k:'y',x,y:wy,t:0,l:e.u.c<0?.12:.26,hv:e.u.c>=0,n,fl:(e.u.fc||1)*d<0});}break;
  case'burst':buS={n:e.n,t:.7};if(e.n%3===1){sfx('tap');if(e.n<60)shake=Math.max(shake,2);}if(P.length<60)add({k:'l',x:OX,y:e.f*FHt-30,t:0,l:.18,w:20,c:'#ffb03a'});break;
  case'burstend':sfx('evo');toast(`一口氣衝破 ${e.n} 層！`);log('Q'+e.n);break;
  case'clear':if(!(C.skn>2)){dust(OX+RW/2,e.f*FHt-20,8,'#ffe27a');}if(e.f%BL===0)logf(e.f);break;
  case'seal':sfx('evo');shake=6;toast(`封印 ${e.n} 級！第 ${e.f} 層以下不再出怪`);break;
  case'camp':sfx('room');break;
  case'warn':sfx('warn');break;
  case'slam':if(vis(f)){hitS('boomb',250);vib(25);shake=6;for(let i=0;i<14;i++)dust(x+(Math.random()-.5)*90,wy+2,1,'#ffcf9a');add({k:'r',x,y:wy+4,t:0,l:.3,c:'#ff5a4a',r:56,flat:1});}break;
  case'rush':sfx('rush');shake=3;break;
  case'cannon':setTimeout(()=>sfx('cannon'),e.i*90);add({k:'p',x:VW/2+(Math.random()-.5)*80,y:-cam-20+cam*2,x1:x,y1:wy+12,t:-e.i*.09,l:.35,c:'#2a2440',w:7,boom:1,from:1});break;
  case'beam':if(vis(f))add({k:'b',x,y:wy,t:0,l:.3});break;
  case'bolt':if(vis(f)){sfx('bolt');add({k:'z',x,y:wy,t:0,l:.22,j:[0,1,2,3,4,5].map(()=>(Math.random()-.5)*16)});}break;
  case'fire':drg={f,t:.35,x};if(vis(f))for(let i=0;i<10;i++)add({k:'d',x:x+(Math.random()-.5)*20,y:wy+10+Math.random()*10,vx:(Math.random()-.5)*30,vy:20+Math.random()*30,g:0,t:-i*.02,l:.35,c:i%2?'#ffb02a':'#ff6a3a',s:3});break;
  case'cat':txt('招財貓 +'+fmt(e.g),VW/2,cam+VH*.45,'#ffd84a',15,1.2);sfx('coin');break;
  case'lv':break;
  }}
 EV.length=0;}
const PCO={1:'#8aff7a',4:'#8ae8ff',6:'#ffe27a',7:'#ffd84a',9:'#ffa030',10:'#6affa0',11:'#b0ff4a',12:'#5ae0ff',14:'#fff0a0','-5':'#5ae0ff'};let buS=null;
const wy0=o=>(o.f||S.f)*FHt-FEET-(o.ln-.5)*12;
let pop=0,doorAt=0;
const SCL=[0,2,4,7,9,12,14,16,19,21,24];
let sfT=0;
function shopFx(e){const i=e.i,col=SPC[e.k].c;GLW[i]=.45;chS={n:e.n,t:.7,k:e.k};if(snd&&AC){const q=SCL[Math.min(SCL.length-1,(e.n-1)%11)]+(e.n>11?5:0);tone(330*Math.pow(2,q/12),.13,'square',.026);tone(660*Math.pow(2,q/12),.1,'sine',.02,0,.03);}
 const f=e.f,y=top_(f);if(y<-90||y>VH+30)return;const[x,Y]=fpos(f,e.x),wy=Y-FEET,sx=OX-4,w0=VH-GR+cam-(VH*.35+(i%7)*26);add({k:'q',x:sx,y:w0,x1:x,y1:wy+14,t:0,l:.13,c:col});
 if(now-sfT<.4&&now>=sfT)return;sfT=now;
 if(e.k==='bat')for(let j=0;j<1;j++)add({k:'h',n:'bat_'+(j%3),x:x-30+j*10,y:wy+30,x1:x,y1:wy+10+j*4,t:-j*.05,l:.3,at:0});
 else if(e.k==='slime')dust(x-10,wy+8,7,col);
 else if(e.k==='mush'){add({k:'r',x:x-20,y:wy+10,t:0,l:.4,c:col,r:26});}
 else if(e.k==='ghost')for(let j=0;j<1;j++)add({k:'g',n:'ghost_3',x:x+(right(f)?-22:22),y:wy,t:-j*.08,l:.6});
 else if(e.k==='mimic')for(let j=0;j<6;j++)add({k:'c',x:x+(Math.random()-.5)*20,y:wy+20,vx:(Math.random()-.5)*130,vy:70+Math.random()*80,g:-330,fl:wy+Math.random()*8-4,t:0,l:.7,big:0});
 else if(e.k==='golem')for(let j=0;j<16;j++)dust(OX+20+j*11,wy+1,1,'#d8ccb8');
 else if(e.k==='eye')add({k:'l',x:OX,y:wy+12,t:0,l:.25,w:7,c:col});
 else if(e.k==='dragon'){add({k:'r',x,y:wy+10,t:0,l:.35,c:'#ff7a3a',r:44});for(let j=0;j<12;j++)add({k:'d',x:x+(Math.random()-.5)*46,y:wy+4,vx:(Math.random()-.5)*20,vy:40+Math.random()*60,g:0,t:-Math.random()*.1,l:.4,c:j%2?'#ffb02a':'#ff6a3a',s:4});}
 else if(e.k==='bone')add({k:'h',n:'bone_4',x:x+(right(f)?-60:60),y:wy+4,x1:x,y1:wy+6,t:0,l:.22,at:1,rot:0});}
const mgrIdx=()=>{const a=[];S.rooms.forEach((r,i)=>{if(mgrOf(i))a.push(i);});return a;};
let stripA=[];const stripH=()=>Math.min(20,(VH-hudN()-40)/Math.max(1,stripA.length));
const stripY=i=>{const p=stripA.indexOf(i);return VH-14-p*stripH();};
let drg=null;
const SWC={0:['a','#6fe0ff',21],2:['x','#ff5a6a',11],3:['u','#6ad0ff',12],5:['a','#7ab8ff',20],8:['t','#9ae8ff',34],13:['a','#ff4a3a',25],15:['a','#ff8a2a',25],16:['a','#c060ff',27],'-1':['a','#fff0b0',12],'-2':['a','#5ad0ff',15],'-3':['u','#8ff0b0',8],'-4':['u','#d8ccb8',10]};
function swing(e,x,wy){const w=SWC[e.c]||['a','#fff',12],d=(right(e.f)?1:-1)*e.dr,c=w[1],big=e.cr?1.35:1;hitS(e.c===-1?'slash':w[0]==='u'?'thud':'light',e.c===-1?70:140);if(P.length<100)add({k:w[0],x:x-d*3+(Math.random()-.5)*6,y:wy+17+Math.random()*6,t:0,l:e.cr?.22:.16,c,r:w[2]*big,d,s:Math.random()*3});
 if(P.length<100)for(let i=0;i<(e.cr?4:1);i++)add({k:'d',x,y:wy+16+Math.random()*6,vx:d*(50+Math.random()*90),vy:20+Math.random()*70,g:-260,t:0,l:.22+Math.random()*.15,c:i&1?'#fff':c,s:2});
 if(e.tap){hitS('thud',60);vib(8);if(now-frzL>.3){frz=.035;frzL=now;}}}
function fling(m,f,x,wy){const n=(m.fg?'frog':m.ty)+'_0',d=(right(f)?1:-1)*((m.kx||1)>=0?1:-1);if(m.b){for(let i=0;i<5;i++)add({k:'r',x:x+(Math.random()-.5)*30,y:wy+8+Math.random()*30,t:-i*.09,l:.3,c:'#fff',r:22});}hitS('die',60);if(P.length<120)add({k:'m',n,x,y:wy+2,vx:d*(m.b?40:70+Math.random()*90),vy:m.b?170:105+Math.random()*60,g:-520,fl:wy-4+Math.random()*8,t:0,l:m.b?1.1:.8,ti:Math.min(3,m.tint),sz:m.b?1:(m.k||1)*(m.sm?.72:1),fx:right(f)});}
function sprN(u,fr){const c=u.c;if(c===-1)return'rec_'+fr;if(c===-2)return'bone_'+fr;if(c===-3)return'slime_'+fr;if(c===-4)return'golem_'+fr;if(c===-5)return'turret_'+(fr>2?4:0);return CLS[c].id+evoS(S.lv[c])+'_'+fr;}
const WALK=[0,1,0,2];
// 後排的人：畫得簡單。同一格疊在一起、本來就看不到的不重畫，所以一千人也很省
function drawBack(u){const dir=right(u.f)?1:-1;let y,x=OX+wx(u.f,u.x),fl=(u.fc||1)*dir<0,fr;
 if(u.st===2){const p=1-Math.max(0,u.t)/.26;y=top_(u.f)+FEET-FHt*p;x=OX+(right(u.f)?RW-14:14);fl=!right(u.f);fr=WALK[Math.floor(u.an*9)&3];}
 else{y=top_(u.f)+FEET-2-u.ln*9-(u.z||0);if(u.st===1)fr=u.sw>.13?3:u.sw>0?4:WALK[Math.floor(u.an*5+u.ln*4)&3];else{fr=WALK[Math.floor(u.an*12+u.ln*4)&3];y-=Math.abs(Math.sin(u.an*14+u.ln*4))*1.6;}}
 sp(sprN(u,fr),x,y,{fl,at:AT.b,k:u.g?1.25:1,a:u.x<0&&u.st<2?Math.max(0,1+u.x/22):null});}
const BKS=new Uint8Array(4096);
function drawUnit(u,f0){const dir=right(u.f)?1:-1,fc=(u.fc||1)*dir;let y=top_(u.f)+FEET+1+(u.ln-.5)*10,x=OX+wx(u.f,u.x),fl=fc<0;let fr;
 if(u.st===2){const p=1-Math.max(0,u.t)/.26;y=top_(u.f)+FEET-FHt*p;x=OX+(right(u.f)?RW-14:14);fl=!right(u.f);fr=WALK[Math.floor(u.an*9)&3];}
 else if(u.st===1){if(u.sw>.13)fr=3;else if(u.sw>0)fr=4;else fr=u.cd<.14?3:WALK[Math.floor(u.an*6+u.ln*4)&3];if(u.sw>0&&(u.c<0||CLS[u.c].rng<=34)){const m=u.tm,ds=m?Math.abs(m.x-u.x):0;x+=fc*Math.sin(Math.min(1,(.22-u.sw)/.16)*Math.PI)*Math.max(6,Math.min(34,ds-15));}}
 else fr=WALK[Math.floor(u.an*(S.rushT>0?15:12)+u.ln*4)&3];if(u.sw>0&&u.st===0)fr=u.sw>.1?3:4;
 const gy=y;y-=(u.z||0);if(u.st===0)y-=Math.abs(Math.sin(u.an*(S.rushT>0?13:9)*1.57+u.ln*4))*1.6;if(u.fall>0)y-=u.fall*380;const big=u.g||u.bt>0||(S.bf.big>0&&u.c>=0),pp=u.c===-1&&u.pop>0&&u.tt?u.pop:0;const n=sprN(u,fr),k=pp?1+pp*.35:big?1.25:u.c===-4?.8:u.c===-3?.8:1,o={fl,k};if(u.slide&&Math.random()<.5)add({k:'d',x,y:VH-GR+cam-gy+2,vx:0,vy:14,g:-60,t:0,l:.3,c:'#e8faff',s:2});
 if(u.x<0&&u.st<2)o.a=Math.max(0,1+u.x/22);
 if(u.c<-1&&u.c>-5){o.a=.85;o.at=AT[1];}
 if((u.st===0||u.st===2)&&u.c>=0&&!(u.x<4)){const q=fl?1:-1,h=u.st===2?0:9;sp(n,x+q*h*1.8,y+(h?0:14),{fl,k,a:.13});sp(n,x+q*h,y+(h?0:7),{fl,k,a:.28});}
 if(!(u.fall>0)){const w=Math.max(3,Math.round((6-(u.z||0)*.12)*k));nx.fillStyle=big?'rgba(255,200,70,.55)':'rgba(6,3,16,.5)';nx.fillRect(Math.round(x-w),Math.round(gy)-1,w*2,big?2:3);}
 if(S.rushT>0&&u.c>=0){nx.globalCompositeOperation='lighter';sp(n,x,y,{fl,k,a:.22+.18*Math.sin(now*18+u.ln*9)});nx.globalCompositeOperation='source-over';}
 sp(n,x,y,o);if(pp>.25)sp(n,x,y,{fl,k,at:AT.w,a:Math.min(.95,pp)});if(u.hit>.05)sp(n,x,y,{fl,k,at:AT.w,a:.55});}
// 封印的樓層：地上一個發光的紫色法陣
function sealPic(f,y){const x=OX+RW/2,g=y+FEET-1,a=.55+.25*Math.sin(now*2+f);nx.save();nx.globalCompositeOperation='lighter';for(const[r,c,l]of[[46,'#7a3cff',2],[34,'#b98aff',1],[12,'#7a3cff',1]]){nx.globalAlpha=a;nx.strokeStyle=c;nx.lineWidth=l;nx.beginPath();nx.ellipse(x,g,r,r*.2,0,0,7);nx.stroke();}
 for(let i=0;i<6;i++){const q=now*.5+f+i*1.047,p=q+2.094;nx.globalAlpha=a*.7;nx.strokeStyle='#b98aff';nx.lineWidth=1;nx.beginPath();nx.moveTo(x+Math.cos(q)*34,g+Math.sin(q)*6.8);nx.lineTo(x+Math.cos(p)*34,g+Math.sin(p)*6.8);nx.stroke();}
 for(let i=0;i<5;i++){const t=(now*.35+i*.2+f*.13)%1;nx.globalAlpha=(1-t)*.8;nx.fillStyle='#c79bff';nx.fillRect(Math.round(x-40+i*20+Math.sin(now+i)*3),Math.round(g-t*38),2,2);}nx.restore();}
// 沒人在的樓層平常不算；看得到的時候，補上該重生的怪
function seeFloor(f){const o=floor(f);if(f<S.f&&o.rt!=null&&T>o.rt&&o.ms.every(m=>m.dead)){FL[f]=mkFloor(f,1);return FL[f];}return o;}
function drawMon(m,f,dark){const gy=top_(f)+FEET+(m.b?6:1+(m.ln-.5)*8),fl=right(f)?!(m.ld>0&&m.st>0):(m.ld>0&&m.st>0),D=right(f)?1:-1;let y=gy-(m.z||0),x=OX+wx(f,m.x)+D*(m.kx||0);if(m.st>0&&!m.dead)x+=D*(m.ld||-1)*Math.sin(m.st/.22*Math.PI)*(m.lx||(m.b?9:7));const TY=m.fg?'frog':m.ty;if(m.dead)return;
 let fr=m.w>0?3:m.st>.12?4:m.st>0?3:[0,1,0,2][Math.floor(now*(m.b?3:5)+m.ln*8)&3];const n=TY+'_'+fr;
 const kk=m.k||1;if(dark){sp(m.ty+'_0',x,y,{fl,at:AT.k,k:kk});return;}
 if(m.w>0){const p=1-m.w/.9;nx.fillStyle=`rgba(255,70,60,${.2+.25*Math.abs(Math.sin(now*14))})`;nx.beginPath();nx.ellipse(x,y,58*p+4,9*p+2,0,0,7);nx.fill();x+=Math.sin(now*60);}
 nx.fillStyle='rgba(6,3,16,.5)';{const w=m.b?22:9;nx.fillRect(Math.round(x-w),Math.round(gy)-1,w*2,m.b?4:2);}if(m.sq>0&&!m.b)x+=Math.sin(now*90)*1.2;
 const at=AT[Math.min(3,m.tint)],wf=m.hit>.05&&Math.floor(now*15+m.ln*7)%(m.b?4:3)===0;const gh=is(f,'haunt')&&fade(m),ks=m.sm&&m.ty==='slime'&&m.mx?.72:kk;sp(n,x,y,{fl,at,k:ks,a:gh?.28:null});if(wf)sp(n,x,y,{fl,at:AT.w,k:ks,a:m.b?.22:.6});if(m.fz>0){sp(n,x,y,{fl,at:AT.i,k:ks,a:m.b?.16:.45});}if(m.bn>0&&Math.random()<.25)add({k:'d',x:x+(Math.random()-.5)*14,y:VH-GR+cam-y+6+Math.random()*14,vx:0,vy:30,g:0,t:0,l:.35,c:Math.random()<.5?'#ffb02a':'#ff6a3a',s:3});
 if(m.hp<m.mx&&!m.b){const w=16;nx.fillStyle='#120d20';nx.fillRect(Math.round(x-w/2)-1,Math.round(y)-40,w+2,4);nx.fillStyle='#ec4a5f';nx.fillRect(Math.round(x-w/2),Math.round(y)-39,Math.max(1,Math.round(w*m.hp/m.mx)),2);}
 dmgNum(m,f,x,gy);}
function dmgNum(m,f,x,y){m.dw=(m.dw||0)-1/60;if(m.dw>0||!(m.da>0)||dark_)return;m.dw=.3;const d=m.da,c=m.cf>d*.55;m.da=0;m.cf=0;let nn=0;for(const t of TX)if(t.p)nn++;if(nn>3&&!c||nn>5)return;if(d<m.mx*.004&&!c&&Math.random()<.7)return;if(TX.length<26)txt(fmt(Math.max(1,d))+(c?'！':''),x+(Math.random()-.5)*34,VH-GR+cam-y+(m.b?56:34)+Math.random()*14,c?'#ffb03a':'#fff',c?16:13,c?.6:.45),TX[TX.length-1].p=c?1:.5;}
let dark_=0;
const GL={0:[51,157],1:[104],2:[33,135],3:[29,179]};
let glow;function mkGlow(){glow=mk(64,64);const g=glow.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'rgba(255,190,90,.5)');r.addColorStop(1,'rgba(255,150,60,0)');g.fillStyle=r;g.fillRect(0,0,64,64);}
const clouds=[...Array(9)].map((_,i)=>({x:Math.random()*400,y:140+i*150+Math.random()*80,w:24+Math.random()*40,v:2+Math.random()*4}));
const stars=[...Array(70)].map(()=>[Math.random(),Math.random(),Math.random()]);
const mixc=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
const SKY=[[[30,24,66],[86,48,96]],[[24,18,58],[96,40,78]],[[14,12,42],[60,34,100]],[[6,5,22],[34,22,70]]];
function sky(){const h=Math.min(2.6,Math.max(0,cam)/FHt/110),i=Math.min(2,Math.floor(h)),t=Math.min(1,h-i);const a=mixc(SKY[i][0],SKY[i+1][0],t),b=mixc(SKY[i][1],SKY[i+1][1],t);const g=nx.createLinearGradient(0,0,0,VH);g.addColorStop(0,`rgb(${a})`);g.addColorStop(1,`rgb(${b})`);nx.fillStyle=g;nx.fillRect(0,0,VW,VH);
 const tq=S.top>=40?(S.time%DAY)/DAY:.4,ng=tq>.62?Math.min(1,(tq-.62)*12)*(tq>.94?Math.max(0,(1-tq)/.06):1):0;if(tq>.5&&tq<.66){nx.fillStyle=`rgba(255,120,60,${.3*(1-Math.abs(tq-.58)/.08)})`;nx.fillRect(0,0,VW,VH);}if(ng>0){nx.fillStyle=`rgba(14,10,48,${.66*ng})`;nx.fillRect(0,0,VW,VH);}
 {nx.fillStyle='#e8dcff';for(const s of stars){nx.globalAlpha=.25+.5*Math.abs(Math.sin(now*.7+s[2]*9));nx.fillRect(Math.floor(s[0]*VW),Math.floor(s[1]*VH),1,1);}nx.globalAlpha=1;}
 for(const c of clouds){const y=VH-c.y+cam*.7,x=((c.x+now*c.v)%(VW+120))-60;if(y<-20||y>VH+20)continue;nx.fillStyle='rgba(150,110,190,.22)';nx.fillRect(Math.round(x),Math.round(y),Math.round(c.w),6);nx.fillRect(Math.round(x+6),Math.round(y-4),Math.round(c.w-16),5);}
 // 遠山與已經打下的塔
 const by=VH-GR+cam*.85;if(by<VH+60){nx.fillStyle='#2c2350';for(let x=0;x<VW;x+=4){const q=18+10*Math.sin(x*.05)+6*Math.sin(x*.13+2);nx.fillRect(x,Math.round(by-q),4,q+80);}}
 S.own.slice(-8).forEach((o,i)=>{const L=i%2===0,w=9,hh=Math.min(170,o.H*.5),x=L?3+(i>>1)*5:VW-12-(i>>1)*5,y=by-hh;const cc=['#6d5f92','#5f8060','#6f9cc8','#9a4a48','#d0a85a','#5a4a8a'][o.theme];nx.fillStyle=cc;nx.fillRect(x,Math.round(y),w,hh);nx.fillStyle='#ffe9a0';for(let k=6;k<hh;k+=9)nx.fillRect(x+3,Math.round(y+k),3,3);nx.fillStyle='#ec4a5f';nx.fillRect(x+4,Math.round(y)-12,1,12);nx.fillRect(x+5,Math.round(y)-12,6,4);});}
function draw(dt){now+=dt;nx.setTransform(1,0,0,1,0,0);
 if(camHold>0&&!drag){camHold-=dt;if(camHold<=0)camMode=0;}
 camT=camMode===0?camAuto():camT;const mxc=(S.f+9)*FHt+GR-VH;camT=Math.max(0,Math.min(Math.max(0,mxc),camT));cam+=(camT-cam)*Math.min(1,dt*(camMode===2?5:Math.abs(camT-cam)>160?14:8));if(Math.abs(camT-cam)<.4)cam=camT;
 const rc=cam;cam=Math.round(cam);if(shake>0){shake-=dt*14;cam+=Math.round((Math.random()-.5)*Math.max(0,shake));}
 sky();
 const f0=Math.max(1,Math.floor((cam-GR)/FHt)),f1=Math.ceil((cam+VH)/FHt)+1;
 if(cam<90){sp('ground',VW/2,VH-GR+10+cam);nx.fillStyle='#241a30';nx.fillRect(0,VH-GR+cam+36,VW,80);sp('tree',8,VH-GR+cam-2);sp('tree',VW-10,VH-GR+cam+2);}
 const bf=base();for(let f=f0;f<=f1;f++){const y=top_(f),mine=f<=S.rooms.length,act=f>bf&&f<=S.f,un=f>S.f;const v=f%BL===0?3:0;
  const sd=mine?'side4':'side'+[0,1,2,3,5][(S.theme+Math.floor((f-1)/100))%5];sp(sd,OX-6,y+32);sp(sd,OX+RW+6,y+32);
  if(mine){rm(S.rooms[f-1],OX,y);npc(f,y);}
  else if(f<=bf){rm('lot',OX,y);sealPic(f,y);}
  else{const rg=regOf(f);if(rg){rm('r'+REG[rg].i+'_'+(v===3?1:0),OX,y);if(is(f,'flip'))flipF(y);}else{rm('lot',OX,y);nx.fillStyle='rgba(20,12,44,.72)';nx.fillRect(OX,y,RW,FHt);}}
  if(un){nx.fillStyle='rgba(8,5,20,.6)';nx.fillRect(OX,y,RW,FHt);}else if(mine){nx.fillStyle='rgba(8,5,20,.28)';nx.fillRect(OX,y,RW,FHt);}
  if(act){nx.globalCompositeOperation='lighter';for(const gx of v===3?GL[3]:[]){nx.globalAlpha=.5+.2*Math.sin(now*9+gx+f);nx.drawImage(glow,OX+gx-32,y-19);}nx.globalAlpha=1;nx.globalCompositeOperation='source-over';}}
 for(let f=f0;f<=f1;f++)sp('ladder',OX+(right(f)?RW-14:14),top_(f)+14);
 const FU=[];for(const u of U)if(u.st!==3&&u.f>=f0&&u.f<=f1)(FU[u.f-f0]=FU[u.f-f0]||[]).push(u);
 for(let f=f1;f>=f0;f--){const y=top_(f);if(f===bf&&f>S.rooms.length)sp('tent',OX+(right(f)?52:RW-52),y+FEET);if(f===Math.max(1,bf)&&S.odd&&S.camp){const o=ODD.find(q=>q.k===S.odd);if(o)sp(o.who+'_'+(Math.floor(now*4)%3),OX+(right(f)?92:RW-92),y+FEET+2-Math.abs(Math.sin(now*6))*4,{fl:right(f)});}
  if(f%BL===0&&f>S.f){sp('chest0',OX+wx(f,190),y+FEET+4,{a:.55+.45*Math.sin(now*3)});}
  if(f===S.f&&f%BL===0)sp('chest0',OX+wx(f,192),y+FEET-4);
  if(S.chest.includes(f))sp('chest0',OX+wx(f,150),y+FEET+4-Math.abs(Math.sin(now*5))*7);
  if(f>S.f){if(f===S.f+1&&regOf(f))for(const m of floor(f).ms)drawMon(m,f,1);continue;}
  const L=[];if(f>bf&&f<=S.f)for(const m of seeFloor(f).ms)L.push([m.b?-1:m.ln,m]);const F=FU[f-f0]||[],B=[];if(F.length){BKS.fill(0);for(let i=F.length-1;i>=0;i--){const u=F[i];if(u.fr||u.c<-1||F.length<=16){L.push([u.ln+(u.c===-1?.2:0),u]);continue;}const k=u.st===2?3000+Math.floor(u.t*24):(u.ln*3|0)*64+Math.max(0,Math.min(63,(u.x+8)/6|0));if(BKS[k])continue;BKS[k]=1;B.push(u);}B.sort((a,b)=>b.ln-a.ln);for(const u of B)drawBack(u);}L.sort((a,b)=>a[0]-b[0]);for(const[,q]of L)if(q.ty)drawMon(q,f);else drawUnit(q);
  const rg=f>bf?regOf(f):null;if(rg&&is(f,'cave'))dark(f,y,L);if(rg&&is(f,'nest')&&Math.random()<.25)add({k:'d',x:OX+Math.random()*RW,y:(f-1)*FHt+12+Math.random()*8,vx:0,vy:26,g:0,t:0,l:.6,c:Math.random()<.5?'#ff8a3a':'#ffd04a',s:2.4});}
 if(R_('dr')){const tx=OX+wx(S.f,drg&&drg.f===S.f?drg.x-wx(0,0)*0:90),y=top_(S.f)+30+Math.sin(now*3)*4;const px=OX+wx(S.f,70);if(drg)drg.t-=dt;sp('dragon_'+(drg&&drg.t>0?4:Math.floor(now*8)%3),px,y,{fl:!right(S.f)});}
 weather(dt);stripA=mgrIdx();for(const i in GLW)if(GLW[i]>0)GLW[i]-=dt;if(camMode)wires();fx(dt);
 cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height);
 labels(dt);cam=rc;}
let dk=null,fl2=null,spot=null;
function dark(f,y,L){if(!dk){dk=mk(RW,FHt);spot=mk(64,64);const q=spot.getContext('2d'),g=q.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=g;q.fillRect(0,0,64,64);}const d=dk.getContext('2d');d.globalCompositeOperation='source-over';d.clearRect(0,0,RW,FHt);d.fillStyle='rgba(6,3,18,.6)';d.fillRect(0,0,RW,FHt);d.globalCompositeOperation='destination-out';for(const[,q]of L.slice(0,18)){const b=q.ty?(q.dead?0:20):30;if(b)d.drawImage(spot,wx(f,q.x)-b,34-b,b*2,b*2);}nx.drawImage(dk,OX,y);}
function flipF(y){fl2=fl2||mk(RW,FHt);const d=fl2.getContext('2d');d.imageSmoothingEnabled=false;d.clearRect(0,0,RW,FHt);d.drawImage(nb,OX,y,RW,FHt,0,0,RW,FHt);nx.save();nx.translate(0,y+FHt);nx.scale(1,-1);nx.drawImage(fl2,OX,0);nx.restore();}
function npc(f,y){const mg=mgrOf(f-1);if(mg){shopRoom(f,y,mg);return;}const k=S.rooms[f-1],h=f*37%100/100;const t=now*.12+h*9,ph=t%2,x=20+(ph<1?ph:2-ph)*168,fl=ph>=1;const who=['rec','war0','arc0','thi0','mag0'][(f*3)%5];sp(who+'_'+WALK[Math.floor(now*6+h*4)&3],OX+x,y+54,{fl});
 if(k==='smith'){nx.globalCompositeOperation='lighter';nx.globalAlpha=.7+.3*Math.sin(now*11+f);nx.drawImage(glow,OX+122,y+2,64,64);nx.globalAlpha=1;nx.globalCompositeOperation='source-over';if(Math.floor(now*2+f)%2===0)for(let i=0;i<2;i++){nx.fillStyle='#ffe27a';nx.fillRect(OX+104+((now*90+i*17)%16),y+30-((now*70+i*9)%12),1,1);}}
 if(k==='mag'){nx.globalCompositeOperation='lighter';nx.globalAlpha=.5+.4*Math.sin(now*4);nx.drawImage(glow,OX+72,y-10);nx.globalAlpha=1;nx.globalCompositeOperation='source-over';}}
function shopRoom(f,y,m){const i=f-1,c=SPC[m.k].c,g=GLW[i]||0;nx.globalAlpha=.17+(g>0?g*.9:0);nx.fillStyle=c;nx.fillRect(OX,y,RW,FHt-5);nx.globalAlpha=1;const t=now*.13+f*.37;
 for(let j=0;j<Math.min(3,m.s);j++){const ph=(t+j*.62)%2,x=18+(ph<1?ph:2-ph)*170;sp(m.k+'_'+WALK[Math.floor(now*7+j*2)&3],OX+x,y+57-j*2,{fl:ph>=1,k:.7});}
 const big=m.s>=4,n=(big?'B':'')+m.k+'_'+(g>.2?4:g>0?3:Math.floor(now*3+f)%3),bx=OX+(right(f)?96:112),by=y+50;sp(n,bx,by-(g>0?Math.sin(g*7)*7:0),{fl:!right(f)});}
function wires(){const a=stripA;if(!a.length)return;for(const i of a){const js=links(i);if(!js.length)continue;const c=SPC[mgrOf(i).k].c;for(const j of js){const y0=top_(i+1)+34,y1=top_(j+1)+34;if((y0<-10&&y1<-10)||(y0>VH+10&&y1>VH+10))continue;const x=OX+RW+3+(i%4)*3;nx.fillStyle=c;nx.globalAlpha=.75;const a0=Math.min(y0,y1),h=Math.abs(y1-y0);nx.fillRect(x,a0,1,h+1);nx.fillRect(OX+RW-6,y0,x-OX-RW+7,1);nx.fillRect(OX+RW-6,y1,x-OX-RW+7,1);nx.fillRect(OX+RW-8,y1-2,3,5);nx.globalAlpha=1;const g=GLW[i]||0;const q=g>0?1-g/.45:(now*.4+i*.3)%1;nx.fillStyle='#fff';const s=g>0?3:1;nx.fillRect(x-(s>>1),y0+(y1-y0)*q-(s>>1),s,s);}}}
function weather(dt){if(S.top<40)return;const w=S.wt,H=(i,a)=>{const x=Math.sin(i*127.1+a*311.7)*43758.5;return x-Math.floor(x);};
 if(w==='rain'||w==='storm'){nx.fillStyle='rgba(170,210,255,.4)';for(let i=0;i<26;i++){const y=((H(i,1)*VH+now*(260+H(i,2)*120))%(VH+20))-10,x=(H(i,3)*(VW+40)-y*.12+400)%VW;nx.fillRect(Math.round(x),Math.round(y),1,6);}}
 else if(w==='snow'){nx.fillStyle='rgba(255,255,255,.75)';for(let i=0;i<26;i++){const y=((H(i,1)*VH+now*(22+H(i,2)*20))%(VH+8))-4,x=(H(i,3)*VW+Math.sin(now+i)*8+VW)%VW,s=1+(i%3===0);nx.fillRect(Math.round(x),Math.round(y),s,s);}}
 else if(w==='fog'){for(let i=0;i<4;i++){nx.fillStyle='rgba(220,225,240,.075)';const y=VH*(.15+.22*i)+Math.sin(now*.3+i)*14;nx.fillRect(0,Math.round(y),VW,40);}}
 else if(w==='wind'){nx.fillStyle='rgba(255,255,255,.28)';for(let i=0;i<12;i++){const x=((H(i,1)*VW+now*(180+H(i,2)*120))%(VW+60))-40;nx.fillRect(Math.round(x),Math.round(H(i,3)*VH),22,1);}}
 else if(w==='star'){nx.fillStyle='#fff6c0';for(let i=0;i<5;i++){const q=(now*.5+H(i,1)*3)%3;if(q<.6){const x=H(i,Math.floor(now*.5/3)+2)*VW*1.2-q*120,y=q*160+H(i,5)*VH*.4;for(let j=0;j<7;j++){nx.globalAlpha=1-j/7;nx.fillRect(Math.round(x+j*2),Math.round(y-j*3),2,2);}}}nx.globalAlpha=1;}
 else if(w==='rainbow'){const cs=['#ff5a5a','#ffa03a','#ffe25a','#6ae080','#5ab8ff','#a07aff'];nx.lineWidth=3;cs.forEach((c,i)=>{nx.strokeStyle=c;nx.globalAlpha=.09;nx.beginPath();nx.arc(VW*.5,VH*.95,VW*.62-i*3,Math.PI,0);nx.stroke();});nx.globalAlpha=1;}}
let sayT=0;function chatter(dt){sayT-=dt;if(sayT>0||!camMode)return;sayT=1.6+Math.random()*1.5;const v=[];for(let f=1;f<=S.rooms.length;f++){const y=top_(f);if(mgrOf(f-1)&&y>20&&y<VH-50)v.push(f);}if(v.length){const f=pick(v);txt(pick(SAY[mgrOf(f-1).k]),OX+(right(f)?96:112),f*FHt-14,'#fff3dc',12,1.4);}}
// 手指點下去的特效：光柱、光圈、星芒，還有一道光打到怪物身上
let TF=[];
function tapFx(dt){if(!TF.length)return;nx.globalCompositeOperation='lighter';
 for(let ti=0;ti<TF.length;ti++){const p=TF[ti],nw2=TF.length-1-ti;p.t+=dt*(1+nw2*.9);const q=Math.min(1,p.t/.42),e=1-(1-q)*(1-q),gy=VH-GR+cam-p.y,cy=Math.round(VH-GR+cam-p.c),x=Math.round(p.x),A=p.nw?['#ffb52a','#ffe9a0']:['#3aa8ff','#c8f0ff'];
  const a=(1-q)*(nw2?.55:1);
  // 光柱
  for(const[w,c,o]of[[24,A[0],.4],[12,A[1],.55],[4,'#fff',.9]]){const W=Math.max(1,Math.round(w*(1-q*.8)));nx.globalAlpha=o*a;nx.fillStyle=c;const y0=Math.min(cy-60,Math.round(gy)-90);nx.fillRect(x-(W>>1),y0,W,Math.max(cy,Math.round(gy))-y0);}
  // 腳下的光圈
  nx.globalAlpha=a;for(const[r,c,l]of[[30,A[0],3],[20,'#fff',1.5]]){nx.strokeStyle=c;nx.lineWidth=l;nx.beginPath();nx.ellipse(x,gy,4+r*e,(4+r*e)*.3,0,0,7);nx.stroke();}
  // 手指位置的光環和星芒（比手指大，才不會被擋住）
  for(const[r,c,l]of[[34,A[0],4],[27,'#fff',2]]){nx.strokeStyle=c;nx.lineWidth=l*(1-q*.6);nx.beginPath();nx.arc(x,cy,8+r*e,0,7);nx.stroke();}
  for(let i=0;i<10;i++){const an=p.r+i*.628,r0=10+34*e,s=Math.max(1,Math.round((i&1?4:3)*(1-q)));nx.fillStyle=i&1?'#fff':A[0];nx.fillRect(Math.round(x+Math.cos(an)*r0)-(s>>1),Math.round(cy+Math.sin(an)*r0)-(s>>1),s,s);}
  if(p.t<.07&&!nw2){nx.globalAlpha=.6;nx.fillStyle='#fff';nx.beginPath();nx.arc(x,cy,15,0,7);nx.fill();}
  // 一道光打到怪物
  if(p.m&&p.t<.16){const k=Math.min(1,p.t/.07),b=1-p.t/.16,my=VH-GR+cam-p.m[1];nx.globalAlpha=b;for(const[w,c]of[[5,A[0]],[2,'#fff']]){nx.strokeStyle=c;nx.lineWidth=w;nx.beginPath();nx.moveTo(x,cy);nx.lineTo(x+(p.m[0]-x)*k,cy+(my-cy)*k);nx.stroke();}}
 }
 nx.globalAlpha=1;nx.globalCompositeOperation='source-over';TF=TF.filter(p=>p.t<.42);}
function fx(dt){tapFx(dt);chatter(dt);for(const p of P){p.t+=dt;if(p.t<0)continue;const q=p.t/p.l,sy=VH-GR+cam-p.y;
  if(p.k==='d'){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;nx.fillStyle=p.c;const s=Math.max(1,Math.round(p.s*(1-q)));nx.fillRect(Math.round(p.x),Math.round(sy),s,s);}
  else if(p.k==='c'){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;if(p.y<p.fl){p.y=p.fl;p.vy*=-.4;p.vx*=.6;}if(p.t>p.l-.3){const z=(p.t-(p.l-.3))/.3,gx=14,gy=20;const X=p.x+(gx-p.x)*z*z,Y=sy+(gy-sy)*z*z;sp('coin'+(Math.floor(p.t*14)&3),X,Y+8);}else sp('coin'+(Math.floor(p.t*14)&3),p.x,sy+4,{k:p.big?2:1});}
  else if(p.k==='e'){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;if(p.y<p.fl){p.y=p.fl;p.vy*=-.4;p.vx*=.6;}sp('i_iron',p.x,sy+3,{k:.45,a:q>.75?(1-q)*4:1});}
  else if(p.k==='a'){const a0=p.d>0?-1.35:Math.PI-1.35,sw=2.6*Math.min(1,q*2.2),X=p.x-p.d*(p.r*.55),al=q>.5?2-q*2:1;for(const[w,c,A]of[[8,p.c,.4],[4.5,p.c,1],[2,'#fff',1]]){nx.globalAlpha=al*A;nx.strokeStyle=c;nx.lineWidth=w*(1-q*.5);nx.beginPath();if(p.d>0)nx.arc(X,sy,p.r,a0,a0+sw);else nx.arc(X,sy,p.r,Math.PI+1.35-sw,Math.PI+1.35);nx.stroke();}nx.globalAlpha=1;}
  else if(p.k==='u'){nx.globalAlpha=1-q*q;const n=6;for(let i=0;i<n;i++){const a=p.s+i*6.283/n,r0=p.r*(.25+q*.5),r1=p.r*(.55+q*.55);nx.strokeStyle=i&1?'#fff':p.c;nx.lineWidth=2;nx.beginPath();nx.moveTo(p.x+Math.cos(a)*r0,sy+Math.sin(a)*r0*.8);nx.lineTo(p.x+Math.cos(a)*r1,sy+Math.sin(a)*r1*.8);nx.stroke();}nx.globalAlpha=1;}
  else if(p.k==='x'){nx.globalAlpha=1-q;const r=p.r*(.6+q*.6);for(const z of[-1,1]){nx.strokeStyle=z>0?p.c:'#fff';nx.lineWidth=2;nx.beginPath();nx.moveTo(p.x-r,sy-r*z*.7);nx.lineTo(p.x+r,sy+r*z*.7);nx.stroke();}nx.globalAlpha=1;}
  else if(p.k==='t'){nx.globalAlpha=1-q;nx.fillStyle=p.c;const L=p.r*(.5+q*.7);nx.fillRect(Math.round(p.x-(p.d>0?L*.6:L*.4)),Math.round(sy-1),Math.round(L),3);nx.fillStyle='#fff';nx.fillRect(Math.round(p.x-(p.d>0?L*.6:L*.4)),Math.round(sy),Math.round(L),1);nx.globalAlpha=1;}
  else if(p.k==='l'&&p.r){const L=p.r*(1-q*.3);nx.globalAlpha=1-q;for(const[w,c]of[[3,p.c],[1,'#fff']]){nx.strokeStyle=c;nx.lineWidth=w;nx.beginPath();nx.moveTo(p.x-L*p.d,sy+L*.35);nx.lineTo(p.x+L*p.d,sy-L*.35);nx.stroke();}nx.globalAlpha=1;}
  else if(p.k==='m'){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;if(p.y<p.fl&&p.vy<0){p.y=p.fl;p.vy*=-.45;p.vx*=.6;}if(p.x<OX+6||p.x>OX+RW-6){p.vx*=-.6;p.x=Math.max(OX+6,Math.min(OX+RW-6,p.x));}const m=A_JSON[p.n];if(m){nx.save();nx.translate(Math.round(p.x),Math.round(sy)-m[3]*p.sz*.45);nx.rotate(p.t*(p.vx>0?8:-8)*(1-q*.6));nx.scale(p.fx?-1:1,1);nx.globalAlpha=q>.6?(1-q)/.4:1;const w=m[2]*p.sz,h=m[3]*p.sz;nx.drawImage(pg(m,p.t<.07?AT.w:AT[p.ti]),m[0],m[1],m[2],m[3],-w/2,-h/2,w,h);nx.restore();nx.globalAlpha=1;}}
  else if(p.k==='y'){sp(p.n,p.x,sy-q*(p.hv?14:5),{fl:p.fl,a:.7*(1-q)});if(p.hv){nx.globalAlpha=(1-q)*.6;nx.fillStyle='#cfe8ff';nx.fillRect(Math.round(p.x),Math.round(sy)-50,1,50);nx.globalAlpha=1;}}
  else if(p.k==='s'){nx.fillStyle='#fff';const x=Math.round(p.x),y=Math.round(sy);nx.fillRect(x-2,y,5,1);nx.fillRect(x,y-2,1,5);}
  else if(p.k==='p'){const x=p.x+(p.x1-p.x)*q,fy=p.from?VH+20:VH-GR+cam-p.y,ty=VH-GR+cam-p.y1,y=fy+(ty-fy)*q-(p.from?0:Math.sin(q*3.14)*4);nx.fillStyle=p.c;if(p.w===1)nx.fillRect(Math.round(x)-3,Math.round(y),7,1);else{nx.fillRect(Math.round(x-p.w/2),Math.round(y-p.w/2),p.w,p.w);}if(q>=1&&p.b)add({k:'r',x:p.x1,y:p.y1,t:0,l:.22,c:'#7ff0ff',r:24});if(q>=1&&p.boom){add({k:'r',x:p.x1,y:p.y1,t:0,l:.25,c:'#ffb04a',r:22});dust(p.x1,p.y1,6,'#ffcf6a');}}
  else if(p.k==='r'){nx.strokeStyle=p.c;nx.globalAlpha=1-q;nx.lineWidth=3;nx.beginPath();nx.ellipse(p.x,sy,p.r*q+2,(p.flat?p.r*.25:p.r*.7)*q+1,0,0,7);nx.stroke();nx.globalAlpha=1;}
  else if(p.k==='k'){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;nx.save();nx.translate(Math.round(p.x),Math.round(sy)-12);nx.rotate(p.t*(p.vx>0?9:-9));const m=A_JSON[p.n];nx.globalAlpha=1-q*q;nx.drawImage(pg(m),m[0],m[1],m[2],m[3],-m[2]/2,-m[3]/2,m[2],m[3]);nx.restore();nx.globalAlpha=1;}
  else if(p.k==='o'){const yy=sy-(1-q)*70;sp('ball',p.x,yy+4,{k:1.6});if(q>=1){dust(p.x,p.y,8,'#c8b8a0');shake=Math.max(shake,1.5);}}
  else if(p.k==='l'){nx.globalCompositeOperation='lighter';nx.globalAlpha=p.w>2?1-q:.5+.4*Math.sin(now*40);nx.fillStyle=p.c;nx.fillRect(p.x,Math.round(sy-p.w/2),RW,p.w);nx.fillStyle='#fff';if(p.w>2)nx.fillRect(p.x,Math.round(sy-1),RW,2);nx.globalAlpha=1;nx.globalCompositeOperation='source-over';}
  else if(p.k==='q'){const X=p.x+(p.x1-p.x)*q,Y=sy+((VH-GR+cam-p.y1)-sy)*q;nx.fillStyle=p.c;nx.fillRect(Math.round(X)-2,Math.round(Y)-2,5,5);nx.fillStyle='#fff';nx.fillRect(Math.round(X)-1,Math.round(Y)-1,2,2);}
  else if(p.k==='h'){const X=p.x+(p.x1-p.x)*q,Y=sy+((VH-GR+cam-p.y1)-sy)*q;sp(p.n,X,Y,{fl:p.x1<p.x,at:AT[p.at||0]});if(q>=1)dust(p.x1,p.y1+6,6);}
  else if(p.k==='g'){sp(p.n,p.x,sy-q*16,{k:1+q*.3,a:.6*(1-q)});}
  else if(p.k==='j'){const X=p.x+Math.sin(p.t*3)*20;sp(p.n+(Math.floor(p.t*8)%3),X,sy-Math.abs(Math.sin(p.t*8))*10,{fl:Math.cos(p.t*3)<0});sp('flag'+(Math.floor(p.t*6)%3),X-12,sy-Math.abs(Math.sin(p.t*8))*10-4,{k:.7});}
  else if(p.k==='b'){nx.globalCompositeOperation='lighter';nx.fillStyle=`rgba(180,110,255,${.3*(1-q)})`;const w=3*(1-q)+1;nx.fillRect(Math.round(p.x-w/2),Math.round(sy)-26,w,VH);nx.globalCompositeOperation='source-over';}
  else if(p.k==='z'){nx.strokeStyle='#fff6a0';nx.lineWidth=q<.4?3:1;nx.beginPath();p.j.forEach((j,i)=>{const y=sy-10-i*26,x=p.x+(i?j:0);i?nx.lineTo(x,y):nx.moveTo(x,y);});nx.stroke();if(q<.25){nx.fillStyle='rgba(255,255,220,.18)';nx.fillRect(0,0,VW,VH);}}}
 P=P.filter(p=>p.t<p.l);}
const FNT=z=>`700 ${Math.round(z*DPR)}px "PingFang TC","Noto Sans TC","Noto Sans CJK TC",sans-serif`;
function tcv(s,z,c,lw){const o=mk(4,4),x=o.getContext('2d');x.font=FNT(z);const w=Math.ceil(x.measureText(s).width+lw*2*DPR),h=Math.ceil(z*1.5*DPR);o.width=w;o.height=h;x.font=FNT(z);x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=lw*DPR;x.strokeStyle='#0c0818';x.strokeText(s,w/2,h/2);x.fillStyle=c;x.fillText(s,w/2,h/2);return o;}
function lbl(s,z,c,lw){const k=s+z+c;let o=LB.get(k);if(!o){if(LB.size>90)LB.clear();o=tcv(s,z,c,lw);LB.set(k,o);}return o;}
function labels(dt){const k=SC;
 for(const t of TX){t.t+=dt;const q=t.t/t.l;if(q>=1)continue;if(!t.cv)t.cv=tcv(t.s,t.z,t.c,4);const y=(VH-GR+cam-t.y-q*16)*k,g=1+(t.p||0)*Math.max(0,1-t.t*8),w=t.cv.width*g,h=t.cv.height*g;cx.globalAlpha=q>.7?(1-q)/.3:1;cx.drawImage(t.cv,Math.max(4,Math.min(cv.width-w-4,t.x*k-w/2)),y-h/2,w,h);}cx.globalAlpha=1;if(TX.length)TX=TX.filter(t=>t.t<t.l);
 const mid=(o,g,y)=>{const w=o.width*g,h=o.height*g;cx.drawImage(o,cv.width/2-w/2,y-h/2,w,h);};
 if(buS){buS.t-=dt;if(buS.t<=0)buS=null;else if(buS.n>2){cx.globalAlpha=Math.min(1,buS.t*3);mid(lbl('連破 '+buS.n+' 層',34,buS.n>40?'#ff6a3a':'#ffc83a',6),1+Math.max(0,buS.t-.6)*1.2,VH*.52*k);cx.globalAlpha=1;}}
 else if(chS){chS.t-=dt;if(chS.t<=0)chS=null;else if(chS.n>=8){const n=chS.n,z=Math.min(28,16+n*.3)|0;cx.globalAlpha=Math.min(1,chS.t*3);mid(lbl('連爆 '+n,z,n>=30?'#ff6ad0':n>=20?'#ff5a4a':n>=10?'#ff9a3a':'#ffd84a',5),1+Math.max(0,chS.t-.6)*.8,(VH-46)*k);cx.globalAlpha=1;}}
 // 樓層牌子
 const f0=Math.max(1,Math.floor((cam-GR)/FHt)),f1=Math.min(S.f+1,Math.ceil((cam+VH)/FHt)+1);
 for(let f=f0;f<=f1;f++){const y=top_(f),L=right(f);let s=f+'F',c='#a89ac8',z=12;
  if(f<=S.rooms.length){const run=chainAt(f-1);s=shopName(S.rooms[f-1],mgrOf(f-1))+(run>1?' ×'+run:'');c=run>1?'#ffd84a':'#cfc4ea';z=11;}else if(f<=base()){s=f+'F 封印';c='#c79bff';}else if(!regOf(f))s='？';else if(isLord(f)){s='塔主 '+f+'F';c='#ff9a8a';z=14;}else if(f===S.f){c='#fff';z=15;}
  const o=lbl(s,z,c,3.5),X=L?(OX+3)*k:(OX+RW-3)*k-o.width;cx.drawImage(o,X,(y+7)*k-o.height/2);}}
// ---------- 介面 ----------
const L=$('#list'),PT=$('#p_team'),PS=$('#p_shop'),PM=$('#p_mon'),PU=$('#p_up'),PX=$('#p_sys');let tab='team';let rows=[],ui={},drag=null;
let TPR=null;
function buildRows(){PT.innerHTML='';L.addEventListener('scroll',()=>{idle=0;});
 const t=document.createElement('div');t.className='row tapr';t.innerHTML='<canvas width="44" height="44"></canvas><div class="m"><div class="n"></div><div class="s"></div></div><button class="buy b2"><i></i><span></span></button><button class="buy"><i></i><span></span></button>';PT.appendChild(t);const bs=t.querySelectorAll('button');TPR={r:t,cv:t.querySelector('canvas'),n:t.querySelector('.n'),s:t.querySelector('.s'),p:bs[0],pi:bs[0].querySelector('i'),ps:bs[0].querySelector('span'),b:bs[1],bi:bs[1].querySelector('i'),bs:bs[1].querySelector('span')};icon(TPR.cv,'rec_0');hold(TPR.b,()=>doTl());hold(TPR.p,()=>doTn());TPR.cv.addEventListener('click',tapBox);t.querySelector('.m').addEventListener('click',tapBox);
 rows=CLS.map((c,i)=>{const r=document.createElement('div');r.className='row';r.innerHTML='<canvas width="44" height="44"></canvas><div class="m"><div class="n"></div><div class="s"></div><div class="x"><i></i></div></div><button class="buy"><i></i><span></span></button>';PT.appendChild(r);r.querySelector('canvas').addEventListener('click',()=>heroOpen(i));r.querySelector('.m').addEventListener('click',()=>heroOpen(i));const b=r.querySelector('button');hold(b,()=>doBuy(i));return{r,cv:r.querySelector('canvas'),n:r.querySelector('.n'),s:r.querySelector('.s'),x:r.querySelector('.x i'),b,bi:b.querySelector('i'),bs:b.querySelector('span'),k:''};});}
function hold(b,fn){let t=null,n=0,dn=null;const stop=()=>{clearTimeout(t);t=null;};
 b.addEventListener('pointerdown',e=>{au();idle=0;n=0;dn={x:e.clientX,y:e.clientY,rep:0};stop();const go=()=>{if(!dn)return;dn.rep=1;n++;if(fn(n))t=setTimeout(go,Math.max(35,150-n*8));};t=setTimeout(go,320);});
 b.addEventListener('pointermove',e=>{if(dn&&Math.hypot(e.clientX-dn.x,e.clientY-dn.y)>10){dn=null;stop();}});
 b.addEventListener('pointerup',()=>{stop();if(dn&&!dn.rep)fn(0);dn=null;});
 for(const k of['pointerleave','pointercancel'])b.addEventListener(k,()=>{dn=null;stop();});b.addEventListener('contextmenu',e=>e.preventDefault());}
const seeRow=i=>seeEl(rows[i].r);const seeEl=R=>{const t=R.offsetTop-L.offsetTop;if(t<L.scrollTop-2||t+R.offsetHeight>L.scrollTop+L.clientHeight+2)L.scrollTop=Math.max(0,t-L.clientHeight+R.offsetHeight+4);};
let idle=0;
const popR=c=>{c.style.transform='scale(1.15)';setTimeout(()=>c.style.transform='',90);};
const known=i=>S.lv[i]>0||i===nextHire();
function doBuy(i){if(!known(i)){sfx('no');toast('先雇上一個');return 0;}const f=!S.lv[i],[c,k]=lvMany(i);if(!k||S.gold<c){sfx('no');return 0;}const o=S.lv[i],a=evoS(o);S.gold-=c;S.lv[i]+=k;changed();const n=S.lv[i],C0=CLS[i],ev2=evoS(n)>a;let tal=-1;TLV.forEach((L,j)=>{if(o<L&&n>=L)tal=j;});log('L'+i);sfx(f||ev2||tal>=0?'evo':'buy');
 if(tal>=0)toast(`${C0.n}學會「${C0.t[tal*2+(S.tal[i][tal]?1:0)][0]}」，點頭像可以換`);else if(f){toast(C0.n+'加入！');S.n[i]=Math.max(N0,S.n[i]||0);C.on.includes(i)||recalc();body(i);C.sq=.15;}else if(ev2)toast(C0.n+'變強了！換新裝備');
 popR(rows[i].cv);refresh();return 1;}
function doTl(){const [c,k]=tlMany();if(!k||S.gold<c){sfx('no');return 0;}S.gold-=c;S.tl+=k;recalc();log('P');sfx('buy');popR(TPR.cv);refresh();return 1;}
function doTn(){if(!buyTn()){sfx('no');return 0;}log('N'+S.tn);sfx('evo');toast(`見習勇者最多可以站 ${C.tN} 個了`);popR(TPR.cv);refresh();return 1;}
function tapBox(){au();open('list',`<canvas class="big" width="70" height="60" style="width:175px;height:150px"></canvas><h2>見習勇者　${S.tl} 級</h2><p>你點塔叫出來的人。你點哪一層，他就生在哪一層，之後跟大家一樣往上爬。被打倒才會不見，再點就補回來。</p><div class="hst"><div><small>點一下</small>${fmt(C.tX)}</div><div><small>場上</small>${C.nT}/${C.tN} 人</div><div><small>血量</small>${fmt(C.tH)}</div></div><div class="grid"><div class="rl"><div>升級<small>攻擊和血量一起變強</small></div></div><div class="rl"><div>點塔<small>你點哪裡，人就從哪裡跳出來砍一刀。人滿了，就叫場上的人瞬間移動過去砍，所以一直點就打比較快</small></div></div><div class="rl"><div>加人數<small>只有見習勇者有上限，買一次多 2 個。雇來的勇者沒有上限，會一直來</small></div></div><div class="rl"><div>裝備和暴擊<small>跟你最強的勇者一樣好，所以勇者強，他也會強</small></div></div><div class="rl"><div>在哪裡看有沒有打贏<small>「更多」裡的公司報表，會寫誰打最多</small></div></div></div><button class="go">關閉</button>`);icon(ov.querySelector('canvas'),'rec_3');on('.go',close);}
const BMT=['1 級','10 級','100 級','全部'];
const set=(o,k,v)=>{if(o['_'+k]!==v){o['_'+k]=v;if(k==='t')o.textContent=v;else if(k==='h')o.innerHTML=v;else if(k==='w')o.style.width=v;else if(k==='c')o.className=v;else if(k==='d')o.style.display=v;}};
function refresh(){set($('#gt'),'t',fmt(S.gold));set($('#inc'),'t',S.inc>0?'每秒 +'+fmt(Math.max(1,S.incT||S.inc)):'');panes();
 const nh=nextHire();if(tab==='team'){
 {const T=TPR,[c,k]=tlMany(),ok=k>0&&S.gold>=c,c1=ok||k?c:tlCost(),pn=tnCost(),fl=S.tn>=PNX.length;set(T.n,'h',`見習勇者<em>${S.tl} 級</em>`);set(T.s,'t',`場上 ${C.nT}/${C.tN} 人`);set(T.b,'c','buy'+(ok?' ok':''));set(T.bi,'w',Math.min(100,Math.floor(S.gold/c1*100))+'%');set(T.bs,'h',`升 ${Math.max(1,k)} 級<small>${fmt(c1)}</small>`);set(T.p,'c','buy b2'+(S.gold>=pn?' ok':''));set(T.pi,'w',fl?'0':Math.min(100,Math.floor(S.gold/pn*100))+'%');set(T.ps,'h',fl?`${C.tN} 人<small>滿級了</small>`:`上限 +2 人<small>${fmt(pn)}</small>`);}
 const sh=nh<0?-1:S.lv.findIndex((l,i)=>i>nh&&!l);CLS.forEach((c,i)=>{const R=rows[i],l=S.lv[i],see=l||i===nh||i===sh;set(R.r,'d',see?'flex':'none');if(!see)return;set(R.r,'c','row'+(l?'':i===nh?' new':' new far'));const nm=c.id+(l?evoS(l):0)+'_0';const nk=nm+(i===sh?'s':'');if(R.k!==nk){R.k=nk;icon(R.cv,nm,i===sh?{at:AT.s}:null);}
  if(i===sh){set(R.n,'h','？？？');set(R.s,'t','雇了上一個，才知道是誰');set(R.x,'w','0%');set(R.b,'c','buy');set(R.bi,'w','0');set(R.bs,'h','？？？');return;}const[c0,k]=lvMany(i),ok=k>0&&S.gold>=c0,p=k?c0:lvCost(i);set(R.n,'h',c.n+(l?`<em>${l} 級</em><em class="pp">${fmt(S.n[i])} 人</em>`:'')+(l&&[0,1,2].some(g=>S.iron>=gCost(S.gear[i][g]))?'<em class="fe">可強化</em>':''));
  set(R.s,'t',l?`每秒 ${fmt(C.dp[i]*(S.hx||3))}　${c.d}`:c.d);const nx=TLV.find(m=>m>l),pv=[...TLV].reverse().find(m=>m<=l)||0;set(R.x,'w',nx?Math.round((l-pv)/(nx-pv)*100)+'%':'100%');
  set(R.b,'c','buy'+(ok?' ok':''));set(R.bi,'w',Math.min(100,Math.floor(S.gold/p*100))+'%');set(R.bs,'h',`${l?`升 ${Math.max(1,k)} 級`:'雇用'}<small>${fmt(p)}</small>`);});}
 set($('#bmb'),'d',tab==='team'&&(S.tut>=99||S.tl>8)&&!S.fold?'':'none');set($('#bmb'),'t','一次 '+BMT[S.bm||0]);
 {const M=$('#more'),far=nh>=0&&tab==='team'&&S.gold>=lvCost(nh)&&rows[nh].r.offsetTop-L.offsetTop>L.scrollTop+L.clientHeight-20;set(M,'c',far?'hire':'');set(M,'t',far?`可以雇${CLS[nh].n}了，點我過去 ▼`:'往上滑，下面還有');}
 set($('#more'),'d',L.scrollHeight-L.clientHeight-L.scrollTop>14?'block':'none');
 const b=$('#build'),cb=canBuild(),p=roomCost();set(b,'d',S.camp>0?'block':'none');if(S.camp>0){const ok=cb&&S.gold>=p;set(b,'c','buy'+(ok?' ok':''));set(b.firstChild,'w',cb?Math.min(100,Math.floor(S.gold/p*100))+'%':'0');set(b.lastChild,'h',cb?`蓋一間店　${fmt(p)}<small>蓋在第 ${S.rooms.length+1} 層，那一層就不出怪</small>`:S.rooms.length>=45?'45 間店，蓋滿了<small>之後可以幫每間店升級</small>':`再往上爬一點，才能再蓋<small>店和封印要離最上面 6 層以上</small>`);}
 sealBtn();
 // 目標
 const o=floor(S.f);let hp=0,mx=0;for(const m of o.ms){hp+=Math.max(0,m.dead?0:m.hp);mx+=m.mx;}const bs=o.ms.find(m=>m.b);set($('#g1'),'t',`第 ${S.f} 層`+(bs?`　${bs.b>1?'塔主 ':'守衛 '}${GN[bs.ty]}`:regOf(S.f)?`　${REG[regOf(S.f)].n}${reg2(S.f)?'＋'+REG[reg2(S.f)].n:''}`:''));const nxg=S.camp+BL,no=nextOpen();set($('#g2'),'t',o.wait?'選一條路':bs?'打贏拿寶箱':no&&no[0]-S.f>0&&no[0]-S.f<=5?`${no[0]} 層：${no[1]}`:`再 ${nxg-S.f} 層有寶箱`);set($('#g3'),'w',(mx?hp/mx*100:0).toFixed(1)+'%');
 const rg=(C.rage||1)-1;set($('#rage'),'d',rg>.08?'block':'none');if(rg>.08)set($('#rage'),'t',`卡住了，大家火大：攻擊 +${rg<10?Math.round(rg*100)+'%':fmt(rg*100)+'%'}`);
 const ru=$('#rush');set(ru,'c',S.rushT>0?'on':'');set(ru.firstChild,'w',(S.rushT>0?S.rushT/(8+4*R_('ho')+2*upL('rush')):S.rush)*100+'%');set(ru.lastChild,'t',S.rushT>0?'全員衝鋒！攻擊加倍':S.rush>.55?'再點快一點！':'點塔叫人，點滿就衝鋒');
 set($('#chestb'),'d',S.chest.length?'block':'none');set($('#chestb'),'t',S.chest.length>1?`開寶箱 ×${S.chest.length}`:'開寶箱');set($('#relb'),'d',Object.keys(S.rel).length?'':'none');
 const away=camMode===1;set($('#camb'),'d',S.rooms.length?'':'none');set($('#camb'),'t',away?'回最前面':'看我的店');
 set($('#oddb'),'d',S.odd?'block':'none');set($('#doorb'),'d',S.door?'block':'none');if(S.door)set($('#doorb'),'t',S.tut>=99?`選路 ${Math.ceil(S.doorT)}`:'選路');
 const bf=[];if(S.king)bf.push(`國王在看：連爆 ${S.king.n}（${Math.ceil(S.king.t)} 秒）`);const BN={big:'大家都是巨人',shop:'店威力 ×3',fast:'店動得更勤',gold:'錢 ×3'};for(const k in S.bf)if(S.bf[k]>0)bf.push(`${BN[k]} ${Math.ceil(S.bf[k])}`);set($('#buff'),'t',bf.join('　'));set($('#buff'),'d',bf.length?'block':'none');afford();}
// ----- 公司、怪物分頁 -----
const starS=n=>'★'.repeat(n);const freeStaff=()=>S.staff.filter(m=>!S.mgr.includes(m.id));
const canMerge=()=>{const h={};for(const m of S.staff){if(m.s>=5)continue;const k=m.k+m.s;if(h[k])return m;h[k]=1;}return null;};
const tabY={};function setTab(t){tabY[tab]=L.scrollTop;tab=t;for(const b of document.querySelectorAll('#tabs button'))b.classList.toggle('on',b.dataset.t===t);PT.style.display=t==='team'?'':'none';PS.style.display=t==='shop'?'':'none';PM.style.display=t==='mon'?'':'none';PU.style.display=t==='up'?'':'none';PX.style.display=t==='sys'?'':'none';PS._k=PM._k=PU._k=PX._k='';setFold(0);refresh();L.scrollTop=tabY[t]||0;}
function setFold(v){S.fold=v?1:0;$('#panel').classList.toggle('fold',!!v);$('#foldb').textContent=v?'打開 ▲':'收起 ▼';}
function spIcon(c,m,o){icon(c,(m.s>=4?'B':'')+m.k+'_0',o);}
function sealBtn(){const b=$('#sealb');set(b,'d',S.camp>0?'block':'none');if(!(S.camp>0))return;const op=sealOpen(),ca=canSeal(),c=sealCost(),ok=ca&&S.gold>=c,n=S.seal||0;set(b,'c','buy seal'+(ok?' ok':''));set(b.firstChild,'w',ca?Math.min(100,Math.floor(S.gold/c*100))+'%':'0');
 set(b.lastChild,'h',!op?`怪物封印<small>爬到第 ${cf('so')} 層開放</small>`:ca?`怪物封印 ${n} 級　${fmt(c)}<small>再封 ${cf('sn')} 層，怪從第 ${S.rooms.length+sealN()+cf('sn')+1} 層開始出</small>`:`怪物封印 ${n} 級<small>現在怪從第 ${base()+1} 層開始出。再往上爬一點，才能再封</small>`);}
function panes(){const fr=freeStaff(),empty=S.rooms.findIndex((r,i)=>!mgrOf(i)),bOk=canBuild()&&S.gold>=roomCost();set($('#tabs'),'d',S.camp>0||S.tier>0||S.staff.length?'flex':'none');
 $('#t_shop').classList.toggle('hot',tab!=='shop'&&(bOk||(empty>=0&&fr.length>0)));$('#t_team').classList.toggle('hot',tab!=='team'&&nextHire()>=0&&S.gold>=lvCost(nextHire()));$('#t_up').classList.toggle('hot',tab!=='up'&&S.tut>=99&&UP.slice(0,9).some(u=>!upL(u.k)&&S.med>=u.c(0)));
 if(tab==='shop'){const k=S.rooms.map((r,i)=>r+(mgrOf(i)?mgrOf(i).k+mgrOf(i).s:'-')+(S.slv[i]||0)).join()+fr.length;if(PS._k!==k){PS._k=k;shopPane(fr);}}
 if(tab==='mon'){const k=S.staff.map(m=>m.k+m.s+(S.mgr.includes(m.id)?'w':'')).join()+Object.keys(S.disc).length;if(PM._k!==k){PM._k=k;monPane();}}
 if(tab==='up'){const k=S.med+JSON.stringify(S.up)+JSON.stringify(S.off)+S.f;if(PU._k!==k){PU._k=k;upPane();}}
 if(tab==='sys'){const k=JSON.stringify(S.ach)+S.top+Object.keys(S.rel).length;if(PX._k!==k){PX._k=k;sysPane();}}}
function shopPane(fr){const box=$('#shops');const lk=S.rooms.map((_,i)=>links(i).length);const best=bestChain();
 $('#shophint').innerHTML=S.rooms.length?`<span>一次最多連爆 <b>${best}</b></span><button class="mini" id="autoseat">幫我排座位</button>`:'<span>蓋一間店，讓怪物來當店長</span>';const as=$('#autoseat');if(as)as.onclick=()=>{au();idle=0;const b0=bestChain(),nw=autoSeat(),b1=bestChain();log('Z');sfx('room');toast(b1>b0?`排好了！最多連爆 ${b0} → ${b1}`:nw?`發現 ${nw} 間新怪店`:'已經是很好的排法了');save();refresh();};
 box.innerHTML=S.rooms.map((r,i)=>i).reverse().map(i=>{const r=S.rooms[i],m=mgrOf(i),c=chainAt(i);return`<div class="row shop${m?'':' need'}" data-i="${i}"><canvas width="44" height="44"></canvas><div class="m"><div class="n">${shopName(r,m)}<em>${S.slv[i]?'Lv'+(S.slv[i]+1)+' ':''}${m?starS(m.s):''}${c>1?' 連鎖×'+c:''}</em></div><div class="s">${TRG[r]} → ${m?SPC[m.k].s:'還沒有店長'}</div><div class="s">${m?(lk[i]?`<i class="ok">接到 ${ROOM[SPC[m.k].out].n}${lk[i]>1?' ×'+lk[i]:''}</i>`:`<i class="no">缺 ${ROOM[SPC[m.k].out].n}，接不下去</i>`):'點我選一隻怪物'}</div></div><button class="mini seatb${m||!fr.length?'':' hotb'}">${m?'換人':'選店長'}</button>${(S.slv[i]||0)<10?`<button class="mini upb" data-g="${shopCost(i)}">升級<small>${fmt(shopCost(i))}</small></button>`:''}</div>`;}).join('');
 box.querySelectorAll('.row').forEach(e=>{const i=+e.dataset.i,m=mgrOf(i),c=e.querySelector('canvas');if(m)spIcon(c,m);else roomIcon(c,S.rooms[i]);e.addEventListener('click',ev=>{au();idle=0;if(ev.target.closest('.upb')){if(buyShop(i)){log('B');sfx('room');toast(`${shopName(S.rooms[i],mgrOf(i))}升到 Lv${S.slv[i]+1}`);}else{sfx('no');toast('錢還不夠');}refresh();return;}seat(i);});});}
function roomIcon(c,k){const m=R_JSON[k],x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(RM,m[0]+72,m[1],64,64,0,0,44,44);}
function monPane(){const g={},need=wantStaff();for(const m of S.staff){const k=m.k+m.s;(g[k]=g[k]||[]).push(m);}const ks=Object.keys(g).sort((a,b)=>g[b][0].s-g[a][0].s||SPK.indexOf(g[a][0].k)-SPK.indexOf(g[b][0].k)),dn=Object.keys(S.disc).length;
 PM.innerHTML=`<div class="hint"><button class="mini${spareMerge(1)?' hotb':''}" id="mall">合體多的</button><button class="mini" id="cdx">怪店圖鑑 ${dn}/81</button></div>`+(ks.length?ks.map(k=>{const a=g[k],m=a[0],w=a.filter(x=>S.mgr.includes(x.id)).length;return`<div class="row" data-k="${k}"><canvas width="44" height="44"></canvas><div class="m"><div class="n">${SPC[m.k].n}<em>${starS(m.s)}${a.length>1?'　×'+a.length:''}</em></div><div class="s">${SPC[m.k].fx}</div><div class="s">${w?`${w} 隻上班中`:'還沒有工作'}</div></div>${a.length>1&&m.s<5?'<button class="mini">合體</button>':''}</div>`;}).join('')+`<div class="hint"><span>店長做久了會自己升星，不合體也沒關係。${S.staff.length>need?`多 ${S.staff.length-need} 隻可以合`:`現在 ${S.staff.length} 隻，先留著當店長，不用合`}</span></div>`:'<div class="hint"><span>打贏守衛，牠就會來上班</span></div>');
 PM.querySelectorAll('.row').forEach(e=>{const a=g[e.dataset.k];spIcon(e.querySelector('canvas'),a[0]);const b=e.querySelector('button');if(b)b.addEventListener('click',()=>{au();idle=0;doMerge(a[0].k,a[0].s);});});
 $('#cdx').onclick=()=>{au();codex();};$('#mall').onclick=()=>{au();idle=0;const n=spareMerge();if(!n){toast('沒有多出來的，不用合');return;}recalc();log('M'+n);sfx('evo');toast(`合體 ${n} 次！`);save();refresh();};}
function doMerge(k,s){const m=merge(k,s);if(!m)return;recalc();log('M1');sfx('evo');const nm=SPC[k].n;open('merge',`<p>合體成功！</p><canvas class="big" width="64" height="64" style="width:170px;height:170px"></canvas><h2>${nm} ${starS(m.s)}</h2><p>${m.s} 顆星：同一次連爆裡，牠的店可以動 ${m.s} 次，威力也更大。</p>${S.staff.length<S.rooms.length?'<p>怪物比店少了，會有店空下來。</p>':''}<button class="go">好</button>`);spIcon(ov.querySelector('canvas'),m);on('.go',close);save();}
// 選店長
function seat(i){const r=S.rooms[i],cur=mgrOf(i);const seen={},Ls=[];for(const m of [...S.staff].sort((a,b)=>b.s-a.s)){const w=S.mgr.indexOf(m.id);const k=m.k+m.s+(w>=0?'w'+w:'');if(seen[k]||m===cur)continue;seen[k]=1;const M=S.mgr.slice(0,S.rooms.length).map(id=>id?staffOf(id):null);if(w>=0)M[w]=cur;M[i]=m;Ls.push({m,w,n:chainLen(i,M),b:Math.max(...M.map((_,j)=>chainLen(j,M)))});}
 if(!Ls.length&&!cur){toast('還沒有閒著的怪物。打贏守衛就會有');return;}const mx=Math.max(1,...Ls.map(o=>o.b)),b0=bestChain();Ls.sort((a,b)=>(a.w>=0)-(b.w>=0)||b.b-a.b);
 open('seat',`<h2>誰來當${ROOM[r].n}的店長？</h2><p>${TRG[r]}時，店長就會出手。<br>${TRW[r]}</p><div class="grid">${Ls.map((o,j)=>{const m=o.m,key=r+'_'+m.k,kn=S.disc[key],out=SPC[m.k].out,has=S.rooms.some((x,q)=>x===out&&q!==i||x===out&&q===i);return`<button class="rl pick${o.b===mx&&o.b>1?' best':''}" data-j="${j}"><canvas width="44" height="44"></canvas><div><span>${SPC[m.k].n} ${starS(m.s)}　<b>${kn?shopName(r,m):'？？？'}</b></span><small>${SPC[m.k].fx}</small><small>${has?`<i class="ok">會接到你的${ROOM[out].n}</i>`:`<i class="no">要有${ROOM[out].n}才接得下去</i>`}　最多連爆 ${o.b}${o.w>=0?`　（現在在${shopName(S.rooms[o.w],m)}）`:''}</small></div></button>`;}).join('')}</div><button class="go alt" id="xx">先不要</button>`);
 ov.querySelectorAll('.pick').forEach((e,j)=>{spIcon(e.querySelector('canvas'),Ls[j].m);e.addEventListener('click',()=>{const o=Ls[j],nw=assign(i,o.m.id);log('A'+S.rooms[i][0]+o.m.k[0]+(o.b));sfx('room');close();const b1=bestChain();if(nw)reveal(i,b0,b1);else toast(b1>b0?`最多連爆 ${b0} → ${b1}`:'換好了');save();});});on('#xx',close);}
function shopPic(c,r,m){const q=R_JSON[r],x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(RM,q[0],q[1],208,64,0,0,208,64);x.globalAlpha=.2;x.fillStyle=SPC[m.k].c;x.fillRect(0,0,208,59);x.globalAlpha=1;const d=(n,X,Y,k)=>{const a=A_JSON[n];x.drawImage(pg(a),a[0],a[1],a[2],a[3],Math.round(X+a[4]*k),Math.round(Y+a[5]*k),a[2]*k,a[3]*k);};d(m.k+'_0',40,54,.6);d(m.k+'_1',168,55,.6);d('B'+m.k+'_3',106,55,.9);}
function reveal(i,b0,b1){const m=mgrOf(i),r=S.rooms[i],n=Object.keys(S.disc).length;sfx('chest');open('reveal',`<p>新的怪店！（圖鑑 ${n}/81）</p><canvas class="big" width="208" height="64" style="width:100%;max-width:400px;border-radius:8px"></canvas><h2>${shopName(r,m)}</h2><p style="font-size:17px;color:#f7c23c">${TRG[r]}時，${SPC[m.k].fx}</p>${b1>b0&&b1>1?`<p>接起來了！最多連爆 ${b1}</p>`:links(i).length?'':`<p>再有一間${ROOM[SPC[m.k].out].n}，就能一間接一間連爆。</p>`}${n%9===0?'<p style="color:#6fe0d0">圖鑑獎勵：所有店永久變強 20%，再送一個寶箱</p>':''}<button class="go">開店！</button>`);if(n%9===0)S.chest.push(0);shopPic(ov.querySelector('canvas'),r,m);on('.go',()=>{close();save();});}
function codex(){const n=Object.keys(S.disc).length;open('codex',`<h2>怪店圖鑑 ${n}/81</h2><p>每發現 9 間，所有店永久變強 20%。現在 +${Math.floor(n/9)*20}%</p><div class="cdx"><span></span>${SPK.map(k=>`<canvas width="34" height="34" data-r="${k}_0"></canvas>`).join('')}${RK.map(r=>`<span>${ROOM[r].n.slice(0,2)}</span>`+SPK.map(k=>`<button data-r2="${r}" data-k2="${k}" style="${S.disc[r+'_'+k]?'background:'+SPC[k].c:''}">${S.disc[r+'_'+k]?'':'？'}</button>`).join('')).join('')}</div><p id="cx">點格子看是什麼店</p><button class="go">關閉</button>`);paintRel();ov.querySelectorAll('[data-r2]').forEach(b=>b.addEventListener('click',()=>{const r=b.dataset.r2,k=b.dataset.k2,d=S.disc[r+'_'+k];$('#cx').textContent=(d?SHOP[r][SPK.indexOf(k)]:'？？？')+`：${ROOM[r].n} ＋ ${SPC[k].n}。${d?`${TRG[r]}時，${SPC[k].fx}`:'還沒開過'}`;}));on('.go',close);}
// 選路
function doors(){if(!S.door)return;const have=new Set(S.staff.map(m=>m.k));open('door',`<h2>接下來 ${BL} 層，要打哪裡？</h2>`+S.door.map(K=>{const [k,k2]=K.split('+'),g=REG[k],ms=[...new Set(g.ms)],nw=ms.some(m=>!have.has(m));return`<button class="card" data-k="${K}"><canvas width="208" height="64"></canvas><div class="h"><span>${g.n}${k2?' ＋ '+REG[k2].n:''}</span><span>${nw?'<span class="tag">有新怪物</span>':''}${g.hp>=1.3?' <span class="tag red">硬</span>':''}${g.gd>=1.4?' <span class="tag">錢多</span>':''}</span></div><div class="d">${g.r}${k2?'；'+REG[k2].r:''}<br>會來上班：${ms.map(m=>SPC[m].n+'（'+SPC[m].s+'）').join('、')}</div></button>`;}).join(''));
 ov.querySelectorAll('.card').forEach(b=>{const g=REG[b.dataset.k.split('+')[0]],c=b.querySelector('canvas'),x=c.getContext('2d');roomPic(c,'r'+g.i+'_0');[...new Set(g.ms)].forEach((m,j)=>{const a=A_JSON[m+'_0'];x.drawImage(pg(a),a[0],a[1],a[2],a[3],150-j*34+a[4],54+a[5],a[2],a[3]);});b.addEventListener('click',()=>{const k=b.dataset.k;log('D'+k);pickDoor(k);close();save();});});}
// 怪事
function oddBox(){const o=ODD.find(q=>q.k===S.odd);if(!o){S.odd=null;return;}const q=o.q(),A=o.a(),B=o.b();open('odd',`<canvas class="big" width="64" height="64" style="width:128px;height:128px"></canvas><h2>${q}</h2>`+[A,B].map((a,i)=>`<button class="card opt" data-i="${i}"><div class="h"><span>${a[0]}</span></div><div class="d">${a[1]}</div></button>`).join(''));icon(ov.querySelector('canvas'),'B'+o.who+'_0');
 ov.querySelectorAll('.opt').forEach(b=>b.addEventListener('click',()=>{const a=b.dataset.i==='0'?A:B,r=a[2]();log('O'+o.k+b.dataset.i);S.odd=null;stat('odd');close();toast(r);sfx('evo');save();}));}
let toT=0;function toast(s){const T=$('#toast');T.innerHTML='<div></div>';T.firstChild.textContent=s;$('#news').style.opacity=0;nwK=0;clearTimeout(toT);toT=setTimeout(()=>T.innerHTML='',1700);}
const ov=$('#ov');let modal=null;function open(k,html){modal=k;ov.className=k;ov.innerHTML=html;ov.style.display='flex';ov.scrollTop=0;}
function close(){modal=null;ov.style.display='none';ov.innerHTML='';refresh();}
const on=(q,fn)=>{const e=ov.querySelector(q);if(e)e.addEventListener('click',()=>{au();fn();});};
function roomPic(c,k){const m=R_JSON[k],x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(RM,m[0],m[1],208,64,0,0,208,64);}
function draft(){const w=wants(),hs={};for(const m of S.staff)if(!hs[SPC[m.k].out])hs[SPC[m.k].out]=m;open('draft',`<h2>第 ${S.rooms.length+1} 層要蓋什麼？</h2>`+S.offer.map(k=>{const c=chainOf(k),R=ROOM[k],q=hs[k];return`<button class="card${w.includes(k)?' ch':''}" data-k="${k}"><canvas width="208" height="64"></canvas><div class="h"><span>${R.n}</span>${w.includes(k)?`<span class="tag">${SPC[q.k].n}會接過來</span>`:c>1?`<span class="tag">連鎖店 ×${c}</span>`:''}</div><div class="d">${R.d(c)}<br>有店長的話：${TRG[k]}就會動</div></button>`;}).join(''));
 ov.querySelectorAll('.card').forEach(b=>{roomPic(b.querySelector('canvas'),b.dataset.k);b.addEventListener('click',()=>{const k=b.dataset.k,c=chainOf(k);pickRoom(k);log('R'+k);close();sfx('room');const n=S.rooms.length;camMode=2;camT=n*FHt+GR-VH*.55;camHold=1.5;for(let i=0;i<40;i++)setTimeout(()=>dust(OX+Math.random()*RW,n*FHt-20-Math.random()*40,2,'#ffe9b0'),i*18);toast(ROOM[k].n+'蓋好了！'+(c>1?` 連鎖店 ×${c}`:''));if(S.tut>=99&&freeStaff().length)setTimeout(()=>{if(!modal&&S.rooms.length===n&&!mgrOf(n-1))seat(n-1);},1300);save();});});}
function relCard(k,l){return`<canvas class="big" width="60" height="60" style="width:150px;height:150px" data-r="r_${k}"></canvas><h2>${REL[k].n}${l>1?'　'+l+' 級':''}</h2><p>${REL[k].d(l)}</p>`;}
function paintRel(){ov.querySelectorAll('[data-r]').forEach(c=>icon(c,c.dataset.r));}
function chest(){if(!S.chest.length)return;const first=Object.keys(S.rel).length===0?'gi':null;const k=openChest(first);log('C'+k);sfx('chest');open('rel',`<p>${S.rel[k]>1?'同一個寶物，變更強了！':'拿到寶物！'}</p>`+relCard(k,S.rel[k])+'<button class="go">收下</button>');paintRel();on('.go',()=>{close();save();});}
function relList(){const ks=Object.keys(S.rel),u=C.u;open('list',`<h2>寶物套裝</h2><p>湊齊一組，就有額外效果</p><div class="grid">${SETS.map((q,i)=>`<div class="rl${setOn(i)?' done':''}"><div>${q.n}　${q.r.filter(k=>S.rel[k]).length}/${q.r.length}<small>${q.d}</small><small>${q.r.map(k=>S.rel[k]?`<i class="ok">${REL[k].n}</i>`:'？？？').join('、')}</small></div></div>`).join('')}</div><h2>我的寶物</h2><div class="grid">${ks.map(k=>`<div class="rl"><canvas width="44" height="44" data-r="r_${k}"></canvas><div>${REL[k].n}　${S.rel[k]} 級<small>${REL[k].d(S.rel[k])}</small></div></div>`).join('')}</div>${S.rooms.length?`<h2>樓層加起來</h2><div class="grid">${Object.keys(ROOM).filter(k=>u[k]).map(k=>`<div class="rl"><div>${ROOM[k].n}<small>${ROOM[k].d(u[k])}</small></div></div>`).join('')}</div>`:''}<button class="go">關閉</button>`);paintRel();on('.go',close);}
const mm=t=>{t=Math.round(t);return t<60?t+' 秒':t<3600?Math.floor(t/60)+' 分':Math.floor(t/3600)+' 小時 '+Math.floor(t%3600/60)+' 分';};
// ----- 新聞 -----
let nwT=6,nwK=0;function setNews(s,p){$('#toast').innerHTML='';const e=$('#news');e.textContent=s;e.style.opacity=1;nwK=p?8:7;nwT=p?16:12+Math.random()*8;}
function newsT(dt){if(nwK>0){nwK-=dt;if(nwK<=0)$('#news').style.opacity=0;}nwT-=dt;if(nwT<=0&&S.tut>=99&&!modal){let s=null,n=0;while(!s&&n++<12){try{s=pick(NEWS)();}catch(e){s=null;}}if(s)setNews('公司新聞：'+s);else nwT=5;}}
// ----- 買得起就變金色 -----
function afford(){for(const e of document.querySelectorAll('[data-g]'))e.classList.toggle('ok2',S.gold>=+e.dataset.g);for(const e of document.querySelectorAll('[data-i]'))if(e.classList.contains('mini'))e.classList.toggle('ok2',S.iron>=+e.dataset.i);for(const e of document.querySelectorAll('[data-m]'))e.classList.toggle('ok2',S.med>=+e.dataset.m);}
// ----- 勇者細節 -----
function lvN(i,n){let c=0,k=0;while(k<n){const q=lvCost(i,S.lv[i]+k);if(n===1e3&&c+q>S.gold)break;c+=q;k++;}return[c,k];}
let hi=0;function heroOpen(i,keep){if(!known(i)){sfx('no');toast('雇了上一個，才知道是誰');return;}au();idle=0;hi=i;const c=CLS[i],l=S.lv[i],t=C.T[i],g=S.gear[i],y=keep?ov.scrollTop:0,tot=Object.values(C.dm||{}).reduce((a,b)=>a+b,0),pcD=tot?(C.dm[i]||0)/tot*100:0,c1=lvCost(i),[c10]=lvN(i,10),[cm,km]=lvN(i,1e3);
 open('hero',`<div class="hnav"><button class="mini" id="hp">◀</button><h2>${c.n}　${l} 級</h2><button class="mini" id="hn">▶</button></div><canvas class="big" width="70" height="60" style="width:175px;height:150px"></canvas><p>${c.d}</p>
 <div class="hst"><div><small>每秒傷害</small>${fmt(C.dp[i]*(S.hx||3))}</div><div><small>血量</small>${fmt(C.h[i])}</div><div><small>每秒出手</small>${(1/C.cds[i]).toFixed(1)}</div><div><small>裝備加成</small>×${gMul(g[0]).toFixed(1)}</div><div><small>暴擊率</small>${Math.round(C.cr[i]*100)}%</div><div><small>打出的傷害</small>${pcD<.1?'0':pcD.toFixed(1)}%</div></div>
 <div class="hl"><button class="mini" data-g="${c1}" id="l1">${l?'升 1 級':'雇用'}<br><small>${fmt(c1)}</small></button><button class="mini" data-g="${c10}" id="l10">升 10 級<br><small>${fmt(c10)}</small></button><button class="mini" data-g="${km?cm:c1}" id="lm">升到底<br><small>${km} 級</small></button></div>
 <h2 style="font-size:18px">裝備　鐵 ${fmt(S.iron)}</h2><div class="grid">${GEAR.map(q=>{const v=g[q.k],qq=gq(v);return`<div class="rl"><canvas width="40" height="40" data-r="${['t_wep','t_arm','r_bo'][q.k]}"></canvas><div><span style="color:${GC[qq]}">${GQ[qq]}${q.n} +${v}</span><small>${q.k===2?`${q.d} +${Math.min(50,v)*2}%`:`${q.d} ×${gMul(v).toFixed(2)} → ×${gMul(v+1).toFixed(2)}`}</small><small>${v%5===4?'下一級換顏色，大幅變強！':`再 ${5-v%5} 級換顏色`}</small></div><button class="mini gb" data-k="${q.k}" data-i="${gCost(v)}">強化<br><small>鐵 ${fmt(gCost(v))}</small></button></div>`;}).join('')}</div>
 <h2 style="font-size:18px">技能（隨時可以換）</h2>${TLV.map((L,j)=>`<div class="tal${l>=L?'':' lk'}"><h3>${l>=L?L+' 級技能':`${L} 級開放`}</h3>${[0,1].map(k=>{const q=c.t[j*2+k];return`<button data-j="${j}" data-k="${k}" class="${(S.tal[i][j]?1:0)===k&&l>=L?'on':''}">${q[0]}<small>${tDesc(q[1])}</small></button>`;}).join('')}</div>`).join('')}<button class="go">關閉</button>`);
 icon(ov.querySelector('canvas'),c.id+evoS(l)+'_3');paintRel();ov.scrollTop=y;afford();
 const mv=d=>{let k=i;do k=(k+d+NH)%NH;while(!known(k));heroOpen(k);};on('#hp',()=>mv(-1));on('#hn',()=>mv(1));
 const up=n=>{let k=0;while(k<n&&S.gold>=lvCost(i)){S.gold-=lvCost(i);S.lv[i]++;k++;}changed();if(!k){sfx('no');toast('錢還不夠');return;}log('L'+i);sfx(k>1?'evo':'buy');heroOpen(i,1);};on('#l1',()=>up(1));on('#l10',()=>{if(S.gold>=lvN(i,10)[0])up(10);else{sfx('no');toast('錢還不夠 10 級');}});on('#lm',()=>up(1e3));
 ov.querySelectorAll('.gb').forEach(b=>b.addEventListener('click',()=>{const r=buyGear(i,+b.dataset.k);if(!r){sfx('no');toast(S.lv[i]?'鐵不夠，打怪會掉':'先雇用他');return;}log('G'+i+b.dataset.k);sfx(r>1?'evo':'buy');if(r>1)toast(`變成${GQ[gq(S.gear[i][+b.dataset.k])]}裝備了！`);heroOpen(i,1);}));
 ov.querySelectorAll('.tal button').forEach(b=>b.addEventListener('click',()=>{const j=+b.dataset.j,k=+b.dataset.k;if(S.lv[i]<TLV[j]){toast(`${TLV[j]} 級才會開放`);return;}S.tal[i][j]=k;log('K'+i+j+k);changed();sfx('buy');heroOpen(i,1);}));on('.go',()=>{close();save();});}
// ----- 加強 -----
function upPane(){const row=u=>{const l=upL(u.k),m=u.m||1,mx=l>=m,on=!S.off[u.k],tg=l>0&&(u.f||u.k==='aTap');return`<div class="row up${l?' got':''}" data-k="${u.k}"><canvas width="44" height="44"></canvas><div class="m"><div class="n">${u.n}<em>${m>1?(l?l+(m<99?'/'+m:'')+' 級':''):''}</em></div><div class="s">${l&&!mx&&!u.f?`${u.d(l)} → ${u.d(l+1)}`:u.d(Math.max(1,l))}</div></div>${tg?`<button class="mini tg${on?' hotb':''}">${on?'開著':'關著'}</button>`:''}${mx?(tg?'':'<button class="mini" disabled>滿了</button>'):`<button class="mini upb" data-m="${u.c(l)}">${l?'加強':'取得'}<small>獎牌 ${Math.min(S.med,9999)}/${u.c(l)}</small></button>`}</div>`;};
 const mn=rebMin(),rd=S.f>=mn;PU.innerHTML=`<div class="hint"><span>獎牌 <b>${S.med}</b></span><span style="font-size:12.5px;color:var(--dim)">打贏守衛、成就、重生會拿到</span></div>`+(S.top>=250||S.tier?`<div class="reb"><div class="m">重生<small>${rd?`現在重生：英魂 +${rebSoul(S.f)}，全部能力變 ×${fmt(fameOf(S.souls+rebSoul(S.f)))}`:`爬到第 ${mn} 層就能重生，現在第 ${S.f} 層`}</small></div><button class="mini${rd?' hotb':''}" id="rebb">${rd?'看看':'說明'}</button></div>`:'')+`<div class="sec">自動神器</div>`+UP.slice(0,10).map(row).join('')+`<div class="sec">戰鬥神器</div>`+UP.slice(10,22).map(row).join('')+`<div class="sec">公司和重生神器</div>`+UP.slice(22).map(row).join('');
 PU.querySelectorAll('.row').forEach(e=>{icon(e.querySelector('canvas'),'u_'+e.dataset.k);const k=e.dataset.k,b=e.querySelector('.upb'),t=e.querySelector('.tg');if(b)b.addEventListener('click',()=>{au();idle=0;if(buyUp(k)){log('V'+k+upL(k));sfx('evo');toast(UPK[k].n+(UPK[k].m>1?` ${upL(k)} 級`:'，打開了'));save();}else{sfx('no');toast('獎牌不夠，打贏守衛就會拿到');}refresh();});if(t)t.addEventListener('click',()=>{au();if(S.off[k])delete S.off[k];else S.off[k]=1;sfx('buy');save();refresh();});});
 const r=$('#rebb');if(r)r.onclick=()=>{au();rebBox();};afford();}
function rebBox(){const mn=rebMin(),rd=S.f>=mn,tr=S.rtr&&S.rtr.t===S.tier?S.rtr.l:(S.rtr={t:S.tier,l:rebTraits()}).l,F=rd?S.f:mn,g=rebSoul(F),a=fameOf(S.souls),b=fameOf(S.souls+g),nx=[200,300,400,500,600,800,1000].filter(x=>x>F).slice(0,3);open('reb',`<h2>${rd?'要重生嗎？':'重生'}</h2><p>從第 ${upL('lift')*BL+1} 層重新開始，但是你會變得超強，前面一口氣衝過去。</p><div class="grid"><div class="rl done"><canvas width="44" height="44" data-r="u_keep"></canvas><div>英魂 +${g}${rd?'':`（第 ${mn} 層）`}<small>攻擊、血量、賺錢：×${fmt(a)} → <b style="color:var(--gold);font-size:16px">×${fmt(b)}</b></small><small>還會送 ${g} 個獎牌</small></div></div><div class="rl"><div>爬越深，英魂多越多<small>${nx.map(x=>`第 ${x} 層：+${rebSoul(x)}`).join('　')}</small></div></div><div class="rl"><div>會留著<small>店長、寶物、裝備、技能、神器、成就、圖鑑、鐵</small></div></div><div class="rl"><div>會重來<small>樓層、錢、勇者等級、見習勇者、蓋好的店</small></div></div></div>${rd?'<h2 style="font-size:19px">這次要玩哪一種？</h2>'+tr.map(k=>`<button class="card opt" data-k="${k}"><div class="h"><span>${k==='none'?'普通':TRAIT[k].n.replace('塔','')}</span></div><div class="d">${k==='none'?'沒有特別規則':TRAIT[k].d}</div></button>`).join(''):`<p>爬到第 ${mn} 層就可以。現在第 ${S.f} 層。</p>`}<button class="go alt" id="xx">${rd?'先不要，繼續爬':'知道了'}</button>`);paintRel();
 ov.querySelectorAll('.opt').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.k;if(!b._s){ov.querySelectorAll('.opt').forEach(q=>{q._s=0;q.classList.remove('ch');});b._s=1;b.classList.add('ch');b.querySelector('.h').innerHTML+='<span class="tag">再點一次，重生</span>';return;}log('T'+k+S.f);if(rebirth(k)){buS=null;P=[];TX=[];cam=0;camMode=0;close();setTab('team');sfx('win');shake=8;toast(`重生！全部能力 ×${fmt(S.fame)}`);save();}}));on('#xx',close);}
// ----- 更多 -----
function sysPane(){const an=Object.values(S.ach).reduce((a,b)=>a+b,0),at=ACH.reduce((a,x)=>a+x.g.length,0),sn=SETS.filter((q,i)=>setOn(i)).length,no=nextOpen(),B=[['ach','成就',`${an}/${at}，每個都送獎牌`],['mk','怪物圖鑑','打越多，打牠越痛'],['cdx2','怪店圖鑑',`${Object.keys(S.disc).length}/81 種`],['rep','公司報表','誰最會打？強在哪裡？'],['rel2','寶物和套裝',`湊齊 ${sn}/7 套`],['wx2','時間和天氣','現在有什麼加成'],['op','之後會開放',no?`下一個：第 ${no[0]} 層`:'全部開放了'],['reb2','重生',S.tier?`重生過 ${S.tier} 次`:'想變更強的時候']];
 PX.innerHTML='<div class="g2">'+B.map(b=>`<button data-b="${b[0]}">${b[1]}<small>${b[2]}</small></button>`).join('')+'</div>';const F={ach:achBox,mk:mkBox,cdx2:codex,rep:repBox,rel2:relList,wx2:wxBox,op:opBox,reb2:rebBox};PX.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{au();idle=0;F[b.dataset.b]();}));}
function achBox(){open('ach',`<h2>成就</h2><div class="grid">${ACH.map(a=>{const i=S.ach[a.k]||0,dn=i>=a.g.length,v=a.v(),g=a.g[Math.min(i,a.g.length-1)];return`<div class="rl${dn?' done':''}"><div>${a.n}　${starS(i)}<small>${dn?'全部完成！':`${fmt(v)} / ${fmt(g)} ${a.u}，獎牌 +${i+1}`}</small><div class="pb"><i style="width:${Math.min(100,v/g*100)}%"></i></div></div></div>`;}).join('')}</div><button class="go">關閉</button>`);on('.go',close);}
function mkBox(){open('mk',`<h2>怪物圖鑑</h2><p>每升一級，打牠傷害 +10%，拿的錢 +10%</p><div class="grid">${SPK.map(k=>{const n=S.mk[k]||0,l=mkLv(k),g=MKT[Math.min(l,MKT.length-1)];return`<div class="rl${l>=MKT.length?' done':''}"><canvas width="44" height="44" data-r="${n?k+'_0':'r_sl'}"${n?'':' style="opacity:.15"'}></canvas><div>${n?SPC[k].n:'？？？'}　${l} 級<small>打倒 ${fmt(n)} / ${fmt(g)}。店長絕招：${n?SPC[k].s:'？'}</small><small>出沒：${FOUND[k]}</small><div class="pb"><i style="width:${Math.min(100,n/g*100)}%"></i></div></div></div>`;}).join('')}</div><button class="go">關閉</button>`);paintRel();on('.go',close);}
function repBox(){const D=C.dm||{},tot=Object.values(D).reduce((a,b)=>a+b,0)||1,nm=k=>k==='s'?'怪店':k==='t'?'見習勇者（你點的）':k==='r'?'寶物、天氣、小幫手':CLS[+k].n,ls=Object.entries(D).sort((a,b)=>b[1]-a[1]).slice(0,8),mul=o=>Object.entries(o).filter(e=>e[1]>1.0001).map(([k,v])=>`${k} ×${v<100?v.toFixed(2):fmt(v)}`).join('　')||'還沒有';
 open('rep',`<h2>公司報表</h2><h2 style="font-size:18px">誰打最多</h2><div class="grid">${ls.map(([k,v])=>`<div class="rl"><div>${nm(k)}　${(v/tot*100).toFixed(1)}%<div class="pb"><i style="width:${v/tot*100}%"></i></div></div></div>`).join('')||'<p>還沒開打</p>'}</div><h2 style="font-size:18px">攻擊強在哪</h2><p>${mul(C.pA)}</p><h2 style="font-size:18px">賺錢強在哪</h2><p>${mul(C.pG)}</p><div class="hst"><div><small>全隊每秒傷害</small>${fmt(C.dps*(S.hx||3)+(C.tdps||0))}</div><div><small>怪店威力</small>×${C.shop.toFixed(1)}</div><div><small>打守衛</small>×${C.boss.toFixed(1)}</div><div><small>玩了</small>${mm(S.time)}</div><div><small>打倒怪物</small>${fmt(S.kills)}</div><div><small>暴擊</small>${fmt(S.st.crit||0)}</div><div><small>最長連爆</small>${S.mxch}</div><div><small>有人倒下</small>${fmt(S.st.ko||0)}</div><div><small>最高樓層</small>${S.top}</div></div><button class="go">關閉</button>`);on('.go',close);}
function wxBox(){const p=phase();open('list',`<h2>時間和天氣</h2>${S.top<40?'<p>爬到第 40 層開放</p>':''}<div class="grid">${PH.map((q,i)=>`<div class="rl${i===p&&S.top>=40?' done':''}"><div>${q.n}<small>${q.d}</small></div></div>`).join('')}</div><h2 style="font-size:18px">天氣</h2><div class="grid">${Object.keys(WT).map(k=>`<div class="rl${k===S.wt&&S.top>=40?' done':''}"><div>${WT[k].n}<small>${WT[k].d}</small></div></div>`).join('')}</div><button class="go">關閉</button>`);on('.go',close);}
function opBox(){open('list',`<h2>之後會開放</h2><div class="grid">${[...OPEN.filter(o=>S.top<o[0]),...OPEN.filter(o=>S.top>=o[0])].map(o=>`<div class="rl${S.top>=o[0]?' done':''}"><div>第 ${o[0]} 層<small>${o[1]}</small></div></div>`).join('')}</div><p>每爬高 100 層，全部能力永久 ×1.4</p><button class="go">關閉</button>`);on('.go',close);}

function cfgBox(){au();open('list',`<h2>調數值</h2><p>按 − 和 ＋，馬上生效。調到喜歡的，按「複製遊玩紀錄」貼給 Claude，就能變成正式的數字。</p><div class="grid">${CFG.map(c=>`<div class="rl"><div style="flex:1">${c.n}<small>${c.t}</small></div><button class="mini cm" data-k="${c.k}">−</button><b class="cv" data-k="${c.k}" style="min-width:58px;text-align:center"></b><button class="mini cp" data-k="${c.k}">＋</button></div>`).join('')}</div><button class="go alt" id="c0">全部恢復</button><button class="go" id="cx1">關閉</button>`);
 const show=()=>ov.querySelectorAll('.cv').forEach(e=>{const c=CFG.find(q=>q.k===e.dataset.k),v=cf(c.k);e.textContent=v+' '+c.u;e.style.color=v===c.d?'':'#f7c23c';});
 const setv=(k,v)=>{const o=cf('hp');S.cfg=S.cfg||{};if(v===CFD[k])delete S.cfg[k];else S.cfg[k]=v;const r=cf('hp')/o;if(r!==1)for(const f in FL)for(const m of FL[f].ms){m.hp*=r;m.mx*=r;}S.pw=S.pw||0;changed(true);for(const u of U)if(u.c===-1){u.hp*=C.tH/u.mx;u.mx=C.tH;}show();sfx('buy');refresh();save();};
 const mv=(k,d)=>{const c=CFG.find(q=>q.k===k),v=cf(k);let i=c.v.indexOf(v);if(i<0)i=c.v.findIndex(x=>x>=v);i=Math.max(0,Math.min(c.v.length-1,i+d));setv(k,c.v[i]);};
 ov.querySelectorAll('.cm').forEach(b=>b.addEventListener('click',()=>mv(b.dataset.k,-1)));ov.querySelectorAll('.cp').forEach(b=>b.addEventListener('click',()=>mv(b.dataset.k,1)));on('#c0',()=>{for(const c of CFG)if(cf(c.k)!==c.d)setv(c.k,c.d);show();});on('#cx1',close);show();}
function menu(){open('menu',`<h2>選單</h2><button class="go alt" id="m1"></button><button class="go alt" id="m2"></button><button class="go alt" id="m6"></button><button class="go alt" id="m7"></button><button class="go alt" id="m8"></button><button class="go" id="m3">複製遊玩紀錄（給 Claude 看）</button><button class="go alt" id="ma">調數值（測試用）</button><button class="go alt" id="m4">備份存檔</button><button class="go alt" id="m5">重新開始</button><button class="go" id="m9">關閉</button>`);const f=()=>{$('#m1').textContent='音效：'+(snd?'開':'關');$('#m2').textContent='音樂：'+(mus?'開':'關');$('#m6').textContent='手指提示：'+(S.nohint?'關':'開');};f();const f7=()=>$('#m7').textContent='震動：'+(S.novib?'關':'開');f7();const f8=()=>$('#m8').textContent=`畫面最多 ${S.mxu||1000} 人（會卡就調小，力氣不變）`;f8();on('#m8',()=>{const a=[1000,300,100];S.mxu=a[(a.indexOf(S.mxu||1000)+1)%3];let n=0;U=U.filter(u=>u.c<0||u.fr||++n<=S.mxu-FRH);f8();save();});on('#m7',()=>{S.novib=S.novib?0:1;f7();vib(20);save();});on('#m6',()=>{S.nohint=S.nohint?0:1;f();save();});on('#m1',()=>{snd^=1;f();save();});on('#m2',()=>{mus^=1;f();save();});on('#m3',()=>copyBox('遊玩紀錄',report(),'貼給 Claude，不用自己形容哪裡好玩。'));on('#ma',cfgBox);on('#m4',()=>{const c=btoa(unescape(encodeURIComponent(JSON.stringify(pack()))));open('save',`<h2>備份存檔</h2><p>複製這串存起來。換手機或不見了，貼回來按「讀取」。</p><textarea id="ta"></textarea><button class="go" id="cp">複製</button><button class="go alt" id="ld">讀取框裡的存檔</button><button class="go alt" id="xx">關閉</button>`);$('#ta').value=c;on('#cp',()=>cpy($('#ta')));on('#ld',()=>{try{const o=JSON.parse(decodeURIComponent(escape(atob($('#ta').value.trim()))));if(!o.lv||!o.rooms)throw 0;boot(o);close();toast('讀取好了');}catch(e){toast('這串不是存檔');}});on('#xx',close);});
 let sure=0;on('#m5',()=>{if(!sure){sure=1;$('#m5').textContent='真的要刪掉全部進度？再按一次';return;}try{localStorage.removeItem(KEY);}catch(e){}boot(null);close();});on('#m9',close);}
function cpy(t){t.focus();t.select();let ok=0;try{ok=document.execCommand('copy');}catch(e){}if(navigator.clipboard)navigator.clipboard.writeText(t.value).then(()=>toast('複製好了'),()=>toast(ok?'複製好了':'請長按框框自己複製'));else toast(ok?'複製好了':'請長按框框自己複製');}
function copyBox(h,s,p){open('copy',`<h2>${h}</h2><p>${p}</p><textarea id="ta" readonly></textarea><button class="go" id="cp">複製</button><button class="go alt" id="xx">關閉</button>`);$('#ta').value=s;on('#cp',()=>cpy($('#ta')));on('#xx',close);}
// 紀錄
const log=s=>{S.log.push(Math.round(S.time)+s);if(S.log.length>1400)S.log.splice(40,200);};
const logf=f=>log('F'+f+'t'+S.taps);
function report(){let o=`【打一層蓋一層 紀錄】玩了 ${mm(S.time)}，重生 ${S.tier} 次，調過的數值 ${CFG.filter(c=>cf(c.k)!==c.d).map(c=>c.n+cf(c.k)+c.u).join('、')||'沒有'}，封印 ${S.seal||0} 級，第 ${S.f} 層，最高 ${S.top}，獎牌 ${S.med}，加強 ${Object.entries(S.up).map(([k,v])=>UPK[k].n+v).join('、')||'無'}，成就 ${Object.values(S.ach).reduce((a,b)=>a+b,0)}，點了 ${S.taps} 下，等級 ${S.lv.join('/')}，房間 ${S.rooms.map(k=>ROOM[k].n[0]).join('')||'無'}，店長 ${S.rooms.map((r,i)=>mgrOf(i)?SPC[mgrOf(i).k].n[0]+mgrOf(i).s:'空').join('')||'無'}，怪物 ${S.staff.length} 隻，圖鑑 ${Object.keys(S.disc).length}，最長連爆 ${S.mxch}，區域 ${S.reg.map(k=>k?k.split('+').map(q=>REG[q].n).join('＋'):'？').join('')}，寶物 ${Object.entries(S.rel).map(([k,v])=>REL[k].n+v).join('、')||'無'}\n`;let last='',n=0,out=[];for(const e of S.log){const m=e.match(/^(\d+)(.*)$/),t=m[1],c=m[2];if(c[0]==='L'){if(last===c){n++;out[out.length-1]=t+c+'x'+n;continue;}n=1;}last=c;out.push(e);}return o+out.join(' ');}
// 存檔
const KEY='tower_guild_v3';let mute=0;
function pack(){const o={};for(const k in S)if(typeof S[k]!=='function')o[k]=S[k];o.last=Date.now();o.snd=snd;o.mus=mus;return o;}
function save(){if(mute)return;try{localStorage.setItem(KEY,JSON.stringify(pack()));}catch(e){}}
function boot(st){P=[];TX=[];EV=[];cam=0;camMode=0;camHold=0;const fresh=!st;load(st);if(st){snd=st.snd==null?1:st.snd;mus=st.mus==null?1:st.mus;}if(fresh)log('S');rows.forEach(r=>r.k='');setTab('team');setFold(S.fold);doorAt=now+1.5;cam=camAuto();tutS=null;buS=null;chS=null;tabY.team=0;L.scrollTop=0;refresh();
 if(st&&st.last){const s=(Date.now()-st.last)/1000;log('B'+Math.round(s));if(s>90&&S.inc>0){const g=offline(s);open('off',`<h2>你不在的時候</h2><p>大家繼續打了 ${mm(Math.min(s,8*3600))}</p><p style="font-size:30px;color:#f7c23c">+${fmt(g)}</p><button class="go">收錢</button>`);on('.go',()=>{close();sfx('coin');sfx('evo');if(S.offer)draft();});return;}}
 if(S.offer)draft();}
// ---------- 手指教學 ----------
let tutS=null;const tut=$('#tut');
const rectOf=e=>{const a=e.getBoundingClientRect(),b=$('#app').getBoundingClientRect();return{x:a.left-b.left,y:a.top-b.top,w:a.width,h:a.height};};
const monRect=()=>{const m=floor(S.f).ms.find(q=>!q.dead);if(!m)return null;const k=SC/DPR,x=(OX+wx(S.f,m.x))*k,y=(top_(S.f)+FEET-14)*k;return{x:x-34,y:y-34,w:68,h:68};};
const shopRow=()=>{const i=S.rooms.findIndex((r,j)=>!mgrOf(j));if(i<0)return null;const e=document.querySelector(`#shops .row[data-i="${i}"]`);if(!e)return null;seeEl(e);return rectOf(e.querySelector('button'));};
const q1=s=>{const e=ov.querySelector(s);return e?rectOf(e):null;};
const TUT=[
 {on:()=>1,say:'點這隻怪，叫人來打牠',r:monRect,done:()=>S.taps>=5},
 {on:()=>S.gold>=lvCost(0),say:'錢夠了。點這裡，雇一個戰士',r:()=>rectOf(rows[0].b),done:()=>S.lv[0]>=1},
 {on:()=>1,say:'他會自己往上爬。你繼續點怪幫他',r:monRect,done:()=>S.taps>=S.t0+5,init:()=>S.t0=S.taps},
 {on:()=>S.gold>=tlCost(),say:'你點出來的人也能升級。點這裡',r:()=>rectOf(TPR.b),done:()=>S.tl>=2},
 {on:()=>S.gold>=lvCost(1),say:'錢夠雇新夥伴了！點這裡，雇一個弓手',r:()=>rectOf(rows[1].b),done:()=>S.lv[1]>=1,skip:()=>S.chest.length||S.camp>0,scroll:1},
 {on:()=>S.chest.length>0,say:'打贏守衛了，點這裡開寶箱',r:()=>rectOf($('#chestb')),done:()=>modal==='rel',skip:()=>S.camp>0&&!S.chest.length,m:'rel'},
 {on:()=>S.staff.length>0&&S.camp>0,say:'史萊姆王輸了，想來你公司上班！點這裡',r:()=>rectOf($('#t_shop')),done:()=>tab==='shop'},
 {on:()=>tab==='shop',say:'先蓋一間店，第一間免費',r:()=>rectOf($('#build')),done:()=>modal==='draft',skip:()=>S.rooms.length>0,m:'draft'},
 {on:()=>modal==='draft',say:'點這個，蓋鐵匠鋪',r:()=>q1('.card'),done:()=>S.rooms.length>0,skip:()=>S.rooms.length>0&&!modal,m:'draft'},
 {on:()=>tab==='shop'&&camMode!==2,say:'店蓋好了，點這裡選店長',r:shopRow,done:()=>modal==='seat',skip:()=>S.mgr.some(x=>x),m:'seat'},
 {on:()=>modal==='seat',say:'讓史萊姆當店長',r:()=>q1('.pick'),done:()=>S.mgr.some(x=>x),skip:()=>S.mgr.some(x=>x),m:'seat'},
 {on:()=>modal==='reveal',say:'你的第一間怪店！',r:()=>q1('.go'),done:()=>modal!=='reveal',skip:()=>!modal,m:'reveal'},
 {on:()=>S.door,say:'接下來要打哪裡，你自己選',r:()=>rectOf($('#doorb')),done:()=>modal==='door',skip:()=>!S.door,m:'door'},
 {on:()=>modal==='door',say:'每一區規則不一樣，也會抓到不同怪物',r:()=>q1('.card'),done:()=>!S.door,skip:()=>!S.door,m:'door',soft:1},
 {on:()=>canBuild()&&S.gold>=roomCost()&&S.staff.length>1,say:'又有怪物來上班了，再蓋一間店',r:()=>tab==='shop'?rectOf($('#build')):rectOf($('#t_shop')),done:()=>modal==='draft',skip:()=>S.rooms.length>1||S.best>=55,m:'draft'},
 {on:()=>modal==='draft'&&q1('.card.ch'),say:'金框的可以接起來，點它',r:()=>q1('.card.ch'),done:()=>S.rooms.length>1,skip:()=>S.rooms.length>1||!modal,m:'draft',soft:1},
 {on:()=>freeStaff().length>0&&S.rooms.some((r,i)=>!mgrOf(i))&&camMode!==2,say:'幫新店選店長',r:()=>tab==='shop'?shopRow():rectOf($('#t_shop')),done:()=>modal==='seat',skip:()=>S.rooms.some((r,i)=>links(i).length)||S.best>=55,m:'seat'},
 {on:()=>modal==='seat',say:'選金框的，連爆最長',r:()=>q1('.pick.best')||q1('.pick'),done:()=>modal!=='seat',skip:()=>modal!=='seat',m:'seat',soft:1}];
let tipS=null,tipT=0;const TIPS=[
 {k:'up',on:()=>S.med>=3&&!upL('aLv'),say:'有獎牌了！來拿第一個神器：自動升級',r:()=>tab==='up'?rectOf(PU.querySelector('.upb')||$('#t_up')):rectOf($('#t_up')),done:()=>upL('aLv')},
 {k:'hero',on:()=>S.iron>=4&&S.lv[0]>0,say:'撿到鐵了。點勇者的頭像，可以強化裝備',r:()=>{if(tab!=='team')return rectOf($('#t_team'));seeRow(0);return rectOf(rows[0].cv);},done:()=>modal==='hero'},
 {k:'bm',on:()=>S.tl>=20&&S.tut>=99,say:'一級一級點很慢？點這裡，一次買 10 級',r:()=>tab==='team'?rectOf($('#bmb')):rectOf($('#t_team')),done:()=>S.bm>0},
 {k:'fold',on:()=>S.best>=100,say:'清單擋住了？點這裡收起來',r:()=>rectOf($('#foldb')),done:()=>S.fold},
 {k:'odd',on:()=>S.odd,say:'有怪事發生，點開看看',r:()=>rectOf($('#oddb')),done:()=>modal==='odd'||!S.odd},
 {k:'seat',on:()=>tab==='shop'&&S.rooms.length>=4&&S.staff.length>=4,say:'懶得想怎麼排？點這個',r:()=>{const e=$('#autoseat');if(!e)return null;return rectOf(e);},done:()=>S.log.some(x=>x.endsWith('Z'))}];
for(const t of TIPS)t.soft=1;
function tutorial(dt){let s=null,free=!modal;while(S.tut<TUT.length&&TUT[S.tut].skip&&!tutS&&TUT[S.tut].skip())S.tut++;if(S.tut<99&&S.tut>=TUT.length){S.tut=99;log('U99');}
 const k=S.tut;if(k<TUT.length){const t=TUT[k];if(tutS===t&&t.done()){S.tut++;tutS=null;log('U'+k);sfx('coin');save();}else if((free||modal===t.m)&&t.on()){if(tutS!==t){tutS=t;if(S.fold)setFold(0);if(t.init)t.init();if(t.scroll)seeRow(1);}s=t;}else if(tutS===t&&t.skip&&t.skip()){S.tut++;tutS=null;}else if(t.done()&&k<5&&k!==2){S.tut++;tutS=null;}}
 else if(!s&&!S.nohint&&!S.fold){S.tips=S.tips||{};const t=tipS&&!S.tips[tipS.k]&&tipS.on()?tipS:TIPS.find(t=>!S.tips[t.k]&&t.on());if(t!==tipS){tipS=t||null;tipT=0;}if(tipS){tipT+=dt;if(tipS.done()||tipT>12){S.tips[tipS.k]=1;tipS=null;}else if(free&&tipT>1.5)s=tipS;}}
 idle+=dt;let r=null,soft=0,say='';if(s){r=s.r();soft=s.soft;say=s.say;}
 else if(free&&!S.nohint&&!S.fold&&idle>(S.tut>=99?40:9)&&idle<(S.tut>=99?46:1e9)){ // 發呆很久才提示一下
  if(S.chest.length)r=rectOf($('#chestb'));else if(canBuild()&&S.gold>=roomCost())r=tab==='shop'?rectOf($('#build')):rectOf($('#t_shop'));else if(S.tut<99&&tab==='team'){const b=autoBuy();if(b===-1){L.scrollTop=0;r=rectOf(TPR.b);}else if(b>=0){seeRow(b);r=rectOf(rows[b].b);}}soft=1;}
 if(!r){if(tut._d!=='none'){tut._d='none';tut.style.display='none';}block=null;return;}
 if(tut._d!=='block'){tut._d='block';tut.style.display='block';}tut.className=soft?'soft':'';const h=tut.children[0],hd=tut.children[1],sy=tut.children[2];
 h.style.left=r.x-5+'px';h.style.top=r.y-5+'px';h.style.width=r.w+10+'px';h.style.height=r.h+10+'px';const H=$('#app').clientHeight,W=$('#app').clientWidth;hd.style.left=Math.min(W-62,r.x+r.w/2-14)+'px';hd.style.top=Math.min(H-66,r.y+r.h*.55)+'px';
 sy.style.display=say?'block':'none';if(say){set(sy.firstChild,'t',say);const mt=modal&&r.y>150,below=!mt&&r.y<H*.42;if(mt){sy.style.top='14px';sy.style.bottom='';}else{sy.style.top=below?Math.min(H-60,r.y+r.h+(r.h<90?70:14))+'px':'';sy.style.bottom=below?'':H-r.y+16+'px';}}
 block=s&&!soft?r:null;}
let block=null;
addEventListener('pointerdown',e=>{if(!block)return;const b=$('#app').getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top,r=block;if(x<r.x-14||x>r.x+r.w+14||y<r.y-14||y>r.y+r.h+14){e.stopPropagation();e.preventDefault();$('#tut .hand').style.filter='drop-shadow(0 0 10px #f7c23c)';setTimeout(()=>$('#tut .hand').style.filter='',250);}},true);
addEventListener('click',e=>{if(!block)return;const b=$('#app').getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top,r=block;if(x<r.x-14||x>r.x+r.w+14||y<r.y-14||y>r.y+r.h+14){e.stopPropagation();e.preventDefault();}},true);
// 點塔與拖曳
nb.addEventListener('pointerdown',e=>{au();idle=0;const b=nb.getBoundingClientRect();drag=drag||{id:e.pointerId,y:e.clientY,c:camT,m:0};if(drag.id!==e.pointerId){tapXY(e.clientX-b.left,e.clientY-b.top);return;}drag.x0=e.clientX-b.left;drag.y0=e.clientY-b.top;if(camMode===0||tutS){tapXY(drag.x0,drag.y0);drag.done=1;}});
addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const d=e.clientY-drag.y;if(!drag.m&&Math.abs(d)>14&&!block){drag.m=1;drag.c=camMode===0?cam:camT;drag.y=e.clientY;return;}if(drag.m){camMode=1;camHold=9;camT=drag.c+d*DPR/SC;cam=camT;}});
const up=e=>{if(!drag||drag.id!==e.pointerId)return;if(!drag.m&&!drag.done)tapXY(drag.x0,drag.y0);drag=null;};addEventListener('pointerup',up);addEventListener('pointercancel',up);
function tapXY(x,y){const k=DPR/SC,nxp=x*k-OX,ny=y*k;const wyv=VH-GR+cam-ny;let f=Math.floor(wyv/FHt)+1;
 if(camMode===1&&f>=1&&f<=S.rooms.length){const r=S.rooms[f-1];let c=1;for(let i=f-2;i>=0&&S.rooms[i]===r;i--)c++;c=Math.min(3,c);if(S.tut>=99){seat(f-1);return;}txt(ROOM[r].d(c),VW/2,f*FHt-30,'#ffd84a',16,1.6);sfx('coin');dust(x*k,wyv,5,'#ffe27a');return;}
 if(S.chest.includes(f)&&!block){chest();return;}
 if(S.odd&&f===Math.max(1,base())&&!block&&S.tut>=99){oddBox();return;}
 {const g=Math.max(1,Math.min(S.f,f)),h=g===f?wyv-(f*FHt-FEET)-14:FHZ;tapAt(g,wx(g,Math.max(4,Math.min(RW-4,nxp))),h,wyv);}}
$('#sealb').addEventListener('click',()=>{au();idle=0;if(!sealOpen()){sfx('no');toast(`爬到第 ${cf('so')} 層開放`);return;}if(!canSeal()){sfx('no');toast('再往上爬一點，才能再封');return;}if(buySeal()){log('Q'+S.seal);save();refresh();}else{sfx('no');toast('錢還不夠');}});
$('#build').addEventListener('click',()=>{au();idle=0;if(S.offer){draft();return;}if(buyRoom()){sfx('buy');draft();save();}else sfx('no');});
$('#chestb').addEventListener('click',()=>{au();idle=0;chest();});$('#relb').addEventListener('click',()=>{au();idle=0;relList();});$('#oddb').addEventListener('click',()=>{au();idle=0;if(!modal)oddBox();});$('#doorb').addEventListener('click',()=>{au();idle=0;if(!modal)doors();});$('#foldb').addEventListener('click',()=>{au();idle=0;setFold(!S.fold);sfx('buy');});$('#bmb').addEventListener('click',()=>{au();idle=0;S.bm=((S.bm||0)+1)%4;sfx('buy');refresh();save();});$('#more').addEventListener('click',()=>{const n=nextHire();if(n>=0)seeRow(n);});for(const b of document.querySelectorAll('#tabs button'))b.addEventListener('click',()=>{au();idle=0;setTab(b.dataset.t);sfx('buy');});$('#setb').addEventListener('click',()=>{au();idle=0;menu();});
$('#camb').addEventListener('click',()=>{idle=0;if(camMode===1){camMode=0;}else{camMode=1;camHold=14;camT=Math.max(0,S.rooms.length*FHt+GR-VH*.6);}refresh();});
document.addEventListener('visibilitychange',()=>{music();if(AC){if(document.hidden)AC.suspend();else AC.resume();}if(document.hidden){hid=Date.now();log('H');save();}else if(hid){const s=(Date.now()-hid)/1000;hid=0;last=0;log('B'+Math.round(s));if(s>20&&S.inc>0){const g=offline(s);toast(`你不在的 ${mm(s)}，賺了 ${fmt(g)}`);}}});
let hid=0,last=0,acc=0,uit=0,svt=0;
function frame(t){requestAnimationFrame(frame);if(!last)last=t;if(idle>12&&S.tut>=99&&t-last<31)return;let dt=Math.min(.1,(t-last)/1000);last=t;tick(dt);}
function tick(dt){if(frz>0){frz-=dt;dt*=.05;}if(slowT>0){slowT-=dt;dt*=.3;}acc+=dt*SPD*(has('fast')?[1,1.5,2][upL('fast')]:1);let n=0;while(acc>=DT&&n<60){acc-=DT;n++;step();}if(n>=60)acc=0;events();draw(dt);uit-=dt;if(uit<=0){uit=.1;refresh();}if(S.door&&!modal&&S.tut>=99&&now>doorAt&&doorAt&&!has('aDoor')){doorAt=0;doors();}if((modal==='door'&&!S.door)||(modal==='draft'&&!S.offer)||(modal==='odd'&&!S.odd))close();newsT(dt);tutorial(dt);music();svt+=dt;if(svt>5){svt=0;save();}}
(async()=>{await assets();mkGlow();size();buildRows();icon($('#gc'),'coin0');let st=null;try{st=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){}boot(st);addEventListener('resize',size);if(window.ResizeObserver)new ResizeObserver(size).observe($('#view'));window.__G={ODD,get F(){return FL},get CHN(){return CHN},seat,assign,autoSeat,bestChain,links,merge,hire,setTab,heroOpen,rebBox,setFold,buyUp,rebirth,rebMin,get modalEl(){return ov},pickDoor,get tab(){return tab},get S(){return S},get U(){return U},get C(){return C},get modal(){return modal},tapAt,buyLv,recalc,changed,report,tick,step,get cam(){return cam},get mode(){return camMode}};requestAnimationFrame(frame);})();
