// ---------- 勇者 ----------
const mkC=(id,n,rng,sp,cd,o)=>({id,n,rng,sp,cd,k:o.k||1,h:o.h||1,b:o.b||{},d:o.d,t:o.t});
const CLS=[
 mkC('war','戰士',13,46,.9,{h:2.4,b:{tk:1},d:'最耐打，怪物會先打他，保護後面的人',t:[['盾牌衝撞',{st:.2}],['旋風斬',{ao:.6,rad:36}],['厚盔甲',{h:2.5}],['大劍',{a:1.7}],['親兵團',{n:3}],['看破',{cr:.25}],['打不倒',{rv:.5}],['斬首',{ex:.15}]]}),
 mkC('arc','弓手',78,44,1,{b:{vu:.15},d:'射中弱點，怪物受到的傷害變多',t:[['連射',{mu:.4}],['火箭',{bu:.6}],['鷹眼',{cr:.25}],['快手',{cd:.7}],['穿透箭',{ao:.7,rad:60}],['冰箭',{st:.2}],['箭雨',{mu:1.2}],['獵王',{bs:2.5}]]}),
 mkC('thi','盜賊',12,66,.55,{b:{gd:1.5},d:'有他在，全隊打倒怪物都多拿錢',t:[['扒手',{gd:1.6}],['毒刀',{bu:.6}],['撿破爛',{ir:.2}],['背刺',{cr:.3}],['分身術',{n:3}],['影子步',{sp:1.4,cd:.75}],['大把撒錢',{tg:'tav'}],['致命一擊',{cx:2}]]}),
 mkC('monk','武僧',14,54,.32,{h:1.8,b:{st:.06},d:'拳頭超快，偶爾打暈怪物',t:[['連環拳',{mu:.5}],['點穴',{st:.1}],['鐵布衫',{h:2.8}],['丹田發力',{a:1.7}],['大喝一聲',{tg:'mag'}],['打坐',{ls:.03}],['百裂拳',{cd:.6}],['一擊入魂',{cr:.2,cx:1}]]}),
 mkC('mag','法師',88,40,1.7,{b:{ao:.6,rad:36,sl:.35},d:'炸一整群，還會讓怪物變慢',t:[['大火球',{rad:62,ao:.2}],['冰凍',{st:.35}],['燒起來',{bu:.8}],['魔力',{a:1.7}],['學徒',{n:3}],['施法快手',{cd:.7}],['連鎖施法',{tg:'mag'}],['隕石',{a:2.4}]]}),
 mkC('nin','忍者',14,78,.6,{b:{tp:1,cr:.2},d:'一閃就到最後面，常常暴擊',t:[['忍術分身',{n:2}],['淬毒',{bu:.8}],['暗殺',{cr:.2}],['雙刀',{mu:.6}],['偷情報',{gd:1.8}],['疾走',{sp:1.4,cd:.75}],['秒殺',{ik:.06}],['必殺',{cx:2.5}]]}),
 mkC('pri','牧師',64,42,1.2,{b:{ls:.05},d:'一邊打一邊幫大家補血',t:[['大補血',{ls:.07}],['聖光',{ao:.6,rad:40}],['祈禱',{tg:'inf'}],['信仰',{a:1.8}],['唱詩班',{n:3}],['神盾',{h:2.6}],['復活術',{an:1}],['天罰',{bs:2.5}]]}),
 mkC('bard','吟遊詩人',60,44,1,{b:{bf:.25,tg:'bell'},d:'唱歌讓整隊出手更快，還會敲響鐘樓',t:[['快板',{bf:.15}],['高音',{st:.2}],['安可',{mu:.6}],['打賞',{gd:2}],['樂團',{n:3}],['大合唱',{a:2}],['演唱會',{bf:.25}],['破音',{ao:1,rad:70}]]}),
 mkC('lan','槍騎兵',30,72,1.3,{h:1.6,b:{ao:.9,rad:64,rc:.03},d:'一次戳穿一整排，還會累積衝鋒條',t:[['衝刺',{sp:1.5}],['長槍',{rg:24,a:1.3}],['馬鎧',{h:2.8}],['猛刺',{cr:.25}],['騎兵隊',{n:3}],['震馬蹄',{tg:'train'}],['貫穿',{ao:.6,a:1.6}],['屠龍',{bs:2.8}]]}),
 mkC('bom','炸彈客',66,44,1.6,{b:{ao:.9,rad:48,ko:2.5,st:.12},d:'炸暈怪物，倒下還會再炸一次',t:[['大炸彈',{rad:70,a:1.3}],['黏黏彈',{st:.3}],['火藥',{a:1.8}],['導火線短',{cd:.68}],['同歸於盡',{ko:5}],['一次丟兩顆',{mu:.8}],['砲兵學校',{tg:'can'}],['核爆',{a:2.5}]]}),
 mkC('sum','召喚師',72,40,1.8,{b:{su:1},d:'一直叫小石頭人出來幫忙',t:[['多叫一隻',{su:1}],['石頭很硬',{a:1.5}],['徒弟',{n:2}],['唸快一點',{cd:.7}],['熱鬧',{tg:'dorm'}],['契約',{cr:.25}],['石頭大軍',{su:2}],['大地之力',{a:2.4}]]}),
 mkC('wit','女巫',74,42,1.4,{b:{fr:.12},d:'把怪物變成青蛙',t:[['更多青蛙',{fr:.12}],['毒蘋果',{bu:1}],['掃把',{sp:1.6}],['大鍋子',{a:1.8}],['女巫聚會',{n:3}],['煮飯時間',{tg:'kit'}],['詛咒',{ex:.2}],['黑魔法',{cr:.3,cx:1}]]}),
 mkC('eng','工程師',56,42,1.2,{b:{tu:1},d:'到處架砲台，人走了砲台還在打',t:[['雙管砲台',{tu:1}],['加壓',{a:1.7}],['安全帽',{h:3}],['回收',{ir:.3}],['工班',{n:3}],['試射',{tg:'can'}],['砲台陣',{tu:2}],['過載',{cd:.6}]]}),
 mkC('sam','武士',16,58,1.1,{h:1.5,b:{ex:.12,ao:.5,rad:34},d:'怪物快沒血時，一刀解決',t:[['拔刀',{cr:.25}],['居合',{ex:.1}],['刀氣',{ao:.7,rad:60}],['武士道',{h:2.8}],['道場',{n:3}],['磨刀',{tg:'smith'}],['無雙',{mu:1}],['斬龍',{bs:3}]]}),
 mkC('ang','天使',70,52,1.3,{b:{an:1,ls:.04},d:'倒下的人，常常馬上站起來',t:[['加護',{ls:.06}],['光箭',{mu:.6}],['聖衣',{h:2.8}],['審判',{a:1.8}],['天使團',{n:3}],['奇蹟',{tg:'inf'}],['神蹟降臨',{an:2}],['末日號角',{ao:1,rad:90}]]}),
 mkC('drk','龍騎士',34,56,1.2,{h:1.8,b:{ao:.8,rad:60,bu:.6},d:'一刀下去，整排都燒起來',t:[['烈焰',{bu:.8}],['龍爪',{cr:.25}],['龍鱗',{h:3}],['龍血',{a:1.9}],['龍騎團',{n:3}],['龍吼',{tg:'bell'}],['焦土',{bu:1.5}],['真龍',{a:2.6}]]}),
 mkC('rea','死神',24,60,1.4,{b:{ik:.05,so:1},d:'每打倒一隻怪，這輪攻擊就多一點',t:[['收割',{ao:.8,rad:50}],['索命',{ik:.05}],['靈魂',{so:1}],['鐮刀',{a:1.9}],['冥界使者',{n:3}],['超渡',{tg:'inf'}],['點名',{ex:.25}],['無盡靈魂',{so:3}]]})];
const NH=CLS.length;
// 價錢和傷害：同樣的錢，花在新勇者身上一定比較強
const HC=[5,60,700,9e3,1.2e5,1.7e6,2.5e7,4e8,6.5e9,1.1e11,2e12,3.6e13,7e14,1.4e16,3e17,6.5e18,1.5e20],LVG=1.08,NEWX=1.6;
const LC=HC.map((c,i)=>i?c/3:4),gl=l=>(l+4)/5*Math.pow(1.025,l-1);
const lvAt=(i,c)=>{if(c<HC[i])return 0;return 1+Math.log((c-HC[i])*(LVG-1)/(LC[i]*LVG)+1)/Math.log(LVG);};
const BD=[5];for(let i=1;i<NH;i++)BD[i]=NEWX*BD[i-1]*gl(lvAt(i-1,HC[i]));
// 花 C 元大概有多少戰力（見習勇者的傷害就跟著這條線走）
const EX=HC.map(c=>Math.log(c*4)),EY=HC.map((c,i)=>Math.log(BD[i]*gl(lvAt(i,c*4))));
const envl=C=>{const x=Math.log(Math.max(1,C));if(x>=EX[NH-1])return BD[NH-1]*gl(lvAt(NH-1,C));let i=0;while(i<NH-2&&x>EX[i+1])i++;return Math.exp(EY[i]+(EY[i+1]-EY[i])*(x-EX[i])/(EX[i+1]-EX[i]));};
const TG=1.12,PNX=[250,8e3,3e5,1.2e7,5e8,2e10,9e11,4e13,1.8e15,8e16,4e18,2e20,1e22,5e23];
const tSum=l=>3+3*(Math.pow(TG,l-1)-1)/(TG-1),tKf=C=>Math.max(1,1+.4*Math.log(C/300)/Math.log(42));
const tDm=l=>{const C=tSum(l);return Math.max(2+l,G.tapK*envl(C)/tKf(C)/7);};
const TLV=[10,30,60,120];
const pc=v=>Math.round(v*100)+'%';
const DK={vu:v=>`打中的怪，受到的傷害 +${pc(v)}`,tk:v=>`怪物會先打他`,sl:v=>`打中的怪，出手慢 ${pc(v)}`,rc:v=>`每次出手，衝鋒條 +${pc(v)}`,st:v=>`${pc(v)} 機率打暈怪物`,ao:v=>`打到旁邊的怪，${pc(v)} 傷害`,rad:v=>`範圍變大`,h:v=>`血量 ×${v}`,a:v=>`攻擊 ×${v}`,n:v=>`分身一起打，傷害 ×${(1+.3*v).toFixed(1)}`,cr:v=>`暴擊率 +${pc(v)}`,cx:v=>`暴擊傷害 +${pc(v)}`,rv:v=>`倒下時 ${pc(v)} 機率馬上站起來`,ex:v=>`怪物血剩 ${pc(v)} 以下，直接解決`,mu:v=>v>=1?`每次多打 ${Math.floor(v)} 下以上`:`${pc(v)} 機率多打一下`,bu:v=>`讓怪物燒 3 秒，共 ${pc(v)} 傷害`,cd:v=>`出手快 ${pc(1/v-1)}`,sp:v=>`走路快 ${pc(v-1)}`,rg:v=>`打得更遠`,bs:v=>`打守衛傷害 ×${v}`,gd:v=>`全隊打倒怪物，錢 ×${v}`,ir:v=>`全隊多 ${pc(v)} 機率打到鐵`,ls:v=>`每次出手，幫旁邊的人補 ${pc(v)} 血`,tg:v=>`出手時，常常讓${ROOM[v].n}動起來`,ik:v=>`${pc(v)} 機率直接秒殺小怪`,an:v=>`倒下的人，多 ${v*12}% 機率站起來`,bf:v=>`整隊出手快 ${pc(v)}`,ko:v=>`倒下時爆炸，${v} 倍傷害`,su:v=>`每次多叫 ${v} 隻小石頭人`,fr:v=>`${pc(v)} 機率把小怪變青蛙`,tu:v=>`每次多架 ${v} 座砲台`,so:v=>`每打倒一隻怪，攻擊 +${(v*.1).toFixed(1)}%`,tp:v=>`瞬間移動`};
const tDesc=o=>Object.keys(o).filter(k=>k!=='rad'||!o.ao).map(k=>DK[k](o[k])).join('，');
// 強化裝備
const GEAR=[{k:0,n:'武器',i:'i_wep',d:'攻擊'},{k:1,n:'盔甲',i:'i_arm',d:'血量'},{k:2,n:'鞋子',i:'r_bo',d:'出手和走路速度'}];
const GQ=['普通','精良','稀有','史詩','傳說','神話','太古'],GC=['#cfc4ea','#7ff0b0','#6ab8ff','#c88aff','#ffc83a','#ff6a5a','#ffffff'];
const gq=l=>Math.min(6,Math.floor(l/5)),gMul=l=>(1+.12*l)*Math.pow(1.25,Math.floor(l/5)),gCost=l=>Math.ceil(4*Math.pow(1.2,l));
// ---------- 加強清單（用獎牌買，永久） ----------
const UP=[
 {k:'aLv',n:'永動軍令',f:1,c:()=>3,d:()=>'錢夠就自動雇人、升級'},
 {k:'aBox',n:'貪婪之鑰',f:1,c:()=>3,d:()=>'拿到寶箱就直接打開'},
 {k:'aOdd',n:'命運骰子',f:1,c:()=>4,d:()=>'怪事自己處理，不用點'},
 {k:'aDoor',n:'引路魔眼',f:1,c:()=>5,d:()=>'自己選路，有新怪物的優先'},
 {k:'aBuild',n:'築城巨錘',f:1,c:()=>6,d:()=>'錢夠就蓋，挑接得起來的'},
 {k:'aSeat',n:'傀儡王座',f:1,c:()=>6,d:()=>'有新怪物或新店，自動排出最長連爆'},
 {k:'aGear',n:'不熄熔爐',f:1,c:()=>7,d:()=>'鐵夠就強化，先強化最便宜的'},
 {k:'aMerge',n:'融魂之釜',f:1,c:()=>5,d:()=>'怪物比店多的時候才合，不會動到店長'},
 {k:'aTap',n:'幽靈之手',m:5,c:l=>5+l*5,d:l=>`每秒幫你點 ${l} 下`},
 {k:'fast',n:'逆時沙漏',f:1,m:2,c:l=>l?30:12,d:l=>`整個遊戲快 ${l>1?2:1.5} 倍，可以開關`},
 {k:'crit',n:'弒神一擊',m:20,c:l=>1+l,d:l=>`暴擊率 ${l*3}%`},
 {k:'critd',n:'碎星之刃',m:30,c:l=>1+l,d:l=>`暴擊時，傷害 ×${(2+l*.3).toFixed(1)}`},
 {k:'dbl',n:'雙生魔劍',m:15,c:l=>2+l,d:l=>`${l*4}% 機率多打一下`},
 {k:'atk',n:'狂戰之血',m:99,c:l=>1+Math.floor(l*.8),d:l=>`全隊攻擊 ×${Math.pow(1.15,l).toFixed(2)}`},
 {k:'hp',n:'不滅龍鱗',m:99,c:l=>1+Math.floor(l*.6),d:l=>`血量 ×${Math.pow(1.2,l).toFixed(2)}`},
 {k:'gold',n:'黃金血脈',m:99,c:l=>1+Math.floor(l*.8),d:l=>`賺錢 ×${Math.pow(1.2,l).toFixed(2)}`},
 {k:'iron',n:'深淵礦脈',m:30,c:l=>1+l,d:l=>`鐵 +${l*20}%`},
 {k:'walk',n:'疾風戰靴',m:10,c:l=>2+l,d:l=>`走路快 ${l*8}%`},
 {k:'boss',n:'屠龍血誓',m:20,c:l=>2+l,d:l=>`打守衛、塔主傷害 +${l*20}%`},
 {k:'tap',n:'神罰指環',m:20,c:l=>1+l,d:l=>`點出來的人，攻擊 +${l*40}%`},
 {k:'tapn',n:'召魂戰旗',m:4,c:l=>6+l*6,d:l=>`見習勇者上限 +${l*2} 人`},
 {k:'rush',n:'烈焰戰鼓',m:10,c:l=>2+l,d:l=>`全員衝鋒多 ${l*2} 秒`},
 {k:'shop',n:'魔王契約',m:30,c:l=>2+l,d:l=>`所有店威力 +${l*20}%`},
 {k:'over',n:'無眠詛咒',m:10,c:l=>4+l*2,d:l=>`連爆時，${l*5}% 機率多動一次`},
 {k:'exp',n:'禁忌魔典',m:10,c:l=>2+l,d:l=>`店長升星快 ${l*25}%`},
 {k:'join',n:'百鬼夜宴',m:8,c:l=>3+l,d:l=>`怪物更想來上班 +${l*6}%`},
 {k:'cheap',n:'惡魔天秤',m:12,c:l=>2+l,d:l=>`雇人、升級便宜 ${Math.round((1-Math.pow(.95,l))*100)}%`},
 {k:'lift',n:'裂空之門',m:10,c:l=>5+l*4,d:l=>`重生後，直接傳送到第 ${l*25+1} 層，下面都封好了`},
 {k:'keep',n:'不朽誓約',m:10,c:l=>3+l*2,d:l=>`重生後，戰士和見習勇者直接 ${l*8} 級`},
 {k:'off',n:'長夜金庫',m:8,c:l=>2+l,d:l=>`不在的時候，賺錢 +${l*40}%`},
 {k:'med',n:'榮光王冠',m:10,c:l=>5+l*4,d:l=>`拿到的獎牌 +${l*10}%`}];
