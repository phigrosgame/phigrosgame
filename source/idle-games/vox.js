// Little 3-D models made of cubes. They are built from boxes and balls, then thrown onto the picture point by point,
// with a depth buffer so that things really pass in front of and behind each other.
(function (root) {
'use strict';
const { rgb, BAY } = root.Art;
const key = (x, y, z) => (x + 128) | (y + 128) << 8 | (z + 128) << 16;
const rnd = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

class Vox { // x = right, y = up, z = towards the viewer; stands on y = 0
  constructor() { this.m = new Map(); this.g = 0; this.rough = 0.07; }
  glow(e = 0) { this.g = e; return this; } // 1–100: always shining, 101–255: only shines in the dark
  put(x, y, z, c) { const k = key(Math.round(x), Math.round(y), Math.round(z)); if (c === null) this.m.delete(k); else this.m.set(k, [c, this.g]); return this; }
  has(x, y, z) { return this.m.has(key(x, y, z)); }
  box(x0, y0, z0, x1, y1, z1, c) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.put(x, y, z, c); return this; }
  ell(cx, cy, cz, rx, ry, rz, c) { for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) for (let z = Math.ceil(cz - rz); z <= cz + rz; z++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 <= 1.02) this.put(x, y, z, c); return this; }
  cyl(cx, cz, y0, y1, r0, r1, c) { for (let y = y0; y <= y1; y++) { const r = r0 + (r1 - r0) * (y1 > y0 ? (y - y0) / (y1 - y0) : 0); for (let z = Math.ceil(cz - r); z <= cz + r; z++) for (let x = Math.ceil(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (z - cz) ** 2 <= r * r + 0.3) this.put(x, y, z, c); } return this; }
  rod(pts, r, c, r2 = r) { for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 1.5) + 1; for (let j = 0; j <= n; j++) { const t = j / n, q = r + (r2 - r) * (i + t) / (pts.length - 1), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; if (q < 0.8) this.put(x, y, z, c); else this.ell(x, y, z, q, q, q, c); } } return this; }
  tint(f) { for (const [k, v] of this.m) { const c = f((k & 255) - 128, (k >> 8 & 255) - 128, (k >> 16) - 128, v[0]); if (c) v[0] = c; } return this; }
  lamp(f) { for (const [k, v] of this.m) { const e = f((k & 255) - 128, (k >> 8 & 255) - 128, (k >> 16) - 128, v[0]); if (e) v[1] = e; } return this; }
  twin() { for (const [k, v] of [...this.m]) this.m.set(key(-((k & 255) - 128), (k >> 8 & 255) - 128, (k >> 16) - 128), [v[0], v[1]]); return this; }
  bake() {
    const P = [], N = [], C = [], F = []; let top = 0, wide = 0; const cols = new Map();
    for (const [k, v] of this.m) {
      const x = (k & 255) - 128, y = (k >> 8 & 255) - 128, z = (k >> 16) - 128, h = this.m; top = Math.max(top, y); wide = Math.max(wide, Math.abs(x), Math.abs(z));
      if (h.has(key(x + 1, y, z)) && h.has(key(x - 1, y, z)) && h.has(key(x, y + 1, z)) && h.has(key(x, y - 1, z)) && h.has(key(x, y, z + 1)) && h.has(key(x, y, z - 1))) continue;
      let a = 0, b = 0, c = 0, full = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let l = -1; l < 2; l++) if (i || j || l) { if (h.has(key(x + i, y + j, z + l))) full++; else { const w = 1 / Math.hypot(i, j, l); a += i * w; b += j * w; c += l * w; } }
      const n = Math.hypot(a, b, c) || 1; F.push(n < 3.4 ? 1 : 0); let q = cols.get(v[0]); if (!q) cols.set(v[0], q = rgb(v[0])); const s = (1 - Math.max(0, full - 16) / 10 * 0.5) * (1 + (rnd(x, y, z) - 0.5) * 2 * this.rough); P.push(x, y, z); N.push(a / n, b / n, c / n); C.push(Math.min(255, q[0] * (v[1] ? 1 : s)), Math.min(255, q[1] * (v[1] ? 1 : s)), Math.min(255, q[2] * (v[1] ? 1 : s)), v[1]);
    }
    return { n: P.length / 3, P: new Float32Array(P), N: new Float32Array(N), C: new Uint8Array(C), F: new Uint8Array(F), top, wide };
  }
}

// ---- light: nine steps from shade to full sun, each with its own colour, so shade is never just grey
const LR = new Float32Array(10), LG = new Float32Array(10), LB = new Float32Array(10), SUN = [-0.56, -0.52, 0.645];
const light = (shade, sun, dir) => { for (let i = 0; i < 10; i++) { const t = Math.min(1, i / 8); LR[i] = shade[0] + (sun[0] - shade[0]) * t; LG[i] = shade[1] + (sun[1] - shade[1]) * t; LB[i] = shade[2] + (sun[2] - shade[2]) * t; } if (dir) { const n = Math.hypot(...dir); SUN[0] = dir[0] / n; SUN[1] = dir[1] / n; SUN[2] = dir[2] / n; } };
const step = (d, x, y) => { const v = (d * 1.12 + 0.12) * 8 + BAY[(y & 3) * 4 + (x & 3)]; return v < 0 ? 0 : v > 8 ? 8 : v | 0; };

