// 幾何拼裝器：所有靜態物件都寫進同一批陣列，最後合成少數幾個網格（少 draw call）。
import * as THREE from 'three';

class Geo {
  constructor() { this.cap = 4096; this.p = new Float32Array(this.cap * 3); this.c = new Float32Array(this.cap * 3); this.u = new Float32Array(this.cap * 2); this.i = []; this.ii = new Uint32Array(this.cap * 2); this.ni = 0; this.n = 0; }
  grow(nv, ni) {
    if (this.n + nv > this.cap) {
      let cap = this.cap; while (this.n + nv > cap) cap *= 2;
      const p = new Float32Array(cap * 3); p.set(this.p); this.p = p;
      const c = new Float32Array(cap * 3); c.set(this.c); this.c = c;
      const u = new Float32Array(cap * 2); u.set(this.u); this.u = u;
      this.cap = cap;
    }
    if (this.ni + ni > this.ii.length) { let l = this.ii.length; while (this.ni + ni > l) l *= 2; const ii = new Uint32Array(l); ii.set(this.ii); this.ii = ii; }
  }
  get tris() { return this.ni / 3; }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, this.n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.c.slice(0, this.n * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(this.u.slice(0, this.n * 2), 2));
    const idx = this.ii.slice(0, this.ni);
    g.setIndex(new THREE.BufferAttribute(this.n > 65535 ? idx : new Uint16Array(idx), 1));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; return m;
  }
}

export class Builder {
  constructor(reg, o = {}) {
    this.reg = reg;
    this.CH = o.chunk || 0;          // 分區大小（公尺），0 = 不分區
    this.chunks = new Map();
    this.kind = 'o';
    this.M = new THREE.Matrix4();
    this.stack = [];
    this.colliders = [];
    this.surfaces = [];
    this.edges = true;
    this.ao = null;                  // (x,y,z) => 0..1 烘焙暗角係數
    this.jitter = 0.07; this._j = 1; this._seed = 12345;
    this._v = new THREE.Vector3(); this._a = new THREE.Vector3(); this._b = new THREE.Vector3(); this._c = new THREE.Vector3(); this._d = new THREE.Vector3(); this._n = new THREE.Vector3(); this._e = new THREE.Vector3();
    this._col = new THREE.Color();
    this._t = new THREE.Matrix4();
  }
  rand() { this._seed = (this._seed * 16807) % 2147483647; return this._seed / 2147483647; }
  chunkAt(x, z) {
    const key = this.CH ? Math.floor(x / this.CH) + ',' + Math.floor(z / this.CH) : '0';
    let c = this.chunks.get(key);
    if (!c) { c = { o: new Geo(), cut: new Geo(), glass: new Geo(), lines: [] }; this.chunks.set(key, c); }
    return c;
  }
  // ---- 變換堆疊 ----
  push() { this.stack.push(this.M.clone()); return this; }
  pop() { this.M.copy(this.stack.pop()); return this; }
  at(x, y, z, ry = 0, f) { this.push(); this.t(x, y, z); if (ry) this.ry(ry); f(); this.pop(); }
  t(x, y, z) { this.M.multiply(this._t.makeTranslation(x, y, z)); return this; }
  ry(a) { this.M.multiply(this._t.makeRotationY(a)); return this; }
  rx(a) { this.M.multiply(this._t.makeRotationX(a)); return this; }
  rz(a) { this.M.multiply(this._t.makeRotationZ(a)); return this; }
  sc(x, y, z) { this.M.multiply(this._t.makeScale(x, y ?? x, z ?? x)); return this; }
  use(k, f) { const p = this.kind; this.kind = k; f(); this.kind = p; }
  R(name) { return this.reg[name] || this.reg.white; }