const UPK={};for(const u of UP)UPK[u.k]=u;
// ---------- 全遊戲系統 ----------
const SETS=[
 {n:'火焰組',r:['fl','dr','fe'],d:'所有燃燒、噴火的傷害 ×2'},{n:'發財組',r:['gg','ca','bk'],d:'賺錢 ×1.5'},{n:'人海組',r:['tw','ho','fu'],d:'衝鋒時攻擊再 ×1.5'},
 {n:'爆破組',r:['bm','li','ec'],d:'爆炸和打雷的傷害 ×2'},{n:'屠王組',r:['cr','gi','sl'],d:'打守衛傷害 ×1.6'},{n:'店長組',r:['ck','cu'],d:'怪店威力 ×1.5'},{n:'養生組',r:['bl','bo'],d:'血量 ×1.6'}];
const setOn=i=>SETS[i].r.every(k=>S.rel[k]>0);
const DAY=240,PH=[{n:'早上',d:'賺錢 +25%'},{n:'下午',d:'勇者攻擊 +15%'},{n:'晚上',d:'怪店威力 +40%'}];
const phase=()=>Math.floor((S.time%DAY)/(DAY/3));
const WT={
 sun:{n:'晴天',d:'大家心情好，走路快 15%',w:4},rain:{n:'下雨',d:'鐵礦被沖出來，鐵 ×2',w:3},storm:{n:'打雷',d:'每 4 秒，雷會打中最上面的怪',w:2},snow:{n:'下雪',d:'怪物冷到手腳慢，出手慢 30%',w:2},
 fog:{n:'起霧',d:'怪物看不清楚，勇者少受 30% 傷害',w:2},wind:{n:'大風',d:'衝鋒條滿得快兩倍',w:2},star:{n:'流星雨',d:'打倒怪物，有機會撿到獎牌',w:1},rainbow:{n:'彩虹',d:'怪物超想來上班，賺錢 ×1.5',w:1}};
function nextWt(){const ks=Object.keys(WT).filter(k=>k!==S.wt);let t=0;for(const k of ks)t+=WT[k].w;let r=rnd()*t;for(const k of ks){r-=WT[k].w;if(r<=0){S.wt=k;break;}}S.wtT=100+rnd()*70;ev('weather',{k:S.wt});}
// 怪物圖鑑：打越多，越會打
const MKT=[50,250,1000,4000,15000,60000];
const mkLv=k=>{const n=S.mk[k]||0;let l=0;for(const x of MKT)if(n>=x)l++;return l;};
const FOUND={slime:'果凍洞、溜冰場、龍巢',bat:'蝙蝠洞、溜冰場、賭場、顛倒屋',mush:'蘑菇林、顛倒屋',bone:'骨頭墓園、採石場、賭場',ghost:'鬧鬼旅館、溜冰場、顛倒屋',mimic:'貪吃寶庫、怪物賭場',golem:'採石場',eye:'監視中心、賭場、顛倒屋',dragon:'龍巢'};
const spOf=ty=>{const k=ty[0]==='B'?ty.slice(1):ty;return k==='drake'?'dragon':k==='boss'?'mimic':k;};
// 成就
const ACH=[
 {k:'top',n:'爬得好高',u:'層',v:()=>S.top,g:[50,125,250,375,500,750,1000,1250,1750,2500]},
 {k:'kill',n:'怪物剋星',u:'隻',v:()=>S.kills,g:[100,1e3,5e3,2e4,1e5,5e5]},
 {k:'boss',n:'守衛都怕你',u:'隻',v:()=>S.st.boss||0,g:[3,10,20,50,120]},
 {k:'ch',n:'連爆大師',u:'連爆',v:()=>S.mxch,g:[3,8,15,30,50,80,120]},
 {k:'disc',n:'怪店收藏家',u:'種',v:()=>Object.keys(S.disc).length,g:[3,10,20,35,55,81]},
 {k:'shop',n:'大老闆',u:'間店',v:()=>S.st.mxshop||0,g:[1,5,12,20,30,45]},
 {k:'staff',n:'員工旅遊',u:'隻',v:()=>S.got,g:[3,10,30,80,200]},
 {k:'star5',n:'五星店長',u:'隻',v:()=>S.staff.filter(m=>m.s>=5).length,g:[1,3,9,20]},
 {k:'hero',n:'勇者大集合',u:'種',v:()=>S.st.hero||0,g:[3,5,8,11,14,17]},
 {k:'rel',n:'寶物達人',u:'種',v:()=>Object.keys(S.rel).length,g:[3,7,12,19]},
 {k:'set',n:'成套比較好看',u:'套',v:()=>SETS.filter((s,i)=>setOn(i)).length,g:[1,3,5,7]},
 {k:'tap',n:'手指很忙',u:'下',v:()=>S.taps,g:[100,1e3,5e3,2e4]},
 {k:'rush',n:'衝啊',u:'次',v:()=>S.st.rush||0,g:[3,20,80,300]},
 {k:'crit',n:'打中要害',u:'次',v:()=>S.st.crit||0,g:[50,1e3,1e4,1e5]},
 {k:'ko',n:'倒下再站起來',u:'次',v:()=>S.st.ko||0,g:[50,500,5e3,5e4]},
 {k:'frog',n:'青蛙池塘',u:'隻',v:()=>S.st.frog||0,g:[1,50,500]},
 {k:'odd',n:'見怪不怪',u:'件',v:()=>S.st.odd||0,g:[3,15,50,120]},
 {k:'reg',n:'到處走走',u:'種區域',v:()=>Object.keys(S.st.reg||{}).length,g:[3,6,9,12]},
 {k:'iron',n:'打鐵趁熱',u:'鐵',v:()=>S.st.iron||0,g:[50,500,5e3,5e4]},
 {k:'gold',n:'錢多到沒地方放',u:'元',v:()=>S.tot,g:[1e4,1e8,1e13,1e19,1e26]},
 {k:'reb',n:'重新做人',u:'次',v:()=>S.tier,g:[1,3,6,12,25]},
 {k:'time',n:'上班時間',u:'分鐘',v:()=>Math.floor(S.time/60),g:[10,60,180,600]}];
function achCheck(){for(const a of ACH){const i=S.ach[a.k]||0;if(i<a.g.length&&a.v()>=a.g[i]){S.ach[a.k]=i+1;const r=i+1;S.med+=r;ev('ach',{n:a.n,i:i+1,r});return;}}}
// 開放表：什麼時候會有新東西
const OPEN=[[26,'公司、怪物店長、加強清單'],[40,'晝夜和天氣'],[100,'怪物封印、第一個塔主'],[200,'第二個塔主'],[401,'區域開始有兩個規則'],[500,'可以重生'],[600,'塔主越來越兇'],[750,'英魂 ×2.25'],[1000,'英魂 ×4'],[1250,'英魂 ×6.25']];
const nextOpen=()=>OPEN.find(o=>o[0]>S.top);
// 公司新聞
const pick=a=>a[Math.floor(Math.random()*a.length)];
const anyShop=()=>{const a=[];S.rooms.forEach((r,i)=>{if(mgrOf(i))a.push(i);});return a.length?pick(a):-1;};
const NEWS=[
 ()=>{const i=anyShop();if(i<0)return null;const m=mgrOf(i),n=shopName(S.rooms[i],m);return pick([`${n}今天又被客訴，因為店長是${SPC[m.k].n}`,`${n}排隊排到樓下了`,`${n}推出新產品，沒有人知道是什麼`,`路人：「${n}？聽起來就很可疑。」`,`${n}店長上班第 ${1+(m.x||0)} 次出手，表示不累`]);},
 ()=>S.st.ko>20?`今天已經有 ${fmt(S.st.ko)} 個勇者倒下，然後又站起來了`:null,()=>S.lv[0]>5?`戰士又第一個衝上去了，後面的人表示追不到`:null,
 ()=>S.st.frog?`塔裡的青蛙數量創新高，目前 ${S.st.frog} 隻`:null,()=>S.lv[4]?'法師又把自己的帽子燒掉了':null,()=>S.lv[7]?'吟遊詩人寫了一首新歌，內容都在罵守衛':null,()=>S.lv[9]?'炸彈客請大家不要靠近他的便當':null,()=>S.lv[16]?'死神加入後，公司的保險費漲了三倍':null,
 ()=>S.mxch>=10?`氣象局誤把 ${S.mxch} 連爆當成地震`:null,()=>S.wt==='rain'?'下雨了，史萊姆們說這是免費飲料':null,()=>S.wt==='snow'?'下雪了，骷髏說牠沒有感覺':null,()=>S.wt==='fog'?'起霧了，兩個幽靈互相嚇到':null,()=>S.wt==='star'?'流星雨！大家許的願都是「不要再爬樓梯了」':null,
 ()=>phase()===2?'晚上了，怪店的生意正要開始':null,()=>phase()===0?'早安！今天也要往上爬':null,()=>`第 ${S.f} 層的守備人員表示：「他們又來了。」`,()=>S.tier?`老闆已經重生 ${S.tier} 次，還是沒有學會搭電梯`:null,()=>S.gold>1e8?'公司錢多到要用鏟子鏟':null,()=>'本塔嚴禁餵食寶箱怪',()=>'徵才：會爬樓梯即可',()=>'專家：往上爬，就會越來越高',()=>'公司規定：打架時請排隊',()=>S.staff.length>8?`員工餐廳吵了起來，因為有 ${S.staff.length} 隻怪物只有 3 張椅子`:null,()=>S.rel.ca?'招財貓連續工作一百天，要求換手':null,()=>S.rel.dr?'小龍打了個嗝，三個人的眉毛不見了':null,()=>`塔頂到底有什麼？問卷結果：${pick(['更多樓梯','老闆的老闆','一張椅子','沒有人知道'])}`];
const SAY={slime:['噗通','好滑','黏住了'],bat:['吱吱','晚安','血是素的'],mush:['我又長高了','不要拔','香香的'],bone:['喀啦','我很瘦','骨頭掉了'],ghost:['嗚～','嚇到了嗎','我在這'],mimic:['歡迎光臨','先付錢','給我金幣'],golem:['咚','別催','很重'],eye:['我看到了','不要偷懶','盯～'],dragon:['好燙','哈啾','小心火']};
// ---------- 店長、怪店、區域、怪事 ----------
const SPK=['slime','bat','mush','bone','ghost','mimic','golem','eye','dragon'];
const SPC={
 slime:{n:'史萊姆',fx:'跳出果凍分身',s:'分身',out:'dorm',c:'#5fd98a'},
 bat:{n:'蝙蝠',fx:'咬怪物一口，幫大家補血',s:'吸血',out:'smith',c:'#b04a8a'},
 mush:{n:'蘑菇',fx:'讓一個人吃飽變巨人',s:'變大',out:'kit',c:'#e8644a'},
 bone:{n:'骷髏',fx:'叫骷髏兵衝去撞怪，撞完就倒',s:'撞怪',out:'inf',c:'#e8e0c8'},
 ghost:{n:'幽靈',fx:'施法把怪物嚇到不能動',s:'嚇怪',out:'mag',c:'#9ad0ff'},
 mimic:{n:'寶箱怪',fx:'噴出一大把金幣砸怪',s:'噴錢',out:'tav',c:'#f5bd3c'},
 golem:{n:'石頭人',fx:'砸地板，連自己人都被震到',s:'震地',out:'train',c:'#b0a8c8'},
 eye:{n:'大眼怪',fx:'開砲掃一道雷射',s:'雷射',out:'can',c:'#ff7ab8'},
 dragon:{n:'小火龍',fx:'噴火大爆炸，把鐘都震響',s:'爆炸',out:'bell',c:'#ff8a3a'}};
const TRG={smith:'有人攻擊',dorm:'有人出門',tav:'有錢掉下來',train:'有人挨打',bell:'鐘響',kit:'開飯',can:'開砲',inf:'有人倒下',mag:'施法'};
const TRW={smith:'勇者一攻擊就會動',dorm:'有人從營地出發就會動',tav:'打倒怪、掉錢就會動',train:'勇者被打就會動',bell:'你點塔就會動',kit:'每 8 秒開飯一次',can:'每 4 秒開砲一次',inf:'勇者倒下就會動',mag:'每 3 秒施法一次'};
const SHOP={
 smith:['果凍刀鋪','吸血刀店','蘑菇槌工坊','骨刀工坊','鬼打鐵','黃金兵器行','巨石槌鍛造場','雷射劍專賣店','龍火鍛造場'],
 dorm:['果凍膠囊旅館','倒吊旅館','蘑菇小屋','棺材旅館','鬧鬼民宿','寶箱公寓','石頭通鋪','偷看宿舍','暖呼呼龍窩'],
 tav:['果凍酒吧','番茄汁酒吧','蘑菇濃湯吧','白骨酒窖','幽靈酒吧','超貴黑店','碰杯震地酒館','盯人酒館','烈火酒吧'],
 train:['軟綿綿摔角場','夜間健身房','增肌菇道場','骨力拳館','試膽特訓班','收費健身房','舉石頭健身房','盯場教練館','跳火圈特訓班'],
 bell:['果凍鐘','蝙蝠鐘樓','蘑菇鐘','骨頭風鈴','半夜鐘聲','投幣鐘','大石鐘','鬧鐘眼','爆炸鐘'],
 kit:['果凍甜點店','鴨血廚房','巨大菇料理','大骨湯店','供品廚房','吃飯很貴食堂','石鍋料理','太陽蛋餐廳','龍火燒烤'],
 can:['果凍砲','蝙蝠飛彈','孢子砲','骨頭砲','鬼火砲','撒錢砲','巨石砲','雷射砲','龍息砲'],
 inf:['果凍縫合診所','捐血中心','菇菇藥局','接骨所','靈魂出竅診所','天價醫院','石膏診所','瞪人眼科','火療診所'],
 mag:['果凍魔法陣','暗夜魔塔','蘑菇占卜屋','死靈塔','降靈會館','煉金塔','石像召喚陣','千里眼塔','隕石塔']};
