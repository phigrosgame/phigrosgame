// 空島, the fine version: every number and every word of the city. What counts now is how many people live here.
(function (root) {
'use strict';
const min = Math.min, max = Math.max, pow = Math.pow, abs = Math.abs;
const GW = 36, GH = 36, G = 3, NEED = [0, 0, 4, 6, 8, 11], TOP = 5; // a level is worth three times the one before; how many points it takes to get there
// ---- the islands. . grass  t trees  w water  o ore  f good soil  s hot spring  r ruins
const ISLES = [
  { n: '草原島', x: 12, z: 12, m: ['  .tt..ff.  ', ' ..tt.fff.. ', 'w....t.ff..t', 'ww........tt', '.ww........t', '..ww........', '...w........', '...ww.......', 'oo..ww...t..', 'ooo..ww.ttt.', ' o....w..t. ', '  ....w...  '] },
  { n: '森林島', x: 14, z: 1, at: [3, 7], bridge: [[17, 9], [17, 10], [17, 11]], m: ['  ttt.  ', ' ttt.tt ', 'tt.ff.tt', '..fff..t', '..ff.s..', 'tt....tt', ' tt..tt ', '  t..t  '] },
  { n: '礦山島', x: 1, z: 14, at: [7, 3], bridge: [[9, 17], [10, 17], [11, 17]], m: ['  oo..  ', ' ooo.t. ', 'oo.o..t.', 'o.......', '.o.oo...', '..ooo.t.', ' ..o..t ', '  ....  '] },
  { n: '湖島', x: 27, z: 14, at: [0, 4], bridge: [[24, 18], [25, 18], [26, 18]], m: ['  ....  ', ' ..ww.. ', '..wwww..', '..wwwws.', '...www..', '.s..w...', ' ...... ', '  .t..  '] },
  { n: '花田島', x: 14, z: 27, at: [4, 0], bridge: [[18, 24], [18, 25], [18, 26]], m: ['  ....  ', ' ffff.. ', 'ffff..t.', 'fff..www', 'ff..ww..', 'f...w.ff', ' ..ww.f ', '  .w..  '] },
  { n: '遺跡島', x: 1, z: 1, at: [7, 3], via: 1, bridge: [[9, 4], [10, 4], [11, 4], [12, 4], [13, 4]], m: ['  r..r  ', ' ..oo.. ', 'r.o..o.r', '........', '..s..r..', 'r......r', ' t.rr.t ', '  ....  '] }
];
// ---- what can be built. like: who gives it points -> [points, how far, how many count]
const TY = {
  house: { n: '住宅', g: 'R', base: 2, like: { park: [2, 2, 2], tree: [1, 1, 3], shop: [1, 2, 3], school: [3, 3, 1], water: [2, 1, 1], clinic: [2, 4, 1], station: [2, 3, 1], fire: [1, 4, 1], police: [1, 4, 1], temple: [1, 3, 1], lib: [2, 3, 1], zoo: [3, 4, 1], stad: [2, 4, 1], wheel: [3, 4, 1], uni: [2, 4, 1], fac: [-2, 2, 3], port: [-2, 2, 1] } },
  shop: { n: '商店', g: 'C', base: 1, like: { house: [1, 2, 6], office: [1, 2, 3], hotel: [1, 2, 2], shop: [1, 1, 2], station: [3, 3, 1], police: [2, 4, 1], tree: [1, 1, 1], mall: [3, 3, 1], stad: [2, 4, 1], wheel: [2, 4, 1], zoo: [2, 4, 1], fac: [-1, 1, 2] } },
  farm: { n: '農田', g: 'I', base: 2, like: { farm: [1, 1, 4], soil: [3, 0, 1], water: [2, 1, 1], mill: [2, 3, 1], temple: [2, 3, 1], tree: [1, 1, 1], fac: [-2, 2, 2] } },
  fac: { n: '工廠', g: 'I', base: 3, like: { ore: [4, 0, 1], fac: [1, 1, 4], mill: [2, 3, 1], fire: [2, 4, 1], station: [2, 3, 1], port: [3, 4, 1] } },
  office: { n: '辦公室', g: 'I', base: 3, like: { office: [1, 1, 4], station: [3, 3, 1], shop: [1, 2, 3], park: [2, 2, 1], lib: [2, 3, 1], uni: [3, 4, 1], police: [1, 4, 1], fac: [-2, 2, 3] } },
  hotel: { n: '旅館', g: 'C', base: 3, like: { spring: [5, 1, 1], water: [3, 1, 1], ruin: [4, 2, 1], wheel: [4, 4, 1], port: [4, 4, 1], zoo: [3, 4, 1], stad: [2, 4, 1], station: [2, 3, 1], shop: [1, 2, 3], park: [1, 2, 1], fac: [-3, 2, 2] } },
  tree: { n: '花圃', s: 1, free: 1, t: '旁邊的房子會更好' }, park: { n: '公園', s: 1, t: '附近的房子、辦公室都愛' }, school: { n: '學校', s: 1, t: '三格內的房子大加分' }, mill: { n: '風車', s: 1, free: 1, edge: 1, t: '農田和工廠要電，放在島邊風更大' }, fire: { n: '消防局', s: 1, t: '房子安心，工廠更安心' }, station: { n: '車站', s: 1, t: '會有天空列車。商店、辦公室最愛' }, police: { n: '警察局', s: 1, t: '商店最喜歡' }, clinic: { n: '醫院', s: 1, t: '很遠的房子也照顧得到' }, temple: { n: '土地公廟', s: 1, t: '農田最靈' }, lib: { n: '圖書館', s: 1, t: '房子和辦公室都喜歡安靜' },
  zoo: { n: '動物園', s: 1, w: 2, t: '四格內大家都開心' }, mall: { n: '百貨公司', s: 1, w: 2, t: '把客人帶給旁邊的商店' }, stad: { n: '體育館', s: 1, w: 2, t: '散場後附近都是人' }, wheel: { n: '遊樂園', s: 1, w: 2, t: '旅館最想蓋在旁邊' }, uni: { n: '大學', s: 1, w: 2, t: '辦公室要人才' }, port: { n: '飛船港', s: 1, w: 2, t: '遊客和貨都從這裡來，有點吵' }, dome: { n: '天文台', s: 1, w: 2, all: 0.25, t: '全城多賺 25%' }, lift: { n: '太空電梯', s: 1, w: 2, all: 0.5, t: '全城多賺一半' }
};
const ORDER = ['house', 'shop', 'farm', 'tree', 'park', 'fac', 'school', 'mill', 'fire', 'office', 'station', 'police', 'clinic', 'hotel', 'temple', 'lib', 'zoo', 'mall', 'stad', 'wheel', 'uni', 'port', 'dome', 'lift'], ZONE = ['house', 'shop', 'farm', 'fac', 'office', 'hotel'];
for (const k of ORDER) { const t = TY[k]; t.id = k; t.w = t.w || 1; t.to = []; } for (const k of ZONE) for (const s in TY[k].like) if (TY[s]) TY[s].to.push([k, ...TY[k].like[s]]);
const RADIUS = k => max(0, ...TY[k].to.map(a => a[2]));
// ---- how many people live here: one new thing at every step
/*CAL*/const POPS = [0, 20, 60, 250, 900, 3500, 14000, 40000, 90000, 170000, 280000, 420000, 700000, 1300000, 2500000, 4500000, 7000000, 11000000, 15000000, 19000000, 23000000, 28000000];/*END*/
const RANK = ['一塊空地', '兩三戶人家', '小村子', '村莊', '大村莊', '小鎮', '熱鬧的小鎮', '大鎮', '小城', '小城市', '城市', '大城市', '很擠的城市', '都市', '大都市', '超級都市', '首都', '巨大都市', '夢想都市', '未來都市', '天空之都', '傳說的空島'], LAD = RANK.map((n, i) => [n, POPS[i]]), LAST = LAD.length - 1;
const OPENS = [['house'], ['shop'], ['farm', 'tree'], ['park'], ['fac'], ['school'], ['mill'], ['fire'], ['office'], ['station'], ['police'], ['clinic'], ['hotel'], ['temple'], ['lib'], ['zoo'], ['mall'], ['stad', 'wheel'], ['uni'], ['port'], ['dome'], ['lift']];
// ---- upgrades for one kind of building: name, one line
const BETTER = {
  house: [['陽台', '可以種番茄'], ['電梯', '不用再爬樓梯'], ['太陽能板', '電費變成零'], ['歡迎寵物', '貓可以當房東']],
  shop: [['大招牌', '遠遠就看得到'], ['外送', '不用出門'], ['集點卡', '再買一杯就送'], ['開整晚', '半夜也有人']],
  farm: [['灑水器', '早上會有彩虹'], ['拖拉機', '一天的事一小時做完'], ['稻草人', '麻雀還是不怕'], ['溫室', '冬天也有草莓']],
  fac: [['輸送帶', '東西自己會走'], ['機器手臂', '不會喊累'], ['濾網', '煙變少了'], ['夜班', '燈整晚亮著']],
  office: [['咖啡機', '開會前先一杯'], ['快速網路', '檔案一下就到'], ['午睡室', '下午反而更快'], ['空中花園', '在四十樓種樹']],
  hotel: [['早餐', '吃到飽'], ['泳池', '在邊邊上，有點可怕'], ['夜景房', '整座城市都在下面'], ['接送', '一下船就到']]
}, BMAX = 25, BUP = 0.3, BNEED = [2, 5, 9, 14];
// ---- for the whole city: id, name, one line, levels, +% each
const CITY = [['lamp', '路燈', '晚上路也是亮的', 12, 0.06], ['green', '路樹', '每條路都有樹蔭', 12, 0.06], ['bus', '公車', '一班一班開', 10, 0.07], ['bike', '腳踏車', '大家慢慢騎', 10, 0.07], ['clean', '垃圾車', '唱歌的那種', 10, 0.08], ['kite', '熱氣球', '從天上看自己家', 10, 0.08], ['ship', '飛船', '在島和島之間慢慢飄', 10, 0.09], ['fire', '煙火', '每天晚上都放', 10, 0.1]];
const HANDS = [['tap', '加油', l => `點一下賺的錢 +${l * 50}%`, 40, 14, 1.55], ['rent', '收租', l => `硬幣泡泡 ×${(1 + l * 0.25).toFixed(2)}`, 25, 20, 1.6], ['wish', '許願', l => `完成願望多拿 ${l * 20}%`, 20, 24, 1.65], ['fast', '泡泡機', l => `泡泡多 ${l * 15}%`, 12, 30, 1.9], ['road', '修路', l => `路好走，全部收入 +${l * 4}%`, 20, 40, 1.7], ['eye', '好眼力', l => `每個小故事再多賺 ${(l * 0.5).toFixed(1)}%`, 12, 40, 1.8], ['whale', '鯨魚餅乾', l => `小鯨魚多來 ${l * 25}%`, 8, 35, 2.1], ['night', '半夜也賺', l => `離開時還有 ${50 + l * 10}%`, 5, 60, 2.6]];
const FOREVER = [['fame', '老市長', l => `所有收入 ×${pow(1.6, l).toFixed(1)}`, 12, l => 3 + l * 3], ['seed', '本錢', l => l ? `一開始就有很多錢（${l} 級）` : '一開始有多一點錢', 6, l => 2 + l * 2], ['folk', '好名聲', l => `每間住的人 ×${pow(1.5, l).toFixed(1)}`, 8, l => 3 + l * 2], ['album', '相簿', l => `每個小故事多 ${3 + l * 2}%`, 5, l => 4 + l * 4], ['auto', '助理', l => l ? `每 ${max(0.5, 3 - l * 0.5).toFixed(1)} 秒自己升一棟` : '會自己幫房子升級', 5, l => 5 + l * 4], ['whale', '鯨魚的朋友', l => `鯨魚的禮物多 ${l * 4} 秒`, 6, l => 3 + l * 2]];
// ---- small stories that only happen when the right things stand together: id, name, one line, the hint, where to look, when
const TALES = [
  { n: '巷子裡', items: [
    ['cat', '巷口的貓', '牠說這條巷子是牠的。', '一條走到底就沒路的小巷，盡頭三面都是住宅。', 'house', (e, b) => e.deadEnd(b)],
    ['quilt', '曬棉被', '太陽一出來，整條街都是棉被。', '三間住宅排成一排。', 'house', (e, b) => (e.is(b.x - 1, b.z, 'house') && e.is(b.x + 1, b.z, 'house')) || (e.is(b.x, b.z - 1, 'house') && e.is(b.x, b.z + 1, 'house'))],
    ['stay', '不搬就是不搬', '他說他習慣了。', '很高的大樓中間，夾著一間很小的房子。', 'house', (e, b) => b.lv < 3 && e.nb(b, 1, c => c.t === 'house' && c.lv > 3) > 1],
    ['base', '秘密基地', '大人禁止進入。', '一塊花圃，旁邊圍著四間住宅。', 'tree', (e, b) => e.nb(b, 1, 'house') > 3],
    ['noodle', '老麵攤', '老闆記得誰要加蛋。', '一間商店，緊緊靠著四間住宅。', 'shop', (e, b) => e.nb(b, 1, 'house') > 3],
    ['boat', '紙船比賽', '每年都是同一個人贏。', '學校蓋在水邊。', 'school', (e, b) => e.by(b, 'w')]] },
  { n: '公園裡', items: [
    ['dance', '土風舞', '音樂準時六點開始。', '公園旁邊緊靠著四間住宅。', 'park', (e, b) => e.nb(b, 1, 'house') > 3],
    ['swing', '盪鞦韆的上班族', '他說再盪五分鐘就回去。', '公園旁邊就是辦公室。', 'park', (e, b) => e.nb(b, 1, 'office') > 0],
    ['ball', '假日球賽', '日班對夜班，三比三。', '公園旁邊就是工廠。', 'park', (e, b) => e.nb(b, 1, 'fac') > 0],
    ['fish', '公園釣客', '桶子是空的，心情很好。', '公園蓋在水邊。', 'park', (e, b) => e.by(b, 'w')],
    ['picnic', '大野餐', '螞蟻也來了。', '兩座公園連在一起。', 'park', (e, b) => e.nb(b, 1, 'park') > 0],
    ['sun', '曬太陽', '醫生說每天要曬十五分鐘。', '公園離醫院只有兩步。', 'park', (e, b) => e.nb(b, 2, 'clinic') > 0]] },
  { n: '上班下班', items: [
    ['lunch', '便當大隊', '排骨飯二十個。', '一間商店，附近有三間工廠。', 'shop', (e, b) => e.nb(b, 2, 'fac') > 2],
    ['donut', '甜甜圈', '他說只是剛好經過。', '警察局旁邊有商店。', 'police', (e, b) => e.nb(b, 1, 'shop') > 0],
    ['sale', '特賣會', '她搶到一個枕頭。', '百貨公司離車站很近。', 'mall', (e, b) => e.nb(b, 3, 'station') > 0],
    ['nap', '打呼聲', '圖書館裡唯一吵的人。', '圖書館旁邊就是辦公室。', 'lib', (e, b) => e.nb(b, 1, 'office') > 0],
    ['band', '十字路口的樂團', '紅燈一亮就開始唱。', '一個十字路口，旁邊有三間商店。', 'shop', (e, b) => e.cross(b, 'shop', 3)],
    ['late', '不關的燈', '整棟樓只剩他一個。', '最高級的辦公室。', 'office', (e, b) => b.lv > 4]] },
  { n: '鄉下', items: [
    ['circle', '麥田圈', '今天早上就在那裡了。', '風車旁邊有三塊農田。', 'mill', (e, b) => e.nb(b, 2, 'farm') > 2],
    ['scare', '會動的稻草人', '昨天明明面對另一邊。', '一塊農田，四周還有四塊農田。', 'farm', (e, b) => e.nb(b, 1, 'farm') > 3],
    ['cow', '太空牛', '牠只是想看看。', '農田旁邊有飛船港或太空電梯。', 'farm', (e, b) => e.nb(b, 3, 'port') + e.nb(b, 3, 'lift') > 0],
    ['duck', '過馬路的鴨子', '全部的車都停下來等。', '農田在水邊，旁邊又有路。', 'farm', (e, b) => e.by(b, 'w') && e.touch(b.x, b.z)],
    ['parade', '廟會', '神明坐轎子出來看稻子。', '土地公廟附近有三塊農田。', 'temple', (e, b) => e.nb(b, 3, 'farm') > 2],
    ['bear', '花圃的熊', '牠只拿蜂蜜，不鬧事。', '花圃旁邊就是樹林。', 'tree', (e, b) => e.by(b, 't') > 1]] },
  { n: '大地方', items: [
    ['trip', '校外教學', '帶了四十個，回來四十一個。', '學校附近有動物園。', 'zoo', (e, b) => e.nb(b, 4, 'school') > 0],
    ['neck', '探頭的長頸鹿', '三樓的人每天跟牠說早安。', '動物園旁邊緊靠著住宅。', 'zoo', (e, b) => e.nb(b, 1, 'house') > 0],
    ['monkey', '泡湯的猴子', '牠們比客人早到。', '旅館旁邊有溫泉。', 'hotel', (e, b) => e.by(b, 's')],
    ['bag', '迷路的行李箱', '輪子自己會走。', '旅館旁邊就是車站。', 'hotel', (e, b) => e.nb(b, 1, 'station') > 0],
    ['ring', '求婚', '在最高的地方問的。', '遊樂園蓋在水邊。', 'wheel', (e, b) => e.by(b, 'w')],
    ['dog', '熱狗大王', '散場前就賣完了。', '體育館旁邊有商店。', 'stad', (e, b) => e.nb(b, 1, 'shop') > 0]] },
  { n: '奇怪的事', items: [
    ['bone', '挖到的東西', '教授三天沒回家。', '大學附近有遺跡，或是礦。', 'uni', (e, b) => e.by(b, 'r', 3) + e.by(b, 'o', 2) > 0],
    ['piano', '半夜的學校', '鋼琴自己響。', '一間學校，附近一間住宅都沒有。', 'school', (e, b) => !e.nb(b, 3, 'house')],
    ['wish', '許願的人', '那天晚上掉了一百顆。', '天文台旁邊什麼都沒有，很暗。', 'dome', (e, b) => !e.nb(b, 1, c => c.t !== 'tree' && c.t !== 'park')],
    ['goose', '圓環的鵝', '誰都不敢趕牠。', '路繞成一圈，中間有花圃或公園。', 'tree', (e, b) => e.ringed(b)],
    ['climb', '爬樓梯的人', '他說快到了。', '蓋好太空電梯。', 'lift', () => true],
    ['whale', '給鯨魚的便當', '有人每天在這裡放一條魚。', '在島最邊邊的公園。', 'park', (e, b) => e.edge[b.z * GW + b.x] > 0]] }
], TALE = []; TALES.forEach((g, i) => g.items.forEach(([id, n, t, clue, on, ok]) => TALE.push({ id, n, t, clue, on, ok, g: i })));
// Nothing has a fixed price tag: when something new appears it costs so many seconds of what the city earns that day.
const PAYS = { shop: 26, farm: 28, fac: 34, office: 40, hotel: 46 }, BACK = 38, PUB = k => k === 'tree' ? 7 : TY[k].w > 1 ? 80 : 30, CSTEP = [2, 3, 5, 7, 9, 11, 13, 15], CPAY = 40;
const GROW = 1.075, SG = 1.6, LVC = 5, LVG = 4.4; // the next one costs more; the same for parks and schools; a level costs this much
const STAR = 1.12, STG = 1.6; // a star: this much more income, and the next one costs this much more
const tidy = v => v < 100 ? Math.round(v) : +v.toPrecision(2);
const SEEDS = [0, 200, 800, 3000, 1e4, 4e4, 2e5];

class Eco {
  constructor() { this.upg = {}; for (const k of ZONE) this.upg[k] = [0, 0, 0, 0]; this.city = {}; CITY.forEach(c => { this.city[c[0]] = 0; }); this.hand = {}; HANDS.forEach(h => { this.hand[h[0]] = 0; }); this.ever = {}; FOREVER.forEach(h => { this.ever[h[0]] = 0; }); this.got = {}; this.tale = {}; this.dug = {}; this.fame = 0; this.life = 0; this.time = 0; this.boost = 1; this.boostT = 0; this.reset(); }
  reset() { this.pr = { house: 10 }; this.un = { house: 0.35 }; this.sv = {}; this.cp = []; this.from = 0; this.goal = 70; this.b0 = 1; this.since = 0; this.tale = {}; this.dug = {}; this.money = 45; this.landP = 260; this.total = 0; this.step = 0; this.peak = 0; this.wished = 0; this.map(); }
  // ---- the ground
  map() {
    const n = GW * GH; this.tile = new Array(n).fill(' '); this.isle = new Int8Array(n).fill(-1); this.cell = new Array(n).fill(null); this.road = new Uint8Array(n); this.plotOf = new Int8Array(n).fill(-1); this.edge = new Uint8Array(n); this.plots = []; this.list = []; this.num = {}; for (const k of ORDER) this.num[k] = 0; this.roads = 0; this.ver = 0; this.dirty = true;
    ISLES.forEach((I, k) => { const h = I.m.length, w = I.m[0].length, pw = w >> 2, base = this.plots.length; for (let b = 0; b < h >> 2; b++) for (let a = 0; a < pw; a++) this.plots.push({ k, a, b, x: I.x + a * 4, z: I.z + b * 4, own: false, i: this.plots.length }); for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { let c = I.m[z][x]; if (c === ' ') continue; if (this.life % 4 && k !== 5) { const fx = this.life & 1, fz = this.life & 2, q = I.m[fz && k === 0 ? h - 1 - z : z][fx && k === 0 ? w - 1 - x : x]; if (k === 0 && q !== ' ' && I.m[z][x] !== ' ') c = q; } const i = (I.z + z) * GW + I.x + x; this.tile[i] = c; this.isle[i] = k; this.plotOf[i] = base + (z >> 2) * pw + (x >> 2); } });
    for (let i = 0; i < n; i++) if (this.isle[i] >= 0) { const x = i % GW, z = i / GW | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Z = z + b; if (X < 0 || Z < 0 || X >= GW || Z >= GH || this.isle[Z * GW + X] < 0) this.edge[i] = 1; } }
    const p = this.plots.find(p => p.k === 0 && p.a === 1 && p.b === 1); p.own = true; this.owned = 1; for (let x = 16; x < 20; x++) if (this.tile[17 * GW + x] !== 'r') this.setRoad(x, 17);
  }
  in(x, z) { return x >= 0 && z >= 0 && x < GW && z < GH; }
  own(x, z) { if (!this.in(x, z)) return false; const p = this.plotOf[z * GW + x]; return p >= 0 && this.plots[p].own; }
  setRoad(x, z, v = 1) { const i = z * GW + x; if (this.road[i] === v) return; if (v !== 2) this.roads += v ? 1 : -1; this.road[i] = v; this.ver++; this.dirty = true; }
  touch(x, z, w = 1) { for (let a = 0; a < w; a++) for (const [X, Z] of [[x + a, z - 1], [x + a, z + w], [x - 1, z + a], [x + w, z + a]]) if (this.in(X, Z) && this.road[Z * GW + X]) return true; return false; }
  free(x, z) { const i = z * GW + x; return this.own(x, z) && !this.cell[i] && !this.road[i]; }
  can(k, x, z) { if (k === 'road') { if (!this.free(x, z)) return false; const c = this.tile[z * GW + x]; return c !== 'r' && c !== 's' && (this.touch(x, z) || this.roads < 1); } const t = TY[k]; for (let b = 0; b < t.w; b++) for (let a = 0; a < t.w; a++) { if (!this.free(x + a, z + b)) return false; const c = this.tile[(z + b) * GW + x + a]; if (c === 'w' || c === 'r' || c === 's') return false; } if (t.free) return true; if (this.touch(x, z, t.w)) return true; if (k === 'farm') for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.in(x + a, z + b)) { const c = this.cell[(z + b) * GW + x + a]; if (c && c.t === 'farm') return true; } return false; }
  // ---- points: what the neighbours are worth
  reach(b, r) { return r + (b && b.lv > 2 && TY[b.t].s ? 1 : 0); }
  around(x, z, w, r, f) { const seen = new Set(); for (let Z = max(0, z - r); Z < min(GH, z + w + r); Z++) for (let X = max(0, x - r); X < min(GW, x + w + r); X++) { const c = this.cell[Z * GW + X]; if (c && !seen.has(c)) { seen.add(c); const dx = max(0, c.x - (x + w - 1), x - (c.x + TY[c.t].w - 1)), dz = max(0, c.z - (z + w - 1), z - (c.z + TY[c.t].w - 1)); f(c, max(dx, dz)); } } }
  // everything that counts for a building of kind k at this spot: { source: [count, points] }
  sum(k, x, z, me) {
    const L = TY[k].like, C = {}, V = {}, i = z * GW + x; let p = TY[k].base; if (!L) return { p: 0, C, N: [] }; const put = (s, n, v) => { if (!n) return; C[s] = [n, v]; p += v; };
    this.around(x, z, 1, 5, (c, d) => { if (c === me) return; const l = L[c.t]; if (!l || d > this.reach(c, l[1])) return; (V[c.t] = V[c.t] || []).push([c, this.soft(c, l[0]) + (l[0] > 0 && TY[c.t].s && c.lv > 1 ? 1 : 0) + (c.t === 'mill' && this.edge[c.z * GW + c.x] ? 1 : 0)]); });
    const N = []; for (const s in V) { const g = V[s].sort((a, b) => b[1] - a[1]).slice(0, L[s][2]); C[s] = [g.length, g.reduce((a, b) => a + b[1], 0)]; N.push(...g); } // only so many of a kind count, and the best ones do
    for (const s in C) p += C[s][1]; let nw = 0, nt = 0, ns = 0, nr = 0; for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { const X = x + a, Z = z + b; if (!this.in(X, Z) || (!a && !b)) continue; const c = this.tile[Z * GW + X], one = abs(a) < 2 && abs(b) < 2, j = Z * GW + X; if (c === 'r') nr++; if (!one) continue; if (c === 'w') nw++; if (c === 's') ns++; if (c === 't' && !this.cell[j] && !this.road[j]) nt++; }
    if (L.water && nw) put('water', 1, L.water[0]); if (L.spring && ns) put('spring', 1, L.spring[0]); if (L.ruin && nr) put('ruin', 1, L.ruin[0]); if (L.tree && nt) { const q = C.tree || (C.tree = [0, 0]), n = min(nt, L.tree[2] - q[0]); if (n > 0) { q[0] += n; q[1] += n * L.tree[0]; p += n * L.tree[0]; } q[2] = nt + (V.tree ? V.tree.length : 0); } if (L.soil && this.tile[i] === 'f') put('soil', 1, L.soil[0]); if (L.ore && this.tile[i] === 'o') put('ore', 1, L.ore[0]);
    return { p, C, N };
  }
  soft(c, v) { return v < 0 && c.t === 'fac' && this.upg.fac[2] >= 5 ? min(0, v + 1) : v; }
  refresh(x, z, w = 1) { this.around(x, z, w, 5, c => { if (!TY[c.t].s) { const q = this.sum(c.t, c.x, c.z, c); c.p = q.p; c.C = q.C; } }); this.ver++; this.dirty = true; }
  // how many points the whole neighbourhood wins if k stands here
  points(k, x, z, skip) {
    const t = TY[k]; let v = 0; const own = t.s ? 0 : this.sum(k, x, z, skip).p; v += own; if (t.to.length) { const e = t.edge && this.edge[z * GW + x] ? 1 : 0; this.around(x, z, t.w, 5, (c, d) => { if (c === skip) return; const L = TY[c.t].like, l = L && L[k]; if (!l || d > l[1]) return; const q = c.C && c.C[k]; if (l[2] === 1) { const n = l[0] + e, o = q ? q[1] : 0; if (l[0] < 0) v += q ? 0 : l[0]; else v += max(0, n - o); } else if (!q || q[0] < l[2]) v += k === 'fac' ? this.soft({ t: 'fac' }, l[0]) : l[0]; }); }
    if (this.tile[z * GW + x] === 't' && t.w === 1) this.around(x, z, 1, 1, c => { const q = c.C && c.C.tree, l = q && TY[c.t].like && TY[c.t].like.tree; if (l && q[2] && q[2] <= l[2] - (k === 'tree' ? 1 : 0)) v -= l[0]; }); return v;
  }
  // ---- questions the stories ask
  is(x, z, t) { const c = this.in(x, z) && this.cell[z * GW + x]; return !!c && c.t === t; }
  nb(b, r, t) { let n = 0; const f = typeof t === 'function' ? t : c => c.t === t; this.around(b.x, b.z, TY[b.t].w, r, (c, d) => { if (c !== b && d <= r && f(c)) n++; }); return n; }
  by(b, ch, r = 1) { let n = 0; const w = TY[b.t].w; for (let z = b.z - r; z < b.z + w + r; z++) for (let x = b.x - r; x < b.x + w + r; x++) { const i = z * GW + x; if (this.in(x, z) && this.tile[i] === ch && !this.cell[i] && (ch === 'w' || !this.road[i])) n++; } return n; }
  arms(x, z) { let n = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.in(x + a, z + b) && this.road[(z + b) * GW + x + a]) n++; return n; }
  deadEnd(b) { const D = [[1, 0], [-1, 0], [0, 1], [0, -1]]; for (const [a, c] of D) { const x = b.x + a, z = b.z + c; if (this.in(x, z) && this.road[z * GW + x] && this.arms(x, z) === 1 && D.filter(([p, q]) => this.is(x + p, z + q, 'house')).length === 3) return true; } return false; }
  cross(b, t, n) { for (let z = b.z - 1; z < b.z + 2; z++) for (let x = b.x - 1; x < b.x + 2; x++) if (this.in(x, z) && this.road[z * GW + x] && this.arms(x, z) === 4) { let k = 0; for (let c = -1; c < 2; c++) for (let a = -1; a < 2; a++) if (this.is(x + a, z + c, t)) k++; if (k >= n) return true; } return false; }
  ringed(b) { if (b.t !== 'tree' && b.t !== 'park') return false; for (let z = b.z - 1; z < b.z + 2; z++) for (let x = b.x - 1; x < b.x + 2; x++) if ((x !== b.x || z !== b.z) && !(this.in(x, z) && this.road[z * GW + x])) return false; return true; }
  // the first few come by themselves after a while, so that there is always something to find; the rest wait for the right neighbours
  news() { const put = (s, b) => { this.tale[s.id] = [b.x, b.z]; return [s, b]; }, taken = b => Object.values(this.tale).some(q => q[0] === b.x && q[1] === b.z); for (const [id, t, at] of [['quilt', 'house', 40], ['cat', 'house', 130], ['base', 'tree', 220], ['noodle', 'shop', 320], ['swing', 'park', 440], ['bear', 'tree', 570]]) { if (this.time < at) break; if (this.got[id] || this.tale[id]) continue; const L = this.list.filter(b => b.t === t && !b.off && !taken(b)), b = L[L.length >> 1]; if (b) return put(TALE.find(s => s.id === id), b); }
    for (const s of TALE) if (!this.got[s.id] && !this.tale[s.id]) for (const b of this.list) if ((b.t === s.on || (s.id === 'goose' && b.t === 'park')) && !b.off && s.ok(this, b)) { this.tale[s.id] = [b.x, b.z]; return [s, b]; } return null; }
  spots(k) { const a = []; for (const p of this.plots) if (p.own) for (let z = p.z; z < p.z + 4; z++) for (let x = p.x; x < p.x + 4; x++) if (this.can(k, x, z)) a.push([x, z, k === 'road' ? 0 : this.points(k, x, z)]); return a; }
  // ---- money
  mulOf(k) { let m = 1; for (const l of this.upg[k]) m *= 1 + BUP * l; return m; }
  get stories() { return Object.keys(this.got).length; }
  get mul() { let m = 1; for (const c of CITY) m *= 1 + c[4] * this.city[c[0]]; for (const b of this.list) if (TY[b.t].all) m *= 1 + TY[b.t].all * b.lv; return m * (1 + 0.04 * this.hand.road) * (1 + this.stories * (0.03 + this.ever.album * 0.02 + this.hand.eye * 0.005)) * pow(1.6, this.ever.fame) * pow(2, this.life); }
  inc(b) { return TY[b.t].s ? 0 : this.un[b.t] * max(1, b.p) * pow(G, b.lv - 1) * pow(STAR, b.st || 0) * this.mulOf(b.t) * this.mul * (b.off || b.burn ? 0 : 1); }
  live(b) { return b.t === 'house' ? max(1, b.p) * pow(2.4, b.lv - 1) * (1 + 0.03 * (b.st || 0)) * (1 + 0.25 * (this.upg.house[0] + this.upg.house[1] + this.upg.house[2] + this.upg.house[3])) * pow(1.5, this.ever.folk) : 0; }
  get crowd() { let m = 1; for (const c of CITY) m *= 1 + c[4] * this.city[c[0]]; for (const b of this.list) if (TY[b.t].all) m *= 1 + TY[b.t].all * b.lv; return m * (1 + this.stories * 0.03); }
  work() { if (!this.dirty) return; this.dirty = false; const M = this.mul, u = {}; for (const k of ZONE) u[k] = (this.un[k] || 0) * this.mulOf(k) * M; let r = 0, n = 0; for (const b of this.list) { if (TY[b.t].s || b.off || b.burn) continue; r += u[b.t] * max(1, b.p) * pow(G, b.lv - 1) * (b.st ? pow(STAR, b.st) : 1); if (b.t === 'house') n += this.live(b); } n *= this.crowd; this._r = r; this._n = n; if (n > this.peak) this.peak = n; }
  get rate() { this.work(); return this._r * this.boost; }
  get base() { this.work(); return max(1, this._r); }
  get people() { this.work(); return this._n; }
  get tapBase() { return max(1, this.base * (0.5 + this.hand.tap * 0.25) * 0.28); }
  gain(v) { this.money += v; this.total += v; }
  tick(dt) { this.time += dt; if (this.boostT > 0 && (this.boostT -= dt) <= 0) this.boost = 1; this.gain(this.rate * dt); this.since += dt; if (this.step < LAST && this.people >= POPS[this.step + 1]) { this.step++; this.unlock(); } }
  unlock() { const I = max(this.base, 4), i = this.step; for (const k of OPENS[i]) { if (TY[k].s) this.sv[k] = tidy(I * PUB(k)); else { this.pr[k] = tidy(max(k === 'shop' ? 90 : 300, I * PAYS[k])); this.un[k] = this.pr[k] / BACK / 6 / this.mul; } } CSTEP.forEach((s, j) => { if (s === i) this.cp[j] = tidy(I * CPAY); }); this.since = 0; this.dirty = true; }
  get part() { if (this.step >= LAST) return 1; const a = POPS[this.step], b = POPS[this.step + 1], f = v => Math.log(v + 4); return max(0, min(1, (f(this.people) - f(a)) / (f(b) - f(a)))); }
  has(k) { for (let i = 0; i <= this.step; i++) if (OPENS[i].includes(k)) return true; return false; }
  // what people miss most: how many more of each the city can fill just now
  room(g) { const n = this.num, R = n.house, C = n.shop + n.hotel, I = n.farm + n.fac + n.office; return Math.floor(g === 'R' ? 4 + (C + I) * 1.2 - R : g === 'C' ? 1.6 + R * 0.42 - C : 1.6 + R * 0.5 - I); }
  want() { const c = v => max(0, min(1, v / 4)); return { R: c(this.room('R')), C: this.has('shop') ? c(this.room('C')) : 0, I: this.has('farm') ? c(this.room('I')) : 0 }; }
  price(k) { if (k === 'road') return 3 * pow(1.045, this.roads); const t = TY[k], n = this.num[k]; if (t.s) return this.sv[k] * pow(t.w > 1 ? 3 : k === 'tree' ? 1.18 : SG, n); return this.pr[k] * pow(GROW, n) * (1.3 - 0.5 * this.want()[t.g]); }
  place(k, x, z, move) { if (!this.can(k, x, z)) return null; if (k === 'road') { const c = this.price(k); if (this.money < c) return null; this.money -= c; this.setRoad(x, z); this.refresh(x, z); return { road: 1, x, z }; } if (!move && !TY[k].s && this.room(TY[k].g) < 1) return null; const c = move ? 0 : this.price(k); if (this.money < c) return null; this.money -= c; const b = move || { t: k, lv: 1, id: this.uid = (this.uid || 0) + 1 }; b.x = x; b.z = z; const w = TY[k].w; for (let q = 0; q < w; q++) for (let a = 0; a < w; a++) this.cell[(z + q) * GW + x + a] = b; this.list.push(b); this.num[k]++; b.p = 0; b.C = {}; if (!TY[k].s) { const q = this.sum(k, x, z, b); b.p = q.p; b.C = q.C; } this.refresh(x, z, w); this.checkRoads(); return b; }
  lift(b) { const w = TY[b.t].w; for (let q = 0; q < w; q++) for (let a = 0; a < w; a++) this.cell[(b.z + q) * GW + b.x + a] = null; const i = this.list.indexOf(b); if (i >= 0) this.list.splice(i, 1); this.num[b.t]--; this.refresh(b.x, b.z, w); }
  back(b) { const n = this.num[b.t]--; const c = this.price(b.t); this.num[b.t] = n; let v = c; for (let l = 1; l < b.lv; l++) v += this.lvCost(b, l) * 0.5; for (let q = 0; q < (b.st || 0); q++) v += this.lvCost(b, 9, q) * 0.5; return v; }
  remove(b) { const v = this.back(b); this.lift(b); this.money += v; return v; }
  // build something newer where something old stands
  canSwap(k, b) { const t = TY[k]; return !!b && k !== b.t && t.w === 1 && TY[b.t].w === 1 && !TY[b.t].s && (t.free || this.touch(b.x, b.z)); }
  swap(k, b) { if (!this.canSwap(k, b)) return null; const c = this.swapCost(k, b), room = TY[k].s || this.room(TY[k].g) + (TY[b.t].g === TY[k].g ? 1 : 0) >= 1; if (!room || this.money < c) return null; this.lift(b); const r = this.place(k, b.x, b.z, this.heir(k, b)); if (!r) { this.place(b.t, b.x, b.z, b); return null; } this.money -= c; return r; }
  tear(x, z) { const i = z * GW + x; if (this.road[i] !== 1) return 0; this.setRoad(x, z, 0); this.money += this.price('road') * 0.5; this.refresh(x, z); this.checkRoads(); return 1; }
  checkRoads() { for (const b of this.list) { const t = TY[b.t]; b.off = !t.free && !this.touch(b.x, b.z, t.w) && b.t !== 'farm'; } this.dirty = true; }
  lvTop(b) { return TY[b.t].s ? 3 : TOP; }
  lvCost(b, l = b.lv, q = b.st || 0) { const t = TY[b.t]; if (t.s) return this.sv[b.t] * 6 * pow(9, l - 1) * (t.w > 1 ? 1.6 : 1); return this.pr[b.t] * LVC * pow(LVG, min(l, TOP) - 1) * pow(1.02, this.num[b.t]) * (l >= TOP ? 5 * pow(STG, q) : 1); }
  ready(b) { return TY[b.t].s ? b.lv < 3 : b.lv >= TOP || b.p >= NEED[b.lv + 1]; } // would like to grow
  grow(b) { if (!this.ready(b)) return null; const c = this.lvCost(b); if (this.money < c) return null; this.money -= c; if (!TY[b.t].s && b.lv >= TOP) b.st = (b.st || 0) + 1; else b.lv++; if (TY[b.t].s) this.refresh(b.x, b.z, TY[b.t].w); this.dirty = true; return { b, lv: b.lv, st: b.st }; }
  // try something for a moment and see how much more the whole city would earn (0.02 = two percent)
  trial(go, back) { this.work(); const r = this._r, n = this._n, v = this.ver, k = this.peak; let q = 0; if (go()) { this.dirty = true; this.work(); q = this._r / max(r, 1e-9) - 1; } back(); this.ver = v; this.peak = k; this._r = r; this._n = n; this.dirty = false; return q; }
  // how much one more level or star of this building is worth to the city
  gainUp(b) { if (b.gu && b.gu[0] === this.ver && b.gu[1] === b.lv) return b.gu[2]; let g; if (TY[b.t].s) { const w = TY[b.t].w; g = TY[b.t].all ? TY[b.t].all / (1 + TY[b.t].all * b.lv) : this.trial(() => { b.lv++; this.refresh(b.x, b.z, w); return 1; }, () => { b.lv--; this.refresh(b.x, b.z, w); }); b.gu = [this.ver, b.lv, g]; } else g = this.inc(b) / max(1, this.base) * (b.lv >= TOP ? STAR - 1 : G - 1) + (b.t === 'house' ? 0.004 : 0); return g; }
  // the same house on another spot, or another house on the same spot
  moveTry(b, x, z) { const ox = b.x, oz = b.z; return this.trial(() => { this.lift(b); if (this.can(b.t, x, z)) return this.place(b.t, x, z, b); this.place(b.t, ox, oz, b); return 0; }, () => { this.lift(b); this.place(b.t, ox, oz, b); }); }
  swapTry(k, b) { let q = null; return this.trial(() => { this.lift(b); q = this.place(k, b.x, b.z, this.heir(k, b)); return q; }, () => { if (q) this.lift(q); this.place(b.t, b.x, b.z, b); }); }
  heir(k, b) { return { t: k, lv: TY[k].s ? 1 : b.lv, st: TY[k].s ? 0 : b.st || 0, id: this.uid = (this.uid || 0) + 1 }; }
  sunk(k, b) { if (TY[k].s) return 0; const f = { t: k }; let v = 0; for (let l = 1; l < b.lv; l++) v += this.lvCost(f, l, 0); for (let q = 0; q < (b.st || 0); q++) v += this.lvCost(f, 9, q); return v; }
  swapCost(k, b) { return this.price(k) + max(0, this.sunk(k, b) - this.sunk(b.t, b)); } // the level stays, so only the difference is paid
  // ---- land
  landCost() { return this.landP; } // set when the last piece was bought, so the next one is never out of reach
  canPlot(p) { if (p.own) return false; const I = ISLES[p.k]; if (this.plots.some(q => q.own && q.k === p.k && abs(q.a - p.a) + abs(q.b - p.b) === 1)) return true; if (!p.k || this.plots.some(q => q.own && q.k === p.k)) return false; if ((I.at[0] >> 2) !== p.a || (I.at[1] >> 2) !== p.b) return false; const [bx, bz] = I.bridge[I.via ? I.bridge.length - 1 : I.bridge.length - 1]; void bx; void bz; const end = this.landing(p.k); return this.own(...end); }
  landing(k) { const I = ISLES[k], b = I.bridge; return k === 1 ? [17, 12] : k === 2 ? [12, 17] : k === 3 ? [23, 18] : k === 4 ? [18, 23] : [14, 4]; } // where the bridge comes ashore on the older island
  buyPlot(p) { if (!this.canPlot(p) || this.money < this.landCost()) return 0; this.money -= this.landCost(); const first = !this.plots.some(q => q.own && q.k === p.k); p.own = true; this.owned++; this.landP = tidy(max(this.landP * 1.6, this.base * (34 + this.owned * 6))); if (first && p.k) { for (const [x, z] of ISLES[p.k].bridge) this.setRoad(x, z, 2); const [x, z] = this.landing(p.k), I = ISLES[p.k], ax = I.x + I.at[0], az = I.z + I.at[1]; for (const [a, b] of [[x, z], [ax, az]]) { const j = b * GW + a; if (!this.cell[j] && !this.road[j] && this.tile[j] !== 'r') this.setRoad(a, b); } } this.ver++; this.dirty = true; return first && p.k ? 2 : 1; }
  // ---- the other upgrades
  bCost(k, j) { return this.pr[k] * [4, 14, 50, 180][j] * pow(2.05, this.upg[k][j]); }
  bOpen(k, j) { return this.num[k] >= BNEED[j]; }
  buyB(k, j) { if (!this.bOpen(k, j) || this.upg[k][j] >= BMAX) return 0; const c = this.bCost(k, j); if (this.money < c) return 0; this.money -= c; this.upg[k][j]++; if (k === 'fac' && j === 2) for (const b of this.list) if (!TY[b.t].s) { const q = this.sum(b.t, b.x, b.z, b); b.p = q.p; b.C = q.C; } this.dirty = true; return this.upg[k][j]; }
  cOpen(i) { return this.cp[i] > 0; }
  cCost(i) { return (this.cp[i] || 1e300) * pow(6.5, this.city[CITY[i][0]]); }
  buyC(i) { const c = CITY[i]; if (this.city[c[0]] >= c[3]) return 0; if (!this.cOpen(i)) return 0; const v = this.cCost(i); if (this.money < v) return 0; this.money -= v; this.dirty = true; return ++this.city[c[0]]; }
  handCost(h) { const l = this.hand[h[0]]; return max(20, this.base * h[4]) * pow(h[5], l) / pow(1.32, l); }
  buyHand(h) { if (this.hand[h[0]] >= h[3]) return 0; const c = this.handCost(h); if (this.money < c) return 0; this.money -= c; this.dirty = true; return ++this.hand[h[0]]; }
  buyEver(h) { const l = this.ever[h[0]], c = h[4](l); if (l >= h[3] || this.fame < c) return 0; this.fame -= c; this.dirty = true; return ++this.ever[h[0]]; }
  get away() { return 0.5 + this.hand.night * 0.1; }
  get pay() { return 10 + this.stories + (this.list.length >> 2) + this.owned; }
  again() { this.fame += this.pay; this.life++; for (const k of ZONE) this.upg[k] = [0, 0, 0, 0]; for (const c of CITY) this.city[c[0]] = 0; for (const h of HANDS) this.hand[h[0]] = Math.floor(this.hand[h[0]] / 2); this.reset(); this.money += SEEDS[this.ever.seed]; }
  save() { return { v: 1, l: this.list.map(b => b.st ? [ORDER.indexOf(b.t), b.x, b.z, b.lv, b.st] : [ORDER.indexOf(b.t), b.x, b.z, b.lv]), r: Array.from(this.road).map((v, i) => v === 1 ? i : -1).filter(i => i >= 0), p: this.plots.map(p => +p.own).join(''), upg: this.upg, city: this.city, hand: this.hand, ever: this.ever, got: this.got, tale: this.tale, dug: this.dug, fame: this.fame, life: this.life, money: this.money, total: this.total, from: this.from, goal: this.goal, b0: this.b0, since: this.since, pr: this.pr, un: this.un, sv: this.sv, cp: this.cp, landP: this.landP, time: this.time, step: this.step, peak: this.peak, wished: this.wished }; }
  load(s) { this.boost = 1; this.boostT = 0; for (const k of ['fame', 'life', 'time']) this[k] = s[k] || 0; this.reset(); for (const k of ['money', 'total', 'step', 'peak', 'wished', 'landP', 'from', 'goal', 'b0', 'since', 'pr', 'un', 'sv', 'cp']) if (s[k]) this[k] = s[k]; for (const k of ['upg', 'city', 'hand', 'ever']) for (const i in this[k]) if (s[k] && s[k][i] !== undefined) this[k][i] = s[k][i]; this.got = s.got || {}; this.tale = s.tale || {}; this.dug = s.dug || {}; this.owned = 0; this.plots.forEach((p, i) => { p.own = (s.p || '')[i] === '1'; if (p.own) this.owned++; }); this.road.fill(0); this.roads = 0; for (const i of s.r || []) this.setRoad(i % GW, i / GW | 0); ISLES.forEach((I, k) => { if (k && this.plots.some(p => p.k === k && p.own)) for (const [x, z] of I.bridge) this.setRoad(x, z, 2); }); for (const [t, x, z, lv, st] of s.l || []) { const k = ORDER[t], b = { t: k, lv, st: st || 0, x, z, id: this.uid = (this.uid || 0) + 1, p: 0, C: {} }, w = TY[k].w; for (let q = 0; q < w; q++) for (let a = 0; a < w; a++) this.cell[(z + q) * GW + x + a] = b; this.list.push(b); this.num[k]++; } for (const b of this.list) if (!TY[b.t].s) { const q = this.sum(b.t, b.x, b.z, b); b.p = q.p; b.C = q.C; } this.checkRoads(); this.ver++; this.dirty = true; }
}
root.Town = { POPS, GW, GH, ISLES, TY, ORDER, ZONE, LAD, LAST, OPENS, NEED, BETTER, BMAX, BUP, BNEED, CITY, HANDS, FOREVER, TALES, TALE, CSTEP, RADIUS, Eco, SEEDS };
if (typeof module !== 'undefined' && module.exports) module.exports = root.Town;
})(typeof window !== 'undefined' ? window : globalThis);
