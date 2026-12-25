// Fine cubes: three to every step of the world, so a person is about forty cubes tall and has a real face.
// Models are built from boxes, balls, rods, painted faces and pixel lettering, then turned into flat faces for the graphics chip.
(function (root) {
'use strict';
const { floor, ceil, round, min, max, abs, hypot, sqrt } = Math;
const cols = new Map();
// a colour is one number: red, green, blue and how it shines
// shine: 1–100 always, 101–199 only at night, 200–215 blinking, 216–247 a window that is lit at dusk, 248–253 dyed per person
const C = (c, e = 0) => { if (typeof c === 'number') return e ? (c & 0xffffff | e << 24) >>> 0 : c; let v = cols.get(c); if (v === undefined) { const h = parseInt(c.slice(1), 16); v = (h >> 16 & 255 | (h >> 8 & 255) << 8 | (h & 255) << 16) || 0x010101; cols.set(c, v); } return e ? (v | e << 24) >>> 0 : v; };
// lighter goes warm, darker goes violet: never just grey
const sh = (c, k) => { c = C(c); const e = c >>> 24; if (e > 247) return ((min(255, (c & 255) * k)) | e << 24) >>> 0; let r = c & 255, g = c >> 8 & 255, b = c >> 16 & 255; if (k < 1) { const t = (1 - k) * 0.9; r += (34 - r) * t; g += (18 - g) * t; b += (52 - b) * t; } else { const t = min(1, (k - 1) * 0.9); r += (255 - r) * t; g += (246 - g) * t; b += (214 - b) * t; } return ((r | 0) | (g | 0) << 8 | (b | 0) << 16 | e << 24) >>> 0; };
const mixc = (a, b, t) => { a = C(a); b = C(b); const f = s => { const p = a >> s & 255, q = b >> s & 255; return (p + (q - p) * t | 0) << s; }; return (f(0) | f(8) | f(16)) >>> 0; };
const dye = (k, s = 1) => ((min(255, s * 200) | 0) | (248 + k) << 24) >>> 0; // 0 skin 1 hair 2 top 3 legs 4 shoes 5 extra
const rnd = (x, y, z) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const key = (x, y, z) => (x + 64) | (y + 64) << 7 | (z + 64) << 14;

class Vx { // x = right, y = up, z = towards the viewer
  constructor() { this.m = new Map(); this.g = 0; this.lk = -1; this.lc = null; }
  glow(e = 0) { this.g = e; return this; }
  cell(k, make) { if (k === this.lk) return this.lc; let c = this.m.get(k); if (!c) { if (!make) return null; this.m.set(k, c = new Uint32Array(4096)); } this.lk = k; this.lc = c; return c; }
  get(x, y, z) { const c = this.cell(key(x >> 4, y >> 4, z >> 4)); return c ? c[(x & 15) | (y & 15) << 4 | (z & 15) << 8] : 0; }
  set(x, y, z, v) { const c = this.cell(key(x >> 4, y >> 4, z >> 4), v); if (c) c[(x & 15) | (y & 15) << 4 | (z & 15) << 8] = v; }
  put(x, y, z, c) { x = round(x); y = round(y); z = round(z); this.set(x, y, z, c === null ? 0 : typeof c === 'function' ? this.c1(c(x, y, z)) : C(c, this.g)); return this; }
  c1(c) { return c ? C(c, this.g) : 0; }
  box(x0, y0, z0, x1, y1, z1, c) {
    x0 = round(x0); y0 = round(y0); z0 = round(z0); x1 = round(x1); y1 = round(y1); z1 = round(z1); if (x1 < x0 || y1 < y0 || z1 < z0) return this;
    if (typeof c === 'function') { let b = 0; for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (b && x > x0 + 1 && x < x1 - 1 && y > y0 + 1 && y < y1 - 1 && z > z0 + 1 && z < z1 - 1) { this.set(x, y, z, b); continue; } const q = c(x, y, z); if (q) { const v = C(q, this.g); b = b || v; this.set(x, y, z, v); } } return this; }
    const v = c === null ? 0 : C(c, this.g); for (let cz = z0 >> 4; cz <= z1 >> 4; cz++) for (let cy = y0 >> 4; cy <= y1 >> 4; cy++) for (let cx = x0 >> 4; cx <= x1 >> 4; cx++) { const q = this.cell(key(cx, cy, cz), v); if (!q) continue; const a = max(x0, cx << 4) & 15, b = min(x1, (cx << 4) + 15) & 15; for (let z = max(z0, cz << 4); z <= min(z1, (cz << 4) + 15); z++) for (let y = max(y0, cy << 4); y <= min(y1, (cy << 4) + 15); y++) { const o = (y & 15) << 4 | (z & 15) << 8; q.fill(v, o + a, o + b + 1); } } return this;
  }
  // any solid: f says the colour of every place inside the limits, or nothing
  fill(x0, y0, z0, x1, y1, z1, f) { for (let z = round(z0); z <= z1; z++) for (let y = round(y0); y <= y1; y++) for (let x = round(x0); x <= x1; x++) { const q = f(x, y, z); if (q) this.set(x, y, z, C(q, this.g)); else if (q === null) this.set(x, y, z, 0); } return this; }
  ell(cx, cy, cz, rx, ry, rz, c, lo = -1e9, hi = 1e9) { const f = typeof c === 'function', v = f || c === null ? 0 : C(c, this.g), a = 1 / (rx * rx), b = 1 / (ry * ry), d = 1 / (rz * rz); for (let z = ceil(cz - rz); z <= cz + rz; z++) for (let y = max(lo, ceil(cy - ry)); y <= min(hi, cy + ry); y++) { const q = 1.02 - (y - cy) * (y - cy) * b - (z - cz) * (z - cz) * d; if (q < 0) continue; const r = sqrt(q / a); for (let x = ceil(cx - r); x <= cx + r; x++) this.set(x, y, z, f ? this.c1(c(x, y, z)) : v); } return this; }
  cyl(cx, cz, y0, y1, r0, r1, c) { const f = typeof c === 'function', v = f || c === null ? 0 : C(c, this.g); y0 = round(y0); y1 = round(y1); for (let y = y0; y <= y1; y++) { const r = r0 + (r1 - r0) * (y1 > y0 ? (y - y0) / (y1 - y0) : 0); for (let z = ceil(cz - r); z <= cz + r; z++) { const q = r * r + 0.3 - (z - cz) * (z - cz); if (q < 0) continue; const w = sqrt(q); for (let x = ceil(cx - w); x <= cx + w; x++) this.set(x, y, z, f ? this.c1(c(x, y, z)) : v); } } return this; }
  // a drum on its side: ax 'x' or 'z', from a to b, middle at (u = the other flat axis, y)
  drum(ax, a, b, u, cy, r0, r1, c) { a = round(a); b = round(b); const f = typeof c === 'function', v = f || c === null ? 0 : C(c, this.g); for (let i = a; i <= b; i++) { const r = r0 + (r1 - r0) * (b > a ? (i - a) / (b - a) : 0); for (let y = ceil(cy - r); y <= cy + r; y++) { const q = r * r + 0.3 - (y - cy) * (y - cy); if (q < 0) continue; const w = sqrt(q); for (let k = ceil(u - w); k <= u + w; k++) { const x = ax === 'x' ? i : k, z = ax === 'x' ? k : i; this.set(x, y, z, f ? this.c1(c(x, y, z)) : v); } } } return this; }
  rod(p, r, c, r2 = r) { for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], n = ceil(hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 1.4) + 1; for (let j = 0; j <= n; j++) { const t = j / n, q = r + (r2 - r) * (i + t) / (p.length - 1), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; if (q < 0.8) Vx.prototype.put.call(this, x, y, z, c); else Vx.prototype.ell.call(this, x, y, z, q, q, q, c); } } return this; }
  ring(ax, cx, cy, cz, R, r, c, a0 = 0, a1 = 6.2832) { const n = ceil(R * (a1 - a0) * 1.3); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, u = Math.cos(a) * R, v = Math.sin(a) * R, p = ax === 'y' ? [cx + u, cy, cz + v] : ax === 'x' ? [cx, cy + v, cz + u] : [cx + u, cy + v, cz]; if (r < 0.8) Vx.prototype.put.call(this, ...p, c); else Vx.prototype.ell.call(this, ...p, r, r, r, c); } return this; }
  // only the twelve edges of a box
  cage(x0, y0, z0, x1, y1, z1, c, t = 0) { for (const y of [y0, y1]) { this.box(x0, y, z0, x1, y + (y === y0 ? t : -t), z0 + t, c).box(x0, y, z1 - t, x1, y + (y === y0 ? t : -t), z1, c); this.box(x0, y, z0, x0 + t, y + (y === y0 ? t : -t), z1, c).box(x1 - t, y, z0, x1, y + (y === y0 ? t : -t), z1, c); } for (const x of [x0, x1 - t]) for (const z of [z0, z1 - t]) this.box(x, y0, z, x + t, y1, z + t, c); return this; }
  // repaint what is there already
  tint(f, x0 = -1e9, y0 = -1e9, z0 = -1e9, x1 = 1e9, y1 = 1e9, z1 = 1e9) { for (const [k, c] of this.m) { const X = ((k & 127) - 64) << 4, Y = ((k >> 7 & 127) - 64) << 4, Z = ((k >> 14) - 64) << 4; if (X > x1 || Y > y1 || Z > z1 || X + 15 < x0 || Y + 15 < y0 || Z + 15 < z0) continue; for (let i = 0; i < 4096; i++) { const v = c[i]; if (!v) continue; const x = X + (i & 15), y = Y + (i >> 4 & 15), z = Z + (i >> 8); if (x < x0 || x > x1 || y < y0 || y > y1 || z < z0 || z > z1) continue; const q = f(x, y, z, v); if (q) c[i] = C(q, this.g); } } return this; }
  // letters; face 'z' looks to the lower left, 'x' to the lower right; (x, y, z) is the middle of the bottom line
  text(t, x, y, z, face, c, o = {}) { const g = glyph(t, o.k || 1), a = floor(g.w / 2), d = o.d || 1, v = C(c, o.e ?? this.g); for (const [u, w] of g.on) for (let i = 0; i < d; i++) if (face === 'z') this.set(x - a + u, y + w, z + i, v); else this.set(x + i, y + w, z + a - u, v); return this; }
  // put another model inside this one; turn = quarter turns
  add(o, dx = 0, dy = 0, dz = 0, turn = 0, mir = false) { dx = round(dx); dy = round(dy); dz = round(dz); for (const [k, c] of o.m) { const X = ((k & 127) - 64) << 4, Y = ((k >> 7 & 127) - 64) << 4, Z = ((k >> 14) - 64) << 4; for (let i = 0; i < 4096; i++) { const v = c[i]; if (!v) continue; let x = X + (i & 15), z = Z + (i >> 8); const y = Y + (i >> 4 & 15); if (mir) x = -x; for (let q = 0; q < turn; q++) { const t = x; x = z; z = -t; } this.set(x + dx, y + dy, z + dz, this.g && !(v >>> 24) ? (v | this.g << 24) >>> 0 : v); } } return this; }
  twin() { const o = [...this.m].map(([k, c]) => [k, c.slice()]); const t = new Vx(); t.m = new Map(o); return this.add(t, 0, 0, 0, 0, true); }
  lim() { let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const [k, c] of this.m) { const X = ((k & 127) - 64) << 4, Y = ((k >> 7 & 127) - 64) << 4, Z = ((k >> 14) - 64) << 4; for (let i = 0; i < 4096; i++) if (c[i]) { const x = X + (i & 15), y = Y + (i >> 4 & 15), z = Z + (i >> 8); if (x < a[0]) a[0] = x; if (x > b[0]) b[0] = x; if (y < a[1]) a[1] = y; if (y > b[1]) b[1] = y; if (z < a[2]) a[2] = z; if (z > b[2]) b[2] = z; } } return [a, b]; }
}

