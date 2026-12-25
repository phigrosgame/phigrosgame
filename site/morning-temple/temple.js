// 浮空廟宇「晨光宮」：台式三川殿＋廟埕，坐在一座浮在雲上的島上。全部原創。
// 座標：廟面向 +z，地面 y=0，單位公尺。
let rnd;
function seed(a) { rnd = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = (a, b) => a + rnd() * (b - a);
const pick = a => a[Math.floor(rnd() * a.length)];
const TAU = Math.PI * 2;

const COL = {
  red: 0xc0281e, dred: 0x7a1410, gold: 0xe8b54a, gold2: 0xffd77a, teal: 0x1d7a6b, blue: 0x1f4f8f, green: 0x3f8a3a,
  tile: 0xf0a43a, tile2: 0xd9822b, stone: 0x9a958b, dstone: 0x6f7472, bronze: 0x6b5530, white: 0xf6efe0, black: 0x1b1b1b,
};

// ---------- 通用造型 ----------
function frame(t) {
  let up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let n = cross(t, up); n = norm(n); const bnm = cross(t, n);
  return [n, bnm];
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
// 沿折線的管子，r 可以是數字或每點半徑陣列
function tube(b, pts, r, col, seg = 8, o = {}) {
  const rings = [];
  for (let i = 0; i < pts.length; i++) {
    const t = norm(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]));
    const [n, m] = frame(t); const rr = Array.isArray(r) ? r[i] : r;
    const ring = [];
    for (let k = 0; k < seg; k++) { const a = k / seg * TAU, c = Math.cos(a) * rr, s = Math.sin(a) * rr; ring.push([pts[i][0] + n[0] * c + m[0] * s, pts[i][1] + n[1] * c + m[1] * s, pts[i][2] + n[2] * c + m[2] * s]); }
    rings.push(ring);
  }
  const cols = Array.isArray(col) ? col : null;
  for (let i = 0; i < pts.length - 1; i++) {
    const ctr = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2, (pts[i][2] + pts[i + 1][2]) / 2];
    for (let k = 0; k < seg; k++) {
      const k2 = (k + 1) % seg;
      const cc = cols ? cols[i % cols.length] : (o.belly && (k === Math.floor(seg * 0.75) || k === Math.floor(seg * 0.75) - 1) ? o.belly : col);
      b.quadOut(rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k], ctr, cc, o.reg ? b.R(o.reg) : null);
    }
  }
  if (o.capEnd) { const e = pts.length - 1, ctr = pts[e - 1]; for (let k = 0; k < seg; k++) b.triOut(pts[e], rings[e][k], rings[e][(k + 1) % seg], ctr, o.capCol ?? col); }
  if (o.capStart) { const ctr = pts[1]; for (let k = 0; k < seg; k++) b.triOut(pts[0], rings[0][k], rings[0][(k + 1) % seg], ctr, o.capCol ?? col); }
}
// 凹凸不平的圓球（葉團、石頭）
function blob(b, x, y, z, r, col, seg = 7, bump = 0.18, sy = 1) {
  const rings = Math.max(3, seg >> 1), ofs = rnd() * 10;
  const P = (p, a) => { const k = 1 + bump * Math.sin(a * 3 + ofs) * Math.sin(p * 2.3 + ofs); return [x + Math.sin(p) * Math.cos(a) * r * k, y + Math.cos(p) * r * k * sy, z - Math.sin(p) * Math.sin(a) * r * k]; };
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const p0 = j / rings * Math.PI, p1 = (j + 1) / rings * Math.PI, a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU;
    b.quadOut(P(p0, a0), P(p1, a0), P(p1, a1), P(p0, a1), [x, y, z], col);
  }
}
function lantern(b, x, y, z, r = 0.32, h = 0.55) {
  b.cyl(x, y, z, 0.02, 0.35, COL.black, 5, { nt: true, nd: true });
  b.cyl(x, y - 0.06, z, r * 0.55, 0.06, COL.gold, 12);
  const n = 7; // 燈籠鼓起來的弧形
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, r0 = r * (0.62 + 0.38 * Math.sin(t0 * Math.PI)), r1 = r * (0.62 + 0.38 * Math.sin(t1 * Math.PI));
    b.cyl(x, y - 0.06 - h * t1, z, r1, h / n, COL.red, 16, { r2: r0, nt: true, nd: true, a: 'lanternTxt' });
  }
  b.cyl(x, y - 0.12 - h, z, r * 0.55, 0.06, COL.gold, 12);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.beam([x + Math.cos(a) * 0.05, y - 0.12 - h, z + Math.sin(a) * 0.05], [x + Math.cos(a) * 0.07, y - 0.5 - h, z + Math.sin(a) * 0.07], 0.012, COL.gold2); }
  b.ball(x, y - 0.14 - h, z, 0.05, COL.gold, 8);
}
function flame(b, x, y, z, s = 1) { b.cyl(x, y, z, 0.025 * s, 0.06 * s, 0xffe066, 6, { r2: 0.002 }); b.cyl(x, y, z, 0.012 * s, 0.035 * s, 0xffffff, 5, { r2: 0.001 }); }
function candle(b, x, y, z, h = 0.35) { b.cyl(x, y, z, 0.07, 0.04, COL.gold, 10); b.cyl(x, y + 0.04, z, 0.035, h, 0xd62828, 10); flame(b, x, y + 0.04 + h, z); }
function fruitPlate(b, x, y, z) {
  b.cyl(x, y, z, 0.16, 0.03, COL.gold, 14); b.cyl(x, y + 0.03, z, 0.06, 0.06, COL.gold, 10, { r2: 0.04 });
  const fc = [0xff8c1a, 0xffa31a, 0xe63946, 0x8ac926, 0xffd60a];
  const y0 = y + 0.09; let k = 0;
  for (let l = 0; l < 3; l++) { const n = [6, 3, 1][l], rr = [0.11, 0.06, 0][l]; for (let i = 0; i < n; i++) { const a = i / n * TAU + l; b.ball(x + Math.cos(a) * rr, y0 + 0.05 + l * 0.075, z + Math.sin(a) * rr, 0.05, fc[(k++) % 5], 10); } }
}

