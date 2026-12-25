// 挖到底 — the ground, the diggers and the money. No drawing, no sound, so bots can run it in Node.
(function (root) {
'use strict';
const Art = typeof module !== 'undefined' && module.exports ? require('./art.js') : root.Art;
const W = 180, SKY = 84, L0 = 10, R0 = 169;           // cells across, open sky on top, edges of the shaft
const AIR = 0, DIRT = 1, STONE = 2, SAND = 3, ORE = 4, RICH = 5, GEM = 6, WATER = 7, LAVA = 8, TNT = 9, PLATE = 10, GRASS = 11, BRICK = 12, PIPE = 13, OBS = 14, WOOD = 15, GLOW = 16, LOOSE = 64;
const HARD = [0, 1, 1.9, 0.5, 1.6, 2.2, 1.8, 0.12, 0.3, 0.1, 1, 0.6, 1.6, 1.9, 2.4, 0.9, 1.2];
const VAL = [0, 1, 1.7, 0.7, 7, 20, 26, 0.1, 0.5, 1, 0, 1, 2.2, 3.4, 5, 1.4, 10];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise(x, y, s) { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = hash(X, Y, s), b = hash(X + 1, Y, s), c = hash(X, Y + 1, s), d = hash(X + 1, Y + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 7) * 0.3 + noise(x * 4.3, y * 4.3, s + 13) * 0.15;

// ---------------------------------------------------------------- what is buried where
// [picture, name, one line, wrong guesses, where across 0..1, how deep 0..1, big?]
const ENV = typeof process !== 'undefined' && process.env || {};
const HR = +(ENV.HR || 8.5), KV = +(ENV.KV || 0.065), KR = +(ENV.KR || 1);
const LAYERS = [
  { name: '後院', h: 104, hard: HR ** 0, val: KV, plate: 3000, objs: [
    ['bone', '狗骨頭', '狗：我找了三年。', ['啞鈴', '火腿'], 0.24, 0.13], ['duck', '超大橡皮鴨', '沒人知道它為什麼在這裡。', ['太陽蛋', '檸檬'], 0.6, 0.34, 1], ['capsule', '時光膠囊', '裡面只有一張紙：別挖我。', ['便當盒', '餅乾罐'], 0.16, 0.74]] },
  { name: '舊城市', h: 220, hard: HR ** 1, val: KV * (HR * KR) ** 1, plate: 14000, objs: [
    ['light', '紅綠燈', '還亮著。是紅燈，請等一下。', ['糖葫蘆', '遙控器'], 0.12, 0.12], ['croc', '下水道的鱷魚', '「這裡房租便宜。」', ['皮帶', '獨木舟'], 0.72, 0.24], ['subway', '地鐵車廂', '末班車。1987 年開的。', ['貨櫃屋', '麵包機'], 0.5, 0.5, 1], ['vending', '販賣機', '只剩溫的可樂。', ['冰箱', '電話亭'], 0.82, 0.86]] },
  { name: '化石層', h: 290, hard: HR ** 2, val: KV * (HR * KR) ** 2, plate: 18000, objs: [
    ['ammonite', '菊石', '一億年前的肉桂捲。', ['肉桂捲', '蝸牛'], 0.8, 0.1], ['dinoegg', '恐龍蛋', '搖一搖，裡面有聲音。', ['橄欖球', '馬鈴薯'], 0.16, 0.2], ['trex', '暴龍', '手太短，一直沒辦法自己爬出來。', ['大恐鳥', '起重機'], 0.5, 0.5, 1], ['amber', '琥珀蚊子', '拜託不要想那部電影。', ['蜂蜜糖', '洋芋片'], 0.76, 0.88]] },
  { name: '水晶洞', h: 340, hard: HR ** 3, val: KV * (HR * KR) ** 3, plate: 22000, objs: [
    ['crystalball', '水晶球', '它早就知道你會來。', ['保齡球', '泡泡糖'], 0.2, 0.12], ['shoe', '玻璃鞋', '灰姑娘，你的另一隻。', ['溜滑梯', '冰塊'], 0.8, 0.2], ['whale', '水晶鯨魚', '游進石頭裡，忘了怎麼出來。', ['大冰山', '潛水艇'], 0.5, 0.48, 1], ['skull', '水晶頭骨', '一直盯著你看。', ['葡萄', '安全帽'], 0.24, 0.86]] },
  { name: '古文明', h: 390, hard: HR ** 4, val: KV * (HR * KR) ** 4, plate: 26000, objs: [
    ['remote', '五千年前的遙控器', '電池沒電了。', ['巧克力棒', '竹簡'], 0.14, 0.14], ['mask', '黃金面具', '戴起來有點緊。', ['鳳梨', '大門把'], 0.78, 0.18], ['sphinx', '獅身人面貓', '古人早就知道誰是老大。', ['大沙發', '麵包'], 0.5, 0.54, 1], ['moai', '摩艾', '他聽見你說他頭大了。', ['墓碑', '郵筒'], 0.2, 0.86]] },
  { name: '地底海', h: 440, hard: HR ** 5, val: KV * (HR * KR) ** 5, plate: 30000, objs: [
    ['anchor', '船錨', '船呢？', ['十字鎬', '迴紋針'], 0.18, 0.13], ['bottle', '瓶中信', '「救我。」日期是明天。', ['漱口水', '醬油'], 0.76, 0.22], ['ship', '海盜船', '寶藏早就被搬走了，只剩帳單。', ['木桶', '搖籃'], 0.5, 0.52, 1], ['helmet', '潛水頭盔', '現在是章魚的家。', ['電鍋', '金魚缸'], 0.78, 0.88]] },
  { name: '岩漿湖', h: 490, hard: HR ** 6, val: KV * (HR * KR) ** 6, plate: 34000, objs: [
    ['trident', '三叉戟', '惡魔掛失中。', ['大叉子', '天線'], 0.12, 0.16], ['pizza', '岩漿披薩', '烤了一萬年，剛好熟。', ['飛盤', '時鐘'], 0.8, 0.18], ['dragon', '睡著的龍', '噓。', ['大蜥蜴', '帳篷'], 0.5, 0.52, 1], ['dragonegg', '龍蛋', '溫溫的。', ['火龍果', '手榴彈'], 0.22, 0.86]] },
  { name: '機房', h: 540, hard: HR ** 7, val: KV * (HR * KR) ** 7, plate: 38000, objs: [
    ['gear', '大齒輪', '轉一下，地球晃了一下。', ['披薩', '太陽'], 0.2, 0.13], ['warranty', '地球保固書', '保固四十六億年。上星期過期。', ['考卷', '菜單'], 0.8, 0.2], ['switch', '地球總開關', '請勿關閉。真的。', ['收音機', '微波爐'], 0.5, 0.5, 1], ['hamster', '發電倉鼠', '原來地球是這樣轉的。', ['洗衣機', '輪胎'], 0.24, 0.86]] },
  { name: '夢境', h: 590, hard: HR ** 8, val: KV * (HR * KR) ** 8, plate: 42000, objs: [
    ['mushroom', '會笑的蘑菇', '不要問它在笑什麼。', ['雨傘', '草莓蛋糕'], 0.2, 0.13], ['suitcase', '外星人的行李箱', '裡面全是地球的貼紙。', ['烤箱', '急救箱'], 0.78, 0.2], ['ufo', '飛碟', '停車逾期三萬年。', ['鍋蓋', '草帽'], 0.5, 0.52, 1], ['moon', '半個月亮', '難怪有時候只看得到一半。', ['香蕉', '起司'], 0.22, 0.86]] },
  { name: '地核', h: 720, hard: HR ** 9, val: KV * (HR * KR) ** 9, plate: 60000, objs: [
    ['apple', '牛頓的蘋果', '他找這顆找很久。', ['紅氣球', '番茄'], 0.18, 0.1], ['earbud', '一隻耳機', '原來掉到這裡。', ['牙刷', '湯匙'], 0.8, 0.12], ['egg', '地球是一顆蛋', '它動了一下。', ['芒果', '太陽'], 0.5, 0.56, 1]] }
];
// ---------------------------------------------------------------- the crew
const COST = [60, 1100, 2.4e4, 4.8e5, 7e6, 1.02e8, 1.48e9, 2.1e10, 1.9e11];
const CREW = [
  { id: 'dwarf', name: '小矮人', does: '一鏟一鏟慢慢挖', max: 44, w: 1 },
  { id: 'mole', name: '鼴鼠', does: '在土裡橫著鑽', max: 10, w: 4 },
  { id: 'gob', name: '炸彈哥布林', does: '到處丟炸彈', max: 12, w: 4 },
  { id: 'drill', name: '鑽頭車', does: '直直往下鑽', max: 7, w: 8 },
  { id: 'golem', name: '石巨人', does: '跳起來砸地板', max: 4, w: 14 },
  { id: 'worm', name: '大蟲', does: '鑽出一條大隧道', max: 3, w: 20 },
  { id: 'laser', name: '衛星雷射', does: '從太空往下燒', max: 4, w: 14 },
  { id: 'dragon', name: '龍', does: '噴火把地面融掉', max: 3, w: 24 },
  { id: 'hole', name: '黑洞', does: '把旁邊全部吸走', max: 2, w: 34 }
].map((c, i) => Object.assign(c, { cost: COST[i], pow: 14 * 7 ** i }));
const GROW = 1.15, MILE = [10, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500];
// ---------------------------------------------------------------- brushes: offsets sorted from the middle outwards
const BR = []; for (let r = 0; r <= 26; r++) { const o = []; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) o.push([x, y, x * x + y * y]); o.sort((a, b) => a[2] - b[2]); BR.push(o); }

class World {
  constructor(seed = 1, planet = 0) {
    this.seed = seed; this.planet = planet; const pm = Math.pow(ENV.PM || 4000, planet); this.HD = LAYERS.map(L => L.hard * pm); this.VL = LAYERS.map(L => L.val * pm); this.R = rng(seed * 7 + 5);
    this.layers = []; let y = SKY;
    LAYERS.forEach((L, i) => { const cave = i ? 44 : 0, y0 = y, y1 = y + cave + L.h; this.layers.push({ i, y0, cave, body: y0 + cave, y1, plate: y1, end: y1 + 9, hp: L.plate, max: L.plate, broken: false }); y = y1 + 9; });
    this.H = y + 60; const n = W * this.H;
    this.mat = new Uint8Array(n); this.sh = new Uint8Array(n); this.own = new Int16Array(n).fill(-1);
    this.objs = []; this.lamps = [];
    this.money = 0; this.earned = 0; this.count = CREW.map(() => 0); this.found = {}; this.stars = 0; this.dug = 0; this.time = 0;
    this.cur = 0; this.ag = []; this.bombs = []; this.fx = []; this.ground = new Int16Array(W); this.front = SKY; this.high = SKY; this.tick = 0; this.rate = 0; this.acc = 0; this.stat = { px: 0 };
    this.done = false; this.bare = false; this.nug = null; this.nugAt = 26; this.stack = new Int32Array(W * 400); this.seen = new Uint8Array(W * 400);
    for (let i = 0; i < LAYERS.length; i++) this.gen(i);
    this.scan();
  }
  emit(t, o) { if (this.fx.length < 500) this.fx.push(Object.assign({ t }, o)); }
  // ------------------------------------------------------------ making the ground
  gen(i) {
    const L = LAYERS[i], P = this.layers[i], S = this.seed * 31 + i * 101, { mat, sh, own } = this, R = rng(S + 3);
    const set = (x, y, m, s) => { if (x < 0 || x >= W || y < 0 || y >= this.H) return; mat[y * W + x] = m; if (s !== undefined) sh[y * W + x] = s; };
    const blob = (cx, cy, rx, ry, m, f) => { for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) { if (y < P.body + 4 || y >= P.y1 - 3 || x < 1 || x > W - 2) continue; const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (noise(x * 0.2, y * 0.2, S + 40) - 0.5) * 0.6; if (d < 1) { if (f && !f(x, y, d)) continue; set(x, y, m); } } };
    for (let y = P.y0; y < P.end; y++) for (let x = 0; x < W; x++) {
      const c = y * W + x; let m, s = Math.floor(noise(x * 0.28, y * 0.34, S) * 2.6 + hash(x, y, S) * 1.5);
      if (y >= P.plate) { mat[c] = PLATE; const bx = (x + ((y - P.plate) > 4 ? 11 : 0)) % 22, by = (y - P.plate) % 5; sh[c] = by === 0 || bx === 0 ? 3 : by === 4 || bx === 21 ? 0 : 1 + (hash(x, y, S) > 0.75 ? 1 : 0); continue; }
      if (i && y < P.body) { // the cavern under the last plate
        const wall = 7 + noise(y * 0.09, 3, S) * 9 + Math.max(0, 6 - (y - P.y0)) * 1.5 + Math.max(0, y - P.body + 10) * 0.8, wr = 7 + noise(y * 0.09, 9, S) * 9 + Math.max(0, 6 - (y - P.y0)) * 1.5 + Math.max(0, y - P.body + 10) * 0.8;
        const floor = P.body - 2 - noise(x * 0.07, 1, S) * 9; if (x > wall && x < W - 1 - wr && y < floor) { mat[c] = AIR; sh[c] = clamp(s, 0, 3); continue; }
      }
      const top = i ? P.body - 2 - noise(x * 0.07, 1, S) * 9 : SKY + Math.floor(noise(x * 0.05, 2, S) * 3);
      if (!i && y < top) { mat[c] = AIR; continue; }
      const n = fbm(x * 0.05, y * 0.07, S + 1); m = n > 0.56 ? STONE : DIRT;
      if (m === STONE && Math.abs(noise(x * 0.12, y * 0.12, S + 9) - 0.5) < 0.035) s = 0;
      if (noise(x * 0.15, y * 0.17, S + 21) > 0.85) m = ORE; else if (noise(x * 0.2, y * 0.2, S + 33) > 0.925) m = RICH;
      if (!i && y < top + 2) { m = GRASS; s = y === top ? 2 + (hash(x, 0, S) > 0.5 ? 1 : 0) : 1; }
      mat[c] = m; sh[c] = clamp(s, 0, 3);
    }
    const Y = f => P.body + 14 + f * (L.h - 30), rx = () => 14 + R() * (W - 28);
    if (i === 0) { for (let k = 0; k < 9; k++) { let x = rx(), y = SKY + 2, d = R() * 0.8 - 0.4; for (let j = 0; j < 14 + R() * 22; j++) { set(Math.round(x), Math.round(y), WOOD, 1 + (j & 1)); if (j < 8) set(Math.round(x) + 1, Math.round(y), WOOD, 0); x += d + (R() - 0.5); y += 0.9; } } blob(140, SKY + 105, 15, 7, WATER); }
    if (i === 1) {
      for (let k = 0; k < 9; k++) { const x0 = Math.floor(rx() - 14), y0 = Math.floor(Y(R())), w = 16 + R() * 26, h = 9 + R() * 14; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (hash(x >> 2, y >> 2, S) > 0.12) { const by = (y - y0) % 4, bx = (x + ((y - y0) >> 2 & 1) * 4) % 8; if (y > P.body + 3 && y < P.y1 - 2) set(x, y, BRICK, by === 3 || bx === 7 ? 0 : 1 + (hash((x + ((y - y0) >> 2 & 1) * 4) >> 3, y >> 2, S) * 3 | 0)); } }
      for (let k = 0; k < 4; k++) { const y0 = Math.floor(Y(0.1 + k * 0.26)), x0 = Math.floor(R() * 60), x1 = x0 + 70 + R() * 50; for (let x = x0; x < x1; x++) for (let j = 0; j < 9; j++) set(x, y0 + j, j < 2 || j > 6 ? PIPE : WATER, j === 0 || j === 7 ? 3 : (x % 18) < 2 ? 0 : 1); for (let j = 0; j < 9; j++) { set(x0 - 1, y0 + j, PIPE, 1); set(x0, y0 + j, PIPE, 1); set(Math.floor(x1), y0 + j, PIPE, 1); } }
    }
    if (i === 2) { for (let k = 0; k < 10; k++) blob(rx(), Y(R()), 14 + R() * 20, 6 + R() * 7, SAND); for (let k = 0; k < 26; k++) { const x = rx(), y = Y(R()), q = 2 + R() * 3; for (let a = 0; a < 5; a += 0.3) set(Math.round(x + Math.cos(a) * q * (1 - a * 0.13)), Math.round(y + Math.sin(a) * q * (1 - a * 0.13)), ORE, 3); } }
    if (i === 3 || i === 8) for (let k = 0; k < 12; k++) {
      const cx = rx(), cy = Y(R()), r = 9 + R() * 12; blob(cx, cy, r, r * 0.6, AIR);
      for (let j = 0; j < 9; j++) { const a = j / 9 * TAU + R(), len = 6 + R() * 11, bx = cx + Math.cos(a) * r, by = cy + Math.sin(a) * r * 0.6, w = 1.2 + R() * 1.8; for (let t = 0; t < len; t += 0.5) for (let q = -w * (1 - t / len); q <= w * (1 - t / len); q += 0.5) set(Math.round(bx - Math.cos(a) * t - Math.sin(a) * q), Math.round(by - Math.sin(a) * t * 0.9 + Math.cos(a) * q), GEM, j % 3 === 0 ? 3 : q < 0 ? 2 : 1); }
    }
    if (i === 4) for (let k = 0; k < 7; k++) {
      const w = 34 + Math.floor(R() * 34), h = 22 + Math.floor(R() * 14), x0 = Math.floor(8 + R() * (W - 16 - w)), y0 = Math.floor(P.body + 14 + (k + R() * 0.5) / 7 * (L.h - 50));
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const inn = x > x0 + 6 && x < x0 + w - 7 && y > y0 + 5 && y < y0 + h - 6, by = (y - y0) % 6, bx = (x - x0 + ((y - y0) / 6 & 1) * 6) % 12; if (inn) set(x, y, AIR); else set(x, y, BRICK, by === 5 || bx === 11 ? 0 : by === 0 ? 3 : 1 + (hash(bx >> 3, by >> 2, S) > 0.6 ? 1 : 0)); }
      this.lamps.push({ x: x0 + 9, y: y0 + 9, c: 0 }, { x: x0 + w - 10, y: y0 + 9, c: 0 }); for (let j = 0; j < 40; j++) { const x = x0 + 8 + R() * (w - 16); set(Math.round(x), y0 + h - 7, RICH, 2); if (R() > 0.4) set(Math.round(x), y0 + h - 8, RICH, 3); }
    }
    if (i === 5) { for (let k = 0; k < 7; k++) { const cx = rx(), cy = Y((k + R() * 0.6) / 7), r = 16 + R() * 20; blob(cx, cy, r, 8 + R() * 5, WATER); blob(cx, cy + 9, r * 0.8, 3, SAND); } for (let k = 0; k < 22; k++) { const x = rx(), y = Y(R()); for (let j = 0; j < 8; j++) { set(Math.round(x + Math.sin(j) * 1.4), Math.round(y - j), ORE, 1 + j % 3); if (j > 3) set(Math.round(x + (j - 3)), Math.round(y - j), ORE, 2); } } for (let k = 0; k < 16; k++) { const x = rx(), y = Y(R()); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) set(x + a | 0, y + b | 0, GLOW, 1); } }
    if (i === 6 || i === 9) { for (let k = 0; k < (i === 9 ? 6 : 8); k++) blob(rx(), Y(R()), 10 + R() * 18, 5 + R() * 6, LAVA); for (let k = 0; k < 9; k++) blob(rx(), Y(R()), 8 + R() * 10, 5 + R() * 5, OBS); }
    if (i === 7) {
      for (let k = 0; k < 14; k++) { const w = 18 + Math.floor(R() * 24), h = 12 + Math.floor(R() * 12), x0 = Math.floor(R() * (W - w)), y0 = Math.floor(Y(R())); for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const e = x === x0 || y === y0 ? 3 : x === x0 + w - 1 || y === y0 + h - 1 ? 0 : 1; if (y < P.y1 - 2) set(x, y, BRICK, (x === x0 + 2 || x === x0 + w - 3) && (y === y0 + 2 || y === y0 + h - 3) ? 3 : e); } for (let j = 0; j < 4; j++) if (y0 + 4 < P.y1 - 4) { set(x0 + 5 + j * 3, y0 + 4, GLOW, j & 3); set(x0 + 6 + j * 3, y0 + 4, GLOW, j & 3); } }
      for (let k = 0; k < 12; k++) { let x = R() * W, y = Y(R()), d = R() > 0.5 ? 1 : -1, v = 0; for (let j = 0; j < 90; j++) { set(x | 0, y | 0, PIPE, k % 4); set(x | 0, (y | 0) + 1, PIPE, k % 4); if (R() < 0.05) v = v ? 0 : R() > 0.5 ? 1 : -1; if (v) y += v; else x += d; if (x < 0 || x >= W) d = -d; } }
    }
    if (i > 0) for (let k = 0; k < 3; k++) { // crates that go boom
      const x0 = Math.floor(24 + R() * (W - 60)), y0 = Math.floor(Y(0.18 + k * 0.27 + R() * 0.1)); for (let b = 0; b < 2 + (i > 3 ? 1 : 0); b++) for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) set(x0 + b * 10 + x, y0 + y, TNT, y === 0 || x === 0 ? 1 : y === 3 || y === 4 ? 3 : x === 8 || y === 7 ? 0 : 2);
    }
    // the buried things
    L.objs.forEach((o, k) => {
      const s = Art.get(o[0]), x = clamp(Math.round(L0 + (R0 - L0 + 1 - s.w) * (o[4] - 0.5) * 1.0 + (R0 - L0 + 1 - s.w) / 2), 2, W - 2 - s.w), y = clamp(Math.round(P.body + 6 + o[5] * (L.h - 8) - s.h / 2), P.body + 9, P.y1 - s.h - 5), id = this.objs.length;
      const ob = { id, key: o[0], name: o[1], line: o[2], wrong: o[3], big: !!o[6], layer: i, x, y, w: s.w, h: s.h, total: 0, left: 0, state: 0, asked: 0, guess: null };
      for (let j = 0; j < s.h; j++) for (let q = 0; q < s.w; q++) if (s.mask[j * s.w + q]) { const c = (y + j) * W + x + q; own[c] = id; ob.total++; if (mat[c] === AIR || mat[c] === WATER || mat[c] === LAVA || mat[c] === TNT) { mat[c] = DIRT; sh[c] = 1 + (hash(q, j, S) > 0.6 ? 1 : 0); } }
      for (let j = -3; j < s.h + 3; j++) for (let q = -3; q < s.w + 3; q++) { const c = (y + j) * W + x + q; if (x + q > 0 && x + q < W - 1 && own[c] < 0 && (mat[c] === AIR || mat[c] === TNT)) { mat[c] = DIRT; sh[c] = 2; } }
      ob.left = ob.total; this.objs.push(ob);
    });
  }
  // ------------------------------------------------------------ small questions
  solid(x, y) { if (x < 0 || x >= W) return true; if (y < 0) return false; if (y >= this.H) return true; const m = this.mat[y * W + x] & 63; return m !== AIR && m !== WATER && m !== LAVA; }
  layerAt(y) { for (const l of this.layers) if (y < l.end) return l.i; return this.layers.length - 1; }
  mult(i) { let m = 1; for (const k of MILE) if (this.count[i] >= k) m *= 2; return m; }
  next(i) { for (const k of MILE) if (this.count[i] < k) return k; return 0; }
  bonus() { let a = 1, b = 1; for (const o of this.objs) { const n = this.found[o.key]; if (n) o.big ? b *= 1 + 0.5 * n : a += 0.12 * n; } return a * b * (1 + this.stars); }
  powOf(i) { return CREW[i].pow * this.count[i] * this.mult(i) * this._b; }
  power() { this._b = this.bonus(); let s = 0; for (let i = 0; i < CREW.length; i++) s += this.powOf(i); return s; }
  tapPow() { return +(ENV.TP || 40) + this._p * 0.05; }
  price(i, n = 1) { const c = CREW[i].cost * GROW ** this.count[i]; return Math.ceil(c * (GROW ** n - 1) / (GROW - 1)); }
  buy(i, n = 1) { const p = this.price(i, n); if (this.money < p) return false; const m0 = this.mult(i); this.money -= p; this.count[i] += n; this._p = this.power(); this.roster(); if (this.mult(i) > m0) this.emit('mile', { i }); return true; }
  gain(v) { this.money += v; this.earned += v; this.acc += v; }

  // ------------------------------------------------------------ removing ground
  take(c, quiet) { // one cell
    const m = this.mat[c] & 63, y = c / W | 0, x = c - y * W, li = this.layerAt(y), v = VAL[m] * this.VL[li];
    this.mat[c] = AIR; this.dug++; this.stat.px++; this.gain(v);
    const o = this.own[c]; if (o >= 0) this.reveal(o, c);
    if (m === TNT) this.boom(x, y, 15, this.HD[li] * 900, 1);
    if (!quiet && (m === ORE || m === RICH || m === GEM || m === GLOW) && this.R() < 0.25) this.emit('coin', { x, y, m });
    return m;
  }
  reveal(o, c) { const b = this.objs[o]; this.own[c] = -2 - o; if (b.state) return; b.left--; }
  // spend `bud` hardness units on ground within r of (x,y); returns what is left over
  carve(x, y, r, bud, who) {
    x |= 0; y |= 0; const { mat } = this, h = this.HD[this.layerAt(clamp(y, 0, this.H - 1))]; let n = 0, lx = x, ly = y, lm = 0;
    for (const [dx, dy] of BR[clamp(r | 0, 0, 26)]) {
      const X = x + dx, Y = y + dy; if (X < 1 || X > W - 2 || Y < 0 || Y >= this.H) continue;
      const c = Y * W + X, q = mat[c], m = q & 63; if (m === AIR) continue;
      if (m === PLATE) { const l = this.layers[this.layerAt(Y)]; if (l.i === this.cur && !l.broken && this.bare) { l.hp -= bud / h; if (this.R() < 0.3) this.emit('spark', { x: X, y: Y }); if (l.hp <= 0) this.breakPlate(l); return 0; } continue; }
      const cost = HARD[m] * h * (q & LOOSE ? 0.35 : 1); if (bud < cost) break;
      bud -= cost; const cs = this.sh[c]; this.take(c); n++; lx = X; ly = Y; lm = m | cs << 8;
    }
    if (n) { if (who) who.n = (who.n || 0) + n; if (this.R() < 0.5) this.emit('chip', { x: lx, y: ly, m: lm, n }); }
    return bud;
  }
  boom(x, y, r, bud, big) { this.emit('boom', { x, y, r, big }); const { mat } = this, h = this.HD[this.layerAt(clamp(y, 0, this.H - 1))]; for (const [dx, dy, d] of BR[clamp(r | 0, 1, 26)]) { const X = x + dx | 0, Y = y + dy | 0; if (X < 1 || X > W - 2 || Y < 0 || Y >= this.H) continue; const c = Y * W + X, q = mat[c], m = q & 63; if (m === AIR) continue; if (m === PLATE) { const l = this.layers[this.layerAt(Y)]; if (l.i === this.cur && !l.broken && this.bare) { l.hp -= bud / h; if (l.hp <= 0) this.breakPlate(l); return 0; } continue; } const cost = HARD[m] * h * (q & LOOSE ? 0.35 : 1); if (bud < cost) break; bud -= cost; if (d > (r - 2) * (r - 2) && this.R() < 0.4 && m !== TNT) mat[c] |= LOOSE; else this.take(c, d < r * r * 0.5); } return bud; }
  breakPlate(l) {
    if (l.broken) return; l.broken = true; l.hp = 0; this.bare = false; this.nug = null;
    for (let y = l.plate; y < l.end; y++) for (let x = 0; x < W; x++) { const c = y * W + x; if (x < 5 || x > W - 6) { this.mat[c] = STONE; continue; } this.mat[c] = this.R() < 0.55 ? STONE | LOOSE : AIR; }
    for (let y = l.plate - 26; y < l.plate; y++) for (let x = L0; x <= R0; x++) { const c = y * W + x, m = this.mat[c]; if (m && m !== PLATE) this.mat[c] |= LOOSE; }
    for (const o of this.objs) if (o.layer === l.i && !o.state) this.finish(o);
    if (l.i < LAYERS.length - 1) { this.cur = l.i + 1; for (const a of this.ag) { a.late = 10 + this.R() * 70 | 0; a.st = 0; } this.emit('layer', { i: this.cur }); } else { this.done = true; this.emit('through', {}); }
    this.scan();
  }
  finish(o) {
    if (o.state) return; o.state = 1; o.left = 0;
    for (let j = 0; j < o.h; j++) for (let q = 0; q < o.w; q++) { const c = (o.y + j) * W + o.x + q; if (this.own[c] === o.id) { this.mat[c] = AIR; this.own[c] = -1; } else if (this.own[c] === -2 - o.id) this.own[c] = -1; }
    const first = !this.found[o.key]; this.found[o.key] = (this.found[o.key] || 0) + 1; this._p = this.power();
    const ok = o.guess === o.name, base = Math.max(this.rate * (o.big ? 24 : 9), this.VL[o.layer] * (o.big ? 900 : 260)), v = base * (ok ? 3 : 1); this.gain(v); this.acc -= v;
    this.emit('found', { o, first, ok, v });
  }
  // ------------------------------------------------------------ ground that nothing holds up falls down
  settle() {
    const y0 = Math.max(0, this.front - 90 | 0), y1 = Math.min(this.H - 1, y0 + 230), n = (y1 - y0 + 1) * W, { mat, seen, stack } = this; seen.fill(0, 0, n); let sp = 0;
    const push = i => { if (seen[i]) return; const q = mat[y0 * W + i], m = q & 63; if (!m || m === WATER || m === LAVA || q & LOOSE) return; seen[i] = 1; stack[sp++] = i; };
    for (let y = 0; y <= y1 - y0; y++) { push(y * W); push(y * W + W - 1); } for (let x = 0; x < W; x++) push((y1 - y0) * W + x);
    while (sp) { const i = stack[--sp], x = i % W; if (x) push(i - 1); if (x < W - 1) push(i + 1); if (i >= W) push(i - W); if (i < n - W) push(i + W); }
    let f = 0; for (let i = 0; i < n; i++) if (!seen[i]) { const q = mat[y0 * W + i], m = q & 63; if (m && m !== WATER && m !== LAVA && !(q & LOOSE)) { mat[y0 * W + i] |= LOOSE; f++; } }
    if (f > 60) this.emit('rumble', { n: f });
  }
  flow() {
    const { mat, sh } = this, y0 = Math.max(1, this.front - 170 | 0), y1 = Math.min(this.H - 2, this.front + 120 | 0), odd = this.tick & 2;
    const mv = (a, b) => { mat[b] = mat[a]; mat[a] = AIR; const t = sh[b]; sh[b] = sh[a]; sh[a] = t; };
    for (let y = y1; y >= y0; y--) for (let k = 1; k < W - 1; k++) {
      const x = odd ? k : W - 1 - k; let c = y * W + x; const q = mat[c]; if (!q) continue; const m = q & 63;
      if (q & LOOSE || m === SAND) {
        let b = c + W; if (!mat[b]) { mv(c, b); c = b; b += W; if (!mat[b]) { mv(c, b); c = b; b += W; if (!mat[b]) mv(c, b); } }
        else if ((mat[b] & 63) === WATER) { const t = mat[b]; mat[b] = mat[c]; mat[c] = t; }
        else { const d = this.R() < 0.5 ? 1 : -1; if (!mat[b + d] && !mat[c + d]) mv(c, b + d); else if (!mat[b - d] && !mat[c - d]) mv(c, b - d); }
      } else if (m === WATER || m === LAVA) {
        if (m === LAVA && this.tick & 4) continue; let b = c + W;
        if (!mat[b]) { mv(c, b); if (m === WATER && !mat[b + W]) mv(b, b + W); }
        else if (m === WATER && (mat[b] & 63) === LAVA) { mat[b] = OBS; sh[b] = 2; mat[c] = AIR; if (this.R() < 0.2) this.emit('steam', { x, y }); }
        else { const d = this.R() < 0.5 ? 1 : -1; let p = c, s = 0; while (s < (m === WATER ? 5 : 1) && !mat[p + d] && p % W > 1 && p % W < W - 2) { p += d; s++; if (!mat[p + W]) break; } if (s) mv(c, p); if (!mat[p - W] && this.R() < (m === WATER ? 0.006 : 0.003)) mat[p] = AIR; } // open puddles dry up, buried lakes stay
      }
    }
  }
  scan() { // where the surface is, column by column
    const l = this.layers[this.cur], top = this.cur ? l.y0 + 1 : 0, q = this.cols || (this.cols = new Int16Array(R0 - L0 - 7)); let n = 0;
    for (let x = 0; x < W; x++) { let y = top, c = y * W + x; while (y < l.end && !(this.mat[c] && (this.mat[c] & 63) !== WATER && (this.mat[c] & 63) !== LAVA && !(this.mat[c] & LOOSE))) { y++; c += W; } this.ground[x] = y; if (x >= L0 + 4 && x <= R0 - 4) q[n++] = y; }
    q.sort(); let s = 0; const a = n * 0.2 | 0, b = n * 0.8 | 0; for (let i = a; i < b; i++) s += q[i]; this.front = s / (b - a); this.high = q[n * 0.28 | 0]; // ignore ledges left on the walls
  }
  // ------------------------------------------------------------ the crew at work
  roster() {
    for (let i = 0; i < CREW.length; i++) { const want = Math.min(CREW[i].max, this.count[i]); let have = 0; for (const a of this.ag) if (a.k === i) have++; while (have++ < want) this.ag.push(this.mk(i)); }
  }
  mk(k) { const x = L0 + 14 + this.R() * (R0 - L0 - 28); return { k, x, y: (this.cur ? this.layers[this.cur].y0 - 4 : 20) - this.R() * 20, vx: 0, vy: 0, d: this.R() < 0.5 ? 1 : -1, tx: x, st: 0, cd: this.R() * 40 | 0, t: this.R() * 1000 | 0, pw: 0, sw: 0, f: 0, late: 0, seg: null, id: this.R() * 1e6 | 0 }; }
  tap(x, y) {
    if (this.nug && Math.hypot(x - this.nug.x, y - this.nug.y) < 15) return this.grab(1);
    const p = this.tapPow(); x = clamp(x | 0, 3, W - 4); y |= 0; const before = this.money;
let Y = clamp(y, 4, this.H - 2), k = 0; if (this.solid(x, Y)) while (Y > 4 && this.solid(x, Y)) Y--; else while (k++ < 90 && !this.solid(x, Y + 1)) Y++;
    const l = this.layers[this.cur], G = this.ground; if (!this.bare && Y > l.plate - 4) { let b = -1; for (let d = 1; d < W && b < 0; d++) { if (x - d > L0 && G[x - d] < l.plate - 5) b = x - d; else if (x + d < R0 && G[x + d] < l.plate - 5) b = x + d; } if (b > 0) { x = b; Y = G[b] - 1; } } // nothing left here: help at the nearest spot
    this.carve(x, Y + 2, 4, p, null);
    if (this.kids === undefined) this.kids = 0; if (this.kids < 12) { this.kids++; this.ag.push({ k: -1, x, y: Y, vx: 0, vy: -1.6, d: this.R() < 0.5 ? 1 : -1, tx: x, st: 0, cd: 6, t: 0, pw: 0, sw: 0, f: 0, late: 0, life: 150, id: this.R() * 1e6 | 0 }); }
    this.emit('tap', { x, y: Y, v: this.money - before }); return this.money - before;
  }
  grab(hand) { const g = this.nug; if (!g) return 0; const v = Math.max(this.rate * (hand ? 15 : 5), this.VL[this.cur] * (hand ? 420 : 140)); this.nug = null; this.nugAt = this.time + 32 + this.R() * 26; this.gain(v); this.acc -= v; this.emit('nug', { x: g.x, y: g.y, v, hand }); return v; }
  fall(a, max = 3.4) { // returns true while in the air
    const x = clamp(a.x | 0, 1, W - 2); if (this.solid(x, (a.y | 0) + 1) && a.vy >= 0) { a.vy = 0; return false; }
    a.vy = Math.min(max, a.vy + 0.22); let s = Math.abs(a.vy), g = Math.sign(a.vy); a.acc = (a.acc || 0) + s; while (a.acc >= 1) { a.acc--; if (g > 0) { if (this.solid(x, (a.y | 0) + 1)) { a.vy = 0; a.acc = 0; return true; } a.y++; } else { if (this.solid(x, (a.y | 0) - 6)) { a.vy = 0; break; } a.y--; } } return true;
  }
  aim(a) { let b = -1, by = 1e9; for (let i = 0; i < 3; i++) { const x = L0 + 3 + this.R() * (R0 - L0 - 6) | 0, y = this.ground[x] + this.R() * 6 + Math.abs(x - a.x) * 0.05; if (y < by) { by = y; b = x; } } return b; }
  walk(a, v) {
    const dx = a.tx - a.x; if (Math.abs(dx) < 1.5) return 1; a.d = dx > 0 ? 1 : -1; const nx = a.x + a.d * v, X = nx | 0, Y = a.y | 0; a.f += v * 0.22;
    if (this.solid(X, Y)) { let k = 1; while (k <= 5 && this.solid(X, Y - k)) k++; if (k > 5) return 2; a.y -= Math.min(k, 1.4); a.x += a.d * v * 0.35; return 0; } a.x = nx; return 0;
  }
  step() {
    this.tick++; this.time += 1 / 60; const T = this.tick, l0 = this.layers[this.cur]; if (T % 6 === 1) this.scan(); if (T % 24 === 0 && !this.nophys) this.settle(); if (!(T & 1)) this.flow();
    if (T % 60 === 0) { this.rate += (this.acc - this.rate) * 0.3; this.acc = 0; this._p = this.power(); let wait = 0; const deep = this.high > this.layers[this.cur].plate - 16;
      for (const o of this.objs) if (!o.state && o.layer === this.cur) { const r = 1 - o.left / o.total; if (r > (o.big ? 0.88 : 0.84) || (r > 0.5 && this.front > o.y + o.h + 22) || (deep && !wait)) { this.finish(o); wait++; } else { wait++; if (!o.asked && r > (o.big ? 0.07 : 0.16)) { o.asked = 1; this.emit('ask', { o }); } } }
      this.bare = deep && !wait; }
    if (this.nug) { const g = this.nug; if (this.front > g.y - 3 || !this.solid(g.x, g.y)) this.grab(0); } else if (T % 60 === 30 && this.time > this.nugAt && !this.bare) { const y = this.front + 26 + this.R() * 26 | 0, x = 34 + this.R() * 112 | 0; if (y < l0.plate - 12) this.nug = { x, y }; }
    const n = []; for (const a of this.ag) if (a.k >= 0) n[a.k] = (n[a.k] || 0) + 1;
    const G = this.ground, l = this.layers[this.cur], H = this.HD[this.cur], tw = CREW.reduce((s, c, i) => s + (n[i] || 0) * c.w, 0) || 1, per = CREW.map(c => this._p * c.w / tw / 60);
    for (let q = this.ag.length - 1; q >= 0; q--) {
      const a = this.ag[q]; a.t++; if (a.sw > 0) a.sw--;
      if (a.late > 0) { if (--a.late === 0) { a.x = L0 + 10 + this.R() * (R0 - L0 - 20); a.y = l.y0 - 14 - this.R() * 20; a.vy = 0; if (a.seg) a.seg = null; a.free = 24; } continue; }
      if (a.free > 0) { a.free--; a.vy = Math.min(3, a.vy + 0.22); a.y += a.vy; continue; } // dropping through the broken plate
      const pw = a.k < 0 ? this.tapPow() * 0.3 / 60 : per[a.k]; a.pw = Math.min(a.pw + pw, pw * 400 + 40);
      const gx = clamp(a.x | 0, 1, W - 2), leftover = v => { if (v > 0) this.gain(v / H * this.VL[this.cur] * 0.5); };
      if (a.k <= 0) { // someone with a shovel
        if (a.k < 0 && --a.life < 0) { this.ag.splice(q, 1); this.kids--; this.emit('poof', { x: a.x, y: a.y - 4 }); continue; }
        if (a.cl) { // scrambling up a wall to get at the high ground
          if (!this.solid((a.x | 0) + a.d, a.y | 0)) { a.x += a.d * 1.6; a.cl = 0; } else if (this.solid(gx, (a.y | 0) - 9) || --a.ct < 0) a.cl = 0; else { a.y -= 0.85; a.f += 0.2; continue; }
        }
        if (this.fall(a)) { a.air = 1; continue; } if (a.air) { a.air = 0; a.tx = a.k < 0 ? a.x : this.aim(a); }
        if (this.solid(gx, a.y | 0)) { a.y--; if (this.solid(gx, (a.y | 0) - 4)) this.carve(gx, (a.y | 0) - 3, 3, a.pw, a); }
        const w = a.st ? 1 : this.walk(a, a.k < 0 ? 0.5 : 0.62);
        if (w === 2 && a.k === 0 && G[clamp(a.tx | 0, 0, W - 1)] < a.y - 7 && !this.solid(gx, (a.y | 0) - 10) && this.R() < 0.5) { a.cl = 1; a.ct = 130; } else if (w === 2) { if (--a.cd <= 0) { a.cd = 20; a.sw = 12; a.pw = this.carve((a.x | 0) + a.d * 3, (a.y | 0) - 3, 4, a.pw, a); } }
        else if (w === 1) { a.st = 1; if (--a.cd <= 0) { a.cd = 20; a.sw = 12; a.nn = (a.nn || 0) + 1; const had = a.n; a.pw = this.carve((a.x | 0) + a.d * 2, (a.y | 0) + 2, 4, a.pw, a); if (a.n === had && !this.bare && a.y > l.plate - 6) { a.nn = 4; a.st = 0; a.tx = this.aim(a); } if (a.pw > pw * 60) { leftover(a.pw - pw * 10); a.pw = pw * 10; } a.d = this.R() < 0.4 ? -a.d : a.d; if (a.nn % 5 === 0) { a.st = 0; a.tx = a.k < 0 ? clamp(a.x + (this.R() - 0.5) * 14, L0, R0) : this.R() < 0.5 ? clamp(a.x + (this.R() - 0.5) * 30, L0 + 2, R0 - 2) : this.aim(a); } } }
      } else if (a.k === 1) { // mole: just under the surface
        const X = clamp(gx + a.d * 6, 2, W - 3), goal = Math.min(G[X] + 7 + Math.sin(a.t * 0.03 + a.id) * 4, l.plate - 2), bur = this.solid(gx, (a.y | 0) + 1) || a.y > G[gx] - 2;
        if (!bur) { this.fall(a); continue; }
        const v = clamp(a.pw / (8 * H), 0.12, 1.25); a.x += a.d * v; a.y += clamp(goal - a.y, -0.55, 0.55); a.pw = this.carve(a.x + a.d * 3, a.y - 3, 4, a.pw, a); if (a.pw > pw * 90) { leftover(a.pw - pw * 20); a.pw = pw * 20; } a.f += v * 0.2; if (a.x < L0 + 6) a.d = 1; if (a.x > R0 - 6) a.d = -1;
      } else if (a.k === 2) { // bombs
        if (this.fall(a)) continue; if (this.solid(gx, a.y | 0)) a.y--; const w = this.walk(a, 0.7); if (w) a.tx = this.aim(a);
        if (--a.cd <= 0) { a.cd = 130 + this.R() * 50 | 0; a.sw = 16; if (this.bombs.length < 26) this.bombs.push({ x: a.x, y: a.y - 9, vx: a.d * (0.5 + this.R() * 0.9), vy: -2.4 - this.R(), f: 62, b: a.pw }); a.pw = 0; }
      } else if (a.k === 3) { // drill
        if (a.st === 1) { a.vy += 0.16; a.x += a.vx; a.y += a.vy; if (a.vy > 0 && a.y >= G[clamp(a.x | 0, 1, W - 2)] - 2) { a.st = 0; a.vy = 0; a.y = G[clamp(a.x | 0, 1, W - 2)] - 1; a.y0 = this.front; a.cd = 200; } continue; }
        const h = this.solid(gx, (a.y | 0) + 1) || this.solid(gx - 3, (a.y | 0) + 1) || this.solid(gx + 3, (a.y | 0) + 1); if (!h) { a.y += 1.6; continue; }
        for (let k = -1; k <= 1; k++) a.pw = this.carve(gx + k * 4, (a.y | 0) + 3, 3, a.pw, a); a.f += 0.4; if (a.pw > pw * 60) { leftover(a.pw - pw * 10); a.pw = pw * 10; } if (this.R() < 0.2) this.emit('spark', { x: a.x, y: a.y + 2, s: 1 });
        if (a.y > this.front + 30 || --a.cd < 0) { a.st = 1; const t = this.aim(a); a.vx = clamp((t - a.x) / 48, -2.4, 2.4); a.vy = -3.4 - Math.max(0, a.y - this.front) * 0.03; }
      } else if (a.k === 4) { // golem
        if (a.st === 1) { a.vy = Math.min(4.4, a.vy + 0.2); a.x = clamp(a.x + a.vx, L0 + 8, R0 - 8); a.y += a.vy; const X = a.x | 0; if (a.vy > 0 && a.y >= Math.min(G[X], G[clamp(X - 7, 1, W - 2)], G[clamp(X + 7, 1, W - 2)]) - 1) { a.st = 0; a.cd = 34; a.vy = 0; this.emit('slam', { x: a.x, y: a.y + 1 }); for (let k = 0; k < 9; k++) { const o = (k & 1 ? 1 : -1) * ((k + 1) >> 1) * 5; a.pw = this.carve(a.x + o, a.y + 3, 4, a.pw, a); } leftover(a.pw); a.pw = 0; } continue; }
        const X = a.x | 0; if (!this.solid(X, (a.y | 0) + 1) && a.y < G[X] - 1) { a.y += 2; if (a.y >= G[X] - 1) a.y = G[X] - 1; } if (--a.cd <= 0) { a.st = 1; const t = this.aim(a); a.vx = clamp((t - a.x) / 46, -1.5, 1.5); a.d = a.vx > 0 ? 1 : -1; a.vy = -4; }
      } else if (a.k === 5) { // worm
        if (!a.seg) { a.seg = []; for (let k = 0; k < 90; k++) a.seg.push(a.x, a.y - k * 0.5); a.an = 1.2; }
        const X = clamp(a.x + a.d * 16, L0, R0) | 0, goal = Math.min(G[X] + 16 + Math.sin(a.t * 0.021 + a.id) * 20, l.plate - 3), want = Math.atan2(goal - a.y, a.d * 16), df = ((want - a.an + Math.PI * 3) % TAU) - Math.PI; a.an += clamp(df, -0.06, 0.06);
        const inG = a.y > G[gx] - 1, v = inG ? clamp(a.pw / (11 * H), 0.25, 1.5) : 1.5; a.x += Math.cos(a.an) * v; a.y += Math.sin(a.an) * v; if (a.x < L0 + 12) a.d = 1; if (a.x > R0 - 12) a.d = -1; a.x = clamp(a.x, 6, W - 7); a.seg.pop(); a.seg.pop(); a.seg.unshift(a.x, a.y);
        if (inG) { a.pw = this.carve(a.x + Math.cos(a.an) * 4, a.y + Math.sin(a.an) * 4, 7, a.pw, a); if (a.pw > pw * 60) { leftover(a.pw - pw * 10); a.pw = pw * 10; } }
      } else if (a.k === 6) { // satellite beam
        a.x = (L0 + R0) / 2 + Math.sin(a.t * (0.006 + (a.id % 7) * 0.0007) + a.id) * (R0 - L0) * 0.47; const X = clamp(a.x | 0, 3, W - 4); let y = G[X]; a.y = y; a.pw = this.carve(X, y + 2, 4, a.pw, a); if (a.pw > pw * 40) { leftover(a.pw - pw * 6); a.pw = pw * 6; } if (this.R() < 0.4) this.emit('spark', { x: a.x, y, s: 2 });
      } else if (a.k === 7) { // dragon
        const ty = this.front - 58 + Math.sin(a.t * 0.017 + a.id) * 12, ox = a.x; a.x = (L0 + R0) / 2 + Math.sin(a.t * 0.0087 + a.id) * 58; a.y += clamp(ty - a.y, -2.4, 2.4); a.d = a.x > ox ? 1 : -1; a.f += 0.09; const br = (a.t + a.id) % 170 < 95; a.sw = br ? 2 : 0;
        if (br) { const X = clamp(a.x + a.d * 34 + Math.sin(a.t * 0.2) * 5, L0, R0) | 0, Y = G[X]; a.fx = X; a.fy = Y; if (!(a.t & 1)) { a.pw = this.carve(X, Y + 2, 6, a.pw, a); this.emit('fire', { x: a.x + a.d * 19, y: a.y - 4, tx: X, ty: Y }); } if (a.pw > pw * 140) { leftover(a.pw - pw * 80); a.pw = pw * 80; } }
      } else if (a.k === 8) { // black hole
        const c = (a.t + a.id * 7) % 330; if (c === 1 || a.st === 0) { a.st = 1; a.x = this.aim(a); a.y = Math.min(G[a.x | 0] + 12, l.plate - 3); a.r = 0; } a.r = c < 60 ? c / 60 : c < 250 ? 1 : Math.max(0, 1 - (c - 250) / 24);
        if (c < 250) { const rr = 5 + a.r * 20 * Math.min(1, c / 200); for (let k = 0; k < 5; k++) { const an = this.R() * TAU, d = rr * Math.sqrt(this.R()), X = a.x + Math.cos(an) * d, Y = a.y + Math.sin(an) * d; const b = a.pw; a.pw = this.carve(X, Y, 3, a.pw / 2, a) + a.pw / 2; if (b !== a.pw && this.R() < 0.6) this.emit('suck', { x: X, y: Y, a }); } } else if (c === 250) { this.emit('pop', { x: a.x, y: a.y }); leftover(a.pw); a.pw = 0; }
      }
    }
    for (let i = this.bombs.length - 1; i >= 0; i--) { const b = this.bombs[i]; b.f--; b.vy = Math.min(3, b.vy + 0.13); const X = clamp(b.x + b.vx, 3, W - 4); if (this.solid(X | 0, b.y | 0)) { b.vx *= -0.4; } else b.x = X; for (let k = 0; k < Math.ceil(Math.abs(b.vy)); k++) { if (b.vy > 0 && this.solid(b.x | 0, (b.y | 0) + 1)) { b.vy = 0; b.vx *= 0.7; break; } b.y += Math.sign(b.vy) * Math.min(1, Math.abs(b.vy)); } if (b.f <= 0) { this.bombs.splice(i, 1); const r = clamp(Math.sqrt(b.b / (H * 3.2)) * 1.15, 5, 14), rest = this.boom(b.x, b.y + 2, r, b.b); if (rest > 0) this.gain(rest / H * this.VL[this.cur] * 0.5); } }
  }
  // ------------------------------------------------------------ keeping it for next time
  save() {
    const run = []; let v = 0, n = 0; const end = Math.min(this.H, this.layers[this.cur].end) * W; for (let i = 0; i < end; i++) { const s = this.mat[i] ? 1 : 0; if (s === v) n++; else { run.push(n); v = s; n = 1; } } run.push(n);
    return { v: 1, seed: this.seed, planet: this.planet, money: this.money, earned: this.earned, count: this.count, found: this.found, stars: this.stars, dug: this.dug, time: Math.round(this.time), cur: this.cur, hp: this.layers[this.cur].hp, rate: this.rate, ob: this.objs.filter(o => o.state || o.asked).map(o => [o.id, o.state, o.asked, o.guess]), run: run.map(q => q.toString(36)).join(' ') };
  }
  static load(s) {
    const w = new World(s.seed, s.planet); w.money = s.money; w.earned = s.earned; w.count = CREW.map((_, i) => s.count[i] || 0); w.found = s.found || {}; w.stars = s.stars || 0; w.dug = s.dug; w.time = s.time; w.cur = s.cur; w.rate = s.rate || 0;
    for (let i = 0; i < w.cur; i++) { const l = w.layers[i]; l.broken = true; l.hp = 0; for (let y = l.plate; y < l.end; y++) for (let x = 0; x < W; x++) w.mat[y * W + x] = x < 5 || x > W - 6 ? STONE : AIR; } w.layers[w.cur].hp = s.hp;
    let i = 0, v = 0; for (const t of s.run.split(' ')) { const n = parseInt(t, 36); if (!v) { for (let k = 0; k < n; k++) { const c = i + k; if (w.mat[c]) { w.mat[c] = AIR; const o = w.own[c]; if (o >= 0) { w.objs[o].left--; w.own[c] = -2 - o; } } } } i += n; v ^= 1; }
    for (const [id, st, as, g] of s.ob || []) { const o = w.objs[id]; o.asked = as; o.guess = g; if (st) { o.state = 1; o.left = 0; for (let j = 0; j < o.h; j++) for (let q = 0; q < o.w; q++) { const c = (o.y + j) * W + o.x + q; if (w.own[c] === id || w.own[c] === -2 - id) w.own[c] = -1; } } }
    w.nugAt = w.time + 12; w._p = w.power(); w.scan(); w.roster(); for (const a of w.ag) { a.y = Math.max(4, w.front - 40 - w.R() * 40); } return w;
  }
}
const api = { World, LAYERS, CREW, MILE, GROW, W, SKY, L0, R0, LOOSE, HARD, VAL, noise, hash, clamp, rng, M: { AIR, DIRT, STONE, SAND, ORE, RICH, GEM, WATER, LAVA, TNT, PLATE, GRASS, BRICK, PIPE, OBS, WOOD, GLOW } };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Dig = api;
})(typeof window !== 'undefined' ? window : globalThis);
