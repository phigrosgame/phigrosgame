/* 星球模擬核心：只有規則，沒有畫面。瀏覽器與 Node 都能跑。 */
(function (root) {
'use strict';
const W = 48, H = 24, N = W * H, MAXSP = 16;
const ERAS = ['部落', '農耕', '青銅', '鐵器', '帝國', '工業', '原子', '資訊', '太空'];
const DIALS = {
  sun:  { name: '陽光', lo: '冰封', hi: '焦土' },
  sea:  { name: '海水', lo: '乾涸', hi: '汪洋' },
  oxy:  { name: '氧氣', lo: '稀薄', hi: '濃厚' },
  quake:{ name: '地殼', lo: '平靜', hi: '狂暴' },
  rad:  { name: '輻射', lo: '穩定', hi: '突變' }
};
const POWERS = {
  rain:   { name: '降雨', cost: 10, desc: '滋潤一片土地，乾旱的文明會感謝你' },
  bolt:   { name: '閃電', cost: 8,  desc: '劈中生物，當場引發大突變' },
  lift:   { name: '升陸', cost: 15, desc: '海底隆起，變成新陸地或高山' },
  sink:   { name: '沉陸', cost: 15, desc: '陸地沉沒，能把物種隔開' },
  volcano:{ name: '火山', cost: 20, desc: '噴發後土地更肥沃，也會燒死附近的生物' },
  aurora: { name: '極光', cost: 12, desc: '天空發光，看見的文明會更相信你' },
  meteor: { name: '隕石', cost: 35, desc: '大滅絕。空出來的位置會讓新物種冒出來' }
};
const GK = ['size','leg','wing','fin','lung','eye','fur','shell','horn','jaw','brain','hand','soc'];

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = v => v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v);
const NX = new Int16Array(N * 4);
for (let i = 0; i < N; i++) {
  const x = i % W, y = (i / W) | 0;
  NX[i*4] = y * W + (x + 1) % W; NX[i*4+1] = y * W + (x + W - 1) % W;
  NX[i*4+2] = y > 0 ? i - W : y * W + (x + W/2) % W;
  NX[i*4+3] = y < H - 1 ? i + W : y * W + (x + W/2) % W;
}
const LAT = new Float32Array(N), AREA = new Float32Array(N);
for (let i = 0; i < N; i++) { const y = (i / W) | 0; LAT[i] = ((y + .5) / H - .5) * Math.PI; AREA[i] = Math.cos(LAT[i]); }

/* ---- 3D 雜訊地形，左右無接縫 ---- */
function hash3(x, y, z, s) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296;
}
function vnoise(x, y, z, s) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = t => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const L = (a, b, t) => a + (b - a) * t, h = (a, b, c) => hash3(xi + a, yi + b, zi + c, s);
  return L(L(L(h(0,0,0), h(1,0,0), u), L(h(0,1,0), h(1,1,0), u), v), L(L(h(0,0,1), h(1,0,1), u), L(h(0,1,1), h(1,1,1), u), v), w);
}
function sphereNoise(lat, lon, freq, oct, s) {
  const c = Math.cos(lat), x = c * Math.cos(lon), y = Math.sin(lat), z = c * Math.sin(lon);
  let a = .5, f = freq, r = 0, t = 0;
  for (let o = 0; o < oct; o++) { r += a * vnoise(x * f + 9, y * f + 17, z * f + 31, s + o * 101); t += a; a *= .5; f *= 2.03; }
  return r / t;
}
const cellLL = i => [LAT[i], ((i % W) + .5) / W * Math.PI * 2];

/* ---- 語言：子音 × 母音，每個音節配一個漢字，寫得出也唸得出 ---- */
const CONS = ['k','g','t','d','m','n','s','z','l','r','b','h'];
const VOW = ['a','e','i','o','u'];
const HZ = { k:'卡克奇科庫', g:'嘎格吉戈古', t:'塔特提托圖', d:'達德迪多杜', m:'瑪梅米莫姆', n:'納內尼諾努',
  s:'薩瑟西索蘇', z:'札澤吉佐祖', l:'拉列利洛盧', r:'剌雷里羅魯', b:'巴貝比波布', h:'哈赫希霍胡' };
const CONCEPTS = ['神','水','火','地','天','死','家','戰','謝','求','冷','熱','人','光'];