// ---------- 屋頂 ----------
// 兩坡屋頂：x0..x1，前簷 zf、後簷 zb、屋脊 zr、簷高 ye、脊高 yr，翹角 lift
function roofSurfY(o, x, t) {
  const hw = (o.x1 - o.x0) / 2, u = Math.abs(x - (o.x0 + o.x1) / 2) / hw;
  return o.ye + (o.yr - o.ye) * Math.pow(t, 1.7) + o.lift * Math.pow(u, 4) * Math.pow(1 - t, 2);
}
function roof(b, o) {
  const nx = Math.ceil((o.x1 - o.x0) / 0.5), nt = 14;
  for (const side of [1, -1]) {
    const ze = side > 0 ? o.zf : o.zb;
    const Z = (x, t) => { const hw = (o.x1 - o.x0) / 2, u = Math.abs(x - (o.x0 + o.x1) / 2) / hw; const zEave = ze + side * 0.6 * Math.pow(u, 5); return zEave + (o.zr - zEave) * t; };
    const Pt = (x, t, lift = 0) => [x, roofSurfY(o, x, t) + lift, Z(x, t)];
    // 底層板瓦
    for (let i = 0; i < nx; i++) for (let j = 0; j < nt; j++) {
      const xa = o.x0 + (o.x1 - o.x0) * i / nx, xb = o.x0 + (o.x1 - o.x0) * (i + 1) / nx, ta = j / nt, tb = (j + 1) / nt;
      b.quadOut(Pt(xa, ta), Pt(xb, ta), Pt(xb, tb), Pt(xa, tb), [(xa + xb) / 2, -50, o.zr], 0xffffff, b.R('roofBase'));
    }
    // 底面（簷下）
    for (let i = 0; i < nx; i++) { const xa = o.x0 + (o.x1 - o.x0) * i / nx, xb = o.x0 + (o.x1 - o.x0) * (i + 1) / nx; b.quadOut(Pt(xa, 0, -0.18), Pt(xb, 0, -0.18), Pt(xb, 0.25, -0.18), Pt(xa, 0.25, -0.18), [(xa + xb) / 2, 50, o.zr], COL.teal); }
    // 簷口封板（金色彩繪帶）
    for (let i = 0; i < nx; i++) { const xa = o.x0 + (o.x1 - o.x0) * i / nx, xb = o.x0 + (o.x1 - o.x0) * (i + 1) / nx; b.quad(Pt(xa, 0, -0.18), Pt(xb, 0, -0.18), Pt(xb, 0, 0.02), Pt(xa, 0, 0.02), COL.gold, b.R('bracketRed')); }
    // 筒瓦：一排一排的管子
    const step = o.tileStep ?? 0.3;
    for (let x = o.x0 + step / 2; x < o.x1; x += step) {
      const pts = []; for (let j = 0; j <= nt; j++) pts.push(Pt(x, j / nt * 0.97, 0.07));
      const c = (Math.round((x - o.x0) / step) % 7 === 0) ? COL.tile2 : COL.tile;
      tube(b, pts, 0.075, c, 6);
      // 瓦當（圓形瓦頭）
      const e = pts[0], n2 = pts[1];
      const d = norm(sub(e, n2)); const [n, m] = frame(d);
      for (let k = 0; k < 10; k++) { const a0 = k / 10 * TAU, a1 = (k + 1) / 10 * TAU; const P = a => [e[0] + d[0] * 0.03 + (n[0] * Math.cos(a) + m[0] * Math.sin(a)) * 0.1, e[1] + d[1] * 0.03 + (n[1] * Math.cos(a) + m[1] * Math.sin(a)) * 0.1, e[2] + d[2] * 0.03 + (n[2] * Math.cos(a) + m[2] * Math.sin(a)) * 0.1]; b.triOut([e[0] + d[0] * 0.04, e[1] + d[1] * 0.04, e[2] + d[2] * 0.04], P(a0), P(a1), n2, COL.gold); }
      // 滴水（三角瓦）
      b.triOut([x - step / 2 + 0.02, e[1] - 0.04, e[2]], [x + step / 2 - 0.02, e[1] - 0.04, e[2]], [x, e[1] - 0.2, e[2] + side * 0.04], [x, e[1], e[2] - side], COL.tile2);
    }
    // 垂脊（兩端斜下的脊）
    for (const xe of [o.x0 + 0.1, o.x1 - 0.1]) {
      const pts = []; for (let j = 0; j <= nt; j++) pts.push(Pt(xe, j / nt, 0.22));
      tube(b, pts, 0.16, COL.white, 6, { reg: null });
      for (let j = 1; j < nt; j += 2) b.ball(pts[j][0], pts[j][1] + 0.18, pts[j][2], 0.09, pick([0xe63946, 0x2a9d8f, 0xffd166, 0x3a86ff]), 8);
      // 垂脊尾端捲起
      const e = pts[0]; tube(b, [e, [e[0], e[1] + 0.25, e[2] + side * 0.35], [e[0], e[1] + 0.65, e[2] + side * 0.45]], [0.16, 0.12, 0.05], COL.white, 6, { capEnd: true });
    }
  }
  // 山花（兩側三角牆）
  for (const [xe, dir] of [[o.x0 + 0.15, -1], [o.x1 - 0.15, 1]]) {
    const n = 10;
    for (let j = 0; j < n; j++) {
      const ta = j / n, tb = (j + 1) / n;
      const ya = roofSurfY(o, xe, ta), yb = roofSurfY(o, xe, tb);
      const zfA = o.zf + (o.zr - o.zf) * ta, zfB = o.zf + (o.zr - o.zf) * tb, zbA = o.zb + (o.zr - o.zb) * ta, zbB = o.zb + (o.zr - o.zb) * tb;
      const yBase = o.ye - 0.2;
      b.quad([xe, yBase, zfA], [xe, yBase, zfB], [xe, yb, zfB], [xe, ya, zfA], 0xffffff, b.R('gable'), [ta / 2, 0, tb / 2, 0, tb / 2, (yb - yBase) / (o.yr - yBase), ta / 2, (ya - yBase) / (o.yr - yBase)]);
      b.quad([xe, yBase, zbB], [xe, yBase, zbA], [xe, ya, zbA], [xe, yb, zbB], 0xffffff, b.R('gable'), [1 - tb / 2, 0, 1 - ta / 2, 0, 1 - ta / 2, (ya - yBase) / (o.yr - yBase), 1 - tb / 2, (yb - yBase) / (o.yr - yBase)]);
    }
  }
  ridge(b, o);
}
// 正脊＋燕尾＋剪黏裝飾
function ridge(b, o) {
  const y = o.yr + 0.05, z = o.zr, x0 = o.x0 + 0.3, x1 = o.x1 - 0.3;
  const H = o.ridgeH ?? 0.75;
  b.rbox((x0 + x1) / 2, y, z, x1 - x0, H, 0.5, COL.white, 0.06);
  // 脊身彩帶與剪黏花
  for (const s of [1, -1]) {
    b.box((x0 + x1) / 2, y + H * 0.15, z + s * 0.255, x1 - x0 - 0.2, H * 0.18, 0.02, COL.blue, { ne: true, nj: true });
    b.box((x0 + x1) / 2, y + H * 0.62, z + s * 0.255, x1 - x0 - 0.2, H * 0.06, 0.02, COL.gold, { ne: true, nj: true });
    for (let x = x0 + 0.35; x < x1 - 0.3; x += 0.42) {
      const cx = x, cy = y + H * 0.43, cz = z + s * 0.28;
      const fc = pick([0xe63946, 0xff8fab, 0xffd166, 0x8338ec, 0x06d6a0]);
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; b.ball(cx + Math.cos(a) * 0.07, cy + Math.sin(a) * 0.07, cz, 0.045, fc, 6); }
      b.ball(cx, cy, cz + s * 0.02, 0.04, COL.gold2, 6);
      b.beam([cx + 0.1, cy - 0.05, cz], [cx + 0.2, cy + 0.03, cz], 0.025, 0x4caf50);
    }
  }
  b.box((x0 + x1) / 2, y + H, z, x1 - x0 + 0.1, 0.08, 0.56, COL.gold, { ne: true });
  // 燕尾：兩端往外往上翹、尾端分叉
  for (const dir of [-1, 1]) {
    const xe = dir > 0 ? x1 : x0;
    const pts = [], rs = [];
    for (let i = 0; i <= 12; i++) { const s = i / 12; pts.push([xe + dir * s * 1.7, y + H * 0.5 + 1.9 * Math.pow(s, 2.4), z]); rs.push(0.32 * (1 - 0.6 * s)); }
    tube(b, pts, rs, COL.white, 10);
    for (let i = 1; i < 12; i += 2) b.ball(pts[i][0], pts[i][1] + rs[i] * 0.7, pts[i][2] + 0.18, 0.06, pick([0xe63946, 0xffd166, 0x2a9d8f]), 6);
    const e = pts[12];
    for (const zz of [-1, 1]) tube(b, [e, [e[0] + dir * 0.35, e[1] + 0.35, e[2] + zz * 0.2], [e[0] + dir * 0.55, e[1] + 0.75, e[2] + zz * 0.34]], [0.13, 0.08, 0.025], COL.white, 8, { capEnd: true });
  }
  if (o.dragons) dragons(b, (x0 + x1) / 2, y + H + 0.04, z, (x1 - x0) / 2 - 0.4);
  else if (o.phoenix) { phoenix(b, (x0 + x1) / 2 - 0.6, y + H + 0.04, z, 1); phoenix(b, (x0 + x1) / 2 + 0.6, y + H + 0.04, z, -1); }
}
// 雙龍搶珠（剪黏風格：一節一節的鱗片色塊）
function dragons(b, xc, y, z, L) {
  // 寶珠＋火焰
  b.ball(xc, y + 0.95, z, 0.32, 0xff9f1c, 14);
  b.ball(xc, y + 0.95, z, 0.2, 0xffe066, 10);
  for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; b.push(); b.t(xc + Math.cos(a) * 0.3, y + 0.95 + Math.sin(a) * 0.3, z); b.rz(a - Math.PI / 2); b.cyl(0, 0, 0, 0.09, 0.35, 0xff3b1f, 7, { r2: 0.005 }); b.pop(); }
  b.cyl(xc, y, z, 0.08, 0.6, COL.gold, 8, { r2: 0.05 });
  b.cyl(xc, y, z, 0.25, 0.12, COL.gold, 12, { r2: 0.14 });
  for (const dir of [-1, 1]) {
    const N = 40, pts = [], rs = [], cols = [];
    for (let i = 0; i <= N; i++) {
      const s = i / N;
      pts.push([xc + dir * (0.75 + s * L), y + 0.55 + 0.45 * Math.sin(s * Math.PI * 2.6 + 0.6) * (1 - s * 0.4), z + 0.22 * Math.sin(s * Math.PI * 3.3)]);
      rs.push(0.2 * (1 - 0.82 * Math.pow(s, 1.2)) + 0.02);
      cols.push(i % 2 ? 0x1f9e6e : 0x2bb07f);
    }
    tube(b, pts, rs, cols, 10, { capEnd: true, belly: 0xffd166 });
    // 背鰭
    for (let i = 2; i < N; i += 2) {
      const p = pts[i], q = pts[i + 1], up = rs[i];
      b.triOut([p[0], p[1] + up * 0.8, p[2]], [q[0], q[1] + up * 0.8, q[2]], [(p[0] + q[0]) / 2, p[1] + up * 0.8 + 0.14 * (1 - i / N) + 0.04, (p[2] + q[2]) / 2], [p[0], p[1], p[2] + 0.5], i % 4 ? 0xe63946 : 0xffb703);
    }
    // 腳和爪
    for (const i of [8, 22]) { const p = pts[i]; for (const zz of [-1, 1]) { const f = [p[0] + dir * 0.1, y + 0.05, p[2] + zz * 0.25]; b.beam(p, f, 0.06, 0x1f9e6e); for (let k = -1; k <= 1; k++) b.beam(f, [f[0] + dir * 0.08 + k * 0.03, f[1] - 0.03, f[2] + zz * 0.06], 0.02, COL.gold); } }
    // 頭
    const h = pts[0], hx = h[0] - dir * 0.12;
    b.push(); b.t(hx, h[1], h[2]); if (dir > 0) b.ry(Math.PI);
    b.rbox(0.12, -0.12, 0, 0.42, 0.26, 0.3, 0x2bb07f, 0.06);           // 上顎
    b.rbox(0.14, -0.22, 0, 0.34, 0.08, 0.24, 0x1f9e6e, 0.03);          // 下顎
    b.box(0.3, -0.14, 0, 0.04, 0.02, 0.26, 0xffffff, { ne: true });    // 牙
    b.ball(0.33, -0.05, 0, 0.05, 0xe63946, 8);                          // 鼻
    for (const zz of [-1, 1]) {
      b.ball(0.02, 0.06, zz * 0.12, 0.06, 0xffffff, 8); b.ball(0.05, 0.07, zz * 0.15, 0.03, COL.black, 6);
      b.beam([-0.05, 0.1, zz * 0.08], [-0.35, 0.38, zz * 0.18], 0.035, COL.gold);           // 角
      b.beam([-0.25, 0.28, zz * 0.15], [-0.32, 0.42, zz * 0.08], 0.025, COL.gold);
      tube(b, [[0.32, -0.1, zz * 0.1], [0.5, -0.05, zz * 0.3], [0.62, 0.12, zz * 0.42], [0.66, 0.3, zz * 0.4]], 0.012, COL.gold2, 4); // 龍鬚
      for (let k = 0; k < 4; k++) b.beam([-0.1, 0.0 - k * 0.04, zz * 0.14], [-0.38, -0.08 - k * 0.07, zz * 0.24], 0.03, 0xe63946); // 鬃毛
    }
    b.pop();
  }
}
function phoenix(b, x, y, z, dir) {
  b.push(); b.t(x, y, z); if (dir < 0) b.ry(Math.PI);
  blob(b, 0, 0.35, 0, 0.18, 0xe63946, 10, 0.05, 0.8);
  tube(b, [[0.12, 0.42, 0], [0.22, 0.6, 0], [0.3, 0.72, 0]], [0.08, 0.06, 0.05], 0xe63946, 8, { capEnd: true });
  b.ball(0.32, 0.74, 0, 0.07, 0xff8fab, 8); b.cyl(0.38, 0.72, 0, 0.02, 0.08, COL.gold, 5, { r2: 0.002 });
  for (let k = 0; k < 7; k++) { const a = -0.3 - k * 0.18; tube(b, [[-0.1, 0.35, 0], [-0.1 + Math.cos(a) * 0.4, 0.35 + Math.sin(a) * 0.15 + 0.1, (k - 3) * 0.05], [-0.1 + Math.cos(a) * 0.85, 0.35 + Math.sin(a) * 0.5 + 0.35, (k - 3) * 0.1]], [0.03, 0.04, 0.012], [0xffd166, 0x06d6a0, 0x3a86ff, 0xe63946][k % 4], 5); }
  for (const zz of [-1, 1]) b.triOut([0, 0.4, zz * 0.12], [-0.25, 0.5, zz * 0.35], [0.1, 0.65, zz * 0.3], [0, 0.4, 0], 0xffd166);
  b.pop();
}