const RK=Object.keys(SHOP);
// 區域：每 25 層一區，規則都不一樣
const REG={
 jelly:{i:0,n:'果凍洞',r:'怪物倒下會裂成兩隻小的',ms:['slime'],g:'Bslime',hp:.8,gd:.9,q:0},
 cave:{i:1,n:'蝙蝠洞',r:'黑漆漆，勇者常常打空；店的攻擊不會',ms:['bat','bat','slime'],g:'Bbat',hp:.9,gd:1.1,q:1},
 wood:{i:2,n:'蘑菇林',r:'怪物會越長越大，錢也越多',ms:['mush'],g:'Bmush',hp:.8,gd:1.1,q:1},
 grave:{i:3,n:'骨頭墓園',r:'怪物倒下後會再爬起來一次',ms:['bone'],g:'Bbone',hp:.8,gd:1.2,q:1},
 vault:{i:5,n:'貪吃寶庫',r:'怪物比較硬，但錢 ×3',ms:['mimic'],g:'Bmimic',hp:1.6,gd:3,q:1},
 ice:{i:9,n:'溜冰場',r:'大家用滑的衝超快，撞到怪超痛',ms:['slime','bat','ghost'],g:'Bghost',hp:1.3,gd:1.2,q:1},
 haunt:{i:4,n:'鬧鬼旅館',r:'怪物會忽隱忽現，變透明時很難打到',ms:['ghost'],g:'Bghost',hp:.85,gd:1.3,q:2},
 quarry:{i:6,n:'採石場',r:'天上一直掉石頭，砸怪也砸自己人',ms:['golem','golem','bone'],g:'Bgolem',hp:1.3,gd:1.4,q:2},
 watch:{i:7,n:'監視中心',r:'每 6 秒掃一次雷射，整層的人都會中',ms:['eye'],g:'Beye',hp:1,gd:1.4,q:2},
 casino:{i:10,n:'怪物賭場',r:'每層開打前轉一次輪盤，每次都不一樣',ms:['mimic','eye','bone','bat'],g:'Bmimic',hp:1.1,gd:1.4,q:2},
 nest:{i:8,n:'龍巢',r:'地板會燙腳，但雙方攻擊都 ×1.6',ms:['dragon','dragon','slime'],g:'Bdragon',hp:1.7,gd:1.8,q:3},
 flip:{i:11,n:'顛倒屋',r:'整層上下顛倒，怪物打人自己也會痛',ms:['ghost','mush','eye','bat'],g:'Beye',hp:1.2,gd:1.5,q:3}};
const WHEEL=[['錢 ×2',w=>w.gd=2],['錢 ×5',w=>w.gd=5],['怪物剩半條命',w=>w.hp=.5],['怪物血 ×2，錢 ×6',w=>{w.hp=2;w.gd=6;}],['有怪物想來上班',w=>w.join=1],['全員衝鋒',w=>w.rush=1]];
const TRAIT={
 none:{n:'',d:''},
 shop:{n:'怪店塔',d:'勇者攻擊只剩四成，但店的威力 ×4'},
 big:{n:'巨怪塔',d:'每層只有一隻超大怪，錢 ×2'},
 tap:{n:'敲鐘塔',d:'點塔叫來的人攻擊 ×5'},
 free:{n:'免費塔',d:'前 8 間店，蓋房不用錢'},
 odd:{n:'怪事塔',d:'怪事一直發生，每 40 秒一件'},
 twin:{n:'雙胞胎塔',d:'守衛一次來兩隻，打贏兩隻都來上班'}};
// 怪事：mins(x) = x 分鐘的收入
const pickMgr=()=>{const a=S.staff.filter(s=>S.mgr.includes(s.id)&&s.s<5);return a[Math.floor(rnd()*a.length)];};
const rSp=()=>SPK[Math.floor(rnd()*(S.tier||S.best>75?9:6))];
const mins=x=>Math.max(20*S.fame,S.inc*60*x);
const ODD=[
 {k:'raise',who:'slime',ok:()=>pickMgr(),q:()=>{const m=pickMgr();S.oddm=m.id;return`${SPC[m.k].n}店長說：「我做得這麼好，要加薪！」`;},a:()=>[`給牠（${fmt(mins(1.2))}）`,'牠會升一顆星',()=>{const m=S.staff.find(s=>s.id===S.oddm);if(S.gold<mins(1.2))return'錢不夠，牠說先欠著。';S.gold-=mins(1.2);if(m)m.s=Math.min(5,m.s+1);return'店長升星了，連爆會更長！';}],b:()=>['請牠吃點心就好','大家補滿血',()=>{for(const u of U)u.hp=u.mx;return'牠邊吃邊說下次再談。';}]},
 {k:'fake',who:'mimic',q:()=>'路邊有兩個寶箱，其中一個在流口水。',a:()=>['開左邊的','？',()=>twoBox(0)],b:()=>['開右邊的','？',()=>twoBox(1)]},
 {k:'stack',who:'slime',q:()=>'一群史萊姆在比賽疊高高，越疊越高。',a:()=>['幫牠們加油','兩隻史萊姆來上班',()=>{hire('slime');hire('slime');return'牠們玩得很開心，決定留下來。';}],b:()=>['賣門票',`賺 ${fmt(mins(2.5))}`,()=>{gain(mins(2.5));return'門票賣光了！';}]},
 {k:'head',who:'mush',q:()=>'有個勇者頭上長出蘑菇，而且越來越大。',a:()=>['不要管它','60 秒內，大家都變巨人',()=>{S.bf.big=60;return'蘑菇傳染給所有人了！';}],b:()=>['拔下來','蘑菇來上班',()=>{hire('mush');return'蘑菇說：「好痛！那我要上班。」';}]},
 {k:'king',who:'bone',ok:()=>S.mxch>=3,q:()=>`國王來看煙火。60 秒內做出連爆 ${kingN()}，他就送你寶箱。`,a:()=>['來啊','60 秒內，店動得更勤',()=>{S.king={n:kingN(),t:60};S.bf.fast=60;return'開始！多點塔，讓店一直動。';}],b:()=>['今天休息',`國王給車馬費 ${fmt(mins(.8))}`,()=>{gain(mins(.8));return'國王有點失望地走了。';}]},
 {k:'party',who:'mimic',ok:()=>S.mgr.some(x=>x),q:()=>'店長們吵著要辦尾牙。',a:()=>[`辦！（${fmt(mins(1))}）`,'90 秒內，所有店威力 ×3',()=>{if(S.gold<mins(1))return'錢不夠，大家只好喝白開水。';S.gold-=mins(1);S.bf.shop=90;return'大家喝嗨了，店裡一直爆！';}],b:()=>['發紅包就好','30 秒全員衝鋒',()=>{S.rushT=30;ev('rush');return'大家拿著紅包衝上去了。';}]},
 {k:'dealer',who:'ghost',q:()=>'半透明的商人飄過來：「便宜賣你喔。」',a:()=>[`買一隻怪（${fmt(mins(1.5))}）`,'不知道是哪一種',()=>{if(S.gold<mins(1.5))return'錢不夠，他飄走了。';S.gold-=mins(1.5);const k=rSp();hire(k);return`箱子打開，是${SPC[k].n}！`;}],b:()=>[`買寶箱（${fmt(mins(4))}）`,'一個寶物',()=>{if(S.gold<mins(4))return'錢不夠，他飄走了。';S.gold-=mins(4);S.chest.push(0);return'寶箱到手，記得打開。';}]},
 {k:'spring',who:'bat',ok:()=>S.f%BL>0,q:()=>'有人發明了超大彈簧，說可以把大家彈上去。',a:()=>['彈！','直接打穿這一層',()=>{for(const m of floor(S.f).ms)if(!m.dead){m.sm=1;m.rv=1;dmg(S.f,m,m.hp*9,9);}return'咻──有人撞破了天花板。';}],b:()=>['賣掉專利',`賺 ${fmt(mins(3))}`,()=>{gain(mins(3));return'買家是一隻蝙蝠，牠不需要彈簧。';}]},
 {k:'sneeze',who:'dragon',q:()=>'一隻感冒的小火龍路過，鼻子一直抽動。',a:()=>['讓牠打噴嚏','最上面的怪物剩三成血',()=>{for(const m of floor(S.f).ms)if(!m.dead){m.hp=Math.min(m.hp,m.mx*.3);ev('fire',{f:S.f,m});}return'哈啾！！整層都焦了。';}],b:()=>['煮薑湯給牠','小火龍來上班',()=>{hire('dragon');return'牠感動到噴火，然後決定留下。';}]},
 {k:'news',who:'eye',q:()=>'記者來採訪：「聽說你們公司都是怪物？」',a:()=>['對，很棒吧','60 秒內，錢 ×3',()=>{S.bf.gold=60;return'報紙頭條！大家都來花錢。';}],b:()=>['你要不要也爬看看','一大群記者跟著衝',()=>{for(let i=0;i<24;i++)setTimeout(()=>recruit(S.f),i*120);return'二十四個記者拿著麥克風衝上去了。';}]},
 {k:'copy',who:'golem',ok:()=>S.staff.length,q:()=>'倉庫裡找到一台影印機，好像什麼都能印。',a:()=>['印一隻店長','多一隻一樣的',()=>{const m=S.staff[Math.floor(rnd()*S.staff.length)];hire(m.k,m.s);return`印出了${SPC[m.k].n}，還熱熱的。`;}],b:()=>['印一堆錢',`賺 ${fmt(mins(2.5))}`,()=>{gain(mins(2.5));return'仔細看，上面印的是你的臉。';}]},
 {k:'birth',who:'mush',q:()=>'今天有勇者生日，蛋糕大到要兩層樓才放得下。',a:()=>['一起吃','全員補滿，衝鋒 25 秒',()=>{for(const u of U)u.hp=u.mx;S.rushT=25;ev('rush');return'糖分衝上腦了！';}],b:()=>['蛋糕拿去丟怪','最上面的怪物血剩一半',()=>{for(const m of floor(S.f).ms)if(!m.dead)m.hp=Math.min(m.hp,m.mx*.5);return'怪物滿臉奶油，看不到路。';}]},
 {k:'swap',who:'eye',ok:()=>S.mgr.filter(x=>x).length>=3,q:()=>'店長們想體驗別人的工作：「交換一天好不好？」',a:()=>['好啊，交換','店長大風吹，會冒出新的怪店',()=>{shuffleMgr();return'大家坐錯位子，但意外地順。';}],b:()=>['不行，好好上班','60 秒內，店動得更勤',()=>{S.bf.fast=60;return'牠們化悲憤為力量。';}]},
 {k:'lost',who:'bone',q:()=>'一個迷路的勇者問：「請問這裡是旅館嗎？」',a:()=>['對，歡迎入住','最新的勇者 +5 級',()=>{let b=0;for(let i=0;i<NH;i++)if(S.lv[i]>0)b=i;S.lv[b]+=5;changed();return`他住下來，還教${CLS[b].n}幾招。`;}],b:()=>['跟他收過路費',`賺 ${fmt(mins(2))}`,()=>{gain(mins(2));return'他付了錢，還說謝謝。';}]}];
// ---------- 規則與模擬（不碰畫面） ----------
const RW=208,DT=1/30;
const BL=25,LORD=100,Z=2.5,zf=f=>1+(f-1)/Z; // 每 25 層一隻守衛、每 100 層一隻塔主；樓層是第 8 版的 2.5 倍，每層薄 2.5 倍
const N0=5,FRH=9,FRT=7; // 畫面上最多幾個人、最前排站幾個英雄和見習勇者（其他人站後排）
const ROOM={
 dorm:{n:'宿舍',e:'派人',d:u=>`大家睡飽了，傷害 +${u*25}%`,un:0},
 smith:{n:'鐵匠鋪',e:'攻擊',d:u=>`攻擊力 +${u*50}%`,un:0},
 tav:{n:'酒館',e:'金幣',d:u=>`賺的錢 +${u*50}%`,un:0},
 train:{n:'訓練場',e:'血量',d:u=>`血量 +${u*70}%`,un:0},
 bell:{n:'鐘樓',e:'點擊',d:u=>`見習勇者攻擊 +${u*20}%`,un:0},
 kit:{n:'廚房',e:'速度',d:u=>`大家出手快 ${u*20}%`,un:1},
 can:{n:'砲台',e:'砲擊',d:u=>`每 4 秒往最上面開 ${u} 砲`,un:1},
 inf:{n:'醫務室',e:'回復',d:u=>`倒下的人，${Math.round((1-1/(1+u*.2))*100)}% 機率馬上站起來`,un:2},
 mag:{n:'魔法塔',e:'魔法',d:u=>`最上面的怪一直被燒，傷害 +${u*4}%`,un:2}};
const REL={
 gi:{n:'巨人藥水',d:l=>`每 ${Math.max(3,11-l*2)} 個勇者，就有一個變巨人`},
 tw:{n:'雙胞胎鏡子',d:l=>`見習勇者上限 +${l*2} 人`},
 fl:{n:'不滅火把',d:l=>`攻擊會燒到旁邊的怪（${l*25}% 傷害）`},
 li:{n:'雷神小瓶',d:l=>`每 5 秒打一道雷，威力 ${l} 倍`},
 gg:{n:'黃金手套',d:l=>`${l*4}% 機會掉 10 倍金幣`},
 bo:{n:'疾風靴',d:l=>`大家走路快 ${l*30}%`},
 fe:{n:'鳳凰羽毛',d:l=>`倒下時 ${Math.min(75,l*20)}% 機會馬上站起來`},
 bm:{n:'炸彈蛋糕',d:l=>`勇者倒下時會爆炸（${l*3} 倍傷害）`},
 ho:{n:'衝鋒號角',d:l=>`全員衝鋒多 ${l*4} 秒`},
 fu:{n:'骨頭笛子',d:l=>`打倒的怪 ${Math.min(50,l*8)}% 會變成你的骷髏兵`},
 ca:{n:'招財貓',d:l=>`每 10 秒吐一次錢；離線賺更多 +${l*50}%`},
 bl:{n:'勇者熱湯',d:l=>`打倒怪物時，全隊補 ${l*5}% 血`},
 cr:{n:'將軍王冠',d:l=>`打守衛和塔主，傷害 +${l*50}%`},
 bk:{n:'殺價帳本',d:l=>`雇人和升級便宜 ${Math.round((1-Math.pow(.88,l))*100)}%`},
 dr:{n:'小龍蛋',d:l=>`孵出小龍，跟著隊伍噴火（${l*30}%）`},
 ec:{n:'回音石',d:l=>`連爆 4 以上時，結尾再炸一次（威力 ${l} 倍）`},
 ck:{n:'店長懷錶',d:l=>`怪店休息時間少 ${Math.round((1-Math.pow(.85,l))*100)}%`},
 cu:{n:'金員工證',d:l=>`最下面那間店，每次連爆可以多動 ${l} 次`},
 sl:{n:'史萊姆墊',d:l=>`大招造成的傷害少 ${Math.round((1-Math.pow(.6,l))*100)}%`}};