/* ================= 建立世界 ================= */
function create(seed, opt) {
  opt = opt || {};
  const S = {
    v: 1, seed: seed >>> 0, rs: (seed ^ 0x9e3779b9) >>> 0, t: 0, year: 0, name: '',
    dials: { sun: 2, sea: 5, oxy: 1, quake: 3, rad: 4 }, eff: {}, winter: 0, instab: 0,
    dialT: -999, jam: null, power: 30,
    elevMod: new Float32Array(N), rain: new Float32Array(N), ash: new Float32Array(N), glow: new Float32Array(N),
    V: new Float32Array(N), owner: new Int16Array(N).fill(-1), green: 0,
    species: [], nextSp: 1, dead: 0, nations: [], nextNa: 1, cities: [], wars: [], ruins: [], prayers: [], fallen: 0,
    log: [], ms: {}, goal: 0, heat: 0, civ0: 0, stats: { wars: 0, world: 0, nukes: 0, born: 0, extinct: 0, prayers: 0, arks: 0 },
    seeded: false, ark: null, legacy: opt.legacy || null, fx: []
  };
  const r = R(S);
  if (opt.legacy) S.power = 60;
  S.dials.sun = 2; S.dials.sea = 4 + (r() * 3 | 0); S.dials.quake = 2 + (r() * 4 | 0); S.dials.rad = 4 + (r() * 2 | 0);
  Object.assign(S.eff, S.dials);
  S.name = mkWord(mkLang(S), S, 2 + (r() * 2 | 0)).hz + '星';
  S.dry = .85 + r() * .3; S.tilt = 30 + r() * 26;
  attach(S); envCalc(S);
  return S;
}
function R(S) { return function () { let t = S.rs = (S.rs + 0x6D2B79F5) >>> 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/* 不存檔的衍生資料 */
function attach(S) {
  const def = (k, v) => Object.defineProperty(S, k, { value: v, writable: true, enumerable: false, configurable: true });
  def('E0', new Float32Array(N)); def('M0', new Float32Array(N)); def('T', new Float32Array(N)); def('M', new Float32Array(N));
  def('sea', new Uint8Array(N)); def('F', new Float32Array(N)); def('coast', new Uint8Array(N)); def('lv', 0); def('envV', 0);
  def('Hs', new Float32Array(N)); def('Hb', new Float32Array(N)); def('Cs', new Float32Array(N)); def('Hn', new Float32Array(N)); def('tmp', new Float32Array(N));
  for (let i = 0; i < N; i++) { const [a, o] = cellLL(i); S.E0[i] = sphereNoise(a, o, 1.7, 5, S.seed & 0xffff); S.M0[i] = sphereNoise(a, o, 2.3, 3, (S.seed >>> 4 & 0xffff) + 777); }
  def('sorted', Float32Array.from(S.E0).sort());
  for (const sp of S.species) prep(sp);
}
function seaLevel(S) { return S.sorted[clamp((N * (.24 + S.eff.sea * .075)) | 0, 2, N - 3)]; }

function envCalc(S) {
  const lv = S.lv = seaLevel(S), e = S.eff, base = 1 + e.sun * 5.8 - S.winter + (S.heat || 0);
  const oxyLand = clamp((e.oxy - 2.6) / 1.6, 0, 1);
  let land = 0;
  for (let i = 0; i < N; i++) {
    const h = S.E0[i] + S.elevMod[i] - lv, la = Math.abs(LAT[i]) / 1.571;
    const sea = S.sea[i] = h < 0 ? 1 : 0; if (!sea) land++;
    let T = base - la * la * S.tilt - (sea ? 0 : h * 95); if (sea) T = T * .8 + 3;
    const band = Math.abs(la - .32) < .1 ? .13 : 0;
    const M = clamp((S.M0[i] - .28) * 1.35 * S.dry + e.sea * .035 - band + S.rain[i] - Math.max(0, T - 34) * .02, 0, 1);
    S.T[i] = T; S.M[i] = M;
    const gt = Math.exp(-((T - 21) ** 2) / 420);
    S.F[i] = sea ? gt * (h > -.075 ? 1 : .42) : gt * smooth(M * 1.25) * oxyLand * S.green * (1 + .5 * S.ash[i]) * (h > .2 ? .35 : 1);
    if (S.glow[i] > .3) S.F[i] *= .5;
  }
  for (let i = 0; i < N; i++) { let c = 0; for (let k = 0; k < 4; k++) if (S.sea[NX[i*4+k]] !== S.sea[i]) c = 1; S.coast[i] = c; }
  S.landFrac = land / N; S.envV++;
}

/* ================= 基因 ================= */
function prep(sp) {
  Object.defineProperty(sp, 'sc', { value: new Float32Array(N), writable: true, enumerable: false, configurable: true });
  Object.defineProperty(sp, 'scV', { value: -1, writable: true, enumerable: false, configurable: true });
  derive(sp); return sp;
}
function derive(sp) {
  const g = sp.g;
  sp.speed = clamp(.5 * smooth(g.leg) + .6 * smooth(g.wing) + .4 * smooth(g.fin) - .25 * g.shell - .15 * g.size + .15, .05, 1);
  sp.def = clamp(.42 * g.shell + .3 * g.horn + .25 * sp.speed + .22 * g.size + .12 * g.eye + .15 * g.soc + .15 * g.brain, 0, .92);
  sp.hunt = clamp(.15 + .45 * g.jaw + .3 * sp.speed + .2 * g.eye + .15 * g.soc + .15 * g.brain, 0, 1.2);
  sp.carn = g.jaw > .52 ? 1 : 0;
  sp.guild = sp.carn ? 2 : g.size > .42 ? 1 : 0;
}
function scoreAt(S, sp, i) {
  const g = sp.g, ox = clamp(S.eff.oxy / 6, .1, 1.5);
  let med;
  if (S.sea[i]) {
    med = .55 + .5 * g.fin - .38 * smooth(g.leg) * (1 - g.fin) - .22 * g.wing - .1 * g.lung - .1 * g.fur;
  } else {
    const L = smooth((g.lung - .12) * 1.6);
    if (L <= 0) return 0;
    med = L * (.28 + .8 * smooth(g.leg) + .16 * g.hand - .3 * g.fin * (1 - smooth(g.leg)));
    if (S.coast[i]) med = Math.max(med, .34 + g.lung * .4);
    const hi = S.E0[i] + S.elevMod[i] - S.lv;
    if (hi > .13) med *= .55 + .55 * Math.max(g.wing, g.leg * .55);
    med += .34 * smooth(g.wing) * clamp(ox, 0, 1.2) * (1 - g.size * .9) * L;
    if (S.eff.oxy < 2.6) med *= .3;
  }
  const d = S.T[i] - g.topt, dd = d < 0 ? d / (1 + 1.6 * g.fur) : d * (1 + .7 * g.fur);
  const th = Math.exp(-(dd * dd) / 260);
  const f = S.V[i];
  const ben = .22 * g.size * ox + .13 * g.eye + .12 * g.brain + (.2 + .5 * S.instab) * g.brain + .2 * g.brain * g.hand + .16 * g.brain * g.soc + .07 * g.soc + (sp.carn ? .1 * g.jaw : 0) + sp.def * .16 * S.pred;
  const cost = .20 * g.size * (1.15 - f) + .055 * g.shell + .035 * g.horn + .03 * g.fur + .03 * g.eye + .15 * g.brain * g.brain + .025 * g.hand + .07 * g.wing + .02 * g.leg + .02 * g.fin + .06 * (sp.carn ? 0 : g.jaw);
  return Math.max(0, med * th * (1 + ben) - cost);
}
function scoreAll(S, sp) { for (let i = 0; i < N; i++) sp.sc[i] = scoreAt(S, sp, i); sp.scV = S.t; }
function gdist(a, b) { let d = 0; for (const k of GK) d += (a[k] - b[k]) ** 2; d += ((a.topt - b.topt) / 45) ** 2; return Math.sqrt(d); }

const HUES = [['赤',.02],['橙',.08],['金',.14],['黃',.17],['碧',.33],['青',.48],['藍',.6],['紫',.76],['粉',.9],['紅',.98]];
function nameSp(S, g) {
  const r = R(S); let hue = '赤', bd = 9;
  for (const [n, h] of HUES) { const d = Math.min(Math.abs(h - g.hue), 1 - Math.abs(h - g.hue)); if (d < bd) { bd = d; hue = n; } }
  const c = [];
  if (g.horn > .5) c.push('角'); if (g.shell > .5) c.push('甲'); if (g.fur > .5) c.push('絨'); if (g.jaw > .52) c.push('牙');
  if (g.size > .75) c.push('巨'); if (g.eye > .75) c.push('瞳'); if (g.brain > .6) c.push('智'); if (g.hand > .5) c.push('掌');
  const land = g.lung > .4 && g.leg > .3;
  const P = g.plan || 0, big = g.size > .5;
  let base = g.size < .1 && g.leg < .3 && g.fin < .35 ? '泡' : g.wing > .45 ? [g.fur > .4 ? '鳥' : big ? '翼龍' : '飛鼠', '浮靈', '飛蟲', '飛蛇', '飛章'][P] :
    land ? [g.fur > .4 ? '獸' : big ? '龍' : g.shell > .5 ? '龜' : '蜥', '菇', big ? '巨蟹' : '蟲', '蛇', '章'][P] : [g.leg > .3 ? '蠑螈' : g.shell > .5 ? '螺' : '魚', '水母', g.shell > .4 ? '蟹' : '蝦', '鰻', '烏賊'][P];
  let pre = c.length ? c[(r() * c.length) | 0] : ['斑','紋','星','影','棘','露','霧','砂'][(r() * 8) | 0];
  let n = hue + pre + base;
  if (S.species.some(s => s.name === n)) n = hue + (c[1] && c[1] !== pre ? c[1] : ['長','短','南','北','山','谷','夜','晨'][(r() * 8) | 0]) + pre + base;
  return n;
}
function newSp(S, g, parent) {
  const sp = prep({ id: S.nextSp++, g, parent: parent ? parent.id : 0, pname: parent ? parent.name : '', born: S.year, n: new Float32Array(N), pop: 0, peak: 0, gen: parent ? parent.gen + 1 : 1, civ: 0, name: '' });
  sp.name = nameSp(S, g); S.species.push(sp); S.stats.born++; return sp;
}

/* ================= 事件紀錄 ================= */
function log(S, txt, imp, cell, icon) {
  S.log.push({ y: Math.round(S.year), t: S.t, x: txt, i: imp || 1, c: cell == null ? -1 : cell, k: icon || 'dot' });
  if (S.log.length > 420) { const j = S.log.findIndex(l => l.i < 2); S.log.splice(j < 0 || j > 300 ? 0 : j, 1); }
}
function mile(S, key, txt, cell, pw) { if (S.ms[key]) return false; S.ms[key] = S.t || 1; log(S, txt, 3, cell, 'star'); S.power = Math.min(100, S.power + (pw || 8)); S.fx.push({ k: 'mile', txt }); return true; }

function seedLife(S, cell) {
  if (S.seeded) return false;
  let c = cell;
  if (c == null || !S.sea[c]) { let b = -1; for (let i = 0; i < N; i++) if (S.sea[i] && S.F[i] > b) { b = S.F[i]; c = i; } }
  const r = R(S), g = { size: .04, leg: 0, wing: 0, fin: .08, lung: 0, eye: 0, fur: 0, shell: 0, horn: 0, jaw: 0, brain: 0, hand: 0, soc: .05, hue: r(), topt: S.st ? 22 : clamp(S.T[c], 4, 26), pat: r(), plan: 0 };
  if (S.legacy) { g[S.legacy.gene] = .4; g.hue = S.legacy.hue; }
  const sp = newSp(S, g); sp.n[c] = .4; for (let k = 0; k < 4; k++) if (S.sea[NX[c*4+k]]) sp.n[NX[c*4+k]] = .2;
  S.seeded = true; for (let i = 0; i < N; i++) if (S.sea[i]) S.V[i] = .1;
  log(S, S.legacy ? `「${sp.name}」乘著方舟的種子落入海中` : `第一個細胞「${sp.name}」在海裡誕生`, 3, c, 'cell'); S.fx.push({ k: 'born', c }); return true;
}

/* 突變：沒有目標，隨機改幾個基因，能不能活交給環境 */
function mutate(S, big) {
  const r = R(S); if (!S.species.length) return;
  let tot = 0; const w = S.species.map(s => { const v = Math.sqrt(s.pop) + .5; tot += v; return v; });
  let x = r() * tot, k = 0; while (k < w.length - 1 && (x -= w[k]) > 0) k++;
  /* 剛踏進新環境的族群變得最快 */
  if (!big && r() < .45) for (let q = 0; q < 30; q++) { const c = (r() * N) | 0; if (S.sea[c]) continue; let b = null, v = .01; for (const s of S.species) if (s.n[c] > v) { v = s.n[c]; b = s; } if (b) { mutateSp(S, b, 0, c); return; } }
  mutateSp(S, S.species[k], big);
}
function pickCell(S, sp) { const r = R(S); let x = r() * sp.pop, last = -1; for (let i = 0; i < N; i++) if (sp.n[i] > .002) { last = i; x -= sp.n[i]; if (x <= 0) return i; } return last; }
function mutateSp(S, sp, big, at) {
  const r = R(S); let c = at != null ? at : pickCell(S, sp); if (c < 0) return null;
  if (r() < .5) { const q = NX[c*4 + (r() * 4 | 0)]; c = q; }
  const g = Object.assign({}, sp.g), m = (.13 + S.eff.rad * .024) * (big || 1), cnt = 1 + (r() * 2.4 | 0) + (big ? 2 : 0);
  const gs = () => (r() + r() + r() - 1.5) * 1.6;
  for (let j = 0; j < cnt; j++) {
    const kk = GK[(r() * GK.length) | 0]; let d = gs() * m;
    g[kk] = clamp(g[kk] + d, 0, 1);
  }
  /* 一旦開始變聰明，聰明的更容易找到伴侶：失控的性擇 */
  if (g.brain > .28 && r() < .3) { const kk = ['brain', 'brain', 'hand', 'soc'][(r() * 4) | 0]; g[kk] = clamp(g[kk] + r() * m * .7, 0, 1); }
  g.topt = clamp(g.topt + gs() * 5 * (big || 1), -14, 48); g.hue = (g.hue + gs() * .05 * (big || 1) + 1) % 1; if (r() < .2) g.pat = r();
  if (g.size < .15) { g.brain = Math.min(g.brain, .15); g.hand = Math.min(g.hand, .1); }
  const cand = { g }; derive(cand);
  const s1 = scoreAt(S, cand, c), s0 = scoreAt(S, sp, c);
  if (s1 <= .06 || s1 < s0 * .985) return null;                       /* 夭折 */
  const d = gdist(g, sp.g);
  const wide = sp.pop > 1.5;
  const land = !S.sea[c]; let room = S.species.length < MAXSP; if (g.lung < .35 && S.species.length > 7) { let k = 0; for (const q of S.species) if (q.g.lung < .35) k++; if (k >= 9) room = false; }
  if (!room && s1 > s0 * 1.12) { let lo = null; for (const q of S.species) if (!q.civ && q !== sp && q.id !== S.mineId && q.pop < 1.6 && (!lo || q.pop < lo.pop)) lo = q; if (lo) { S.species.splice(S.species.indexOf(lo), 1); S.stats.extinct++; room = true; } }
  if (d > (S.species.length < 6 ? .13 : land && s1 > s0 * 1.05 ? .14 : .23) && wide && room && r() < .6 && !sp.civ) {
    g.hue = (g.hue + gs() * .22 + 1) % 1; g.pat = r(); if (g.size < .24 ? r() < .6 : g.size < .4 && r() < .1) g.plan = (r() * 5) | 0;   /* 身體藍圖只在還很小的時候會改，之後就定型 */
    const n = newSp(S, g, sp); n.n[c] = Math.max(.12, sp.n[c] * .5); sp.n[c] *= .5; scoreAll(S, n);
    for (let q = 0; q < 4; q++) { const z = NX[c*4+q]; if (n.sc[z] > .05) { n.n[z] = .08; } }
    marks(S, n, c); if (S.species.length > 3 && S.year) log(S, `「${n.name}」從「${sp.name}」分支出來`, 1, c, 'branch');
    return n;
  }
  /* 整個物種慢慢往有利的方向漂移 */
  /* 你的子民只會小幅自然變化，大的改變由玩家選的環境壓力決定 */
  if (sp.id === S.mineId) { sp.g.topt += (g.topt - sp.g.topt) * (S.st && S.st.ch < 1 ? .03 : .3); scoreAll(S, sp); return sp; }
  const f = sp.civ ? .08 : .5 / (1 + sp.pop * .007);
  /* 只有對多數族群有利才擴散 */
  let a = 0, b = 0; for (let q = 0; q < 5; q++) { const z = pickCell(S, sp); if (z >= 0) { a += scoreAt(S, cand, z); b += scoreAt(S, sp, z); } }
  if (a >= b) { for (const kk of GK) sp.g[kk] += (g[kk] - sp.g[kk]) * f; sp.g.topt += (g.topt - sp.g.topt) * f; derive(sp); scoreAll(S, sp); marks(S, sp, c); if (!sp.civ && r() < .04) sp.name = nameSp(S, sp.g); }
  return sp;
}
function marks(S, sp, c) {
  const g = sp.g, n = sp.name;
  if (g.size > .12) mile(S, 'multi', `「${n}」學會抱成一團：多細胞生物出現了`, c, 10);
  if (g.fin > .35) mile(S, 'fin', `「${n}」長出鰭，開始游泳`, c);
  if (g.eye > .35) mile(S, 'eye', `「${n}」睜開眼睛，第一次看見光`, c);
  if (g.shell > .4) mile(S, 'shell', `「${n}」長出硬殼`, c);
  if (g.jaw > .52) mile(S, 'jaw', `「${n}」開始吃別的生物：獵食者出現了`, c);
  if (g.leg > .35) mile(S, 'leg', `「${n}」長出腳`, c, 12);
  if (g.wing > .45) mile(S, 'wing', `「${n}」張開翅膀飛起來了`, c, 12);
  if (g.fur > .45) mile(S, 'fur', `「${n}」長出毛，不怕冷了`, c);
  if (g.horn > .5) mile(S, 'horn', `「${n}」頂著一對角`, c);
  if (g.size > .8) mile(S, 'giant', `「${n}」長成了巨獸`, c);
  if (g.hand > .4) mile(S, 'hand', `「${n}」有了能抓東西的手`, c, 12);
  if (g.brain > .5) mile(S, 'brain', `「${n}」開始會想事情`, c, 12);
}

/* ================= 生態 ================= */
function ecology(S) {
  const { Hs, Hb, Cs, Hn, V, F } = S, r = R(S);
  Hs.fill(0); Hb.fill(0); Cs.fill(0); Hn.fill(0);
  for (const sp of S.species) {
    if (S.t - sp.scV > 7) scoreAll(S, sp);
    const B = sp.guild === 0 ? Hs : sp.guild === 1 ? Hb : Cs, n = sp.n, sc = sp.sc;
    for (let i = 0; i < N; i++) { const v = n[i]; if (v > 0) { B[i] += v * sc[i]; if (!sp.carn) Hn[i] += v; } }
  }
  let predSum = 0, hTot = 0;
  for (let i = 0; i < N; i++) { V[i] += (F[i] - V[i]) * .03 + .0005; if (V[i] < 0) V[i] = 0; hTot += Hn[i]; }
  const dir = S.t & 3, tmp = S.tmp;
  for (const sp of S.species) {
    const n = sp.n, sc = sp.sc, gl = sp.guild, B = gl === 0 ? Hs : gl === 1 ? Hb : Cs, mv = .02 + .05 * sp.speed, fly = sp.g.wing > .45;
    let pop = 0; tmp.fill(0);
    for (let i = 0; i < N; i++) {
      let v = n[i]; if (v <= 0) continue;
      const s = sc[i], K = gl === 2 ? Hn[i] * .32 * sp.hunt : V[i] * (gl === 0 ? .55 : .5);
      let gr = B[i] > 1e-5 ? K * s / B[i] : 0; if (gr > 2.2) gr = 2.2;
      if (s < .04) gr = fly ? .85 : 0;
      v += v * .11 * (gr * (s > .04 ? 1 : 1) - 1);
      if (!sp.carn && Cs[i] > .001) { const l = Math.min(.09, .16 * Cs[i] / (Hn[i] + .05)) * (1 - sp.def); v -= v * l; predSum += l * v; }
      if (v < .0015) { n[i] = 0; continue; }
      const out = v * mv, j = NX[i*4+dir]; tmp[j] += out; n[i] = v - out;
    }
    for (let i = 0; i < N; i++) { if (tmp[i] > 0) { if (sc[i] > .03 || fly) n[i] += tmp[i]; else n[i] += tmp[i] * .2; } pop += n[i]; }
    sp.pop = pop; if (pop > sp.peak) sp.peak = pop;
  }
  S.pred = S.pred == null ? 0 : S.pred + (clamp(predSum / (hTot + .1) * 40, 0, 1.4) - S.pred) * .02;
  for (let k = S.species.length - 1; k >= 0; k--) {
    const sp = S.species[k];
    if (sp.pop < .05) {
      if (sp.id === S.mineId) { S.lost = sp; }
      else if (sp.civ) continue;
      if (S.species.length === 1) { const c = bestCell(S, sp); sp.n[c] += .15; sp.g.topt += (S.T[c] - sp.g.topt) * .5; sp.scV = -9; S.lost = null; continue; }   /* 生命會找到出路 */
      S.species.splice(k, 1); S.stats.extinct++; S.dead++;
      if (sp.peak > 25) log(S, `「${sp.name}」滅絕了`, 2, -1, 'skull');
    }
  }
}
function bestCell(S, sp) { let b = -1, c = 0; for (let i = 0; i < N; i++) { const v = S.F[i] * (S.sea[i] ? 1 : sp.g.lung > .3 ? 1 : 0); if (v > b) { b = v; c = i; } } return c; }

/* ================= 文明 ================= */
function mkLang(S) {
  const r = R(S), c = CONS.slice(), v = VOW.slice(); const take = (a, n) => { const o = []; while (o.length < n) o.push(a.splice((r() * a.length) | 0, 1)[0]); return o; };
  const L = { c: take(c, 5), v: take(v, 3), fam: (r() * 1e6) | 0, w: {}, gl: (r() * 1e9) | 0 };
  const seen = {}; for (const k of CONCEPTS) { let w, t = 0; do w = mkWord(L, S, k === '神' ? 3 : 1 + (r() * 2 | 0) + (t > 4 ? 1 : 0)); while (seen[w.la] && t++ < 20); seen[w.la] = 1; L.w[k] = w; } return L;
}
function syl(c, v) { return { la: c + v, hz: HZ[c][VOW.indexOf(v)] }; }
function mkWord(L, S, n) { const r = R(S); let la = '', hz = ''; for (let i = 0; i < n; i++) { const s = syl(L.c[(r() * L.c.length) | 0], L.v[(r() * L.v.length) | 0]); la += s.la; hz += s.hz; } return { la, hz }; }
/* 分家之後，整套語言會一起音變：例如所有 k 變成 g */
function drift(S, L) {
  const r = R(S), from = L.c[(r() * L.c.length) | 0]; let to = CONS[(r() * CONS.length) | 0]; const vf = L.v[(r() * L.v.length) | 0], vt = VOW[(r() * 5) | 0];
  const M = { c: L.c.map(x => x === from ? to : x), v: L.v.map(x => x === vf ? vt : x), fam: L.fam, w: {}, gl: L.gl ^ ((r() * 4096) | 0), shift: `${from}→${to}` };
  for (const k in L.w) { const la = L.w[k].la.split('').map(x => x === from ? to : x === vf ? vt : x).join(''); let hz = ''; for (let i = 0; i < la.length; i += 2) hz += syl(la[i], la[i+1]).hz; M.w[k] = { la, hz }; }
  return M;
}
const NCOL = ['#e8503a','#3f8fd6','#f2c230','#8a56c8','#3fae6a','#ef8fb4','#f08a2c','#4cc4c0','#b8c23a','#c04a86','#7a86e8','#a8683c'];
const GOV = ['長老會','酋長國','神權國','王國','帝國','共和國','聯邦','理事會'];
function newNation(S, sp, cell, from) {
  const r = R(S), L = from ? drift(S, from.lang) : mkLang(S), w = mkWord(L, S, 2 + (r() < .35 ? 1 : 0)), id = S.nextNa++;
  const used = S.nations.map(n => n.color); let color = NCOL.find(c => !used.includes(c)) || NCOL[id % NCOL.length];
  const n = { id, name: w.hz, la: w.la, sp: sp.id, spn: sp.name, color, lang: L, pop: from ? from.pop * .4 : 1, tech: from ? from.tech : 0, faith: from ? clamp(-from.faith, -60, 60) : 12 + r() * 25, aggr: .2 + r() * .6 + sp.g.jaw * .3, cells: 0, hab: 0, hab0: null, born: S.year, wars: 0, wins: 0, tower: 0, ark: 0, gov: from ? 5 : 0, truce: 0, cap: cell, dead: 0 };
  S.nations.push(n); S.owner[cell] = id; S.cities.push({ c: cell, n: id, cap: 1, b: S.year, name: mkWord(L, S, 2).hz }); return n;
}
const blame = (n, t) => { n.why = (n.why || []).filter(x => x !== t); n.why.push(t); if (n.why.length > 3) n.why.shift(); };
const nat = (S, id) => S.nations.find(n => n.id === id);
const spOf = (S, n) => S.species.find(s => s.id === n.sp);
const eraOf = n => Math.min(8, n.tech | 0);

function checkSapience(S) {
  if (S.nations.length > 7) return;
  for (const sp of S.species) {
    if (sp.civ || sp.pop < 6) continue; if (S.st && (S.st.ch < 2 || (S.st.ch < 4 && sp.id !== S.mineId))) continue; const g = sp.g;
    if (g.brain > .66 && (g.hand > .34 || g.soc > .55)) {
      const land = g.lung > .3; const cs = []; const r = R(S);
      for (let t = 0; t < 300 && cs.length < 3 + (r() * 2 | 0); t++) { const c = pickCell(S, sp); if (c < 0 || S.owner[c] >= 0 || (land && S.sea[c]) || S.V[c] < .1) continue; if (cs.every(q => cdist(q, c) > 5)) cs.push(c); }
      if (!cs.length) continue;
      sp.civ = 1; const first = !S.ms.civ;
      const ns = cs.map(c => newNation(S, sp, c));
      if (first) S.civ0 = S.year; if (first) mile(S, 'civ', `「${sp.name}」抬頭看向天空，問了第一個問題：「你是誰？」`, cs[0], 25);
      else log(S, `又一個物種「${sp.name}」學會了說話`, 3, cs[0], 'star');
      log(S, `${ns.map(n => n.name).join('、')}，${ns.length} 個部落點起營火`, 3, cs[0], 'fire');
      S.fx.push({ k: 'civ', c: cs[0], sp: sp.id }); return;
    }
  }
}
function cdist(a, b) { let dx = Math.abs(a % W - b % W); if (dx > W/2) dx = W - dx; return Math.hypot(dx * Math.cos((LAT[a] + LAT[b]) / 2), ((a / W) | 0) - ((b / W) | 0)); }
function habit(S, n, sp, i) { return clamp(sp.sc[i] * 1.2 + eraOf(n) * .035, 0, 1.2) * (S.V[i] * .85 + .15 * Math.min(1, n.tech / 6)) * (S.glow[i] > .4 ? .3 : 1); }

function civ(S) {
  const r = R(S), t = S.t;
  if (t % 4 === 0) { for (const n of S.nations) { n.cells = 0; n.hs = 0; n.tT = 0; n.tM = 0; }
    const by = {}; for (const n of S.nations) by[n.id] = [n, spOf(S, n)];
    for (let i = 0; i < N; i++) { const o = S.owner[i]; if (o < 0) continue; const q = by[o]; if (!q || !q[1]) { S.owner[i] = -1; continue; }
      const water = q[1].g.lung < .3; if (!!S.sea[i] !== water && S.sea[i] !== (water ? 1 : 0)) { S.owner[i] = -1; continue; }
      q[0].cells++; q[0].hs += habit(S, q[0], q[1], i); q[0].tT += S.T[i]; q[0].tM += S.M[i]; } }
  for (const n of S.nations.slice()) {
    const sp = spOf(S, n); if (!sp) { fall(S, n, '族人全部消失'); continue; }
    if (t % 4 === 0) {
      const era = eraOf(n), target = n.hs * (3 + era * era * 1.6 + (era > 4 ? 60 : 0)); n.pop += (target - n.pop) * (target < n.pop ? .06 : .035);
      n.hab = n.cells ? n.hs / n.cells : 0;
      if (n.hab0 == null) n.hab0 = n.hab;
      const d = n.hab - n.hab0; n.hab0 += d * .12;
      if (t - S.dialT < 90 && Math.abs(d) > .002) { n.faith = clamp(n.faith + (d > 0 ? d * 42 : d * 60), -100, 100); if (d < -.01) blame(n, '你改了環境，他們的田變差了'); }
      n.faith += (-(era >= 5 ? 14 : 0) - n.faith) * .0009;
      if (n.cells < 1 || n.pop < .12) { fall(S, n, n.cells < 1 ? '失去了最後一塊土地' : '餓死在自己的城裡'); continue; }
      const war = S.wars.some(w => w.a.includes(n.id) || w.b.includes(n.id));
      const pe = eraOf(n); n.tech = Math.min(S.st && S.st.ch === 3 && n.id === S.favId ? 8.99 : 8.99, n.tech + (S.st && S.st.ch >= 3 ? .0042 : .0095) * (.55 + .16 * Math.log2(1 + n.pop)) * (war ? 1.35 : 1) * (n.faith > 50 ? .85 : 1.05) * (n.tech > 4 ? .5 : 1) * (n.hab < .12 ? .5 : 1) * (S.favId === n.id ? 1.2 + .2 * (S.st.cul.trade || 0) : 1));
      const ne = eraOf(n); if (ne > pe) { n.gov = ne < 2 ? 1 : n.faith > 45 ? 2 : ne < 4 ? 3 : ne < 6 ? (n.aggr > .5 ? 4 : 5) : n.aggr > .7 ? 4 : 6; const key = 'era' + ne; const tx = ['', '學會種田，不再流浪', '煉出第一把青銅刀', '煉出了鐵', '建立官僚與大道', '點燃蒸汽機，煙囪冒煙', '敲開了原子', '把全世界連成一張網', '飛出大氣層']; if (!S.ms[key]) mile(S, key, `${n.name}${tx[ne]}：${ERAS[ne]}時代`, n.cap, 6); else log(S, `${n.name}進入${ERAS[ne]}時代`, 1, n.cap, 'era'); }
    }
    /* 擴張 */
    if (r() < .32 + n.pop * .004) expand(S, n, sp, r);
    const mine = S.cities.filter(c => c.n === n.id).length;
    if (t % 8 === 0 && mine < 1 + n.cells / 11 && S.cities.length < 46) { let c = -1; for (let k = 0; k < 14; k++) { const q = (r() * N) | 0; if (S.owner[q] === n.id && S.cities.every(z => cdist(z.c, q) > 2.6)) { c = q; break; } } if (c >= 0) S.cities.push({ c, n: n.id, cap: 0, b: S.year, name: mkWord(n.lang, S, 2).hz }); }
    /* 分裂 */
    if (t % 20 === 0 && n.cells > 60 && S.nations.length < 9 && r() < .02 + (n.cells - 60) * .0006) schism(S, n, sp, r);
    /* 反抗 */
    if (n.faith < -45 && eraOf(n) >= 3) { n.tower += .22; if (n.tower > 40 && !n.tw) { n.tw = 1; log(S, `${n.name}開始建造「弒神塔」，砲口對準你`, 3, n.cap, 'rebel'); S.fx.push({ k: 'tower', c: n.cap, n: n.id }); S.alert = { k: 'tower', n: n.id }; }
      if (n.tower >= 100) { n.tower = 0; n.tw = 0; const ks = Object.keys(DIALS), d = ks[(r() * ks.length) | 0]; S.jam = { d, until: t + 160, by: n.name }; S.power = Math.max(0, S.power - 25); n.faith += 12; log(S, `${n.name}的弒神塔開火了！你的「${DIALS[d].name}」旋鈕被打壞，神力流失`, 3, n.cap, 'rebel'); mile(S, 'godshot', `凡人第一次傷到了神`, n.cap, 0); S.fx.push({ k: 'godshot', c: n.cap, d }); S.alert = { k: 'shot', n: n.id, nm: n.name, d }; } }
    else if (n.tower > 0) { n.tower -= .15; if (n.tower <= 0) { n.tower = 0; if (n.tw) { n.tw = 0; log(S, `${n.name}拆掉了弒神塔`, 2, n.cap, 'dot'); } } }
    if (n.faith > 60 && !n.temple) { n.temple = 1; log(S, `${n.name}為你蓋了一座大神殿，稱你為「${n.lang.w['神'].hz}」`, 2, n.cap, 'temple'); mile(S, 'worship', `有人開始崇拜你了`, n.cap, 15); }
    /* 方舟 */
    if (eraOf(n) >= 8 && n.id !== S.favId) { n.ark += .2; if (n.ark >= 100) { n.ark = 0; n.tech = 3.2; n.pop *= .4; n.gov = 1; S.stats.arks++; const g = sp.g; let bk = 'fin', bv = 0; for (const k of ['leg','wing','fin','eye','fur','shell','horn','hand']) if (g[k] > bv) { bv = g[k]; bk = k; } S.ark = { by: n.name, sp: sp.name, gene: bk, hue: g.hue, y: Math.round(S.year) }; log(S, `${n.name}發射了星際方舟，帶著「${sp.name}」的種子飛向別的星球。留下來的人慢慢忘了怎麼修機器`, S.stats.arks < 4 ? 3 : 2, n.cap, 'ark'); S.fx.push({ k: 'ark', c: n.cap }); } }
  }
  if (t % 10 === 0) diplomacy(S, r);
  for (const w of S.wars.slice()) battle(S, w, r);
  if (S.t % 40 === 0) prayers(S, r);
  if (S.nations.length === 0) for (const sp of S.species) if (sp.civ) { sp.civ = 0; sp.g.brain = Math.min(sp.g.brain, .5); derive(sp); }
}
function expand(S, n, sp, r) {
  const era = eraOf(n); let c = -1;
  for (let k = 0; k < 26; k++) { const q = (r() * N) | 0; if (S.owner[q] === n.id) { c = q; break; } }
  if (c < 0) c = n.cap; if (S.owner[c] !== n.id) return;
  const water = sp.g.lung < .3 ? 1 : 0; let q = NX[c*4 + (r() * 4 | 0)];
  if (S.sea[q] !== water && era >= 2 && !water && r() < .3) { const dx = (r() * 2 - 1) * (4 + era * 3) | 0, dy = (r() * 2 - 1) * (3 + era) | 0; const y = clamp(((c / W) | 0) + dy, 0, H - 1); q = y * W + ((c % W) + dx + W * 4) % W; if (S.owner[q] < 0 && !S.sea[q] && habit(S, n, sp, q) > .08) mile(S, 'sail', `${n.name}的船隊橫渡大海，發現新大陸`, q, 6); }
  if (S.sea[q] !== water || S.owner[q] >= 0) return;
  if (habit(S, n, sp, q) > .05 && r() < .75) { S.owner[q] = n.id; n.cells++; sp.n[q] = Math.max(sp.n[q], .05); if (S.ruins.includes(q)) { S.ruins.splice(S.ruins.indexOf(q), 1); n.tech = Math.min(8.9, n.tech + .25); log(S, `${n.name}挖出古代廢墟，讀懂了前人的知識`, 2, q, 'ruin'); } }
}
function schism(S, n, sp, r) {
  const cs = S.cities.filter(c => c.n === n.id && !c.cap); if (!cs.length) return; const c = cs[(r() * cs.length) | 0];
  S.cities.splice(S.cities.indexOf(c), 1); const m = newNation(S, sp, c.c, n); let k = 0;
  for (let i = 0; i < N; i++) if (S.owner[i] === n.id && cdist(i, c.c) < cdist(i, n.cap)) { S.owner[i] = m.id; k++; }
  for (const z of S.cities) if (S.owner[z.c] === m.id) z.n = m.id; n.pop *= .62;
  log(S, `${n.name}分裂，${m.name}獨立建國，說起不同的腔調（${m.lang.shift}）`, 2, c.c, 'split');
}
function fall(S, n, why) {
  S.nations.splice(S.nations.indexOf(n), 1); S.fallen++;
  for (let i = 0; i < N; i++) if (S.owner[i] === n.id) S.owner[i] = -1;
  for (const c of S.cities.filter(c => c.n === n.id)) if (S.ruins.length < 20) S.ruins.push(c.c);
  S.cities = S.cities.filter(c => c.n !== n.id); S.prayers = S.prayers.filter(p => p.n !== n.id);
  for (const w of S.wars) { w.a = w.a.filter(x => x !== n.id); w.b = w.b.filter(x => x !== n.id); }
  log(S, `${n.name}滅亡：${why}`, 2, n.cap, 'skull');
  if (!S.nations.length) { log(S, '最後一個文明消失了，城市慢慢長滿青草', 3, n.cap, 'skull'); S.fx.push({ k: 'dark', c: n.cap }); }
}
function borders(S) { const m = new Map(); for (let i = 0; i < N; i++) { const a = S.owner[i]; if (a < 0) continue; for (let k = 0; k < 4; k += 3) { const b = S.owner[NX[i*4+k]]; if (b >= 0 && b !== a) { const key = a < b ? a * 1000 + b : b * 1000 + a; m.set(key, (m.get(key) || 0) + 1); } } for (let k = 1; k < 3; k++) {} } return m; }
function atWar(S, a, b) { return S.wars.some(w => (w.a.includes(a) && w.b.includes(b)) || (w.a.includes(b) && w.b.includes(a))); }
function busy(S, a) { return S.wars.some(w => w.a.includes(a) || w.b.includes(a)); }
function diplomacy(S, r) {
  if (S.nations.length < 2) return; const m = borders(S);
  for (const a of S.nations) for (const b of S.nations) { if (a.id >= b.id || atWar(S, a.id, b.id) || a.truce > S.t || b.truce > S.t) continue;
    const bd = m.get(a.id * 1000 + b.id) || 0, far = eraOf(a) >= 5 && eraOf(b) >= 5; if (!bd && !far) continue;
    const fg = Math.abs(a.faith - b.faith) / 200, kin = a.lang.fam === b.lang.fam ? -.12 : .06;
    const ten = (a.aggr + b.aggr) * .28 + fg * .6 + kin + Math.min(.25, bd * .012) + (a.hab < .2 || b.hab < .2 ? .15 : 0) - (eraOf(a) >= 7 ? .12 : 0);
    if (r() < Math.max(0, ten - .2) * .06 && S.wars.length < 3) declare(S, a, b, fg > .32 ? 'faith' : a.hab < .2 || b.hab < .2 ? 'food' : 'land', r); }
}
function declare(S, a, b, why, r) {
  const w = { a: [a.id], b: [b.id], s: S.t, y: S.year, why, cas: 0, c: a.cap, name: '', world: 0, na: a.name, nb: b.name };
  const era = Math.max(eraOf(a), eraOf(b));
  for (const n of S.nations) if (n !== a && n !== b && !busy(S, n.id) && n.truce < S.t && r() < (era >= 5 ? .55 : era >= 3 ? .32 : .15)) (Math.abs(n.faith - a.faith) + (n.lang.fam === a.lang.fam ? -30 : 0) < Math.abs(n.faith - b.faith) + (n.lang.fam === b.lang.fam ? -30 : 0) ? w.a : w.b).push(n.id);
  const k = w.a.length + w.b.length; S.stats.wars++;
  if (era >= 4 && k >= 4 && k >= S.nations.length * .6) { w.world = ++S.stats.world; w.name = `第${cnNum(w.world)}次世界大戰`; }
  else w.name = `${a.name}・${b.name}${why === 'faith' ? '聖戰' : why === 'food' ? '饑荒戰爭' : '戰爭'}`;
  const tx = why === 'faith' ? '為了「神到底存不存在」' : why === 'food' ? '為了搶糧食' : '為了邊界';
  log(S, `${w.name}爆發：${a.name}與${b.name}${tx}開打${k > 2 ? `，共 ${k} 國參戰` : ''}`, w.world ? 3 : 2, a.cap, 'war'); S.fx.push({ k: 'war', c: a.cap, w: w.world }); S.wars.push(w);
}
function cnNum(n) { const d = '零一二三四五六七八九'; return n < 10 ? d[n] : n < 100 ? (n >= 20 ? d[(n / 10) | 0] : '') + '十' + (n % 10 ? d[n % 10] : '') : String(n); }
function strength(S, ids) { let v = 0; for (const i of ids) { const n = nat(S, i); if (n) v += (n.pop + 1) * (1 + n.tech * .35) * (.8 + n.aggr * .4) * (S.favId === n.id ? 1.5 + .4 * (S.st.cul.war || 0) : 1); } return v; }
function battle(S, w, r) {
  w.a = w.a.filter(x => nat(S, x)); w.b = w.b.filter(x => nat(S, x)); const sa = strength(S, w.a), sb = strength(S, w.b), dur = S.t - w.s;
  if (!w.a.length || !w.b.length || (dur > 60 && r() < .012) || dur > 320) return peace(S, w, sa, sb);
  for (let k = 0; k < 46; k++) { const i = (r() * N) | 0, o = S.owner[i]; if (o < 0) continue; const A = w.a.includes(o), B = w.b.includes(o); if (!A && !B) continue;
    let j = NX[i*4 + (r() * 4 | 0)], p = S.owner[j]; if (p < 0 && r() < .1) { j = (r() * N) | 0; p = S.owner[j]; } if (p < 0) continue; if (!(A ? w.b : w.a).includes(p)) continue;
    const pw = A ? sa / (sa + sb) : sb / (sa + sb); if (r() > pw * pw * 1.2) continue;
    S.owner[j] = o; w.c = j; const cs = .01 + r() * .03, L = nat(S, p), Wn = nat(S, o); w.cas += (L.pop * cs + Wn.pop * cs * .4) * .2; L.pop *= 1 - cs * .2; Wn.pop *= 1 - cs * .08; S.fx.push({ k: 'clash', c: j });
    const ct = S.cities.find(z => z.c === j); if (ct) { ct.n = o; if (ct.cap) { ct.cap = 0; L.cap2 = 1; const rest = S.cities.find(z => z.n === p); log(S, `${Wn.name}攻陷${L.name}的首都${ct.name}`, 2, j, 'war'); Wn.wins++; if (rest) { rest.cap = 1; L.cap = rest.c; } else { Wn.lang.w['戰'] = L.lang.w['戰']; for (let q = 0; q < N; q++) if (S.owner[q] === p) S.owner[q] = o; const nm = L.name; fall(S, L, `被${Wn.name}吞併`); S.ruins = S.ruins.filter(z => z !== j); return; } } }
    break; }
  if (r() < .0035) { const all = w.a.concat(w.b), id = all[(r() * all.length) | 0], n = nat(S, id); if (n && eraOf(n) >= 6) { nuke(S, n, w, r); let ch = r(); const en = w.a.includes(id) ? w.b : w.a; for (const e of en.slice()) { const m = nat(S, e); if (m && eraOf(m) >= 6 && ch < .75) for (let q = 0; q < 1 + r() * 3; q++) nuke(S, m, w, r); } } }
}
function nuke(S, n, w, r) {
  const en = w.a.includes(n.id) ? w.b : w.a, ts = S.cities.filter(c => en.includes(c.n)); if (!ts.length) return; const c = ts[(r() * ts.length) | 0], L = nat(S, c.n); S.stats.nukes++;
  S.winter = Math.min(26, S.winter + 3.2); for (let i = 0; i < N; i++) { const d = cdist(i, c.c); if (d < 2.6) { S.glow[i] = 1; S.V[i] *= .1; for (const sp of S.species) sp.n[i] *= .15; if (d < 1.6) S.owner[i] = -1; } }
  if (L) { w.cas += L.pop * .16; L.pop *= .7; L.tech = Math.max(2.5, L.tech - .55); } S.cities.splice(S.cities.indexOf(c), 1); if (S.ruins.length < 20) S.ruins.push(c.c);
  if (L && c.cap) { const q = S.cities.find(z => z.n === L.id); if (q) { q.cap = 1; L.cap = q.c; } }
  log(S, `${n.name}對${c.name}投下核彈，一座城市消失了`, 3, c.c, 'nuke'); mile(S, 'nuke', '核子冬天開始，陽光變暗', c.c, 0); S.fx.push({ k: 'nuke', c: c.c });
}
function peace(S, w, sa, sb) {
  S.wars.splice(S.wars.indexOf(w), 1); for (const i of w.a.concat(w.b)) { const n = nat(S, i); if (n) { n.truce = S.t + 200 + eraOf(n) * 60; n.wars++; n.aggr = clamp(n.aggr - .06, .08, 1); } }
  const win = !w.a.length ? 0 : !w.b.length ? 1 : sa > sb * 1.35 ? 1 : sb > sa * 1.35 ? 0 : -1; const nm = win < 0 ? null : (win ? w.na : w.nb);
  log(S, `${w.name}結束，${nm ? nm + '一方獲勝' : '兩邊都打累了，簽下和約'}，約 ${fmtPop(w.cas)}人死去`, w.world ? 3 : 1, w.c, 'peace');
}
function fmtPop(v) { const p = v * 1e4 * 3; return p >= 1e8 ? (p / 1e8).toFixed(1) + ' 億' : p >= 1e4 ? Math.round(p / 1e4) + ' 萬' : Math.max(1, Math.round(p)) + ''; }

/* 祈禱：文明看自己的處境開口，不是亂數抽題 */
function prayers(S, r) {
  for (const p of S.prayers.slice()) if (S.t > p.until) { S.prayers.splice(S.prayers.indexOf(p), 1); const n = nat(S, p.n); if (n) { n.faith = clamp(n.faith - 7, -100, 100); blame(n, '求你幫忙，你沒有回應'); log(S, `${n.name}的祈禱沒有回應，有人開始懷疑你`, 1, n.cap, 'dot'); } }
  if (S.prayers.length >= 2) return; const c = S.nations.filter(n => (!S.st || n.id === S.favId) && n.cells > 2 && n.tech < 7 && n.faith > -45 && !S.prayers.some(p => p.n === n.id)); if (!c.length || r() < .45) return;
  const n = c[(r() * c.length) | 0], sp = spOf(S, n); if (!sp) return; const T = n.tT / n.cells, M = n.tM / n.cells, d = T - sp.g.topt; let q = null;
  if (d < -5 && S.dials.sun < 9) q = { k: 'sun', dir: 1, x: '太冷了，請讓太陽更亮', w: ['求','光'] }; else if (d > 5 && S.dials.sun > 1) q = { k: 'sun', dir: -1, x: '大地在燒，請讓太陽暗一點', w: ['求','冷'] };
  else if (M < .42) q = { k: 'rain', x: '好久沒下雨了，請降雨', w: ['求','水'] }; else if (S.dials.quake > 5) q = { k: 'quake', dir: -1, x: '地一直在搖，請讓它安靜', w: ['求','地'] };
  else if (n.faith < 55) q = { k: 'aurora', x: '你真的在嗎？請給我們一個記號', w: ['求','天'] }; else q = { k: 'rain', x: '播種的季節到了，請降雨', w: ['求','水'] };
  q.n = n.id; q.until = S.t + 220; q.from = S.dials[q.k]; S.prayers.push(q); S.fx.push({ k: 'pray', c: n.cap, n: n.id });
}
function answer(S, p) {
  const n = nat(S, p.n); S.prayers.splice(S.prayers.indexOf(p), 1); if (!n) return; n.faith = clamp(n.faith + 24, -100, 100); S.power = Math.min(100, S.power + 14); S.stats.prayers++;
  log(S, `你回應了${n.name}的祈禱，他們高喊「${n.lang.w['神'].hz}・${n.lang.w['謝'].hz}」`, 2, n.cap, 'temple'); S.fx.push({ k: 'answered', c: n.cap, n: n.id }); mile(S, 'answer', '你第一次回應了祈禱', n.cap, 5);
}

/* ================= 玩家 ================= */
function setDial(S, k, v) {
  if (S.jam && S.jam.d === k && S.t < S.jam.until) return false; v = clamp(Math.round(v), 0, 10); const old = S.dials[k]; if (v === old) return false; S.dials[k] = v; S.dialT = S.t;
  for (const p of S.prayers.slice()) if (p.k === k && Math.sign(v - p.from) === p.dir) answer(S, p); return true;
}
function cast(S, k, c) {
  const P = POWERS[k]; if (!P || S.power < P.cost) return false; const r = R(S); S.power -= P.cost; const near = f => { for (let i = 0; i < N; i++) { const d = cdist(i, c); if (d < 6) f(i, d); } };
  const seen = (rad, f) => { for (const n of S.nations) { let hit = 0; for (let i = 0; i < N; i++) if (S.owner[i] === n.id && cdist(i, c) < rad) hit++; if (hit) f(n, hit); } };
  if (k === 'rain') { near((i, d) => { if (d < 4) S.rain[i] = Math.min(.5, S.rain[i] + .34 * (1 - d / 5)); }); seen(4, n => { const p = S.prayers.find(p => p.n === n.id && p.k === 'rain'); if (p) answer(S, p); else n.faith = clamp(n.faith + 5, -100, 100); }); }
  else if (k === 'lift' || k === 'sink') { near((i, d) => { if (d < 3.2) S.elevMod[i] = clamp(S.elevMod[i] + (k === 'lift' ? 1 : -1) * .13 * (1 - d / 3.6), -.5, .5); }); if (k === 'sink') seen(2.2, (n, h) => { n.faith = clamp(n.faith - 6 * h, -100, 100); blame(n, '你讓他們的土地沉進海裡'); log(S, `大地在${n.name}腳下沉沒`, 2, c, 'rebel'); }); }
  else if (k === 'volcano') { near((i, d) => { if (d < 3) { S.elevMod[i] += .1 * (1 - d / 3); S.ash[i] = 1; const s = d < 1.6 ? .15 : .6; for (const sp of S.species) sp.n[i] *= s; } }); seen(2.6, n => { n.faith = clamp(n.faith - 16, -100, 100); n.pop *= .94; blame(n, '你讓火山在他們家噴發'); }); log(S, '火山噴發', 1, c, 'fire'); }
  else if (k === 'aurora') seen(9, n => { const p = S.prayers.find(p => p.n === n.id && p.k === 'aurora'); if (p) answer(S, p); else n.faith = clamp(n.faith + 13, -100, 100); });
  else if (k === 'bolt') { let b = null, v = 0; for (const sp of S.species) { let q = 0; near((i, d) => { if (d < 2.6) q += sp.n[i]; }); if (q > v) { v = q; b = sp; } } let ok = null; if (b) { let at = c; if (b.n[c] < .002) { let m = 0; near((i, d) => { if (d < 2.6 && b.n[i] > m) { m = b.n[i]; at = i; } }); } for (let q = 0; q < 24 && !ok; q++) { const z = mutateSp(S, b, 2.4, at); if (z && z !== b) ok = z; } log(S, ok ? `閃電劈中「${b.name}」，變出了「${ok.name}」` : `閃電劈中「${b.name}」，牠抖了一下，好像變得有點不一樣`, 2, c, 'bolt'); } seen(2, n => { n.faith = clamp(n.faith - 5, -100, 100); blame(n, '你用閃電劈他們'); }); }
  else if (k === 'meteor') { S.winter = Math.min(26, S.winter + 7); near((i, d) => { if (d < 5.5) { const s = d < 3 ? .02 : .35; for (const sp of S.species) sp.n[i] *= s; S.V[i] *= s; if (d < 2.2) { S.elevMod[i] -= .07; S.owner[i] = -1; } S.glow[i] = Math.max(S.glow[i], d < 3 ? .8 : .2); } });
    for (const z of S.cities.filter(z => cdist(z.c, c) < 2.4)) { S.cities.splice(S.cities.indexOf(z), 1); if (z.cap) { const n = nat(S, z.n), q = S.cities.find(x => x.n === z.n); if (n && q) { q.cap = 1; n.cap = q.c; } } }
    for (const n of S.nations) { const d = cdist(n.cap, c); n.faith = clamp(n.faith - (d < 5 ? 48 : 14), -100, 100); blame(n, '你丟了隕石'); if (d < 4) { n.pop *= .45; if (n.tower) { n.tower = 0; n.tw = 0; log(S, `隕石砸爛了${n.name}的弒神塔`, 3, c, 'rebel'); } } } for (let q = 0; q < 10; q++) mutate(S, 1.6); log(S, '你丟下一顆隕石，天空黑了', 3, c, 'nuke'); }
  S.fx.push({ k: 'cast', p: k, c }); envCalc(S); return true;
}

/* ================= 主迴圈 ================= */
function tick(S) {
  S.t++; const r = R(S);
  if (!S.seeded) { ease(S); if (S.t % 4 === 0) envCalc(S); return; }
  const inCiv = S.nations.length > 0; S.year += inCiv ? 2 : 6e5;
  ease(S);
  for (let i = S.t & 7; i < N; i += 8) { S.rain[i] *= .965; S.ash[i] *= .985; S.glow[i] *= .97; }
  S.winter *= .9955;
  let em = 0; for (const n of S.nations) { const e = eraOf(n); if (e === 5 || e === 6) em += n.cells * .000045; else if (e === 7) em += n.cells * .000015; } S.heat = clamp((S.heat || 0) * .9988 + em, 0, 16);
  if (S.heat > 5) mile(S, 'warm', '煙囪太多，星球發燒了。你可以把陽光調暗來救他們', -1, 0);
  if (S.eff.oxy > 3 && S.green < 1) { S.green = Math.min(1, S.green + .0035); if (S.green > .25) mile(S, 'green', '苔蘚爬上岸，陸地第一次變綠', greenCell(S), 12); }
  if (r() < S.eff.quake * .0011) quake(S, r);
  if (S.t % 8 === 0) envCalc(S);
  ecology(S);
  const rate = .16 + S.eff.rad * .075; if (r() < rate) mutate(S); if (r() < rate) mutate(S);
  if (S.t % 10 === 0) { checkSapience(S); firsts(S); }
  if (inCiv || S.nations.length) civ(S); else if (S.t % 50 === 0) for (const sp of S.species) sp.civ = 0;
  let tem = 0; for (const n of S.nations) if (n.faith > 30) tem += n.faith / 100;
  S.power = Math.min(100, S.power + .022 + S.species.length * .0022 + tem * .02);
  if (S.jam && S.t >= S.jam.until) S.jam = null;
  if (S.fx.length > 40) S.fx.splice(0, S.fx.length - 40);
}
function greenCell(S) { for (let i = 0; i < N; i++) { const q = (i * 397) % N; if (!S.sea[q] && S.F[q] > .05) return q; } return 0; }
function ease(S) { let ch = 0; for (const k in S.dials) { const d = S.dials[k] - S.eff[k]; if (Math.abs(d) > .005) { const s = Math.sign(d) * Math.min(Math.abs(d), .045); S.eff[k] += s; ch += Math.abs(s); } else S.eff[k] = S.dials[k]; } S.instab = clamp(S.instab + ch * .055 - .0012 + S.eff.quake * .00012, 0, 1); }
function quake(S, r) {
  let c = (r() * N) | 0; if (Math.abs(LAT[c]) > 1.3) return; const up = r() < .62; for (let i = 0; i < N; i++) { const d = cdist(i, c); if (d < 2.6) { S.elevMod[i] = clamp(S.elevMod[i] + (up ? .05 : -.05) * (1 - d / 3), -.5, .5); if (up && d < 2) S.ash[i] = .7; } }
  S.instab = Math.min(1, S.instab + .04); S.fx.push({ k: 'quake', c }); if (S.eff.quake > 5) for (const n of S.nations) if (cdist(n.cap, c) < 3) { n.pop *= .95; n.faith -= 3; }
}
function firsts(S) {
  if (!S.ms.shore) for (const sp of S.species) { let l = 0; for (let i = 0; i < N; i++) if (!S.sea[i]) l += sp.n[i]; if (l > 1.2) { let c = 0, m = 0; for (let i = 0; i < N; i++) if (!S.sea[i] && sp.n[i] > m) { m = sp.n[i]; c = i; } mile(S, 'shore', `「${sp.name}」爬上陸地，踩下第一個腳印`, c, 15); break; } }
  if (S.species.length >= 10) mile(S, 'div', '十個物種同時活著，星球熱鬧起來了', -1, 10);
}

/* 目標：永遠告訴玩家下一步，以及要動哪個旋鈕 */
const GOALS = [
  { id: 'seed',  x: '在海裡放下第一個細胞', ok: S => S.seeded, tip: '點星球上的海洋' },
  { id: 'warm',  x: '把陽光調到 4 以上，讓海水變暖', ok: S => S.dials.sun >= 4 || S.ms.civ, act: ['dial', 'sun', 1], tip: '太冷了，細胞分裂很慢' },
  { id: 'multi', x: '等細胞抱成一團', ok: S => S.ms.multi, tip: '輻射越高，突變越多', act: ['speed'] },
  { id: 'oxy',   x: '把氧氣調到 5 以上，植物才能上岸', ok: S => S.dials.oxy >= 5 || S.ms.shore, act: ['dial', 'oxy', 1], tip: '沒有氧氣，陸地永遠是石頭' },
  { id: 'green', x: '等陸地變綠', ok: S => S.ms.green, act: ['speed'], tip: '苔蘚正在往岸上爬' },
  { id: 'shore', x: '等第一隻動物爬上岸', ok: S => S.ms.shore, act: ['speed'], tip: '急的話，用閃電劈岸邊的生物' },
  { id: 'leg',   x: '讓生物長出腳', ok: S => S.ms.leg, act: ['power', 'bolt'], tip: '閃電會引發大突變' },
  { id: 'brain', x: '讓生物開始思考', ok: S => S.ms.brain, act: ['dial', 'sun', 0], tip: '環境一直變，聰明的才活得下來。來回調旋鈕試試' },
  { id: 'civ',   x: '等第一個文明誕生', ok: S => S.ms.civ, act: ['speed'], tip: '要有大腦，加上手或群居' },
  { id: 'answer',x: '回應一次祈禱', ok: S => S.ms.answer, act: ['pray'], tip: '看上面的對話框，照他們要的做' },
  { id: 'temple',x: '讓一個國家信仰超過 60', ok: S => S.ms.worship, act: ['power', 'aurora'], tip: '回應祈禱、放極光、把氣候調舒服' },
  { id: 'era5',  x: '見證工業革命', ok: S => S.ms.era5, act: ['speed'], tip: '人口越多，科技越快' },
  { id: 'space', x: '讓文明活到太空時代', ok: S => S.ms.era8, act: ['speed'], tip: '小心核戰。信仰差太多的國家容易開打' },
  { id: 'ark',   x: '等方舟發射，把種子帶去新星球', ok: S => S.ark, act: ['speed'], tip: '新星球的第一個細胞會繼承一項特徵' },
  { id: 'free',  x: '星球是你的了，隨你怎麼玩', ok: () => false, tip: '試試只有海洋的星球，或讓三個物種都說話' }
];
function goal(S) { if (S.st) return null; let i = S.goal || 0; while (i < GOALS.length - 1 && GOALS[i].ok(S)) { i++; } if (i !== S.goal) { S.power = Math.min(100, S.power + 6); S.goal = i; S.fx.push({ k: 'goal' }); } return GOALS[i]; }

/* ---- 存檔：種群壓成一位元組 ---- */
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
const ub64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const enc = (f, m) => b64(Uint8Array.from(f, v => v <= 0 && m > 0 ? 0 : clamp(Math.round(Math.sqrt(Math.abs(v) / m) * 255), v > 0 ? 1 : 0, 255)));
const dec = (s, m) => Float32Array.from(ub64(s), v => (v / 255) ** 2 * m);
function save(S) {
  const o = Object.assign({}, S); o.fx = []; for (const k of ['rain', 'ash', 'glow', 'V']) o[k] = enc(S[k], 1.5); o.elevMod = b64(Uint8Array.from(S.elevMod, v => Math.round((v + .7) * 180)));
  o.owner = b64(new Uint8Array(S.owner.buffer)); o.species = S.species.map(s => Object.assign({}, s, { n: enc(s.n, 2) })); return JSON.stringify(o);
}
function load(str) {
  const S = typeof str === 'string' ? JSON.parse(str) : str; for (const k of ['rain', 'ash', 'glow', 'V']) S[k] = dec(S[k], 1.5); S.elevMod = Float32Array.from(ub64(S.elevMod), v => v / 180 - .7);
  S.elevMod.forEach((v, i) => { if (Math.abs(v) < .003) S.elevMod[i] = 0; }); S.owner = new Int16Array(ub64(S.owner).buffer.slice(0)); for (const s of S.species) s.n = dec(s.n, 2); attach(S); envCalc(S); return S;
}
function fmtYear(S, y) { if (S.civ0 && y >= S.civ0 - 1) return '紀元 ' + Math.max(1, Math.round(y - S.civ0)).toLocaleString() + ' 年'; return y >= 1e8 ? (y / 1e8).toFixed(1) + ' 億年' : y >= 1e4 ? Math.round(y / 1e4).toLocaleString() + ' 萬年' : Math.round(y) + ' 年'; }

root.Sim = { W, H, N, NX, LAT, ERAS, DIALS, POWERS, GK, GOV, CONCEPTS, GOALS, create, tick, seedLife, setDial, cast, goal, save, load, nat, spOf, eraOf, cdist, fmtPop, fmtYear, sphereNoise, clamp, envCalc, hash3, scoreAt, scoreAll, derive, nameSp, log, mile, gdist, R, eraName: n => ERAS[eraOf(n)], newNation, mkLang, mkWord };
})(typeof window !== 'undefined' ? window : globalThis);