// a = where the model's right / up / front point to in the picture (x right, y down, z to the viewer)
const draw = (G, m, x, y, z, a, s, dark = false, sun = SUN) => {
  const P = m.P, N = m.N, C = m.C, F = m.F, W = G.W, H = G.H, buf = G.buf, zb = G.zb, n = m.n * 3, ax = a[0] * s, ay = a[1] * s, az = a[2] * s, bx = a[3] * s, by = a[4] * s, bz = a[5] * s, cx = a[6] * s, cy = a[7] * s, cz = a[8] * s, lx = a[0] * sun[0] + a[1] * sun[1] + a[2] * sun[2], ly = a[3] * sun[0] + a[4] * sun[1] + a[5] * sun[2], lz = a[6] * sun[0] + a[7] * sun[1] + a[8] * sun[2], S = s > 1.6 ? Math.ceil(s) + 1 : s > 0.62 ? 2 : 1; x -= (S - 1) / 2; y -= (S - 1) / 2;
  for (let i = 0, j = 0; i < n; i += 3, j += 4) {
    const nz = N[i] * a[2] + N[i + 1] * a[5] + N[i + 2] * a[8], fl = nz < -0.1 && F && F[i / 3] ? -1 : 1; if (nz * fl < -0.4) continue; const p = P[i], q = P[i + 1], r = P[i + 2], X = Math.round(x + p * ax + q * bx + r * cx), Y = Math.round(y + p * ay + q * by + r * cy); if (X < 0 || Y < 0 || X + S > W || Y + S > H) continue; const Z = z + p * az + q * bz + r * cz; let k = Y * W + X; if (S === 1 && Z <= zb[k]) continue;
    let e = C[j + 3], R, g, B; if (e && (e < 101 || dark)) { R = C[j]; g = C[j + 1]; B = C[j + 2]; if (e < 101) e = e * 2.5 | 0; } else { e = 0; const t = step((N[i] * lx + N[i + 1] * ly + N[i + 2] * lz) * fl, X, Y); R = C[j] * LR[t]; g = C[j + 1] * LG[t]; B = C[j + 2] * LB[t]; if (R > 255) R = 255; if (g > 255) g = 255; if (B > 255) B = 255; }
    const c = (R | g << 8 | B << 16 | e << 24) >>> 0; if (S === 1) { zb[k] = Z; buf[k] = c; } else for (let v = 0; v < S; v++, k += W) for (let u = 0; u < S; u++) if (Z > zb[k + u]) { zb[k + u] = Z; buf[k + u] = c; }
  }
};
const FLAT = [1, 0, 0, 0, -1, 0, 0, 0, 1];
// turn around the upright axis, then lean towards the viewer
const pose = (yaw, lean = 0, roll = 0) => { const c = Math.cos(yaw), s = Math.sin(yaw), C = Math.cos(lean), S = Math.sin(lean), u = Math.cos(roll), v = Math.sin(roll), f = (x, y, z) => { const X = x * c + z * s, Z = -x * s + z * c, Y2 = y * C - Z * S, Z2 = y * S + Z * C, X3 = X * u - Y2 * v, Y3 = X * v + Y2 * u; return [X3, -Y3, Z2]; }; return [...f(1, 0, 0), ...f(0, 1, 0), ...f(0, 0, 1)]; };
// a thin shadow line wherever something stands in front of something else
const outline = (G, x0, y0, x1, y1, gap = 2.6, k = 0.5) => { const { W, H, buf, zb } = G; x0 = Math.max(1, x0 | 0); y0 = Math.max(1, y0 | 0); x1 = Math.min(W - 2, x1 | 0); y1 = Math.min(H - 2, y1 | 0); for (let y = y0; y <= y1; y++) for (let i = y * W + x0, e = y * W + x1; i <= e; i++) { const c = buf[i]; if (c >>> 24 > 90) continue; const z = zb[i] + gap; if (zb[i - 1] > z || zb[i + 1] > z || zb[i - W] > z || zb[i + W] > z) { if (zb[i] < -1e8) { if (zb[i - 1] > -60 || zb[i + 1] > -60 || zb[i - W] > -60 || zb[i + W] > -60) buf[i] = ((c & 255) * k | (c >> 8 & 255) * k << 8 | (c >> 16 & 255) * k << 16 | c & 0xff000000) >>> 0; } else buf[i] = ((c & 255) * k | (c >> 8 & 255) * k << 8 | (c >> 16 & 255) * k << 16 | c & 0xff000000) >>> 0; } } };
// a still picture of a model, for icons and messages
const still = (m, yaw = -0.6, lean = 0.42, s = 1, pad = 2) => { const w = Math.ceil((m.wide * 2 + 2) * 1.35 * s) + pad * 2, h = Math.ceil((m.top + m.wide * 1.2 + 3) * s) + pad * 2, G = { W: w, H: h, buf: new Uint32Array(w * h), zb: new Float32Array(w * h).fill(-1e9) }; draw(G, m, w / 2, h - pad - m.wide * 0.62 * s, 0, pose(yaw, lean), s); outline(G, 0, 0, w, h); let a = w, b = h, c = 0, d = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (G.zb[y * w + x] > -1e8) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } const o = { w: c - a + 1, h: d - b + 1 }; o.px = new Uint32Array(o.w * o.h); o.em = new Uint8Array(o.w * o.h); for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const i = (y + b) * w + x + a; if (G.zb[i] > -1e8) { o.px[y * o.w + x] = (G.buf[i] | 0xff000000) >>> 0; o.em[y * o.w + x] = G.buf[i] >>> 24; } } return o; };
root.V3 = { Vox, draw, light, step, pose, outline, still, FLAT, SUN, LR, LG, LB, rnd };
})(typeof window !== 'undefined' ? window : globalThis);
