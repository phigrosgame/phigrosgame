/* 出獵：親自操作的戰鬥核心。只有規則，畫面在 huntui.js。每秒 30 步 */
(function (root) {
'use strict';
const X = root.Sim, { clamp } = X, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0], RAD = 430;
/* 武器與體質：場內升級用 */
const W = {
  bite: { n: '巨顎', d: '往前咬，範圍和傷害變大', w: 1, fuse: 'mus', ev: '絕殺巨顎', ed: '咬一整圈，還會吸血' },
  orbit:{ n: '環刺', d: '尖刺繞著你轉，碰到就受傷', w: 1, fuse: 'skin', ev: '刀輪甲', ed: '變成兩圈刀輪' },
  spit: { n: '酸液', d: '自動吐向最近的敵人', w: 1, fuse: 'eye', ev: '追魂酸', ed: '會轉彎，而且穿透敵人' },
  shock:{ n: '電囊', d: '閃電在敵人之間跳', w: 1, fuse: 'nerve', ev: '雷暴', ed: '一次電整片' },
  trail:{ n: '毒霧', d: '走過的地方留下毒', w: 1, fuse: 'tail', ev: '瘟疫之路', ed: '毒霧又大又久' },
  sonar:{ n: '聲波', d: '震開周圍所有敵人', w: 1, fuse: 'big', ev: '滅世吼', ed: '一吼半個螢幕' },
  brood:{ n: '孩子', d: '孩子跟著你一起咬', w: 1, fuse: 'regen', ev: '不死軍團', ed: '再多三隻，而且更兇' },
  frost:{ n: '寒氣', d: '周圍的敵人變慢、受傷', w: 1, fuse: 'heart', ev: '絕對零度', ed: '敵人會被凍住' },
  mus:  { n: '肌肉', d: '所有傷害 +14%' }, heart: { n: '心臟', d: '血量上限 +18%，並補血' }, tail: { n: '快尾', d: '移動 +8%' }, mag: { n: '吸力', d: '撿東西的範圍 +45%' },
  nerve:{ n: '神經', d: '所有攻擊快 9%' }, eye: { n: '銳眼', d: '爆擊率 +8%' }, big: { n: '巨化', d: '攻擊範圍 +14%' }, regen: { n: '再生', d: '每秒回血' }, skin: { n: '厚皮', d: '受傷 -7%' }
};
const RELIC = {
  goo:{ n: '黏黏球', d: '撿取範圍 +40%', c: 0 }, heart2:{ n: '小心臟', d: '血量 +25', c: 0 }, split:{ n: '裂殖核', d: '開場就有 1 隻孩子', c: 0 }, spot:{ n: '光斑', d: '經驗 +15%', c: 0 },
  shark:{ n: '鯊齒', d: '傷害 +15%', c: 1 }, eel:{ n: '電鰻膽', d: '開場就有電囊', c: 1 }, pearl:{ n: '珍珠', d: '基因收穫 +25%', c: 1 }, turtle:{ n: '龜甲片', d: '受傷 -10%', c: 1 },
  fang:{ n: '獠牙鍊', d: '爆擊率 +12%', c: 2 }, scale:{ n: '龍鱗', d: '衝刺傷害 2 倍', c: 2 }, plume:{ n: '疾風羽', d: '移動 +12%', c: 2 }, lava:{ n: '火山石', d: '絕招充能快 50%', c: 2 },
  flag:{ n: '戰旗', d: '孩子傷害 2 倍', c: 3 }, crown:{ n: '王冠', d: '開場先升 2 級', c: 3 }, ankh:{ n: '不死鳥蛋', d: '每場復活一次', c: 3 }, drum:{ n: '戰鼓', d: '所有攻擊快 12%', c: 3 },
  core:{ n: '反應爐', d: '每秒回 1.5 血', c: 4 }, hole:{ n: '黑洞碎片', d: '攻擊範圍 +25%', c: 4 }, hat:{ n: '海盜帽', d: '貪心倍率漲得快一倍', c: 4 }, star:{ n: '星之心', d: '傷害、血量都 +15%', c: 4 }
};
const BOSS = [
  { n: '巨噬王', t: '牠吞掉了你一半的孩子，還在外面等著。', g: { size: .02, fin: 0, leg: 0, eye: .9, jaw: 1, horn: 0, shell: 0, fur: 0, brain: 0, hand: 0, soc: 0, wing: 0, lung: 0, hue: .98, pat: .9, plan: 4 } },
  { n: '深淵巨口', t: '海裡所有生物都怕牠。想上岸，得先從牠嘴邊游過去。', g: { size: 1, fin: .9, leg: 0, eye: .5, jaw: 1, horn: .9, shell: .7, fur: 0, brain: 0, hand: 0, soc: 0, wing: 0, lung: 0, hue: .66, pat: .2, plan: 0 } },
  { n: '暴君龍', t: '這片陸地是牠的。你的子民一上岸，就成了牠的點心。', g: { size: 1, fin: 0, leg: .9, eye: .4, jaw: 1, horn: 1, shell: .3, fur: 0, brain: 0, hand: 0, soc: 0, wing: 0, lung: 1, hue: .01, pat: .2, plan: 0 } },
  { n: '鐵王', t: '他要所有國家都跪下。你的國家是最後一個還站著的。', g: { size: .9, fin: 0, leg: .8, eye: .4, jaw: .6, horn: 1, shell: .9, fur: 0, brain: .9, hand: .8, soc: 0, wing: 0, lung: 1, hue: .75, pat: .9, plan: 0 } },
  { n: '吞星者', t: '牠守在銀河中心，吃掉每一顆靠近的星星。', g: { size: 1, fin: .9, leg: .6, eye: 1, jaw: 1, horn: 1, shell: .9, fur: 0, brain: 1, hand: .5, soc: 0, wing: .9, lung: 1, hue: .82, pat: .5, plan: 4 } }
];
const STN = [['溫暖水窪', '綠藻叢', '孵卵沙地', '酸泡湧泉', '黏菌巢穴'], ['珊瑚迷宮', '沉船谷', '魚卵洞', '熱泉裂口', '電鰻巢'], ['蕨葉海岸', '白骨荒原', '巨蛋峽谷', '雷雨草原', '毒蟲巢穴'], ['邊境村落', '強盜山道', '糧倉爭奪', '城門死守', '敵軍大營'], ['碎石帶', '海盜航道', '漂流貨艙', '太陽風暴', '走私基地']];
const OBJ = ['eat', 'elite', 'egg', 'live', 'camp', 'boss'];
const OTX = { eat: n => `吃掉 ${n} 份食物`, elite: n => `打倒 ${n} 隻菁英`, egg: n => `把 ${n} 顆蛋帶回巢`, live: n => `撐過 ${n} 秒`, camp: n => `摧毀 ${n} 座巢穴`, boss: () => '打倒霸主' };
const goalN = (st, ch) => st === 0 ? 36 + ch * 14 : st === 1 ? 3 + (ch > 1 ? 1 : 0) : st === 2 ? 3 + (ch > 0 ? 1 : 0) + (ch > 2 ? 1 : 0) : st === 3 ? 60 + ch * 12 : st === 4 ? 3 + (ch > 1 ? 1 : 0) : 1;
/* 過關解鎖的部位 */
const UNLOCK = [['fin', 'eye', 'shell', 'horn', 'soc', 'lung'], ['fur', 'wing', null, null, null, 'leg'], ['brain', null, 'hand', null, null, null], [], []];
const CAP = [4, 6, 8, 10, 10];
const PARTFX = { size: '血量 +12', jaw: '傷害 +2.6', fin: '水中移動變快', leg: '陸地移動變快', eye: '爆擊率 +2.5%', shell: '受傷 -4%', horn: '衝刺傷害 +6', soc: '每 3 級多帶 1 隻孩子', lung: '每秒回血 +0.15', fur: '血量 +7，中毒減半', wing: '衝刺更快冷卻', brain: '經驗 +5%，5 級後升級變四選一', hand: '武器傷害 +2' };
const HM = L => 1.15 * Math.pow(1.105, L), DMG = L => 1.1 * Math.pow(1.066, L);
const lv = (g, k) => Math.round((g[k] || 0) * 10), cost = l => Math.round(11 * Math.pow(1.4, l));
function init(S) { if (!S.hunt) S.hunt = { dna: 0, clear: {}, relic: {}, eq: [], un: { size: 1, jaw: 1 }, best: {}, runs: 0, won: 0, deaths: 0 }; return S.hunt; }
const key = (c, s) => c + '-' + s, stars = (S, c, s) => init(S).clear[key(c, s)] || 0, cleared = (S, c) => { let n = 0; for (let i = 0; i < 6; i++) if (stars(S, c, i)) n++; return n; };
const canPlay = (S, c, s) => c < S.st.ch || S.st.ch > 4 || (c === S.st.ch && (s === 0 || stars(S, c, s - 1) > 0));
function upgrade(S, k) { const h = init(S), g = Story.mine(S).g, l = lv(g, k), c = cost(l); if (!h.un[k] || l >= CAP[Math.min(4, S.st.ch)] || h.dna < c) return false; h.dna -= c; g[k] = Math.min(1, (l + 1) / 10); const m = Story.mine(S); X.derive(m); X.scoreAll(S, m); return true; }
function stats(S, ch) {
  const h = init(S), g = Story.mine(S).g, L = k => lv(g, k), R = k => h.eq.includes(k), com = Story.info(S).com, cond = .82 + .33 * com / 100, st = R('star') ? 1.15 : 1, base = 1 + ch * .16;
  return { cond, hp: Math.round((62 + L('size') * 12 + L('fur') * 7 + (R('heart2') ? 25 : 0)) * cond * st * base), dmg: (8 + L('jaw') * 2.6 + L('hand') * 2) * cond * st * base * (R('shark') ? 1.15 : 1), spd: (1.72 + (ch < 2 ? L('fin') * .055 : ch < 4 ? L('leg') * .055 : .35) + L('wing') * .025) * (R('plume') ? 1.12 : 1), arm: Math.min(.55, L('shell') * .04 + (R('turtle') ? .1 : 0)), crit: .05 + L('eye') * .025 + (R('fang') ? .12 : 0), regen: L('lung') * .15 + (R('core') ? 1.5 : 0), dash: (12 + L('horn') * 6) * base * (R('scale') ? 2 : 1), dcd: Math.round(78 - L('wing') * 4), xp: (1 + L('brain') * .05) * (R('spot') ? 1.15 : 1), mag: 26 * (R('goo') ? 1.4 : 1), pick: L('brain') >= 5 ? 4 : 3, brood: Math.floor(L('soc') / 3) + (R('split') ? 1 : 0), R };
}
const power = (S, ch) => { const s = stats(S, ch); return Math.round((s.hp * .5 + s.dmg * 6 + s.dash * .8 + s.regen * 14 + s.spd * 12) * (1 + s.arm) * (1 + s.crit * .5) * (1 + .06 * s.brood)); };
const needPower = (ch, st) => Math.round([90, 330, 640, 1150, 1650][ch] + [28, 40, 62, 62, 50][ch] * st);

/* 敵人外型：每顆星球、每一關都不一樣 */
function looks(S, ch, st) { const r = (i, j) => X.hash3(i, j, ch * 7 + st, S.seed & 0xffff), out = {}; ['drift', 'prey', 'chase', 'swarm', 'charge', 'shoot', 'tank'].forEach((k, i) => { const land = ch > 1, g = { size: k === 'tank' ? .9 : k === 'swarm' || k === 'drift' ? .12 : .35 + r(i, 1) * .3, leg: land ? .4 + r(i, 2) * .5 : 0, wing: k === 'swarm' && land ? .8 : 0, fin: land ? 0 : .3 + r(i, 3) * .6, lung: land ? .8 : 0, eye: .3 + r(i, 4) * .6, fur: land ? r(i, 5) : 0, shell: k === 'tank' ? .8 : r(i, 6) * .4, horn: k === 'charge' ? .9 : 0, jaw: k === 'prey' || k === 'drift' ? 0 : .4 + r(i, 7) * .5, brain: ch > 2 ? .8 : .1, hand: ch > 2 ? .5 : 0, soc: 0, hue: r(i, 8), pat: r(i, 9), plan: (r(i, 10) * 5) | 0 }; if (ch === 0) { if (k === 'drift') Object.assign(g, { size: .03, fin: 0, eye: 0 }); if (g.plan === 0 && k !== 'charge') g.plan = 1 + (i % 4); } if (k === 'prey') g.hue = .3 + r(i, 8) * .15; out[k] = g; }); return out; }

function start(S, ch, st, endless) {
  const h = init(S), s = stats(S, ch), L = ch * 6 + st, rg = Math.min(6, (h.fail || {})[key(ch, st)] || 0) * .08; h.runs++; if (rg && !endless) { s.hp = Math.round(s.hp * (1 + rg)); s.dmg *= 1 + rg; s.rage = rg; }
  const R = { S, ch, st, L, endless: !!endless, t: 0, s, looks: looks(S, ch, st), kind: endless ? 'endless' : OBJ[st], need: endless ? 0 : goalN(st, ch), got: 0, me: { x: 0, y: 0, dx: 1, dy: 0, face: 1, hp: s.hp, max: s.hp, r: 10, inv: 45, dash: 0, dcd: 0, ult: 0, bt: 0, low: 1 }, en: [], pr: [], mp: [], pk: [], cl: [], kids: [], haz: [], eggs: [], ev: [], lv: 1, xp: 0, nx: 4, w: { bite: 1 }, fused: {}, offer: null, owed: 0, dna: 0, mult: 1, done: 0, over: 0, kills: 0, cd: {}, sp: 20, hpm: HM(L), dm: DMG(L), rev: s.R('ankh') ? 1 : 0, rer: 1, drops: [], boss: null, carry: 0, maxm: 1, orbA: 0 };
  if (s.brood) R.w.brood = Math.min(5, s.brood); if (s.R('eel')) R.w.shock = 1; if (s.R('crown')) R.owed = 2;
  if (R.kind === 'elite') for (let i = 0; i < R.need; i++) elite(R, i); if (R.kind === 'egg') for (let i = 0; i < R.need; i++) { const a = i / R.need * 6.28 + rnd(-.3, .3), d = rnd(230, 330); R.eggs.push({ x: Math.cos(a) * d, y: Math.sin(a) * d }); }
  if (R.kind === 'camp') for (let i = 0; i < R.need; i++) { const a = i / R.need * 6.28 + 1, d = 270; add(R, 'camp', Math.cos(a) * d, Math.sin(a) * d); } if (R.kind === 'boss') boss(R); for (let i = 0; i < 34; i++) food(R); for (let i = 0; i < 9; i++) { const a = rnd(0, 6.28), q = rnd(45, 115); R.pk.push({ k: 'food', x: Math.cos(a) * q, y: Math.sin(a) * q, v: 1 }); } if (!R.boss) for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28 + rnd(0, .6), q = rnd(95, 180); add(R, i % 3 ? 'drift' : 'prey', Math.cos(a) * q, Math.sin(a) * q); } return R;
}
const HP = { drift: 7, prey: 14, chase: 18, swarm: 9, charge: 26, shoot: 18, tank: 70, camp: 400 }, SP = { drift: .3, prey: 1.15, chase: .95, swarm: 1.42, charge: .8, shoot: .75, tank: .55, camp: 0 }, DM = { drift: 5, prey: 0, chase: 8, swarm: 5, charge: 12, shoot: 6, tank: 15, camp: 6 }, SZ = { drift: 18, prey: 22, chase: 26, swarm: 18, charge: 30, shoot: 26, tank: 46, camp: 50 };
function add(R, k, x, y, o) { const e = Object.assign({ k, x, y, hp: HP[k] * R.hpm, r: SZ[k] * .36, sz: SZ[k], sp: SP[k] * (1 + R.L * .006), dm: DM[k] * R.dm, t: Math.random() * 60 | 0, vx: 0, vy: 0, fl: 0, sl: 0, hc: 0, id: R.uid = (R.uid || 0) + 1 }, o || {}); e.max = e.hp; R.en.push(e); return e; }
function elite(R, i) { const a = (i || 0) * 2.1 + rnd(0, 1), d = rnd(210, 330), k = pick(['charge', 'shoot', 'tank', 'chase']); return add(R, k, clamp(R.kind === 'elite' ? Math.cos(a) * d : R.me.x + Math.cos(a) * 170, -400, 400), clamp(R.kind === 'elite' ? Math.sin(a) * d : R.me.y + Math.sin(a) * 170, -400, 400), { el: 1, hp: (HP[k] * .6 + 170) * R.hpm, sz: SZ[k] * 1.6, r: SZ[k] * .55, dm: DM[k] * R.dm * 1.3, n: pick(['獨眼', '狂牙', '鬼影', '鐵背', '血瞳', '老魔']) }); }
function boss(R) { R.boss = add(R, 'boss', 0, -200, { hp: [560, 1450, 2300, 3100, 4000][R.ch] * R.hpm, sp: .85, dm: (R.ch ? 16 : 10) * R.dm, sz: 104, r: 30, bs: 1, n: BOSS[R.ch].n, ph: 1, pt: 0, wait: 70 }); }
function food(R) { const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * RAD * .95; R.pk.push({ k: 'food', x: Math.cos(a) * d, y: Math.sin(a) * d, v: 1 }); }
function spawn(R) {
  const m = R.me, a = rnd(0, 6.28), d = rnd(190, 240), sec = R.t / 30; let x = m.x + Math.cos(a) * d, y = m.y + Math.sin(a) * d; const q = Math.hypot(x, y); if (q > RAD - 8) { x *= (RAD - 8) / q; y *= (RAD - 8) / q; if (Math.hypot(x - m.x, y - m.y) < 120) return; }
  const pool = ['drift', 'drift', 'prey', 'chase']; if (R.st > 0 || R.ch > 0 || sec > 35) pool.push('chase', 'swarm'); if (R.L > 1 || sec > 60) pool.push('charge'); if (R.L > 2) pool.push('shoot'); if (R.L > 4 || sec > 80) pool.push('tank'); if (R.ch > 1) pool.push('charge', 'shoot'); const k = pick(pool);
  if (k === 'swarm') for (let i = 0; i < 4 + Math.min(5, R.L / 5 | 0); i++) add(R, k, x + rnd(-16, 16), y + rnd(-16, 16)); else add(R, k, x, y);
}
/* 傷害 */
function hit(R, e, v, kx, ky, src) {
  if (e.dead) return; const s = R.s, cr = Math.random() < s.crit + (R.w.eye || 0) * .08; v *= (1 + (R.w.mus || 0) * .14) * (cr ? 2 : 1) * rnd(.9, 1.1); e.hp -= v; e.fl = 4; if (!e.bs && e.k !== 'camp') { const q = e.k === 'tank' || e.el ? .3 : 1; e.vx += (kx || 0) * q; e.vy += (ky || 0) * q; } R.ev.push({ k: 'dmg', x: e.x, y: e.y - e.sz * .4, v: Math.max(1, Math.round(v)), c: cr }); R.me.ult = Math.min(100, R.me.ult + (s.R('lava') ? .36 : .24)); if (src === 'bite' && R.fused.bite) heal(R, v * .06);
  if (e.hp <= 0) kill(R, e);
}
function heal(R, v) { const m = R.me; m.hp = Math.min(m.max, m.hp + v); }
function drop(R, k, x, y, v, n) { for (let i = 0; i < (n || 1); i++) R.pk.push({ k, x: x + rnd(-8, 8), y: y + rnd(-8, 8), v, vx: rnd(-1.6, 1.6), vy: rnd(-1.6, 1.6) }); }
function kill(R, e) {
  e.dead = 1; R.kills++; R.ev.push({ k: 'die', x: e.x, y: e.y, s: e.sz, g: R.looks[e.k] ? R.looks[e.k].hue : .9, b: e.bs || e.el }); const V = 1 + R.L * .07;
  if (e.bs) { drop(R, 'dna', e.x, e.y, 6 * V, 14); R.got = 1; R.drops.push('relic'); done(R); for (const o of R.en) if (!o.dead) { o.dead = 1; R.ev.push({ k: 'die', x: o.x, y: o.y, s: o.sz, g: .1 }); } R.pr = []; R.haz = []; R.over = 0; R.win = 75; return; }
  if (e.el) { drop(R, 'dna', e.x, e.y, 3 * V, 6); drop(R, 'xp', e.x, e.y, 3, 4); if (Math.random() < .4 || !R.drops.length && R.kind === 'elite' && R.got === R.need - 1) { R.drops.push('relic'); R.ev.push({ k: 'chest', x: e.x, y: e.y }); } else drop(R, 'meat', e.x, e.y, 1); if (R.kind === 'elite') prog(R, 1); return; }
  if (e.k === 'camp') { drop(R, 'dna', e.x, e.y, 3 * V, 7); drop(R, 'xp', e.x, e.y, 3, 5); drop(R, 'meat', e.x, e.y, 1); if (R.kind === 'camp') prog(R, 1); return; }
  drop(R, 'xp', e.x, e.y, e.k === 'tank' ? 4 : e.k === 'charge' || e.k === 'shoot' ? 2 : 1); if (e.k === 'prey') { drop(R, 'dna', e.x, e.y, 1.6 * V, 2); drop(R, 'food', e.x, e.y, 1, 3); } else if (Math.random() < .32) drop(R, 'dna', e.x, e.y, V); if (Math.random() < .035) drop(R, 'meat', e.x, e.y, 1);
}
function prog(R, n) { if (R.done) return; R.got += n; R.ev.push({ k: 'prog' }); if (R.got >= R.need) done(R); }
function done(R) { if (R.done) return; R.done = 1; R.dt = R.t; R.ev.push({ k: 'done' }); }
function hurt(R, v, x, y) {
  const m = R.me; if (m.inv > 0 || R.over || R.win) return; v *= (1 - R.s.arm) * Math.pow(.93, R.w.skin || 0); m.hp -= v; m.inv = 14; m.low = Math.min(m.low, m.hp / m.max); R.ev.push({ k: 'hurt', v: Math.round(v) }); if (x != null) { const a = Math.atan2(m.y - y, m.x - x); m.kx = Math.cos(a) * 3; m.ky = Math.sin(a) * 3; }
  if (m.hp <= 0) { if (R.rev) { R.rev = 0; m.hp = m.max * .6; m.inv = 60; blast(R, 90, R.s.dmg * 4); R.ev.push({ k: 'revive' }); } else { m.hp = 0; R.over = 'dead'; } }
}
function blast(R, r, v) { for (const e of R.en) { const d = Math.hypot(e.x - R.me.x, e.y - R.me.y); if (d < r + e.r) hit(R, e, v, (e.x - R.me.x) / (d || 1) * 5, (e.y - R.me.y) / (d || 1) * 5); } R.pr = R.pr.filter(p => Math.hypot(p.x - R.me.x, p.y - R.me.y) > r); R.ev.push({ k: 'ring', x: R.me.x, y: R.me.y, r }); }
/* 三選一 */
function offer(R) {
  const ws = Object.keys(R.w).filter(k => W[k].w), ps = Object.keys(R.w).filter(k => !W[k].w), out = []; for (const k of ws) if (R.w[k] >= 5 && !R.fused[k] && R.w[W[k].fuse]) out.push({ k, fuse: 1 });
  const pool = Object.keys(W).filter(k => (R.w[k] || 0) < 5 && (R.w[k] || (W[k].w ? ws.length < 4 : ps.length < 4))), wt = k => (R.w[k] ? 1.8 : 1) * (ws.some(q => W[q].fuse === k && !R.w[k]) ? 1.7 : 1) * (R.lv < 4 && W[k].w && !R.w[k] ? 1.8 : 1); while (out.length < R.s.pick && pool.length) { let t = 0; for (const k of pool) t += wt(k); let x = Math.random() * t, i = 0; while (i < pool.length - 1 && (x -= wt(pool[i])) > 0) i++; out.push({ k: pool.splice(i, 1)[0] }); }
  if (!out.length) out.push({ k: 'meat' }); return R.offer = out;
}
function choose(R, i) { const o = R.offer[i]; R.offer = null; if (o.k === 'meat') return heal(R, R.me.max * .4); if (o.fuse) { R.fused[o.k] = 1; R.ev.push({ k: 'fuse', x: R.me.x, y: R.me.y }); blast(R, 130, R.s.dmg * 3); return; } R.w[o.k] = (R.w[o.k] || 0) + 1; if (o.k === 'heart') { const a = R.s.hp * .18; R.me.max += a; heal(R, a + R.me.max * .15); } }