// ---------- 建築部件 ----------
function column(b, x, z, y0, h, dragon) {
  b.cyl(x, y0, z, 0.42, 0.22, COL.dstone, 8);
  b.cyl(x, y0 + 0.22, z, 0.36, 0.25, COL.stone, 16, { r2: 0.3 });
  if (dragon) {
    b.cyl(x, y0 + 0.47, z, 0.27, h - 0.47, 0x8a8f8c, 20);
    // 盤在柱子上的石龍
    const pts = [], rs = [], N = 70;
    for (let i = 0; i <= N; i++) { const s = i / N, a = s * TAU * 2.2 + (x > 0 ? 0 : Math.PI); pts.push([x + Math.cos(a) * 0.34, y0 + 0.6 + s * (h - 1.1), z + Math.sin(a) * 0.34]); rs.push(0.09 + 0.08 * Math.sin(Math.min(1, s * 1.2) * Math.PI)); }
    tube(b, pts, rs, 0x9aa09c, 8);
    pts.reverse();
    const hd = pts[0];
    b.rbox(hd[0], hd[1] - 0.12, hd[2] + 0.1, 0.26, 0.24, 0.36, 0x9aa09c, 0.06);
    b.ball(hd[0], hd[1] + 0.05, hd[2] + 0.3, 0.06, 0x707572, 8);
    for (const s of [-1, 1]) b.beam([hd[0] + s * 0.08, hd[1] + 0.08, hd[2]], [hd[0] + s * 0.2, hd[1] + 0.35, hd[2] - 0.15], 0.03, 0x707572);
    for (let i = 0; i < 12; i++) { const a = R(0, TAU); blob(b, x + Math.cos(a) * 0.32, y0 + R(0.8, h - 0.6), z + Math.sin(a) * 0.32, R(0.08, 0.14), 0x9aa09c, 6, 0.3); } // 雲
  } else {
    b.cyl(x, y0 + 0.47, z, 0.25, h - 0.47, COL.red, 20, { a: 'redLacquer' });
  }
  b.cyl(x, y0 + h - 0.2, z, 0.3, 0.2, COL.gold, 16);
  b.rbox(x, y0 + h, z, 0.6, 0.3, 0.6, 0xffffff, 0.04, { a: 'bracket' });
}
// 斗拱：一層層往外挑的木件
function bracketSet(b, x, y, z, dir, rows = 3) {
  b.push(); b.t(x, y, z); if (dir) b.ry(dir);
  for (let r = 0; r < rows; r++) {
    const yy = r * 0.22, len = 0.45 + r * 0.28;
    b.rbox(0, yy, len / 2 - 0.1, 0.16, 0.13, len, 0xffffff, 0.02, { a: r % 2 ? 'bracketRed' : 'bracket' });     // 往外挑
    b.rbox(0, yy + 0.06, len - 0.12, 0.62 - r * 0.08, 0.1, 0.13, 0xffffff, 0.02, { a: 'bracketRed' });          // 橫拱
    for (const s of [-1, 0, 1]) b.rbox(s * (0.28 - r * 0.04), yy + 0.13, len - 0.12, 0.13, 0.09, 0.13, COL.teal, 0.02); // 斗
    b.ball(0, yy + 0.06, len + 0.02, 0.045, COL.gold, 6);
  }
  b.pop();
}
// 紅門：滿滿的金色門釘＋門環
function doorLeaf(b, w, h, studs = 7) {
  b.rbox(0, 0, 0, w, h, 0.1, 0xffffff, 0.02, { a: 'door' });
  const nr = Math.round(studs * h / w * 0.8), dx = w / (studs + 1), dy = h / (nr + 1);
  for (let i = 1; i <= studs; i++) for (let j = 1; j <= nr; j++) b.ball(-w / 2 + i * dx, j * dy, 0.06, Math.min(0.045, dx * 0.28), COL.gold, 8, 0.7);
  for (const s of [1]) { b.cyl(w / 2 - 0.12, h * 0.5 - 0.1, 0.07, 0.09, 0.03, COL.gold, 12); tube(b, [[w / 2 - 0.12, h * 0.5 - 0.1, 0.1], [w / 2 - 0.2, h * 0.5 - 0.22, 0.1], [w / 2 - 0.12, h * 0.5 - 0.3, 0.1], [w / 2 - 0.04, h * 0.5 - 0.22, 0.1], [w / 2 - 0.12, h * 0.5 - 0.1, 0.1]], 0.015, COL.gold2, 6); }
}
// 竹節圓窗
function roundWindow(b, x, y, z, r) {
  const N = 28;
  for (let i = 0; i < N; i++) { const a0 = i / N * TAU, a1 = (i + 1) / N * TAU; b.beam([x + Math.cos(a0) * r, y + Math.sin(a0) * r, z], [x + Math.cos(a1) * r, y + Math.sin(a1) * r, z], 0.12, COL.dstone); }
  for (let k = -3; k <= 3; k++) { const xx = x + k * r / 4, hh = Math.sqrt(Math.max(0, r * r - (xx - x) ** 2)); b.cyl(xx, y - hh, z, 0.04, hh * 2, 0x5d8f53, 8); for (let j = -2; j <= 2; j++) b.cyl(xx, y + j * hh * 0.4 - 0.02, z, 0.05, 0.04, 0x4a7a40, 8); }
}
function stoneLion(b, x, z, dir) {
  b.push(); b.t(x, 0, z); b.ry(dir);
  b.rbox(0, 0, 0, 1.0, 0.7, 1.1, 0xffffff, 0.05, { a: 'stoneCarve' });
  b.rbox(0, 0.7, 0, 1.06, 0.08, 1.16, COL.dstone, 0.03);
  const S = 0x9aa09c;
  b.push(); b.t(0, 0.78, 0);
  blob(b, 0, 0.45, -0.15, 0.36, S, 10, 0.1, 1.1);              // 身體
  blob(b, 0, 0.92, 0.12, 0.33, S, 12, 0.08);                    // 頭
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; blob(b, Math.cos(a) * 0.32, 0.92 + Math.sin(a) * 0.32, 0.02, 0.1, 0x8a8f8c, 6, 0.25); } // 捲毛
  for (const s of [-1, 1]) { b.ball(s * 0.12, 1.0, 0.4, 0.07, 0xffffff, 8); b.ball(s * 0.12, 1.0, 0.45, 0.035, COL.black, 6); b.rbox(s * 0.16, 0, 0.18, 0.16, 0.5, 0.18, S, 0.05); b.ball(s * 0.16, 0.02, 0.3, 0.1, S, 8); }
  b.rbox(0, 0.72, 0.38, 0.3, 0.12, 0.12, 0xb5bab7, 0.04);       // 嘴
  b.ball(0, 0.85, 0.44, 0.06, 0x707572, 8);
  b.ball(dir > 0 ? 0.3 : -0.3, 0.12, 0.3, 0.14, 0xb5bab7, 10);  // 腳下的繡球
  b.pop(); b.pop();
  b.solid(x, z, 1.1, 1.2);
}
function stoneLanternTower(b, x, z) {
  b.rbox(x, 0, z, 0.7, 0.2, 0.7, COL.dstone, 0.03);
  b.cyl(x, 0.2, z, 0.12, 1.0, COL.stone, 10);
  b.rbox(x, 1.2, z, 0.5, 0.1, 0.5, COL.stone, 0.02);
  b.rbox(x, 1.3, z, 0.4, 0.42, 0.4, COL.stone, 0.03);
  b.box(x, 1.36, z, 0.42, 0.28, 0.2, 0xffd166, { ne: true });
  b.cyl(x, 1.72, z, 0.45, 0.2, COL.dstone, 4, { r2: 0.05 });
  b.ball(x, 1.95, z, 0.07, COL.stone, 8);
  b.solid(x, z, 0.7, 0.7);
}
function banyan(b, x, z, s = 1) {
  // 樹幹：幾根扭在一起的管子
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * TAU, pts = [], rs = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([x + Math.cos(a + t * 1.8) * 0.25 * s * (1 - t * 0.5) + Math.sin(t * 3) * 0.1, t * 3.2 * s, z + Math.sin(a + t * 1.8) * 0.25 * s * (1 - t * 0.5)]); rs.push(0.22 * s * (1 - t * 0.55)); }
    tube(b, pts, rs, 0xffffff, 8, { reg: 'bark' });
  }
  // 大枝
  const tips = [];
  for (let k = 0; k < 7; k++) {
    const a = k / 7 * TAU + R(-0.3, 0.3), L = R(2.2, 3.4) * s;
    const p0 = [x, 2.8 * s, z], p1 = [x + Math.cos(a) * L * 0.5, (3.6 + R(0, 0.8)) * s, z + Math.sin(a) * L * 0.5], p2 = [x + Math.cos(a) * L, (4.0 + R(-0.4, 0.8)) * s, z + Math.sin(a) * L];
    tube(b, [p0, p1, p2], [0.16 * s, 0.1 * s, 0.05 * s], 0xffffff, 7, { reg: 'bark' });
    tips.push(p1, p2);
    // 氣根
    for (let r = 0; r < 4; r++) { const t = R(0.3, 0.9), px = p0[0] + (p2[0] - p0[0]) * t, py = p0[1] + (p2[1] - p0[1]) * t, pz = p0[2] + (p2[2] - p0[2]) * t, L2 = R(0.8, py - 0.4); tube(b, [[px, py, pz], [px + R(-0.05, 0.05), py - L2 / 2, pz], [px, py - L2, pz]], 0.012 * s + 0.006, 0x7a6450, 4); }
  }
  // 葉團：很多凹凸的小球，一團一團
  const greens = [0x3f8a3a, 0x4f9a42, 0x2f7a32, 0x5aa84a, 0x367f35, 0x66b552];
  for (const t of tips) for (let i = 0; i < 34; i++) blob(b, t[0] + R(-1.1, 1.1) * s, t[1] + R(-0.2, 0.9) * s, t[2] + R(-1.1, 1.1) * s, R(0.28, 0.5) * s, pick(greens), 6, 0.22);
  for (let i = 0; i < 60; i++) { const a = R(0, TAU), r = R(0, 2.8) * s; blob(b, x + Math.cos(a) * r, (4.4 + R(0, 1.3)) * s, z + Math.sin(a) * r, R(0.35, 0.6) * s, pick(greens), 6, 0.22); }
  b.solid(x, z, 0.8 * s, 0.8 * s);
}
function flowerPot(b, x, z, col) {
  b.cyl(x, 0, z, 0.2, 0.32, col ?? pick([0x2f5d8a, 0xb5582f, 0x6b4f3a]), 12, { r2: 0.26 });
  const fc = pick([0xffd60a, 0xffb703, 0xff8fab, 0xe63946, 0xffffff]);
  for (let i = 0; i < 9; i++) { const a = R(0, TAU), r = R(0, 0.18); b.ball(x + Math.cos(a) * r, 0.42 + R(0, 0.12), z + Math.sin(a) * r, 0.06, fc, 7); }
  for (let i = 0; i < 10; i++) { const a = R(0, TAU); b.beam([x, 0.3, z], [x + Math.cos(a) * 0.25, 0.42, z + Math.sin(a) * 0.25], 0.03, 0x3f8a3a); }
}
function incenseBurner(b, x, z) {
  b.rbox(x, 0, z, 1.6, 0.35, 1.6, 0xffffff, 0.05, { a: 'stoneCarve' });
  b.rbox(x, 0.35, z, 1.7, 0.08, 1.7, COL.dstone, 0.03);
  const y = 0.43;
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5; tube(b, [[x + Math.cos(a) * 0.5, y, z + Math.sin(a) * 0.5], [x + Math.cos(a) * 0.55, y + 0.25, z + Math.sin(a) * 0.55], [x + Math.cos(a) * 0.45, y + 0.5, z + Math.sin(a) * 0.45]], [0.09, 0.07, 0.08], COL.bronze, 8); b.ball(x + Math.cos(a) * 0.5, y + 0.02, z + Math.sin(a) * 0.5, 0.1, COL.bronze, 8); }
  b.cyl(x, y + 0.5, z, 0.48, 0.55, 0xffffff, 24, { r2: 0.62, a: 'bronze' });
  b.cyl(x, y + 1.05, z, 0.66, 0.08, COL.bronze, 24);
  for (const s of [-1, 1]) tube(b, [[x + s * 0.6, y + 1.0, z], [x + s * 0.85, y + 1.2, z], [x + s * 0.85, y + 1.45, z], [x + s * 0.62, y + 1.12, z]], 0.05, COL.bronze, 8); // 耳
  b.cyl(x, y + 1.13, z, 0.6, 0.05, 0x6a5a40, 24); // 香灰
  for (let i = 0; i < 40; i++) { const a = R(0, TAU), r = R(0, 0.5), hx = x + Math.cos(a) * r, hz = z + Math.sin(a) * r, h = R(0.2, 0.45); b.beam([hx, y + 1.16, hz], [hx + R(-0.03, 0.03), y + 1.16 + h, hz + R(-0.03, 0.03)], 0.012, 0xc23b22); b.ball(hx, y + 1.16 + h, hz, 0.01, 0xff7a1a, 4); }
  // 爐頂：小屋頂＋寶珠（架在四根柱上）
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + Math.PI / 4; b.cyl(x + Math.cos(a) * 0.5, y + 1.1, z + Math.sin(a) * 0.5, 0.035, 0.75, COL.bronze, 8); }
  b.cyl(x, y + 1.85, z, 0.95, 0.12, COL.bronze, 4, { r2: 0.9 });
  b.push(); b.t(x, 0, z); b.ry(Math.PI / 4);
  b.cyl(0, y + 1.97, 0, 0.9, 0.45, 0xffffff, 4, { r2: 0.15, a: 'bronze' });
  b.pop();
  b.ball(x, y + 2.52, z, 0.14, COL.gold, 12);
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; tube(b, [[x + Math.cos(a) * 0.9, y + 1.95, z + Math.sin(a) * 0.9], [x + Math.cos(a) * 1.05, y + 2.05, z + Math.sin(a) * 1.05], [x + Math.cos(a) * 1.08, y + 2.25, z + Math.sin(a) * 1.08]], [0.05, 0.04, 0.015], COL.bronze, 6, { capEnd: true }); }
  b.solid(x, z, 1.7, 1.7);
  return [x, y + 1.6, z];
}
function goldFurnace(b, x, z) { // 金爐（燒金紙的小塔）
  b.rbox(x, 0, z, 1.3, 0.3, 1.3, COL.dstone, 0.04);
  b.rbox(x, 0.3, z, 1.0, 1.3, 1.0, 0xffffff, 0.05, { a: 'stoneBlock' });
  b.box(x, 0.55, z + 0.5, 0.42, 0.5, 0.02, 0x2b1a12, { ne: true });
  b.box(x, 0.56, z + 0.505, 0.38, 0.2, 0.02, 0xff7a1a, { ne: true });
  for (let k = 0; k < 3; k++) { const y = 1.6 + k * 0.7, w = 1.25 - k * 0.25; b.push(); b.t(x, 0, z); b.ry(Math.PI / 4); b.cyl(0, y, 0, w * 0.75, 0.32, COL.tile, 4, { r2: w * 0.35 }); b.pop(); b.rbox(x, y + 0.32, z, w * 0.55, 0.38, w * 0.55, COL.red, 0.03); }
  b.cyl(x, 3.7, z, 0.12, 0.5, COL.gold, 8, { r2: 0.02 });
  b.solid(x, z, 1.3, 1.3);
}
function flagpole(b, x, z, tex) {
  b.rbox(x, 0, z, 0.6, 0.3, 0.6, COL.dstone, 0.03);
  b.cyl(x, 0.3, z, 0.06, 7.5, COL.red, 10, { r2: 0.04 });
  b.ball(x, 7.85, z, 0.1, COL.gold, 10);
  b.push(); b.t(x, 4.0, z);
  const W = 0.9, H = 3.2, n = 10;
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, w0 = Math.sin(t0 * 5) * 0.12, w1 = Math.sin(t1 * 5) * 0.12; b.use('cut', () => b.quad([t0 * W + 0.06, 0, w0], [t1 * W + 0.06, 0, w1], [t1 * W + 0.06, H, w1], [t0 * W + 0.06, H, w0], 0xffffff, b.R(tex), [t0, 0, t1, 0, t1, 1, t0, 1])); }
  b.beam([0, H, 0], [W + 0.06, H, 0.0], 0.025, COL.gold);
  b.pop();
  b.solid(x, z, 0.6, 0.6);
}
function balustrade(b, x0, z0, x1, z1, y) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 0.8)), dx = (x1 - x0) / n, dz = (z1 - z0) / n;
  const ang = Math.atan2(dx, dz);
  for (let i = 0; i <= n; i++) {
    const x = x0 + dx * i, z = z0 + dz * i;
    b.rbox(x, y, z, 0.18, 0.85, 0.18, COL.stone, 0.03);
    b.ball(x, y + 0.92, z, 0.1, COL.stone, 10, 1.2);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.ball(x + Math.cos(a) * 0.08, y + 0.86, z + Math.sin(a) * 0.08, 0.045, 0xb5bab7, 6); }
    if (i < n) {
      b.push(); b.t(x + dx / 2, y, z + dz / 2); b.ry(ang + Math.PI / 2);
      b.rbox(0, 0.7, 0, Math.hypot(dx, dz) - 0.18, 0.1, 0.12, COL.stone, 0.02);
      b.rbox(0, 0.08, 0, Math.hypot(dx, dz) - 0.18, 0.08, 0.12, COL.stone, 0.02);
      b.box(0, 0.16, 0, Math.hypot(dx, dz) - 0.2, 0.54, 0.06, 0xffffff, { a: 'stoneCarve', s: 'stoneCarve' });
      b.pop();
    }
  }
  b.solid((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.2, Math.abs(z1 - z0) + 0.2);
}

