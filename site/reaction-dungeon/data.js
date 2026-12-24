/* 萬物反應地牢：材質、反應、道具、怪物的資料表。加內容只要在這裡加一行。 */
(function (root) {
'use strict';
const M = [{ key: '', name: '空', ph: '-', col: [0, 0, 0] }], ID = {};
function mat(key, name, ph, col, o) {
  ID[key] = M.length;
  M.push(Object.assign({ key, name, ph, col, id: M.length }, o || {}));
}
/* ph：s 固體 l 液體 p 地面粉末 g 氣體
   flam 著火溫度 burn 燃燒時間 heat 火溫 res 燒完變成 boom 爆炸係數 cond 導電
   boil/frz/melt [溫度, 變成] dmg 傷害 tag 傷害種類 slip 滑 stick 黏 glow 發光 hard 硬度 temp 自身溫度 */
// ---- 固體 ----
mat('wall', '地牢牆', 's', [74, 68, 92], { hard: 9999 });
mat('stone', '石塊', 's', [112, 106, 122], { hard: 90 });
mat('wood', '木箱', 's', [150, 98, 52], { hard: 26, flam: 200, burn: 110, heat: 430, res: 'ash' });
mat('ice', '冰塊', 's', [150, 214, 240], { hard: 16, melt: [15, 'water'], temp: -25 });
mat('glass', '玻璃', 's', [176, 226, 220], { hard: 8, melt: [800, 'mglass'] });
mat('metal', '鐵塊', 's', [138, 148, 164], { hard: 120, cond: 1, melt: [950, 'molten'] });
mat('crystal', '共鳴水晶', 's', [206, 130, 255], { hard: 30, cond: 1, glow: 60 });
mat('vine', '藤蔓', 's', [62, 140, 58], { hard: 12, flam: 150, burn: 45, heat: 400, res: 'ash' });
mat('tnt', '火藥桶', 's', [196, 58, 48], { hard: 10, flam: 110, boom: 1.7 });
mat('oilb', '油桶', 's', [92, 74, 44], { hard: 12, flam: 260, burn: 30, heat: 500, leak: 'oil' });
mat('tank', '瓦斯槽', 's', [70, 150, 110], { hard: 12, flam: 240, boom: 1.1, leak: 'methane' });
mat('shroom', '大蘑菇', 's', [200, 96, 120], { hard: 10, flam: 170, burn: 40, heat: 380, leak: 'spore' });
mat('concrete', '混凝土', 's', [150, 150, 142], { hard: 70 });
mat('bone', '骨堆', 's', [220, 212, 188], { hard: 18 });
mat('candy', '硬糖', 's', [255, 140, 176], { hard: 14, melt: [110, 'syrup'] });
mat('gold', '金塊', 's', [246, 200, 70], { hard: 60, cond: 1, glow: 20 });
mat('wax', '蠟塊', 's', [236, 222, 176], { hard: 12, melt: [70, 'oil'] });
mat('web', '蛛網', 's', [214, 214, 226], { hard: 4, flam: 90, burn: 12, heat: 380 });
// ---- 液體 ----
mat('water', '水', 'l', [58, 128, 224], { cond: 1, boil: [100, 'steam'], frz: [-4, 'icef'], wet: 1 });
mat('brine', '鹽水', 'l', [90, 164, 214], { cond: 1, boil: [115, 'steam'], frz: [-40, 'icef'], wet: 1 });
mat('oil', '油', 'l', [78, 58, 34], { flam: 120, burn: 38, heat: 460, slip: 1 });
mat('blood', '血', 'l', [160, 24, 36], { cond: 1, boil: [105, 'smoke'], wet: 1 });
mat('acid', '強酸', 'l', [168, 232, 40], { cond: 1, boil: [140, 'acidfog'], dmg: 5, tag: 'acid', glow: 30 });
mat('lava', '岩漿', 'l', [255, 104, 24], { temp: 850, hot: 1, dmg: 8, tag: 'fire', glow: 220, visc: .8, cool: 'obs' });
mat('goo', '史萊姆黏液', 'l', [110, 214, 96], { stick: 1, visc: .7, boil: [160, 'stink'], cond: 1 });
mat('booze', '烈酒', 'l', [226, 178, 98], { flam: 70, burn: 16, heat: 420, st: 'laugh' });
mat('mercury', '水銀', 'l', [196, 204, 216], { cond: 1, dmg: 1, tag: 'poison', boil: [320, 'toxic'] });
mat('honey', '蜂蜜', 'l', [240, 168, 36], { stick: 1, visc: .85, heal: .6, boil: [180, 'smoke'] });
mat('cryo', '極寒液', 'l', [170, 240, 255], { temp: -140, cold: 1, boil: [-20, 'frost'], glow: 40 });
mat('poison', '毒液', 'l', [148, 60, 196], { dmg: 3, tag: 'poison', boil: [100, 'toxic'] });
mat('holy', '聖水', 'l', [250, 240, 170], { dmg: 4, tag: 'holy', heal: .5, cond: 1, glow: 90, boil: [110, 'holyfog'] });
mat('milk', '牛奶', 'l', [244, 240, 228], { boil: [110, 'steam'], wet: 1, frz: [-4, 'icecream'] });
mat('ink', '墨汁', 'l', [34, 30, 62], { st: 'blind', boil: [110, 'smoke'], wet: 1 });
mat('coffee', '濃縮咖啡', 'l', [104, 62, 36], { st: 'haste', boil: [110, 'steam'], wet: 1 });
mat('glue', '強力膠', 'l', [232, 230, 200], { stick: 2, visc: .85, flam: 170, burn: 40, heat: 420 });
mat('mutagen', '突變原液', 'l', [255, 60, 190], { st: 'mutate', dmg: 1, tag: 'poison', glow: 110, boil: [130, 'rainbow'] });
mat('molten', '鐵水', 'l', [255, 170, 60], { temp: 1000, hot: 1, dmg: 10, tag: 'fire', glow: 240, visc: .6, cool: 'metal', cond: 1 });
mat('mglass', '玻璃漿', 'l', [255, 150, 110], { temp: 780, hot: 1, dmg: 7, tag: 'fire', glow: 180, visc: .8, cool: 'glass' });
mat('syrup', '糖漿', 'l', [214, 96, 130], { stick: 1, visc: .8, flam: 260, burn: 30, heat: 420, res: 'caramel' });
mat('cola', '可樂', 'l', [86, 36, 26], { boil: [100, 'co2'], wet: 1, cond: 1 });
mat('cement', '水泥漿', 'l', [130, 130, 126], { stick: 1, visc: .6, set: 'concrete' });
mat('fire', '火焰精華', 'l', [255, 140, 30], { flam: -999, burn: 26, heat: 520, glow: 200 });
mat('thunder', '雷液', 'l', [250, 236, 80], { cond: 1, live: 1, glow: 150, boil: [200, 'storm'] });
mat('antim', '反物質', 'l', [230, 60, 255], { anti: 1, glow: 200, visc: .9 });
mat('growth', '生長劑', 'l', [120, 230, 90], { boil: [120, 'spore'], heal: .3, wet: 1 });
mat('soap', '肥皂水', 'l', [190, 220, 255], { slip: 1, cond: 1, boil: [100, 'bubble'], wet: 1 });
mat('vinegar', '醋', 'l', [232, 214, 140], { cond: 1, boil: [100, 'acidfog'], wet: 1 });
mat('chili', '辣油', 'l', [220, 50, 20], { dmg: 2, tag: 'fire', flam: 100, burn: 34, heat: 480, slip: 1 });
mat('heal', '治療藥水', 'l', [255, 90, 120], { heal: 2.2, glow: 60, boil: [100, 'healfog'] });
mat('void', '虛空液', 'l', [28, 10, 52], { eat: 1, dmg: 7, tag: 'void', glow: 20, visc: .92 });
mat('soup', '濃湯', 'l', [226, 150, 70], { heal: .5, wet: 1, boil: [105, 'steam'], visc: .4 });
mat('resin', '樹脂', 'l', [206, 130, 30], { stick: 1, visc: .8, flam: 140, burn: 55, heat: 470, set: 'wax' });
// ---- 地面粉末 ----
mat('powder', '火藥', 'p', [66, 62, 70], { flam: 110, boom: .9 });
mat('salt', '鹽', 'p', [238, 238, 244], {});
mat('sugar', '砂糖', 'p', [250, 244, 236], { flam: 220, burn: 18, heat: 420, res: 'caramel', melt: [150, 'syrup'] });
mat('ash', '灰燼', 'p', [92, 86, 90], {});
mat('sand', '沙', 'p', [214, 184, 118], { melt: [700, 'mglass'] });
mat('flour', '麵粉', 'p', [246, 236, 214], { flam: 260, burn: 10, heat: 400, puff: 'dust' });
mat('snow', '雪', 'p', [236, 246, 255], { melt: [4, 'water'], temp: -18 });
mat('sulfur', '硫磺', 'p', [232, 212, 60], { flam: 140, burn: 26, heat: 420, smoke: 'toxic' });
mat('sodium', '狂暴鈉', 'p', [206, 210, 222], { cond: 1, flam: 320, burn: 20, heat: 700 });
mat('iron', '鐵粉', 'p', [120, 120, 134], { cond: 1, flam: 420, burn: 14, heat: 600, res: 'rust' });
mat('thermite', '鋁熱劑', 'p', [150, 92, 70], { flam: 300, burn: 60, heat: 1300, res: 'molten' });
mat('soda', '小蘇打', 'p', [232, 240, 250], {});
mat('mint', '薄荷糖', 'p', [200, 250, 226], {});
mat('seed', '種子', 'p', [150, 120, 60], { flam: 200, burn: 14, heat: 380 });
mat('rust', '鐵鏽', 'p', [168, 84, 44], { cond: 0 });
mat('coal', '煤渣', 'p', [44, 42, 50], { flam: 240, burn: 160, heat: 620, res: 'ash' });
mat('shard', '碎玻璃', 'p', [190, 236, 232], { dmg: 3, tag: 'hit', melt: [800, 'mglass'] });
mat('phos', '白磷光粉', 'p', [250, 250, 190], { flam: 36, burn: 34, heat: 520, glow: 90 });
mat('pepper', '胡椒粉', 'p', [120, 96, 74], { flam: 240, burn: 8, heat: 380, puff: 'pepperg' });
mat('icef', '冰面', 'p', [176, 224, 246], { slip: 2, melt: [6, 'water'], temp: -8 });
mat('grass', '草地', 'p', [84, 150, 62], { flam: 140, burn: 20, heat: 390, res: 'ash' });
mat('star', '星塵', 'p', [190, 170, 255], { glow: 120, dmg: 2, tag: 'holy' });
mat('confetti', '彩帶', 'p', [255, 120, 160], { flam: 120, burn: 10, heat: 360, party: 1 });
mat('caramel', '焦糖', 'p', [190, 104, 30], { stick: 1 });
mat('obs', '黑曜地', 'p', [48, 38, 66], {});
mat('icecream', '冰淇淋', 'p', [255, 222, 226], { melt: [12, 'milk'], temp: -12, heal: 1.2 });
mat('moss', '螢光苔', 'p', [70, 210, 160], { glow: 80, flam: 180, burn: 12, heat: 360, heal: .15 });
mat('foam', '泡沫', 'p', [232, 240, 250], { slow: 1, douse: 1, fade: .01 });
mat('magnet', '磁粉', 'p', [90, 80, 120], { cond: 1, pull: 1 });
// ---- 氣體 ----
mat('steam', '蒸氣', 'g', [214, 224, 236], { decay: .5, cond: .3, cool: 'water' });
mat('smoke', '濃煙', 'g', [70, 66, 76], { decay: .7, st: 'blind' });
mat('toxic', '毒氣', 'g', [150, 214, 60], { flam: 200, boom: .55, dmg: 3, tag: 'poison', decay: .12 });
mat('methane', '沼氣', 'g', [124, 180, 120], { flam: 130, boom: .9, decay: .08 });
mat('hydrogen', '氫氣', 'g', [200, 210, 255], { flam: 110, boom: 1.25, decay: .2 });
mat('oxygen', '氧氣', 'g', [150, 210, 255], { decay: .15 });
mat('co2', '二氧化碳', 'g', [180, 186, 196], { douse: 1, decay: .2 });
mat('laugh', '笑氣', 'g', [255, 170, 220], { st: 'laugh', decay: .14 });
mat('sleep', '催眠霧', 'g', [120, 120, 230], { st: 'sleep', decay: .2 });
mat('acidfog', '酸霧', 'g', [200, 230, 80], { dmg: 3, tag: 'acid', decay: .25 });
mat('dust', '麵粉塵', 'g', [240, 226, 196], { flam: 150, boom: 1.15, decay: .3 });
mat('spore', '孢子雲', 'g', [226, 150, 180], { flam: 150, boom: .35, dmg: 2, tag: 'poison', decay: .16 });
mat('frost', '寒霧', 'g', [196, 240, 255], { cold: 1, temp: -60, decay: .4 });
mat('storm', '雷雲', 'g', [104, 104, 160], { cond: 1, live: 1, decay: .25, glow: 40 });
mat('stink', '惡臭', 'g', [150, 140, 50], { st: 'fear', flam: 180, boom: .3, decay: .12 });
mat('pepperg', '胡椒霧', 'g', [140, 110, 90], { st: 'sneeze', decay: .3, flam: 200, boom: .5 });
mat('holyfog', '聖霧', 'g', [255, 246, 190], { dmg: 3, tag: 'holy', heal: .4, decay: .25, glow: 60 });
mat('healfog', '治療霧', 'g', [255, 150, 170], { heal: 1.4, decay: .35 });
mat('rainbow', '彩虹氣', 'g', [255, 120, 230], { st: 'mutate', decay: .3, glow: 60 });
mat('bubble', '泡泡', 'g', [210, 236, 255], { st: 'float', decay: .3 });

/* 反應：[甲, 乙, 名稱, 結果, 說明]。結果：a/b 變成什麼（0 消失，不寫就不變）
   g 產生氣體 h 加熱 boom 爆炸半徑 zap 放電 p 機率 */
const RX = [
['water','lava','急速冷卻',{a:'steam',b:'obs',p:.5},'水把岩漿凍成黑曜地，噴出大量蒸氣'],
['water','sodium','水上狂歡',{a:0,b:0,g:'hydrogen',h:320,boom:4,p:.4},'狂暴鈉碰到水就炸，還會放出氫氣'],
['water','salt','調味',{a:'brine',b:0,p:.3},'鹽溶進水裡，變成更難結冰的鹽水'],
['water','sugar','糖水',{a:'syrup',b:0,p:.15},'糖溶成黏答答的糖漿'],
['water','flour','揉麵團',{a:0,b:'glue',p:.2},'麵粉加水等於膠水'],
['water','seed','發芽',{a:0,b:'vine',p:.12},'種子喝到水，長成一整片藤蔓'],
['water','iron','生鏽',{b:'rust',p:.02},'鐵粉泡水生鏽'],
['water','cryo','瞬間結凍',{a:'icef',b:'frost',p:.6},'整灘水一秒變溜冰場'],
['water','mutagen','稀釋突變',{a:'goo',b:'goo',p:.15},'突變原液稀釋後變成史萊姆黏液'],
['water','molten','淬火',{a:'steam',b:'metal',p:.5},'鐵水遇水凝固成鐵塊'],
['water','thunder','帶電水窪',{zap:1,p:.08},'雷液把整灘水變成電網'],
['water','caramel','焦糖湯',{a:'syrup',b:0,p:.1},'焦糖重新化開'],
['water','moss','苔蘚蔓延',{a:'moss',p:.02},'螢光苔喝水擴張'],
['water','grass','青草蔓延',{a:'grass',p:.012},'草地喝水擴張'],
['brine','ice','撒鹽融冰',{b:'brine',p:.3},'鹽水把冰融掉'],
['salt','ice','融冰鹽',{a:0,b:'brine',p:.3},'鹽讓冰塊直接化開'],
['salt','icef','路面除冰',{a:0,b:'brine',p:.3},'鹽讓冰面化開'],
['salt','goo','醃史萊姆',{a:0,b:'water',p:.3},'黏液脫水，只剩一灘水'],
['oil','soap','去油污',{a:'foam',b:'foam',p:.35},'肥皂水把油變成滅火泡沫'],
['chili','soap','辣味泡泡',{a:'foam',b:'pepperg',p:.3},'洗辣油會嗆到'],
['oil','antim','油光湮滅',{a:0,b:0,boom:6,p:.6},'反物質遇到什麼都炸'],
['chili','milk','解辣',{a:0,b:'soup',p:.4},'牛奶解辣，還煮成一鍋湯'],
['chili','lava','地獄火鍋',{a:0,g:'pepperg',h:300,boom:4,p:.3},'辣油下岩漿'],
['acid','metal','酸蝕金屬',{a:0,b:'rust',g:'hydrogen',p:.08},'酸咬金屬會冒出易燃的氫氣'],
['acid','iron','酸蝕鐵粉',{a:0,b:0,g:'hydrogen',p:.25},'鐵粉溶解，冒出一大團氫氣'],
['acid','soda','中和噴發',{a:'foam',b:0,g:'co2',p:.6},'酸鹼中和，滿地泡沫'],
['acid','bone','化骨',{a:0,b:'milk',p:.1},'骨頭化成一灘白色液體'],
['acid','goo','酸味果凍',{b:'acid',p:.12},'黏液被酸同化'],
['acid','glass','玻璃免疫',{p:0},'酸拿玻璃沒辦法'],
['acid','water','稀釋',{a:'vinegar',b:'vinegar',p:.04},'強酸加水變成醋'],
['acid','honey','酸蜜',{a:0,b:'poison',p:.12},'蜂蜜壞掉變毒液'],
['acid','milk','結塊',{a:0,b:'caramel',p:.2},'牛奶凝固成黏塊'],
['vinegar','soda','火山實驗',{a:'foam',b:0,g:'co2',boom:3,p:.6},'小學科展經典，威力放大版'],
['vinegar','milk','起司',{a:0,b:'caramel',p:.2},'醋讓牛奶結塊'],
['vinegar','rust','除鏽',{b:'iron',p:.15},'鐵鏽還原成鐵粉'],
['cola','mint','可樂噴泉',{a:'foam',b:0,g:'co2',boom:5,p:.7},'可樂加薄荷糖，人人都會的大爆噴'],
['cola','salt','鹽可樂',{a:'foam',b:0,g:'co2',p:.3},'鹽也會讓可樂起泡'],
['cola','milk','詭異飲料',{a:'goo',b:'goo',p:.15},'分層、結塊，不要喝'],
['cola','bone','軟骨可樂',{b:0,p:.04},'骨頭被可樂泡軟'],
['coffee','milk','拿鐵',{a:'heal',b:0,p:.2},'一杯拿鐵，回血'],
['coffee','booze','愛爾蘭咖啡',{a:'thunder',b:0,p:.1},'喝了會放電的那種提神'],
['coffee','sleep','起床氣',{b:0,p:.4},'咖啡驅散催眠霧'],
['honey','milk','蜂蜜牛奶',{a:'heal',b:'heal',p:.1},'睡前一杯，回血'],
['honey','booze','蜜酒',{a:'heal',b:0,p:.08},'古老的回血配方'],
['honey','grass','蜂巢草',{b:'moss',p:.05},'草地沾蜜後發光'],
['blood','holy','淨化之血',{a:'heal',b:0,p:.3},'聖水把血變成治療藥水'],
['blood','seed','嗜血藤',{a:0,b:'vine',p:.25},'種子其實更愛喝血'],
['blood','growth','血肉溫床',{a:0,b:'shroom',p:.08},'長出肉色的大蘑菇'],
['blood','mutagen','返祖',{a:'mutagen',p:.12},'突變沿著血跡擴散'],
['blood','void','獻祭',{a:'void',p:.08},'虛空喝血就會長大'],
['blood','gold','詛咒黃金',{b:'poison',a:0,p:.1},'黃金沾血就流出毒'],
['poison','holy','解毒',{a:'water',b:0,p:.4},'聖水把毒變清水'],
['poison','milk','喝牛奶解毒',{a:0,b:'water',p:.2},'民間偏方，遊戲裡有效'],
['poison','mutagen','超級毒',{a:'acid',b:'acid',p:.15},'毒上加毒變強酸'],
['poison','growth','毒菇田',{a:0,b:'shroom',p:.12},'毒液養出大蘑菇'],
['toxic','oxygen','毒氣淨化',{a:0,b:0,p:.4},'氧氣把毒氣沖散'],
['toxic','steam','毒雨',{a:'poison',b:0,p:.1},'毒氣溶進蒸氣後落地'],
['holy','void','光暗湮滅',{a:0,b:0,boom:7,p:.5},'聖水和虛空互相消滅'],
['holy','bone','安息',{b:'star',p:.12},'骨頭化成星塵'],
['holy','thunder','神罰',{zap:1,b:0,h:260,boom:4,p:.12},'天打雷劈'],
['holy','ink','褪色',{b:'water',p:.3},'墨汁被洗乾淨'],
['ink','mutagen','活墨水',{a:'void',b:0,p:.06},'墨汁活過來，變成虛空液'],
['glue','confetti','派對陷阱',{a:'caramel',b:'caramel',p:.2},'黏得滿腳都是'],
['glue','feather','',{p:0},''],
['glue','sand','砂紙地',{a:0,b:'shard',p:.1},'踩上去會痛'],
['mutagen','grass','食人花園',{b:'vine',p:.12},'草地暴走成藤蔓'],
['mutagen','slime','',{p:0},''],
['mutagen','wood','活木頭',{b:'shroom',p:.05},'木箱長出蘑菇'],
['mutagen','gold','點金失敗',{b:'candy',p:.1},'黃金變成糖果'],
['mutagen','stone','軟石頭',{b:'candy',p:.05},'石頭變成糖果'],
['mutagen','thunder','生命火花',{a:'heal',b:0,zap:1,p:.1},'電流讓原液變成治療藥水'],
['growth','seed','瘋狂生長',{a:'vine',b:'vine',p:.5},'一瞬間變成叢林'],
['growth','grass','抽高',{b:'vine',a:0,p:.1},'草長成藤蔓'],
['growth','wood','枯木逢春',{b:'vine',p:.06},'木箱重新發芽'],
['growth','moss','菌毯',{a:'moss',p:.1},'螢光苔大爆發'],
['growth','shroom','蘑菇王國',{a:'shroom',p:.02},'蘑菇越長越多'],
['growth','bone','骨頭開花',{b:'moss',a:0,p:.1},'骨堆長滿螢光苔'],
['growth','acid','枯萎',{a:'ash',p:.2},'生長劑遇酸變灰'],
['soap','oxygen','吹泡泡',{a:0,b:'bubble',p:.3},'一大片泡泡把怪物浮起來'],
['soap','steam','泡泡浴',{b:'bubble',p:.2},'蒸氣變泡泡'],
['soap','goo','洗掉黏液',{a:'foam',b:0,p:.2},'黏液變成泡沫'],
['cement','water','拌水泥',{b:'cement',p:.05},'加水延展水泥'],
['cement','sand','快乾水泥',{a:'concrete',b:'concrete',p:.3},'加沙馬上變硬'],
['cement','sugar','水泥不凝',{a:'sand',b:0,p:.2},'糖讓水泥永遠不會乾'],
['cement','iron','鋼筋混凝土',{a:'metal',b:0,p:.15},'水泥裡長出鐵塊'],
['iron','rust','調配鋁熱劑',{a:'thermite',b:'thermite',p:.05},'兩種粉末混成超高溫燃料'],
['iron','sulfur','悶燒粉',{a:0,b:'powder',h:60,p:.05},'鐵粉與硫磺混成易燃粉末'],
['coal','sulfur','黑火藥',{a:'powder',b:'powder',p:.12},'煤渣加硫磺，危險的混合'],
['coal','sugar','火箭糖',{a:'powder',b:0,p:.06},'甜的火藥'],
['coal','lava','加煤',{a:0,h:300,g:'smoke',p:.1},'岩漿吃煤，熱度飆升'],
['magnet','thunder','電磁鐵',{zap:1,p:.12},'磁粉通電，吸力全開'],
['magnet','lava','消磁',{a:'iron',p:.1},'高溫讓磁粉失去磁性'],
['magnet','iron','磁化',{b:'magnet',p:.1},'鐵粉被磁化'],
['mercury','gold','汞齊',{b:'mercury',p:.06},'水銀把黃金吃掉'],
['mercury','thunder','液態電路',{zap:1,p:.12},'導電最強的地板'],
['mercury','sulfur','硃砂',{a:'candy',b:0,p:.08},'紅色的硬塊'],
['star','void','超新星',{a:0,b:0,boom:10,p:.5},'整個地牢最大的爆炸之一'],
['star','mutagen','外星生命',{a:'mutagen',p:.06},'星塵也會突變'],
['star','water','星河',{b:'holy',a:0,p:.1},'星塵把水變成聖水'],
['star','storm','極光',{b:'rainbow',a:0,p:.1},'雷雲變成彩虹'],
['snow','lava','雪崩入火',{a:'steam',b:'obs',p:.4},'整片雪瞬間汽化'],
['snow','syrup','剉冰',{a:'icecream',b:0,p:.3},'糖漿淋雪，可以吃'],
['snow','salt','冷凍劑',{a:'cryo',b:0,p:.12},'雪加鹽，溫度暴跌'],
['snow','coffee','冰咖啡',{a:'heal',b:0,p:.12},'夏天限定回血'],
['milk','sugar','煉乳',{a:'honey',b:0,p:.12},'甜到發黏'],
['milk','cryo','急凍冰淇淋',{a:'icecream',b:'frost',p:.6},'液態冰品，回血'],
['hydrogen','oxygen','爆鳴氣',{a:'hydrogen',b:'hydrogen',p:.1},'混在一起更容易大爆炸'],
['methane','storm','雷擊沼氣',{a:0,b:0,h:500,boom:6,p:.3},'雷雲自帶點火'],
['hydrogen','storm','飛船事故',{a:0,b:0,h:500,boom:8,p:.3},'雷雲點燃氫氣'],
['dust','storm','塵暴雷擊',{a:0,b:0,h:500,boom:7,p:.3},'麵粉塵被雷點燃'],
['laugh','sleep','笑著睡著',{a:'rainbow',b:0,p:.1},'兩種氣體混成彩虹'],
['smoke','steam','酸雨',{a:0,b:'acidfog',p:.05},'濃煙加蒸氣變成酸霧'],
['smoke','holyfog','驅散陰霾',{a:0,p:.4},'聖霧驅散濃煙'],
['stink','perfume','',{p:0},''],
['spore','water','孢子著床',{a:0,b:'moss',p:.05},'孢子落水長出苔'],
['spore','wood','木頭發霉',{b:'shroom',a:0,p:.02},'木箱變成蘑菇'],
['spore','holy','淨化孢子',{a:'healfog',p:.2},'孢子變成治療霧'],
['frost','water','起霜',{b:'icef',p:.2},'寒霧掠過就結冰'],
['frost','steam','降雪',{a:0,b:0,g:0,put:'snow',p:.2},'蒸氣變成雪'],
['frost','lava','寒流過境',{a:'steam',p:.2},'寒霧被岩漿吞掉'],
['thunder','sand','雷擊玻璃',{a:0,b:'glass',p:.12},'閃電把沙變成玻璃'],
['thunder','oil','電火花',{a:0,h:420,p:.2},'雷液點燃油面'],
['thunder','booze','電擊調酒',{a:0,h:380,p:.3},'一點就著'],
['thunder','salt','電解',{a:0,b:'sodium',p:.1},'電出狂暴鈉，小心水'],
['thunder','brine','電解鹽水',{b:0,g:'hydrogen',p:.08},'鹽水冒出氫氣'],
['thunder','rust','電解還原',{b:'iron',p:.15},'鏽變回鐵粉'],
['thunder','crystal','共鳴',{zap:1,b:'star',p:.04},'水晶震碎成星塵'],
['resin','web','琥珀',{b:'gold',a:0,p:.1},'古老的寶石'],
['resin','sand','研磨塊',{a:'stone',b:0,p:.1},'樹脂把沙黏成石頭'],
['syrup','lava','焦糖火山',{a:'caramel',h:150,g:'smoke',p:.2},'甜味火山'],
['syrup','cryo','凍糖果',{a:'candy',b:'frost',p:.5},'糖漿凍成硬糖'],
['soup','salt','調味完成',{a:'heal',b:0,p:.3},'終於有味道了，回血'],
['soup','poison','黑暗料理',{a:'poison',p:.15},'千萬不要喝'],
['soup','flour','濃湯起司',{b:'glue',p:.1},'勾芡過頭'],
['confetti','storm','電音派對',{zap:1,a:0,p:.1},'彩帶自己放電'],
['pepper','water','胡椒湯',{a:0,b:'soup',p:.1},'撒胡椒，水變湯'],
['phos','water','悶熄',{a:0,g:'smoke',p:.06},'磷光粉在水裡冒煙'],
['foam','lava','泡沫隔熱',{a:0,b:'obs',p:.1},'泡沫讓岩漿冷卻'],
['cryo','lava','冰火對撞',{a:0,b:'stone',g:'steam',boom:6,p:.6},'極冷碰極熱，直接炸開'],
['cryo','molten','金屬脆裂',{a:0,b:'iron',boom:4,p:.5},'鐵水炸成鐵粉'],
['cryo','metal','冷脆',{b:'iron',p:.05},'鐵塊凍碎'],
['cryo','goo','凍果凍',{a:'frost',b:'candy',p:.4},'黏液凍成硬塊'],
['lava','sand','玻璃工坊',{b:'mglass',p:.05},'沙熔成玻璃漿'],
['lava','goo','臭火山',{b:0,g:'stink',p:.3},'黏液燒成惡臭'],
['lava','bone','骨灰',{b:'ash',p:.05},'骨堆化成灰'],
['molten','sand','鑄造',{a:'metal',p:.2},'沙模翻鑄出鐵塊'],
['honey','moss','蜂王漿',{a:'heal',p:.02},'螢光苔釀蜜'],
].filter(r => r[2] && ID[r[0]] && ID[r[1]]);

const NM = M.length, RXT = new Uint16Array(NM * NM);
RX.forEach((r, i) => { const a = ID[r[0]], b = ID[r[1]]; RXT[a * NM + b] = i + 1; RXT[b * NM + a] = i + 1; });
const val = v => v === undefined ? -1 : v === 0 ? 0 : (ID[v] || (() => { throw Error('未知材質 ' + v); })());
const RR = RX.map((r, i) => ({ i, a: ID[r[0]], b: ID[r[1]], name: r[2], desc: r[4], ta: val(r[3].a), tb: val(r[3].b),
  g: r[3].g ? val(r[3].g) : 0, put: r[3].put ? val(r[3].put) : 0, h: r[3].h || 0, boom: r[3].boom || 0, zap: r[3].zap || 0, p: r[3].p }));
for (const m of M) for (const k of ['res', 'leak', 'cool', 'set', 'puff', 'smoke']) if (m[k]) m[k + 'I'] = val(m[k]);
for (const m of M) for (const k of ['boil', 'frz', 'melt']) if (m[k]) m[k] = [m[k][0], val(m[k][1])];

// ---- 圖鑑：反應＋現象 ----
const COD = [], CID = {};
const cod = (id, name, desc, grp, a, b) => { CID[id] = COD.length; COD.push({ id, name, desc, grp, a, b }); };
RR.forEach(r => { if (r.p > 0) cod('r' + r.a + '_' + r.b, r.name, r.desc, '反應', r.a, r.b); });
M.forEach(m => {
  if (m.boom) cod('boom' + m.key, m.name + '爆炸', m.name + '碰到火或高溫會整團引爆', '爆炸', m.id);
  else if (m.flam && m.flam > -900) cod('ign' + m.key, '點燃' + m.name, m.name + '會燒起來並往旁邊蔓延', '燃燒', m.id);
  if (m.cond && !m.live) cod('zap' + m.key, m.name + '導電', '電流會傳遍整片' + m.name, '導電', m.id);
  if (m.boil) cod('boil' + m.key, '煮沸' + m.name, m.name + '加熱後變成' + M[m.boil[1]].name, '溫度', m.id, m.boil[1]);
  if (m.frz) cod('frz' + m.key, '凍結' + m.name, m.name + '降溫後變成' + M[m.frz[1]].name, '溫度', m.id, m.frz[1]);
  if (m.melt) cod('melt' + m.key, '熔化' + m.name, m.name + '加熱後變成' + M[m.melt[1]].name, '溫度', m.id, m.melt[1]);
});
cod('douse', '滅火', '水、泡沫或二氧化碳會把火撲滅', '燃燒', ID.water);
cod('oilwater', '油鍋潑水', '往燃燒的油潑水，火會炸開', '爆炸', ID.oil, ID.water);
cod('oxy', '助燃', '火碰到氧氣會猛烈爆燃', '燃燒', ID.oxygen);
cod('dissolve', '腐蝕', '強酸會溶掉木箱、骨堆、石塊', '反應', ID.acid);
cod('eat', '吞噬', '虛空液會把碰到的東西吃掉', '反應', ID.void);
cod('annih', '湮滅', '反物質碰到任何東西都會爆炸', '爆炸', ID.antim);
cod('encase', '活埋', '怪物被固體封住，動彈不得', '惡搞', ID.cement);
cod('freeze', '冰棍', '把怪物凍成冰，凍住時受到的重擊加倍', '惡搞', ID.cryo);
cod('morph', '大變活怪', '突變原液把怪物變成另一種怪物', '惡搞', ID.mutagen);
cod('self', '自作自受', '被自己引發的反應打死', '惡搞');

// ---- 武器（自動攻擊最近的敵人）----
const W = (key, name, dmg, cd, o, desc) => Object.assign({ key, name, dmg, cd, desc, spd: 1.5, col: [255, 240, 200] }, o);
const WEAPONS = [
W('stick', '學徒木杖', 7, 13, {}, '普通的魔法彈，不會引發反應'),
W('ember', '火星杖', 5, 14, { heat: 260, col: [255, 140, 40] }, '命中處升溫，會點火'),
W('spark', '電擊棒', 6, 18, { zap: 1, col: [255, 240, 90], spd: 2.2 }, '命中處放電'),
W('hose', '高壓水槍', 2.4, 5, { mat: 'water', amt: 1, col: [80, 150, 240], push: .5 }, '一路噴水，順便推開怪物'),
W('oiler', '噴油槍', 2.4, 5, { mat: 'oil', amt: 1, col: [110, 80, 40] }, '一路噴油，等你點火'),
W('icer', '冰錐', 8, 16, { heat: -90, col: [170, 235, 255] }, '命中處降溫'),
W('shot', '石子霰彈', 4, 22, { n: 5, spread: .55, life: 16, col: [180, 170, 170] }, '近距離一把石子'),
W('sniper', '晶針槍', 26, 42, { spd: 3, pierce: 3, col: [220, 150, 255] }, '貫穿一整排'),
W('acidp', '滴酸管', 4, 11, { mat: 'acid', amt: 1, col: [180, 240, 50] }, '命中處留下強酸'),
W('boomr', '小炮', 9, 34, { boom: 3.2, col: [255, 120, 70], spd: 1.1 }, '命中就爆，別貼臉打'),
W('gooey', '黏黏砲', 5, 14, { mat: 'goo', amt: 2, col: [110, 214, 96] }, '黏住怪物的腳'),
W('salter', '撒鹽槍', 2.6, 4, { mat: 'salt', amt: 1, spread: .5, col: [240, 240, 246], life: 18 }, '滿地撒鹽'),
W('holyb', '祝福杖', 7, 13, { holy: 1, col: [255, 244, 170] }, '對不死系加倍'),
W('duster', '麵粉噴槍', 2.2, 5, { mat: 'dust', amt: 60, spread: .3, col: [246, 236, 210], life: 22 }, '噴出麵粉塵，離火遠一點'),
W('bouncer', '彈力珠', 7, 15, { bounce: 4, col: [255, 120, 190] }, '撞牆會反彈'),
W('homing', '蜂群杖', 5, 11, { homing: 1, col: [255, 200, 60], spd: 1.1, life: 80 }, '自己追怪'),
W('seeder', '播種槍', 3.2, 6, { mat: 'seed', amt: 1, col: [160, 130, 60] }, '等一灘水就成叢林'),
W('gasser', '瓦斯噴槍', 2.2, 6, { mat: 'methane', amt: 60, col: [130, 190, 130], life: 22 }, '先灌滿，再點火'),
W('party', '拉炮', 6, 20, { n: 3, spread: .4, mat: 'confetti', amt: 1, col: [255, 120, 170] }, '每一發都像生日'),
W('voidw', '虛空指', 11, 26, { mat: 'void', amt: 1, col: [150, 60, 230] }, '命中處留下虛空液'),
W('magma', '岩漿勺', 7, 30, { mat: 'lava', amt: 3, col: [255, 110, 30], spd: 1.1 }, '一勺一勺舀岩漿'),
W('chain', '雷鏈', 5, 15, { zap: 1, chain: 3, col: [150, 190, 255], spd: 2.4 }, '電弧在怪物之間跳'),
W('sprink', '灑水器', 3, 6, { n: 2, spread: 6.2, mat: 'soap', amt: 1, col: [190, 220, 255], life: 24 }, '往四面八方噴肥皂水'),
W('random', '抽獎杖', 6, 14, { rnd: 1, col: [255, 90, 220] }, '每一發的材質都不一樣'),
];

// ---- 投擲容器 ----
const VES = {
  bottle: { name: '瓶', r: 3.4, cd: 105, desc: '丟出去摔破' },
  keg: { name: '大桶', r: 5.6, cd: 190, desc: '範圍大，冷卻久' },
  spray: { name: '噴罐', r: 0, cd: 85, desc: '往點的方向噴出一道' },
  mine: { name: '地雷', r: 4.2, cd: 95, desc: '怪物靠近才觸發' },
  ball: { name: '彈球', r: 2.2, cd: 120, desc: '連彈三次，每次都灑' },
  ring: { name: '環', r: 7, cd: 130, desc: '在你身邊灑一圈' },
};
// 可以裝瓶的材質與稀有度（1 常見 2 少見 3 稀有）
const BOT = { water: 1, oil: 1, fire: 1, thunder: 1, cryo: 1, acid: 1, poison: 1, powder: 1, salt: 1, sand: 1, goo: 1, booze: 1, soap: 1,
  ice: 1, snow: 1, flour: 1, methane: 1, toxic: 1, glue: 1, seed: 1, cola: 1, mint: 1, vinegar: 1, soda: 1, sugar: 1, honey: 2, milk: 1,
  ink: 2, coffee: 2, growth: 2, blood: 2, cement: 2, chili: 2, mercury: 2, sulfur: 2, sodium: 2, iron: 1, rust: 2, coal: 1, phos: 2, pepper: 2,
  oxygen: 2, hydrogen: 2, laugh: 2, sleep: 2, co2: 2, spore: 2, storm: 2, frost: 2, bubble: 2, stink: 2, holy: 2, heal: 3, lava: 3, thermite: 3,
  magnet: 2, star: 3, void: 3, antim: 3, mutagen: 3, molten: 3, confetti: 2, soup: 2, syrup: 2, resin: 2, shard: 2, moss: 2, crystal: 3, wood: 2, web: 2 };

// ---- 遺物 ----
const RELICS = [];
const R = (key, name, rar, desc, e) => RELICS.push({ key, name, rar, desc, e });
// 手工遺物
R('glove', '隔熱手套', 1, '火焰傷害減半', { res: { fire: .5 } });
R('boots', '橡膠雨鞋', 1, '電擊傷害減半', { res: { shock: .5 } });
R('mask', '防毒面具', 1, '毒傷害減少七成', { res: { poison: .3 } });
R('coatr', '耐酸圍裙', 1, '腐蝕傷害減少七成', { res: { acid: .3 } });
R('helmet', '工地安全帽', 1, '爆炸傷害減少四成', { res: { blast: .6 } });
R('scarf', '羊毛圍巾', 1, '不會被凍住，寒冷傷害減半', { res: { cold: .5 }, nofreeze: 1 });
R('spike', '冰爪', 1, '踩油、冰、肥皂都不會滑', { noslip: 1 });
R('duck', '黃色小鴨', 1, '站在水裡時每秒回血', { inmat: { water: 1.2, brine: 1.2, soap: 1.2 } });
R('big', '厚外套', 1, '生命上限 +25', { hp: 25 });
R('bigger', '第二顆心臟', 2, '生命上限 +45', { hp: 45 });
R('fast', '跑鞋', 1, '移動速度 +15%', { spd: 1.15 });
R('dmg', '磨刀石', 1, '武器傷害 +25%', { dmg: 1.25 });
R('rate', '節拍器', 1, '武器攻速 +20%', { rate: 1.2 });
R('cd', '雙手靈巧', 1, '投擲冷卻 -20%', { cdr: .8 });
R('rad', '漏斗', 1, '投擲範圍 +25%', { rad: 1.25 });
R('env', '化學課本', 1, '反應與環境傷害 +25%', { env: 1.25 });
R('env2', '禁書《別在家嘗試》', 2, '反應與環境傷害 +60%，你受到的也 +25%', { env: 1.6, self: 1.25 });
R('chainh', '連鎖反應爐', 2, '連鎖數越高，傷害加成變兩倍', { chain: 2 });
R('chainheal', '鼓掌的觀眾', 2, '連鎖達到 6 時回復 6 生命', { chainheal: 6 });
R('echo', '回音石', 2, '投擲有 30% 機率再丟一次', { echo: .3 });
R('echo2', '雙重人格', 3, '投擲永遠丟兩次，第二次落點會歪', { echo: 1 });
R('lucky', '四葉草', 1, '出現稀有獎勵的機率提高', { luck: 1 });
R('greed', '貪婪眼鏡', 1, '金幣 +50%', { gold: 1.5 });
R('phoenix', '鳳凰羽毛', 3, '死掉時復活一次，並引爆周圍', { revive: 1 });
R('vamp', '蚊子標本', 2, '擊殺敵人回復 2 生命', { killheal: 2 });
R('orbit', '守護石子', 2, '兩顆石子繞著你轉，撞到就受傷', { orbit: 2 });
R('orbit2', '迷你行星系', 3, '四顆石子繞著你轉', { orbit: 4 });
R('static', '靜電毛衣', 2, '每 3 秒對最近的敵人放電', { bolt: 90 });
R('cloud', '私人烏雲', 2, '每 5 秒在隨機敵人頭上降雷雲', { drop: ['storm', 150] });
R('sprk', '自動灑水器', 2, '每 4 秒在隨機敵人腳下灑水', { drop: ['water', 120] });
R('meteor', '隕石預報', 3, '每 6 秒對隨機敵人落下岩漿', { drop: ['lava', 180] });
R('gunp', '火藥指甲', 2, '武器命中有 12% 機率小爆炸', { shotboom: .12 });
R('firef', '打火機', 2, '武器命中會加熱', { shotheat: 120 });
R('zapf', '電動牙刷', 2, '武器命中有 25% 機率放電', { shotzap: .25 });
R('icef', '冰棒棍', 2, '武器命中會降溫', { shotheat: -60 });
R('multi', '分叉樹枝', 2, '武器多射一發，傷害 -20%', { multi: 1, dmg: .8 });
R('multi3', '三頭蛇標本', 3, '武器多射兩發，傷害 -25%', { multi: 2, dmg: .75 });
R('pierce', '針線包', 2, '子彈多貫穿一個敵人', { pierce: 1 });
R('bounce', '彈跳床布', 1, '子彈多彈一次牆', { bounce: 1 });
R('glass', '玻璃大砲', 3, '所有傷害 +70%，生命上限 -40', { dmg: 1.7, env: 1.7, hp: -40 });
R('turtle', '龜殼', 2, '受到的傷害 -20%，移動速度 -10%', { armor: .8, spd: .9 });
R('regen', '盆栽', 2, '每 3 秒回復 1 生命', { regen: 90 });
R('bigboom', '紅色按鈕', 2, '爆炸範圍 +35%', { boom: 1.35 });
R('tiny', '壓縮罐', 2, '投擲範圍 -20%，冷卻 -40%', { rad: .8, cdr: .6 });
R('dodge', '香蕉皮舞步', 2, '15% 機率閃過攻擊', { dodge: .15 });
R('angry', '起床氣', 2, '生命低於一半時，傷害 +50%', { rage: 1.5 });
R('first', '開場白', 2, '每個房間開始時，所有投擲冷卻完畢，前 6 秒冷卻加倍快', { opener: 180 });
R('thorn', '仙人掌', 1, '碰到你的敵人受到 12 傷害', { thorn: 12 });
R('magn', '磁鐵', 1, '吸引金幣，金幣 +20%', { gold: 1.2 });
R('conduct', '避雷針', 2, '你被電到時改成回血', { absorb: 'shock' });
R('salam', '火蜥蜴', 3, '火焰改成幫你回血', { absorb: 'fire' });
R('toxicl', '下水道會員卡', 3, '毒改成幫你回血', { absorb: 'poison' });
R('selfd', '保險理賠', 2, '被自己炸到時獲得 8 金幣，傷害 -30%', { insur: 8, self: .7 });
R('alch', '點金手指', 2, '每次新發現反應獲得 15 金幣並回 5 生命', { disc: 15 });
// 同一個規則配不同材質：腳印／擊殺／受傷／轉換／子彈
const FAM = {
  trail: { n: m => m + '鞋', d: m => `走過的地方會留下${m}`, r: 2, l: ['oil', 'water', 'acid', 'poison', 'goo', 'honey', 'salt', 'powder', 'snow', 'grass', 'fire', 'soap', 'thunder', 'seed', 'confetti', 'moss', 'star', 'holy'],
    amt: 1, e: (k) => ({ trail: k, immune: [k] }), ex: '，你不怕它' },
  kill: { n: m => m + '膽囊', d: m => `敵人死掉時爆出${m}`, r: 1, l: ['oil', 'water', 'acid', 'poison', 'powder', 'fire', 'methane', 'toxic', 'cryo', 'thunder', 'blood', 'sodium', 'spore', 'honey', 'hydrogen', 'mutagen', 'star', 'cola', 'mint', 'coal', 'soap', 'flour', 'heal'],
    e: k => ({ kill: k }) },
  hurt: { n: m => m + '脾氣', d: m => `受傷時在身邊噴出${m}`, r: 1, l: ['oil', 'cryo', 'acid', 'toxic', 'fire', 'sleep', 'goo', 'thunder', 'honey', 'ink', 'laugh', 'bubble', 'stink', 'foam', 'holy', 'steam'],
    e: k => ({ hurt: k, immune: [k] }), ex: '，你不怕它' },
  shot: { n: m => m + '彈頭', d: m => `武器命中處會留下${m}`, r: 2, l: ['oil', 'water', 'acid', 'poison', 'goo', 'salt', 'powder', 'snow', 'sodium', 'seed', 'glue', 'methane', 'confetti', 'phos', 'honey', 'star', 'flour', 'holy'],
    e: k => ({ shot: k }) },
};
for (const f in FAM) for (const k of FAM[f].l) {
  const F = FAM[f], m = M[ID[k]];
  R(f + '_' + k, F.n(m.name), Math.min(3, F.r + ((BOT[k] || 1) > 2 ? 1 : 0)), F.d(m.name) + (F.ex || ''), F.e(k));
}
[['water', 'oil'], ['water', 'booze'], ['water', 'thunder'], ['oil', 'honey'], ['blood', 'heal'], ['blood', 'powder'], ['smoke', 'laugh'], ['smoke', 'healfog'], ['steam', 'sleep'],
 ['ash', 'powder'], ['ash', 'sugar'], ['ash', 'seed'], ['goo', 'acid'], ['toxic', 'healfog'], ['icef', 'star'], ['steam', 'storm'], ['rust', 'gold'], ['obs', 'coal'], ['caramel', 'confetti']]
 .forEach(([a, b]) => R('conv_' + a + '_' + b, `煉金公式「${M[ID[a]].name}→${M[ID[b]].name}」`, 2, `之後地牢裡新出現的${M[ID[a]].name}會變成${M[ID[b]].name}`, { conv: [a, b] }));

// ---- 怪物 ----
/* ai: chase 追 hop 跳 shoot 遠程 charge 衝撞 bomb 自爆 turret 砲台 lay 逃跑鋪路 fly 亂飛 summon 召喚 blink 瞬移 */
const MON = {};
const E = (key, name, shape, pal, ai, hp, spd, dmg, biome, o) => MON[key] = Object.assign({ key, name, shape, pal, ai, hp, spd, dmg, biome, r: 1.7, imm: [], gold: 2 }, o);
E('slime', '史萊姆', 'slime', '#6fd660', 'hop', 22, .42, 7, 0, { trail: 'goo', death: 'goo', imm: ['stick'] });
E('oilslime', '油史萊姆', 'slime', '#7a5a30', 'hop', 24, .42, 7, 0, { trail: 'oil', death: 'oil', imm: ['slip'] });
E('rat', '地窖鼠', 'rat', '#a8968c', 'chase', 12, .52, 5, 0, { });
E('skel', '骷髏弓手', 'skel', '#e4dcc4', 'shoot', 20, .26, 7, 0, { undead: 1, shot: {}, death: 'bone' });
E('barrel', '活木桶', 'barrel', '#b07038', 'charge', 34, .24, 11, 0, { death: 'booze' });
E('bomber', '引信小鬼', 'imp', '#d8443a', 'bomb', 14, .46, 18, 0, { boom: 4.6 });
E('bat', '蝙蝠', 'bat', '#7a5c9c', 'fly', 10, .6, 5, 0, { fly: 1 });
E('waterimp', '水鬼', 'imp', '#4c90e0', 'shoot', 20, .3, 5, 0, { shot: { mat: 'water', amt: 4 }, death: 'water', wetsafe: 1 });
E('mush', '走路菇', 'mush', '#d0607c', 'chase', 28, .26, 7, 1, { death: 'spore', imm: ['poison'] });
E('puff', '脹氣菇', 'mush', '#8cb45c', 'bomb', 20, .3, 6, 1, { gasbomb: 'methane', imm: ['poison'] });
E('vineeye', '藤眼', 'plant', '#5cb048', 'turret', 34, 0, 7, 1, { shot: { mat: 'seed', amt: 2 }, death: 'grass' });
E('spider', '蜘蛛', 'spider', '#54486c', 'chase', 18, .48, 6, 1, { shot: 0, trailRare: 'web', imm: ['stick'] });
E('beetle', '毒甲蟲', 'beetle', '#9c50c8', 'charge', 30, .28, 10, 1, { trail: 'poison', imm: ['poison'], armor: .75 });
E('bee', '釀蜜蜂', 'bat', '#f0b030', 'fly', 14, .56, 5, 1, { fly: 1, death: 'honey' });
E('sporer', '孢子法師', 'ghost', '#e096b8', 'shoot', 26, .24, 5, 1, { shot: { mat: 'spore', amt: 150 }, imm: ['poison'] });
E('snail', '黏蝸牛', 'beetle', '#d8b070', 'lay', 40, .22, 6, 1, { trail: 'goo', imm: ['stick'], armor: .7 });
E('icel', '冰史萊姆', 'slime', '#9cdcf4', 'hop', 28, .42, 8, 2, { trail: 'icef', death: 'water', imm: ['cold', 'slip'] });
E('snowman', '雪人投手', 'golem', '#e8f2fa', 'shoot', 34, .2, 8, 2, { shot: { mat: 'snow', amt: 2 }, death: 'snow', imm: ['cold'] });
E('salty', '鹽晶蟹', 'crab', '#ece4ea', 'chase', 42, .32, 9, 2, { death: 'salt', armor: .7 });
E('cryoimp', '寒霧鬼', 'ghost', '#b0ecff', 'blink', 26, .3, 7, 2, { shot: { mat: 'frost', amt: 140 }, imm: ['cold'], fly: 1 });
E('eel', '電鰻', 'worm', '#f0dc4c', 'charge', 32, .32, 8, 2, { zap: 1, imm: ['shock'], death: 'brine' });
E('crys', '水晶砲台', 'crystal', '#cc84ff', 'turret', 44, 0, 8, 2, { shot: { zap: 1 }, death: 'star', imm: ['shock'] });
E('penguin', '滑行企鵝', 'rat', '#4c5c84', 'charge', 24, .4, 9, 2, { trail: 'icef', imm: ['cold', 'slip'] });
E('milkman', '牛奶幽靈', 'ghost', '#f4f0e4', 'shoot', 26, .3, 6, 2, { shot: { mat: 'milk', amt: 4 }, undead: 1, fly: 1 });
E('flame', '火精靈', 'flame', '#ff8c28', 'chase', 26, .44, 8, 3, { trail: 'fire', death: 'fire', imm: ['fire'], hot: 1 });
E('golem', '煤渣魔像', 'golem', '#4c4854', 'chase', 70, .2, 14, 3, { death: 'coal', armor: .75, imm: ['fire'] });
E('smelter', '熔鐵匠', 'robot', '#ffa040', 'shoot', 44, .22, 10, 3, { shot: { mat: 'lava', amt: 2 }, imm: ['fire'], death: 'iron' });
E('gasbot', '瓦斯機器人', 'robot', '#54a880', 'lay', 36, .34, 7, 3, { trail: 'methane', death: 'methane' });
E('kegger', '火藥蟲', 'beetle', '#d04838', 'bomb', 28, .42, 20, 3, { boom: 6, trail: 'powder' });
E('sulf', '硫磺蝙蝠', 'bat', '#e8d43c', 'fly', 22, .58, 8, 3, { fly: 1, death: 'sulfur', imm: ['poison'] });
E('forge', '鍛爐頭目', 'golem', '#c85028', 'summon', 60, .16, 11, 3, { summon: 'flame', imm: ['fire'], death: 'lava' });
E('wisp', '虛空螢火', 'flame', '#a050f0', 'blink', 34, .4, 10, 4, { death: 'void', imm: ['void'], fly: 1 });
E('homun', '人造人', 'robot', '#d8d0e8', 'shoot', 46, .3, 9, 4, { shot: { rnd: 1 }, death: 'mutagen' });
E('mimic', '寶箱怪', 'barrel', '#f0c048', 'charge', 66, .34, 14, 4, { death: 'gold', gold: 12 });
E('eye', '監考之眼', 'eye', '#f05c6c', 'shoot', 44, .3, 9, 4, { shot: { zap: 1 }, fly: 1 });
E('blob', '反物質團', 'slime', '#e44cff', 'hop', 40, .44, 10, 4, { death: 'antim' });
E('clone', '失敗的你', 'player', '#8c7ca8', 'shoot', 50, .4, 9, 4, { shot: { rnd: 1 } });
E('nurse', '急救菌', 'mush', '#ff7c98', 'lay', 36, .36, 5, 4, { trail: 'heal', death: 'heal' });
// 頭目
const boss = (key, name, shape, pal, hp, spd, dmg, biome, o) => E(key, name, shape, pal, 'boss', hp, spd, dmg, biome, Object.assign({ boss: 1, r: 3.6, gold: 40 }, o));
boss('b0', '大胃史萊姆王', 'slime', '#58c878', 430, .3, 14, 0, { trail: 'goo', death: 'goo', imm: ['stick'], acts: ['ring', 'summon', 'dash'], summon: 'oilslime' });
boss('b1', '孢子女王', 'mush', '#e060a0', 700, .22, 14, 1, { trail: 'moss', death: 'spore', imm: ['poison'], acts: ['cloud', 'summon', 'ring'], cloud: 'methane', summon: 'mush' });
boss('b2', '鹽晶巨像', 'crab', '#a8dcf8', 980, .26, 17, 2, { trail: 'icef', death: 'salt', imm: ['cold', 'slip'], acts: ['dash', 'cloud', 'ring'], cloud: 'frost', armor: .8 });
boss('b3', '熔爐之心', 'flame', '#ff6420', 1250, .24, 18, 3, { trail: 'fire', death: 'lava', imm: ['fire'], acts: ['lob', 'ring', 'summon'], lob: ['lava', 'coal', 'sulfur'], summon: 'kegger' });
boss('b4', '出題者', 'eye', '#c84cf0', 1650, .28, 18, 4, { imm: ['void'], acts: ['lob', 'ring', 'summon', 'dash'], lob: 0, summon: 'homun', fly: 1, death: 'star' });
// 精英詞綴
const AFFIX = [
  { name: '油膩的', trail: 'oil', col: '#7a5a30' }, { name: '帶電的', zap: 1, imm: ['shock'], col: '#f4e44c' }, { name: '冒火的', trail: 'fire', imm: ['fire'], col: '#ff8430' },
  { name: '漏毒的', trail: 'poison', imm: ['poison'], col: '#a050d0' }, { name: '巨大的', big: 1, hp: 1.8, col: '#e0e0e0' }, { name: '飛快的', spd: 1.45, col: '#80e0ff' },
  { name: '會爆的', boom: 5, col: '#ff4838' }, { name: '冰封的', trail: 'icef', imm: ['cold', 'slip'], col: '#a8e4ff' }, { name: '裝甲的', armor: .6, imm: ['blast'], col: '#a0a8b8' },
  { name: '分裂的', split: 1, col: '#70e080' }, { name: '漏瓦斯的', trail: 'methane', col: '#80c090' }, { name: '回血的', trail: 'heal', col: '#ff7c98' },
];
// ---- 樓層 ----
const BIOME = [
  { name: '釀酒地窖', floor: [81, 70, 92], tint: [0.82, 0.76, 0.98], pools: ['water', 'oil', 'booze', 'water', 'oil'], props: ['wood', 'wood', 'oilb', 'tnt', 'bone'], dust: ['powder', 'ash', 'salt'] },
  { name: '真菌溫室', floor: [61, 84, 72], tint: [0.76, 0.92, 0.82], pools: ['water', 'growth', 'poison', 'goo'], props: ['shroom', 'vine', 'wood', 'tank', 'shroom'], dust: ['grass', 'moss', 'grass', 'seed'], gas: 'methane' },
  { name: '冰封鹽礦', floor: [81, 95, 128], tint: [0.8, 0.92, 1], pools: ['brine', 'icef', 'water', 'cryo'], props: ['ice', 'crystal', 'stone', 'ice', 'metal'], dust: ['snow', 'salt', 'icef', 'snow'] },
  { name: '熔爐核心', floor: [89, 64, 61], tint: [0.98, 0.74, 0.68], pools: ['lava', 'oil', 'lava', 'molten'], props: ['metal', 'tnt', 'tank', 'stone', 'oilb'], dust: ['coal', 'sulfur', 'iron', 'powder'] },
  { name: '虛空實驗室', floor: [64, 56, 98], tint: [0.84, 0.74, 1], pools: ['mutagen', 'acid', 'void', 'mercury', 'holy', 'thunder'], props: ['glass', 'crystal', 'metal', 'gold', 'candy', 'tnt'], dust: ['star', 'shard', 'sodium', 'thermite', 'magnet'], gas: 'hydrogen' },
];
// ---- 角色 ----
const HEROES = [
  { key: 'app', name: '學徒', need: 0, desc: '火焰瓶＋油瓶。經典，也最容易燒到自己。', weapon: 'stick', fl: [['bottle', ['fire']], ['bottle', ['oil']]], col: '#5c7cf0' },
  { key: 'elec', name: '水電工', need: 25, desc: '水瓶＋雷瓶，穿橡膠雨鞋。', weapon: 'hose', fl: [['bottle', ['thunder']], ['bottle', ['water']]], relic: ['boots'], col: '#f0b83c' },
  { key: 'ice', name: '冰品小販', need: 50, desc: '極寒瓶＋牛奶大桶，自己做冰淇淋回血。', weapon: 'icer', fl: [['bottle', ['cryo']], ['keg', ['milk']]], relic: ['scarf'], col: '#8ce0f0' },
  { key: 'bake', name: '麵包師', need: 80, desc: '麵粉大桶＋火焰瓶。廚房安全沒及格。', weapon: 'salter', fl: [['keg', ['flour']], ['bottle', ['fire']]], relic: ['helmet'], col: '#f4e4d0' },
  { key: 'gard', name: '園丁', need: 115, desc: '種子＋生長劑，用叢林困住所有人。', weapon: 'hose', fl: [['bottle', ['seed']], ['bottle', ['growth']], ['bottle', ['chili']]], col: '#6cc850' },
  { key: 'mad', name: '禁書讀者', need: 150, desc: '反物質瓶。沒有別的了，應該也夠了。', weapon: 'random', fl: [['bottle', ['antim']]], relic: ['env2'], col: '#e050c0' },
];
const pub = { M, ID, NM, RX, RR, RXT, COD, CID, WEAPONS, VES, BOT, RELICS, MON, AFFIX, BIOME, HEROES };
if (typeof module !== 'undefined') module.exports = pub; else root.DATA = pub;
})(typeof window !== 'undefined' ? window : globalThis);