const TNAME=['灰石塔','蘑菇塔','冰霜塔','熔岩塔','黃金塔','深淵塔'];
const G={sealc:2e5,sealg:2.25,log:.05,lod:.35,hp0:11,hk:1.7,thk:1,arr:1.5,mn:5,crowd:14,sl:6,mcd:.75,clv:2,cr:85,mind:.34,hl:.5,af:150,ae:1.1,ha:.19,hd:.088,hb:7.2,hc:50,gd0:2,gdg:1.125,atkx:1,guard:10,lord:28,gg:20,gl:50,room0:260,roomg:2.5,tapK:.48,shopK:.05,eff:4};
let S,U=[],FL={},EV=[],T=0,seed=12345;
const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
const ev=(t,o)=>{if(EV.length<400){o=o||{};o.t=t;EV.push(o);}};
function newState(){return{v:6,z:2,seal:0,b0:0,cfg:{},gold:0,lv:Array(NH).fill(0),f:1,camp:0,H:20,tier:0,theme:0,mhp:1,mgold:1,fame:1,rooms:[],rel:{},chest:[],rush:0,rushT:0,tot:0,kills:0,taps:0,time:0,own:[],tut:0,best:1,won:0,offer:null,log:[],inc:0,sel:null,tl:1,tn:0,n:null,souls:0,bm:0,staff:[],mgr:[],nid:1,reg:['jelly'],door:null,disc:{},mxch:0,trait:'none',bf:{},odd:null,oddT:70,king:null,pity:0,auto:0,got:0,top:1,med:0,iron:0,up:{},off:{},gear:CLS.map(()=>[0,0,0]),tal:CLS.map(()=>[0,0,0,0]),slv:[],mk:{},ach:{},st:{},wt:'sun',wtT:120,soul:0,tips:{},fold:0,v3:1,medT:0};}
const R_=k=>S.rel[k]||0;
const upL=k=>S.up[k]||0;
const has=k=>upL(k)>0&&!S.off[k];
const isLord=f=>f%LORD===0;
const stat=(k,n)=>{S.st[k]=(S.st[k]||0)+(n==null?1:n);};
const is=(f,k)=>{const r=S.reg[Math.floor((f-1)/BL)];return!!r&&(r===k||(r.length>8&&r.split('+').includes(k)));};
let C={}; // 快取
function chainOf(k){let c=1;for(let i=S.rooms.length-1;i>=0&&S.rooms[i]===k;i--)c++;return Math.min(3,c);}
function units_(k){let u=0,c=0,p='',ix=-1;for(const r of S.rooms){ix++;c=r===p?Math.min(3,c+1):1;p=r;if(r===k)u+=c*(1+.5*(S.slv[ix]||0));}return u;}
const evoS=l=>l>=80?2:l>=25?1:0;
function talOf(i){const c=CLS[i],T={n:0,cr:0,cx:0,ao:0,rad:0,st:0,mu:0,ls:0,ir:0,bu:0,ex:0,rg:0,ko:0,rv:0,fr:0,ik:0,an:0,bf:0,su:0,tu:0,so:0,tp:0,vu:0,tk:0,sl:0,rc:0,a:1,h:1,cd:1,sp:1,gd:1,bs:1,tg:null};
 const ad=o=>{for(const k in o){const v=o[k];if(k==='tg')(T.tg=T.tg||[]).push(v);else if(k==='rad')T.rad=Math.max(T.rad,v);else if('a h cd sp gd bs'.split(' ').includes(k))T[k]*=v;else T[k]+=v;}};ad(c.b);TLV.forEach((L,j)=>{if(S.lv[i]>=L)ad(c.t[j*2+(S.tal[i][j]?1:0)][1]);});return T;}
const TCD=.9;
function recalc(){const u={};for(const k in ROOM)u[k]=units_(k);C.u=u;const ph=S.top>=40?phase():-1,W=S.top>=40?S.wt:'';const topM=Math.pow(1.4,Math.floor(S.top/100));
 C.pA={店:1+.5*u.smith,重生:S.fame,獎牌:Math.pow(1.15,upL('atk')),樓層紀念:topM,時段:ph===1?1.15:1,靈魂:1+S.soul*.001};C.atk=(S.trait==='shop'?.4:1);for(const k in C.pA)C.atk*=C.pA[k];
 C.hp=(1+.7*u.train)*S.fame*Math.pow(1.2,upL('hp'))*topM*(setOn(6)?1.6:1);C.hpm=C.hp/S.fame/topM;const pw=S.pw||60;C.bd1=1;for(let i=0;i<NH;i++)if(S.lv[i]>0)C.bd1=Math.max(C.bd1,BD[i]*gl(S.lv[i]));
 C.pG={店:1+.5*u.tav,重生:S.fame,獎牌:Math.pow(1.2,upL('gold')),樓層紀念:topM,時段:ph===0?1.25:1,天氣:W==='rainbow'?1.5:1,套裝:setOn(1)?1.5:1};C.gold=cf('gd');for(const k in C.pG)C.gold*=C.pG[k];
 C.cd=1/(1+.2*u.kit);C.sp=(1+.3*R_('bo')+.08*upL('walk'))*(W==='sun'?1.15:1)*cf('sp');C.dorm=1+.25*u.dorm;
 C.shop=(1+.2*Math.floor(Object.keys(S.disc).length/9))*(1+.2*upL('shop'))*(ph===2?1.4:1)*(setOn(5)?1.5:1);C.shx=S.trait==='shop'?4:1;
 C.boss=(1+.5*R_('cr')+.2*upL('boss'))*(setOn(4)?1.6:1);C.fire=setOn(0)?2:1;C.boom=setOn(3)?2:1;C.dbl=.04*upL('dbl');C.iron=(1+.2*upL('iron'))*(W==='rain'?2:1);C.exp=1+.25*upL('exp');C.def=W==='fog'?.7:1;C.slow=W==='snow'?.7:1;
 // 見習勇者（點出來的人）
 C.tm=C.atk*(1+.2*u.bell)*(S.trait==='tap'?5:1)*(1+.4*upL('tap'));C.tA=0;C.tN=5+2*(S.tn+R_('tw')+upL('tapn'));C.tp=C.tN/5;
 C.on=[];C.a=[];C.h=[];C.T=[];C.cds=[];C.cr=[];C.cx=[];C.dp=[];C.hit=[];C.mi=[];let dps=0,hb=0,bf=0,gd=1,ir=0,an=0;
 CLS.forEach((c,i)=>{C.T[i]=talOf(i);if(S.lv[i]>0){const t=C.T[i];C.on.push(i);bf=Math.max(bf,t.bf);gd*=t.gd;ir+=t.ir;an+=t.an;}});C.bf=bf;C.gdm=gd;C.irm=ir;
 C.rvp=1-(1-Math.min(.6,.12*an))*(1/(1+.2*u.inf))*(1-Math.min(.75,.2*R_('fe')));
 if(!C.at){C.at=Array(NH).fill(0);C.nT=0;C.rT=0;C.bH=C.bT=1;C.all=0;}
 CLS.forEach((c,i)=>{const l=S.lv[i],t=C.T[i],g=S.gear[i];C.cr[i]=Math.min(.95,.03*upL('crit')+t.cr);C.cx[i]=2+.3*upL('critd')+t.cx;const q=(1+.02*Math.min(50,g[2]))*(1+bf)/(C.cd*t.cd);C.cds[i]=Math.max(.36,c.cd/q);
  const m=c.k*C.atk*t.a*gMul(g[0])*C.dorm*(1+.3*t.n);C.a[i]=l>0?BD[i]*gl(l)*m:0;C.hit[i]=C.a[i]*q*C.cds[i]*G.eff/N0;C.mi[i]=m*q*(1+C.cr[i]*(C.cx[i]-1))*(1+Math.min(3,t.mu)+C.dbl);C.dp[i]=l>0?BD[i]*gl(l)*C.mi[i]:0;dps+=C.dp[i];
  C.h[i]=l>0?G.hk*cf('mh')*pw*c.h*C.hpm*t.h*gMul(g[1])*Math.pow(BD[i]*gl(l)/C.bd1,.08):0;});let bi=-1;for(const i of C.on)if(bi<0||C.dp[i]>C.dp[bi])bi=i;C.mref=bi<0?1:Math.max(1,C.mi[bi]/CLS[bi].k/C.atk/(1+.03*upL('crit')*(1+.3*upL('critd'))));C.tm*=C.mref*(S.hx||3);C.tm*=cf('tp');C.tA=tDm(S.tl)*C.tm;C.tX=.6*C.tA*C.tp;C.tZ=2.8*C.tA*C.tp;C.tY=C.tZ/C.tN*TCD;C.tH=G.hk*cf('mh')*G.thk*pw*C.hpm;C.tdps=C.tX*(C.tr||0)+C.tZ*C.nT/C.tN;C.dps=dps;}
const nextHire=()=>S.lv.findIndex(l=>!l);
const cheap=()=>Math.pow(.88,R_('bk'))*Math.pow(.95,upL('cheap'));
const lvCost=(i,l=S.lv[i])=>Math.ceil((l?LC[i]*Math.pow(LVG,l):HC[i])*cheap());
const tlCost=(l=S.tl)=>Math.ceil(3*Math.pow(TG,l-1)*cheap());
const tnCost=()=>S.tn<PNX.length?Math.ceil(PNX[S.tn]*cheap()):1/0;
const roomCost=()=>S.rooms.length===0?0:S.trait==='free'&&S.rooms.length<8?0:Math.ceil(G.room0*Math.pow(G.roomg,S.rooms.length-1));
// 玩家可以在選單裡調的數值
const CFG=[
 {k:'hp',n:'敵人血量',u:'倍',v:[.5,.75,1,1.5,2,2.5,3,4,6,8],d:2,t:'原本是 1 倍，現在照你說的先放 2 倍'},
 {k:'at',n:'敵人攻擊',u:'倍',v:[.25,.5,.75,1,1.5,2,3,5],d:1,t:'越大，我方倒得越快'},
 {k:'mh',n:'我方血量',u:'倍',v:[.25,.5,.75,1,1.5,2,3,5],d:1,t:'越大，我方越不容易倒'},
 {k:'gd',n:'賺的錢',u:'倍',v:[.25,.5,.75,1,1.5,2,3,5],d:1,t:'越大，升級越快'},
 {k:'tp',n:'點擊傷害',u:'倍',v:[.25,.5,.75,1,1.5,2,3,5],d:1,t:'點出來的勇者有多痛'},
 {k:'sp',n:'爬塔速度',u:'倍',v:[.5,.75,1,1.25,1.5,2,3,5],d:1,t:'大家跑步、爬樓梯多快'},
 {k:'rs',n:'怪物重生',u:'秒',v:[2,4,6,8,12,20,40],d:8,t:'下面樓層的怪被打光後，幾秒再出來'},
 {k:'so',n:'封印開放樓層',u:'層',v:[10,25,50,75,100,150,200,300],d:100,t:'爬到這一層，才能用怪物封印'},
 {k:'sn',n:'封印一級封幾層',u:'層',v:[1,2,5,10,15,20,25],d:10,t:'每升一級，再多封幾層'},
 {k:'sc',n:'封印價錢',u:'倍',v:[.1,.25,.5,1,2,4,10],d:1,t:'越小越便宜'}];
const CFD={};for(const c of CFG)CFD[c.k]=c.d;
const cf=k=>S&&S.cfg&&S.cfg[k]!=null?S.cfg[k]:CFD[k];
// 不出怪的最高樓層：最上面那間店，再加上封印
const sealN=()=>(S.seal||0)*cf('sn')+(S.b0||0);
const base=()=>Math.min(S.f-1,S.rooms.length+sealN());
const sealOpen=()=>S.top>=cf('so');
const sealCost=()=>Math.ceil(G.sealc*Math.pow(G.sealg,S.seal||0)*cf('sc')*S.fame*cheap());
const canSeal=()=>sealOpen()&&S.rooms.length+sealN()+cf('sn')<=S.f-6;
function buySeal(){const c=sealCost();if(!canSeal()||S.gold<c)return 0;S.gold-=c;S.seal=(S.seal||0)+1;ev('seal',{n:S.seal,f:base()});return 1;}
const mHP0=f=>G.hp0*Math.exp(G.ha*(f-1)+G.hb*(1-Math.exp(-(f-1)/G.hc))-G.hd*25*Math.log(1+Math.exp((f-300)/25))),mHPb=f=>mHP0(zf(f))/Z,mHP=f=>mHPb(f)*cf('hp'),mGold=f=>(1+1.6*Math.exp(-f/22))*G.gd0*Math.pow(G.gdg,zf(f)-1)/Z,mAtk=f=>G.atkx*mHPb(f)*cf('at')*Math.pow(1+f/G.af,G.ae);
const LORDS=['Bboss','Bdrake','Bgolem','Bdragon','Beye','Bghost'];
const DEFR=['jelly','cave','wood','grave','vault','ice','haunt','quarry','watch','casino','nest','flip'];
const regOf=f=>{const r=S.reg[Math.floor((f-1)/BL)];return r?r.split('+')[0]:r;};
const reg2=f=>{const r=S.reg[Math.floor((f-1)/BL)];return r?r.split('+')[1]:null;};
function mkFloor(f,lo){if(f<S.f)lo=1;const k=regOf(f);if(!k)return{ms:[],t:0,f,wait:1};const Rg=REG[k],o={ms:[],t:0,f,w:{gd:1,hp:1},tk:rnd()*2},tint=Math.floor((f-1)/LORD),big=S.trait==='big';
 if(is(f,'casino')){const w=WHEEL[Math.floor(rnd()*WHEEL.length)];w[1](o.w);o.wn=w[0];if(o.w.join&&(S.time-(S.wj||-99)<60)){o.w.join=0;o.w.gd=2;o.wn='錢 ×2';}}
 const add=(ty,x,h,g,a,b)=>{const hp=h*Rg.hp*o.w.hp*(lo?.3:1);o.ms.push({ty,x,x0:x,hp,mx:hp,g:g*Rg.gd*o.w.gd*(lo?G.log:1),a,b,cd:.15+rnd()*.5,st:0,ln:rnd(),dead:0,hit:0,tint,sl:3,k:1});};
 if(!lo&&isLord(f)){add(LORDS[(f/LORD-1+S.tier)%6],152,mHP(f)*G.lord,mGold(f)*G.gl,mAtk(f)*2.2,2);o.ms[0].tint=0;}
 else if(!lo&&f%BL===0){const n=S.trait==='twin'?2:1;for(let i=0;i<n;i++)add(Rg.g,150-i*52,mHP(f)*G.guard/(n>1?1.6:1),mGold(f)*G.gg/n,mAtk(f)*1.7/n,1);}
 else if(big&&!lo){add(Rg.ms[f%Rg.ms.length],150,mHP(f)*3.6,mGold(f)*8,mAtk(f)*2,0);o.ms[0].k=1.45;}
 else{const n=lo||f<4||k==='jelly'?2:3;for(let i=0;i<n;i++)add(Rg.ms[(i+f)%Rg.ms.length],n<3?104+i*62+rnd()*8:80+i*46+rnd()*8,mHP(f),mGold(f),mAtk(f),0);}
 return o;}