// ---------- 主建築：三川殿 ----------
function hall(b) {
  const Y = 0.9; // 台基高
  // 台基
  b.box(0, 0, -1.0, 20, Y, 14, 0xffffff, { a: 'stoneBlock', tile: [1.5, 0.9], t: 'stone' });
  b.floorY(-10, -8, 10, 6, Y + 0.001, 0xffffff, b.R('stone'), 0.9, 0.9);
  b.walkFloor(-10, -8, 10, 6, Y);
  // 前方階梯（三段）
  for (let i = 0; i < 5; i++) { const y = Y - (i + 1) * 0.18, z = 6 + i * 0.32; b.box(0, 0, z + 0.16, 8.4, y + 0.18, 0.32, 0xffffff, { a: 'stoneBlock', tile: [1.2, 0.5], t: 'stone' }); }
  b.walkRamp(-4.2, 6, 4.2, 7.6, Y, 0);
  // 階梯中間的御路（龍紋石雕）
  b.push(); b.t(0, 0.5, 6.85); b.rx(-0.52); b.box(0, 0, 0, 2.0, 0.04, 1.9, 0xffffff, { t: 'stoneCarve', ne: true }); b.pop();
  // 台基欄杆
  balustrade(b, -10, 6, -4.4, 6, Y); balustrade(b, 4.4, 6, 10, 6, Y);
  balustrade(b, -10, 6, -10, -8, Y); balustrade(b, 10, 6, 10, -8, Y);
  // 柱子
  const H = 4.6, top = Y + H;
  const cols = [-8.6, -5.4, -1.9, 1.9, 5.4, 8.6];
  cols.forEach(x => column(b, x, 4.6, Y, H, Math.abs(x) < 2));
  for (const x of [-8.6, 8.6]) for (const z of [0.6, -3.4, -7.0]) column(b, x, z, Y, H, false);
  cols.forEach(x => b.solid(x, 4.6, 0.6, 0.6));
  // 前牆（往內退）
  const zw = 2.6;
  // 中門開著：門框＋兩扇門往內轉
  const dw = 3.2, dh = 3.6;
  b.rbox(0, Y, zw, dw + 0.5, 0.18, 0.6, COL.dstone, 0.03); // 門檻
  for (const s of [-1, 1]) {
    b.rbox(s * (dw / 2 + 0.14), Y, zw, 0.28, dh + 0.3, 0.5, COL.red, 0.03, { a: 'redLacquer' });
    b.push(); b.t(s * dw / 2, Y + 0.18, zw - 0.1); b.ry(s * 1.25); b.t(-s * dw / 4, 0, 0); b.ry(s > 0 ? Math.PI : 0); doorLeaf(b, dw / 2, dh - 0.2, 7); b.pop();
  }
  b.rbox(0, Y + dh + 0.18, zw, dw + 0.6, 0.3, 0.5, COL.red, 0.03, { a: 'redLacquer' });
  // 匾額
  b.push(); b.t(0, Y + dh + 0.9, zw + 0.35); b.rx(-0.12); b.rbox(0, 0, 0, 3.4, 1.15, 0.14, 0xffffff, 0.03, { f: 'plaque' }); b.pop();
  // 側門（關著）
  for (const s of [-1, 1]) {
    const cx = s * 3.65;
    b.rbox(cx, Y, zw, 2.4, 0.15, 0.55, COL.dstone, 0.03);
    for (const k of [-1, 1]) { b.push(); b.t(cx + k * 0.55, Y + 0.15, zw + 0.02); doorLeaf(b, 1.08, 3.1, 5); b.pop(); }
    b.rbox(cx, Y + 3.25, zw, 2.5, 0.25, 0.5, COL.red, 0.03, { a: 'redLacquer' });
    b.box(cx, Y + 3.5, zw, 2.5, 1.0, 0.44, 0xffffff, { f: 'beamB', ne: true });
    b.box(cx, Y + 4.5, zw, 2.5, 0.12, 0.44, COL.gold);
  }
  // 牆面：門與門之間、兩端（石雕＋圓窗）
  const wallSeg = (x0, x1, win) => {
    const cx = (x0 + x1) / 2, w = x1 - x0;
    b.box(cx, Y, zw, w, 1.3, 0.4, 0xffffff, { f: 'stoneCarve', ne: true });
    b.box(cx, Y + 1.3, zw, w, H - 1.3, 0.38, 0xf3e6cf, { tile: [0.6, 0.6] });
    if (win) roundWindow(b, cx, Y + 2.5, zw + 0.21, Math.min(0.7, w * 0.35));
    b.box(cx, Y + H - 0.8, zw + 0.2, w, 0.6, 0.04, 0xffffff, { f: 'beamC', ne: true });
    b.solid(cx, zw, w, 0.4);
  };
  wallSeg(-2.3, -1.9 - 0.02, false); wallSeg(1.92, 2.3, false);
  wallSeg(-8.3, -5.0, true); wallSeg(5.0, 8.3, true);
  b.box(-2.5, Y, zw, 0.4, H, 0.42, COL.red); b.box(2.5, Y, zw, 0.4, H, 0.42, COL.red);
  // 側牆、後牆
  b.box(-8.6, Y, -2.2, 0.4, H, 9.6, 0xf3e6cf, { tile: [0.6, 0.6], solid: true });
  b.box(8.6, Y, -2.2, 0.4, H, 9.6, 0xf3e6cf, { tile: [0.6, 0.6], solid: true });
  b.box(0, Y, -7.0, 17.6, H, 0.4, 0xf3e6cf, { tile: [0.6, 0.6], solid: true });
  for (const s of [-1, 1]) { roundWindow(b, s * 8.82, Y + 2.4, -2.2, 0.7); }
  // 柱上對聯
  for (const s of [-1, 1]) { b.push(); b.t(s * 5.4, Y + 0.8, 4.6 + 0.27); b.box(0, 0, 0, 0.3, 3.2, 0.02, 0xffffff, { f: s < 0 ? 'cplL' : 'cplR', ne: true }); b.pop(); }
  // 前廊天花板
  b.plane([-8.6, top - 0.01, zw], [1, 0, 0], [0, 0, 1], 17.2, 4.6 - zw + 0.3, 0xffffff, b.R('ceiling'), 2.2, 2.2);
  // 大樑（彩繪）
  b.box(0, top, 4.6, 18.2, 0.5, 0.55, 0xffffff, { f: 'beamA', b: 'beamA', tile: [3.0, 0.5] });
  b.box(0, top - 0.75, 4.6, 17.2, 0.3, 0.4, 0xffffff, { f: 'beamB', tile: [3.4, 0.3] });
  for (const x of [-8.6, 8.6]) b.box(x, top, -1.2, 0.55, 0.5, 11.6, 0xffffff, { s: 'beamA', tile: [3, 0.5] });
  b.box(0, top, -7.0, 18.2, 0.5, 0.55, 0xffffff, { f: 'beamC' });
  // 吊筒、垂花
  for (const x of [-3.6, 3.6, -7.0, 7.0]) { b.cyl(x, top - 0.6, 4.6, 0.14, 0.6, COL.red, 12); b.ball(x, top - 0.68, 4.6, 0.17, COL.gold, 12, 1.3); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; b.ball(x + Math.cos(a) * 0.15, top - 0.78, 4.6 + Math.sin(a) * 0.15, 0.05, 0xe63946, 6); } }
  // 斗拱一整排（前、兩側、後）
  for (let x = -8.7; x <= 8.71; x += 0.62) bracketSet(b, x, top + 0.5, 4.6, 0, 3);
  for (let z = 3.8; z >= -6.6; z -= 0.62) { bracketSet(b, -8.6, top + 0.5, z, -Math.PI / 2, 3); bracketSet(b, 8.6, top + 0.5, z, Math.PI / 2, 3); }
  for (let x = -8.4; x <= 8.41; x += 0.75) bracketSet(b, x, top + 0.5, -7.0, Math.PI, 2);
  // 燈籠：前廊一排＋中門兩顆大的
  for (const x of [-7.0, -5.4, -3.6, 3.6, 5.4, 7.0]) lantern(b, x, top - 0.75, 3.9, 0.3, 0.5);
  for (const s of [-1, 1]) lantern(b, s * 1.1, top - 0.4, 3.4, 0.45, 0.75);
  // 屋頂：中央高（三川脊）、兩側低
  const yb = top + 1.3;
  b.box(0, top + 0.5, -1.2, 17.6, 0.8, 11.6, COL.dred);
  roof(b, { x0: -3.9, x1: 3.9, zf: 6.7, zb: -9.1, zr: -1.2, ye: yb + 1.0, yr: yb + 4.0, lift: 0.7, dragons: true, ridgeH: 0.85 });
  b.box(0, yb, -1.2, 7.6, 1.05, 11.2, COL.dred);
  for (const s of [-1, 1]) {
    b.box(s * 3.9, yb, 5.0, 0.3, 1.0, 1.0, COL.gold);
    b.box(0, yb + 0.1, 5.4, 7.4, 0.8, 0.06, 0xffffff, { f: 'beamA', ne: true });
    roof(b, { x0: s > 0 ? 3.6 : -10.3, x1: s > 0 ? 10.3 : -3.6, zf: 6.5, zb: -8.9, zr: -1.2, ye: yb, yr: yb + 2.6, lift: 0.9, phoenix: true, ridgeH: 0.6, tileStep: 0.31 });
  }
  // 廟裡：神龕、供桌、神像（從開著的中門看得到）
  const zi = zw - 0.3;
  b.floorY(-8.2, -6.7, 8.2, zi, Y + 0.002, 0xc9a77a, b.R('stone'), 0.9, 0.9);
  b.plane([-8.2, top - 0.02, -6.7], [1, 0, 0], [0, 0, 1], 16.4, zi + 6.7, 0xffffff, b.R('ceiling'), 2.0, 2.0);
  b.wallZ(-8.2, Y, 8.2, top, -6.75, 0xb3241c, b.R('redLacquer'), 1.0, 1.0);
  b.plane([-8.35, Y, -6.7], [0, 0, 1], [0, 1, 0], zi + 6.7, H, 0xb3241c, b.R('redLacquer'), 1.0, 1.0);
  b.plane([8.35, Y, zi], [0, 0, -1], [0, 1, 0], zi + 6.7, H, 0xb3241c, b.R('redLacquer'), 1.0, 1.0);
  // 神龕
  b.rbox(0, Y, -5.6, 5.0, 0.9, 1.6, 0xffffff, 0.04, { f: 'redCloth', a: 'redLacquer' });
  b.rbox(0, Y + 0.9, -6.1, 3.6, 2.6, 1.0, COL.dred, 0.05);
  for (const s of [-1, 1]) { b.cyl(s * 1.7, Y + 0.9, -5.6, 0.12, 2.8, COL.gold, 12); for (let k = 0; k < 10; k++) b.ball(s * 1.7, Y + 1.1 + k * 0.26, -5.48, 0.06, 0xe63946, 6); }
  b.box(0, Y + 3.6, -5.7, 4.0, 0.5, 0.3, 0xffffff, { f: 'beamA', ne: true });
  for (let k = 0; k < 14; k++) b.ball(-1.8 + k * 0.277, Y + 3.55, -5.5, 0.08, COL.gold, 8);
  // 神像（抽象的坐姿人形，金色袍子）
  b.push(); b.t(0, Y + 0.9, -5.7);
  b.rbox(0, 0.2, 0, 1.2, 0.5, 0.8, 0xffffff, 0.08, { a: 'statueRobe' });
  b.rbox(0, 0.6, -0.1, 0.85, 1.0, 0.55, 0xffffff, 0.1, { a: 'statueRobe' });
  b.ball(0, 1.82, -0.05, 0.27, 0xf0c27a, 14, 1.1);
  b.rbox(0, 1.55, 0.12, 0.38, 0.2, 0.1, 0x222222, 0.04);
  for (let k = 0; k < 9; k++) b.ball(-0.24 + k * 0.06, 2.1 + Math.sin(k / 8 * Math.PI) * 0.12, 0.05, 0.05, k % 2 ? COL.gold2 : 0xe63946, 6); // 冠
  b.cyl(0, 2.05, -0.05, 0.3, 0.1, COL.gold, 14, { r2: 0.24 });
  for (const s of [-1, 1]) b.rbox(s * 0.32, 0.75, 0.25, 0.18, 0.4, 0.25, 0xffffff, 0.06, { a: 'statueRobe' });
  b.rbox(0, 1.0, 0.33, 0.12, 0.45, 0.04, COL.gold, 0.02); // 笏
  b.pop();
  // 供桌
  b.rbox(0, Y, -3.6, 4.2, 0.95, 1.1, 0xffffff, 0.04, { f: 'redCloth', a: 'redLacquer', solid: true });
  for (const x of [-1.6, 1.6]) candle(b, x, Y + 0.95, -3.6, 0.45);
  for (const x of [-0.9, 0.9]) fruitPlate(b, x, Y + 0.95, -3.4);
  b.cyl(0, Y + 0.95, -3.6, 0.26, 0.28, COL.bronze, 16, { r2: 0.32, a: 'bronze' });
  for (let i = 0; i < 12; i++) { const a = R(0, TAU), r = R(0, 0.2); b.beam([Math.cos(a) * r, Y + 1.22, -3.6 + Math.sin(a) * r], [Math.cos(a) * r, Y + 1.5, -3.6 + Math.sin(a) * r], 0.008, 0xc23b22); }
  for (let k = 0; k < 4; k++) b.rbox(-0.3 + k * 0.2, Y + 0.95, -3.25, 0.12, 0.12, 0.12, 0xfff3d0, 0.02, { f: 'paper' });
  // 跪墊
  for (const x of [-1.2, 0, 1.2]) b.rbox(x, Y, -2.3, 0.6, 0.14, 0.45, 0xb3241c, 0.05);
  // 天花垂下的大盤香
  for (const [x, z] of [[-2.5, -2.0], [2.5, -2.0], [0, -0.8], [-4.5, -4], [4.5, -4]]) {
    const pts = []; for (let i = 0; i <= 90; i++) { const t = i / 90, a = t * TAU * 6; pts.push([x + Math.cos(a) * (0.05 + t * 0.4), top - 1.4 + t * 0.9, z + Math.sin(a) * (0.05 + t * 0.4)]); }
    tube(b, pts, 0.02, 0x8a5a2b, 4);
    b.beam([x, top - 0.5, z], [x, top, z], 0.01, 0xcccccc);
    b.rbox(x, top - 1.55, z, 0.12, 0.15, 0.04, 0xfff3d0, 0.01, { f: 'paper' });
  }
  for (const x of [-4, 4]) lantern(b, x, top - 0.1, -4.5, 0.35, 0.6);
}

