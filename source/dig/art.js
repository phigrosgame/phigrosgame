// 挖到底 — every picture in the game is drawn by this file. Nothing is loaded from outside.
// A Spr collects shapes with colour + surface direction, then bake() lights it into pixel art.
(function (root) {
'use strict';
const hex = h => typeof h === 'number' ? h : parseInt(h.slice(1), 16);
const rgb = h => { h = hex(h); return [h >> 16 & 255, h >> 8 & 255, h & 255]; };
const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return a.map((v, i) => v + (b[i] - v) * t); };
const pack = (r, g, b, a = 255) => (a << 24 | b << 16 | g << 8 | r) >>> 0; // little endian RGBA
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.47);
const ramps = new Map();
function ramp(c) { // five tones: cool shadows, warm lights
  let r = ramps.get(c); if (r) return r;
  r = [mix(c, 0x160c26, 0.62), mix(c, 0x2a1440, 0.33), rgb(c), mix(c, 0xfff0c0, 0.3), mix(c, 0xfffbe6, 0.62)];
  ramps.set(c, r); return r;
}
class Spr {
  constructor(w, h) { this.w = w; this.h = h; const n = w * h; this.c = new Int32Array(n).fill(-1); this.nx = new Float32Array(n); this.ny = new Float32Array(n); this.g = new Uint8Array(n); this.gl = 0; this.fl = 0; }
  put(x, y, c, nx = 0, ny = 0) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; if (c === null) { this.c[i] = -1; return; } if (this.only && this.c[i] < 0) return; this.c[i] = hex(c); this.nx[i] = nx; this.ny[i] = ny; this.g[i] = this.gl; }
  glow(v = 1) { this.gl = v; return this; }
  in(v = true) { this.only = v; return this; } // paint only on top of what is already there
  ell(cx, cy, rx, ry, c, b = 0.95, rot = 0) {
    const R = Math.ceil(Math.max(rx, ry)) + 1, co = Math.cos(rot), si = Math.sin(rot);
    for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = (dx * co + dy * si) / rx, v = (-dx * si + dy * co) / ry;
      if (u * u + v * v <= 1) this.put(x, y, c, (u * co - v * si) * b, (u * si + v * co) * b);
    } return this;
  }
  ring(cx, cy, r, w, c, b = 0.9) { // torus
    for (let y = Math.floor(cy - r - w); y <= cy + r + w; y++) for (let x = Math.floor(cx - r - w); x <= cx + r + w; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy) || 1, k = (d - r) / w; if (Math.abs(k) <= 1) this.put(x, y, c, dx / d * k * b, dy / d * k * b);
    } return this;
  }
  box(x, y, w, h, c, bev = 1.5, rad = 0) {
    for (let j = Math.round(y); j < Math.round(y + h); j++) for (let i = Math.round(x); i < Math.round(x + w); i++) {
      const l = i - x, r = x + w - 1 - i, t = j - y, b = y + h - 1 - j;
      if (rad) { const ex = Math.max(rad - l - 0.5, rad - r - 0.5, 0), ey = Math.max(rad - t - 0.5, rad - b - 0.5, 0); if (ex * ex + ey * ey > rad * rad) continue; }
      let nx = 0, ny = 0; if (bev) { if (l < bev) nx = -0.8; else if (r < bev) nx = 0.8; if (t < bev) ny = -0.8; else if (b < bev) ny = 0.8; }
      this.put(i, j, c, nx, ny);
    } return this;
  }
  poly(p, c, bev = 2, b = 0.8) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const n = p.length;
    for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    let area = 0; for (let i = 0; i < n; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % n]; area += ax * by - bx * ay; } const s = area > 0 ? 1 : -1;
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5; let inside = false, best = 1e9, nx = 0, ny = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const [ax, ay] = p[j], [bx, by] = p[i];
        if ((ay > py) !== (by > py) && px < (bx - ax) * (py - ay) / (by - ay) + ax) inside = !inside;
        const ex = bx - ax, ey = by - ay, L = ex * ex + ey * ey || 1, t = Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey) / L)), d = Math.hypot(px - ax - ex * t, py - ay - ey * t);
        if (d < best) { best = d; const q = Math.sqrt(L); nx = ey / q * s; ny = -ex / q * s; }
      }
      if (inside) { const k = Math.max(0, 1 - best / bev) * b; this.put(x, y, c, nx * k, ny * k); }
    } return this;
  }
  cap(ax, ay, bx, by, ra, rb, c, b = 0.95) { // tapered limb
    const R = Math.max(ra, rb) + 1, ex = bx - ax, ey = by - ay, L = ex * ex + ey * ey || 1;
    for (let y = Math.floor(Math.min(ay, by) - R); y <= Math.max(ay, by) + R; y++) for (let x = Math.floor(Math.min(ax, bx) - R); x <= Math.max(ax, bx) + R; x++) {
      const px = x + 0.5, py = y + 0.5, t = Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey) / L)), dx = px - ax - ex * t, dy = py - ay - ey * t, d = Math.hypot(dx, dy), r = ra + (rb - ra) * t;
      if (d <= r) this.put(x, y, c, dx / r * b, dy / r * b);
    } return this;
  }
  path(p, r, c, b) { for (let i = 1; i < p.length; i++) this.cap(p[i - 1][0], p[i - 1][1], p[i][0], p[i][1], p[i - 1][2] ?? r, p[i][2] ?? r, c, b); return this; }
  px(l, c) { for (let i = 0; i < l.length; i += 2) this.put(l[i], l[i + 1], c, this.fl, 0); return this; }
  txt(x, y, rows, c) { rows.forEach((r, j) => [...r].forEach((q, i) => { if (q !== '.' && q !== ' ') this.put(x + i, y + j, c); })); return this; }
  bake(line = true) {
    const { w, h, c } = this, n = w * h, out = new Uint32Array(n), em = new Uint8Array(n), mask = new Uint8Array(n); let total = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (c[i] >= 0) {
        const r = ramp(c[i]); let t = 2.05 - this.nx[i] * 1.25 - this.ny[i] * 1.75 + BAY[(y & 3) * 4 + (x & 3)] * 0.75;
        if (this.g[i]) t = Math.max(t, 2.2);
        const q = r[Math.max(0, Math.min(4, Math.round(t)))]; out[i] = pack(q[0], q[1], q[2]); em[i] = this.g[i] ? 200 : 0; mask[i] = 1; total++;
      } else if (line) {
        let k = -1; if (x > 0 && c[i - 1] >= 0) k = c[i - 1]; else if (x < w - 1 && c[i + 1] >= 0) k = c[i + 1]; else if (y > 0 && c[i - w] >= 0) k = c[i - w]; else if (y < h - 1 && c[i + w] >= 0) k = c[i + w];
        if (k >= 0) { const q = mix(k, 0x100818, 0.8); out[i] = pack(q[0], q[1], q[2]); mask[i] = 1; total++; }
      }
    }
    return { w, h, px: out, em, mask, total };
  }
}
// ---------------------------------------------------------------- small folk, drawn by hand
const PC = { h: '#f2b632', H: '#c9862a', l: '#fffbe0', s: '#f0b890', S: '#c98a68', e: '#2a1a28', b: '#c4622d', B: '#8e3f22', c: '#3f6fb0', C: '#2b4c84', t: '#5a4636', k: '#33262a',
  g: '#6fbf4a', G: '#468a36', r: '#d8443c', R: '#98283a', m: '#7a6a78', M: '#54465a', p: '#f0a0a0', P: '#c06a78', w: '#f4efe2', W: '#b8b0a8', x: '#9aa4b4', X: '#5e6880', y: '#ffd84a', o: '#ff8a2a', q: '#1c1622', n: '#8a5a34', a: '#e8e0c8' };