function floor(f){if(FL[f])return FL[f];const o=mkFloor(f);if(!o.wait)FL[f]=o;return o;}
const right=f=>f%2===1; // 奇數層往右走
const FHZ=52,wx=(f,x)=>right(f)?x:RW-x; // 模擬用「離入口的距離」，畫面用 wx 轉
// ---------- 派人：每種勇者隔幾秒來一個，不會自己走，總人數沒有上限 ----------
const arrT=i=>G.arr*Math.pow(Math.max(1,C.on.length/3),.6)*(1+.03*i);
const U0={c:0,f:1,x:0,hp:1,mx:1,cd:0,st:0,t:0,ln:.5,hx:.5,an:0,g:0,hit:0,pop:0,sd:false,fr:0,lt:null,ht:null,tt:0,tq:null,hd:0,tm:null,kv:0,vz:0,z:0,h:null,fc:1,sw:0,fall:0,bt:0,xh:0,fst:0,slide:0,hl:0,rvd:0,D:0,o:null,id:0};let uid=0;const mkU=o=>{const u={...U0};for(const k in o)u[k]=o[k];u.id=uid++;return u;};
function body(i,f,x){const g=R_('gi'),u=mkU({c:i,f:f||Math.max(1,base()),x:x==null?-6-rnd()*8:x,hp:C.h[i],mx:C.h[i],cd:.1+rnd()*.5,ln:rnd(),hx:rnd(),an:rnd()*9,pop:1,sd:rnd()<.36});S.sn=(S.sn||0)+1;if(g&&S.sn%Math.max(3,11-g*2)===0){u.g=1;u.mx*=4;u.hp=u.mx;}U.push(u);return u;}
const nOf=i=>S.n[i];
function sendStep(){const k=DT*(S.rushT>0?1.5:1)/Math.pow(Math.max(1,(C.tpn||0)/G.crowd),1.5);for(const i of C.on){C.at[i]-=k;if(C.at[i]<=0){C.at[i]=arrT(i);S.n[i]++;trig('dorm');}}
 let h=0,t=0,ph=0,pt=0,tt=0,all=0,top=0;const bn=C.bn||(C.bn=Array(NH));bn.fill(0);for(const u of U){if(u.st===3)continue;const a=u.f===S.f&&u.st<2;if(u.c>=0){h++;bn[u.c]++;if(a){top++;ph+=C.dp[u.c];}}else if(u.c===-1){t++;if(a)tt++;}}
 for(const i of C.on){all+=S.n[i];pt+=C.dp[i];}C.all=all;
 let miss=Math.min((S.mxu||1000)-h,all-h);const add=m=>{const a=C.on.filter(i=>S.n[i]>bn[i]);while(m-->0&&a.length){const j=Math.floor(rnd()*a.length),i=a[j];bn[i]++;const u=body(i);if(!C.fl2){const b=Math.max(1,base()+1);u.f=rnd()<.4?S.f:Math.round(b+(S.f-b)*Math.sqrt(rnd()));u.x=10+rnd()*(RW-60);}if(S.n[i]<=bn[i])a.splice(j,1);}};
 if(!C.fl2&&C.on.length){if(S.f>12)add(miss);C.fl2=1;miss=0;} // 讀檔：大家本來就在上面
 C.sq=(C.sq||0)-DT;if(C.sq<=0&&miss>0){C.sq=.16;add(1+Math.floor(miss*.04));}
 // 最上面人太少就打不動，人多一點打比較快（0.4～1.6 倍）
 C.mor=Math.max(.5,Math.min(1.6,Math.sqrt(top/G.mn)));C.nT=t;C.tpn=top;C.ttn=tt;C.bH=ph>0?pt*C.mor/ph:1;C.bT=tt>0?Math.max(1,t/tt):1;C.pk=Math.min(1,14/Math.max(1,top)); // 人多的時候，每個人觸發特效的機會要變小
 C.rl-=DT;if(!(C.rl>0)){C.rl=.25;roles();}
 for(const u of U)if(u.fr&&u.lt!=null){u.ln+=(u.lt-u.ln)*.06;u.hx+=(u.ht-u.hx)*.06;}}
// 前排：每種英雄輪流出一個，看得清楚；其他人在後排
function roles(){const T=U.filter(u=>u.c===-1&&u.st!==3).sort((a,b)=>(b.tt||0)-(a.tt||0));T.forEach((u,q)=>{u.fr=q<FRT?1:0;if(u.fr){u.lt=((u.tq=u.tq==null?q:u.tq)%FRT+.5)/FRT*.8+.2;u.ht=(u.tq*.618+.15)%1;}});
 const F=[],bc={};for(const u of U)if(u.c>=0&&u.fr&&u.st!==3){if(F.length>=FRH)u.fr=0;else{F.push(u);bc[u.c]=(bc[u.c]||0)+1;}}
 if(F.length<FRH){const a=U.filter(u=>u.c>=0&&!u.fr&&u.st!==3&&u.f>=S.f-1);while(F.length<FRH&&a.length){let b=0,v=1e9;for(let j=0;j<a.length;j++){const w=(bc[a[j].c]||0)*100-a[j].c;if(w<v){v=w;b=j;}}const u=a.splice(b,1)[0];u.fr=1;F.push(u);bc[u.c]=(bc[u.c]||0)+1;}}
 F.forEach((u,q)=>{u.lt=(q+.5)/FRH*.8;u.ht=(q*.618+.15)%1;});}
function changed(full){recalc();for(const u of U)if(u.c>=0){const r=u.hp/u.mx;u.mx=C.h[u.c]*(u.g?4:1);u.hp=full?u.mx:u.mx*r;}}
function gain(g,base){S.gold+=g;S.tot+=g;if(base)C.gw=(C.gw||0)+g;C.gx=(C.gx||0)+g;}
function dmg(f,m,d,src){if(m.dead)return;if(is(f,'nest'))d*=1.6;if(m.cu>0)d*=1.4;if(m.vt>0)d*=1+m.vu;const sk=spOf(m.ty);if(S.mk[sk]>=50)d*=1+.1*mkLv(sk);if(src<NH&&is(f,'cave')&&rnd()<.35){ev('miss',{f,m});return;}if(is(f,'haunt')&&fade(m)&&src!==20)d*=.15;if(f===S.f)d*=C.rage||1;if(m.b)d*=C.boss;const dk=src>=0&&src<NH?src:src===20||src===7?'s':src===-1?'t':'r';C.dm=C.dm||{};if(f===S.f)C.dm[dk]=(C.dm[dk]||0)+(src===50?0:Math.min(d,Math.max(0,m.hp)));m.hp-=d;m.hit=.12;m.da=(m.da||0)+d;m.sq=.12;if(src>=20&&!m.b&&!(m.z>0)&&rnd()<.5){m.vz=70+rnd()*40;m.z=.1;}ev('hit',{f,m,d,src});if(m.hp<=0)kill(f,m,src);}
function dropIron(f,m,T){if(m.sm||(f<S.f&&rnd()>.08))return;let p=.12+C.irm*.5,n=0;if(m.b)n=(m.b>1?30:10);else if(rnd()<p)n=1;if(!n)return;n=Math.max(1,Math.round(n*(1+f/150)*C.iron*(.8+rnd()*.4)));S.iron+=n;stat('iron',n);ev('iron',{f,m,n});}
const medGain=n=>{n=Math.max(1,Math.round(n*(1+.1*upL('med'))));S.med+=n;return n;};
const fade=m=>((T*.45+m.ln*3)%1)<.42;
const cntU=c=>{let n=0;for(const u of U)if(u.c===c)n++;return n;};
const stun=(m,t)=>{if(m.fi>0)return;m.fz=Math.max(m.fz||0,t);m.fi=t+2.5;};
function kill(f,m,src){const oo=floor(f);if(is(f,'grave')&&!m.rv&&!m.fg&&src!==50){m.rv=1;m.hp=m.mx*.4;m.fz=.9;ev('rise',{f,m});return;}
 if(is(f,'jelly')&&!m.sm&&!m.fg&&src!==50&&f===S.f){for(const s of[-1,1]){const h=m.mx*(m.b?.14:.3);oo.ms.push({ty:'slime',x:Math.max(30,Math.min(196,m.x+s*14)),x0:m.x,hp:h,mx:h,g:m.g*.12,a:m.a*.5,b:0,cd:.5+rnd()*.5,st:0,ln:rnd(),dead:0,hit:0,tint:m.tint,sl:3,sm:1,k:1,pop:1});}ev('split',{f,m});}
 m.dead=1;m.dt=0;S.kills++;const sk=spOf(m.ty);if(SPC[sk]){const a=mkLv(sk);S.mk[sk]=(S.mk[sk]||0)+(m.b?5:1);if(mkLv(sk)>a)ev('mklv',{k:sk,l:mkLv(sk)});}if(m.fg)stat('frog');if(S.soulOn&&!m.sm)S.soul+=S.soulOn;const Tk=src>=0&&src<NH?C.T[src]:null;dropIron(f,m,Tk);if(S.wt==='star'&&S.top>=40&&!m.sm&&rnd()<.02){S.med++;ev('med',{f,m,n:1});}let g=m.g*C.gold*C.gdm*(1+.1*mkLv(sk))*(S.bf.gold>0?3:1),big=0;trig('tav');if(R_('gg')&&rnd()<.04*R_('gg')){g*=10;big=1;}gain(g,1);ev('kill',{f,m,g,big});
 if(R_('bl'))for(const u of U)if(u.f===f&&u.st<2)heal(u,.05*R_('bl'));
 if(R_('fu')&&!m.b&&f===S.f&&rnd()<Math.min(.5,.08*R_('fu'))&&cntU(-2)<2)U.push(mkU({c:-2,f,x:m.x,hp:C.tH,mx:C.tH,cd:.4,st:0,t:6,D:(C.dps*.1+C.tY)*R_('fu'),ln:rnd(),an:0,g:0,hit:0,pop:1}));
 const o=floor(f);if(o.ms.every(q=>q.dead)){if(f===S.f)cleared(f,m);else o.rt=T+cf('rs')*(.8+rnd()*.4);}}
function cleared(f,m){const o=floor(f);const Rg=REG[regOf(f)];S.f=f+1;S.stuck=0;if(S.f>S.best){S.best=S.f;}if(S.f>S.top){const a=Math.floor(S.top/100);S.top=S.f;if(Math.floor(S.top/100)>a){ev('mile10',{f:S.top});}const op=OPEN.find(q=>q[0]===S.f);if(op&&S.f>30)ev('open',{n:op[1]});}ev('clear',{f});o.rt=T+cf('rs');
 if(f%BL===0){const k=Rg.ms[0]==='slime'&&Rg.g==='Bghost'?'ghost':Rg.ms[0],lord=isLord(f);stat('boss');hire(k,lord?2:1,f);if(S.trait==='twin')hire(k,1,f);if(lord){hire(rSp(),2,f);S.chest.push(0);}const md=medGain(lord?5+Math.floor(f/100)*2:1+Math.floor(f/150));ev('med',{f,m,n:md,big:1});if(lord)ev('lord',{f});
  S.pity=0;S.camp=f;S.chest.push(f);ev('camp',{f});if(!S.reg[f/BL]){S.door=mkDoors();S.doorT=40;if(C.skn>4||S.f<S.tier*0+(S.quick||0)){pickDoor(S.door[Math.floor(rnd()*S.door.length)],1);}else ev('door');}}
 else if(o.w.join||(S.camp>0&&(rnd()<.02+.005*upL('join')+(S.wt==='rainbow'&&S.top>=40?.02:0)||S.pity>=40))){S.pity=0;if(o.w.join)S.wj=S.time;hire(Rg.ms[Math.floor(rnd()*Rg.ms.length)],1,f);}else S.pity++;
 if(!S.door)floor(S.f);}
function mkDoors(){const b=S.f,cur=(S.reg[S.reg.length-1]||'').split('+')[0],lv=S.tier>0?3:b>100?3:b>50?2:1,pool=Object.keys(REG).filter(k=>k!==cur&&k!=='jelly'&&REG[k].q<=lv&&!S.reg.slice(-2).some(r=>r&&r.split('+')[0]===k)),have=new Set(S.staff.map(s=>s.k)),out=[];
 pool.sort(()=>rnd()-.5);const nw=pool.find(k=>REG[k].ms.some(m=>!have.has(m)));if(nw)out.push(nw);for(const k of pool)if(out.length<3&&!out.includes(k))out.push(k);if(b>400){const ks=Object.keys(REG).filter(k=>!['ice','vault'].includes(k));return out.map(k=>{let q;do q=ks[Math.floor(rnd()*ks.length)];while(q===k);return k+'+'+q;});}return out;}
function pickDoor(k,q){S.reg[Math.floor((S.f-1)/BL)]=k;S.door=null;for(const u of U)if(u.f>=S.f){u.f=S.f;u.x=Math.min(u.x,rnd()*30);u.st=0;}delete FL[S.f];floor(S.f);S.st.reg=S.st.reg||{};for(const q of k.split('+'))S.st.reg[q]=1;if(!q)ev('enter',{k});}
// ---------- 店長與連爆 ----------
let CHN=[];
function hire(k,s,f){if(S.staff.length>=60){const same=S.staff.find(x=>x.k===k&&x.s<5&&!S.mgr.includes(x.id));if(same){gain(mins(.5));return;}}const m={id:S.nid++,k,s:s||1};S.staff.push(m);S.got++;ev('join',{m,f:f||0});return m;}
const staffOf=id=>S.staff.find(s=>s.id===id);
const mgrOf=i=>S.mgr[i]?staffOf(S.mgr[i]):null;
const shopName=(r,m)=>m?SHOP[r][SPK.indexOf(m.k)]:ROOM[r].n;
function chainAt(i){let c=1;for(let j=i-1;j>=0&&S.rooms[j]===S.rooms[i];j--)c++;return Math.min(3,c);}
function assign(i,id){const j=S.mgr.indexOf(id);if(j>=0)S.mgr[j]=S.mgr[i]||0;S.mgr[i]=id;const m=staffOf(id);let nw=0;for(const q of[i,j])if(q>=0&&mgrOf(q)){const key=S.rooms[q]+'_'+mgrOf(q).k;if(!S.disc[key]){S.disc[key]=1;if(q===i)nw=1;}}recalc();return nw;}
const XPN=[0,150,700,3000,12000];function staffExp(m){if(m.s>=5)return;m.x=(m.x||0)+C.exp;if(m.x>=XPN[m.s]){m.x=0;m.s++;ev('star',{m});}}
const wantStaff=()=>Math.min(45,S.rooms.length+8);
function spareMerge(dry){let n=0;while(S.staff.length>wantStaff()&&n<40){const h={};let hit=null;for(const m of S.staff){if(m.s>=5||S.mgr.includes(m.id))continue;const a=S.staff.find(x=>x!==m&&x.k===m.k&&x.s===m.s);if(a){hit=m;break;}}if(!hit)break;if(dry)return 1;merge(hit.k,hit.s);n++;}return n;}
function merge(k,s){const a=S.staff.filter(x=>x.k===k&&x.s===s).sort((x,y)=>S.mgr.includes(y.id)-S.mgr.includes(x.id));if(a.length<2||s>=5)return 0;a[0].s++;a[0].x=0;const b=a[a.length-1],j=S.mgr.indexOf(b.id);if(j>=0)S.mgr[j]=0;S.staff.splice(S.staff.indexOf(b),1);return a[0];}
const links=i=>{const m=mgrOf(i);if(!m)return[];const o=SPC[m.k].out,r=[];S.rooms.forEach((k,j)=>{if(k===o&&mgrOf(j))r.push(j);});return r;};
let RIX=null,RIXk='';function roomIx(){const k=S.rooms.length+':'+S.tier;if(RIXk!==k){RIXk=k;RIX={};S.rooms.forEach((r,j)=>(RIX[r]=RIX[r]||[]).push(j));}return RIX;}
function chainLen(i,mg){const M=mg||S.mgr.map(id=>id?staffOf(id):null);if(!M[i])return 0;const cap=M.map(m=>m?m.s:0),q=[i],by=roomIx();cap[i]--;let n=0;let h=0;while(h<q.length&&n<300){const a=q[h++];n++;const o=by[SPC[M[a].k].out];if(o)for(const j of o)if(cap[j]>0){cap[j]--;q.push(j);}}return n;}
const bestChain=()=>{let b=0;for(let i=0;i<S.rooms.length;i++)b=Math.max(b,chainLen(i));return b;};
function autoSeat(){const n=S.rooms.length;let pool=[...S.staff].sort((a,b)=>b.s-a.s);if(!n||!pool.length)return 0;const val=M=>{let t=0,b=0;for(let i=0;i<n;i++)if(M[i]){const c=chainLen(i,M);t+=c+M[i].s*.5;b=Math.max(b,c);}return t+b*3;};
 let best=null,bv=-1;const IT=n>18?150:260;for(let r=0;r<(n>18?2:3);r++){let cur=S.mgr.slice(0,n).map(id=>id?staffOf(id):null);while(cur.length<n)cur.push(null);if(r){const p=[...pool].sort(()=>rnd()-.5);cur=cur.map((_,i)=>p[i]||null);}for(const m of pool)if(!cur.includes(m)){const e=cur.indexOf(null);if(e>=0)cur[e]=m;}let v=val(cur);
  for(let t=0;t<IT;t++){const c=[...cur],i=Math.floor(rnd()*n);if(rnd()<.5&&n>1){const j=Math.floor(rnd()*n);[c[i],c[j]]=[c[j],c[i]];}else{const m=pool[Math.floor(rnd()*pool.length)],j=c.indexOf(m);if(j>=0)[c[i],c[j]]=[c[j],c[i]];else c[i]=m;}const w=val(c);if(w>=v){v=w;cur=c;}}if(v>bv){bv=v;best=cur;}}
 S.mgr=best.map(m=>m?m.id:0);let nw=0;best.forEach((m,i)=>{if(m){const k=S.rooms[i]+'_'+m.k;if(!S.disc[k]){S.disc[k]=1;nw++;}}});recalc();return nw;}
