// 一粒灰塵: every number and every word. No pictures in here, so a robot can play it too.
(function (root) {
'use strict';
const min = Math.min, max = Math.max, pow = Math.pow;
const MILE = [10, 25, 50, 75, 100, 150, 200, 300, 400, 500], mile = l => { let m = 1; for (const k of MILE) if (l >= k) m *= 2; return m; };
// ---- eight stages, each with its own row of small upgrades: id, name, what you will see
const STAGES = [
  { n: '灰塵', ups: [['pull', '引力', '灰塵從更遠的地方飛過來'], ['fluff', '棉絮', '身上越來越毛'], ['hair', '貓毛', '橘色的，到處都是'], ['crumb', '餅乾屑', '黏上有巧克力豆的那種'], ['zap', '靜電', '劈啪！'], ['glit', '亮片', '轉起來閃閃發亮'], ['thread', '線頭', '彩色的線繞在身上'], ['sun', '陽光', '光越亮，看得到的灰塵越多'], ['sugar', '糖粒', '排成一圈繞著你']] },
  { n: '石頭', ups: [['peb', '小石頭', '撞上來就黏住'], ['spin', '自轉', '越轉越快'], ['iron', '鐵砂', '一閃一閃的'], ['meteor', '隕石', '帶著火砸下來'], ['cryst', '水晶', '從身上長出來'], ['moss', '苔蘚', '慢慢變綠'], ['belt', '石頭海', '旁邊的石頭越來越多'], ['gold', '金礦', '裂縫裡透出金光'], ['fossil', '化石', '好久以前的貝殼']] },
  { n: '小行星', ups: [['comet', '彗星', '拖著長長的冰尾巴'], ['lava', '岩漿', '裂開來，噴得高高的'], ['moon', '小月亮', '抓來繞著你'], ['ice', '冰帽', '兩頭結冰'], ['core', '地核', '裡面燒得越來越紅'], ['field', '磁場', '一圈一圈的光'], ['base', '太空基地', '有人住進來了'], ['rover', '挖礦車', '在你身上開來開去'], ['rub', '碎石環', '撞碎的都留在旁邊']] },
  { n: '行星', ups: [['air', '大氣', '開始有雲'], ['sea', '海洋', '下了一百萬年的雨'], ['tree', '森林', '一棵一棵冒出來'], ['flower', '花田', '粉紅色和黃色'], ['beast', '動物', '恐龍、長頸鹿、企鵝'], ['whale', '鯨魚', '會跳出海面'], ['town', '村莊', '有人蓋房子'], ['city', '城市', '晚上會開燈'], ['park', '遊樂場', '摩天輪、風車、燈塔'], ['rocket', '火箭', '一直飛上去']] },
  { n: '巨行星', ups: [['ring', '光環', '幾千顆碎冰'], ['storm', '大風暴', '比地球還大的颱風'], ['bolt', '閃電', '雲裡面一直閃'], ['moons', '衛星', '越抓越多'], ['aurora', '極光', '兩頭會發綠光'], ['dia', '鑽石雨', '真的會下鑽石'], ['fleet', '飛船隊', '排隊來參觀'], ['sky', '浮空城', '飄在雲上面'], ['cloud', '雲帶', '一條一條更鮮豔']] },
  { n: '恆星', ups: [['fuse', '核融合', '點燃了！'], ['abelt', '小行星帶', '幾千顆石頭圍成一圈'], ['flare', '閃焰', '甩出好長的火舌'], ['dark', '黑子', '臉上長斑'], ['corona', '日冕', '光芒射得更遠'], ['swarm', '彗星群', '一顆接一顆飛過來'], ['sail', '太陽帆', '靠陽光前進的船'], ['dyson', '戴森球', '用板子把你包起來'], ['wind', '太陽風', '吹得到處都是']] },
  { n: '黑洞', ups: [['disk', '吸積盤', '掉進去之前會發光'], ['jet', '噴流', '從兩頭噴出去'], ['lens', '重力透鏡', '後面的星星都彎了'], ['eat', '吃星星', '吃得更快'], ['photon', '光子環', '光繞著你跑'], ['wave', '時空漣漪', '空間在晃'], ['twin', '雙黑洞', '多了一個伴'], ['haw', '霍金輻射', '其實你也會漏'], ['lost', '失物招領', '不見的襪子都在這']] },
  { n: '銀河', ups: [['stars', '星星', '一次收集一萬顆'], ['arms', '旋臂', '排成漂亮的漩渦'], ['dwarf', '小星系', '連星系都被你吸來'], ['neb', '星雲', '粉紅色的雲'], ['nova', '超新星', '砰！'], ['halo', '暗物質', '看不見，但是很重'], ['glob', '星團', '一團一團的'], ['lane', '塵埃帶', '黑黑的那幾條'], ['quasar', '類星體', '中間亮到刺眼']] }
];
const UPS = []; STAGES.forEach((s, i) => s.ups.forEach(([id, n, d], k) => UPS.push({ id, n, d, s: i, k, i: UPS.length }))); const ID = {}; UPS.forEach(u => { ID[u.id] = u; });
const NEEDS = [0, 0, 0, 8, 20, 36, 56, 80, 108, 138];
const R = 2.02, Q = 1.93, G = 1.13; UPS.forEach(u => { u.c0 = 8 * pow(R, u.i); u.inc = 0.5 * pow(Q, u.i); });
// ---- things stuck on you that can be tended one by one
const SPOTS = [['鈕扣', '迴紋針', '圖釘', '瓶蓋', '紅豆', '髮夾', '星星貼紙', '硬幣'], ['紫水晶', '藍水晶', '綠水晶', '粉晶', '大貝殼', '恐龍骨頭', '金塊', '鐵塊'], ['火山口', '溫泉', '冰洞', '礦坑', '天文台', '溫室', '停機坪', '大望遠鏡'], ['恐龍谷', '企鵝灣', '花海', '燈塔島', '大雪山', '雨林', '綠洲', '古城'], ['冰月亮', '火山月亮', '森林月亮', '沙子月亮', '海洋月亮', '城市月亮', '起司月亮', '水晶月亮'], ['水星', '金星', '藍星', '紅星', '木星', '土星', '海王星', '冰星'], ['紅巨星', '藍巨星', '白矮星', '中子星', '流浪行星', '雙星', '脈衝星', '棕矮星'], ['玫瑰星雲', '鷹星雲', '貓眼星雲', '馬頭星雲', '蟹狀星雲', '海鷗星雲', '老鷹星團', '獵戶星雲']];
const SMAX = 5;
// ---- a finger is worth training as well: id, name, words, highest level, first price in seconds of income, growth
const HANDS = [['fist', '手勁', l => `點一下抵 ${(0.5 + l * 0.25).toFixed(2)} 秒`, 40, 12, 1.55], ['crit', '暴擊率', l => `${5 + l * 2}% 會暴擊`, 20, 16, 1.6], ['big', '暴擊倍數', l => `暴擊時 ×${5 + l}`, 25, 22, 1.6], ['more', '一次多丟', l => `一次丟 ${1 + l} 顆`, 7, 40, 2.6], ['combo', '連擊', l => `一直點最多 ×${(1.5 + l * 0.25).toFixed(2)}`, 14, 30, 1.8], ['help', '小幫手', l => l ? `每秒自己丟 ${l * 0.5} 顆` : '會自己丟石頭', 10, 45, 1.9], ['eye', '好眼力', l => `怪東西多出現 ${l * 25}%`, 8, 35, 2.1], ['catnip', '貓草', l => `太空貓多出現 ${l * 25}%`, 8, 35, 2.1], ['night', '晚上也長', l => `離開時還有 ${50 + l * 10}%`, 5, 60, 2.6]];
// ---- odd things that drift by: id, name, one line
const FINDS = [
  [['bubble', '泡泡', '誰在洗碗？', 'fly'], ['feather', '羽毛', '枕頭破了一個洞。', 'fly'], ['ladybug', '瓢蟲', '牠以為你是一朵雲。', 'tiny'], ['dandy', '蒲公英', '也是用飄的，同行。', 'orbit'], ['spider', '小蜘蛛', '牠說只是路過。', 'hang'], ['plane', '紙飛機', '上面寫著一題數學，答案是錯的。', 'fly']],
  [['screw', '螺絲', '不知道從哪裡掉下來的，希望不重要。', 'tiny'], ['wrench', '扳手', '找了三百年，終於找到了。', 'orbit'], ['glove', '太空手套', '只有左手。', 'fly'], ['can', '鮪魚罐頭', '太空貓的。', 'bottom'], ['alien', '外星蛋', '搖一搖有聲音。', 'tiny'], ['saucer', '迷你飛碟', '駕駛只有兩公分高。', 'orbit']],
  [['walker', '漂流太空人', '他說他在散步。', 'orbit'], ['chest', '藏寶箱', '裡面是另一個比較小的藏寶箱。', 'bottom'], ['bottle', '漂流瓶', '信上寫：如果你撿到，麻煩丟回去。', 'fly'], ['robot', '掃地機器人', '掃了四十億年，還沒掃完。', 'tiny'], ['fridge', '冰箱', '打開還是冷的。', 'dark'], ['chair', '一張椅子', '坐著看風景剛剛好。', 'top']],
  [['snowman', '雪人', '在赤道，還沒融化。', 'tiny'], ['nessie', '水怪', '牠說牠只是在游泳。', 'wet'], ['moai', '石像', '不知道在看哪裡。', 'dark'], ['hut', '香菇屋', '門很小，裡面很大。', 'tiny'], ['abduct', '被抓走的牛', '牠看起來不太在意。', 'near'], ['santa', '雪橇', '十二月的時候特別忙。', 'orbit']],
  [['duck', '黃色小鴨', '這個浴缸有點大。', 'orbit'], ['gem', '大鑽石', '在這裡跟下雨一樣便宜。', 'fly'], ['letter', '一封信', '收件人：住在光環第三圈的你。', 'orbit'], ['hotair', '熱氣球', '飛太高了，下不去。', 'top'], ['couch', '沙發', '有人把客廳搬來了。', 'dark'], ['fish', '烤魚', '太空貓找這個找很久了。', 'fly']],
  [['friedegg', '荷包蛋', '煎了八分鐘，正好是光跑到地球的時間。', 'orbit'], ['phoenix', '火鳥', '牠覺得這裡溫度剛好。', 'near'], ['potato', '烤番薯', '小心燙。', 'near'], ['shades', '太陽眼鏡', '給太陽戴的。', 'face'], ['popsicle', '冰棒', '快！', 'fly'], ['kite', '風箏', '太陽風很適合放風箏。', 'orbit']],
  [['sock', '一隻襪子', '原來洗衣機通到這裡。', 'orbit'], ['umbrella', '雨傘', '上次借你的那把。', 'near'], ['pen', '原子筆', '還有水，不敢相信。', 'fly'], ['key', '鑰匙', '你家的。', 'orbit'], ['phones', '耳機', '只剩右耳。', 'orbit'], ['clock', '鬧鐘', '在這裡，一分鐘要等七年。', 'near']],
  [['c_cat', '貓座', '一直看著你。', 'sky'], ['c_whale', '鯨魚座', '背上好像有一座城市。', 'sky'], ['c_boba', '珍奶座', '七顆珍珠，連起來就是。', 'sky'], ['c_chick', '雞排座', '比臉還大。', 'sky'], ['c_dino', '恐龍座', '最後還是上了天。', 'sky'], ['c_dust', '灰塵座', '只有一顆星。就是你。', 'sky']]
];
const ALL = []; FINDS.forEach((f, s) => f.forEach(([id, n, t, w]) => ALL.push({ id, n, t, w, s })));
// ---- what stays after the sneeze: id, name, words, highest level, price in cat hairs
const FOREVER = [['root', '底子', l => `所有東西 ×${pow(1.6, l).toFixed(1)}`, 12, l => 3 + l * 3], ['head', '起跑', l => l ? `一開始就有 ${l * 5} 級引力` : '一開始就比較大', 6, l => 2 + l * 2], ['paw', '貓掌', l => `點一下 ×${pow(1.8, l).toFixed(1)}`, 8, l => 3 + l * 2], ['book', '收藏癖', l => `每個收藏多 ${2 * l}%`, 5, l => 4 + l * 4], ['auto', '懶人按鈕', l => l ? `每 ${max(0.4, 3 - l * 0.5).toFixed(1)} 秒自己買一個` : '自己買最便宜的', 5, l => 5 + l * 4], ['luck', '貓的祝福', l => `星塵雨多 ${l * 4} 秒`, 6, l => 3 + l * 2]];

// ---- how heavy: name, kilograms, model that flies in when you get there
const LAD = [['一粒灰塵', 1e-9], ['一粒鹽', 6e-8, 'salt'], ['一粒沙', 1.4e-6, 'sand'], ['一粒米', 2.5e-5, 'rice'], ['一顆乒乓球', 2.7e-3, 'pong'], ['一顆雞蛋', 0.06, 'egg'], ['一隻貓', 4.5, 'cat'], ['一個人', 65, 'man'], ['一台小汽車', 1300, 'car'], ['一隻大象', 5e3, 'elephant'], ['一隻藍鯨', 1.5e5, 'whale'], ['一座台北 101', 7e8, 'tower101'], ['古夫金字塔', 5.9e9, 'pyramid'], ['哈雷彗星', 2.2e14, 'ice'], ['火星的小衛星', 1.07e16], ['穀神星', 9.4e20], ['月球', 7.35e22], ['火星', 6.4e23], ['地球', 5.97e24], ['海王星', 1.02e26], ['土星', 5.68e26], ['木星', 1.9e27], ['最小的恆星', 1.6e29], ['太陽', 1.99e30], ['參宿四', 3.3e31], ['一千顆太陽', 2e33], ['銀河中心的黑洞', 8.5e36], ['M87 黑洞', 1.3e40], ['三角座星系', 1e41], ['大麥哲倫雲', 2.7e41], ['半個銀河系', 1.25e42], ['整個銀河系', 2.5e42]];
const START = [0, 4, 9, 14, 19, 22, 25, 28], LAST = LAD.length - 1;
// how many upgrades must have been bought by each rung: the ladder follows what you do, not only what you wait for
const AT = [0,95.8,696,5270,342000,16000000,344000000,4130000000,15800000000,42900000000,635000000000,23200000000000,111000000000000,272000000000000,550000000000000,41300000000000000,1500000000000000000,6870000000000000000,26800000000000000000,71700000000000000000,5.83e+21,1.26e+23,4.59e+23,8.48e+25,1.7e+27,4.75e+27,8.49e+29,1.44e+31,3.74e+31,8.13e+33,1.33e+35,4.63e+35];
const place = t => { let i = 0; while (i < LAST && t >= AT[i + 1]) i++; const p = i >= LAST ? 1 : (Math.log(t + 5) - Math.log(AT[i] + 5)) / (Math.log(AT[i + 1] + 5) - Math.log(AT[i] + 5)); return [i, min(1, max(0, p))]; };
const stageOf = i => { let s = 0; for (let k = 0; k < START.length; k++) if (i >= START[k]) s = k; return s; };

class Eco {
  constructor() { this.lv = {}; UPS.forEach(u => { this.lv[u.id] = 0; }); this.sp = STAGES.map(() => new Array(8).fill(0)); this.hand = {}; HANDS.forEach(h => { this.hand[h[0]] = 0; }); this.ever = {}; FOREVER.forEach(h => { this.ever[h[0]] = 0; }); this.got = {}; this.hairs = 0; this.life = 0; this.money = 30; this.total = 0; this.boost = 1; this.boostT = 0; this.time = 0; this.stage = 0; this.buys = 0; this.dirty = true; }
  get spots() { let n = 0; for (const s of this.sp) for (const v of s) n += v; return n; }
  get finds() { return Object.keys(this.got).length; }
  get mul() { return pow(1.07, this.spots) * (1 + this.finds * (0.04 + this.ever.book * 0.02)) * pow(1.6, this.ever.root) * pow(2, this.life); }
  inc(u, l = this.lv[u.id]) { return u.inc * l * mile(l); }
  get rate() { if (this.dirty) { let s = 0; for (const u of UPS) if (this.lv[u.id]) s += this.inc(u); this._r = s * this.mul; this.dirty = false; } return this._r * this.boost; }
  cost(u, l = this.lv[u.id]) { return u.c0 * pow(G, l); }
  // the first three of a stage are always there; the rest appear as you buy
  open(u) { if (u.s > this.stage) return false; if (u.s < this.stage || u.k < 3) return true; let n = 0; for (const [id] of STAGES[u.s].ups) n += this.lv[id]; return n >= NEEDS[u.k]; }
  spotCost(s, i) { const l = this.sp[s][i], u = STAGES[s].ups[4]; return ID[u[0]].c0 * pow(3.7, l) * (1 + i * 0.3); }
  handCost(h) { const l = this.hand[h[0]]; return max(20, this.base * h[4]) * pow(h[5], l) / pow(1.32, l); }
  get base() { return max(1, this.rate / this.boost); }
  get tapBase() { return max(1, this.base * (0.5 + this.hand.fist * 0.25) * 0.28) * pow(1.8, this.ever.paw); }
  gain(v) { this.money += v; this.total += v; }
  tick(dt) { this.time += dt; if (this.boostT > 0 && (this.boostT -= dt) <= 0) { this.boost = 1; } this.gain(this.rate * dt); }
  buy(u) { const c = this.cost(u); if (this.money < c || !this.open(u)) return null; const o = this.lv[u.id]; this.money -= c; this.lv[u.id]++; this.buys++; this.dirty = true; return { u, lv: o + 1, first: !o, mile: mile(o + 1) > mile(o) }; }
  save() { return { lv: this.lv, sp: this.sp, hand: this.hand, ever: this.ever, got: this.got, hairs: this.hairs, life: this.life, money: this.money, total: this.total, time: this.time, buys: this.buys }; }
  load(s) { for (const k of ['lv', 'hand', 'ever']) for (const i in this[k]) this[k][i] = s[k] && s[k][i] || 0; this.sp = this.sp.map((r, i) => r.map((_, j) => s.sp && s.sp[i] && s.sp[i][j] || 0)); this.got = s.got || {}; for (const k of ['hairs', 'life', 'money', 'total', 'time', 'buys']) this[k] = s[k] || 0; this.stage = stageOf(place(this.total)[0]); this.dirty = true; }
  get away() { return 0.5 + this.hand.night * 0.1; }
  buyEver(h) { const l = this.ever[h[0]], c = h[4](l); if (l >= h[3] || this.hairs < c) return 0; this.hairs -= c; this.dirty = true; return ++this.ever[h[0]]; }
  buySpot(s, i) { const c = this.spotCost(s, i); if (this.sp[s][i] >= SMAX || this.money < c) return 0; this.money -= c; this.sp[s][i]++; this.dirty = true; return this.sp[s][i]; }
  buyHand(h) { if (this.hand[h[0]] >= h[3]) return 0; const c = this.handCost(h); if (this.money < c) return 0; this.money -= c; return ++this.hand[h[0]]; }
  // hairs for a sneeze
  get worth() { let full = 0; for (const s of this.sp) for (const v of s) if (v >= SMAX) full++; return 6 + this.finds + full; }
  sneeze() { this.hairs += this.worth; this.life++; for (const u of UPS) this.lv[u.id] = 0; this.sp = STAGES.map(() => new Array(8).fill(0)); for (const h of HANDS) this.hand[h[0]] = Math.floor(this.hand[h[0]] / 2); this.money = 30; this.total = 0; this.stage = 0; this.lv.pull = this.ever.head * 5; this.dirty = true; }
}
root.Dust = { STAGES, UPS, ID, SPOTS, SMAX, HANDS, FINDS, ALL, FOREVER, LAD, START, LAST, AT, place, stageOf, Eco, mile, MILE, NEEDS };
if (typeof module !== 'undefined' && module.exports) module.exports = root.Dust;
})(typeof window !== 'undefined' ? window : globalThis);
