/* 反應引擎：每格有固體 S、地面 L（量 A）、氣體 G（濃度 D）、溫度 T、火 F、電 C、主人 O（1＝玩家引發）。不碰畫面，可在 node 裡跑。 */
(function (root) {
'use strict';
const DATA = typeof module !== 'undefined' ? require('./data.js') : root.DATA;
const { M, ID, NM, RR, RXT, CID } = DATA;
const W = 64, H = 88, N = W * H, DIR = [1, -1, W, -W];
const DR8 = [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1];
class World {
  constructor(seed) {
    this.S = new Uint8Array(N); this.SH = new Int16Array(N); this.L = new Uint8Array(N); this.A = new Uint8Array(N);
    this.G = new Uint8Array(N); this.D = new Uint8Array(N); this.T = new Float32Array(N).fill(20); this.T2 = new Float32Array(N).fill(20);
    this.F = new Uint8Array(N); this.C = new Uint8Array(N); this.O = new Uint8Array(N);
    this.t = 0; this.s = (seed || 1) >>> 0; this.ev = []; this.booms = []; this.conv = null; this.boomMul = 1; this.mark = new Int32Array(N); this.mk = 0; this.stk = new Int32Array(N);
    this.solidAt = null; this.boomN = 0;
  }
  rnd() { let t = this.s += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  int(n) { return this.rnd() * n | 0; }
  clear() { for (const a of [this.S, this.SH, this.L, this.A, this.G, this.D, this.F, this.C, this.O]) a.fill(0); this.T.fill(20); this.booms.length = 0; }
  disc(id, i, own) { if (own) this.ev.push({ k: 'disc', id: CID[id], i }); }
  // 把材質放進一格。回傳是否成功
  put(i, id, amt, own, raw) {
    if (!id) return false;
    if (this.conv && !raw && this.conv[id]) id = this.conv[id];
    const m = M[id];
    if (this.S[i] && m.ph !== 's') { return false; }
    if (m.ph === 's') {
      if (this.S[i]) return false;
      if (this.solidAt && !this.solidAt(i, id)) return false;
      this.S[i] = id; this.SH[i] = m.hard; this.L[i] = 0; this.A[i] = 0; this.G[i] = 0; this.F[i] = 0; this.O[i] = own; if (m.temp !== undefined) this.T[i] = m.temp; return true;
    }
    if (m.ph === 'g') {
      if (this.G[i] && this.G[i] !== id) {
        const r = RXT[this.G[i] * NM + id];
        if (r && this.rnd() < .5) { this.react(r, i, 2, this.G[i], i, -1, own); return true; }
        if (this.D[i] > (amt || 120)) return false;
      }
      this.D[i] = Math.min(255, (this.G[i] === id ? this.D[i] : 0) + (amt || 120)); this.G[i] = id; this.O[i] = own || this.O[i];
      if (m.temp !== undefined) this.T[i] = Math.min(this.T[i], m.temp); return true;
    }
    const l = this.L[i];
    if (l && l !== id) {
      const r = RXT[l * NM + id];
      if (r && RR[r - 1].p > 0) { this.react(r, i, 1, l, i, -1, own || this.O[i]); if (this.L[i] || this.S[i]) return true; }
      if (this.L[i]) this.special(i, l, id, own);
    }
    this.L[i] = id; this.A[i] = Math.min(9, (l === id ? this.A[i] : 0) + (amt || 1)); this.O[i] = own || 0; this.F[i] = 0;
    if (m.temp !== undefined) this.T[i] = m.temp;
    if (m.flam === -999) this.F[i] = m.burn;
    return true;
  }
  disk(x, y, r, id, amt, own) {
    const g = M[id].ph === 'g', s = M[id].ph === 's'; const R = Math.ceil(r);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const d = Math.hypot(dx, dy); if (d > r + .3) continue;
      const cx = x + dx | 0, cy = y + dy | 0; if (cx < 1 || cy < 1 || cx >= W - 1 || cy >= H - 1) continue;
      if (s && this.rnd() < .25) continue;
      this.put(cy * W + cx, id, g ? 170 : amt || 3, own);
    }
  }
  // 套用一條反應。la/lb 圖層：0 固體 1 地面 2 氣體 -1 尚未放下的來料
  react(ri, i, la, idA, j, lb, own) {
    const r = RR[ri - 1]; let ta = r.ta, tb = r.tb;
    if (idA !== r.a) { ta = r.tb; tb = r.ta; }
    this.setl(i, la, ta, own); if (lb >= 0) this.setl(j, lb, tb, own); else if (tb > 0) this.put(i, tb, M[tb].ph === 'g' ? 120 : 1, own);
    if (r.g) for (let k = 0; k < 3; k++) { const q = i + DIR[this.int(4)]; this.put(q, r.g, 130, own); }
    if (r.put) this.put(i, r.put, 1, own);
    if (r.h) { this.T[i] += r.h; this.T[j] += r.h; }
    if (r.boom) { if (this.rnd() < .35 || this.t - (this.lastRB || 0) > 20) { this.lastRB = this.t; this.boom(i % W, i / W | 0, r.boom, 14 + r.boom * 4, own, r.name); } }
    if (r.zap) this.zap(i, own);
    this.disc('r' + r.a + '_' + r.b, i, own);
    this.ev.push({ k: 'rx', i, r: ri - 1, own });
  }
  setl(i, layer, v, own) {
    if (v === -1) return;
    if (layer === 0) { this.S[i] = 0; this.F[i] = 0; } else if (layer === 1) { if (v && M[v].ph !== 's' && M[v].ph !== 'g') { this.L[i] = v; this.O[i] = own; this.F[i] = 0; if (M[v].temp !== undefined) this.T[i] = M[v].temp; if (M[v].flam === -999) this.F[i] = M[v].burn; return; } this.L[i] = 0; this.A[i] = 0; this.F[i] = 0; } else { this.G[i] = 0; this.D[i] = 0; }
    if (v) this.put(i, v, M[v].ph === 'g' ? 130 : 2, own, 1);
  }
  // 沒有專屬反應時的通用規則
  special(i, a, b, own) {
    const x = M[a], y = M[b];
    if (x.anti || y.anti) { this.disc('annih', i, own); this.L[i] = 0; this.A[i] = 0; this.boom(i % W, i / W | 0, 5, 30, own, '反物質湮滅'); }
    else if (x.eat || y.eat) { this.disc('eat', i, own); }
  }
  ignite(i, m, own) {
    this.F[i] = Math.min(255, m.burn * (.7 + this.rnd() * .6)); if (own) this.O[i] = 1; if (m.flam > -900) this.disc('ign' + m.key, i, this.O[i]);
  }
  // 整團引爆同一種材質
  cluster(i, id, layer) {
    const arr = layer === 0 ? this.S : layer === 1 ? this.L : this.G, own = this.O[i], st = this.stk; let n = 0, sp = 0, sx = 0, sy = 0; const mk = ++this.mk;
    st[sp++] = i; this.mark[i] = mk;
    while (sp && n < 150) {
      const c = st[--sp]; n++; sx += c % W; sy += c / W | 0; arr[c] = 0; if (layer === 1) this.A[c] = 0; if (layer === 2) this.D[c] = 0; this.T[c] += 160;
      for (const d of DR8) { const q = c + d; if (q > 0 && q < N && this.mark[q] !== mk && arr[q] === id) { this.mark[q] = mk; st[sp++] = q; } }
    }
    const m = M[id], r = Math.min(13, 2 + Math.sqrt(n) * .62 * m.boom + m.boom);
    this.disc('boom' + m.key, i, own);
    this.boom(sx / n, sy / n, r, 14 + r * 4.2, own, m.name + '爆炸');
  }
  boom(x, y, r, dmg, own, why) { if (this.booms.length < 40) this.booms.push({ x, y, r: Math.min(16, r * (own ? this.boomMul : 1)), dmg, own, why }); }
  doBoom(b) {
    const R = Math.ceil(b.r); this.boomN++;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const d = Math.hypot(dx, dy); if (d > b.r) continue; const cx = b.x + dx | 0, cy = b.y + dy | 0; if (cx < 1 || cy < 1 || cx >= W - 1 || cy >= H - 1) continue;
      const i = cy * W + cx, k = 1 - d / b.r; this.T[i] += 380 * k + 60; if (b.own) this.O[i] = 1;
      if (this.S[i]) this.hurtS(i, 22 + 60 * k, b.own);
      else if (this.L[i]) { const m = M[this.L[i]]; if (m.flam && !m.boom && !this.F[i]) this.ignite(i, m, b.own); else if (!m.flam && k > .5 && this.rnd() < .5) { if (this.A[i] > 1) this.A[i]--; else this.L[i] = 0; } }
      const g = this.G[i]; if (g && !M[g].boom && this.rnd() < k) { this.G[i] = 0; this.D[i] = 0; }
      if (k > .3 && !this.G[i] && !this.S[i] && this.rnd() < .25) { this.G[i] = ID.smoke; this.D[i] = 90; }
    }
    this.ev.push({ k: 'boom', b });
  }
  hurtS(i, d, own) {
    const s = this.S[i]; if (!s) return; const m = M[s]; if (m.hard > 9000) return; if (own) this.O[i] = 1;
    this.SH[i] -= d; if (this.SH[i] <= 0) {
      if (m.boom) { this.T[i] = Math.max(this.T[i], m.flam + 30); this.SH[i] = 5; return; }
      this.S[i] = 0; this.F[i] = 0; if (m.leakI) this.put(i, m.leakI, M[m.leakI].ph === 'g' ? 200 : 3, this.O[i]); else if (s === ID.glass) this.put(i, ID.shard, 1, this.O[i]); else if (s === ID.crystal) this.put(i, ID.star, 1, this.O[i]);
      this.ev.push({ k: 'brk', i, m: s });
    }
  }
  condAt(i) { const s = this.S[i]; if (s) return M[s].cond; const l = this.L[i]; if (l && M[l].cond) return 1; const g = this.G[i]; return g && M[g].cond ? this.rnd() < M[g].cond : 0; }
  zap(i, own) {
    const st = this.stk, mk = ++this.mk; let sp = 0, n = 0; st[sp++] = i; this.mark[i] = mk; const seen = new Set();
    while (sp && n < 420) {
      const c = st[--sp]; n++; this.C[c] = 9; if (own) this.O[c] = 1; this.T[c] += 5;
      const l = this.L[c]; if (l && !seen.has(l) && M[l].cond && !M[l].live) { seen.add(l); if (n > 6) this.disc('zap' + M[l].key, c, own); }
      const s = this.S[c]; if (s && !seen.has(s) && M[s].cond) { seen.add(s); this.disc('zap' + M[s].key, c, own); }
      if (l && M[l].flam > 0 && !this.F[c] && this.rnd() < .12) this.ignite(c, M[l], own);
      const g = this.G[c]; if (g && M[g].flam) this.T[c] = Math.max(this.T[c], M[g].flam + 10);
      for (const d of DR8) { const q = c + d; if (q > 0 && q < N && this.mark[q] !== mk && this.condAt(q)) { this.mark[q] = mk; st[sp++] = q; } }
    }
    this.ev.push({ k: 'zap', i, n, own });
  }
  step() {
    const { S, L, A, G, D, T, T2, F, C, O } = this; this.t++;
    // 溫度擴散
    for (let y = 1; y < H - 1; y++) for (let i = y * W + 1, e = y * W + W - 1; i < e; i++) {
      const c = T[i], v = c + ((T[i - 1] + T[i + 1] + T[i - W] + T[i + W]) * .25 - c) * .34; T2[i] = 20 + (v - 20) * .965;
    }
    this.T.set(T2);
    const t = this.t, rev = t & 1;
    for (let k = W; k < N - W; k++) {
      const i = rev ? N - 1 - k : k, s = S[i], l = L[i], g = G[i];
      if (C[i]) C[i]--;
      if (!s && !l && !g && !F[i]) continue;
      if (s === 1) continue;
      const Ti = T[i];
      if (s) {
        const m = M[s];
        if (m.boom && Ti > m.flam) { this.cluster(i, s, 0); continue; }
        if (F[i]) { T[i] = Math.max(Ti, m.heat); if (this.rnd() < .06) this.smoke(i, m); if (--F[i] === 0) { S[i] = 0; if (m.leakI) this.put(i, m.leakI, M[m.leakI].ph === 'g' ? 200 : 3, O[i]); else if (m.resI && this.rnd() < .6) this.put(i, m.resI, 1, O[i]); } }
        else if (m.flam && Ti > m.flam) this.ignite(i, m, 0);
        else if (m.melt && Ti > m.melt[0] && this.rnd() < .06) { S[i] = 0; this.disc('melt' + m.key, i, O[i]); this.put(i, m.melt[1], 2, O[i]); }
        continue;
      }
      const rn = this.rnd(), d = DIR[rn * 4 | 0], j = i + d;
      // ---- 地面 ----
      if (l) {
        const m = M[l];
        if (m.temp !== undefined) { if (m.hot) T[i] += (m.temp - Ti) * .5; else T[i] += (m.temp - Ti) * .06; }
        if (F[i]) {
          const gg = g && M[g].douse;
          if (gg || (S[j] === 0 && L[j] && (M[L[j]].douse || (M[L[j]].wet && !m.slip)) && this.rnd() < .25)) {
            F[i] = 0; T[i] = 40; if (m.flam === -999) L[i] = 0; this.disc('douse', i, O[i] || O[j]); this.put(i, ID.steam, 90, O[i]); continue;
          }
          if (m.slip && L[j] && M[L[j]].wet && this.rnd() < .12) { L[j] = 0; F[i] = 0; L[i] = 0; this.disc('oilwater', i, O[i] || O[j]); this.boom(i % W, i / W | 0, 3.4, 16, O[i] || O[j], '油鍋潑水'); continue; }
          T[i] = Math.max(T[i], m.heat); if (g && this.G[i] === ID.oxygen) { G[i] = 0; T[i] += 500; this.disc('oxy', i, O[i]); if (this.rnd() < .2) this.boom(i % W, i / W | 0, 3, 12, O[i], '氧氣爆燃'); }
          if (this.rnd() < .03) this.smoke(i, m);
          if (--F[i] === 0) { if (A[i] > 1) { A[i]--; F[i] = m.burn * .6; } else { L[i] = 0; A[i] = 0; if (m.resI) this.put(i, m.resI, 1, O[i]); } }
          else if (this.rnd() < .07 && S[j] === 0 && L[j] && M[L[j]].flam > 0 && !F[j] && !M[L[j]].boom) this.ignite(j, M[L[j]], O[i]);
          if (O[i]) { if (L[j] && M[L[j]].flam) O[j] = 1; if (S[j]) O[j] = 1; if (G[j]) O[j] = 1; }
          continue;
        }
        if (m.flam && Ti > m.flam) { if (m.boom) { this.cluster(i, l, 1); continue; } this.ignite(i, m, 0); continue; }
        if (m.boil && Ti > m.boil[0] && this.rnd() < .22) { T[i] -= 70; this.disc('boil' + m.key, i, O[i]); const own = O[i]; if (A[i] > 1) A[i]--; else L[i] = 0; this.put(i, m.boil[1], 110, own); continue; }
        if (m.frz && Ti < m.frz[0] && this.rnd() < .2) { this.disc('frz' + m.key, i, O[i]); L[i] = m.frz[1]; A[i] = 1; continue; }
        if (m.melt && Ti > m.melt[0] && this.rnd() < .08) { this.disc('melt' + m.key, i, O[i]); L[i] = m.melt[1]; A[i] = 1; continue; }
        if (m.hot && A[i] <= 1 && this.rnd() < .004) { const own = O[i]; L[i] = 0; this.put(i, m.coolI, 1, own); T[i] = 200; continue; }
        if (m.setI && this.rnd() < .006) { const own = O[i]; if (this.solidAt && !this.solidAt(i, m.setI)) continue; L[i] = 0; this.put(i, m.setI, 1, own); continue; }
        if (m.live && this.rnd() < .0035) this.zap(i, O[i]);
        if (m.fade && this.rnd() < m.fade) { L[i] = 0; continue; }
        if (m.ph === 'l' && A[i] <= 1 && this.rnd() < .0012 && !m.hot) { L[i] = 0; continue; }
        // 與隔壁
        const sj = S[j], lj = L[j];
        if (sj && sj !== 1) {
          const r = RXT[l * NM + sj]; if (r && this.rnd() < RR[r - 1].p) { this.react(r, i, 1, l, j, 0, O[i] || O[j]); continue; }
          if (l === ID.acid && !r && this.rnd() < .12) { this.hurtS(j, 14, O[i]); this.disc('dissolve', j, O[i]); if (this.rnd() < .08) { if (A[i] > 1) A[i]--; else L[i] = 0; } continue; }
          if (m.eat && this.rnd() < .05) { S[j] = 0; this.disc('eat', j, O[i]); continue; }
          if (m.anti && this.rnd() < .08) { L[i] = 0; this.disc('annih', i, O[i]); this.boom(i % W, i / W | 0, 6, 34, O[i], '反物質湮滅'); continue; }
        } else if (!sj && lj && lj !== l) {
          const r = RXT[l * NM + lj];
          if (r) { if (this.rnd() < RR[r - 1].p) { this.react(r, i, 1, l, j, 1, O[i] || O[j]); continue; } }
          else if (m.anti) { if (this.rnd() < .3) { L[i] = 0; L[j] = 0; this.disc('annih', i, O[i]); this.boom(i % W, i / W | 0, 6, 34, O[i], '反物質湮滅'); continue; } }
          else if (m.eat && this.rnd() < .06) { L[j] = this.rnd() < .25 ? l : 0; A[j] = 1; this.disc('eat', j, O[i]); }
          else if (m.ph === 'l' && M[lj].ph === 'p' && A[i] > 1 && this.rnd() < .1 && !m.eat) { L[j] = l; A[j] = 1; A[i]--; O[j] = O[i]; }
        } else if (!sj && !lj && m.ph === 'l' && A[i] > 1 && (!m.visc || this.rnd() > m.visc)) {
          const h = A[i] >> 1; L[j] = l; A[j] = h; A[i] -= h; O[j] = O[i];
        } else if (!sj && lj === l && m.ph === 'l' && A[i] > A[j] + 1) { const h = (A[i] - A[j]) >> 1; A[i] -= h; A[j] += h; }
        if (g) {
          const r = RXT[l * NM + g]; if (r && this.rnd() < RR[r - 1].p) { this.react(r, i, 1, l, i, 2, O[i]); continue; }
          if (m.anti && this.rnd() < .02) { L[i] = 0; this.disc('annih', i, O[i]); this.boom(i % W, i / W | 0, 5, 30, O[i], '反物質湮滅'); }
        }
      } else if (F[i]) { F[i]--; T[i] = Math.max(Ti, 320); }
      // ---- 氣體 ----
      const g2 = G[i];
      if (g2 && g2 === g) {
        const m = M[g2];
        if (m.boom && T[i] > m.flam) { this.cluster(i, g2, 2); continue; }
        if (m.temp !== undefined) T[i] += (m.temp - T[i]) * .1;
        if (m.live && this.rnd() < .0022) this.zap(i, O[i]);
        if (this.rnd() < m.decay) { if (D[i] <= 3) { G[i] = 0; D[i] = 0; continue; } D[i] -= 1 + (this.rnd() < .3); }
        const d2 = DIR[this.int(4)], q = i + d2;
        if (S[q]) { if (S[q] !== 1) { const r = RXT[g2 * NM + S[q]]; if (r && this.rnd() < RR[r - 1].p) this.react(r, i, 2, g2, q, 0, O[i]); } continue; }
        if (!G[q]) { if (D[i] > 14) { const h = D[i] >> 1; G[q] = g2; D[q] = h; D[i] -= h; if (O[i] && !L[q]) O[q] = 1; else if (O[i] && m.boom) O[q] = 1; } }
        else if (G[q] === g2) { const v = D[i] + D[q]; D[i] = v >> 1; D[q] = v - D[i]; if (O[i]) O[q] = 1; }
        else { const r = RXT[g2 * NM + G[q]]; if (r) { if (this.rnd() < RR[r - 1].p) this.react(r, i, 2, g2, q, 2, O[i] || O[q]); } else if (this.rnd() < .3) { const a = G[q], b = D[q]; G[q] = g2; D[q] = D[i]; G[i] = a; D[i] = b; } }
      }
    }
    let n = 0; while (this.booms.length && n++ < 4) this.doBoom(this.booms.shift());
  }
  smoke(i, m) { const id = m.smokeI || ID.smoke; const q = i + DIR[this.int(4)]; if (!this.S[q] && !this.G[q]) { this.G[q] = id; this.D[q] = 60; } if (m.puffI) this.put(i, m.puffI, 80, this.O[i]); }
}
const pub = { World, W, H, N };
if (typeof module !== 'undefined') module.exports = pub; else root.ENGINE = pub;
})(typeof window !== 'undefined' ? window : globalThis);