// ---------- 浮島與廟埕 ----------
function island(b) {
  // 島面：草地＋石板廟埕
  const R0 = 19;
  b.cyl(0, -0.6, 0, R0, 0.6, 0xffffff, 64, { a: 'rock', nt: true, nd: true });
  for (let i = 0; i < 64; i++) { // 草地圓盤（細分給暗角用）
    const a0 = i / 64 * TAU, a1 = (i + 1) / 64 * TAU;
    for (let j = 0; j < 8; j++) { const r0 = R0 * j / 8, r1 = R0 * (j + 1) / 8; b.quadOut([Math.cos(a0) * r0, 0, Math.sin(a0) * r0], [Math.cos(a0) * r1, 0, Math.sin(a0) * r1], [Math.cos(a1) * r1, 0, Math.sin(a1) * r1], [Math.cos(a1) * r0, 0, Math.sin(a1) * r0], [0, -5, 0], 0xffffff, b.R('grass')); }
  }
  b.floorY(-8, 6, 8, 17, 0.02, 0xffffff, b.R('stone'), 0.8, 0.8);
  b.floorY(-1.5, 17, 1.5, 18.6, 0.02, 0xffffff, b.R('stone'), 0.8, 0.8);
  b.walkFloor(-R0, -R0, R0, R0, 0);
  // 島的下半部：一層層往下縮的岩石
  const layers = 9;
  for (let l = 0; l < layers; l++) {
    const t0 = l / layers, t1 = (l + 1) / layers, y0 = -0.6 - t0 * 14, y1 = -0.6 - t1 * 14;
    const r0 = R0 * (1 - Math.pow(t0, 0.8) * 0.97), r1 = R0 * (1 - Math.pow(t1, 0.8) * 0.97);
    const N = 48;
    for (let i = 0; i < N; i++) {
      const a0 = i / N * TAU, a1 = (i + 1) / N * TAU, j0 = 1 + 0.12 * Math.sin(a0 * 5 + l * 1.7) + 0.06 * Math.sin(a0 * 13 + l), j1 = 1 + 0.12 * Math.sin(a1 * 5 + l * 1.7) + 0.06 * Math.sin(a1 * 13 + l);
      const k0 = 1 + 0.12 * Math.sin(a0 * 5 + (l + 1) * 1.7) + 0.06 * Math.sin(a0 * 13 + l + 1), k1 = 1 + 0.12 * Math.sin(a1 * 5 + (l + 1) * 1.7) + 0.06 * Math.sin(a1 * 13 + l + 1);
      b.quadOut([Math.cos(a0) * r0 * j0, y0, Math.sin(a0) * r0 * j0], [Math.cos(a1) * r0 * j1, y0, Math.sin(a1) * r0 * j1], [Math.cos(a1) * r1 * k1, y1, Math.sin(a1) * r1 * k1], [Math.cos(a0) * r1 * k0, y1, Math.sin(a0) * r1 * k0], [0, (y0 + y1) / 2, 0], 0xffffff, b.R('rock'));
    }
  }
  // 島緣：大小石頭、草叢、垂下來的藤
  for (let i = 0; i < 120; i++) { const a = R(0, TAU), r = R0 - R(0, 1.2); blob(b, Math.cos(a) * r, R(-0.6, 0.1), Math.sin(a) * r, R(0.3, 0.9), pick([0x8a7f72, 0x7a7065, 0x968b7c]), 7, 0.3); }
  for (let i = 0; i < 80; i++) { const a = R(0, TAU), r = R0 * R(0.7, 0.98); if (Math.abs(Math.cos(a) * r) < 9 && Math.sin(a) * r > -9) continue; blob(b, Math.cos(a) * r, 0.1, Math.sin(a) * r, R(0.3, 0.6), pick([0x4f9a42, 0x3f8a3a, 0x5aa84a]), 6, 0.3, 0.7); }
  for (let i = 0; i < 70; i++) { const a = R(0, TAU), r = R0 * 0.99, x = Math.cos(a) * r, z = Math.sin(a) * r, L = R(1, 5); tube(b, [[x, -0.4, z], [x * 1.01, -0.4 - L * 0.5, z * 1.01], [x * 0.99, -0.4 - L, z * 0.99]], [0.06, 0.04, 0.015], pick([0x3f8a3a, 0x2f7a32, 0x5a8a3a]), 5); for (let k = 0; k < 4; k++) b.ball(x, -0.4 - L * R(0.2, 0.9), z, 0.08, 0x4f9a42, 5); }
  // 小瀑布用的岩槽
  b.box(-15.5, -0.3, 9.5, 2.2, 0.35, 1.6, 0x7a7065);
}
function plaza(b) {
  const burner = incenseBurner(b, 0, 11.5);
  // 天公爐前的供桌
  b.rbox(0, 0, 13.6, 2.4, 0.85, 0.9, 0xffffff, 0.04, { f: 'redCloth', a: 'redLacquer', solid: true });
  for (const x of [-0.8, 0.8]) fruitPlate(b, x, 0.85, 13.6);
  candle(b, -1.05, 0.85, 13.4, 0.3); candle(b, 1.05, 0.85, 13.4, 0.3);
  for (let k = 0; k < 5; k++) b.rbox(-0.3 + k * 0.15, 0.85, 13.85, 0.1, 0.14 + (k % 3) * 0.03, 0.1, [0xffd166, 0xe63946, 0xffffff][k % 3], 0.02);
  stoneLion(b, -3.0, 7.9, 0.15); stoneLion(b, 3.0, 7.9, -0.15);
  for (const s of [-1, 1]) { stoneLanternTower(b, s * 6.2, 9.0); stoneLanternTower(b, s * 6.2, 14.5); }
  goldFurnace(b, 9.5, 13.0);
  flagpole(b, -9.0, 9.5, 'banner'); flagpole(b, 12.0, 6.5, 'banner2');
  banyan(b, -12.5, 12.0, 1.15); banyan(b, 13.5, 1.0, 0.95);
  // 盆花沿著階梯和廟埕
  for (let x = -4; x <= 4; x += 0.8) if (Math.abs(x) > 1.4) flowerPot(b, x, 8.35);
  for (let z = 9; z <= 16; z += 1.4) { flowerPot(b, -7.7, z); flowerPot(b, 7.7, z); }
  // 地上放過鞭炮的紅紙屑
  for (let i = 0; i < 260; i++) { const x = R(-6, 6), z = R(8.5, 16.5); b.box(x, 0.02, z, R(0.04, 0.09), 0.006, R(0.03, 0.07), pick([0xd62828, 0xe63946, 0xffd166]), { ne: true, nj: true }); }
  // 塑膠椅、香客的機車
  for (let i = 0; i < 6; i++) { const x = -10.5 + i * 0.55, z = 15.8; b.cyl(x, 0, z, 0.17, 0.42, 0xd62828, 10, { r2: 0.15 }); b.cyl(x, 0.42, z, 0.17, 0.03, 0xd62828, 10); }
  for (let i = 0; i < 4; i++) { b.push(); b.t(10.5 + i * 0.9, 0, 16.0); b.ry(-0.3); b.rbox(0, 0.25, 0, 0.42, 0.45, 1.5, [0xe63946, 0xf1faee, 0x457b9d, 0xffb703][i], 0.1); b.rbox(0, 0.72, -0.2, 0.36, 0.1, 0.65, COL.black, 0.04); for (const zz of [-0.55, 0.55]) { b.push(); b.t(0, 0.22, zz); b.rz(Math.PI / 2); b.cyl(0, -0.05, 0, 0.2, 0.1, COL.black, 12); b.pop(); } b.beam([0, 0.75, 0.55], [0, 1.0, 0.6], 0.04, 0x333333); b.box(0, 1.0, 0.6, 0.65, 0.03, 0.03, 0x333333); b.pop(); }
  // 廟埕上空一串串的小燈籠
  const strings = [[[-9.0, 6.8, 9.5], [12.0, 6.8, 6.5]], [[-11.5, 5.6, 12.5], [9.8, 6.4, 5.6]], [[-9.0, 6.4, 9.5], [-9.9, 6.6, 5.6]]];
  for (const [p, q] of strings) {
    const n = 14, sag = 1.1;
    const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t]); }
    tube(b, pts, 0.012, 0x332222, 4);
    for (let i = 1; i < n; i++) { const t = i / n; lantern(b, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t, 0.16, 0.26); }
  }
  return { burner };
}

export function buildTemple(b) {
  seed(77);
  island(b);
  hall(b);
  const info = plaza(b);
  return info;
}