function shuffleMgr(){const ix=S.mgr.map((x,i)=>x?i:-1).filter(i=>i>=0),v=ix.map(i=>S.mgr[i]);for(let i=v.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[v[i],v[j]]=[v[j],v[i]];}ix.forEach((x,i)=>{S.mgr[x]=v[i];const k=S.rooms[x]+'_'+mgrOf(x).k;S.disc[k]=1;});recalc();}
function trig(k){if(C.inCh||CHN.length>=2){return;}C.cc=C.cc||{};const now=T,cd=(S.bf.fast>0?1.1:2.4)*Math.pow(.85,R_('ck'));if((C.lastCh||-9)>now-(S.bf.fast>0?.25:.6))return;
 const st=[];S.rooms.forEach((r,i)=>{if(r===k&&mgrOf(i)&&!((C.cc[i]||-9)>now-cd))st.push(i);});if(!st.length)return;C.lastCh=now;const cap=S.rooms.map((r,i)=>{const m=mgrOf(i);return m?m.s+(R_('cu')&&i===0?R_('cu'):0):0;});for(const i of st){C.cc[i]=now;cap[i]--;}CHN.push({q:st,cap,n:0,t:0});}
function runCh(){for(const c of CHN){c.t-=DT;let g=0;while(c.t<=0&&c.q.length&&g++<3){const i=c.q.shift(),m=mgrOf(i);if(!m)continue;c.n++;c.t+=Math.max(.045,.15-.004*c.n);C.inCh=1;fire(i,m,c.n);C.inCh=0;staffExp(m);if(upL('over')&&rnd()<.05*upL('over'))c.cap[i]++;const o=SPC[m.k].out;S.rooms.forEach((r,j)=>{if(r===o&&c.cap[j]>0&&mgrOf(j)){c.cap[j]--;c.q.push(j);}});}
  if(!c.q.length&&!c.end){c.end=1;const n=c.n;if(n>=3){const gd=S.inc*.05*Math.sqrt(n)+n;gain(gd);ev('chend',{n,g:gd});}if(R_('ec')&&n>=4)for(const m of alive())dmg(S.f,m,C.dps*.25*Math.sqrt(n)*R_('ec')*C.boom,20);if(n>S.mxch){const a=S.mxch;S.mxch=n;for(const q of[5,10,20,30,45,60,80,100,150,200])if(a<q&&n>=q){S.chest.push(0);ev('chmile',{n:q});}}if(S.king&&n>=S.king.n){S.king=null;S.chest.push(0);S.chest.push(0);ev('king',{ok:1});}}}
 CHN=CHN.filter(c=>!c.end);}
const alive=()=>floor(S.f).ms.filter(m=>!m.dead);
const kingN=()=>Math.max(4,Math.round(bestChain()*.8));
function recruit(f){const t=S.taps;tapAt(f,null);S.taps=t;}
function fire(i,m,n){const f=S.f,ms=alive(),p=(1+.5*(m.s-1))*(1+.25*(S.slv[i]||0))*chainAt(i)*C.shop,D=(C.dps*G.shopK+2*S.fame)*Math.pow(p,.35)*C.shx*(S.bf.shop>0?3:1)/Math.sqrt(n);let t=ms[Math.floor(rnd()*ms.length)];ev('shop',{i,k:m.k,n,f,x:t?t.x:120});
 switch(m.k){
 case'slime':{if(cntU(-3)<1)U.push(mkU({c:-3,f,x:t?Math.max(6,t.x-20-rnd()*24):60,hp:C.tH,mx:C.tH,cd:.1,st:0,t:4,ln:rnd(),an:0,g:0,hit:0,pop:1,fall:.2,D:D*.12}));if(t)dmg(f,t,D*.6,20);break;}
 case'bat':if(t)dmg(f,t,D,20);for(const u of U)if(u.f===f&&u.st<2)heal(u,.12);break;
 case'mush':{const a=U.filter(u=>u.c>=0&&u.st<2&&u.f===f&&!(u.bt>0));const u=a[Math.floor(rnd()*a.length)];if(u){u.bt=6;heal(u,1);}for(const q of ms)dmg(f,q,D*.4,20);break;}
 case'bone':if(t){ev('bonk',{f,m:t});dmg(f,t,D*1.2,20);}break;
 case'ghost':for(const q of ms){stun(q,q.b?.35:1.1);dmg(f,q,D*.4,20);}break;
 case'mimic':gain(Math.max(S.fame,S.inc*.04)*Math.pow(p,.35)/Math.sqrt(n));if(t)dmg(f,t,D*.7,20);break;
 case'golem':for(const q of ms){dmg(f,q,D*.6,20);stun(q,.4);}ev('quake',{f});break;
 case'eye':for(const q of ms)dmg(f,q,D*.7,20);break;
 case'dragon':for(const q of ms)if(q===t||Math.abs(q.x-t.x)<46)dmg(f,q,D*(q===t?1.1:.7)*C.fire,20);break;}}
// 點塔：還沒滿就多一個見習勇者，滿了就叫場上的人馬上多砍一下
function tapBody(f,x){const u=mkU({c:-1,f,x,hp:C.tH,mx:C.tH,cd:.05,t:1,ln:.5+rnd()*.5,hx:rnd(),an:rnd()*9,pop:1,sd:rnd()<.4});U.push(u);return u;}
// f、x、z＝手指點的樓層、位置、離地高度。人就從那裡跳出來，馬上砍一刀
function tapAt(f,x,z,ty){
 S.taps++;C.tc=(C.tc||0)+1;trig('bell');f=Math.max(1,Math.min(S.f,f));if(x==null)x=20+rnd()*(RW-50);x=Math.max(4,Math.min(RW-6,x));z=Math.max(0,Math.min(FHZ,z==null?10+rnd()*16:z));
 let n=0,o=null;for(const u of U)if(u.c===-1&&u.st!==3){n++;if(!o||(u.tt||0)<(o.tt||0))o=u;}
 let u,nw=0;if(n<C.tN||!o){u=tapBody(f,x);C.nT++;nw=1;}else{u=o;ev('poof',{f:u.f,x:u.x});u.f=f;u.x=x;}
 u.tt=S.taps;u.fr=1;u.st=1;u.t=0;u.fall=0;u.kv=0;u.z=Math.max(.1,z);u.vz=70;u.pop=1;u.hd=.26;u.tm=null;
 let m=null,bd=1e9;if(f>base()&&!(f===S.f&&(S.door||floor(f).wait)))for(const q of floor(f).ms)if(!q.dead){const d=Math.abs(q.x-x);if(d<bd){bd=d;m=q;}}
 ev('tap',{f,x,z,ty,nw,u,mt:m,mf:f});
 if(m){u.xh=1;u.sw=.22;u.tm=m;m.ff=f;u.fc=m.x>=x?1:-1;u.fst=1;atkU(u,floor(f),m);u.cd=TCD*.5;}
 if(S.rushT<=0){S.rush+=(S.wt==='wind'&&S.top>=40?2:1)/80;S.rl=1.5;if(S.rush>=1)goRush();}}
function goRush(){S.rush=0;S.rushT=8+4*R_('ho')+2*upL('rush');stat('rush');ev('rush');}
function ko(u){if(u.c<0){if(u.c===-1)u.st=3;u.t=0;ev('ko',{u});return;}const T0=C.T[u.c];
 stat('ko');trig('inf');if(R_('bm')||T0.ko){for(const m of floor(u.f).ms)if(!m.dead&&Math.abs(m.x-u.x)<44)dmg(u.f,m,C.hit[u.c]*(1.5*R_('bm')+T0.ko)*C.boom,9);ev('boom',{f:u.f,x:u.x});}
 if(!u.rvd&&rnd()<1-(1-C.rvp)*(1-T0.rv)){u.rvd=1;u.hp=u.mx*.6;ev('phx',{u});return;}u.st=3;S.n[u.c]=Math.max(0,S.n[u.c]-1);ev('ko',{u});}
function hurt(u,d,big){d/=Math.pow(C.rage||1,.4);if(big)d*=Math.pow(.6,R_('sl'));if(is(u.f,'nest'))d*=1.6;d*=C.def;u.hp-=d;u.hit=.12;if(u.c>=0)trig('train');if(u.hp<=0&&u.st<3)ko(u);}
const NOT={tg:null};
function heal(u,k){if(u.hp>=u.mx)return;const r=Math.min(k,G.hl-u.hl,(u.mx-u.hp)/u.mx);if(r<=0)return;u.hl+=r;u.hp+=u.mx*r;}
function push(m,dir,cr){const w=m.b?.35:1;m.kx=Math.max(-13,Math.min(13,(m.kx||0)+dir*(cr?10:4.5)*w));if(cr&&!m.b&&!(m.z>0)){m.vz=110;m.z=.1;}}
function toss(u,dir,p){if(u.st>1||u.fall>0)return;u.kv=dir*p;u.vz=Math.min(190,40+p*.8);u.z=Math.max(u.z||0,.1);}
function atkU(u,o,m){const c=u.c,pk=c>=0?C.pk:1,sh=u.fr||c<-1||rnd()<pk*.5;if(rnd()<.2)trig('smith');const t=c>=0?C.T[c]:NOT;let d=c>=0?C.hit[c]*(u.f===S.f?C.bH:1)*(u.g||u.bt>0||S.bf.big>0?3:1):c===-1?(u.xh?C.tX:C.tY*(u.f===S.f?C.bT:1)):u.D;if(c===-1)u.xh=0;if(S.rushT>0)d*=2*(setOn(2)?1.5:1);if(u.slide){u.slide=0;d*=4;ev('crash',{f:u.f,m});}
 let cr=0;if(c>=0&&rnd()<C.cr[c]){d*=C.cx[c];cr=1;stat('crit');}else if(c<0&&rnd()<.03*upL('crit')){d*=2+.3*upL('critd');cr=1;stat('crit');}
 const dr=m.x>=u.x?1:-1;if(c<0){if(c>-5){if(sh){push(m,dr,cr||c===-1);ev('sw',{f:u.f,m,c,cr,dr,tap:u.fst});}u.fst=0;}dmg(u.f,m,d,u.o!=null?u.o:c);if(cr)ev('crit',{f:u.f,m,d});if(c===-5)ev('shot',{u,m,c:1});return;}
 const R=CLS[c];if(sh){if(R.rng<=34){push(m,dr,cr);ev('sw',{f:u.f,m,c,cr,dr,q:gq(S.gear[c][0])});}else if(rnd()<.6)push(m,dr*.6,cr);}if(sh&&R.rng>34)ev('shot',{u,m,c:c===1?1:c===4||c===9||c===11?3:c===10?5:4});if(m.b)d*=t.bs;if(t.vu){m.vt=3;m.vu=Math.max(t.vu,m.vt>0?m.vu||0:0);}if(t.sl)m.sw=2.5;if(t.rc&&S.rushT<=0){S.rush+=t.rc*pk;S.rl=1.5;if(S.rush>=1)goRush();}
 let k=1+Math.floor(t.mu)+(rnd()<t.mu%1?1:0)+(rnd()<C.dbl?1:0);if(cr&&sh)ev('crit',{f:u.f,m,d:d*k});
 if(t.ik&&!m.b&&rnd()<t.ik*pk){ev('ik',{f:u.f,m});dmg(u.f,m,m.hp*20,c);}else if(t.ex&&m.hp<m.mx*t.ex*(m.b?.35:1)){ev('ik',{f:u.f,m});dmg(u.f,m,m.hp*20,c);}else dmg(u.f,m,d*k,c);
 if(t.ao){const rd=t.rad||40;for(const q of o.ms)if(!q.dead&&q!==m&&Math.abs(q.x-m.x)<rd)dmg(u.f,q,d*k*t.ao,c);if(sh&&(c===9||c===4))ev('boom2',{f:u.f,x:m.x,r:rd});}
 if(t.st&&rnd()<t.st*pk)stun(m,m.b?.25:.8);if(t.bu&&!m.dead){m.bn=3;m.bd=Math.max(m.bd||0,d/pk*t.bu/3*C.fire);m.bc=c;}
 if(t.fr&&!m.dead&&!m.fg&&rnd()<t.fr*pk){if(m.b){m.cu=4;}else{m.fg=1;m.oy=m.ty;m.hp=Math.min(m.hp,m.mx*.35);m.a*=.15;ev('frog',{f:u.f,m});}}
 if(t.ls)for(const q of U)if(q.f===u.f&&q.st<2&&Math.abs(q.x-u.x)<60)heal(q,t.ls*pk);
 if(t.tg)for(const g of t.tg)if(rnd()<.3)trig(g);
 if(t.su&&u.f===S.f){u.sc=(u.sc||0)+1;if(u.sc%3===1&&cntU(-4)<2)U.push(mkU({c:-4,f:u.f,x:Math.max(4,m.x-26-rnd()*20),hp:C.h[c]*2,mx:C.h[c]*2,cd:rnd()*.4,st:0,t:5,ln:rnd(),an:0,g:0,hit:0,pop:1,fall:.15,D:d*.4*t.su,o:c}));}
 if(t.tu&&u.f===S.f){u.sc=(u.sc||0)+1;if(u.sc%4===1&&cntU(-5)<2)U.push(mkU({c:-5,f:u.f,x:Math.max(8,u.x+rnd()*16),hp:C.h[c],mx:C.h[c],cd:.3,st:0,t:6,ln:rnd(),an:0,g:0,hit:0,pop:1,D:d*.3*t.tu,o:c}));}
 if(R_('fl')&&u.f===S.f){let z=0;for(const q of o.ms)if(!q.dead&&q!==m&&Math.abs(q.x-m.x)<50&&z++<2)dmg(u.f,q,d*.25*R_('fl')*C.fire,21);if(o.ms.length===1&&!m.dead)dmg(u.f,m,d*.12*R_('fl')*C.fire,21);}}
function rule1(k,f,o){const here=()=>U.filter(u=>u.f===f&&u.st<2),K='t'+k;if(o[K]==null)o[K]=1+rnd()*2;
 if(k==='wood'){for(const m of o.ms)if(!m.dead&&!m.fg&&(m.gw||0)<3){m.gt=(m.gt||0)+DT;if(m.gt>7){m.gt=0;m.gw=(m.gw||0)+1;const r=m.hp/m.mx;m.mx*=1.3;m.hp=m.mx*r;m.g*=1.6;m.a*=1.1;m.k=m.b?1+.05*m.gw:1+.12*m.gw;ev('grow',{f,m});}}}
 else if(k==='quarry'){o[K]-=DT;if(o[K]<=0){o[K]=2.4+rnd();const x=30+rnd()*165;ev('rock',{f,x});for(const m of o.ms)if(!m.dead&&Math.abs(m.x-x)<24)dmg(f,m,m.mx*(m.b?.03:.2),21);const a=mAtk(f)*1.2;for(const u of here())if(Math.abs(u.x-x)<14)hurt(u,a,1);}}
 else if(k==='watch'){o[K]-=DT;if(o[K]<=0&&here().length){if(!o.lw){o.lw=1;o[K]=.8;ev('scan',{f});}else{o.lw=0;o[K]=6;ev('sweep',{f});const a=mAtk(f)*.9;for(const u of here())hurt(u,a,1);}}}
 else if(k==='nest'){o[K]-=DT;if(o[K]<=0){o[K]=1;for(const u of here())if(u.c>=0){u.hp-=u.mx*.03;if(u.hp<=0&&u.st<3)ko(u);}}}}