// ---------------------------------------------------------------- lettering, taken from the pixel font
const glyphs = new Map(); let gc;
function glyph(t, k = 1) {
  const id = k + t; let g = glyphs.get(id); if (g) return g; gc = gc || document.createElement('canvas').getContext('2d', { willReadFrequently: true }); const f = '12px "Cubic 11"'; gc.font = f; let w = ceil(gc.measureText(t).width) + 2, h = 16; gc.canvas.width = w; gc.canvas.height = h; gc.font = f; gc.textBaseline = 'alphabetic'; gc.fillText(t, 1, 12); const d = gc.getImageData(0, 0, w, h).data; let m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 110 ? 1 : 0;
  if (k > 1) { const W = w * k, H = h * k, o = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) o[y * W + x] = m[(y / k | 0) * w + (x / k | 0)]; w = W; h = H; m = o; }
  let x0 = w, x1 = 0, y0 = h, y1 = 0; const on = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); } const B = 12 * k + k - 1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) on.push([x - x0, B - y]); g = { w: max(1, x1 - x0 + 1), h: 11 * k, on }; glyphs.set(id, g); return g;
}

// ---------------------------------------------------------------- faces: neighbours of one colour become one flat piece
// each corner: place (3 short), part, corner shade, direction (3 signed bytes), colour (4 bytes) = 16 bytes
const PD = 20, P2 = PD * PD, pad = new Uint32Array(P2 * PD), OFF = [1, PD, P2, -1, -P2, -PD]; // +x +y +z −x −z −y
const N1 = []; for (let z = -1; z < 2; z++) for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if (x || y || z) for (const s of [1, 2]) { const l = 1 / hypot(x, y, z) / s; N1.push([(x + y * PD + z * P2) * s, x * l, y * l, z * l]); } const NO = new Int32Array(N1.map(v => v[0])), NX = new Float32Array(N1.map(v => v[1])), NY = new Float32Array(N1.map(v => v[2])), NZ = new Float32Array(N1.map(v => v[3])), NN = NO.length;
let cap = 1 << 16, out = new ArrayBuffer(cap * 16), oi = new Int16Array(out), ou = new Uint8Array(out), os = new Int8Array(out), on32 = new Uint32Array(out), nv = 0;
const grow = () => { cap *= 2; const o = new ArrayBuffer(cap * 16); new Uint8Array(o).set(ou); out = o; oi = new Int16Array(o); ou = new Uint8Array(o); os = new Int8Array(o); on32 = new Uint32Array(o); };
const nc = new Int32Array(P2 * PD), mc = new Uint32Array(256), mk = new Int32Array(256);
const nrm = i => { let a = 0, b = 0, c = 0; for (let q = 0; q < NN; q++) if (!pad[i + NO[q]]) { a += NX[q]; b += NY[q]; c += NZ[q]; } const m = max(abs(a), abs(b), abs(c)) || 1; return (round(a / m) * 4 + 4) | (round(b / m) * 4 + 4) << 4 | (round(c / m) * 4 + 4) << 8; };
function faces(v, part, dirs) {
  for (const [k, c0] of v.m) {
    let any = 0; for (let i = 0; i < 4096; i++) if (c0[i]) { any = 1; break; } if (!any) continue;
    const X = (k & 127) - 64, Y = (k >> 7 & 127) - 64, Z = (k >> 14) - 64; pad.fill(0); nc.fill(-1);
    for (let dz = -1; dz < 2; dz++) for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const c = dx || dy || dz ? v.m.get(key(X + dx, Y + dy, Z + dz)) : c0; if (!c) continue; const xa = dx < 0 ? 14 : 0, xb = dx > 0 ? 2 : 16, ya = dy < 0 ? 14 : 0, yb = dy > 0 ? 2 : 16, za = dz < 0 ? 14 : 0, zb = dz > 0 ? 2 : 16; for (let z = za; z < zb; z++) for (let y = ya; y < yb; y++) { const o = y << 4 | z << 8, i = (dx * 16 + 2) + (y + dy * 16 + 2) * PD + (z + dz * 16 + 2) * P2; for (let x = xa; x < xb; x++) pad[i + x] = c[o + x]; } }
    const bx = X * 16, by = Y * 16, bz = Z * 16;
    for (const d of dirs) {
      const D = OFF[d], fl = d === 1 || d === 5, ua = d === 0 || d === 3 ? P2 : 1, va = fl ? P2 : PD, wa = fl ? PD : d === 0 || d === 3 ? 1 : P2, base = 2 + 2 * PD + 2 * P2; // u, v = the flat of the face, w = its direction
      for (let w = 0; w < 16; w++) {
        let got = 0; for (let b = 0; b < 16; b++) for (let a = 0; a < 16; a++) { const i = base + w * wa + a * ua + b * va, c = pad[i], j = b << 4 | a; if (!c || pad[i + D]) { mc[j] = 0; continue; } got = 1; const f = i + D, l = pad[f - ua] ? 1 : 0, r = pad[f + ua] ? 1 : 0, o = pad[f - va] ? 1 : 0, u = pad[f + va] ? 1 : 0, q = (s, t, e) => s && t ? 0 : 3 - s - t - e; let n = nc[i]; if (n < 0) n = nc[i] = nrm(i); mc[j] = c; mk[j] = n << 8 | q(l, o, pad[f - ua - va] ? 1 : 0) | q(r, o, pad[f + ua - va] ? 1 : 0) << 2 | q(r, u, pad[f + ua + va] ? 1 : 0) << 4 | q(l, u, pad[f - ua + va] ? 1 : 0) << 6; }
        if (!got) continue;
        for (let b = 0; b < 16; b++) for (let a = 0; a < 16; a++) {
          const j = b << 4 | a, c = mc[j]; if (!c) continue; const kk = mk[j]; let W = 1, H = 1; while (a + W < 16 && mc[j + W] === c && mk[j + W] === kk) W++; g: while (b + H < 16) { for (let q = 0; q < W; q++) if (mc[j + H * 16 + q] !== c || mk[j + H * 16 + q] !== kk) break g; H++; } for (let q = 0; q < H; q++) for (let p = 0; p < W; p++) mc[j + q * 16 + p] = 0;
          if (nv + 4 > cap) grow(); const n = kk >> 8, A = kk & 255, a0 = A & 3, a1 = A >> 2 & 3, a2 = A >> 4 & 3, a3 = A >> 6, w1 = w + (d < 3 ? 1 : 0); let nx = (n & 15) - 4, ny = (n >> 4 & 15) - 4, nz = (n >> 8) - 4; const fx = d === 0 ? 1 : d === 3 ? -1 : 0, fy = d === 1 ? 1 : d === 5 ? -1 : 0, fz = d === 2 ? 1 : d === 4 ? -1 : 0, nl = 0.62 / (hypot(nx, ny, nz) || 1); nx = nx * nl + fx * 0.5; ny = ny * nl + fy * 0.5; nz = nz * nl + fz * 0.5; const q = 127 / (hypot(nx, ny, nz) || 1);
          const flip = d === 0 || d === 4 || d === 1, cr = [[a, b, a0], [a + W, b, a1], [a + W, b + H, a2], [a, b + H, a3]]; if (flip) cr.reverse(); if (cr[0][2] + cr[2][2] < cr[1][2] + cr[3][2]) cr.push(cr.shift());
          for (const [s, t, e] of cr) { const o = nv * 8, x = d === 0 || d === 3 ? w1 : s, y = fl ? w1 : t, z = fl ? t : d === 0 || d === 3 ? s : w1; oi[o] = bx + x; oi[o + 1] = by + y; oi[o + 2] = bz + z; ou[nv * 16 + 6] = part; ou[nv * 16 + 7] = e; os[nv * 16 + 8] = round(nx * q); os[nv * 16 + 9] = round(ny * q); os[nv * 16 + 10] = round(nz * q); os[nv * 16 + 11] = (d === 5 ? 1 : d) * 25; on32[nv * 4 + 3] = c; nv++; }
        }
      }
    }
  }
}
// parts = [[model, part number], ...]; side = also the faces that look away from the viewer (for things that turn)
const mesh = (parts, o = {}) => { if (parts instanceof Vx) parts = [[parts, 0]]; nv = 0; const dirs = o.all === 2 ? [0, 1, 2, 3, 4, 5] : o.all ? [0, 1, 2, 3, 4] : [0, 1, 2]; let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const [v, p] of parts) { faces(v, p, dirs); const [l, h] = v.lim(); a = a.map((q, i) => min(q, l[i])); b = b.map((q, i) => max(q, h[i])); } return { n: nv / 4, data: new Uint8Array(out.slice(0, nv * 16)), lo: a, hi: b, unit: o.unit || 1 / 3, piv: o.piv || null }; };
// the same thing coarser, for when it is far away; what shines keeps shining
const coarse = (v, N = 2) => { const o = new Vx(), T = new Map(), h = N === 3 ? 1 : 0; for (const [k, c] of v.m) { const X = (((k & 127) - 64) << 4) + h, Y = (((k >> 7 & 127) - 64) << 4) + h, Z = (((k >> 14) - 64) << 4) + h; for (let i = 0; i < 4096; i++) { const q = c[i]; if (!q) continue; const x = floor((X + (i & 15)) / N), y = floor((Y + (i >> 4 & 15)) / N), z = floor((Z + (i >> 8)) / N), j = (x + 512) + (y + 512) * 1024 + (z + 512) * 1048576; let t = T.get(j); if (!t) T.set(j, t = [0, 0, 0, 0, 0, 0, x, y, z, 0, 0, 0, 0]); const e = q >>> 24; if (e > 247) { t[0]++; t[9] = q; continue; } t[0]++; t[1] += q & 255; t[2] += q >> 8 & 255; t[3] += q >> 16 & 255; if (e) { t[4]++; t[5] = e; t[10] += q & 255; t[11] += q >> 8 & 255; t[12] += q >> 16 & 255; } } } const need = N === 2 ? 2 : 5; for (const t of T.values()) { let n = t[0]; if (n < need) continue; if (t[9]) { o.set(t[6], t[7], t[8], t[9]); continue; } if (t[4] * 3.2 > n) { n = t[4]; o.set(t[6], t[7], t[8], (((t[10] / n | 0) | (t[11] / n | 0) << 8 | (t[12] / n | 0) << 16 || 1) | t[5] << 24) >>> 0); } else o.set(t[6], t[7], t[8], ((t[1] / n | 0) | (t[2] / n | 0) << 8 | (t[3] / n | 0) << 16 || 1) >>> 0); } return o; };
// both sharpnesses at once; a helper in the background does this so that the picture never stops
const both = (parts, o, only) => { const near = only === 2 ? null : mesh(parts, { all: o.all, piv: o.piv }), k = o.deep ? 4 : 2, far = o.sharp || only === 1 ? null : mesh(parts.map(([v, p]) => [k > 2 ? coarse(coarse(v)) : coarse(v), p]), { all: o.all, unit: k / 3, piv: o.piv && o.piv.map(p => p.map(q => q / k)) }); return { near, far }; };
const work = d => { const parts = d.parts.map(([k, c, p]) => { const v = new Vx(); v.m = new Map(k.map((q, i) => [q, c[i]])); return [v, p]; }), r = both(parts, d.o, d.only); root.postMessage({ id: d.id, ...r }, [r.near, r.far].filter(q => q).map(q => q.data.buffer)); };