function step(R, inp) {
  if (R.over || R.offer) return; R.t++; const m = R.me, s = R.s, w = R.w, F = R.fused, haste = Math.pow(.91, w.nerve || 0) * (s.R('drum') ? .88 : 1), area = (1 + (w.big || 0) * .14) * (s.R('hole') ? 1.25 : 1), D = s.dmg, near = (r, x, y) => { let b = null, q = r; for (const e of R.en) if (!e.dead) { const d = Math.hypot(e.x - x, e.y - y) - e.r; if (d < q) { q = d; b = e; } } return b; };
  if (R.win) { if (--R.win <= 0) R.over = 'win'; }
  /* 移動 */
  let mx = inp.x || 0, my = inp.y || 0; const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; } const v = s.spd * (1 + (w.tail || 0) * .08); if (l > .12) { const q = Math.hypot(mx, my); m.dx = mx / q; m.dy = my / q; if (Math.abs(mx) > .15) m.face = mx < 0 ? -1 : 1; }
  if (m.dcd > 0) m.dcd--; if (inp.dash && m.dcd <= 0) { m.dash = 9; m.dcd = Math.round(s.dcd * haste); m.inv = Math.max(m.inv, 13); m.dh = {}; R.ev.push({ k: 'dash' }); } if (inp.ult && m.ult >= 100) { m.ult = 0; m.inv = 30; blast(R, 135 * area, D * 7); heal(R, m.max * .2); R.ev.push({ k: 'ult' }); }
  if (m.dash > 0) { m.dash--; m.x += m.dx * 7; m.y += m.dy * 7; for (const e of R.en) if (!e.dead && !m.dh[e.id] && Math.hypot(e.x - m.x, e.y - m.y) < e.r + 15) { m.dh[e.id] = 1; hit(R, e, s.dash, m.dx * 6, m.dy * 6); } } else { m.x += mx * v; m.y += my * v; } if (m.kx) { m.x += m.kx; m.y += m.ky; m.kx *= .75; m.ky *= .75; if (Math.abs(m.kx) + Math.abs(m.ky) < .2) m.kx = m.ky = 0; }
  const md = Math.hypot(m.x, m.y); if (md > RAD) { m.x *= RAD / md; m.y *= RAD / md; } if (m.inv > 0) m.inv--; const rg = s.regen + (w.regen || 0) * .9; if (rg) heal(R, rg / 30);
  /* 攻擊 */
  const cd = (k, n) => { R.cd[k] = (R.cd[k] == null ? n * .4 : R.cd[k]) - 1; if (R.cd[k] <= 0) { R.cd[k] = n; return true; } return false; }, LV = k => 1 + ((w[k] || 1) - 1) * .3 + (F[k] ? 1.1 : 0);
  if (m.bt > 0) m.bt--; const br = (25 + w.bite * 3) * area * (F.bite ? 1.35 : 1); if (cd('bite', 15 * haste)) { const t = near(br + 4, m.x, m.y); if (t) { const a = Math.atan2(t.y - m.y, t.x - m.x); m.bt = 6; m.ba = a; if (Math.abs(Math.cos(a)) > .3) m.face = Math.cos(a) < 0 ? -1 : 1; for (const e of R.en) { const d = Math.hypot(e.x - m.x, e.y - m.y); if (d < br + e.r && (F.bite || Math.cos(Math.atan2(e.y - m.y, e.x - m.x) - a) > .25)) hit(R, e, D * LV('bite'), Math.cos(a) * 1.6, Math.sin(a) * 1.6, 'bite'); } R.ev.push({ k: 'bite', a, r: br, f: F.bite }); } else R.cd.bite = 1; }
  if (w.orbit) { R.orbA += .1 / haste; const rings = F.orbit ? 2 : 1; for (let q = 0; q < rings; q++) { const n = 1 + w.orbit + q * 2, rr = (32 + q * 22) * area; for (let i = 0; i < n; i++) { const a = (q ? -1 : 1) * R.orbA + i / n * 6.283, x = m.x + Math.cos(a) * rr, y = m.y + Math.sin(a) * rr; for (const e of R.en) if (!e.dead && (e.oc || 0) < R.t && Math.hypot(e.x - x, e.y - y) < e.r + 7) { e.oc = R.t + 11; hit(R, e, D * .55 * LV('orbit'), Math.cos(a) * 1.5, Math.sin(a) * 1.5); } } } }
  if (w.spit && cd('spit', (40 - w.spit * 3) * haste)) { const t = near(170, m.x, m.y); if (t) { const n = 1 + (w.spit >> 1) + (F.spit ? 2 : 0), a0 = Math.atan2(t.y - m.y, t.x - m.x); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .22; R.mp.push({ x: m.x, y: m.y, vx: Math.cos(a) * 4.6, vy: Math.sin(a) * 4.6, l: 48, d: D * .85 * LV('spit'), p: F.spit ? 4 : 1, h: {}, hm: F.spit }); } R.ev.push({ k: 'shot' }); } }
  if (w.shock && cd('shock', (84 - w.shock * 7) * haste)) { let x = m.x, y = m.y, n = (1 + w.shock) * (F.shock ? 3 : 1), us = {}, pts = [[x, y]]; while (n-- > 0) { let b = null, q = 115 * area; for (const e of R.en) if (!e.dead && !us[e.id]) { const d = Math.hypot(e.x - x, e.y - y); if (d < q) { q = d; b = e; } } if (!b) break; us[b.id] = 1; pts.push([b.x, b.y]); x = b.x; y = b.y; hit(R, b, D * 1.1 * LV('shock')); } if (pts.length > 1) R.ev.push({ k: 'zap', pts }); }
  if (w.trail && cd('trail', 13 * haste)) R.cl.push({ x: m.x, y: m.y, l: (62 + w.trail * 10) * (F.trail ? 1.7 : 1), r: (13 + w.trail * 2) * area * (F.trail ? 1.6 : 1) }); if (w.trail && R.t % 7 === 0) for (const e of R.en) if (!e.dead && R.cl.some(c => Math.hypot(c.x - e.x, c.y - e.y) < c.r + e.r * .6)) hit(R, e, D * .3 * LV('trail')); for (const c of R.cl) c.l--; if (R.cl.length && R.cl[0].l <= 0) R.cl = R.cl.filter(c => c.l > 0);
  if (w.sonar && cd('sonar', (118 - w.sonar * 9) * haste)) { const r = (54 + w.sonar * 8) * area * (F.sonar ? 1.7 : 1); if (near(r, m.x, m.y)) { for (const e of R.en) { const d = Math.hypot(e.x - m.x, e.y - m.y); if (!e.dead && d < r + e.r) hit(R, e, D * 1.35 * LV('sonar'), (e.x - m.x) / (d || 1) * 5, (e.y - m.y) / (d || 1) * 5); } R.ev.push({ k: 'ring', x: m.x, y: m.y, r, c: 1 }); } else R.cd.sonar = 8; }
  if (w.frost && R.t % 9 === 0) { const r = (34 + w.frost * 6) * area * (F.frost ? 1.4 : 1); for (const e of R.en) if (!e.dead && Math.hypot(e.x - m.x, e.y - m.y) < r + e.r) { e.sl = F.frost && !e.bs && Math.random() < .3 ? 40 : Math.max(e.sl, 12); e.fz = F.frost && e.sl > 20; hit(R, e, D * .2 * LV('frost')); } }
  if (w.brood) { const n = w.brood + (F.brood ? 3 : 0); while (R.kids.length < n) R.kids.push({ x: m.x, y: m.y, c: 0, f: 1 }); R.kids.forEach((k, i) => { const t = near(90, k.x, k.y), far = Math.hypot(k.x - m.x, k.y - m.y) > 110; let tx, ty; if (t && !far) { tx = t.x; ty = t.y; } else { const a = i / n * 6.283 + R.t * .02; tx = m.x + Math.cos(a) * 24; ty = m.y + Math.sin(a) * 24; } const d = Math.hypot(tx - k.x, ty - k.y); if (d > 6) { k.x += (tx - k.x) / d * Math.min(d, 2.7); k.y += (ty - k.y) / d * Math.min(d, 2.7); if (Math.abs(tx - k.x) > 1) k.f = tx < k.x ? -1 : 1; } if (k.c > 0) k.c--; if (t && !far && Math.hypot(t.x - k.x, t.y - k.y) < t.r + 10 && k.c <= 0) { k.c = 17 * haste; hit(R, t, D * .4 * LV('brood') * (s.R('flag') ? 2 : 1)); } }); }
  for (const p of R.mp) { p.l--; if (p.hm) { const t = near(80, p.x, p.y); if (t && !p.h[t.id]) { const a = Math.atan2(t.y - p.y, t.x - p.x); p.vx += Math.cos(a) * .7; p.vy += Math.sin(a) * .7; const q = Math.hypot(p.vx, p.vy); p.vx *= 4.8 / q; p.vy *= 4.8 / q; } } p.x += p.vx; p.y += p.vy; for (const e of R.en) if (!e.dead && !p.h[e.id] && Math.hypot(e.x - p.x, e.y - p.y) < e.r + 5) { p.h[e.id] = 1; hit(R, e, p.d, p.vx * .3, p.vy * .3); if (--p.p <= 0) { p.l = 0; break; } } } R.mp = R.mp.filter(p => p.l > 0);
  /* 敵人 */
  for (const e of R.en) {
    if (e.dead) continue; e.t++; if (e.fl) e.fl--; const dx = m.x - e.x, dy = m.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d; let sp = e.sp * (e.sl > 0 ? (e.fz ? 0 : .5) : 1); if (e.sl > 0) e.sl--; else e.fz = 0; if (e.vx || e.vy) { e.x += e.vx; e.y += e.vy; e.vx *= .8; e.vy *= .8; if (Math.abs(e.vx) + Math.abs(e.vy) < .1) e.vx = e.vy = 0; }
    if (e.bs) bossAI(R, e, d, ux, uy, sp); else if (e.k === 'camp') { if (e.t % 95 === 0 && d < 300 && R.en.length < 70) for (let i = 0; i < 2; i++) add(R, pick(['chase', 'swarm', 'swarm']), e.x + rnd(-20, 20), e.y + rnd(-20, 20)); if (e.t % 130 === 0 && d < 170) shots(R, e, 6, 1.5); }
    else if (e.k === 'drift') { e.x += Math.cos(e.t * .02 + e.id) * sp + ux * .12; e.y += Math.sin(e.t * .024 + e.id) * sp + uy * .12; e.f = Math.cos(e.t * .02 + e.id) < 0 ? -1 : 1; }
    else if (e.k === 'prey') { const q = d < 85 ? -sp : 0; if (q) { e.x += ux * q; e.y += uy * q; e.f = ux > 0 ? -1 : 1; } else { e.x += Math.cos(e.t * .03 + e.id) * .4; e.y += Math.sin(e.t * .03 + e.id) * .4; } }
    else if (e.k === 'charge') { if (e.ch > 0) { e.ch--; e.x += e.cx * 5.2 * (e.sl > 0 ? .5 : 1); e.y += e.cy * 5.2 * (e.sl > 0 ? .5 : 1); } else if (e.tg > 0) { e.tg--; if (!e.tg) e.ch = 17; } else if (d < 125 && e.t > 65) { e.t = 0; e.tg = 24; e.cx = ux; e.cy = uy; R.haz.push({ k: 'line', x: e.x, y: e.y, a: Math.atan2(uy, ux), len: 90, w: e.r * 1.4, t: 24, m: 24 }); } else { e.x += ux * sp; e.y += uy * sp; } e.f = (e.ch ? e.cx : ux) < 0 ? -1 : 1; }
    else if (e.k === 'shoot') { const q = d > 115 ? 1 : d < 80 ? -.8 : 0; e.x += ux * sp * q - uy * sp * .4; e.y += uy * sp * q + ux * sp * .4; e.f = ux < 0 ? -1 : 1; if (e.t > (e.el ? 60 : 85) && d < 190) { e.t = 0; if (e.el) shots(R, e, 3, 2.2, Math.atan2(uy, ux), .5); else R.pr.push({ x: e.x, y: e.y, vx: ux * 2.1, vy: uy * 2.1, l: 110, d: e.dm }); } }
    else { e.x += ux * sp; e.y += uy * sp; e.f = ux < 0 ? -1 : 1; }
    const q = Math.hypot(e.x, e.y); if (q > RAD) { e.x *= RAD / q; e.y *= RAD / q; } if (!e.bs && e.k !== 'camp' && !e.el && d > 330) e.dead = 2; if (e.dm && d < e.r + 9 && !e.fz && m.dash <= 0) hurt(R, e.dm * (e.ch ? 1.5 : 1), e.x, e.y);
  }
  if (R.t % 3 === 0) { const E = R.en, n = E.length; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = E[i], b = E[j], dx = b.x - a.x, dy = b.y - a.y, r = (a.r + b.r) * .8; if (Math.abs(dx) < r && Math.abs(dy) < r) { const d = Math.hypot(dx, dy) || 1; if (d < r) { const p = (r - d) * .25; if (!a.bs && a.k !== 'camp') { a.x -= dx / d * p; a.y -= dy / d * p; } if (!b.bs && b.k !== 'camp') { b.x += dx / d * p; b.y += dy / d * p; } } } } }
  R.en = R.en.filter(e => !e.dead);
  for (const p of R.pr) { p.x += p.vx; p.y += p.vy; p.l--; if (Math.hypot(p.x - m.x, p.y - m.y) < 11) { if (m.inv <= 0) hurt(R, p.d, p.x, p.y); if (m.dash <= 0) p.l = 0; } } R.pr = R.pr.filter(p => p.l > 0);
  for (const h of R.haz) { h.t--; if (h.t === 0 && h.k === 'circle') { R.ev.push({ k: 'boom', x: h.x, y: h.y, r: h.r }); if (Math.hypot(h.x - m.x, h.y - m.y) < h.r + 6) hurt(R, h.d, h.x, h.y); } } R.haz = R.haz.filter(h => h.t > 0);
  /* 撿東西 */
  const mg = s.mag * (1 + (w.mag || 0) * .45); for (const p of R.pk) { if (p.vx) { p.x += p.vx; p.y += p.vy; p.vx *= .85; p.vy *= .85; if (Math.abs(p.vx) + Math.abs(p.vy) < .1) p.vx = 0; } const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy); if (R.win || d < mg || p.g) { p.g = 1; const q = Math.min(d, 5.5 + (R.win ? 4 : 0)); p.x += dx / (d || 1) * q; p.y += dy / (d || 1) * q; } if (d < 12) { p.dead = 1; R.ev.push({ k: 'pick', t: p.k }); if (p.k === 'food') { gain(R, .7); heal(R, .6); R.dna += .22 * (1 + R.L * .05); if (R.kind === 'eat') prog(R, 1); } else if (p.k === 'xp') gain(R, p.v); else if (p.k === 'dna') R.dna += p.v; else if (p.k === 'meat') heal(R, m.max * .28); } } R.pk = R.pk.filter(p => !p.dead); if (R.t % 24 === 0 && R.pk.filter(p => p.k === 'food').length < 34) food(R);
  /* 蛋 */
  if (R.kind === 'egg' && !R.done) { for (const e of R.eggs) if (!e.got && !e.c && Math.hypot(e.x - m.x, e.y - m.y) < 18 && !R.eggs.some(q => q.c)) { e.c = 1; R.ev.push({ k: 'egg' }); for (let i = 0; i < 3; i++) add(R, pick(['chase', 'charge']), clamp(e.x + rnd(-110, 110), -400, 400), clamp(e.y + rnd(-110, 110), -400, 400)); } for (const e of R.eggs) if (e.c) { e.x = m.x; e.y = m.y - 16; if (Math.hypot(m.x, m.y) < 32) { e.c = 0; e.got = 1; prog(R, 1); drop(R, 'dna', m.x, m.y, 1.5 * (1 + R.L * .07), 4); heal(R, m.max * .12); } } }
  if (R.kind === 'live' && !R.done) { R.got = Math.floor(R.t / 30); if (R.got >= R.need) done(R); }
  /* 生怪與貪心倍率 */
  const sec = R.t / 30, rate = R.boss ? 95 : clamp(46 - sec * .16 - R.L * .45 - (R.done ? 9 + (R.t - R.dt) / 90 : 0) - (R.kind === 'live' ? 9 : 0), 9, 60); if (--R.sp <= 0) { R.sp = rate; if (R.en.length < 85) spawn(R); } if ((R.done || R.endless) && !R.boss) { const gr = (s.R('hat') ? 2 : 1); R.mult = Math.min(R.endless ? 9 : 4, 1 + Math.floor((R.t - (R.dt || 0)) / (R.endless ? 600 : 210)) * .2 * gr); R.maxm = Math.max(R.maxm, R.mult); if ((R.t - (R.dt || 0)) % (R.endless ? 900 : 540) === 539) { elite(R); R.ev.push({ k: 'elite' }); } const g = (R.t - (R.dt || 0)) / 30; R.hpm = HM(R.L) * (1 + g * (R.endless ? .016 : .02)); R.dm = DMG(R.L) * (1 + g * (R.endless ? .008 : .012)); }
  if ((R.done || R.endless) && !R.boss && R.t - (R.dt || 0) > (R.endless ? 450 : 45) && Math.hypot(m.x, m.y) < 30) { R.home = (R.home || 0) + 1; if (R.home > 24) R.over = 'win'; } else R.home = 0;
  if (R.owed && !R.offer && R.t > 10) { R.owed--; offer(R); }
}
function gain(R, v) { R.xp += v * R.s.xp; if (R.xp >= R.nx) { R.xp -= R.nx; R.lv++; R.nx = 4 + R.lv * 2.7; R.owed++; R.ev.push({ k: 'lv' }); } }
function shots(R, e, n, v, a, sp) { for (let i = 0; i < n; i++) { const q = a == null ? i / n * 6.283 + e.t * .01 : a + (i - (n - 1) / 2) * sp; R.pr.push({ x: e.x, y: e.y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, l: 120, d: e.dm * .6 }); } }
/* 霸主：三種招式都會先亮出範圍，看得懂就躲得掉 */
function bossAI(R, e, d, ux, uy, sp) {
  if (e.ph === 1 && e.hp < e.max * .5) { e.ph = 2; R.ev.push({ k: 'rage' }); e.wait = 40; } const f = e.ph === 2 ? .7 : 1, m = R.me; e.f = ux < 0 ? -1 : 1;
  if (e.ch > 0) { e.ch--; e.x += e.cx * 6; e.y += e.cy * 6; if (!e.ch && e.rep > 0) { e.rep--; e.tg = Math.round(16 * f + 5); aim(R, e); } return; } if (e.tg > 0) { e.tg--; if (!e.tg) e.ch = 19; return; }
  e.x += ux * sp * (e.ph === 2 ? 1.2 : 1) * .8; e.y += uy * sp * (e.ph === 2 ? 1.2 : 1) * .8; if (--e.wait > 0) return; const k = e.pt++ % (R.ch > 0 ? 4 : 3);
  if (k === 0) { e.rep = e.ph === 2 ? 2 : 1; e.tg = Math.round(28 * f); aim(R, e); e.wait = 60 * f; } else if (k === 1) { shots(R, e, 10 + R.ch * 2, 1.9); if (e.ph === 2) setT(R, 14, () => shots(R, e, 10 + R.ch * 2, 1.5)); e.wait = 70 * f; } else if (k === 2) { const n = 3 + R.ch + (e.ph === 2 ? 3 : 0); for (let i = 0; i < n; i++) R.haz.push({ k: 'circle', x: m.x + (i ? rnd(-75, 75) : 0), y: m.y + (i ? rnd(-75, 75) : 0), r: 26, t: 34 + i * 3, m: 34 + i * 3, d: e.dm * 1.1 }); e.wait = 80 * f; } else { for (let i = 0; i < 4 + R.ch; i++) add(R, pick(['swarm', 'chase']), clamp(e.x + rnd(-50, 50), -400, 400), clamp(e.y + rnd(-50, 50), -400, 400)); e.wait = 85 * f; }
}
const setT = (R, n, f) => { const h = { k: 'tick', x: 0, y: 0, t: n, m: n }; R.haz.push(h); const o = R.pr; void o; Object.defineProperty(h, 't', { get() { return n; }, set(v) { n = v; if (v === 0) f(); } }); };
function aim(R, e) { const a = Math.atan2(R.me.y - e.y, R.me.x - e.x); e.cx = Math.cos(a); e.cy = Math.sin(a); R.haz.push({ k: 'line', x: e.x, y: e.y, a, len: 118, w: e.r * 1.7, t: e.tg, m: e.tg }); }