function rule(f,o){const r=S.reg[Math.floor((f-1)/BL)];if(!r||!o.ms.some(m=>!m.dead))return;for(const k of r.split('+'))rule1(k,f,o);
 if(o.w.rush&&!o.w.used&&U.some(u=>u.f===f&&u.st<2)){o.w.used=1;S.rushT=Math.max(S.rushT,8);ev('rush');}
 if(o.wn&&!o.ws&&U.some(u=>u.f===f&&u.st<2)){o.ws=1;ev('wheel',{f,n:o.wn});}}
// 實際打出來的跟算出來的差幾倍（自動購買用）
function real(){if(!C.dm)return;let h=0;for(const k in C.dm)if(CLS[k])h+=C.dm[k];const t=C.dm.t||0;if(C.rh!=null&&C.dps>0&&C.tpn>=2){const a=Math.max(.5,Math.min(300,(h-C.rh)/C.dps/(C.mor||1)));C.hx=(C.hx||5)*.96+a*.04;if(S.rushT<=0)S.hx=(S.hx||3)*.99+Math.min(a,(S.hx||3)*4)*.01;if(C.tdps>0&&C.nT>0){const b=Math.max(.2,Math.min(5,(t-C.rt)/C.tdps));C.tx=(C.tx||1)*.96+b*.04;}}C.rh=h;C.rt=t;}
// 連破：強很多的時候，一口氣衝上去
function burst(){if(S.door||!(C.tpn+C.ttn>0))return;const o=floor(S.f);if(o.wait)return;let h=0;for(const m of o.ms)if(!m.dead)h+=m.hp;if(!h)return;
 if(h<(C.dps*1.3+C.tdps)*.35*C.boss**(o.ms[0].b?1:0)&&C.on.length){C.skT=(C.skT||0)+DT;if(C.skT>.09){C.skT=0;C.skn=(C.skn||0)+1;const f=S.f;for(const m of[...o.ms])if(!m.dead)dmg(f,m,m.hp*1.1+1,50);if(S.f>f)for(const u of U)if(u.f>=f-3&&u.f<S.f){u.f++;if(u.st===2)u.st=0;}ev('burst',{n:C.skn,f});}}
 else if(C.skn){if(C.skn>=8)ev('burstend',{n:C.skn});C.skn=0;}}
function step(){C.rc=(C.rc||0)+DT;if(C.rc>1){C.rc=0;const ph=phase();if(S.top>=40&&(ph!==C.ph||S.wt!==C.pw)){if(C.ph!=null&&ph!==C.ph)ev('phase',{p:ph});C.ph=ph;C.pw=S.wt;}S.soulOn=0;for(const i of C.on)S.soulOn+=C.T[i].so;C.tr=(C.tr||0)*.7+(C.tc||0)*.3;C.tc=0;real();{const P=C.dps*(S.hx||3)*(C.mor||1)+(C.tdps||0),o=S.pw||P;S.pw=P>o*4?P:o*.85+P*.15;}recalc();for(const u of U){const h=u.c>=0?C.h[u.c]*(u.g?4:1):u.c===-1?C.tH:0;if(h){u.hp*=h/u.mx;u.mx=h;}}S.st.mxall=Math.max(S.st.mxall||0,C.all||0);S.st.mxshop=Math.max(S.st.mxshop||0,S.rooms.length);S.st.hero=Math.max(S.st.hero||0,S.lv.filter(l=>l>0).length);achCheck();}
 if(S.top>=40){S.wtT-=DT;if(S.wtT<=0)nextWt();if(S.wt==='storm'){C.sw=(C.sw||0)+DT;if(C.sw>4){C.sw=0;const t=alive();if(t.length){const m=t[Math.floor(rnd()*t.length)];ev('bolt',{f:S.f,m});dmg(S.f,m,C.dps*.9*C.boom,21);}}}}
 autoStep();T+=DT;S.time+=DT;S.stuck=(S.stuck||0)+DT;C.rage=S.stuck>30?Math.pow(1.009,Math.min(700,S.stuck-30)):1;const rush=S.rushT>0;if(rush){S.rushT-=DT;if(S.rushT<=0)ev('rushend');}else{S.rl=(S.rl||0)-DT;if(S.rl<0&&S.rush>0)S.rush=Math.max(0,S.rush-DT*.03);}
 C.gt=(C.gt||0)+DT;if(C.gt>=1){S.inc+=((C.gw||0)-S.inc)*(S.time<30?.2:.06);S.incT=(S.incT||0)+((C.gx||0)-(S.incT||0))*.08;C.gw=0;C.gx=0;C.gt=0;}
 for(const k in S.bf)if(S.bf[k]>0){S.bf[k]-=DT;if(S.bf[k]<=0){delete S.bf[k];}}
 if(S.king){S.king.t-=DT;if(S.king.t<=0){S.king=null;ev('king',{ok:0});}}
 if(!S.odd&&S.camp>0){S.oddT-=DT;if(S.oddT<=0){const p=ODD.filter(o=>o.k!==S.oddL&&(!o.ok||o.ok()));const o=p[Math.floor(rnd()*p.length)];S.odd=o.k;S.oddL=o.k;S.oddT=S.trait==='odd'?40:110+rnd()*50;ev('odd',{who:o.who});}}
 if(S.door&&S.tut>=99){S.doorT-=DT;if(S.doorT<=0)pickDoor(S.door[0]);}
 runCh();sendStep();burst();
 // 怪物
 // 只算有人、或畫面附近的樓層；其他樓層的怪站著不動，不花電
 const BY=C.by=new Map();for(const u of U){if(u.st>=2)continue;const a=BY.get(u.f);a?a.push(u):BY.set(u.f,[u]);}
 const bf=C.bf=base(),hot=[...BY.keys()].filter(f=>f>bf&&f<S.f-7);for(let f=Math.max(bf+1,S.f-7);f<=S.f;f++)hot.push(f);
 for(const f of hot){const o=floor(f);if(f<S.f&&!o.wait&&o.rt!=null&&T>o.rt&&o.ms.every(m=>m.dead)){const k=o.ms.every(m=>m.dt>.6||f<S.f-7);if(k)FL[f]=mkFloor(f,1);continue;}
  if(f===S.f)rule(f,o);
  for(const m of o.ms){if(m.hit>0)m.hit-=DT;if(m.sq>0)m.sq-=DT;if(m.kx)m.kx*=.84;if(m.z>0){m.z+=m.vz*DT;m.vz-=430*DT;if(m.z<=0){m.z=0;m.vz=0;}}if(m.pop>0)m.pop-=DT*3;if(m.dead){m.dt+=DT;continue;}if(m.cu>0)m.cu-=DT;if(m.vt>0)m.vt-=DT;if(m.sw>0)m.sw-=DT;if(m.fi>0)m.fi-=DT;if(m.bn>0){m.bn-=DT;m.bt=(m.bt||0)+DT;if(m.bt>.5){m.bt=0;dmg(f,m,m.bd*.5,m.bc);if(m.dead)continue;}if(m.bn<=0)m.bd=0;}if(m.fz>0){m.fz-=DT;continue;}if(f<S.f){ // 下面的怪也會打人，但比較輕：一路爬上來大概少兩成血
    m.cd-=DT;m.st=Math.max(0,m.st-DT);if(m.cd<=0){m.cd=.3;const a=BY.get(f);if(a)for(const u of a)if(!(u.fall>0)&&!(u.hd>0)&&Math.abs(u.x-m.x)<30){m.cd=1.1+rnd()*.4;m.st=.22;m.ld=u.x>m.x?1:-1;m.lx=Math.max(4,Math.min(20,Math.abs(u.x-m.x)-10));const d=Math.min(.1,G.lod/Math.max(4,S.f-bf))*u.mx*cf('at');if(u.hp>d*1.01)hurt(u,d);ev('mhit',{f,m,u});break;}}continue;}m.cd-=DT*(m.sw>0?.65:1);m.st=Math.max(0,m.st-DT);
   if(m.b){m.sl-=DT;if(m.sl<=0&&m.sl>-9){let any=0;for(const u of U)if(u.f===f&&u.st<2&&u.x>m.x-62)any=1;if(any){m.sl=-10;m.w=.9;ev('warn',{f,m});}else m.sl=.5;}
    if(m.w>0){m.w-=DT;if(m.w<=0){m.sl=m.b>1?4.5:6;m.st=.3;ev('slam',{f,m});const a=U.filter(u=>u.f===f&&u.st<2&&Math.abs(u.x-m.x)<58),pr=G.sl/Math.max(G.sl,a.length);for(const u of a){if(rnd()<pr)hurt(u,Math.max(m.a*(m.b>1?3:2.4),u.mx*.6),1);toss(u,u.x>m.x?1:-1,120+rnd()*60);}}continue;}}
   if(m.cd<=0){let b=null,bd=m.b?60:48,near=0;for(const u of U)if(u.f===f&&u.st<2&&!(u.fall>0)&&!(u.hd>0)){const d=Math.abs(u.x-m.x)-(u.c===0?18:0);if(d<G.cr){near++;if(d<bd){bd=d;b=u;}}}
    if(b){m.cd=(G.mcd+rnd()*.25)/C.slow;m.st=.22;m.ld=b.x>m.x?1:-1;m.lx=Math.max(4,Math.min(30,Math.abs(b.x-m.x)-12));const more=(near-1)/G.clv,pr=near>1?Math.min(1,more/(near-1)):0;if(pr>0)for(const u of U)if(u!==b&&u.f===f&&u.st<2&&!(u.fall>0)&&!(u.hd>0)&&Math.abs(u.x-m.x)<G.cr&&rnd()<pr){hurt(u,Math.max(m.a,u.mx*G.mind*cf('at')/cf('mh')*(m.b?1.5:1)));toss(u,u.x>m.x?1:-1,m.b?95:60);}
     hurt(b,Math.max(m.a,b.mx*G.mind*cf('at')/cf('mh')*(m.b?1.5:1)));toss(b,m.ld,m.b?95:60);ev('mhit',{f,m,u:b});if(is(f,'flip'))dmg(f,m,m.mx*(m.b?.012:.07),20);}else m.cd=.12;}}}
 // 勇者
 const sp=C.sp*(rush?1.5:1);let clean=0;
 const half=U.length>300;C.odd=(C.odd|0)^1;for(const u of U){let D=DT;if(half&&!u.fr&&u.c>=-1&&u.st!==3){if((u.id&1)===C.odd)continue;D=DT*2;}u.an+=D;if(u.hit>0)u.hit-=D;if(u.pop>0)u.pop-=D*3;if(u.st===3){clean=1;continue;}
  if(u.c<-1){u.t-=D;if(u.t<=0||u.hp<=0){u.t=0;clean=1;continue;}if(u.c===-5){if(u.sw>0)u.sw-=D;u.st=1;u.cd-=D;if(u.cd<=0){const q=floor(u.f).ms.find(q=>!q.dead&&Math.abs(q.x-u.x)<110);if(q){u.cd=.6;u.sw=.15;atkU(u,floor(u.f),q);}else u.cd=.2;}continue;}}
  if(u.fall>0){u.fall-=D;continue;}
  if(u.hd>0){u.hd-=D;if(u.sw>0)u.sw-=D;if(u.z>0){u.z+=u.vz*D;u.vz-=430*D;if(u.z<=0){u.z=0;u.vz=0;}}continue;} // 剛跳出來：在原地亮相一下
  if(u.bt>0)u.bt-=D;
  if(u.st===2){u.t-=D*(rush?1.5:1)*C.sp;if(u.t<=0){u.st=0;u.f++;u.x=2+rnd()*6;if(is(u.f,'ice')&&u.f===S.f)u.slide=1;if(u.c>=0&&C.T[u.c].tp&&u.f===S.f){let q=null;for(const m of floor(u.f).ms)if(!m.dead&&(!q||m.x>q.x))q=m;if(q){ev('tp',{u});u.x=q.x-10;}}}continue;}
  u.cd-=D*(rush?1.4:1);const c=u.c>=0?CLS[u.c]:{rng:14,sp:58,cd:u.c===-1?TCD:.8},tt=u.c>=0?C.T[u.c]:null,cds=u.c>=0?C.cds[u.c]:c.cd;
  if(u.f>S.f)u.f=S.f;const isT=u.f===S.f,act=u.f>C.bf,mel=c.rng<=34;let m=null;if(u.kv){u.x+=u.kv*D;u.kv*=.88;if(Math.abs(u.kv)<5)u.kv=0;u.x=Math.max(3,Math.min(RW-5,u.x));}if(u.z>0){u.z+=u.vz*D;u.vz-=430*D;if(u.z<=0){u.z=0;u.vz=0;}}if(u.sw>0)u.sw-=D;
  const run=D*Math.sqrt(C.sp)*(rush?1.3:1)*(140+c.sp*1.5)*(tt?tt.sp:1);
  if(!isT&&u.c>=-1){ // 還沒到最上面：一路衝，順手砍過去
   u.fc=1;if(act&&u.cd<=0)for(const q of floor(u.f).ms)if(!q.dead&&q.x>u.x-4&&q.x-u.x<(mel?20:60)){u.cd=.35;u.sw=.2;atkU(u,floor(u.f),q);break;}
   if(u.x<RW-8)u.x+=run;else{u.st=2;u.t=.26;}continue;}
  if(act){if(u.tm&&!u.tm.dead&&u.tm.ff===u.f)m=u.tm;else{const a=floor(u.f).ms.filter(q=>!q.dead);if(a.length){if(u.c===-1){m=a[0];for(const q of a)if(Math.abs(q.x-u.x)<Math.abs(m.x-u.x))m=q;}else{u.h=((u.h==null?u.ln:u.h)*7.13+.371)%1;m=a[Math.floor(u.h*a.length)];}u.tm=m;m.ff=u.f;}}}
  const w=m&&m.b?20:0,hx=u.hx==null?u.ln:u.hx,rg=!u.fr&&u.c>=-1?16+hx*Math.min(75,20+C.tpn)+w:mel?c.rng*.6+8+hx*40+(tt?tt.rg:0)+w:(c.rng+(tt?tt.rg:0))*(.7+hx*.55)+w,v=Math.max(run*.8,sp*D*c.sp);
  if(m){const s0=mel&&u.sd&&m.x<RW-22?1:-1,ds=Math.abs(m.x-u.x),fc=m.x>=u.x?1:-1,near=ds<=rg;u.fc=fc;
   if(near&&u.cd<=0&&!(u.z>2)){u.st=1;u.cd=cds*(.9+rnd()*.2);u.sw=.22;atkU(u,floor(u.f),m);const r=Math.min(1,cds/.65);if(mel){u.kv=-fc*(46+rnd()*22)*r;u.vz=85*r;u.z=.1;}else{u.kv=-fc*16;u.vz=36;u.z=.1;}}
   else if(u.z>0||u.kv)u.st=1;
   else if(mel&&ds<rg+34&&u.cd>.17){u.st=1;const d=m.x+s0*(rg+13)-u.x;if(Math.abs(d)>3)u.x+=Math.sign(d)*Math.min(Math.abs(d),v*.5);}
   else if(near){u.st=1;if(!mel&&ds<rg*.45&&u.x>12)u.x-=fc*v*.3;}
   else{u.st=0;const tx=m.x+(mel?s0*rg*.85:-rg*(.62+.33*((u.ln*5.3)%1))),d=tx-u.x;u.x+=Math.sign(d)*Math.min(Math.abs(d),v*(mel&&ds<rg+36&&u.cd<=.17?1.3:1));}
   u.x=Math.max(-24,Math.min(RW-5,u.x));}
  else{const lim=u.fr?RW-30-u.ln*70:RW-12-(u.hx||0)*Math.min(RW-30,40+C.tpn);if(u.x<lim-2){u.fc=1;u.st=0;u.x+=run*(isT?1:.6);}else if(!isT&&u.x>lim+4){u.fc=-1;u.st=0;u.x-=run*.4;}else{u.st=1;u.fc=1;}}}
 if(clean)U=U.filter(u=>u.c>=-1?u.st!==3:(u.t>0&&u.hp>0));
 // 房間與寶物
 const target=alive;const nMgr=k=>S.rooms.some((r,i)=>r===k&&mgrOf(i));C.kk=(C.kk||0)+DT;if(C.kk>8){C.kk=0;if(C.u.kit){for(const u of U)if(u.st<2&&u.c>=0)heal(u,.3);trig('kit');}}C.mm=(C.mm||0)+DT;if(C.mm>3){C.mm=0;trig('mag');}
 if(C.u.can){C.ct=(C.ct||0)+DT;if(C.ct>4){C.ct=0;trig('can');const t=target();if(t.length){const n=Math.min(3,Math.floor(C.u.can));for(let i=0;i<n;i++){const m=t[i%t.length];ev('cannon',{f:S.f,m,i});dmg(S.f,m,C.dps*.15*(1+.25*C.u.can)/n,7);}}}}
 if(C.u.mag){const t=target();if(t.length&&((C.mt=(C.mt||0)+DT)>.5)){C.mt=0;dmg(S.f,t[0],C.dps*.04*C.u.mag*.5,7);ev('beam',{f:S.f,m:t[0]});}}
 if(R_('li')){C.lt=(C.lt||0)+DT;if(C.lt>5){C.lt=0;const t=target();if(t.length){const m=t[Math.floor(rnd()*t.length)];ev('bolt',{f:S.f,m});dmg(S.f,m,(C.dps*.6+5*S.fame)*R_('li')*C.boom,21);}}}
 if(R_('dr')){C.dt=(C.dt||0)+DT;if(C.dt>1.6){C.dt=0;const t=target();if(t.length){ev('fire',{f:S.f,m:t[0]});for(const m of t.slice(0,3))dmg(S.f,m,(C.dps*.12+3*S.fame)*R_('dr')*C.fire,21);}}}
 if(R_('ca')){C.kt=(C.kt||0)+DT;if(C.kt>10){C.kt=0;const g=Math.max(5,S.inc*1.5*R_('ca'));gain(g);ev('cat',{g});}}
}
const nowTal=l=>TLV.indexOf(l);
function buyGear(i,g){const l=S.gear[i][g],c=gCost(l);if(S.iron<c||!S.lv[i])return 0;S.iron-=c;S.gear[i][g]++;const a=gq(l),b=gq(l+1);changed();return b>a?2:1;}
function buyUp(k){const u=UPK[k],l=upL(k),m=u.m||1;if(l>=m)return 0;const c=u.c(l);if(S.med<c)return 0;S.med-=c;S.up[k]=l+1;delete S.off[k];changed();return 1;}
const shopCost=i=>Math.ceil(G.room0*Math.pow(G.roomg,i)*Math.pow(1.12,Math.max(0,i-12))*4*Math.pow(3.2,S.slv[i]||0));
function buyShop(i){const c=shopCost(i);if(S.gold<c||(S.slv[i]||0)>=10)return 0;S.gold-=c;S.slv[i]=(S.slv[i]||0)+1;changed();return 1;}
function buyLv(i){const c=lvCost(i);if(S.gold<c)return 0;S.gold-=c;const a=evoS(S.lv[i]);S.lv[i]++;if(S.lv[i]===1)S.n[i]=N0;changed();const r={evo:evoS(S.lv[i])>a,first:S.lv[i]===1,tal:nowTal(S.lv[i])};ev('lv',{i,r});return r;}
function buyTl(){const c=tlCost();if(S.gold<c)return 0;S.gold-=c;S.tl++;return 1;}
function buyTn(){const c=tnCost();if(S.gold<c)return 0;S.gold-=c;S.tn++;recalc();return 1;}
// 一次買幾級：k=0→1 級、1→10 級、2→100 級、3→買到沒錢
const BM=[1,10,100,1e4];
function many(cost,n){let c=0,k=0;while(k<n){const q=cost(k);if(n===1e4&&c+q>S.gold)break;c+=q;k++;if(k>3000)break;}return[c,k];}
const lvMany=i=>S.lv[i]?many(k=>lvCost(i,S.lv[i]+k),BM[S.bm||0]):[lvCost(i),1];
const tlMany=()=>many(k=>tlCost(S.tl+k),BM[S.bm||0]);
// 自動買：哪個最划算買哪個（-1 見習勇者升級、-2 加人數、null 沒得買）
function autoBuy(){let b=null,v=0;const add=(k,q)=>{if(q>v){v=q;b=k;}};for(let i=0;i<NH;i++){const c=lvCost(i),l=S.lv[i];if(S.gold<c||(!l&&i!==nextHire()))continue;add(i,BD[i]*(l?gl(l+1)-gl(l):gl(1)*3)*C.mi[i]*(C.hx||5)/c);}
 const rt=(.6*Math.max(S.time<120?3:0,C.tr||0)+2.8*C.nT/C.tN+.1)*(C.tx||1),c=tlCost();if(S.gold>=c)add(-1,(tDm(S.tl+1)-tDm(S.tl))*C.tm*C.tp*rt/c);if(S.gold>=tnCost())add(-2,tDm(S.tl)*C.tm*.4*rt/tnCost());return b;}