// ---------------------------------------------------------------- the old way of building, three times finer
class Vox extends Vx {
  constructor() { super(); this.rough = 0; }
  put(x, y, z, c) { x = round(x) * 3; y = round(y) * 3; z = round(z) * 3; return super.box(x - 1, y - 1, z - 1, x + 1, y + 1, z + 1, c); }
  has(x, y, z) { return !!this.get(x * 3, y * 3, z * 3); }
  box(x0, y0, z0, x1, y1, z1, c) { return super.box(round(x0) * 3 - 1, round(y0) * 3 - 1, round(z0) * 3 - 1, round(x1) * 3 + 1, round(y1) * 3 + 1, round(z1) * 3 + 1, c); }
  ell(cx, cy, cz, rx, ry, rz, c) { return super.ell(cx * 3, cy * 3, cz * 3, rx * 3 + 0.8, ry * 3 + 0.8, rz * 3 + 0.8, c); }
  cyl(cx, cz, y0, y1, r0, r1, c) { return super.cyl(cx * 3, cz * 3, round(y0) * 3 - 1, round(y1) * 3 + 1, r0 * 3 + 0.8, r1 * 3 + 0.8, c); }
  rod(p, r, c, r2 = r) { return super.rod(p.map(q => q.map(v => v * 3)), max(1, r * 3), c, max(0.9, r2 * 3)); }
  tint(f) { return super.tint((x, y, z, v) => f(round(x / 3), round(y / 3), round(z / 3), hex(v & 0xffffff))); }
  lamp(f) { for (const [k, c] of this.m) { const X = ((k & 127) - 64) << 4, Y = ((k >> 7 & 127) - 64) << 4, Z = ((k >> 14) - 64) << 4; for (let i = 0; i < 4096; i++) if (c[i]) { const e = f(round((X + (i & 15)) / 3), round((Y + (i >> 4 & 15)) / 3), round((Z + (i >> 8)) / 3), hex(c[i] & 0xffffff)); if (e) c[i] = (c[i] & 0xffffff | e << 24) >>> 0; } } return this; }
}
const hexes = new Map(), hex = v => { let h = hexes.get(v); if (!h) hexes.set(v, h = '#' + ((v & 255) << 16 | v & 0xff00 | v >> 16 & 255 | 0x1000000).toString(16).slice(1)); return h; };
root.VX = { Vx, Vox, mesh, coarse, both, work, glyph, C, sh, mixc, dye, rnd, hex };
})(typeof window !== 'undefined' ? window : globalThis);
