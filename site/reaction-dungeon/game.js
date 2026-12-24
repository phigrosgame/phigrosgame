/* 戰鬥、怪物、房間、獎勵。輸入：g.in={mx,my}，g.throwAt(slot,x,y)。輸出：g.ev 事件。 */
(function (root) {
'use strict';
const nodeEnv = typeof module !== 'undefined';
const DATA = nodeEnv ? require('./data.js') : root.DATA, ENG = nodeEnv ? require('./engine.js') : root.ENGINE;
const { M, ID, NM, RR, RXT, CID, COD, WEAPONS, VES, BOT, RELICS, MON, AFFIX, BIOME, HEROES } = DATA;
const { World, W, H, N } = ENG;
const RK = {}; RELICS.forEach(r => RK[r.key] = r); const WK = {}; WEAPONS.forEach(w => WK[w.key] = w);
const BOTK = Object.keys(BOT), PER = 4, LAST = 20;
const TAG = { fire: '燒傷', cold: '凍傷', shock: '電擊', acid: '腐蝕', poison: '中毒', holy: '聖光', blast: '爆炸', hit: '撞擊', void: '虛空' };
class Game {
  constructor(seed, hero, known) {
    this.w = new World(seed); this.in = { mx: 0, my: 0 }; this.ev = []; this.known = known || new Set(); this.newFound = [];
    const h = this.hero = HEROES.find(q => q.key === hero) || HEROES[0];
    this.p = { x: 32, y: 78, vx: 0, vy: 0, r: 1.5, hp: 100, max: 100, player: 1, st: {}, coat: 0, coatT: 0, inv: 0, face: 1, walk: 0, cd: 0 };
    this.relics = []; this.weapon = h.weapon; this.flasks = h.fl.map(f => ({ v: f[0], m: f[1].slice(), cd: 0 }));
    this.room = 0; this.gold = 0; this.kills = 0; this.stat = { rx: 0, best: 0, self: 0, time: 0, booms: 0 };
    this.ents = []; this.shots = []; this.fl = []; this.mines = []; this.flow = new Int16Array(N); this.t = 0; this.mode = 'fight'; this.chain = 0; this.chainT = 0; this.chainSet = {}; this.kind = 'fight'; this.scale = 1;
    (h.relic || []).forEach(k => this.relics.push(k)); this.calc();
    this.w.solidAt = (i, id) => { const x = i % W, y = i / W | 0, p = this.p; return Math.abs(p.x - x) > 2.2 || Math.abs(p.y - y) > 2.2; };
  }
  rnd() { return this.w.rnd(); } int(n) { return this.w.int(n); } pick(a) { return a[this.int(a.length)]; }
  emit(k, o) { this.ev.push(Object.assign({ k }, o)); }
  calc() {
    const m = this.m = { res: {}, dmg: 1, rate: 1, spd: 1, cdr: 1, rad: 1, env: 1, self: 1, chain: 1, chainheal: 0, echo: 0, luck: 0, gold: 1, revive: 0, killheal: 0, orbit: 0, bolt: 0, drops: [], shotboom: 0, shotheat: 0, shotzap: 0, multi: 0, pierce: 0, bounce: 0, armor: 1, regen: 0, boom: 1, dodge: 0, rage: 1, opener: 0, thorn: 0, absorb: {}, insur: 0, disc: 0, immune: {}, trail: [], kill: [], hurt: [], shot: [], inmat: {}, conv: null, hp: 0 };
    for (const k of this.relics) {
      const e = RK[k].e;
      for (const q in e) {
        const v = e[q];
        if (q === 'res') for (const t in v) m.res[t] = (m.res[t] || 1) * v[t]; else if (q === 'immune') v.forEach(x => m.immune[ID[x]] = 1);
        else if (q === 'trail' || q === 'kill' || q === 'hurt' || q === 'shot') m[q].push(ID[v]); else if (q === 'drop') m.drops.push(v); else if (q === 'absorb') m.absorb[v] = 1;
        else if (q === 'conv') { m.conv = m.conv || {}; m.conv[ID[v[0]]] = ID[v[1]]; } else if (q === 'inmat') for (const t in v) m.inmat[ID[t]] = v[t];
        else if (['dmg', 'rate', 'spd', 'cdr', 'rad', 'env', 'self', 'gold', 'armor', 'boom'].includes(q)) m[q] *= v; else if (typeof v === 'number') m[q] = q === 'rage' ? v : (m[q] || 0) + v;
      }
    }
    m.cdr = Math.max(.25, m.cdr);
    const nm = Math.max(30, 100 + m.hp); if (nm > this.p.max) this.p.hp += nm - this.p.max; this.p.max = nm; this.p.hp = Math.min(this.p.hp, nm);
    this.w.conv = m.conv; this.w.boomMul = m.boom;
  }
  biome() { return BIOME[Math.min(4, this.room / PER | 0)] || BIOME[4]; }
  // ---- 房間 ----
  enter(kind) {
    const w = this.w, b = this.biome(), bi = Math.min(4, this.room / PER | 0); this.kind = kind; w.clear(); this.ents = []; this.shots = []; this.fl = []; this.mines = []; this.t = 0; this.usedMut = 0; this.wave = 0; this.clearT = 0; this.chain = 0; this.chainT = 0; this.chainSet = {}; this.orbT = 0; this.bumpT = 0;
    const p = this.p; p.x = 32; p.y = 79; p.vx = p.vy = 0; p.st = {}; p.coat = 0; p.inv = 30;
    this.scale = 1 + this.room * .15 + Math.max(0, this.room - 8) * .07;
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (x < 2 || y < 3 || x >= W - 2 || y >= H - 2) { w.S[y * W + x] = 1; w.SH[y * W + x] = 9999; }
    const rect = (x, y, a, c, id) => { for (let i = 0; i < a; i++) for (let j = 0; j < c; j++) { const cx = x + i, cy = y + j; if (cx > 1 && cy > 2 && cx < W - 2 && cy < H - 2 && Math.hypot(cx - 32, cy - 79) > 9) w.put(cy * W + cx, id, 2, 0, 1); } };
    const blob = (x, y, r, id, a) => { for (let k = 0; k < r * 3; k++) { const q = this.rnd() * 6.3, d = this.rnd() * r * .7; const cx = x + Math.cos(q) * d, cy = y + Math.sin(q) * d; if (Math.hypot(cx - 32, cy - 79) > 10 + r * .5) w.disk(cx, cy, r * .5, id, a, 0); } };
    if (kind !== 'boss' && kind !== 'tut') {
      const lay = this.int(5);
      if (lay === 0) for (const [x, y] of [[14, 24], [44, 24], [14, 54], [44, 54]]) rect(x, y, 6, 6, 1);
      if (lay === 1) { rect(10, 34, 18, 3, 1); rect(36, 34, 18, 3, 1); rect(20, 56, 24, 3, 1); }
      if (lay === 2) { rect(29, 18, 5, 16, 1); rect(29, 46, 5, 14, 1); }
      if (lay === 3) for (let k = 0; k < 7; k++) rect(6 + this.int(48), 12 + this.int(52), 3 + this.int(4), 3 + this.int(4), 1);
      if (lay === 4) { rect(2, 28, 16, 3, 1); rect(46, 44, 16, 3, 1); rect(2, 60, 16, 3, 1); }
      const np = 2 + this.int(3); for (let k = 0; k < np; k++) blob(10 + this.int(44), 12 + this.int(54), 4 + this.int(5), ID[this.pick(b.pools)], 2);
      for (let k = 0; k < 3; k++) blob(8 + this.int(48), 10 + this.int(60), 3 + this.int(5), ID[this.pick(b.dust)], 1);
      const q = 4 + this.int(4); for (let k = 0; k < q; k++) { const id = ID[this.pick(b.props)], x = 5 + this.int(50), y = 9 + this.int(56), z = 3 + this.int(2); rect(x, y, z, z, id); }
      if (b.gas && this.rnd() < .5) w.disk(12 + this.int(40), 16 + this.int(40), 6, ID[b.gas], 0, 0);
    } else if (kind === 'boss') { for (const [x, y] of [[12, 30], [48, 30], [12, 58], [48, 58]]) { rect(x, y, 4, 4, ID[this.pick(b.props)]); blob(x + 2, y + 8, 4, ID[this.pick(b.pools)], 2); } }
    w.O.fill(0); w.ev.length = 0;
    this.calcFlow();
    if (kind === 'boss') { this.waves = [['b' + bi]]; } else if (kind === 'tut') { this.waves = []; } else {
      const pool = Object.values(MON).filter(m => !m.boss && (m.biome === bi || (m.biome < bi && m.biome >= bi - 1 && this.rnd() < .35)));
      const nw = kind === 'elite' ? 2 : this.room < 2 ? 2 : 3; this.waves = [];
      for (let q = 0; q < nw; q++) { const a = [], n = 3 + (this.room / 3 | 0) + this.int(2) - (this.room === 0 ? 1 : 0); for (let k = 0; k < Math.min(9, n); k++) a.push(this.pick(pool).key); this.waves.push(a); }
      this.eliteLeft = kind === 'elite' ? 3 : this.room > 2 && this.rnd() < .4 ? 1 : 0;
    }
    if (this.m.opener) this.flasks.forEach(f => f.cd = 0);
    this.mode = 'fight'; this.emit('room', {}); if (kind !== 'tut') this.nextWave();
  }
  nextWave() {
    const list = this.waves[this.wave++]; if (!list) return;
    for (const k of list) { const e = this.spawn(k); if (e && this.eliteLeft > 0 && !e.boss) { this.eliteLeft--; this.makeElite(e, this.pick(AFFIX)); } }
    this.emit('wave', { n: this.wave });
  }
  spawn(key, x, y, small) {
    const d = MON[key], w = this.w; if (this.ents.length > 34) return null;
    if (x === undefined) { let c = 0; do { x = 5 + this.int(54); y = 6 + this.int(d.boss ? 26 : 60); c++; } while (c < 80 && (w.S[y * W + x] || w.S[y * W + x + 1] || (!d.fly && this.flow[y * W + x] > 900) || Math.hypot(x - this.p.x, y - this.p.y) < 24)); if (d.boss) { x = 32; y = 20; } }
    const hp = d.hp * (d.boss ? 1 : this.scale) * (small ? .4 : 1);
    const e = { d, x, y, vx: 0, vy: 0, r: d.r * (small ? .75 : 1), hp, max: hp, st: {}, coat: 0, coatT: 0, cd: 20 + this.int(50), ph: this.rnd() * 6.3, face: 1, spawnT: d.boss ? 40 : 22, spd: d.spd, dmg: d.dmg * (1 + this.room * .035), imm: new Set(d.imm), trail: d.trail && ID[d.trail], armor: d.armor || 1, zap: d.zap, boom: d.boom, small, act: 0, hurtT: 0, own: 0 };
    this.ents.push(e); return e;
  }
  makeElite(e, a) { e.affix = a; e.max = e.hp = e.hp * (a.hp || 1) * 2.1; if (a.trail) e.trail = ID[a.trail]; if (a.zap) e.zap = 1; (a.imm || []).forEach(x => e.imm.add(x)); if (a.spd) e.spd *= a.spd; if (a.armor) e.armor *= a.armor; if (a.boom) e.dieBoom = a.boom; if (a.split) e.split = 1; e.r *= a.big ? 1.6 : 1.2; e.elite = 1; }
  calcFlow() {
    const f = this.flow, S = this.w.S; f.fill(999); const q = this.fq || (this.fq = new Int32Array(N)); let a = 0, b = 0; const s = (this.p.y | 0) * W + (this.p.x | 0); f[s] = 0; q[b++] = s;
    while (a < b) { const c = q[a++], v = f[c] + 1; for (const d of [1, -1, W, -W]) { const n = c + d; if (f[n] > v && f[n] === 999 && !S[n]) { f[n] = v; q[b++] = n; } } }
  }
  // ---- 傷害 ----
  heal(n) { const p = this.p, b = p.hp; p.hp = Math.min(p.max, p.hp + n); if (p.hp - b >= 1) this.emit('num', { x: p.x, y: p.y, v: '+' + Math.round(p.hp - b), c: 'heal' }); }
  hurtP(n, tag, own, why) {
    const p = this.p, m = this.m; if (this.mode !== 'fight' || p.hp <= 0 || this.clearT) return;
    if (m.absorb[tag]) { this.heal(n * .35); return; }
    if ((tag === 'hit' || tag === 'blast') && p.inv > 0 && !own) return; if (tag === 'hit' && this.rnd() < m.dodge) { this.emit('num', { x: p.x, y: p.y, v: '閃過', c: 'info' }); p.inv = 12; return; }
    n *= (m.res[tag] || 1) * m.armor * (own ? m.self * .8 : 1); if (tag !== 'hit') n *= .85; if (p.st.frozen) n *= 1.3;
    p.hp -= n; p.flash = 5; if (own) { this.stat.self += n; if (m.insur && n > 4) { this.gold += m.insur; } }
    if (tag === 'hit') p.inv = 18; this.emit('phurt', { n, tag, own }); this.lastHit = { tag, own, why: why || TAG[tag] };
    if (m.hurt.length && (p.hurtCd || 0) <= 0 && n >= 2) { p.hurtCd = 60; for (const id of m.hurt) this.w.disk(p.x, p.y, 5, id, 1, 1); }
    if (p.hp <= 0) {
      if (m.revive && !this.revived) { this.revived = 1; p.hp = p.max * .5; p.inv = 60; this.w.boom(p.x, p.y, 0.1, 0, 1, ''); for (const e of this.ents) if (Math.hypot(e.x - p.x, e.y - p.y) < 14) this.hurtE(e, 60 * this.scale, 'blast', 1); this.emit('say', { t: '鳳凰羽毛燒起來了：復活！' }); return; }
      p.hp = 0; this.mode = 'dead'; if (own) this.disc(CID.self, p.x, p.y); this.emit('dead', { tag, own, why: this.lastHit.why });
    }
  }
  hurtE(e, n, tag, own) {
    if (e.dead || e.spawnT > 0) return; if (e.imm.has(tag)) { if (this.t % 12 === 0) this.emit('num', { x: e.x, y: e.y, v: '免疫', c: 'info' }); return; }
    const p = this.p, m = this.m; let k = tag === 'hit' ? 1 : (own ? m.env : 1) * (1 + (this.scale - 1) * .75) * (1 + Math.min(.6, this.chain * .04) * m.chain);
    if (m.rage > 1 && p.hp < p.max / 2) k *= m.rage; if (tag === 'holy' && e.d.undead) k *= 2; if (e.st.frozen && (tag === 'hit' || tag === 'blast')) k *= 2; if (e.st.sleep) { k *= 1.5; e.st.sleep = 0; }
    if (e.d.boss && tag !== 'hit') k *= .55;
    n *= k * (tag === 'hit' || tag === 'blast' ? e.armor : 1); e.hp -= n; e.hurtT = 4; if (own) e.own = 1; e.pend = (e.pend || 0) + n; e.pt = tag;
    if (e.hp <= 0) this.die(e, tag, own);
  }
  die(e, tag, own) {
    if (e.dead) return; e.dead = 1; const w = this.w, m = this.m; this.kills++; this.bump('kill', e.x, e.y);
    const g = Math.round((e.d.gold * (e.elite ? 5 : 1) + (this.chain > 3 ? this.chain * .5 : 0)) * m.gold); this.gold += g; this.emit('die', { x: e.x, y: e.y, e, g });
    if (e.d.death) w.disk(e.x, e.y, e.d.boss ? 6 : e.small ? 1.5 : 2.6, ID[e.d.death], 2, own ? 1 : 0);
    if (e.boom && !e.boomed) w.boom(e.x, e.y, e.boom, e.dmg * 1.4, own ? 1 : 0, e.d.name + '自爆'); if (e.dieBoom) w.boom(e.x, e.y, e.dieBoom, 24, own ? 1 : 0, '精英怪的遺言');
    if (e.d.gasbomb) w.disk(e.x, e.y, 5, ID[e.d.gasbomb], 0, own ? 1 : 0);
    if (e.split && !e.small) for (let k = 0; k < 3; k++) { const q = this.spawn(e.d.key, e.x + this.rnd() * 2 - 1, e.y + this.rnd() * 2 - 1, 1); if (q) q.spawnT = 6; }
    for (const id of m.kill) w.disk(e.x, e.y, 3, id, 2, 1); if (m.killheal) this.heal(m.killheal);
  }
  disc(c, x, y) {
    if (c === undefined) return; const id = COD[c].id; this.stat.rx++; this.bump(id, x, y);
    if (!this.known.has(id)) { this.known.add(id); this.newFound.push(id); if (this.m.disc) { this.gold += this.m.disc; this.heal(5); } this.emit('new', { c, x, y }); }
  }
  bump(id, x, y) {
    if (this.chainSet[id] === 1 && id !== 'kill') return; if (id !== 'kill' && this.t < this.bumpT) return; this.bumpT = this.t + 3; this.chainSet[id] = 1; this.chain++; this.chainT = 54; if (this.chain > this.stat.best) this.stat.best = this.chain;
    if (this.chain === 6 && this.m.chainheal) this.heal(this.m.chainheal); if (this.chain >= 3) this.emit('chain', { n: this.chain, x, y });
  }
  // ---- 投擲 ----
  flaskCd(f) { return Math.round(VES[f.v].cd * (1 + (f.m.length - 1) * .4) * this.m.cdr); }
  throwAt(s, x, y, free) {
    const f = this.flasks[s], p = this.p; if (!f || (f.cd > 0 && !free) || this.mode !== 'fight' || p.st.frozen) return false;
    if (!free) { f.cd = f.cdM = this.flaskCd(f); if (this.rnd() < this.m.echo) (this.later = this.later || []).push({ t: this.t + 9, s, x: x + (this.rnd() - .5) * 6, y: y + (this.rnd() - .5) * 6 }); }
    let dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy) || 1; p.face = dx < 0 ? -1 : 1;
    const R = VES[f.v].r * this.m.rad;
    if (f.v === 'spray') { const n = 15 * this.m.rad | 0; f.m.forEach((id, q) => { for (let k = 2; k < n; k++) { const u = k * 1.15, a = Math.atan2(dy, dx) + (q - (f.m.length - 1) / 2) * .12, cx = p.x + Math.cos(a) * u, cy = p.y + Math.sin(a) * u; if (cx < 2 || cy < 3 || cx > W - 3 || cy > H - 3) break; if (this.w.S[(cy | 0) * W + (cx | 0)] === 1) break; if (k > 2) this.w.disk(cx, cy, .8 + k * .13, ID[id], 2, 1); } }); this.emit('spray', { x: p.x, y: p.y, a: Math.atan2(dy, dx), m: f.m }); return true; }
    if (f.v === 'ring') { const n = 34; for (let k = 0; k < n; k++) { const a = k / n * 6.283; w_(this.w, p.x + Math.cos(a) * R, p.y + Math.sin(a) * R, 1.5, ID[f.m[k % f.m.length]]); } this.emit('ring', { x: p.x, y: p.y }); return true; }
    if (d > 44) { x = p.x + dx / d * 44; y = p.y + dy / d * 44; d = 44; }
    this.fl.push({ x0: p.x, y0: p.y, x, y, t: 0, T: 7 + d * .32, f, R, n: f.v === 'ball' ? 3 : 1, own: 1 }); this.emit('throw', {}); return true;
  }
  land(q) {
    const x = Math.max(3, Math.min(W - 4, q.x)), y = Math.max(4, Math.min(H - 4, q.y));
    if (q.f.v === 'mine') { this.mines.push({ x, y, f: q.f, R: q.R, t: 0 }); return; }
    this.splash(x, y, q.R, q.f.m, q.own);
    if (--q.n > 0) { const dx = q.x - q.x0, dy = q.y - q.y0, d = Math.hypot(dx, dy) || 1, s = 8; this.fl.push({ x0: q.x, y0: q.y, x: q.x + dx / d * s, y: q.y + dy / d * s, t: 0, T: 9, f: q.f, R: q.R, n: q.n, own: q.own }); }
  }
  splash(x, y, R, ms, own) {
    const w = this.w; this.emit('splash', { x, y, m: ms, R });
    ms.forEach((id, k) => { const a = k * 2.2, o = ms.length > 1 ? R * .35 : 0, mid = ID[id]; w.disk(x + Math.cos(a) * o, y + Math.sin(a) * o, R, mid, 3, own); if (M[mid].live) w.zap((y | 0) * W + (x | 0), own); });
    for (const e of this.ents) if (Math.hypot(e.x - x, e.y - y) < R + e.r && own) { this.hurtE(e, 6, 'hit', 1); this.coat(e, ID[ms[ms.length - 1]], 1); }
  }
  coat(e, id, own) { const m = M[id]; if (m.ph === 's' || m.ph === 'g') return; if (e.coat && e.coat !== id) { const r = RXT[e.coat * NM + id]; if (r && RR[r - 1].p > .05) { const i = (e.y | 0) * W + (e.x | 0); if (!this.w.S[i]) this.w.react(r, i, 1, this.w.L[i] === e.coat ? e.coat : RR[r - 1].a, i, -1, own); e.coat = 0; return; } } e.coat = id; e.coatT = 120; }
  // ---- 環境對角色的影響 ----
  envHit(e) {
    const w = this.w, pl = e.player, m = this.m, x = e.x | 0, y = e.y | 0, r = e.r * .6 | 0; let fire = 0, zap = 0, cold = 0, own = 0, stick = 0, slip = 0, slow = 0, heal = 0, best = {}, st = {}, pull = 0;
    const fly = e.d && e.d.fly; let floor = 0;
    for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
      const i = (y + dy) * W + x + dx; if (i < 0 || i >= N) continue; const l = w.L[i], g = w.G[i], T = w.T[i]; let hit = 0;
      if (w.F[i] || T > 170) { fire++; hit = 1; } if (w.C[i]) { zap++; hit = 1; } if (T < -18) { cold++; hit = 1; }
      for (const id of [fly ? 0 : l, g]) if (id) {
        const q = M[id]; if (pl && m.immune[id]) continue;
        if (q.dmg && !(pl && m.absorb[q.tag] && 0)) { best[q.tag] = Math.max(best[q.tag] || 0, q.dmg); hit = 1; if (!this.lastWhy || pl) this.lastWhy = q.name; }
        if (q.stick) stick = Math.max(stick, q.stick); if (q.slip) slip = Math.max(slip, q.slip); if (q.slow) slow = 1; if (q.heal) heal = Math.max(heal, q.heal); if (q.st) st[q.st] = 1; if (pl && m.inmat[id]) heal = Math.max(heal, m.inmat[id]);
      }
      if (l && !fly && !floor) floor = l; if (hit && w.O[i]) own = 1;
    }
    e.stick = e.imm && e.imm.has('stick') ? 0 : stick; e.slip = (e.imm && e.imm.has('slip')) || (pl && m.noslip) ? 0 : slip; e.slow = slow;
    const hurt = (n, tag, why) => pl ? this.hurtP(n, tag, own, why) : this.hurtE(e, n * 1.5, tag, own);
    if (floor) this.coat(e, floor, own); if (e.coatT > 0 && (e.coatT -= 8) <= 0) e.coat = 0;
    const cm = e.coat ? M[e.coat] : 0;
    if (fire && cm && cm.flam && cm.flam > 0) { e.st.burn = Math.max(e.st.burn || 0, 70); e.burnOwn = own; e.coat = 0; }
    if (cm && (cm.wet || cm.douse)) e.st.burn = 0;
    if (e.st.burn > 0) { e.st.burn -= 8; hurt(2, 'fire', '身上著火'); const i = y * W + x; w.T[i] = Math.max(w.T[i], 180); if (e.burnOwn) w.O[i] = 1; }
    if (fire) hurt(3.4, 'fire', '火焰'); if (zap) { hurt(cm && cm.wet ? 7 : 4.5, 'shock', '觸電'); if (!pl && !e.imm.has('shock')) e.st.stun = 10; else if (pl && !m.res.shock) e.st.stun = 4; }
    if (cold && !(e.imm && e.imm.has('cold'))) { hurt(pl ? 1.2 : 1.8, 'cold', '凍傷'); e.chill = (e.chill || 0) + 1; if (e.chill > (e.d && e.d.boss ? 9 : 3) && !(pl && m.nofreeze)) { e.st.frozen = pl ? 24 : e.d.boss ? 24 : 60; e.chill = 0; if (!pl && own) this.disc(CID.freeze, e.x, e.y); } } else e.chill = Math.max(0, (e.chill || 0) - .5);
    if (fire) e.st.frozen = 0;
    for (const t in best) hurt(best[t], t, this.lastWhy);
    if (heal) { if (pl) this.heal(heal * (this.p.hp < this.p.max ? 1 : 0)); else if (!e.d.undead) e.hp = Math.min(e.max, e.hp + heal * 1.2); }
    if (st.sleep && !(e.d && e.d.boss)) e.st.sleep = pl ? 14 : 45; if (st.laugh) e.st.laugh = 20; if (st.blind) e.st.blind = 20; if (st.fear) e.st.fear = 24; if (st.haste) e.st.haste = 60; if (st.sneeze && this.rnd() < .3) { e.vx += (this.rnd() - .5) * 2.4; e.vy += (this.rnd() - .5) * 2.4; e.st.stun = 6; } if (st.float) e.st.float = 16;
    if (st.mutate) {
      if (pl) { if (!this.usedMut && this.flasks.length) { this.usedMut = 1; const f = this.pick(this.flasks), k = this.int(f.m.length), o = f.m[k]; f.m[k] = this.pick(BOTK); this.emit('say', { t: `突變！你的${M[ID[o]].name}變成了${M[ID[f.m[k]]].name}` }); } }
      else if (!e.d.boss && !e.morphed && own) { const c = Object.values(MON).filter(q => !q.boss && q.biome <= e.d.biome), d = this.pick(c); const fr = e.hp / e.max; Object.assign(e, { d, spd: d.spd, dmg: d.dmg, imm: new Set(d.imm), trail: d.trail && ID[d.trail], armor: d.armor || 1, zap: d.zap, boom: d.boom, max: d.hp * this.scale, hp: d.hp * this.scale * fr, morphed: 1, act: 0, cd: 30 }); this.disc(CID.morph, e.x, e.y); this.emit('morph', { x: e.x, y: e.y }); }
    }
    if (!pl && w.S[y * W + x] > 1 && !fly) { if (!e.enc) { e.enc = 1; if (w.O[y * W + x]) this.disc(CID.encase, e.x, e.y); } e.st.stun = 12; hurt(1.5, 'hit'); w.hurtS(y * W + x, e.d.boss ? 40 : 7, 0); } else e.enc = 0;
  }
  free(x, y, r, e) { const S = this.w.S; for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const cx = x + dx | 0, cy = y + dy | 0; if (cx < 1 || cy < 1 || cx >= W - 1 || cy >= H - 1) return false; const s = S[cy * W + cx]; if (s && !(e && e.d && e.d.fly && s !== 1)) return false; } return true; }
  move(e, ax, ay, sp) {
    const st = e.st; let k = sp; if (st.frozen || st.stun > 0) k = 0; if (e.stick) k *= e.stick > 1 ? .28 : .55; if (e.slow) k *= .8; if (st.sleep) k *= e.player ? .5 : 0; if (st.haste) k *= 1.4; if (e.chill) k *= .75; if (st.float) k *= .3;
    const fr = e.slip ? (e.slip > 1 ? .05 : .1) : .45; e.vx += (ax * k - e.vx) * fr; e.vy += (ay * k - e.vy) * fr;
    if (e.slip) { const v = Math.hypot(e.vx, e.vy), mx = sp * 1.7; if (v > mx && v < sp * 3) { e.vx *= .96; e.vy *= .96; } }
    const r = Math.min(e.r * .8, 2.2), stuck = !this.free(e.x, e.y, r, e); const n = Math.ceil(Math.max(Math.abs(e.vx), Math.abs(e.vy)) / .8) || 1;
    for (let q = 0; q < n; q++) {
      const nx = e.x + e.vx / n, ny = e.y + e.vy / n;
      if (this.free(nx, e.y, r, e) || (stuck && nx > 3 && nx < W - 4)) e.x = nx; else { if (e.boulder) this.w.hurtS((e.y | 0) * W + (e.x + Math.sign(e.vx) * (r + 1) | 0), 30, 0); e.hitWall = 1; e.vx *= -.2; }
      if (this.free(e.x, ny, r, e) || (stuck && ny > 4 && ny < H - 4)) e.y = ny; else { if (e.boulder) this.w.hurtS((e.y + Math.sign(e.vy) * (r + 1) | 0) * W + (e.x | 0), 30, 0); e.hitWall = 1; e.vy *= -.2; }
    }
    if (e.player && e.hitWall) { e.hitWall = 0; if (ax || ay) for (const o of [-1, 0, 1]) { const q = Math.hypot(ax, ay) || 1, cx = e.x + ax / q * (r + 1.2) - ay / q * o * 1.4 | 0, cy = e.y + ay / q * (r + 1.2) + ax / q * o * 1.4 | 0; if (cx > 0 && cy > 0 && cx < W && cy < H) this.w.hurtS(cy * W + cx, 5, 0); } }
    e.x = Math.max(3, Math.min(W - 4, e.x)); e.y = Math.max(4, Math.min(H - 4, e.y));
  }
  los(x, y, a, b) { const d = Math.hypot(a - x, b - y), n = d | 0; for (let k = 1; k < n; k++) if (this.w.S[(y + (b - y) * k / n | 0) * W + (x + (a - x) * k / n | 0)] === 1) return false; return true; }
  shoot(o) { if (this.shots.length < 160) this.shots.push(Object.assign({ life: 60, r: .7, amt: 1, pierce: 0, bounce: 0 }, o)); }
  // ---- 每一格時間（30 次／秒）----
  step() {
    if (this.mode !== 'fight') return; const w = this.w, p = this.p, m = this.m; this.t++; this.stat.time++;
    if (this.t % 6 === 1) this.calcFlow();
    for (const k in p.st) if (p.st[k] > 0 && k !== 'burn') p.st[k]--; if (p.inv > 0) p.inv--; if (p.flash) p.flash--; if (p.hurtCd > 0) p.hurtCd--;
    if (this.chainT > 0 && --this.chainT === 0) { if (this.chain >= 5) { const g = Math.round(this.chain * 1.5 * m.gold); this.gold += g; this.emit('chainEnd', { n: this.chain, g }); } this.chain = 0; this.chainSet = {}; }
    // 玩家
    let ax = this.in.mx, ay = this.in.my; const al = Math.hypot(ax, ay); if (al > 1) { ax /= al; ay /= al; }
    if (p.st.laugh && this.t % 9 < 3) { ax += this.rnd() - .5; ay += this.rnd() - .5; }
    const ox = p.x, oy = p.y; this.move(p, ax, ay, .62 * m.spd); p.walk += Math.hypot(p.x - ox, p.y - oy); if (Math.abs(ax) > .2) p.face = ax < 0 ? -1 : 1;
    if (this.t % 8 === 0) this.envHit(p); if (this.mode !== 'fight') return;
    if (m.trail.length && this.t % 4 === 0 && Math.hypot(p.vx, p.vy) > .2) for (const id of m.trail) w.disk(p.x, p.y + 1, 1, id, 1, 1);
    if (m.regen && this.t % m.regen === 0) this.heal(1);
    const fast = m.opener && this.t < m.opener ? 2 : 1; for (const f of this.flasks) if (f.cd > 0) f.cd = Math.max(0, f.cd - fast);
    if (this.later && this.later.length && this.later[0].t <= this.t) { const q = this.later.shift(); this.throwAt(q.s, q.x, q.y, 1); }
    // 自動攻擊
    let tgt = null, bd = 34; for (const e of this.ents) { if (e.spawnT > 0) continue; const d = Math.hypot(e.x - p.x, e.y - p.y) - e.r; if (d < bd && this.los(p.x, p.y, e.x, e.y)) { bd = d; tgt = e; } }
    this.tgt = tgt; if (p.cd > 0) p.cd -= m.rate * (p.st.haste ? 1.3 : 1) * (p.st.laugh ? .6 : 1);
    if (tgt && p.cd <= 0 && !p.st.frozen && !(p.st.sleep > 0) && this.kind !== 'tut') { this.fire(tgt); }
    if (m.bolt && tgt && this.t % m.bolt === 0) { w.zap((tgt.y | 0) * W + (tgt.x | 0), 1); this.hurtE(tgt, 10, 'shock', 1); this.emit('bolt', { x: p.x, y: p.y, a: tgt.x, b: tgt.y }); }
    for (const [k, c] of m.drops) if (this.t % c === 0 && this.ents.length) { const e = this.pick(this.ents); w.disk(e.x, e.y, 3.5, ID[k], 2, 1); this.emit('splash', { x: e.x, y: e.y, m: [k], R: 3 }); }
    if (m.orbit) { this.orbT += .09; for (let k = 0; k < m.orbit; k++) { const a = this.orbT + k / m.orbit * 6.283, x = p.x + Math.cos(a) * 6, y = p.y + Math.sin(a) * 6; for (const e of this.ents) if (Math.hypot(e.x - x, e.y - y) < e.r + 1 && !(e.orbT > this.t)) { e.orbT = this.t + 14; this.hurtE(e, 9 * m.dmg * (1 + this.room * .04), 'hit', 1); } } }
    // 瓶子
    for (let k = this.fl.length - 1; k >= 0; k--) { const q = this.fl[k]; if (++q.t >= q.T) { this.fl.splice(k, 1); this.land(q); } }
    for (let k = this.mines.length - 1; k >= 0; k--) { const q = this.mines[k]; q.t++; if (q.t > 15 && (q.t > 900 || this.ents.some(e => Math.hypot(e.x - q.x, e.y - q.y) < e.r + 3))) { this.mines.splice(k, 1); this.splash(q.x, q.y, q.R, q.f.m, 1); } } if (this.mines.length > 8) this.mines.shift();
    // 怪物
    for (const e of this.ents) this.ai(e);
    this.ents = this.ents.filter(e => !e.dead);
    this.moveShots();
    w.step(); this.drain();
    if (this.kind !== 'tut') {
      if (!this.ents.length) { if (this.wave < this.waves.length) { if (!this.waveT) this.waveT = 18; if (--this.waveT <= 0) { this.waveT = 0; this.nextWave(); } } else if (!this.clearT) { this.clearT = 34; this.emit('clear', {}); } }
      if (this.clearT && --this.clearT === 0) { this.clearT = 0; this.mode = 'reward'; if (this.kind === 'boss' && this.room >= LAST - 1) { this.mode = 'win'; this.emit('win', {}); } else this.emit('reward', {}); }
    }
  }
  drain() {
    const w = this.w, evs = w.ev; if (!evs.length) return; w.ev = [];
    for (const v of evs) {
      if (v.k === 'disc') this.disc(v.id, v.i % W, v.i / W | 0);
      else if (v.k === 'boom') {
        const b = v.b; this.stat.booms++; if (b.r > 1) this.emit('boom', b);
        for (const e of this.ents) { const d = Math.hypot(e.x - b.x, e.y - b.y) - e.r; if (d < b.r) { const k = 1 - Math.max(0, d) / (b.r + 1); this.hurtE(e, b.dmg * (.4 + .6 * k), 'blast', b.own); const a = Math.atan2(e.y - b.y, e.x - b.x), q = k * 1.8 / (e.d.boss ? 5 : 1); e.vx += Math.cos(a) * q; e.vy += Math.sin(a) * q; } }
        const p = this.p, d = Math.hypot(p.x - b.x, p.y - b.y) - 1; if (d < b.r && b.dmg) { const k = 1 - Math.max(0, d) / (b.r + 1); if (!(p.bInv > this.t)) { p.bInv = this.t + 9; this.hurtP(Math.min(34, b.dmg * .5 * (.35 + .65 * k)), 'blast', b.own, b.why); } const a = Math.atan2(p.y - b.y, p.x - b.x); p.vx += Math.cos(a) * k * 1.6; p.vy += Math.sin(a) * k * 1.6; }
      } else if (v.k === 'zap') this.emit('zap', { x: v.i % W, y: v.i / W | 0, n: v.n }); else if (v.k === 'brk') this.emit('brk', { x: v.i % W, y: v.i / W | 0, m: v.m }); else if (v.k === 'rx') this.emit('rx', { x: v.i % W, y: v.i / W | 0, r: v.r });
    }
    this.ents = this.ents.filter(e => !e.dead);
  }
  fire(t) {
    const p = this.p, m = this.m, q = WK[this.weapon]; p.cd = q.cd; const n = (q.n || 1) + m.multi, a0 = Math.atan2(t.y - p.y, t.x - p.x), sp = Math.max(q.spread || 0, m.multi ? .22 * (n - 1) : 0); p.face = Math.cos(a0) < 0 ? -1 : 1;
    for (let k = 0; k < n; k++) {
      const a = a0 + (n > 1 ? (k / (n - 1) - .5) * sp : 0) + (this.rnd() - .5) * (n > 1 || q.mat ? .1 : .03) + ((q.n || 1) === 1 && q.spread ? (this.rnd() - .5) * q.spread : 0);
      const ms = []; if (q.mat) ms.push([ID[q.mat], q.amt]); if (q.rnd) ms.push([ID[this.pick(BOTK)], 1]); if (m.shot.length && this.rnd() < Math.min(1, q.cd / 14)) m.shot.forEach(x => ms.push([x, 1]));
      this.shoot({ x: p.x, y: p.y - .5, vx: Math.cos(a) * q.spd, vy: Math.sin(a) * q.spd, own: 1, dmg: q.dmg * m.dmg * (1 + this.room * .045) * (m.rage > 1 && p.hp < p.max / 2 ? m.rage : 1), ms, heat: (q.heat || 0) + (m.shotheat && q.cd > 9 ? m.shotheat : m.shotheat * .3), zap: q.zap || this.rnd() < m.shotzap * Math.min(1, q.cd / 14), boom: q.boom || (this.rnd() < m.shotboom * Math.min(1, q.cd / 14) ? 2.8 : 0), pierce: (q.pierce || 0) + m.pierce, bounce: (q.bounce || 0) + m.bounce, homing: q.homing, holy: q.holy, chain: q.chain, push: q.push, life: q.life || 40, col: q.col });
    }
    this.emit('shot', { w: q.key });
  }
  impact(s, e) {
    const w = this.w, i = (s.y | 0) * W + (s.x | 0), own = s.own;
    if (s.ms) for (const [id, amt] of s.ms) { if (M[id].ph === 's') { if (this.rnd() < .3) w.put(i, id, 1, own); } else if (M[id].ph === 'g' || amt > 2) w.disk(s.x, s.y, amt > 2 && M[id].ph !== 'g' ? 1.6 : .6, id, 2, own); else w.put(i, id, amt, own); if (e) this.coat(e, id, own); }
    if (s.heat) { w.T[i] += s.heat; if (own) w.O[i] = 1; if (e && s.heat > 0 && e.coat && M[e.coat].flam > 0) { e.st.burn = 70; e.burnOwn = own; e.coat = 0; } if (e && s.heat < 0 && !e.imm.has('cold')) { e.chill = (e.chill || 0) + 1.2; if (e.chill > 4 && !e.d.boss) { e.st.frozen = 45; e.chill = 0; this.disc(CID.freeze, e.x, e.y); } } }
    if (s.zap) { w.zap(i, own); if (e) this.hurtE(e, 2, 'shock', own); } if (s.boom) w.boom(s.x, s.y, s.boom, 10 + s.boom * 3, own, '炮彈');
    if (s.chain && e) { let c = e, hit = [e]; for (let k = 0; k < s.chain; k++) { let n = null, bd = 12; for (const o of this.ents) if (!hit.includes(o) && !o.dead) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; n = o; } } if (!n) break; this.emit('bolt', { x: c.x, y: c.y, a: n.x, b: n.y }); this.hurtE(n, s.dmg * .7, 'shock', 1); hit.push(n); c = n; } }
  }
  moveShots() {
    const S = this.w.S, p = this.p;
    for (const s of this.shots) {
      if (s.homing && this.tgt) { const a = Math.atan2(this.tgt.y - s.y, this.tgt.x - s.x), v = Math.hypot(s.vx, s.vy); s.vx += Math.cos(a) * .16; s.vy += Math.sin(a) * .16; const n = Math.hypot(s.vx, s.vy); s.vx *= v / n; s.vy *= v / n; }
      const n = Math.ceil(Math.hypot(s.vx, s.vy));
      for (let k = 0; k < n && s.life > 0; k++) {
        const nx = s.x + s.vx / n, ny = s.y + s.vy / n, i = (ny | 0) * W + (nx | 0), c = S[i];
        if (c) { if (s.own && c !== 1) this.w.hurtS(i, s.dmg * 1.2, 1); if (s.bounce > 0) { s.bounce--; if (S[(s.y | 0) * W + (nx | 0)]) s.vx *= -1; if (S[(ny | 0) * W + (s.x | 0)]) s.vy *= -1; break; } this.impact(s, null); s.life = 0; if (s.heat > 0) this.w.T[i] += s.heat; break; }
        s.x = nx; s.y = ny;
        if (s.own) { for (const e of this.ents) if (!e.dead && e.spawnT <= 0 && Math.hypot(e.x - s.x, e.y - s.y) < e.r + s.r && !(s.hit && s.hit.includes(e))) { this.hurtE(e, s.dmg * (s.holy && e.d.undead ? 2 : 1), 'hit', 1); const v = Math.hypot(s.vx, s.vy), kb = (s.push || .22) / (e.d.boss ? 6 : 1); e.vx += s.vx / v * kb; e.vy += s.vy / v * kb; this.impact(s, e); if (s.pierce-- > 0) (s.hit = s.hit || []).push(e); else s.life = 0; break; } }
        else if (Math.hypot(p.x - s.x, p.y - s.y) < p.r + s.r) { this.hurtP(s.dmg, 'hit', 0, s.why); this.impact(s, null); s.life = 0; }
      }
      if (--s.life === 0) this.impact(s, null);
    }
    this.shots = this.shots.filter(s => s.life > 0);
  }
  eShot(e, a, sp, o) { const s = o || e.d.shot || {}, ms = []; if (s.mat) ms.push([ID[s.mat], s.amt || 1]); if (s.rnd) ms.push([ID[this.pick(BOTK)], 3]); this.shoot({ x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, own: 0, dmg: e.dmg, ms, zap: s.zap, why: e.d.name + '的攻擊', life: 70, r: .9, col: s.mat ? M[ID[s.mat]].col : s.zap ? [250, 230, 90] : s.rnd ? [230, 90, 230] : [235, 225, 210] }); }
  ai(e) {
    if (e.spawnT > 0) { e.spawnT--; return; }
    const p = this.p, w = this.w, d = e.d, st = e.st; for (const k in st) if (st[k] > 0 && k !== 'burn') st[k]--; if (e.hurtT) e.hurtT--;
    if (e.pend && this.t % 6 === 0) { if (e.pend >= 1) this.emit('num', { x: e.x, y: e.y - e.r, v: Math.round(e.pend), c: e.pt }); e.pend = 0; }
    if ((this.t + (e.ph * 9 | 0)) % 8 === 0) { this.envHit(e); if (e.dead) return; }
    // 走不到玩家身邊的怪物，過幾秒會自己鑽出來，避免房間卡住
    if ((!d.fly && this.flow[(e.y | 0) * W + (e.x | 0)] > 900) || (this.t > 1200 && this.ents.length < 4 && !d.boss && Math.hypot(p.x - e.x, p.y - e.y) > 28)) { if (++e.lost > 200 || e.lost === undefined) { e.lost = e.lost || 0; } if (!(e.lost >= 0)) e.lost = 0; if (e.lost > 200) for (let c = 0; c < 60; c++) { const x = 5 + this.int(54), y = 6 + this.int(74), q = Math.hypot(x - p.x, y - p.y); if (q > 12 && q < 30 && this.flow[y * W + x] < 900) { e.x = x; e.y = y; e.lost = 0; this.emit('morph', { x, y }); break; } } } else e.lost = 0;
    const dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy) || 1; let ax = 0, ay = 0, sp = e.spd; if (st.stun > 0 || st.frozen || st.sleep) { this.move(e, 0, 0, sp); return; }
    const dirTo = () => { if (d.fly || this.los(e.x, e.y, p.x, p.y) && this.free(e.x + dx / dist * 3, e.y + dy / dist * 3, 1)) { ax = dx / dist; ay = dy / dist; return; } const i = (e.y | 0) * W + (e.x | 0); let b = this.flow[i], bx = 0, by = 0; for (let yy = -1; yy < 2; yy++) for (let xx = -1; xx < 2; xx++) { const f = this.flow[i + yy * W + xx]; if (f < b) { b = f; bx = xx; by = yy; } } if (!bx && !by) { bx = dx / dist; by = dy / dist; if (this.t % 10 === 0) w.hurtS(((e.y + by * 3) | 0) * W + (e.x + bx * 3 | 0), 12, 0); } const n = Math.hypot(bx, by) || 1; ax = bx / n; ay = by / n; };
    e.cd--;
    if (st.blind || st.laugh) { ax = Math.cos(this.t * .07 + e.ph * 3); ay = Math.sin(this.t * .09 + e.ph * 5); }
    else if (st.fear) { ax = -dx / dist; ay = -dy / dist; }
    else switch (d.ai) {
      case 'chase': dirTo(); break;
      case 'hop': e.act = (e.act + 1) % 34; if (e.act < 14) { dirTo(); sp *= 1.9; } e.hop = e.act < 14 ? Math.sin(e.act / 14 * 3.14) : 0; break;
      case 'fly': dirTo(); ax += Math.cos(this.t * .12 + e.ph) * .9; ay += Math.sin(this.t * .1 + e.ph) * .9; break;
      case 'shoot': dirTo(); if (dist < 17) { ax *= -.8; ay *= -.8; } else if (dist < 25) { const q = ax; ax = -ay * .6; ay = q * .6; } if (e.cd <= 0 && dist < 38 && this.los(e.x, e.y, p.x, p.y)) { e.cd = 70 + this.int(30); this.eShot(e, Math.atan2(dy, dx) + (this.rnd() - .5) * .16, .62); } break;
      case 'turret': if (e.cd <= 0 && dist < 44) { e.cd = 80; const b = Math.atan2(dy, dx); for (let k = -1; k < 2; k++) this.eShot(e, b + k * .3, .5); } break;
      case 'charge': if (e.act > 0) { e.act--; if (e.act > 22) { sp = 0; } else { ax = e.cx; ay = e.cy; sp *= 4.2; e.boulder = 1; if (e.hitWall) { e.act = 0; st.stun = 24; } } if (!e.act) { e.boulder = 0; e.cd = 60; } } else { dirTo(); if (e.cd <= 0 && dist < 26 && this.los(e.x, e.y, p.x, p.y)) { e.act = 40; e.cx = dx / dist; e.cy = dy / dist; } } e.hitWall = 0; break;
      case 'bomb': if (e.act > 0) { sp = 0; if (--e.act === 0) { e.boomed = 1; if (d.gasbomb) { w.disk(e.x, e.y, 6, ID[d.gasbomb], 0, 0); } else w.boom(e.x, e.y, e.boom, e.dmg * 2, 0, d.name + '自爆'); this.die(e, 'blast', 0); return; } } else { dirTo(); if (dist < 6) e.act = 26; } break;
      case 'lay': dirTo(); if (dist < 30) { const q = ax; ax = -ax * .5 - ay; ay = -ay * .5 + q; } break;
      case 'summon': dirTo(); if (e.cd <= 0) { e.cd = 170; if (this.ents.length < 14) for (let k = 0; k < 2; k++) this.spawn(d.summon, e.x + (this.rnd() - .5) * 6, e.y + (this.rnd() - .5) * 6, 1); } break;
      case 'blink': dirTo(); sp *= .7; if (e.cd <= 0) { e.cd = 95; for (let c = 0; c < 20; c++) { const a = this.rnd() * 6.3, x = p.x + Math.cos(a) * 14, y = p.y + Math.sin(a) * 14; if (x > 4 && y > 5 && x < W - 5 && y < H - 5 && !w.S[(y | 0) * W + (x | 0)]) { e.x = x; e.y = y; this.emit('morph', { x, y }); break; } } this.eShot(e, Math.atan2(p.y - e.y, p.x - e.x), .55, d.shot || {}); } break;
      case 'boss': this.bossAi(e, dirTo, dist, dx, dy); if (e.dead) return; ax = e.ax === undefined ? ax : e.ax; ay = e.ay === undefined ? ay : e.ay; if (e.mode !== 'dash') { dirTo(); if (e.mode) { ax *= .2; ay *= .2; } } else { ax = e.act > 26 ? 0 : e.cx; ay = e.act > 26 ? 0 : e.cy; sp *= 4; } break;
    }
    // 擠開彼此
    for (const o of this.ents) if (o !== e) { const qx = e.x - o.x, qy = e.y - o.y, q = Math.abs(qx) + Math.abs(qy); if (q < e.r + o.r && q > .01) { ax += qx / q * .35; ay += qy / q * .35; } }
    this.move(e, ax, ay, sp); if (Math.abs(ax) > .15) e.face = ax < 0 ? -1 : 1;
    if (e.trail && this.t % (d.boss ? 5 : 7) === 0) { const g = M[e.trail].ph === 'g'; if (g) { if (this.t % 21 === 0) w.disk(e.x, e.y, 1.5, e.trail, 0, 0); } else w.disk(e.x, e.y + e.r * .4, e.r * .5, e.trail, 1, 0); } if (d.trailRare && this.rnd() < .006) w.disk(e.x, e.y, 1.5, ID[d.trailRare], 1, 0);
    if (e.zap && this.t % 45 === 0) w.zap((e.y | 0) * W + (e.x | 0), 0);
    if (dist < e.r + p.r + .3 && p.inv <= 0) { this.hurtP(e.dmg, 'hit', 0, d.name); p.vx += dx / dist * .8; p.vy += dy / dist * .8; if (this.m.thorn) this.hurtE(e, this.m.thorn, 'hit', 1); }
  }
  bossAi(e, dirTo, dist, dx, dy) {
    const d = e.d, rage = e.hp < e.max * .45, p = this.p, w = this.w;
    if (!e.mode) { if (e.cd <= 0) { e.k = ((e.k === undefined ? -1 : e.k) + 1) % d.acts.length; e.mode = d.acts[e.k]; e.act = e.mode === 'dash' ? 52 : 44; if (e.mode === 'dash') { e.cx = dx / dist; e.cy = dy / dist; } this.emit('boss', { m: e.mode }); } return; }
    e.act--;
    if (e.mode === 'ring' && (e.act === 24 || (rage && e.act === 8))) { const n = rage ? 16 : 12, o = this.rnd() * 6; for (let k = 0; k < n; k++) this.eShot(e, o + k / n * 6.283, .5, { rnd: d.key === 'b4' ? 1 : 0 }); }
    if (e.mode === 'summon' && e.act === 20 && this.ents.length < 9) for (let k = 0; k < (rage ? 3 : 2); k++) this.spawn(d.summon, e.x + (this.rnd() - .5) * 12, e.y + 5, 1);
    if (e.mode === 'cloud' && e.act === 20) for (let k = 0; k < (rage ? 4 : 3); k++) w.disk(p.x + (this.rnd() - .5) * 26, p.y + (this.rnd() - .5) * 22, 5, ID[d.cloud], 0, 0);
    if (e.mode === 'lob' && e.act % (rage ? 9 : 14) === 0) { const m = d.lob ? this.pick(d.lob) : this.pick(BOTK); this.fl.push({ x0: e.x, y0: e.y, x: p.x + (this.rnd() - .5) * 12, y: p.y + (this.rnd() - .5) * 12, t: 0, T: 26, f: { v: 'bottle', m: [m] }, R: 3.2, n: 1, own: 0 }); }
    if (e.mode === 'dash') { e.boulder = 1; if (e.act === 26) { e.cx = dx / dist; e.cy = dy / dist; } }
    if (e.act <= 0) { e.mode = 0; e.boulder = 0; e.cd = rage ? 34 : 58; }
  }
  // ---- 獎勵 ----
  rar() { const r = this.rnd() + this.m.luck * .1 + this.room * .008 + (this.kind === 'elite' ? .16 : 0) + (this.kind === 'boss' ? .3 : 0); return r > .9 ? 3 : r > .55 ? 2 : 1; }
  genFlask() { const r = this.rar(), c = BOTK.filter(k => BOT[k] === r); const v = this.rnd() < .45 ? 'bottle' : this.pick(Object.keys(VES)); const m = [this.pick(c)]; if (this.rnd() < .12 + this.room * .012) { const q = this.pick(BOTK); if (q !== m[0]) m.push(q); } return { t: 'flask', rar: Math.min(3, r + m.length - 1), f: { v, m, cd: 0 } }; }
  genRelic() { for (let c = 0; c < 40; c++) { const r = this.rar(), q = this.pick(RELICS); if (q.rar === r && !this.relics.includes(q.key)) return { t: 'relic', rar: r, key: q.key }; } return { t: 'gold', rar: 1, n: 30 }; }
  genWeapon() { let q; do q = this.pick(WEAPONS); while (q.key === this.weapon || q.key === 'stick'); return { t: 'weapon', rar: 2, key: q.key }; }
  rewards() { const a = [this.genFlask()]; a.push(this.genRelic()); a.push(this.rnd() < .22 ? this.genWeapon() : this.rnd() < .5 ? this.genFlask() : this.genRelic()); if (this.kind === 'boss' || this.kind === 'elite') a[0] = this.genRelic(); if (a[1].t === 'relic' && a[2].key === a[1].key) a[2] = this.genFlask(); if (a[0].key && a[0].key === a[1].key) a[0] = this.genFlask(); return a; }
  // slot：放哪格；mix：混進去
  take(o, slot, mix) {
    if (o.t === 'relic') { this.relics.push(o.key); this.calc(); } else if (o.t === 'weapon') this.weapon = o.key; else if (o.t === 'gold') this.gold += o.n;
    else if (o.t === 'flask') { if (mix) { const f = this.flasks[slot]; for (const k of o.f.m) if (f.m.length < 3 && !f.m.includes(k)) f.m.push(k); } else if (slot === undefined && this.flasks.length < 4) this.flasks.push(o.f); else this.flasks[slot || 0] = o.f; }
  }
  doors() {
    const n = this.room + 1; if (n % PER === PER - 1) return ['boss']; const a = ['fight', this.rnd() < .5 && n > 1 ? 'elite' : 'fight'], sp = this.pick(['spring', 'shop', 'lab', 'spring', 'shop']); a[0] = n > 0 && this.rnd() < .75 ? sp : 'elite'; if (a[0] === a[1]) a[1] = 'fight'; if (!a.includes('fight') && !a.includes('elite')) a[1] = 'fight'; return a;
  }
  save() { return { v: 1, hero: this.hero.key, hp: this.p.hp, relics: this.relics, weapon: this.weapon, flasks: this.flasks.map(f => ({ v: f.v, m: f.m })), room: this.room, gold: this.gold, kills: this.kills, stat: this.stat, revived: this.revived, kind: this.kind }; }
  load(s) { this.relics = s.relics.filter(k => RK[k]); this.weapon = WK[s.weapon] ? s.weapon : 'stick'; this.flasks = s.flasks.map(f => ({ v: f.v, m: f.m.filter(k => ID[k]), cd: 0 })); this.room = s.room; this.gold = s.gold; this.kills = s.kills; this.stat = s.stat; this.revived = s.revived; this.calc(); this.p.hp = Math.min(this.p.max, s.hp); }
}
function w_(w, x, y, r, id) { w.disk(x, y, r, id, 2, 1); }
const pub = { Game, RK, WK, PER, LAST, TAG };
if (nodeEnv) module.exports = pub; else root.GAME = pub;
})(typeof window !== 'undefined' ? window : globalThis);