function str(rows, swap) {
  const w = Math.max(...rows.map(r => r.length)), h = rows.length, px = new Uint32Array(w * h), em = new Uint8Array(w * h);
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '.' || ch === ' ') return; const c = rgb((swap && swap[ch]) || PC[ch]); px[y * w + x] = pack(c[0], c[1], c[2]); if (ch === 'l') em[y * w + x] = 255; }));
  return { w, h, px, em };
}
const DW = [
  ['..hhhh..', '.hhhhhl.', '.HhhhhH.', '..sSses.', '.bbssss.', '.bbbbbb.', '.cBbbbc.', '.cCbbcC.', '..cccc..', '..tt.tt.', '..kk.kk.'],
  ['..hhhh..', '.hhhhhl.', '.HhhhhH.', '..sSses.', '.bbssss.', '.bbbbbb.', '.cBbbbc.', '.cCbbcC.', '..cccc..', '...ttt..', '..kkkk..'],
  ['........', '..hhhh..', '.hhhhhl.', '.HhhhhH.', '..sSses.', '.bbssss.', '.bbbbbb.', '.cBbbbc.', '.cCbbcC.', '..tt.tt.', '..kk.kk.']];
const KID = [
  ['..rrrr..', '.rrrrrr.', '.RrrrwwR', '..sSses.', '..ssssS.', '..yyyy..', '.syyyys.', '.syyyys.', '..yyyy..', '..XX.XX.', '..kk.kk.'],
  ['..rrrr..', '.rrrrrr.', '.RrrrwwR', '..sSses.', '..ssssS.', '..yyyy..', '.syyyys.', '..yyyy..', '..yyyy..', '...XXX..', '..kkkk..'],
  ['........', '..rrrr..', '.rrrrrr.', '.RrrrwwR', '..sSses.', '..ssssS.', '..yyyy..', '.syyyys.', '..yyyy..', '..XX.XX.', '..kk.kk.']];
const MOLE = [
  ['...xx.......', '..mlxmmm....', '.mmxxmmmmm..', 'mmmmmmmmemm.', 'mmmmmmmmmmpp', 'MmmmmmmmmMpp', '.MMMMMMMM...', '.pp.p..pp.p.'],
  ['...xx.......', '..mlxmmm....', '.mmxxmmmmm..', 'mmmmmmmmemm.', 'mmmmmmmmmmpp', 'MmmmmmmmmMpp', '.MMMMMMMM...', '..pp.pp..pp.']];
const GOB = [
  ['...rrrr...', '..rrrrrr..', 'gg.gggg.gg', '.gggegeg..', '..ggGggg..', '..gwwwg...', '..nnnn....', '.gnnnng...', '.gnnnng...', '..nn.nn...', '..kk.kk...'],
  ['...rrrr...', '..rrrrrr..', 'gg.gggg.gg', '.gggegeg..', '..ggGggg..', '..gwwwg...', '..nnnn....', '.gnnnng...', '..nnnn....', '...nnn....', '..kkkk....']];