  color(c) {
    if (Array.isArray(c)) return this._col.setRGB(c[0], c[1], c[2]);
    return this._col.set(c ?? 0xffffff);
  }
  // 面的深淺：用固定的面朝向決定，像卡通的平塗分色，不是光照計算
  shade(n) { return 0.8 + 0.2 * n.y + 0.07 * n.x + 0.04 * n.z; }
  _emit(g, P, cc, s, u, v) {
    const k = g.n * 3; let f = s * this._j;
    if (this.ao) f *= this.ao(P.x, P.y, P.z);
    g.p[k] = P.x; g.p[k + 1] = P.y; g.p[k + 2] = P.z;
    g.c[k] = cc.r * f; g.c[k + 1] = cc.g * f; g.c[k + 2] = cc.b * f;
    g.u[g.n * 2] = u; g.u[g.n * 2 + 1] = v;
    g.n++;
  }
  quad(a, b, c, d, col, reg, uvs) {
    const M = this.M;
    const A = this._a.fromArray(a).applyMatrix4(M), B = this._b.fromArray(b).applyMatrix4(M), C = this._c.fromArray(c).applyMatrix4(M), D = this._d.fromArray(d).applyMatrix4(M);
    const n = this._n.subVectors(B, A).cross(this._e.subVectors(C, A)).normalize();
    const s = this.shade(n);
    const cc = this.color(col);
    const r = reg || this.reg.white;
    const uv = uvs || [0, 0, 1, 0, 1, 1, 0, 1];
    const g = this.chunkAt(A.x, A.z)[this.kind];
    g.grow(4, 6);
    const base = g.n, du = r.u1 - r.u0, dv = r.v1 - r.v0;
    this._emit(g, A, cc, s, r.u0 + uv[0] * du, r.v0 + uv[1] * dv);
    this._emit(g, B, cc, s, r.u0 + uv[2] * du, r.v0 + uv[3] * dv);
    this._emit(g, C, cc, s, r.u0 + uv[4] * du, r.v0 + uv[5] * dv);
    this._emit(g, D, cc, s, r.u0 + uv[6] * du, r.v0 + uv[7] * dv);
    const ii = g.ii, k = g.ni;
    ii[k] = base; ii[k + 1] = base + 1; ii[k + 2] = base + 2; ii[k + 3] = base; ii[k + 4] = base + 2; ii[k + 5] = base + 3;
    g.ni += 6;
  }
  tri(a, b, c, col) {
    const M = this.M;
    const A = this._a.fromArray(a).applyMatrix4(M), B = this._b.fromArray(b).applyMatrix4(M), C = this._c.fromArray(c).applyMatrix4(M);
    const n = this._n.subVectors(B, A).cross(this._e.subVectors(C, A)).normalize();
    const s = this.shade(n), cc = this.color(col), r = this.reg.white;
    const g = this.chunkAt(A.x, A.z)[this.kind];
    g.grow(3, 3);
    const base = g.n;
    this._emit(g, A, cc, s, r.u0, r.v0); this._emit(g, B, cc, s, r.u0, r.v0); this._emit(g, C, cc, s, r.u0, r.v0);
    g.ii[g.ni] = base; g.ii[g.ni + 1] = base + 1; g.ii[g.ni + 2] = base + 2; g.ni += 3;
  }
  // 自動朝外的面（給倒角方塊用）：ctr 是物體中心（本地座標）
  quadOut(a, b, c, d, ctr, col, reg) {
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const m = [(a[0] + c[0]) / 2 - ctr[0], (a[1] + c[1]) / 2 - ctr[1], (a[2] + c[2]) / 2 - ctr[2]];
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) this.quad(a, d, c, b, col, reg, [0, 0, 0, 1, 1, 1, 1, 0]); else this.quad(a, b, c, d, col, reg);
  }
  triOut(a, b, c, ctr, col) {
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const m = [a[0] - ctr[0], a[1] - ctr[1], a[2] - ctr[2]];
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) this.tri(a, c, b, col); else this.tri(a, b, c, col);
  }
  // 倒角方塊：底面中心 (x,y,z)，倒角 r。邊角圓潤，看起來比較精緻
  rbox(x, y, z, w, h, d, col, r = 0.03, o = {}) {
    r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    const X0 = x - w / 2, X1 = x + w / 2, Y0 = y, Y1 = y + h, Z0 = z - d / 2, Z1 = z + d / 2, ctr = [x, y + h / 2, z];
    this._j = this.jitter ? 1 + (this.rand() - 0.5) * this.jitter : 1;
    const xs = [X0, X0 + r, X1 - r, X1], ys = [Y0, Y0 + r, Y1 - r, Y1], zs = [Z0, Z0 + r, Z1 - r, Z1];
    const f = o.a ? this.R(o.a) : null, ft = o.f ? this.R(o.f) : f, ct = o.ct ?? col;
    // 六個主面
    this.quadOut([xs[3], ys[1], zs[1]], [xs[3], ys[1], zs[2]], [xs[3], ys[2], zs[2]], [xs[3], ys[2], zs[1]], ctr, col, f);
    this.quadOut([xs[0], ys[1], zs[1]], [xs[0], ys[1], zs[2]], [xs[0], ys[2], zs[2]], [xs[0], ys[2], zs[1]], ctr, col, f);
    this.quadOut([xs[1], ys[3], zs[1]], [xs[2], ys[3], zs[1]], [xs[2], ys[3], zs[2]], [xs[1], ys[3], zs[2]], ctr, ct, o.t ? this.R(o.t) : f);
    this.quadOut([xs[1], ys[0], zs[1]], [xs[2], ys[0], zs[1]], [xs[2], ys[0], zs[2]], [xs[1], ys[0], zs[2]], ctr, col, f);
    this.quad([xs[1], ys[1], zs[3]], [xs[2], ys[1], zs[3]], [xs[2], ys[2], zs[3]], [xs[1], ys[2], zs[3]], o.cf ?? col, ft);
    this.quad([xs[2], ys[1], zs[0]], [xs[1], ys[1], zs[0]], [xs[1], ys[2], zs[0]], [xs[2], ys[2], zs[0]], col, f);
    // 12 條倒角邊
    for (const xi of [0, 3]) for (const yi of [0, 3]) { const xa = xi ? 2 : 1, ya = yi ? 2 : 1; this.quadOut([xs[xi], ys[ya], zs[1]], [xs[xa], ys[yi], zs[1]], [xs[xa], ys[yi], zs[2]], [xs[xi], ys[ya], zs[2]], ctr, yi ? ct : col); }
    for (const xi of [0, 3]) for (const zi of [0, 3]) { const xa = xi ? 2 : 1, za = zi ? 2 : 1; this.quadOut([xs[xi], ys[1], zs[za]], [xs[xa], ys[1], zs[zi]], [xs[xa], ys[2], zs[zi]], [xs[xi], ys[2], zs[za]], ctr, col); }
    for (const yi of [0, 3]) for (const zi of [0, 3]) { const ya = yi ? 2 : 1, za = zi ? 2 : 1; this.quadOut([xs[1], ys[yi], zs[za]], [xs[2], ys[yi], zs[za]], [xs[2], ys[ya], zs[zi]], [xs[1], ys[ya], zs[zi]], ctr, yi ? ct : col); }
    // 8 個角
    for (const xi of [0, 3]) for (const yi of [0, 3]) for (const zi of [0, 3]) {
      const xa = xi ? 2 : 1, ya = yi ? 2 : 1, za = zi ? 2 : 1;
      this.triOut([xs[xi], ys[ya], zs[za]], [xs[xa], ys[yi], zs[za]], [xs[xa], ys[ya], zs[zi]], ctr, yi ? ct : col);
    }
    this._j = 1;
    if (this.edges && !o.ne && Math.min(w, h, d) > 0.03 && Math.max(w, h, d) > 0.12) this.boxEdges(X0, Y0, Z0, X1, Y1, Z1);
    if (o.solid) this.solid(x, z, w, d, y, y + h);
  }

  // 可以走的地面（平的）與樓梯（斜坡），用目前變換
  walkFloor(x0, z0, x1, z1, y) { this.walkRamp(x0, z0, x1, z1, y, y, 'z'); }
  walkRamp(x0, z0, x1, z1, ya, yb, axis = 'z') {
    // ya 在 z0（或 x0）那端，yb 在另一端
    const v = this._v, P = [];
    const pts = axis === 'z' ? [[x0, ya, z0], [x1, ya, z0], [x0, yb, z1]] : [[x0, ya, z0], [x0, ya, z1], [x1, yb, z0]];
    for (const p of pts) { v.fromArray(p).applyMatrix4(this.M); P.push([v.x, v.y, v.z]); }
    let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9;
    for (const [a, b] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) { v.set(a, 0, b).applyMatrix4(this.M); bx0 = Math.min(bx0, v.x); bx1 = Math.max(bx1, v.x); bz0 = Math.min(bz0, v.z); bz1 = Math.max(bz1, v.z); }
    // 平面 h = A x + B z + C 通過三點
    const [p, q, r] = P;
    const ux = q[0] - p[0], uz = q[2] - p[2], uh = q[1] - p[1], wx = r[0] - p[0], wz = r[2] - p[2], wh = r[1] - p[1];
    const det = ux * wz - uz * wx || 1e-9;
    const A = (uh * wz - uz * wh) / det, B = (ux * wh - uh * wx) / det, C = p[1] - A * p[0] - B * p[2];
    this.surfaces.push([bx0, bz0, bx1, bz1, A, B, C]);
  }
  // 平面：o 起點，u、v 兩個方向（u×v 為正面），長 lu、lv；tile 有值時照尺寸重複貼圖
  plane(o, u, v, lu, lv, col, reg, tw, th) {
    tw = tw || lu; th = th || lv;
    const nu = Math.max(1, Math.ceil(lu / tw - 1e-6)), nv = Math.max(1, Math.ceil(lv / th - 1e-6));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const s0 = i * tw, s1 = Math.min(lu, (i + 1) * tw), t0 = j * th, t1 = Math.min(lv, (j + 1) * th);
      const P = (s, t) => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t, o[2] + u[2] * s + v[2] * t];
      const us0 = 0, us1 = (s1 - s0) / tw, vt0 = 0, vt1 = (t1 - t0) / th;
      this.quad(P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1), col, reg, [us0, vt0, us1, vt0, us1, vt1, us0, vt1]);
    }
  }
  // 牆（面向 +z），x0..x1、y0..y1，z 深度
  wallZ(x0, y0, x1, y1, z, col, reg, tw, th) { this.plane([x0, y0, z], [1, 0, 0], [0, 1, 0], x1 - x0, y1 - y0, col, reg, tw, th); }
  floorY(x0, z0, x1, z1, y, col, reg, tw, th) { this.plane([x0, y, z1], [1, 0, 0], [0, 0, -1], x1 - x0, z1 - z0, col, reg, tw, th); }
  // 貼一張招牌/海報：中心 (x,y,z) 面向 +z
  decal(x, y, z, w, h, name, col) { this.quad([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], col ?? 0xffffff, this.R(name)); }

  // 方塊：底面中心 (x,y,z)，寬 w(x) 高 h(y) 深 d(z)
  box(x, y, z, w, h, d, col, o = {}) {
    const X0 = x - w / 2, X1 = x + w / 2, Y0 = y, Y1 = y + h, Z0 = z - d / 2, Z1 = z + d / 2;
    this._j = this.jitter && !o.nj ? 1 + (this.rand() - 0.5) * this.jitter : 1;
    const all = o.a ? this.R(o.a) : null;
    const g = k => o[k] ? this.R(o[k]) : all;
    const ct = o.ct ?? col;
    const tile = o.tile; // [tw,th] 側面重複
    const side = (o0, u, v, lu, lv, reg, c) => tile ? this.plane(o0, u, v, lu, lv, c, reg, tile[0], tile[1]) : this.quad(o0, [o0[0] + u[0] * lu, o0[1] + u[1] * lu, o0[2] + u[2] * lu], [o0[0] + u[0] * lu + v[0] * lv, o0[1] + u[1] * lu + v[1] * lv, o0[2] + u[2] * lu + v[2] * lv], [o0[0] + v[0] * lv, o0[1] + v[1] * lv, o0[2] + v[2] * lv], c, reg);
    if (!o.nf) side([X0, Y0, Z1], [1, 0, 0], [0, 1, 0], w, h, g('f'), o.cf ?? col);      // +z 前
    if (!o.nb) side([X1, Y0, Z0], [-1, 0, 0], [0, 1, 0], w, h, g('b'), col);              // -z 後
    if (!o.nr) side([X1, Y0, Z1], [0, 0, -1], [0, 1, 0], d, h, g('s'), col);              // +x
    if (!o.nl) side([X0, Y0, Z0], [0, 0, 1], [0, 1, 0], d, h, g('s'), col);               // -x
    if (!o.nt) this.quad([X0, Y1, Z1], [X1, Y1, Z1], [X1, Y1, Z0], [X0, Y1, Z0], ct, g('t'));
    if (!o.nd) this.quad([X0, Y0, Z0], [X1, Y0, Z0], [X1, Y0, Z1], [X0, Y0, Z1], col, g('t'));
    this._j = 1;
    if (this.edges && !o.ne && Math.min(w, h, d) > 0.03 && Math.max(w, h, d) > 0.12) this.boxEdges(X0, Y0, Z0, X1, Y1, Z1);
    if (o.solid) this.solid(x, z, w, d, y, y + h);
  }
  boxEdges(X0, Y0, Z0, X1, Y1, Z1) {
    const M = this.M, v = this._v;
    v.set(X0, Y0, Z0).applyMatrix4(M); const L = this.chunkAt(v.x, v.z).lines;
    const P = [[X0, Y0, Z0], [X1, Y0, Z0], [X1, Y0, Z1], [X0, Y0, Z1], [X0, Y1, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [X0, Y1, Z1]].map(p => { v.fromArray(p).applyMatrix4(M); return [v.x, v.y, v.z]; });
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) L.push(...P[a], ...P[b]);
  }
  edge(a, b) { const v = this._v; v.fromArray(a).applyMatrix4(this.M); const L = this.chunkAt(v.x, v.z).lines; L.push(v.x, v.y, v.z); v.fromArray(b).applyMatrix4(this.M); L.push(v.x, v.y, v.z); }
  // 由兩點拉一根方柱（電線桿橫擔、欄杆、斜撐）
  beam(a, b, t, col) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
    if (L < 1e-4) return;
    this.push();
    this.t(a[0], a[1], a[2]);
    const dir = new THREE.Vector3(dx, dy, dz).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    this.M.multiply(this._t.makeRotationFromQuaternion(q));
    const e = this.edges; this.edges = false;
    this.box(0, 0, 0, t, L, t, col, { ne: true });
    this.edges = e;
    this.pop();
  }
  // 圓柱（沿 y），可做圓錐（r2）
  cyl(x, y, z, r, h, col, seg = 10, o = {}) {
    const r2 = o.r2 ?? r, reg = o.a ? this.R(o.a) : null;
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      this.quad([x + c0 * r, y, z - s0 * r], [x + c1 * r, y, z - s1 * r], [x + c1 * r2, y + h, z - s1 * r2], [x + c0 * r2, y + h, z - s0 * r2], col, reg, [i / seg, 0, (i + 1) / seg, 0, (i + 1) / seg, 1, i / seg, 1]);
      if (!o.nt) this.tri([x, y + h, z], [x + c0 * r2, y + h, z - s0 * r2], [x + c1 * r2, y + h, z - s1 * r2], o.ct ?? col);
      if (!o.nd) this.tri([x, y, z], [x + c1 * r, y, z - s1 * r], [x + c0 * r, y, z - s0 * r], col);
    }
    if (o.solid) this.solid(x, z, r * 2, r * 2, y, y + h);
  }
  // 低面數圓球
  ball(x, y, z, r, col, seg = 8, sy = 1) {
    const rings = Math.max(3, seg >> 1);
    for (let j = 0; j < rings; j++) {
      const p0 = j / rings * Math.PI, p1 = (j + 1) / rings * Math.PI;
      for (let i = 0; i < seg; i++) {
        const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
        const P = (p, a) => [x + Math.sin(p) * Math.cos(a) * r, y + Math.cos(p) * r * sy, z - Math.sin(p) * Math.sin(a) * r];
        this.quad(P(p0, a0), P(p1, a0), P(p1, a1), P(p0, a1), col);
      }
    }
  }
  // 交叉十字的鏤空貼圖片（樹葉、草）
  cross(x, y, z, w, h, name, col, n = 2) {
    this.use('cut', () => {
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI, c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2;
        this.quad([x - c, y, z + s], [x + c, y, z - s], [x + c, y + h, z - s], [x - c, y + h, z + s], col ?? 0xffffff, this.R(name));
      }
    });
  }
  // 下垂的電線：兩點之間的懸鏈線，用細長交叉片
  wire(a, b, sag, col = 0x1a1a1a, th = 0.014, segs = 12) {
    this.use('cut', () => {
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]);
      }
      for (let i = 0; i < segs; i++) {
        const p = pts[i], q = pts[i + 1];
        this.quad([p[0], p[1] - th, p[2]], [q[0], q[1] - th, q[2]], [q[0], q[1] + th, q[2]], [p[0], p[1] + th, p[2]], col);
        const dx = q[0] - p[0], dz = q[2] - p[2], L = Math.hypot(dx, dz) || 1, nx = -dz / L * th, nz = dx / L * th;
        this.quad([p[0] - nx, p[1], p[2] - nz], [q[0] - nx, q[1], q[2] - nz], [q[0] + nx, q[1], q[2] + nz], [p[0] + nx, p[1], p[2] + nz], col);
      }
    });
  }
  // 碰撞盒（xz 平面），用目前的變換
  solid(x, z, w, d, y0, y1) {
    const v = this._v; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, ya = -1e9, yb = 1e9;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      v.set(x + a * w / 2, y0 ?? 0, z + b * d / 2).applyMatrix4(this.M);
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z);
      if (y0 != null) ya = v.y;
    }
    if (y0 != null) { v.set(x, y1, z).applyMatrix4(this.M); yb = v.y; if (yb < ya) [ya, yb] = [yb, ya]; }
    this.colliders.push([x0, z0, x1, z1, ya, yb]);
  }
  finish(mats) {
    const out = [];
    for (const [key, c] of this.chunks) {
      if (c.o.n) { const m = c.o.mesh(mats.o); m.name = 'chunk ' + key; out.push(m); }
      if (c.cut.n) out.push(c.cut.mesh(mats.cut));
      if (c.glass.n) { const m = c.glass.mesh(mats.glass); m.renderOrder = 2; out.push(m); }
      if (c.lines.length) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.lines, 3)); g.computeBoundingSphere();
        const l = new THREE.LineSegments(g, mats.line); l.matrixAutoUpdate = false; l.name = 'edges'; out.push(l);
      }
    }
    return out;
  }
  stats() { let t = 0, l = 0; for (const c of this.chunks.values()) { t += c.o.tris + c.cut.tris + c.glass.tris; l += c.lines.length / 6; } return { tris: t, lines: l, chunks: this.chunks.size }; }
}