/* 結算 */
function finish(R) {
  const S = R.S, h = init(S), win = R.over === 'win', k = key(R.ch, R.st), pearl = R.s.R('pearl') ? 1.25 : 1, res = { win, base: Math.round(R.dna * pearl * .62), mult: win ? R.mult : .5, kills: R.kills, sec: Math.round(R.t / 30), un: null, relic: null, stars: 0, first: false, bonus: 0 }; res.dna = Math.round(res.base * res.mult);
  if (R.endless) { res.best = Math.max(h.best[R.ch] || 0, res.sec); res.rec = res.sec > (h.best[R.ch] || 0); h.best[R.ch] = res.best; if (!win) res.dna = Math.round(res.base * .6); }
  else if (win || R.done) { res.greedy = !win; let n = 1; if (win && R.me.low >= .5) n++; if (win && (R.kind === 'boss' ? res.sec <= 90 : R.maxm >= 1.6)) n++; const old = h.clear[k] || 0; res.stars = n; res.why = [true, win && R.me.low >= .5, win && (R.kind === 'boss' ? res.sec <= 90 : R.maxm >= 1.6)]; res.first = !old; if (n > old) { res.bonus = (n - old) * Math.round(12 + R.L * 4); h.clear[k] = n; } h.won++; if (h.fail) delete h.fail[k]; if (!old) { const u = UNLOCK[R.ch][R.st]; if (u && !h.un[u]) { h.un[u] = 1; res.un = u; } S.st.evo = Math.min(300, S.st.evo + 45); const F = Story.fav(S); if (R.ch === 3 && F) { F.tech = Math.min(8.2, F.tech + 1.05); F.pop *= 1.2; } } else S.st.evo = Math.min(300, S.st.evo + 18); } else { h.deaths++; h.fail = h.fail || {}; if (!R.quit) h.fail[k] = (h.fail[k] || 0) + 1; if (R.boss) { res.left = Math.max(1, Math.round(R.boss.hp / R.boss.max * 100)); res.bonus = Math.round((100 - res.left) * (.3 + R.L * .02)); } else if (R.need) res.prog = Math.round(R.got / R.need * 100); S.st.evo = Math.min(300, S.st.evo + 10); }
  if (R.drops.length && (win || R.done || Math.random() < .35)) { const c = Object.keys(RELIC).filter(q => RELIC[q].c <= R.ch && !h.relic[q]), pref = c.filter(q => RELIC[q].c === R.ch); if (c.length) { res.relic = pick(pref.length ? pref : c); h.relic[res.relic] = 1; if (h.eq.length < 3) h.eq.push(res.relic); } else res.bonus += 40 + R.L * 6; }
  h.dna += res.dna + res.bonus; res.total = res.dna + res.bonus; Story.fresh(S); return res;
}
const idle = S => { const h = init(S); let n = 0; for (const k in h.clear) n += h.clear[k]; return (.8 + n * .5) * (.3 + .7 * Story.info(S).com / 100); };   /* 每分鐘 */
root.Hunt = { W, RELIC, BOSS, STN, OBJ, OTX, goalN, UNLOCK, CAP, PARTFX, RAD, lv, cost, init, key, stars, cleared, canPlay, upgrade, stats, power, needPower, start, step, choose, offer, finish, idle };
})(typeof window !== 'undefined' ? window : globalThis);