const BOMB = [['....o.', '...n..', '.qqq..', 'qxqqq.', 'qqqqq.', 'qqqqq.', '.qqq..'], ['...y..', '...n..', '.qqq..', 'qxqqq.', 'qqqqq.', 'qqqqq.', '.qqq..']];
function drillSpr(f) {
  const s = new Spr(17, 21); s.box(2, 4, 13, 8, '#e2572f', 1.5, 2); s.box(4, 1, 9, 5, '#8fd4e8', 1, 2); s.in().box(6, 2, 5, 4, '#f0b890', 0).box(5, 1, 7, 2, '#f2b632', 0); s.in(false);
  s.box(1, 11, 15, 3, '#5e6880', 1, 1); s.px([3, 12, 6, 12, 9, 12, 12, 12], '#ffd84a');
  s.poly([[3, 14], [14, 14], [8.5, 21]], '#b8c0cc', 3); s.in(); for (let i = -1; i < 4; i++) s.cap(3, 15 + i * 2.4 + f * 0.8, 14, 13.4 + i * 2.4 + f * 0.8, 0.6, 0.6, '#5e6880', 0); s.in(false);
  s.glow(); s.px([14, 6, 15, 6, 14, 7, 15, 7], '#fff6c0'); return s.bake();
}
function golemSpr(f) {
  const s = new Spr(27, 27), u = f === 1 ? -3 : f === 2 ? 2 : 0;
  s.cap(8, 19, 8, 25, 3, 3.4, '#6b6f7e'); s.cap(18, 19, 18, 25, 3, 3.4, '#6b6f7e');
  s.ell(13.5, 13, 9, 8, '#888c9a'); s.cap(4, 10 + u, 3.6, 18 + u * 1.6, 3, 4, '#7a7e8c'); s.cap(23, 10 + u, 23.4, 18 + u * 1.6, 3, 4, '#7a7e8c');
  s.box(8, 2, 11, 8, '#9a9eac', 1.5, 2); s.in(); s.ell(9, 7.5, 5, 2.4, '#5f9a44', 0.5).ell(20, 3, 4, 2, '#5f9a44', 0.5).ell(14, 19, 4, 2, '#5f9a44', 0.4); s.in(false);
  s.glow(); s.px([10, 6, 11, 6, 15, 6, 16, 6, 10, 7, 11, 7, 15, 7, 16, 7], '#8ff0ff'); s.px([12, 13, 13, 12, 14, 13, 13, 14, 13, 13], '#8ff0ff'); return s.bake();
}
function wormSpr(k) {
  const s = new Spr(17, 17); if (k === 0) {
    s.ell(8.5, 8.5, 7.5, 7, '#d8875a'); s.ell(11, 8.5, 5, 5, '#8e2f3a', 0.5); s.ell(12, 8.5, 3.2, 3.2, '#3a1220', 0);
    s.px([12, 4, 13, 5, 14, 6, 15, 7, 15, 9, 14, 10, 13, 11, 12, 12, 9, 5, 8, 7, 8, 9, 9, 11], '#fff4e0'); s.px([5, 4, 6, 4, 5, 5, 6, 5], '#1c1622'); s.px([5, 4], '#ffffff');
  } else { s.ell(8.5, 8.5, 6.6 - (k === 2 ? 2 : 0), 6 - (k === 2 ? 2 : 0), '#d8875a'); s.in().ell(8.5, 12, 5, 2.4, '#f0c08a', 0.4); s.in(false); } return s.bake();
}
function dragonSpr(f) {
  const s = new Spr(46, 34), wy = [2, 10, 20][f];
  s.poly([[20, 15], [12, wy], [6, wy + 2], [9, 17]], '#b02f3e', 2).poly([[22, 15], [24, wy - 1], [15, wy], [14, 16]], '#d8443c', 2);
  s.path([[4, 20, 0.8], [10, 23, 2], [16, 21, 4.4], [24, 18, 5.4], [31, 14, 3.4], [36, 12, 3]], 3, '#e2572f'); s.ell(38, 11, 4.6, 3.6, '#e2572f').cap(40, 12, 44, 13, 2.4, 1.7, '#e2572f');
  s.in().path([[16, 24, 1.6], [24, 22, 2], [31, 17, 1.4]], 2, '#ffc86a', 0.4); s.in(false); s.cap(35, 8, 31, 4, 1.2, 0.4, '#fff0c8').cap(38, 8, 35, 3, 1.2, 0.4, '#fff0c8');
  s.poly([[2, 21], [0, 16], [6, 19]], '#ffc86a', 1); s.cap(19, 24, 18, 29, 1.6, 1.2, '#b8402f').cap(27, 22, 28, 27, 1.6, 1.2, '#b8402f'); s.glow(); s.px([39, 9, 40, 9], '#fff27a'); return s.bake();
}
// ---------------------------------------------------------------- things buried in the ground
const O = {};
const def = (id, w, h, f) => { O[id] = () => { const s = new Spr(w, h); f(s); return s.bake(); }; };
def('bone', 38, 16, s => { const c = '#f1e6cc'; s.cap(7, 8, 31, 8, 3, 3, c).ell(5, 5, 4, 3.8, c).ell(5, 11, 4, 3.8, c).ell(33, 5, 4, 3.8, c).ell(33, 11, 4, 3.8, c).cap(6, 8, 32, 8, 2.8, 2.8, c); s.px([16, 9, 17, 9, 24, 7], '#c8b490'); });
def('capsule', 28, 34, s => { s.box(3, 6, 22, 26, '#8fa3b8', 2, 4).box(2, 3, 24, 6, '#b8c6d4', 1.5, 2).box(6, 14, 16, 11, '#f4e8c8', 0); s.px([8, 16, 9, 16, 10, 16, 12, 16, 13, 16, 14, 16, 16, 16, 17, 16, 8, 19, 9, 19, 11, 19, 12, 19, 13, 19, 15, 19, 8, 22, 9, 22, 10, 22, 11, 22], '#7a5a44'); s.ell(18, 22, 1.8, 1.8, '#d8443c', 0.3); s.cap(9, 2.5, 19, 2.5, 1.2, 1.2, '#5e6880'); });
def('duck', 82, 70, s => {
  const y = '#ffd02e'; s.ell(36, 48, 33, 20, y).poly([[6, 46], [1, 28], [18, 38]], y, 4).ell(54, 23, 20, 20, y).ell(40, 38, 20, 14, y);
  s.in().ell(30, 47, 16, 9, '#ffbe1a', 0.8, 0.2).ell(26, 45, 12, 6, y, 0.8, 0.25); s.in(false);
  s.ell(73, 27, 8, 4.4, '#ff8a2a').ell(72, 31, 6.5, 3, '#e2692a'); s.ell(60, 18, 4.6, 5.4, '#fffdf4', 0.2).ell(61, 18.6, 3, 3.8, '#241826', 0.2); s.px([61, 16, 62, 16, 61, 17], '#ffffff'); s.in().ell(53, 27, 3.4, 2, '#ff9e5e', 0); s.in(false);
});
def('light', 24, 54, s => { s.box(10, 40, 4, 14, '#5e6880', 1); s.box(3, 2, 18, 40, '#33384a', 2, 4); for (const [y, c, g] of [[9, '#ff4a3c', 1], [22, '#6a5a2a', 0], [35, '#2a5a3a', 0]]) { s.gl = 0; s.box(5, y - 6.5, 14, 3, '#222636', 0, 1); s.gl = g; s.ell(12, y, 4.8, 4.8, c, 0.7); } });
def('vending', 40, 58, s => { s.box(2, 2, 36, 54, '#d8343c', 2, 3).box(5, 6, 22, 34, '#1d2740', 1); const c = ['#e8443c', '#ffb02e', '#5fc46a', '#4aa3e8', '#f4efe2']; s.glow(); for (let r = 0; r < 4; r++) { for (let i = 0; i < 4; i++) s.box(7 + i * 5, 8 + r * 8, 3, 6, c[(i + r * 2) % 5], 1); s.box(6, 14 + r * 8, 20, 1, '#cfe6ff', 0); } s.glow(0); s.box(29, 8, 7, 12, '#f4efe2', 1).box(30, 24, 5, 3, '#1c1622', 0).box(5, 43, 22, 9, '#1c1622', 1); s.glow().px([31, 11, 32, 11, 33, 11, 31, 14, 33, 14], '#2f7d57'); s.glow(0); s.box(5, 56, 6, 2, '#33262a', 0).box(29, 56, 6, 2, '#33262a', 0); });
def('croc', 74, 26, s => { const g = '#5f9a44'; s.path([[3, 15, 0.8], [14, 17, 2.8], [28, 14, 6.4], [44, 14, 6.4], [52, 13, 5]], 5, g); s.cap(52, 12, 70, 14, 4.4, 2.6, g).cap(54, 17, 69, 18, 2.6, 1.8, '#4c8238'); for (let i = 0; i < 9; i++) s.poly([[10 + i * 5, 12 - (i > 1 ? 3 : 0)], [13 + i * 5, 6 - (i > 1 ? 1 : -3)], [16 + i * 5, 12 - (i > 1 ? 3 : 0)]], '#487a34', 1); s.cap(30, 19, 27, 24, 2, 1.8, '#4c8238').cap(46, 18, 49, 23, 2, 1.8, '#4c8238'); s.in().ell(36, 19, 14, 3, '#c8d88a', 0.3); s.in(false); s.ell(54, 8, 3, 3, g); s.px([54, 7, 55, 7], '#ffe45c'); s.px([55, 8], '#1c1622'); for (let i = 0; i < 6; i++) s.px([58 + i * 2, 16], '#fffbe6'); s.px([70, 12, 71, 12], '#2a3a20'); });
def('subway', 146, 54, s => {
  s.box(2, 4, 142, 40, '#c9d2dc', 3, 5).box(2, 28, 142, 7, '#e8622a', 0).box(2, 36, 142, 2, '#8a94a4', 0).box(4, 2, 138, 4, '#8a94a4', 1, 2);
  for (const x of [22, 62, 102]) { s.box(x, 10, 11, 32, '#a8b4c2', 1).box(x + 12, 10, 11, 32, '#a8b4c2', 1); s.glow(); s.box(x + 2, 13, 7, 12, '#ffe9a0', 0).box(x + 14, 13, 7, 12, '#ffe9a0', 0); s.glow(0); }
  s.glow(); for (const x of [48, 88]) s.box(x, 12, 12, 13, '#ffe9a0', 1, 1); s.box(6, 11, 12, 15, '#ffd87a', 1, 2).box(128, 11, 12, 15, '#ffd87a', 1, 2); s.px([4, 32, 5, 32, 4, 33, 5, 33, 140, 32, 141, 32, 140, 33, 141, 33], '#fff6c0'); s.glow(0);
  s.ell(53, 21, 3, 4, '#3a2c3c', 0).ell(54, 16.5, 2, 2, '#3a2c3c', 0).ell(95, 21, 3, 4, '#3a2c3c', 0).ell(94, 16.5, 2, 2, '#3a2c3c', 0);
  s.box(4, 43, 138, 4, '#4a5264', 1); for (const x of [18, 32, 112, 126]) s.ell(x, 48, 5, 5, '#33384a').ell(x, 48, 2, 2, '#8a94a4');
  s.px([66, 5, 70, 5, 71, 5, 75, 5, 76, 5, 77, 5], '#ffe45c');
});
def('ammonite', 40, 40, s => { const c = '#c98f5a'; let p = []; for (let a = 0; a < 15.5; a += 0.22) { const r = 1.2 + a * 0.92; p.push([20 + Math.cos(a) * r, 20 + Math.sin(a) * r, 1 + a * 0.31]); } s.path(p, 2, c); for (let a = 3; a < 15.4; a += 0.42) { const r = 1.2 + a * 0.92, w = 1 + a * 0.3; s.in().cap(20 + Math.cos(a) * (r - w), 20 + Math.sin(a) * (r - w), 20 + Math.cos(a + 0.1) * (r + w), 20 + Math.sin(a + 0.1) * (r + w), 0.5, 0.5, '#8a5636', 0); } s.in(false); });
def('dinoegg', 30, 38, s => { s.ell(15, 21, 13, 16, '#d9e2b8').ell(15, 17, 10.6, 14, '#d9e2b8', 0.8); s.in(); for (const [x, y, r] of [[9, 14, 2.4], [18, 11, 2], [21, 21, 3], [11, 25, 2.8], [18, 31, 2.2], [6, 21, 1.6], [15, 19, 1.4]]) s.ell(x, y, r, r * 0.9, '#7fa86a', 0.3); s.in(false); });
def('amber', 34, 40, s => { s.glow(); s.poly([[8, 4], [22, 2], [31, 12], [32, 28], [22, 38], [9, 36], [2, 24], [3, 11]], '#ffa62a', 9, 1); s.in().ell(12, 11, 4, 5, '#ffe08a', 0.3); s.glow(0); s.cap(17, 17, 18, 25, 1.7, 1.3, '#4a2418').ell(17, 14, 2, 2, '#4a2418', 0.3); s.cap(17, 13, 19, 9, 0.5, 0.4, '#4a2418').cap(16, 18, 9, 23, 0.6, 0.4, '#4a2418').cap(19, 18, 26, 22, 0.6, 0.4, '#4a2418').cap(17, 21, 10, 29, 0.6, 0.4, '#4a2418').cap(19, 21, 25, 29, 0.6, 0.4, '#4a2418').ell(12, 18, 4.4, 1.7, '#ffd27a', 0, -0.5).ell(23, 18, 4.4, 1.7, '#ffd27a', 0, 0.5); s.in(false); });
def('trex', 158, 92, s => {
  const b = '#efe3c4', d = '#cdb98e';
  // tail, spine
  const sp = []; for (let i = 0; i <= 26; i++) { const t = i / 26, x = 4 + t * 104, y = 34 + Math.sin(t * 3.0) * -12 + (t < 0.35 ? (0.35 - t) * 58 : 0); sp.push([x, y]); }
  sp.forEach(([x, y], i) => { const r = 1.4 + Math.min(i, 18) * 0.14; s.ell(x, y, r + 0.8, r + 0.5, b); if (i > 2) s.cap(x, y - r, x - 1, y - r - 2 - Math.min(5, i * 0.35), 0.9, 0.5, d); });
  // ribs
  for (let i = 0; i < 9; i++) { const x = 66 + i * 4.6, y = 25 + (i > 5 ? (i - 5) * 0.9 : 0), L = 22 - Math.abs(i - 4) * 2; s.path([[x, y], [x - 4, y + L * 0.5], [x + 1, y + L]], 1.1, i % 2 ? b : d); }
  // hip and legs
  s.ell(58, 32, 9, 7, b).ell(57, 33, 3.4, 2.6, null, 0); s.cap(56, 36, 66, 56, 3.4, 2.6, b).cap(66, 56, 54, 72, 2.6, 2, b).cap(54, 72, 62, 86, 2, 1.6, b).cap(62, 87, 74, 89, 1.9, 1, b).cap(62, 87, 70, 85, 1.4, 0.8, d); s.cap(62, 36, 78, 52, 3, 2.2, d).cap(78, 52, 72, 70, 2.2, 1.8, d).cap(72, 70, 84, 80, 1.8, 1.4, d).cap(84, 81, 95, 82, 1.6, 0.9, d);
  // tiny arms
  s.cap(100, 36, 106, 45, 1.5, 1.2, b).cap(106, 45, 113, 43, 1.2, 0.9, b).cap(113, 43, 116, 46, 0.7, 0.5, d).cap(113, 43, 117, 42, 0.7, 0.5, d);
  // neck and skull
  s.path([[106, 26, 3], [112, 20, 3], [116, 15, 3.2]], 3, b);
  s.poly([[112, 6], [122, 1], [140, 4], [154, 13], [156, 21], [150, 25], [128, 25], [116, 24], [110, 16]], b, 4); s.poly([[114, 27], [128, 28], [151, 28], [152, 32], [144, 37], [124, 37], [113, 33]], b, 3);
  s.ell(122, 11, 4, 4, '#2a1c22', 0).ell(134, 13, 4.4, 3.4, '#2a1c22', 0).ell(148, 14, 2, 1.6, '#2a1c22', 0).ell(118, 20, 2.4, 2.2, '#2a1c22', 0).ell(121, 32, 2.6, 1.4, '#2a1c22', 0);
  for (let i = 0; i < 9; i++) { s.poly([[126 + i * 3.2, 24], [129 + i * 3.2, 24], [127.5 + i * 3.2, 29.4 - (i % 2) * 1.4]], '#fffaf0', 1); if (i < 7) s.poly([[128 + i * 3.2, 29], [131 + i * 3.2, 29], [129.5 + i * 3.2, 25.4 + (i % 2)]], '#fffaf0', 1); }
});
def('crystalball', 34, 40, s => { s.poly([[7, 32], [27, 32], [31, 39], [3, 39]], '#8a5a34', 2).box(9, 29, 16, 4, '#e0a83a', 1.5, 1); s.glow(); s.ell(17, 16, 14, 14, '#7ab8f0'); s.in().ell(20, 20, 8, 5, '#c89af0', 0.2, 0.5).ell(14, 14, 4, 6, '#a8e8ff', 0.2, 0.5); s.px([10, 8, 11, 7, 12, 7, 9, 9, 24, 24, 13, 20, 21, 12], '#ffffff'); s.in(false).glow(0); });
def('shoe', 44, 32, s => { s.glow(); const c = '#a8e4ff'; s.poly([[3, 4], [10, 2], [19, 13], [30, 19], [41, 23], [42, 28], [28, 28], [17, 24], [8, 14], [7, 30], [4, 30]], c, 4); s.in().cap(6, 5, 18, 18, 1, 1, '#ffffff', 0).cap(26, 21, 38, 26, 0.7, 0.7, '#ffffff', 0); s.in(false).ell(30, 18, 2.6, 2.6, '#ff9ad0').ell(26.6, 16.4, 2, 1.6, '#ff9ad0').ell(33.6, 18.6, 2, 1.6, '#ff9ad0'); s.glow(0); });
def('skull', 40, 46, s => { s.glow(); const c = '#c49af0'; s.ell(20, 18, 17, 16, c).box(10, 26, 20, 14, c, 2, 3).box(12, 38, 16, 6, c, 1.5, 2); s.glow(0); s.ell(13, 21, 4.6, 5, '#2a1248', 0.2).ell(27, 21, 4.6, 5, '#2a1248', 0.2).poly([[20, 26], [23, 32], [17, 32]], '#2a1248', 1); for (let i = 0; i < 5; i++) s.box(12 + i * 3.4, 35, 1, 6, '#5a348a', 0); s.glow(); s.px([12, 20, 13, 20, 26, 20, 27, 20], '#8ff0ff'); s.in().poly([[8, 10], [16, 4], [18, 12], [11, 17]], '#e8d0ff', 3).poly([[24, 5], [31, 11], [27, 15]], '#dcbcff', 2); s.in(false); });
def('whale', 152, 72, s => {
  s.glow(); const c = '#58c8e8'; s.path([[14, 26, 3], [30, 34, 8], [52, 36, 17], [84, 36, 24], [112, 36, 24], [130, 38, 16]], 10, c); s.poly([[18, 28], [2, 10], [10, 6], [22, 20]], '#3fa8d8', 3).poly([[16, 28], [1, 34], [6, 42], [22, 34]], '#3fa8d8', 3);
  s.poly([[92, 52], [78, 70], [94, 68], [108, 54]], '#3fa8d8', 3); s.in().path([[60, 52, 3], [90, 57, 7], [120, 54, 8], [140, 46, 4]], 4, '#c8f4ff', 0.4); for (let i = 0; i < 7; i++) s.cap(84 + i * 7, 46 + (i > 4 ? -i + 4 : 0), 80 + i * 7, 60, 0.5, 0.5, '#7fc8e0', 0);
  for (const [a, b, d, e] of [[60, 24, 70, 20], [80, 20, 94, 16], [100, 18, 112, 22], [44, 30, 52, 26], [70, 34, 84, 30]]) s.cap(a, b, d, e, 0.7, 0.7, '#ffffff', 0); s.in(false); s.glow(0); s.ell(128, 36, 2.6, 2.6, '#10283a', 0.2); s.px([128, 35], '#ffffff'); s.glow(); s.in().cap(124, 46, 142, 42, 0.6, 0.6, '#2f88b0', 0); s.in(false);
  for (const [x, y, h] of [[70, 8, 10], [77, 6, 13], [84, 7, 9]]) s.poly([[x - 2.5, y + h], [x, y - 5], [x + 2.5, y + h]], '#b8f4ff', 2);
});
def('mask', 46, 58, s => { const g = '#f0b428'; s.poly([[4, 8], [23, 1], [42, 8], [44, 34], [36, 42], [10, 42], [2, 34]], g, 4); s.in(); for (let i = 0; i < 9; i++) s.box(2, 6 + i * 4, 9, 2, '#2f6fb0', 0).box(35, 6 + i * 4, 9, 2, '#2f6fb0', 0); s.in(false); s.ell(23, 24, 13, 18, '#ffce4a'); s.box(18, 40, 10, 15, '#f0b428', 2, 3); s.in(); for (let i = 0; i < 4; i++) s.box(18, 43 + i * 3, 10, 1, '#2f6fb0', 0); s.in(false); s.ell(17, 21, 3.6, 2, '#fffaf0', 0).ell(29, 21, 3.6, 2, '#fffaf0', 0).ell(17.4, 21, 1.6, 1.8, '#1c1622', 0).ell(29.4, 21, 1.6, 1.8, '#1c1622', 0); s.cap(12, 18, 21, 17, 0.8, 0.8, '#1c1622', 0).cap(25, 17, 34, 18, 0.8, 0.8, '#1c1622', 0).cap(23, 22, 23, 29, 1, 1.6, '#e0a020', 0.8).cap(19, 34, 27, 34, 1, 1, '#c8641e', 0.3); s.ell(23, 5, 2.4, 3, '#d8343c'); });
def('remote', 20, 52, s => { s.box(3, 2, 14, 48, '#b89a66', 2, 3); s.ell(10, 8, 2.6, 2.6, '#c8443c'); for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) s.box(5 + i * 4, 15 + r * 5, 3, 3, '#7a6242', 0.6); s.ell(10, 40, 5, 5, '#7a6242').ell(10, 40, 2, 2, '#e0c890'); s.px([7, 47, 9, 47, 10, 47, 12, 47], '#5a4630'); s.cap(3, 24, 7, 28, 0.4, 0.4, '#7a6242', 0).cap(7, 28, 6, 33, 0.4, 0.4, '#7a6242', 0); });
def('moai', 42, 70, s => { const c = '#8d8a80'; s.poly([[8, 4], [32, 3], [36, 22], [36, 46], [31, 60], [36, 69], [5, 69], [9, 58], [5, 44], [5, 20]], c, 6); s.box(5, 19, 31, 6, '#a5a196', 2, 2); s.poly([[17, 24], [24, 24], [28, 44], [13, 44]], '#a09c90', 3); s.ell(12, 29, 4, 3.4, '#4a4640', 0.2).ell(29, 29, 4, 3.4, '#4a4640', 0.2); s.cap(12, 51, 29, 51, 1.8, 1.8, '#a5a196', 0.9).cap(13, 54, 28, 54, 0.8, 0.8, '#5a564e', 0); s.box(1, 24, 5, 20, '#7d7a70', 1.5, 2).box(36, 24, 4, 20, '#7d7a70', 1.5, 2); s.in().ell(10, 6, 6, 3, '#5f9a44', 0.3).ell(30, 66, 6, 3, '#5f9a44', 0.3); s.in(false); });
def('sphinx', 142, 80, s => {
  const c = '#e2b25a', d = '#c4903e'; s.box(2, 70, 138, 9, '#b8843a', 2, 1); s.ell(34, 52, 30, 20, c).box(30, 36, 62, 34, c, 4, 6); s.cap(92, 64, 132, 65, 6, 5.6, c).cap(88, 58, 122, 58, 5, 4.6, d); s.cap(14, 62, 46, 66, 7, 5, d); s.path([[8, 56, 3], [3, 44, 3], [10, 36, 2.6]], 3, c);
  s.poly([[64, 14], [74, 8], [104, 8], [112, 16], [118, 50], [104, 56], [74, 56], [60, 50]], '#3f7fc0', 3); s.in(); for (let i = 0; i < 9; i++) s.cap(60, 15 + i * 5, 118, 15 + i * 5, 0.9, 0.9, '#f4c84a', 0); s.in(false);
  s.ell(89, 32, 20, 18, c).poly([[70, 24], [72, 3], [85, 15]], c, 3).poly([[94, 15], [107, 3], [108, 24]], c, 3).poly([[74, 17], [75, 9], [81, 15]], '#f0a0a0', 1).poly([[98, 15], [104, 9], [105, 17]], '#f0a0a0', 1);
  s.ell(81, 30, 4.4, 4, '#fffaf0', 0.2).ell(98, 30, 4.4, 4, '#fffaf0', 0.2).ell(82, 30, 1.5, 3.6, '#1c1622', 0).ell(97, 30, 1.5, 3.6, '#1c1622', 0); s.poly([[87, 36], [92, 36], [89.5, 39]], '#d8707a', 1); s.cap(89.5, 39, 85, 42, 0.6, 0.6, '#7a4a20', 0).cap(89.5, 39, 94, 42, 0.6, 0.6, '#7a4a20', 0); for (const k of [-1, 1]) s.cap(89.5 + k * 10, 37, 89.5 + k * 22, 34, 0.4, 0.4, '#fffaf0', 0).cap(89.5 + k * 10, 40, 89.5 + k * 22, 41, 0.4, 0.4, '#fffaf0', 0);
  s.in(); for (let i = 0; i < 5; i++) s.cap(34 + i * 11, 38, 32 + i * 11, 69, 0.4, 0.4, d, 0); for (const x of [128, 132, 136]) s.cap(x, 62, x, 69, 0.5, 0.5, '#8a5a24', 0); s.in(false);
});
def('anchor', 46, 54, s => { const c = '#8a96a8'; s.ring(23, 7, 4.4, 1.9, c).cap(23, 12, 23, 46, 2.6, 2.8, c).cap(12, 17, 34, 17, 2.4, 2.4, c); s.path([[5, 32, 2], [9, 42, 3], [23, 48, 3.4], [37, 42, 3], [41, 32, 2]], 3, c).poly([[1, 35], [6, 25], [12, 35]], c, 2).poly([[34, 35], [40, 25], [45, 35]], c, 2); s.in().ell(16, 44, 5, 2, '#b8623a', 0.2).ell(25, 28, 2, 4, '#b8623a', 0.2).ell(38, 40, 3, 3, '#5f9a88', 0.2); s.in(false); });
def('bottle', 48, 22, s => { s.box(3, 3, 32, 16, '#8fd8c0', 3, 6).box(33, 7, 9, 8, '#8fd8c0', 2, 1).box(40, 7.5, 6, 7, '#b8844a', 1.5, 1); s.box(9, 7, 19, 8, '#f8ecc8', 2, 1).ell(28, 11, 2, 4, '#dcc894', 0.3); s.px([12, 9, 13, 9, 14, 9, 16, 9, 17, 9, 12, 12, 13, 12, 15, 12, 16, 12, 17, 12, 18, 12], '#8a4a34'); s.in().cap(8, 5, 28, 5, 0.6, 0.6, '#ffffff', 0); s.in(false); });
def('helmet', 48, 50, s => { const c = '#d99a3c'; s.box(6, 36, 36, 12, c, 2, 4).ell(24, 22, 20, 20, c); s.ell(24, 22, 13, 13, '#8a5a24', 0.6).ell(24, 22, 11, 11, '#23506a', 0.3); s.ell(24, 25, 6, 5.4, '#e8688a').cap(19, 28, 16, 32, 1.4, 1, '#e8688a').cap(24, 29, 24, 33, 1.4, 1, '#e8688a').cap(29, 28, 32, 32, 1.4, 1, '#e8688a').ell(22, 24, 1.4, 1.6, '#fffaf0', 0).ell(27, 24, 1.4, 1.6, '#fffaf0', 0); s.px([22, 24, 27, 24], '#1c1622'); s.in().cap(17, 14, 14, 20, 0.7, 0.7, '#cfeef8', 0); s.in(false); s.ell(4, 22, 3.4, 5, '#b87a2c').ell(44, 22, 3.4, 5, '#b87a2c'); for (const x of [10, 19, 29, 38]) s.ell(x, 42, 1.6, 1.6, '#ffdc8a'); });
def('ship', 154, 96, s => {
  const w = '#8a5a38', d = '#6b4229'; s.cap(58, 56, 52, 4, 1.8, 1.3, d).cap(98, 56, 104, 14, 1.8, 1.3, d); s.poly([[54, 8], [84, 16], [80, 44], [57, 40]], '#e0d6bc', 3).poly([[103, 18], [128, 26], [122, 46], [100, 44]], '#cfc4a8', 3); s.ell(70, 28, 5, 6, null, 0).ell(114, 38, 4, 4, null, 0); s.in().ell(66, 20, 4.4, 4, '#5a4a4a', 0).cap(60, 26, 72, 32, 0.8, 0.8, '#5a4a4a', 0).cap(72, 26, 60, 32, 0.8, 0.8, '#5a4a4a', 0); s.in(false);
  s.poly([[4, 40], [18, 52], [134, 52], [150, 36], [144, 66], [126, 88], [34, 90], [12, 72]], w, 5); s.in(); for (let i = 0; i < 6; i++) s.path([[4, 56 + i * 6], [40, 60 + i * 6], [110, 60 + i * 6], [150, 54 + i * 6]], 0.5, d, 0); for (const [x, y] of [[36, 66], [56, 67], [76, 68], [96, 67], [116, 66]]) s.box(x, y, 8, 7, '#e0a83a', 1.5).box(x + 1.5, y + 1.5, 5, 4, '#1c1622', 0); s.in(false);
  s.ell(82, 82, 9, 6, null, 0); s.box(2, 34, 18, 12, w, 2, 2).box(5, 37, 5, 5, '#ffd87a', 0).box(12, 37, 5, 5, '#ffd87a', 0); s.poly([[146, 40], [153, 28], [152, 44]], '#e0a83a', 2); s.in().ell(30, 86, 14, 5, '#3f8a7a', 0.3).ell(118, 82, 12, 5, '#3f8a7a', 0.3).ell(12, 60, 5, 7, '#3f8a7a', 0.3); s.in(false); s.cap(52, 4, 44, 6, 0.6, 0.4, d); s.poly([[51, 2], [38, 4], [42, 7], [38, 11], [52, 9]], '#c8343c', 1);
});
def('pizza', 50, 50, s => { s.ell(25, 25, 23, 23, '#d0893c').ell(25, 25, 19.5, 19.5, '#ffc84a', 0.25); s.in(); for (const [x, y] of [[15, 15], [33, 14], [24, 25], [12, 29], [36, 29], [23, 38]]) s.ell(x, y, 4, 4, '#d8443c', 0.6).ell(x - 1, y - 1, 1, 1, '#ff8a7a', 0); for (const [x, y] of [[23, 13], [19, 22], [31, 22], [29, 34], [17, 35], [38, 21]]) s.ell(x, y, 1.6, 1.2, '#4f8a3a', 0.3); for (const a of [0.5, 1.55, 2.6, 3.65, 4.7, 5.75]) s.cap(25, 25, 25 + Math.cos(a) * 24, 25 + Math.sin(a) * 24, 0.45, 0.45, '#b8742c', 0); s.in(false); });
def('dragonegg', 38, 46, s => { s.glow(); s.ell(19, 26, 16, 18, '#c8343c').ell(19, 21, 13, 17, '#c8343c', 0.85); s.glow(0); s.in(); for (let r = 0; r < 8; r++) for (let i = 0; i < 6; i++) s.poly([[2 + i * 7 + (r % 2) * 3.5, 6 + r * 5], [9 + i * 7 + (r % 2) * 3.5, 6 + r * 5], [5.5 + i * 7 + (r % 2) * 3.5, 12 + r * 5]], r % 2 ? '#a02634' : '#8a1f30', 2, 0.6); s.glow(); s.path([[17, 4], [21, 11], [17, 17], [23, 24], [20, 30]], 0.8, '#ffd84a', 0); s.in(false).glow(0); });
def('trident', 28, 66, s => { const c = '#d8343c'; s.cap(14, 20, 14, 63, 1.7, 1.7, '#5a2430').cap(5, 18, 23, 18, 1.8, 1.8, c).cap(14, 5, 14, 20, 1.7, 2, c).cap(4, 7, 5, 18, 1.4, 1.9, c).cap(24, 7, 23, 18, 1.4, 1.9, c); for (const x of [4, 14, 24]) s.poly([[x - 3.4, 8 - (x === 14 ? 2 : 0)], [x, 0], [x + 3.4, 8 - (x === 14 ? 2 : 0)]], '#ff7a5a', 2); for (let i = 0; i < 5; i++) s.box(12, 32 + i * 3, 4, 1, '#e0a83a', 0); s.poly([[11, 60], [17, 60], [14, 65]], c, 1); });
def('dragon', 158, 78, s => {
  const c = '#4f9a6a', d = '#357a58', y = '#e8d08a'; s.path([[150, 66, 1], [132, 70, 3], [108, 68, 7], [96, 60, 10]], 5, c); s.ell(78, 50, 34, 24, c).ell(44, 58, 16, 13, c); s.poly([[70, 34], [92, 2], [104, 10], [122, 8], [118, 26], [132, 34], [106, 50], [84, 52]], d, 4); s.in().cap(76, 38, 93, 5, 0.9, 0.9, '#245a44', 0).cap(80, 42, 121, 10, 0.8, 0.8, '#245a44', 0).cap(84, 46, 130, 34, 0.8, 0.8, '#245a44', 0); s.in(false);
  s.path([[52, 52, 8], [36, 60, 7], [26, 64, 6]], 7, c); s.ell(20, 62, 11, 9, c).cap(16, 66, 4, 68, 6, 4, c); s.cap(26, 54, 38, 46, 2, 0.6, y).cap(21, 53, 30, 43, 2, 0.6, y); s.cap(12, 61, 18, 63, 0.8, 0.8, '#1c3a2c', 0).cap(18, 63, 21, 61, 0.8, 0.8, '#1c3a2c', 0); s.px([3, 65, 4, 65], '#1c3a2c'); s.cap(3, 70, 14, 72, 0.6, 0.6, '#1c3a2c', 0);
  s.in().ell(74, 68, 26, 8, y, 0.4).ell(18, 71, 10, 3, y, 0.3); for (let i = 0; i < 8; i++) s.cap(52 + i * 6, 62, 50 + i * 6, 74, 0.5, 0.5, '#c4a45e', 0); s.in(false);
  for (let i = 0; i < 7; i++) s.poly([[44 + i * 5, 38 - i * 1.6 + (i < 2 ? 8 - i * 4 : 0)], [49 + i * 5, 28 - i * 1.8 + (i < 2 ? 8 - i * 4 : 0)], [52 + i * 5, 37 - i * 1.6 + (i < 2 ? 6 - i * 4 : 0)]], y, 2); s.cap(56, 70, 46, 75, 5, 3.4, d).cap(96, 70, 88, 75, 6, 3.4, d); for (const x of [41, 45, 83, 87]) s.poly([[x, 73], [x - 4, 77], [x + 2, 77]], '#fff4d8', 1); s.poly([[150, 60], [157, 66], [149, 73]], y, 2);
});
def('gear', 56, 56, s => { const c = '#c4893a'; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, x = 28 + Math.cos(a) * 22, y = 28 + Math.sin(a) * 22, u = Math.cos(a), v = Math.sin(a); s.poly([[x - v * 5 - u * 4, y + u * 5 - v * 4], [x + v * 5 - u * 4, y - u * 5 - v * 4], [x + v * 3.4 + u * 5, y - u * 3.4 + v * 5], [x - v * 3.4 + u * 5, y + u * 3.4 + v * 5]], c, 2); } s.ell(28, 28, 21, 21, c, 0.5).ell(28, 28, 15, 15, '#9a6628', 0.4); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.3; s.ell(28 + Math.cos(a) * 10.4, 28 + Math.sin(a) * 10.4, 3.4, 3.4, '#33241c', 0); } s.ell(28, 28, 5.6, 5.6, '#e0b05a').ell(28, 28, 2.4, 2.4, '#33241c', 0); });
def('warranty', 40, 50, s => { s.poly([[3, 4], [34, 2], [38, 47], [5, 48]], '#fbf3dc', 1.5); s.box(9, 7, 21, 5, '#3f7fc0', 0); s.px([11, 9, 12, 9, 14, 9, 15, 9, 16, 9, 18, 9, 20, 9, 21, 9, 23, 9, 24, 9, 26, 9, 27, 9], '#fffaf0'); for (let r = 0; r < 5; r++) s.box(9, 17 + r * 4, 21 - (r * 5) % 9, 1, '#a8987a', 0); s.ell(17, 42, 0, 0, '#000'); s.ring(27, 38, 6, 1.4, '#d8343c', 0.2).cap(23, 40, 31, 36, 0.8, 0.8, '#d8343c', 0); s.ell(13, 41, 4.4, 4.4, '#58b0e0', 0.6); s.in().ell(12, 40, 2, 1.6, '#5fc46a', 0).ell(15, 43, 1.6, 1.2, '#5fc46a', 0); s.in(false); });
def('hamster', 58, 60, s => { s.cap(12, 58, 28, 30, 1.8, 1.8, '#5e6880').cap(46, 58, 30, 30, 1.8, 1.8, '#5e6880').box(6, 56, 46, 3, '#5e6880', 1, 1); s.ell(29, 28, 25, 25, '#2a3148', 0.2); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; s.cap(29 + Math.cos(a) * 21, 28 + Math.sin(a) * 21, 29 + Math.cos(a) * 25, 28 + Math.sin(a) * 25, 0.9, 0.9, '#8a96b0', 0.4); } s.ring(29, 28, 25, 2.2, '#c8d0dc'); s.ell(28, 38, 12, 9.4, '#f0a850').ell(38, 32, 8.4, 7.4, '#f0a850').ell(35, 25.4, 2.8, 2.8, '#d8843c').ell(42, 26, 2.4, 2.4, '#d8843c'); s.in().ell(27, 43, 8, 4, '#fff0d8', 0.4).ell(42, 35, 4.4, 3.4, '#fff0d8', 0.4); s.in(false); s.ell(40, 30.6, 1.3, 1.6, '#1c1622', 0); s.px([40, 30], '#ffffff'); s.ell(46, 33, 1, 0.9, '#e0606a', 0); s.cap(22, 46, 17, 50, 1.4, 1.2, '#f0b8a0').cap(35, 46, 40, 50, 1.4, 1.2, '#f0b8a0'); s.cap(26, 28, 30, 30, 0.7, 0.7, '#d8343c', 0).cap(30, 30, 44, 25, 0.8, 0.8, '#d8343c', 0); });
def('switch', 112, 90, s => { s.box(4, 26, 104, 60, '#5e6880', 3, 4).box(9, 31, 94, 50, '#7a869c', 2, 2); for (const [x, y] of [[10, 32], [100, 32], [10, 78], [100, 78]]) s.ell(x + 1, y + 1, 2.4, 2.4, '#c8d0dc'); s.box(44, 38, 24, 36, '#2a3044', 2, 3).box(53, 42, 6, 28, '#12141e', 0); s.cap(56, 56, 56, 12, 3.4, 3, '#c8d0dc').ell(56, 9, 9, 8, '#e8343c'); s.box(12, 40, 27, 30, '#ffd02e', 1.5, 2).poly([[25.5, 43], [36, 62], [15, 62]], '#1c1622', 0).poly([[25.5, 47], [33, 60.4], [18, 60.4]], '#ffd02e', 0).box(25, 50, 2, 6, '#1c1622', 0).box(25, 57, 2, 2, '#1c1622', 0); s.glow(); s.box(74, 38, 26, 12, '#12241c', 1).txt(77, 41, ['.xx..x..x', 'x..x.xx.x', 'x..x.x.xx', 'x..x.x..x', '.xx..x..x'], '#6fff8a'); for (let i = 0; i < 4; i++) s.ell(78 + i * 6.4, 57, 1.9, 1.9, ['#6fff8a', '#6fff8a', '#ffd84a', '#ff5a4e'][i], 0.3); for (let i = 0; i < 6; i++) s.box(76 + i * 4, 72 - [4, 7, 5, 8, 6, 3][i], 2, [4, 7, 5, 8, 6, 3][i], '#58d0ff', 0); s.glow(0); });
def('suitcase', 50, 48, s => { s.path([[17, 10], [17, 3], [33, 3], [33, 10]], 1.6, '#4a5264'); s.box(3, 9, 44, 36, '#7ac44a', 3, 5); s.box(3, 25, 44, 2, '#4f8a34', 0); s.box(9, 9, 3, 36, '#4f8a34', 0).box(38, 9, 3, 36, '#4f8a34', 0); s.box(22, 23, 6, 6, '#e0c050', 1.5, 1); s.ell(18, 17, 4, 4, '#ffd87a', 0.4).ring(18, 17, 5, 0.8, '#ff9a5a', 0); s.ell(31, 17, 4, 4.4, '#b8e0a8', 0.4).ell(29.6, 16.6, 1, 1.6, '#1c1622', 0).ell(32.6, 16.6, 1, 1.6, '#1c1622', 0); s.box(14, 32, 9, 7, '#fffaf0', 0).ell(18.5, 35.5, 2.2, 2.2, '#e8443c', 0); s.poly([[31, 31], [36, 39], [27, 39]], '#ff8ac0', 1); s.ell(10, 46, 2, 2, '#33262a').ell(40, 46, 2, 2, '#33262a'); });
def('mushroom', 44, 48, s => { s.glow(); s.path([[22, 24, 7], [22, 38, 8], [22, 42, 8]], 7, '#fff0dc'); s.ell(22, 18, 20, 16, '#ff6aa8'); s.in(false); for (let y = 25; y < 36; y++) for (let x = 0; x < 44; x++) if (y > 25 && (x < 14 || x > 30)) s.put(x, y, null); s.in(); for (const [x, y, r] of [[13, 11, 3.6], [27, 8, 3], [34, 17, 2.8], [8, 20, 2.4], [21, 18, 2.6]]) s.ell(x, y, r, r, '#fff0f8', 0.3); s.in(false).glow(0); s.ell(18, 31, 1.4, 2, '#3a1a30', 0).ell(26, 31, 1.4, 2, '#3a1a30', 0).cap(19, 36, 22, 38, 0.8, 0.8, '#3a1a30', 0).cap(22, 38, 25, 36, 0.8, 0.8, '#3a1a30', 0).ell(14.6, 35, 1.6, 1, '#ff9ab8', 0).ell(29.4, 35, 1.6, 1, '#ff9ab8', 0); });
def('moon', 52, 58, s => { s.glow(); s.ell(30, 29, 27, 27, '#ffe9a0', 0.75); s.ell(43, 25, 23, 24, null); s.glow(0); s.in(); for (const [x, y, r] of [[13, 22, 3], [10, 34, 2.4], [18, 44, 3.2], [15, 13, 1.8], [30, 53, 2]]) s.ell(x, y, r, r, '#d8b45a', -0.6); s.in(false); s.ell(11, 28, 0, 0, '#000'); s.in().cap(14, 28, 18, 28, 0.7, 0.7, '#7a5a20', 0).cap(15, 37, 19, 35, 0.7, 0.7, '#7a5a20', 0); s.in(false); });
def('ufo', 150, 70, s => { s.glow(); s.ell(75, 22, 28, 20, '#8ff0d8', 0.8); s.glow(0); s.in().ell(75, 26, 9, 10, '#7ac44a').ell(71, 24, 2.4, 3.6, '#1c1622', 0, 0.4).ell(79, 24, 2.4, 3.6, '#1c1622', 0, -0.4).cap(73, 31, 77, 31, 0.6, 0.6, '#2a5a20', 0); s.cap(58, 12, 62, 8, 1, 1, '#ffffff', 0); s.in(false); s.ell(75, 40, 72, 14, '#b8c0d0').ell(75, 36, 60, 8, '#dce2ec', 0.6).ell(75, 48, 40, 9, '#8a94a8', 0.8).ell(75, 54, 18, 6, '#5e6880'); s.glow(); for (let i = 0; i < 9; i++) { const a = -1.35 + i * 0.3375, x = 75 + Math.sin(a) * 64; s.ell(x, 41 + Math.cos(a) * 6, 3.2, 2.6, ['#ff6a5a', '#ffd84a', '#6fff8a'][i % 3], 0.4); } s.ell(75, 57, 12, 3, '#fff6a0', 0.2); s.glow(0); s.poly([[112, 30], [124, 26], [128, 38], [116, 42]], '#fffaf0', 0.8); s.px([115, 32, 117, 31, 119, 31, 121, 30, 117, 35, 119, 34, 121, 34, 118, 38, 120, 37, 122, 37], '#d8343c'); });
def('apple', 42, 48, s => { s.ell(15, 29, 13, 16, '#d8343c').ell(27, 29, 13, 16, '#d8343c').ell(21, 31, 12, 15, '#d8343c', 0.7); s.ell(21, 14, 4, 2.4, '#8a1f30', 0.2); s.cap(21, 14, 23, 4, 1.4, 1.1, '#6b4229'); s.poly([[24, 9], [33, 2], [38, 7], [30, 12]], '#6fbf4a', 2); s.in().ell(11, 23, 2.6, 5, '#ff9a8a', 0.2, 0.3); s.in(false); s.ell(34, 30, 6, 7, null, 0); s.ell(31, 25, 3, 3, null, 0).ell(31, 36, 3, 3, null, 0); s.ell(29, 30, 2.4, 7, '#fff4d8', 0); });
def('earbud', 34, 44, s => { const c = '#f6f6f8'; s.cap(20, 14, 20, 38, 4.4, 4, c).ell(15, 13, 12, 10.6, c).ell(8, 15, 5, 6, '#d0d4dc', 0.7).ell(6.4, 15, 2.6, 3.6, '#4a5264', 0.2); s.px([20, 40, 21, 40, 20, 41, 21, 41], '#8a94a4'); s.box(23, 18, 1, 6, '#8a94a4', 0); s.glow(); s.px([20, 30, 21, 30], '#6fff8a'); s.glow(0); });
def('egg', 128, 140, s => {
  s.glow(); s.ell(64, 78, 58, 60, '#ffe2a8').ell(64, 64, 48, 60, '#ffe2a8', 0.9); s.in(); const R = [[30, 50, 13, 9], [80, 34, 16, 9], [96, 74, 12, 15], [44, 92, 18, 11], [72, 62, 9, 6], [82, 116, 15, 8], [26, 80, 7, 9], [54, 24, 8, 5]]; for (const [x, y, a, b] of R) s.ell(x, y, a, b, '#6fbf6a', 0.35, 0.3).ell(x + a * 0.6, y + b * 0.5, a * 0.6, b * 0.6, '#6fbf6a', 0.3); s.ell(38, 38, 9, 14, '#fff8e4', 0.2, 0.5); s.in(false).glow(0);
});
// ---------------------------------------------------------------- the yard on top
def('house', 58, 56, s => { s.box(6, 24, 46, 30, '#f0dcb0', 2).poly([[1, 26], [29, 3], [57, 26]], '#c8503c', 4).box(40, 5, 7, 14, '#a8604a', 1.5); s.in(); for (let i = 0; i < 5; i++) s.cap(1, 12 + i * 4, 57, 12 + i * 4, 0.4, 0.4, '#a03c30', 0); s.in(false); s.box(24, 36, 11, 18, '#7a4a2c', 1.5, 1); s.px([32, 46], '#ffd84a'); s.glow(); s.box(10, 32, 9, 9, '#ffe08a', 0).box(40, 32, 9, 9, '#ffe08a', 0).ell(29, 17, 3.6, 3.6, '#ffe08a', 0); s.glow(0); s.box(14, 32, 1, 9, '#8a5a34', 0).box(10, 36, 9, 1, '#8a5a34', 0).box(44, 32, 1, 9, '#8a5a34', 0).box(40, 36, 9, 1, '#8a5a34', 0); });
def('tree', 48, 60, s => { s.path([[24, 58, 4.4], [23, 40, 3], [24, 28, 2.4]], 3, '#7a4a2c').cap(23, 38, 34, 28, 1.6, 1, '#7a4a2c'); for (const [x, y, r, c] of [[14, 26, 11, '#3f8a44'], [34, 26, 11, '#3f8a44'], [24, 16, 13, '#5aa84c'], [16, 18, 8, '#5aa84c'], [33, 17, 8, '#6fbf4a'], [24, 29, 9, '#4a9a48']]) s.ell(x, y, r, r * 0.86, c); for (const [x, y] of [[13, 24], [30, 14], [36, 27], [21, 28]]) s.ell(x, y, 1.6, 1.6, '#e8443c', 0.5); });
def('sign', 30, 26, s => { s.box(13, 14, 3, 12, '#7a4a2c', 1).box(1, 1, 28, 14, '#c4893a', 1.5, 1); });
def('museum', 70, 54, s => { s.box(3, 46, 64, 7, '#c8c0ac', 2).box(7, 20, 56, 27, '#efe6cf', 2); for (const x of [10, 22, 41, 53]) s.box(x, 20, 6, 27, '#fffaf0', 1.5); s.poly([[2, 21], [35, 3], [68, 21]], '#e8dcc0', 3).ell(35, 14, 4, 4, '#e0a83a', 0.7); s.box(29, 28, 11, 19, '#7a4a2c', 1.5); });
def('cloud', 46, 18, s => { for (const [x, y, r] of [[10, 12, 6], [20, 9, 8], [31, 10, 7], [38, 13, 5]]) s.ell(x, y, r, r * 0.8, '#ffffff', 0.5); });

const cache = {};
const get = id => cache[id] || (cache[id] = O[id]());
const api = { Spr, O, get, str, DW, KID, MOLE, GOB, BOMB, drillSpr, golemSpr, wormSpr, dragonSpr, pack, rgb, mix, hex, PC };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Art = api;
})(typeof window !== 'undefined' ? window : globalThis);