function autoBuyStep(n){let k=0;for(let z=0;z<n;z++){const b=autoBuy();if(b===null)break;const c=b===-1?tlCost():b===-2?tnCost():lvCost(b),nh=nextHire();
  if(nh>=0&&nh!==b&&S.gold-c<lvCost(nh)&&lvCost(nh)<S.gold+S.inc*30)break;if(canBuild()&&!(b>=0&&!S.lv[b])&&S.gold-c<roomCost()&&roomCost()<S.gold+S.inc*30)break;
  k++;if(b===-1){buyTl();C.tA=tDm(S.tl)*C.tm;}else if(b===-2)buyTn();else{const f=!S.lv[b],o=S.lv[b];S.gold-=c;S.lv[b]++;if(f)S.n[b]=N0;if(f||evoS(o)!==evoS(o+1)||nowTal(o+1)>=0){recalc();ev('auto',{i:b,r:{first:f,evo:evoS(o)!==evoS(o+1),tal:nowTal(o+1)}});}}}
 for(let i=0;i<NH;i++)for(let z=0;z<10&&S.lv[i]&&lvCost(i)<S.gold*.004;z++){S.gold-=lvCost(i);const o=S.lv[i]++;k++;if(evoS(o)!==evoS(o+1)||nowTal(o+1)>=0)ev('auto',{i,r:{evo:evoS(o)!==evoS(o+1),tal:nowTal(o+1)}});}
 if(k)changed();return k;}
function autoStep(){C.au=(C.au||0)+DT;if(C.au<.5)return;C.au=0;const tut=S.tut>=99;
 if(has('aLv'))autoBuyStep(25);
 if(!tut)return;
 if(has('aBox')&&S.chest.length){const k=openChest(Object.keys(S.rel).length?null:'gi');ev('box',{k});}
 if(has('aOdd')&&S.odd&&(C.ot=(C.ot||0)+.5)>3){C.ot=0;const o=ODD.find(q=>q.k===S.odd);S.odd=null;if(o){o.q();const a=o.a(),b=o.b(),x=rnd()<.5?a:b;stat('odd');ev('oddr',{t:x[2]()});}}
 if(has('aDoor')&&S.door&&S.doorT<38){const hv=new Set(S.staff.map(m=>m.k));pickDoor(S.door.find(k=>REG[k.split('+')[0]].ms.some(m=>!hv.has(m)))||S.door[Math.floor(rnd()*S.door.length)]);}
 if(has('aBuild')&&canBuild()){if(S.offer){const w=wants();pickRoom(S.offer.find(k=>w.includes(k))||S.offer.find(k=>chainOf(k)>1)||S.offer[0]);}else if(S.gold>=roomCost()&&!S.busy){buyRoom();const w=wants();pickRoom(S.offer.find(k=>w.includes(k))||S.offer[Math.floor(rnd()*3)]);}else{for(let i=0;i<S.rooms.length;i++)if((S.slv[i]||0)<10&&shopCost(i)<S.gold*.2){buyShop(i);break;}}}
 if(has('aSeat')){const k=S.staff.length+'/'+S.rooms.length+'/'+S.staff.reduce((a,m)=>a+m.s,0);if(k!==C.sk&&S.staff.length&&S.rooms.length&&T-(C.st||-99)>8){C.sk=k;C.st=T;const n=autoSeat();if(n)ev('found',{n});}}
 if(has('aMerge')&&(C.mg=(C.mg||0)+.5)>4){C.mg=0;const n=spareMerge();if(n)recalc();}
 if(has('aGear'))for(let z=0;z<3;z++){let b=null,bc=1e99;for(let i=0;i<NH;i++)if(S.lv[i]>0)for(let g=0;g<3;g++){const c=gCost(S.gear[i][g])*(g===2?1.6:g===1?1.3:1)/Math.pow(1.35,i);if(c<bc){bc=c;b=[i,g];}}if(!b||!buyGear(b[0],b[1]))break;}
 if(upL('aTap')&&!S.off.aTap){C.tq=(C.tq||0)+upL('aTap')*.5;const tp=S.taps;while(C.tq>=1){C.tq--;tapAt(S.f,null);}S.taps=tp;}}
function canBuild(){return S.camp>0&&S.rooms.length<45&&S.rooms.length+sealN()+1<=S.f-6;}
function wants(){const h=new Set(S.rooms);const w=[];for(const m of S.staff)if(!h.has(SPC[m.k].out)&&!w.includes(SPC[m.k].out))w.push(SPC[m.k].out);return w;}
function mkOffer(){const last=S.rooms[S.rooms.length-1],out=[];if(S.rooms.length===0)return S.offer=['smith','bell','tav'];
 const w=wants();if(w.length)out.push(w[Math.floor(rnd()*w.length)]);if(rnd()<.3&&!out.includes(last))out.push(last);const pool=[];for(const k of RK)for(let i=0;i<(S.rooms.includes(k)?1:3);i++)pool.push(k);
 while(out.length<3){const k=pool[Math.floor(rnd()*pool.length)];if(!out.includes(k))out.push(k);}
 for(let i=2;i>0;i--){const j=Math.floor(rnd()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return S.offer=out;}
function buyRoom(){const c=roomCost();if(S.gold<c||!canBuild()||S.offer)return 0;S.gold-=c;return mkOffer();}
function pickRoom(k){S.rooms.push(k);S.mgr[S.rooms.length-1]=0;S.slv[S.rooms.length-1]=0;S.offer=null;changed(k==='train');ev('room',{k,i:S.rooms.length});}
function relRoll(){const ks=Object.keys(REL);const w=ks.map(k=>S.rel[k]?(S.rel[k]>=5?.05:.6):1);let r=rnd()*w.reduce((a,b)=>a+b);for(let i=0;i<ks.length;i++){r-=w[i];if(r<=0)return ks[i];}return ks[0];}
function openChest(first){S.chest.shift();const k=first||relRoll();S.rel[k]=(S.rel[k]||0)+1;changed();ev('rel',{k});return k;}
const REBF=500,rebSoul=f=>f<REBF?0:Math.floor(20*Math.pow(f/REBF,2)); // 分數：20 ×(層數/500)²
const fameOf=n=>Math.pow(1+n/8,3),rebMin=()=>REBF;
function rebTraits(){return['none',...Object.keys(TRAIT).slice(1).sort(()=>rnd()-.5).slice(0,3)];}
function rebirth(tr){const f=S.f;if(f<REBF)return 0;S.own.push({theme:S.theme,H:f});if(S.own.length>12)S.own.shift();const g=rebSoul(f);S.souls+=g;medGain(g);S.fame=fameOf(S.souls);S.tier++;S.theme=(S.theme+1)%6;S.trait=tr||'none';const k=upL('lift');S.lv=Array(NH).fill(0);S.lv[0]=Math.max(1,upL('keep')*8);S.n=S.lv.map(l=>l>0?N0:0);S.tl=Math.max(1,upL('keep')*8);S.tn=0;S.gold=30*S.fame*Math.pow(3.3,k);S.rooms=[];S.mgr=[];S.slv=[];S.soul=0;S.f=S.best=1+BL*k;S.camp=BL*k;S.seal=0;S.b0=BL*k;const pl=Object.keys(REG).filter(k=>REG[k].q<=1);S.reg=[];for(let i=0;i<=k;i++)S.reg[i]=i<k?DEFR[i%12]:pl[Math.floor(rnd()*pl.length)];S.door=null;S.odd=null;S.oddT=60;S.king=null;S.bf={};S.pity=0;S.stuck=0;S.pw=0;S.hx=3;S.offer=null;S.inc=0;S.incT=0;S.rush=0;S.rushT=0;CHN=[];S.chest=S.chest.map(()=>0);FL={};U=[];C={};changed(true);return g;}
function load(st){if(st&&st.z===1){st.z=2;st.b0=st.tier>0?Math.min(st.camp||0,BL*((st.up||{}).lift||0)):0;st.bk=1;}if(st&&!st.z){st.z=2;st.bk=1;for(const k of['f','best','top'])st[k]=Math.floor(((st[k]||1)-1)*Z)+1;st.camp=Math.round((st.camp||0)*Z);if(st.camp>=50){st.camp-=BL;st.f=st.camp+BL-4;st.door=null;st.reg=(st.reg||[]).slice(0,st.camp/BL+1);}st.n=null;st.hx=3;st.pw=0;st.stuck=0;}if(st&&st.bk){delete st.bk;st.n=null;st.stuck=0;if(st.camp>=50){st.camp-=BL;st.f=st.camp+BL-4;st.door=null;st.reg=(st.reg||[]).slice(0,st.camp/BL+1);}}S=Object.assign(newState(),st||{});S.fame=fameOf(S.souls);S.bf=S.bf||{};while(S.slv.length<S.rooms.length)S.slv.push(0);while(S.mgr.length<S.rooms.length)S.mgr.push(0);for(let i=0;i*BL<S.f-(S.door?1:0);i++)if(!S.reg[i]&&!(S.door&&i*BL>=S.camp))S.reg[i]=DEFR[(i+S.tier)%12];CHN=[];FL={};U=[];C={};if(!S.n||S.n.length!==NH)S.n=S.lv.map(l=>l>0?N0:0);recalc();}
function offline(sec){sec=Math.min(sec,8*3600);const g=S.inc*sec*.5*(1+.5*R_('ca'))*(1+.4*upL('off'));if(g>0)gain(g);C.gx=0;return g;}
const fmt=n=>{if(n<1e4)return''+Math.floor(n);const u=['萬','億','兆','京','垓','秭','穰','溝','澗','正','載'];let i=-1;while(n>=1e4&&i<u.length-1){n/=1e4;i++;}if(n>=1e4)return n.toExponential(1).replace('e+','e')+u[i];return(n<10?n.toFixed(2):n<100?n.toFixed(1):Math.floor(n))+u[i];};

let boxR=0;function twoBox(i){const real=rnd()<.5?0:1;if(i===real){S.chest.push(0);return'是真的寶箱！記得打開。';}hire('mimic');return'牠咬了你一口，然後說牠想來上班。';}
