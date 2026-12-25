// 夜市: every number and every word, without pictures, so that a robot can play it too.
(function (root) {
'use strict';
const min = Math.min, max = Math.max, pow = Math.pow;
const MILE = [10, 25, 50, 75, 100, 150, 200, 300], mile = l => { let m = 1; for (const k of MILE) if (l >= k) m *= 2; return m; };
// ---- six districts; every stall sells four things. dish: name, kind of picture, colours
const DIST = [
  { n: '小吃街', big: ['大牌樓', '走進來就聞到香味'], kit: ['鍋子', '幫手', '招牌', '桌椅'], stalls: [
    ['雞排', '#e8504a', '#fff4e4', '#d82a2a', '#fff07a', 'chicken', 'fry', '比臉還大', [['原味雞排', 'cutlet', '#d8923a'], ['起司雞排', 'cutlet', '#d8923a', '#ffd84a'], ['甘梅薯條', 'fries', '#c878c8'], ['大雞腿', 'leg', '#b8682c']]],
    ['珍奶', '#8a5a3a', '#ffe8c8', '#5a3020', '#ffe0b0', 'boba', 'cup', '珍珠要多', [['珍珠奶茶', 'cup', '#d8a878', '#2a1a14'], ['綠茶', 'cup', '#a8c85a'], ['黑糖鮮奶', 'cup', '#f8f0e4', '#7a3c1c'], ['西瓜汁', 'cup', '#f05a5a']]],
    ['臭豆腐', '#4aa86c', '#f4f0e0', '#1c6a44', '#fff07a', 'tofu', 'bowl', '越臭越香', [['炸臭豆腐', 'cubes', '#d8a040'], ['泡菜', 'plate', '#e8604a', '#f8e0a0'], ['麻辣臭豆腐', 'bowl', '#c8281c', '#e8c070'], ['臭豆腐堡', 'burger', '#d8a040']]],
    ['地瓜球', '#f0a03a', '#fff4d8', '#e87a1c', '#ffffff', 'balls', 'fry', '會膨脹的那種', [['黃地瓜球', 'balls', '#f4a83a'], ['紫地瓜球', 'balls', '#a86ad0'], ['起司球', 'balls', '#ffd84a'], ['炸鮮奶', 'cubes', '#fff0d0']]],
    ['香腸', '#c83a2c', '#ffd86a', '#8a1c1c', '#ffe45c', 'sausage', 'stick', '記得配蒜頭', [['烤香腸', 'skewer', '#c8442e'], ['蒜頭', 'balls', '#fff4e0'], ['大腸包小腸', 'bun', '#f4ead0', '#c8442e'], ['飛魚卵香腸', 'skewer', '#e8803a']]],
    ['鹽酥雞', '#e87a3a', '#fff4e0', '#a83a1c', '#ffe45c', 'nugget', 'fry', '九層塔要炸酥', [['鹽酥雞', 'balls', '#d8923a'], ['炸魷魚', 'rings', '#e8b860'], ['炸四季豆', 'fries', '#5aa84a'], ['炸皮蛋', 'balls', '#5a7a5a']]]] },
  { n: '廟口', big: ['土地公廟', '拜一下，生意會變好'], kit: ['大鍋', '幫手', '招牌', '桌椅'], stalls: [
    ['蚵仔煎', '#f4b43a', '#fff8e4', '#c84a1c', '#fff4d0', 'oyster', 'bowl', '醬多一點', [['蚵仔煎', 'plate', '#f8e08a', '#8a9aa0'], ['蝦仁煎', 'plate', '#f8e08a', '#ff8a6a'], ['加一顆蛋', 'egg', '#ffffff'], ['蚵仔湯', 'bowl', '#e8ecdc', '#8a9aa0']]],
    ['肉圓', '#c86a4a', '#fff0e0', '#8a2c1c', '#ffe0b0', 'bawan', 'bowl', '醬要兩種', [['清蒸肉圓', 'dome', '#f0e8e0'], ['油炸肉圓', 'dome', '#e8b060'], ['魚丸湯', 'bowl', '#f4ecd0', '#ffffff'], ['四神湯', 'bowl', '#f0ece0', '#c8a888']]],
    ['藥燉排骨', '#5a3a2a', '#e8c88a', '#2c1c14', '#ffc86a', 'herb', 'bowl', '喝完全身熱', [['藥燉排骨', 'bowl', '#4a2a1c', '#c88a5a'], ['當歸鴨', 'bowl', '#5a3420', '#e8b080'], ['羊肉湯', 'bowl', '#8a5a34', '#c87a5a'], ['麵線', 'bowl', '#e8d0a0', '#f8ecc8']]],
    ['豆花', '#f0ead8', '#c8b48a', '#7a5a3a', '#fff8e0', 'douhua', 'bowl', '阿嬤的味道', [['原味豆花', 'bowl', '#fff4dc', '#fffaf0'], ['花生豆花', 'bowl', '#fff4dc', '#d8a868'], ['紅豆豆花', 'bowl', '#fff4dc', '#a83a3a'], ['芋圓豆花', 'bowl', '#fff4dc', '#a88ad0']]],
    ['滷味', '#7a4a34', '#e8c48a', '#3a2018', '#ffc05a', 'pot', 'bowl', '滷了三天', [['豆干', 'cubes', '#8a5a34'], ['海帶', 'roll', '#3a5a3a'], ['鴨血', 'cubes', '#7a2a2a'], ['科學麵', 'plate', '#e8c878', '#c89048']]],
    ['車輪餅', '#d89a4a', '#fff4dc', '#8a4a1c', '#fff0b0', 'wheel', 'fry', '紅豆還是奶油', [['紅豆', 'disc', '#d89a4a', '#8a2c2c'], ['奶油', 'disc', '#d89a4a', '#ffe89a'], ['芋頭', 'disc', '#d89a4a', '#a88ad0'], ['菜脯', 'disc', '#d89a4a', '#e8d8a0']]]] },
  { n: '遊樂區', big: ['摩天輪', '從上面看，整條街都在發光'], kit: ['機台', '幫手', '招牌', '獎品架'], stalls: [
    ['撈金魚', '#3a8ae0', '#ffffff', '#1c5ac8', '#ffffff', 'fish', 'fishbag', '紙網一下就破', [['小金魚', 'fish', '#ff7a2a'], ['黑金魚', 'fish', '#3a3a4a'], ['小烏龜', 'turtle', '#5aa85a'], ['大錦鯉', 'fish', '#ffffff', '#ff5a3a']]],
    ['射氣球', '#8a62c8', '#ffe0f4', '#5a2ca0', '#ffb0e8', 'balloons', 'balloon', '砰！砰！砰！', [['氣球', 'balloon', '#ff5a7a'], ['水槍', 'gun', '#4ac8f0'], ['大熊', 'bear', '#c8844a'], ['遙控車', 'car', '#e8504a']]],
    ['夾娃娃', '#ff7ab8', '#fff0f8', '#d83a8a', '#fff4b0', 'bear', 'plush', '再投一次就好', [['兔子', 'bear', '#ffffff'], ['小雞', 'duck', '#ffe04a'], ['恐龍', 'dino', '#6ac87a'], ['熊貓', 'bear', '#ffffff', '#2a2a34']]],
    ['套圈圈', '#4ac0a0', '#fff4c8', '#1c7a68', '#ffe45c', 'rings', 'plush', '套中就送你', [['陶瓷豬', 'pig', '#ffa8b8'], ['小黃鴨', 'duck', '#ffd83a'], ['招財貓', 'bear', '#fff8e8', '#e8b83a'], ['大花瓶', 'vase', '#4a8ae0']]],
    ['投籃機', '#f0843a', '#2c2c3c', '#1c1c2c', '#ff9a3a', 'hoop', 'plush', '投進二十顆送一隻', [['籃球', 'ball', '#f0843a'], ['獎券', 'ticket', '#ffe45c'], ['手套', 'glove', '#e8504a'], ['獎盃', 'cupg', '#ffd03a']]],
    ['棉花糖', '#ffa8d8', '#d8ecff', '#e85aa8', '#ffffff', 'cotton', 'candy', '比小朋友還大', [['粉紅色', 'candy', '#ffb0dc'], ['藍色', 'candy', '#a8dcff'], ['小熊造型', 'candy', '#ffe0a0', '#c8844a'], ['彩虹', 'candy', '#ffb0dc', '#a8f0c8']]]] },
  { n: '後車廂', big: ['露天電影', '坐在路邊看，不用錢'], kit: ['車子', '幫手', '招牌', '貨架'], stalls: [
    ['衣服', '#4a6ad8', '#fff0d8', '#2a3a9a', '#ffffff', 'shirt', 'bagw', '三件五百', [['花襯衫', 'shirt', '#ff7a5a', '#ffe45c'], ['牛仔褲', 'pants', '#4a6ab0'], ['帽子', 'cap', '#e8504a'], ['襪子', 'sock', '#8ac8a0']]],
    ['玩具', '#e8504a', '#ffe45c', '#c82a2a', '#ffffff', 'robot', 'bagw', '大人也可以玩', [['陀螺', 'top', '#4ac8a0'], ['機器人', 'robot', '#8a9ab8'], ['泡泡槍', 'gun', '#ff8ac0'], ['恐龍', 'dino', '#f0943a']]],
    ['咖啡', '#3a2c28', '#e8d0b0', '#2a1c18', '#f0d8b0', 'coffee', 'cup', '半夜喝會睡不著', [['美式', 'mug', '#3a2018'], ['拿鐵', 'mug', '#c89a6a'], ['冰滴', 'cup', '#4a2818'], ['鬆餅', 'waffle', '#e0a850']]],
    ['可麗餅', '#ff9ab8', '#fff8e8', '#c83a6a', '#fff4d8', 'crepe', 'candy', '脆的比較好吃', [['草莓', 'crepe', '#ff5a7a'], ['巧克力', 'crepe', '#5a3020'], ['火腿起司', 'crepe', '#ff9a8a'], ['冰淇淋', 'crepe', '#fff4d8']]],
    ['手機殼', '#5ac8d8', '#2c2c44', '#1c2c4a', '#8af4ff', 'phone', 'bagw', '貼膜免費', [['透明殼', 'phone', '#d8f0f8'], ['貓咪殼', 'phone', '#ffb05a'], ['閃亮殼', 'phone', '#d88af8'], ['行動電源', 'phone', '#8af0a0']]],
    ['盆栽', '#6ab85a', '#f4e8d0', '#2c6a34', '#f0ffd8', 'plant', 'bagw', '不用常澆水', [['仙人掌', 'cactus', '#4aa85a'], ['多肉', 'plant', '#8ad0a0'], ['玫瑰', 'rose', '#e83a5a'], ['捕蠅草', 'plant', '#d85a5a']]]] },
  { n: '美食廣場', big: ['大榕樹', '樹下最涼，位子最搶手'], kit: ['烤爐', '幫手', '招牌', '桌椅'], stalls: [
    ['牛排', '#5a3a34', '#f0c88a', '#2c1c1c', '#ffb04a', 'steak', 'bowl', '鐵板滋滋叫', [['沙朗牛排', 'steak', '#8a4028'], ['雞腿排', 'steak', '#d8923a'], ['鐵板麵', 'plate', '#e8b85a', '#ff7a4a'], ['玉米濃湯', 'bowl', '#ffe48a', '#ffd04a']]],
    ['烤魷魚', '#e8604a', '#ffe8d0', '#a82a2a', '#ffd8a0', 'squid', 'stick', '整條巷子都聞到', [['魷魚腳', 'skewer', '#e88a70'], ['整隻魷魚', 'squid', '#e88a70'], ['烤蝦', 'skewer', '#ff9a6a'], ['大章魚', 'squid', '#c85a6a']]],
    ['烤玉米', '#f4c83a', '#4a8a3a', '#2c6a2a', '#ffe45c', 'corn', 'stick', '刷三次醬', [['醬烤玉米', 'corn', '#d89a2a'], ['奶油玉米', 'corn', '#ffe04a'], ['烤地瓜', 'potato', '#a8486a'], ['杏鮑菇', 'skewer', '#f0dcb8']]],
    ['章魚燒', '#e83a4a', '#ffffff', '#c81c2c', '#ffffff', 'tako', 'bowl', '小心裡面很燙', [['原味', 'balls', '#d89a4a', '#5a2c18'], ['起司', 'balls', '#d89a4a', '#ffd84a'], ['芥末', 'balls', '#d89a4a', '#a8d85a'], ['整隻小章魚', 'squid', '#e85a5a']]],
    ['胡椒餅', '#8a5a4a', '#f4e0c0', '#5a2c1c', '#ffe0a8', 'pepper', 'fry', '剛出爐的才算', [['胡椒餅', 'dome', '#d89a50'], ['蔥油餅', 'disc', '#e8c070', '#6aa84a'], ['水煎包', 'dome', '#f8f0e0'], ['蟹殼黃', 'disc', '#e8b050', '#fff0d0']]],
    ['剉冰', '#58b8e8', '#ffffff', '#1c88c0', '#ffffff', 'ice', 'bowl', '芒果堆成山', [['紅豆冰', 'ice', '#a83a3a'], ['芒果冰', 'ice', '#ffb82a'], ['雪花冰', 'ice', '#fff4dc'], ['八寶冰', 'ice', '#a86ad0']]]] },
  { n: '河岸', big: ['放天燈', '把願望寫上去，飛走'], kit: ['爐子', '幫手', '招牌', '燈籠'], stalls: [
    ['糖葫蘆', '#e83a4a', '#ffffff', '#b01c30', '#ffe0a0', 'haw', 'tanghulu', '亮晶晶的', [['番茄', 'haw', '#e83a3a'], ['草莓', 'haw', '#ff5a7a'], ['葡萄', 'haw', '#8a5ad0'], ['鳥梨', 'haw', '#e8a03a']]],
    ['切水果', '#5ac86a', '#fff4e4', '#1c8a3a', '#ffffff', 'melon', 'bagw', '甜的才賣你', [['西瓜', 'melon', '#f04a5a'], ['芭樂', 'melon', '#e8f0b0'], ['鳳梨', 'melon', '#ffd83a'], ['蓮霧', 'melon', '#ff8a9a']]],
    ['木瓜牛奶', '#ff9a4a', '#fff8e8', '#e86a1c', '#ffffff', 'papaya', 'cup', '現打的', [['木瓜牛奶', 'cup', '#ffb06a'], ['酪梨牛奶', 'cup', '#c8dc8a'], ['芒果牛奶', 'cup', '#ffd05a'], ['芋頭牛奶', 'cup', '#c8a8e0']]],
    ['燒酒螺', '#4a4a6a', '#e8d8b0', '#2c2c4a', '#ffd08a', 'snail', 'bagw', '辣到停不下來', [['微辣', 'snail', '#8a6a5a'], ['小辣', 'snail', '#b85a3a'], ['大辣', 'snail', '#e8301c'], ['鳳螺', 'snail', '#e8d0b0']]],
    ['麵線', '#a86a3a', '#fff0d0', '#6a3418', '#ffe0b0', 'noodle', 'bowl', '香菜要不要', [['蚵仔麵線', 'bowl', '#a8643a', '#8a9aa0'], ['大腸麵線', 'bowl', '#a8643a', '#d8946a'], ['綜合麵線', 'bowl', '#a8643a', '#5aa84a'], ['加辣', 'bowl', '#c83a1c', '#ffd04a']]],
    ['燒烤', '#d8742a', '#2c2430', '#1c1420', '#ff9a4a', 'bbq', 'stick', '再來一盤', [['烤肉串', 'skewer', '#a85a34'], ['烤青椒', 'skewer', '#5ab84a'], ['甜不辣', 'skewer', '#e8b870'], ['烤秋刀魚', 'fish', '#8a9ab0']]]] }
];
const KITS = [{ id: 'pot', up: 0.1, max: 10, c: 4, g: 1.9, t: '賣得更快' }, { id: 'help', up: 0.25, max: 4, c: 12, g: 3.6, t: '多一個人顧攤' }, { id: 'sign', up: 0.15, max: 5, c: 7, g: 2.9, t: '更亮、更大、更多人看到' }, { id: 'seat', up: 0.12, max: 6, c: 5, g: 2.5, t: '坐得下更多人' }];
const DW = [1, 2, 4, 8], DC = [0.5, 2, 8, 30], DG = 1.2, NEXT = 5; // four dishes: worth, price, growth, how many levels before the next one appears
const ST = []; DIST.forEach((d, i) => d.stalls.forEach((s, j) => ST.push({ k: ST.length, d: i, j, n: s[0], a: s[1], b: s[2], bg: s[3], fg: s[4], food: s[5], hold: s[6], say: s[7], dish: s[8] })));
/*CAL*/const C0 = [12,30,90,300,1000,3400,210000,474000,1370000,6020000,30600000,135000000,11600000000,32100000000,135000000000,4180000000000,53400000000000,1910000000000000,304000000000000000,1030000000000000000,3450000000000000000,34800000000000000000,290000000000000000000,1.03e+22,6.2e+24,1.54e+25,4.68e+25,2.19e+26,1.1e+27,1.07e+28,2.34e+32,5.01e+32,8.96e+32,1.38e+33,3.41e+33,3.52e+34], V0 = [0.9,1.9,4.9,14,41,125,2470,4910,10500,34400,123000,456000,17700000,32300000,99400000,1580000000,11500000000,225000000000,23800000000000,67700000000000,183000000000000,1450000000000000,8500000000000000,160000000000000000,59500000000000000000,138000000000000000000,309000000000000000000,1.33e+21,5.44e+21,3.82e+22,2.52e+26,4.59e+26,7.57e+26,1.08e+27,2.31e+27,1.68e+28], LAND = [0,97900,5430000000,142000000000000000,2.89e+24,1.09e+32], BIGC = [41000,14600000,1470000000000,6710000000000000000,5.03e+25,1e+33], SEED = [0,40000,2000000000,60000000000000000,1e+24,4e+31,4e+33];/*END*/ ST.forEach((s, k) => { s.c0 = C0[k]; s.v = V0[k]; }); const BU = 0.2;
// ---- the whole street
const TOWN = [['lamp', '路燈', '整條街更亮', 12, 0.06, 275, 5], ['lan', '紅燈籠', '一串一串掛起來', 14, 0.06, 9990, 5], ['flag', '彩旗', '從這頭拉到那頭', 12, 0.06, 505000, 6], ['scoot', '停車場', '機車越停越多', 12, 0.07, 2130000000, 7], ['radio', '廣播車', '大聲放歌', 10, 0.07, 297000000000000, 9], ['clean', '垃圾車', '聽到音樂就要追出去', 10, 0.08, 13100000000000000000, 10], ['bus', '公車站', '一車一車載來', 8, 0.09, 1.34e+24, 14], ['fire', '煙火', '天空也熱鬧起來', 10, 0.1, 1.79e+28, 12]];
const BIGS = DIST.map((d, i) => ({ d: i, n: d.big[0], t: d.big[1], up: BU, max: 8, c0: BIGC[i], g: 5.5 }));
const OPEN = LAND; // what it costs to clear the next piece of land
// ---- the boss: what a tap is worth
const HANDS = [['shout', '嗓門', l => `點一下賺的錢 +${l * 50}%`, 40, 12, 1.55], ['luck', '大客戶', l => `每點一下有 ${5 + l * 2}% 遇到大客戶`, 20, 16, 1.6], ['rich', '包場', l => `大客戶買 ${5 + l} 倍`, 25, 22, 1.6], ['combo', '越喊越順', l => `一直點最多 ×${(1.5 + l * 0.25).toFixed(2)}`, 14, 30, 1.8], ['help', '工讀生', l => l ? `每秒自己叫賣 ${l * 0.5} 次` : '會自己幫你叫賣', 10, 45, 1.9], ['eye', '好眼力', l => `怪客人亮晶晶 +${l * 25}%`, 8, 35, 2.1], ['joss', '香爐', l => `財神多來 ${l * 25}%`, 8, 35, 2.1], ['night', '半夜也賣', l => `離開時還有 ${50 + l * 10}%`, 5, 60, 2.6]];
const FOREVER = [['fame', '老字號', l => `所有收入 ×${pow(1.6, l).toFixed(1)}`, 12, l => 3 + l * 3], ['seed', '本錢', l => l ? `一開始就有 $${SEED[l] >= 1e8 ? SEED[l] / 1e8 + '億' : SEED[l] >= 1e4 ? SEED[l] / 1e4 + '萬' : SEED[l]}` : '一開始就多一點錢', 6, l => 2 + l * 2], ['mouth', '好口才', l => `點一下 ×${pow(1.8, l).toFixed(1)}`, 8, l => 3 + l * 2], ['album', '相簿', l => `每個怪客人多 ${3 + l * 2}%`, 5, l => 4 + l * 4], ['auto', '店長', l => l ? `每 ${max(0.4, 3 - l * 0.5).toFixed(1)} 秒自己升一級` : '會自己升最便宜的', 5, l => 5 + l * 4], ['god', '財神的朋友', l => `財神多留 ${l * 4} 秒`, 6, l => 3 + l * 2]];
// ---- odd customers: id, name, one line, where to look, and in which district
const FINDS = [
  [['star', '大明星', '他說他只是長得很像。', '戴墨鏡，走很慢'], ['thief', '叼香腸的狗', '老闆還沒發現。', '嘴巴裡有東西'], ['roofcat', '屋頂的貓', '這裡最香。', '在招牌上面'], ['lost', '迷路的小朋友', '他媽媽其實就在旁邊。', '一個人站著'], ['guitar', '街頭藝人', '只會三首歌，但是很好聽。', '有音符飄出來'], ['boxman', '紙箱', '剛剛是不是動了一下？', '有東西會偷偷動']],
  [['granny', '賣玉蘭花的阿嬤', '一串二十，很香。', '提著白色的花'], ['chess', '下棋的阿公', '這一步想了四十分鐘。', '兩個人坐著不動'], ['tallgod', '七爺', '祂今天休假。', '比屋簷還高'], ['jiang', '跳跳殭屍', '膝蓋不會彎，但是很準時。', '一跳一跳的'], ['monk', '功夫大師', '單腳站了三個小時。', '站在柱子上'], ['ancient', '走錯年代的人', '他問這裡是不是汴京。', '衣服很長']],
  [['mascot', '熊貓裝', '裡面的人快熱死了。', '頭特別大'], ['balloonman', '氣球叔叔', '再多兩顆就會飛起來。', '拿一大把氣球'], ['magic', '魔術師', '你的硬幣在他那裡。', '高帽子'], ['dinoman', '恐龍裝', '充氣的，走路會晃。', '綠色的，尾巴很長'], ['twin', '雙胞胎', '連吃的都買一樣。', '兩個一模一樣'], ['skate', '滑板少年', '他媽媽說早點回家。', '滑得很快']],
  [['courier', '外送員', '他找不到門牌。', '背著大箱子'], ['robot', '機器人', '正在學怎麼殺價。', '方方的'], ['astro', '太空人', '他說樓上比較安靜。', '全身都是白的'], ['baby', '推嬰兒車的人', '裡面是一隻貓。', '推著東西'], ['witch', '騎掃帚的人', '這樣比較不會塞車。', '不在地上'], ['pirate', '海盜', '他在找停船的地方。', '一隻眼睛']],
  [['santa', '聖誕老人', '平常也是要吃飯的。', '紅色大衣'], ['king', '國王', '叫他排隊，他就乖乖排隊。', '戴金色的'], ['painter', '畫畫的人', '畫了一整晚，畫的是你。', '前面有一塊板子'], ['ninja', '忍者', '你沒看到他。你沒看到他。', '黑黑的，在高的地方'], ['propose', '求婚的人', '她說好！', '跪著'], ['snowwoman', '雪女', '只吃剉冰。', '白頭髮，旁邊會飄雪']],
  [['fisher', '釣魚的人', '釣了三年，釣到一隻拖鞋。', '坐在水邊'], ['kappa', '河童', '頭上的盤子不能打翻。', '在水裡，綠綠的'], ['mermaid', '美人魚', '上來買麵線，不要香菜。', '尾巴會拍水'], ['alien', '假裝是人的外星人', '「你好，我是地球人。」', '帽子下面綠綠的'], ['duckfam', '鴨子一家', '有一隻是假的。', '排成一排在水上'], ['ghost', '透明的客人', '有付錢，就是看不清楚。', '半透明']]
];
const ALL = []; FINDS.forEach((f, d) => f.forEach(([id, n, t, clue]) => ALL.push({ id, n, t, clue, d })));
const LAD = [['只有你', 1], ['一家四口', 4], ['一桌辦桌', 10], ['一班小學生', 28], ['一台遊覽車', 43], ['一場婚禮', 200], ['一整列高鐵', 989], ['坐滿的小巨蛋', 15000], ['坐滿的大巨蛋', 40000], ['整個花蓮市', 98000], ['整個台東縣', 210000], ['整個台南市', 1.85e6], ['整個新北市', 4.04e6], ['全台灣', 2.33e7], ['全日本', 1.23e8], ['全歐洲', 7.4e8], ['全亞洲', 4.8e9], ['全地球', 8.2e9], ['外星人也來了', 2.4e10]], LAST = LAD.length - 1;
const AT = [0,146,2640,87600,3630000,73800000,4750000000,965000000000,134000000000000,38400000000000000,6100000000000000000,824000000000000000000,5.78e+23,1.78e+26,9.85e+27,1.01e+32,7e+33,7.82e+34,1.77e+39];
const place = t => { let i = 0; while (i < LAST && t >= AT[i + 1]) i++; const p = i >= LAST ? 1 : (Math.log(t + 5) - Math.log(AT[i] + 5)) / (Math.log(AT[i + 1] + 5) - Math.log(AT[i] + 5)); return [i, min(1, max(0, p))]; };

class Eco {
  constructor() { this.st = ST.map(() => ({ d: [0, 0, 0, 0], k: [0, 0, 0, 0] })); this.land = DIST.map((_, i) => i === 0); this.big = DIST.map(() => 0); this.town = {}; TOWN.forEach(t => { this.town[t[0]] = 0; }); this.hand = {}; HANDS.forEach(h => { this.hand[h[0]] = 0; }); this.ever = {}; FOREVER.forEach(h => { this.ever[h[0]] = 0; }); this.got = {}; this.fame = 0; this.life = 0; this.money = 60; this.total = 0; this.time = 0; this.boost = 1; this.boostT = 0; this.dirty = true; this.hot = -1; this.hotT = 0; }
  get finds() { return Object.keys(this.got).length; }
  opened(i) { return this.st[i].d[0] > 0; }
  get count() { let n = 0; for (const s of this.st) if (s.d[0]) n++; return n; }
  get stars() { if (this.dirty || this._s === undefined) { let n = 0; for (const s of this.st) for (const l of s.d) for (const k of MILE) if (l >= k) n++; this._s = n; } return this._s; }
  get mul() { let m = 1 + this.stars * 0.01; for (const t of TOWN) m *= 1 + t[4] * this.town[t[0]]; for (let i = 0; i < 6; i++) m *= 1 + this.big[i] * BU; return m * (1 + this.finds * (0.03 + this.ever.album * 0.02)) * pow(1.6, this.ever.fame) * pow(2, this.life); }
  one(i, s = this.st[i]) { if (!s.d[0]) return 0; let v = 0; for (let j = 0; j < 4; j++) if (s.d[j]) v += DW[j] * s.d[j] * mile(s.d[j]); for (let j = 0; j < 4; j++) v *= 1 + KITS[j].up * s.k[j]; return v * ST[i].v; }
  inc(i) { return this.one(i) * this.mul * (this.hot === i && this.hotT > 0 ? 5 : 1); }
  get rate() { if (this.dirty) { let s = 0; for (let i = 0; i < ST.length; i++) s += this.one(i) * (this.hot === i && this.hotT > 0 ? 5 : 1); this._r = s * this.mul; this.dirty = false; } return this._r * this.boost; }
  get base() { return max(1, this.rate / this.boost); }
  get tapBase() { return max(1, this.base * (0.5 + this.hand.shout * 0.25) * 0.28) * pow(1.8, this.ever.mouth); }
  gain(v) { this.money += v; this.total += v; }
  tick(dt) { this.time += dt; if (this.boostT > 0 && (this.boostT -= dt) <= 0) this.boost = 1; if (this.hotT > 0 && (this.hotT -= dt) <= 0) this.dirty = true; this.gain(this.rate * dt); }
  // ---- prices. what: 0-3 dishes, 4-7 kit
  cost(i, w) { const s = this.st[i], c = ST[i].c0; return w < 4 ? (w === 0 && !s.d[0] ? c : c * DC[w] * pow(DG, s.d[w])) : c * KITS[w - 4].c * pow(KITS[w - 4].g, s.k[w - 4]); }
  open(i, w) { const s = this.st[i]; if (!this.land[ST[i].d]) return false; if (w === 0) return true; if (!s.d[0]) return false; if (w < 4) return s.d[w - 1] >= NEXT; return w === 4 ? s.d[0] >= 3 : w === 6 ? s.d[0] >= 4 : w === 5 ? s.d[0] >= 8 : s.d[0] >= 10; }
  top(i, w) { return w > 3 && this.st[i].k[w - 4] >= KITS[w - 4].max; }
  worth(i, w) { const s = this.st[i], a = this.one(i), t = { d: s.d.slice(), k: s.k.slice() }; if (w < 4) t.d[w]++; else t.k[w - 4]++; let g = this.one(i, t) - a; if (w < 4) { const m = MILE.find(k => k > s.d[w]); if (m && m - s.d[w] <= 8 && s.d[w]) { t.d[w] = m; g = max(g, (this.one(i, t) - a) / (m - s.d[w])); g += this.rate / this.boost / this.mul * 0.01 / (1 + this.stars * 0.01) / (m - s.d[w]); } } return g; }
  buy(i, w) { if (!this.open(i, w) || this.top(i, w)) return null; const c = this.cost(i, w); if (this.money < c) return null; const s = this.st[i]; this.money -= c; this.dirty = true; if (w < 4) { const o = s.d[w]; s.d[w]++; return { i, w, lv: o + 1, first: !o, fresh: w === 0 && !o, mile: mile(o + 1) > mile(o) }; } const o = s.k[w - 4]; s.k[w - 4]++; return { i, w, lv: o + 1, first: !o, mile: true }; }
  // the most useful thing this stall can buy right now, if it is worth pressing at all
  best(i, any) { let b = -1, bv = Infinity; for (let w = 0; w < 8; w++) if (this.open(i, w) && !this.top(i, w)) { const c = this.cost(i, w); if (!any && c > this.money) continue; const p = (c + (any ? 0 : this.money * 0.12)) / this.worth(i, w); if (p < bv) { bv = p; b = w; } } return [b, bv]; }
  landCost(d) { return OPEN[d]; }
  buyLand(d) { if (this.land[d] || this.money < OPEN[d]) return 0; this.money -= OPEN[d]; this.land[d] = true; this.dirty = true; return 1; }
  canLand(d) { return !this.land[d] && d > 0 && this.land[d - 1] && this.st.filter((s, i) => ST[i].d === d - 1 && s.d[0]).length >= 3; }
  bigCost(d) { return BIGS[d].c0 * pow(BIGS[d].g, this.big[d]); }
  buyBig(d) { if (!this.land[d] || this.big[d] >= BIGS[d].max) return 0; const c = this.bigCost(d); if (this.money < c) return 0; this.money -= c; this.dirty = true; return ++this.big[d]; }
  townCost(t) { return t[5] * pow(t[6], this.town[t[0]]); }
  buyTown(t) { if (this.town[t[0]] >= t[3]) return 0; const c = this.townCost(t); if (this.money < c) return 0; this.money -= c; this.dirty = true; return ++this.town[t[0]]; }
  handCost(h) { const l = this.hand[h[0]]; return max(20, this.base * h[4]) * pow(h[5], l) / pow(1.32, l); }
  buyHand(h) { if (this.hand[h[0]] >= h[3]) return 0; const c = this.handCost(h); if (this.money < c) return 0; this.money -= c; return ++this.hand[h[0]]; }
  buyEver(h) { const l = this.ever[h[0]], c = h[4](l); if (l >= h[3] || this.fame < c) return 0; this.fame -= c; this.dirty = true; return ++this.ever[h[0]]; }
  get away() { return 0.5 + this.hand.night * 0.1; }
  get pay() { return 8 + this.finds + this.count + this.big.reduce((a, b) => a + b, 0); }
  again() { this.fame += this.pay; this.life++; this.st = ST.map(() => ({ d: [0, 0, 0, 0], k: [0, 0, 0, 0] })); this.land = DIST.map((_, i) => i === 0); this.big = DIST.map(() => 0); for (const t of TOWN) this.town[t[0]] = 0; for (const h of HANDS) this.hand[h[0]] = Math.floor(this.hand[h[0]] / 2); this.money = 60 + SEED[this.ever.seed]; this.total = 0; this.dirty = true; }
  save() { return { st: this.st.map(s => [...s.d, ...s.k]), land: this.land.map(v => +v), big: this.big, town: this.town, hand: this.hand, ever: this.ever, got: this.got, fame: this.fame, life: this.life, money: this.money, total: this.total, time: this.time }; }
  load(s) { this.boost = 1; this.boostT = 0; this.hot = -1; this.hotT = 0; (s.st || []).forEach((a, i) => { if (this.st[i]) this.st[i] = { d: a.slice(0, 4), k: a.slice(4, 8) }; }); this.land = DIST.map((_, i) => !!(s.land || [1])[i]); this.big = DIST.map((_, i) => (s.big || [])[i] || 0); for (const k of ['town', 'hand', 'ever']) for (const i in this[k]) this[k][i] = s[k] && s[k][i] || 0; this.got = s.got || {}; for (const k of ['fame', 'life', 'money', 'total', 'time']) this[k] = s[k] || 0; this.dirty = true; }
}
root.Fair = { DIST, ST, KITS, TOWN, BIGS, OPEN, HANDS, FOREVER, FINDS, ALL, LAD, LAST, AT, place, Eco, mile, MILE, NEXT, DW, SEED };
if (typeof module !== 'undefined' && module.exports) module.exports = root.Fair;
})(typeof window !== 'undefined' ? window : globalThis);
