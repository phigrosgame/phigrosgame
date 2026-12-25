// Drawing tool: shapes with colour + surface direction, baked into lit pixel art. Nothing is loaded from outside.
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
const str = (rows, pal, glow = '') => { const w = Math.max(...rows.map(r => r.length)), h = rows.length, px = new Uint32Array(w * h), em = new Uint8Array(w * h); rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.' || c === ' ') return; const q = rgb(pal[c] || '#ff00ff'); px[y * w + x] = pack(q[0], q[1], q[2]); if (glow.includes(c)) em[y * w + x] = 220; })); return { w, h, px, em }; };
const flip = s => { const o = { w: s.w, h: s.h, px: new Uint32Array(s.px.length), em: new Uint8Array(s.px.length) }; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { o.px[y * s.w + x] = s.px[y * s.w + s.w - 1 - x]; o.em[y * s.w + x] = s.em[y * s.w + s.w - 1 - x]; } return o; };
// words in the pixel font, cut to hard pixels
const words = new Map(); let tc;
const text = (t, col = '#ffffff', edge = '#160e12', size = 11) => { const k = t + col + edge + size; let r = words.get(k); if (r) return r; if (words.size > 400) words.clear(); tc = tc || document.createElement('canvas').getContext('2d', { willReadFrequently: true }); const f = size + 'px "Cubic 11"'; tc.font = f; const w = Math.ceil(tc.measureText(t).width) + 2, h = size + 4; tc.canvas.width = w; tc.canvas.height = h; tc.font = f; tc.textBaseline = 'top'; tc.fillStyle = '#fff'; tc.fillText(t, 1, 2); const d = tc.getImageData(0, 0, w, h).data, px = new Uint32Array(w * h), em = new Uint8Array(w * h), a = rgb(col), b = edge ? rgb(edge) : null, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 110; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { px[y * w + x] = pack(a[0], a[1], a[2]); em[y * w + x] = 150; } else if (b && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) px[y * w + x] = pack(b[0], b[1], b[2]); r = { w, h, px, em }; words.set(k, r); return r; };
root.Art = { Spr, pack, rgb, mix, hex, str, flip, text, BAY };
})(typeof window !== 'undefined' ? window : globalThis);
