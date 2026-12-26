// carved timber and tile details shared by the machiya (same approach as the 晨光宮 temple: real geometry, no textures)
import { THREE, MAT, at, rr, rnd, pick } from './core.js';

const cache = {};
function once(key, make) { return cache[key] || (cache[key] = make()); }
// profile drawn in (u = outward, v = up), extruded across t; returned geometry has u along +z, v along +y, t along x
function profileGeo(pts, t, bevel = 0.006) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]); else s.lineTo(p[0], p[1]); }
  const g = new THREE.ExtrudeGeometry(s, { depth: t - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -(t - 2 * bevel) / 2); g.rotateY(-Math.PI / 2); return g;
}
// 腕木: cantilever arm under the eave, end carved into a 木鼻-like scroll
function armGeo(L) {
  return once('arm' + L.toFixed(2), () => profileGeo([[0, 0], [L - 0.16, 0], [L - 0.06, 0, L - 0.03, 0.03], [L - 0.05, 0.05, L - 0.012, 0.062], [L, 0.07], [L, 0.1], [L - 0.04, 0.125, L - 0.1, 0.125], [0, 0.125]], 0.085));
}
// 持送り: scrolled bracket between post and arm
function bracketGeo() {
  return once('bracket', () => profileGeo([[0, 0], [0, -0.42], [0.04, -0.42], [0.05, -0.3, 0.12, -0.2], [0.2, -0.12, 0.26, -0.05], [0.3, -0.03, 0.3, 0], [0, 0]], 0.06, 0.004));
}
// 木鼻: projecting beam end with a scroll (象鼻 simplified), u outward from the wall
function kibanaGeo() {
  return once('kibana', () => profileGeo([[0, -0.11], [0.12, -0.11], [0.2, -0.11, 0.24, -0.06], [0.27, -0.02, 0.24, 0.03], [0.2, 0.07, 0.12, 0.08], [0.06, 0.08], [0.06, 0.11], [0, 0.11]], 0.15, 0.008));
}
export function eaveArms(S, F, w, nb, yArm, zWall, zTip, wood) {
  const L = zTip - zWall;
  for (let i = 0; i <= nb; i++) {
    const x = Math.min(w - 0.06, Math.max(0.06, i * w / nb));
    S.g(wood).add(at(F, x, yArm, zWall), armGeo(L).clone());
    S.g(wood).add(at(F, x, yArm, zWall + 0.02), bracketGeo().clone());
    S.g('dark').cyl(at(F, x - 0.045, yArm + 0.065, zTip - 0.05, 0, 0, Math.PI / 2), 0.022, 0.022, 0.012, 10); // incised eye on the scroll
    S.g('dark').cyl(at(F, x + 0.045, yArm + 0.065, zTip - 0.05, 0, 0, Math.PI / 2), 0.022, 0.022, 0.012, 10);
  }
  // 出桁: outrigger beam resting on the arms, with 小舞 strip on top
  S.g(wood).cbox(at(F, w / 2, yArm + 0.18, zTip - 0.1), w + 0.02, 0.11, 0.12, 0.012);
  S.g(wood).cbox(at(F, w / 2, yArm + 0.25, zTip - 0.1), w + 0.02, 0.03, 0.16, 0.004);
}
export function kibana(S, F, x, y, z, dir, wood) { // dir -1 = sticks out past x toward -x
  S.g(wood).add(at(F, x, y, z, 0, dir < 0 ? -Math.PI / 2 : Math.PI / 2, 0), kibanaGeo().clone());
  // carved spiral on both faces
  for (const s of [-1, 1]) S.g('dark').add(at(F, x + dir * 0.17, y - 0.015, z + s * 0.076, 0, 0, 0), new THREE.TorusGeometry(0.035, 0.006, 4, 14, Math.PI * 1.6));
}
// 欄間: openwork transom (wave + cloud cut-outs) in a frame
export function ranma(S, F, cx, y, z, w, h, wood, seed = 0) {
  const fr = 0.035; const s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.closePath();
  const kind = seed % 3;
  if (kind === 0) { // waves: row of arch holes
    const n = Math.max(3, Math.round(w / 0.16)), cw = (w - 2 * fr) / n;
    for (let k = 0; k < n; k++) { const x0 = -w / 2 + fr + k * cw + 0.012, x1 = x0 + cw - 0.024, ym = -h / 2 + fr + 0.01; const p = new THREE.Path(); p.moveTo(x0, ym); p.lineTo(x1, ym); p.quadraticCurveTo(x1, ym + h * 0.55, (x0 + x1) / 2, ym + h * 0.62); p.quadraticCurveTo(x0, ym + h * 0.55, x0, ym); s.holes.push(p); }
  } else if (kind === 1) { // 麻の葉-ish diamonds
    const n = Math.max(3, Math.round(w / 0.14)), cw = (w - 2 * fr) / n;
    for (let k = 0; k < n; k++) { const cxk = -w / 2 + fr + (k + 0.5) * cw, r = Math.min(cw, h - 2 * fr) * 0.42; for (const sgn of [-1, 1]) { const p = new THREE.Path(); p.moveTo(cxk, 0); p.lineTo(cxk + r * 0.45, sgn * r * 0.5); p.lineTo(cxk, sgn * r); p.lineTo(cxk - r * 0.45, sgn * r * 0.5); p.closePath(); s.holes.push(p); } }
  } else { // round 雪見 windows with a cloud line between
    const n = Math.max(2, Math.round(w / 0.3)), cw = (w - 2 * fr) / n;
    for (let k = 0; k < n; k++) { const p = new THREE.Path(); p.absellipse(-w / 2 + fr + (k + 0.5) * cw, 0, cw * 0.36, (h - 2 * fr) * 0.36, 0, Math.PI * 2, true); s.holes.push(p); }
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false, curveSegments: 6 }); S.g(wood).add(at(F, cx, y, z - 0.012), g); g.dispose();
  S.g('paperDim').box(at(F, cx, y, z - 0.03), w - 0.02, h - 0.02, 0.004);
  for (const yy of [y - h / 2 - 0.02, y + h / 2 + 0.02]) S.g(wood).cbox(at(F, cx, yy, z), w + 0.04, 0.04, 0.05, 0.008);
}
// 引手: recessed brass pull on a sliding door
export function hikite(S, F, x, y, z) {
  S.g('brass').cbox(at(F, x, y, z), 0.05, 0.1, 0.012, 0.006);
  S.g('dark').cbox(at(F, x, y, z + 0.004), 0.032, 0.075, 0.008, 0.004);
}
// 鳥衾: upturned round tile riding out past the 鬼瓦
export function toribusuma(S, M, mat) {
  const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector3(0, 0.05 + t * t * 0.22, -0.1 + t * 0.42)); }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.055, 10, false); S.g(mat).add(M, g); g.dispose();
  S.g(mat).cyl(at(M, 0, 0.27, 0.32, Math.PI / 2 - 0.9, 0, 0), 0.06, 0.06, 0.03, 12);
}
// 鬼瓦 relief: cloud scrolls along the shield (adds depth to the existing flat shield)
export function oniRelief(S, M, mat) {
  for (const sx of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(sx * 0.15, -0.08, 0.05), new THREE.Vector3(sx * 0.17, 0.05, 0.05), new THREE.Vector3(sx * 0.11, 0.17, 0.05), new THREE.Vector3(sx * 0.07, 0.13, 0.05)]);
    const g = new THREE.TubeGeometry(c, 12, 0.014, 5, false); S.g(mat).add(M, g); g.dispose();
  }
  S.g(mat).cbox(at(M, 0, -0.1, 0.045), 0.34, 0.03, 0.03, 0.008);
}
// ---------- noren dye: crest (家紋) and a wave border, drawn on the noren canvas ----------
export function drawKamon(g, cx, cy, r, kind, col) {
  g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = r * 0.12;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  const rr2 = r * 0.72;
  if (kind === 0) { // 三つ巴
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; const x = cx + Math.cos(a) * rr2 * 0.38, y = cy + Math.sin(a) * rr2 * 0.38; g.beginPath(); g.arc(x, y, rr2 * 0.34, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(cx, cy, rr2 * 0.78, a + 0.3, a + 1.6); g.lineWidth = r * 0.14; g.stroke(); }
  } else if (kind === 1) { // 丸に井桁
    g.lineWidth = r * 0.14; for (const o of [-0.3, 0.3]) { g.beginPath(); g.moveTo(cx - rr2 * 0.8, cy + o * rr2); g.lineTo(cx + rr2 * 0.8, cy + o * rr2); g.stroke(); g.beginPath(); g.moveTo(cx + o * rr2, cy - rr2 * 0.8); g.lineTo(cx + o * rr2, cy + rr2 * 0.8); g.stroke(); }
  } else if (kind === 2) { // 桔梗: five petals
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 5; g.beginPath(); g.ellipse(cx + Math.cos(a) * rr2 * 0.48, cy + Math.sin(a) * rr2 * 0.48, rr2 * 0.42, rr2 * 0.26, a, 0, Math.PI * 2); g.fill(); }
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(cx, cy, rr2 * 0.16, 0, Math.PI * 2); g.fill(); g.globalCompositeOperation = 'source-over';
  } else { // 菱: four diamonds
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const x = cx + dx * rr2 * 0.42, y = cy + dy * rr2 * 0.42, s = rr2 * 0.36; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.75, y); g.lineTo(x, y + s); g.lineTo(x - s * 0.75, y); g.closePath(); g.fill(); }
  }
  g.restore();
}
export function drawWaveBand(g, x0, y0, wdt, hgt, col) { // 青海波 border
  g.save(); g.strokeStyle = col; g.lineWidth = 3; const r = hgt * 0.55;
  for (let row = 0; row < 2; row++) for (let x = x0 - r + (row ? r : 0); x < x0 + wdt + r; x += r * 2) for (let k = 1; k <= 3; k++) { g.beginPath(); g.arc(x, y0 + hgt - row * r * 0.5, r * k / 3, Math.PI, Math.PI * 2); g.stroke(); }
  g.restore();
}

// ---------- 燒杉: alligator-skin char texture for the board walls (instanced planks, each a little different) ----------
let crackTex = null;
export function crackleTexture() {
  if (crackTex) return crackTex;
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  g.fillStyle = '#1b1816'; g.fillRect(0, 0, N, N);
  // grain streaks along the board (v axis)
  for (let k = 0; k < 220; k++) { const x = Math.random() * N; g.strokeStyle = `rgba(${60 + Math.random() * 40},${52 + Math.random() * 30},${44 + Math.random() * 24},${0.15 + Math.random() * 0.25})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= N; y += 32) g.lineTo(x + Math.sin(y * 0.02 + k) * 4, y); g.stroke(); }
  // char scales: cells elongated along the grain, silver-grey cracks between them
  const pts = []; for (let k = 0; k < 260; k++) pts.push([Math.random() * N, Math.random() * N]);
  const img = g.getImageData(0, 0, N, N), d = img.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let a = 1e9, b = 1e9; for (const [px, py] of pts) { let dx = Math.abs(x - px); dx = Math.min(dx, N - dx); let dy = Math.abs(y - py); dy = Math.min(dy, N - dy); const dd = dx * dx * 2.2 + dy * dy * 0.35; if (dd < a) { b = a; a = dd; } else if (dd < b) b = dd; }
    const e = Math.sqrt(b) - Math.sqrt(a); const i = (y * N + x) * 4;
    if (e < 2.2) { const t = 1 - e / 2.2; d[i] = d[i] * (1 - t) + 120 * t; d[i + 1] = d[i + 1] * (1 - t) + 116 * t; d[i + 2] = d[i + 2] * (1 - t) + 110 * t; } // cracks catch the light
    else { const s = Math.min(1, e / 18) * 0.25; d[i] *= 1 - s; d[i + 1] *= 1 - s; d[i + 2] *= 1 - s; } // domed scale centres a touch darker
  }
  g.putImageData(img, 0, 0);
  crackTex = new THREE.CanvasTexture(c); crackTex.colorSpace = THREE.SRGBColorSpace; crackTex.wrapS = crackTex.wrapT = THREE.RepeatWrapping; crackTex.anisotropy = 4;
  return crackTex;
}
export function plankWall(S, F, x0, x1, y0, y1, z, along = 'x', pw = 0.18) { // vertical boards, each its own shade
  const L = x1 - x0, n = Math.max(1, Math.round(L / pw)), w = L / n;
  for (let k = 0; k < n; k++) {
    const c = x0 + (k + 0.5) * w, t = 0.75 + rnd() * 0.5, M = along === 'x' ? at(F, c, (y0 + y1) / 2, z + rr(-0.003, 0.003)) : at(F, z + rr(-0.003, 0.003), (y0 + y1) / 2, c);
    M.multiply(new THREE.Matrix4().makeScale(along === 'x' ? w - 0.006 : 0.024, y1 - y0, along === 'x' ? 0.024 : w - 0.006));
    const col = new THREE.Color(t, t * rr(0.93, 1.0), t * rr(0.86, 0.98)); S.i('plankY', M, col.getHex());
  }
}
// 土壁の剥がれ: a patch where the plaster fell off and the bamboo lattice (小舞) shows
export function clayHole(S, F, x, y, z, w, h, dir) {
  const X = v => x + dir * v; // dir: which way the wall faces (+1 / -1 along local x)
  S.g('soil').box(at(F, X(-0.004), y, z), 0.008, h, w);
  for (let k = -2; k <= 2; k++) S.g('bamboo').cyl(at(F, X(0.004), y, z + k * w / 6), 0.006, 0.006, h * 0.95, 5);
  for (let k = -2; k <= 2; k++) S.g('bamboo').cyl(at(F, X(0.008), y + k * h / 6, z, Math.PI / 2, 0, 0), 0.006, 0.006, w * 0.95, 5);
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; S.g('clay').cbox(at(F, X(0.006), y + Math.sin(a) * h * 0.5, z + Math.cos(a) * w * 0.5, rr(-0.3, 0.3), 0, rr(-0.3, 0.3)), 0.025, rr(0.05, 0.12), rr(0.06, 0.14), 0.01); } // broken edge
}
// ---------- stone ----------
export function stoneCourses(S, F, x0, x1, y0, y1, z, opts = {}) { // individual stones laid in rough courses (打込接)
  let y = y0; const batter = opts.batter || 0; let row = 0;
  while (y < y1 - 0.05) {
    const hh = Math.min(y1 - y, rr(0.26, 0.46)); let x = x0 + (row % 2 ? -rr(0.1, 0.3) : 0);
    while (x < x1 - 0.02) {
      const ww = Math.min(x1 - x, rr(0.38, 0.95)); if (ww < 0.12) break; const xm = Math.max(x0 + ww / 2, x + ww / 2), lw = Math.min(ww, x1 - x0);
      const k = rr(0.72, 1.05); const col = new THREE.Color(k, k * rr(0.96, 1.0), k * rr(0.9, 0.98));
      const M = at(F, xm, y + hh / 2, z + rr(0, 0.035) - batter * (y - y0), rr(-0.03, 0.03), rr(-0.02, 0.02), rr(-0.025, 0.025)).multiply(new THREE.Matrix4().makeScale(lw - 0.025, hh - 0.025, opts.depth || 0.4));
      S.i('block', M, col.getHex()); x += ww;
    }
    y += hh; row++;
  }
}
export function lanternFine(S, M) { // 春日灯籠: lotus base, round shaft with bands, carved fire box with sun/moon windows, hexagonal roof with curled 蕨手, jewel
  const lathe = (pts, seg = 16) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const put = (g, y = 0) => { S.g('stone').add(at(M, 0, y, 0), g); g.dispose(); };
  put(lathe([[0, 0], [0.34, 0], [0.34, 0.08], [0.3, 0.12], [0.22, 0.16], [0.16, 0.2], [0, 0.2]], 6)); // hex base
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; S.g('stone').add(at(M, Math.cos(a) * 0.19, 0.18, Math.sin(a) * 0.19, 0, -a, 0.5), new THREE.SphereGeometry(0.07, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2)); } // lotus petals
  put(lathe([[0, 0], [0.11, 0], [0.1, 0.5], [0.12, 0.52], [0.12, 0.56], [0.1, 0.58], [0.095, 1.0], [0, 1.0]], 14), 0.2); // shaft with a band
  put(lathe([[0, 0], [0.12, 0], [0.26, 0.08], [0.3, 0.12], [0.28, 0.16], [0, 0.16]], 6), 1.2); // 中台
  // fire box: four posts, deer/sun/moon openings as panels
  const yb = 1.36, hb = 0.32;
  for (const [px, pz] of [[-0.14, -0.14], [0.14, -0.14], [0.14, 0.14], [-0.14, 0.14]]) S.g('stone').cbox(at(M, px, yb + hb / 2, pz), 0.07, hb, 0.07, 0.01);
  for (let f = 0; f < 4; f++) { const R = at(M, 0, yb + hb / 2, 0, 0, f * Math.PI / 2, 0); if (f % 2 === 0) S.g('paperGlow').box(at(R, 0, 0, 0.13), 0.2, 0.22, 0.004); else { const s = new THREE.Shape(); s.moveTo(-0.11, -0.13); s.lineTo(0.11, -0.13); s.lineTo(0.11, 0.13); s.lineTo(-0.11, 0.13); s.closePath(); const h = new THREE.Path(); if (f === 1) h.absarc(0, 0.01, 0.065, 0, Math.PI * 2, true); else { h.absarc(0, 0.01, 0.065, 0, Math.PI * 2, true); } s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); S.g('stone').add(at(R, 0, 0, 0.115), g); g.dispose(); S.g('paperGlow').box(at(R, 0, 0.01, 0.11), 0.14, 0.14, 0.003); } }
  // hexagonal roof with ridges and curled corners
  const yr = yb + hb; put(lathe([[0, 0.2], [0.08, 0.2], [0.42, 0.04], [0.44, 0.0], [0.4, -0.02], [0, -0.02]], 6), yr + 0.02);
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; const R = at(M, 0, yr + 0.02, 0, 0, -a, 0);
    S.g('stone').cbox(at(R, 0.22, 0.12, 0, 0, 0, -0.44), 0.42, 0.03, 0.04, 0.008); // ridge
    const t = new THREE.TorusGeometry(0.035, 0.014, 5, 10, Math.PI * 1.4); S.g('stone').add(at(R, 0.44, 0.04, 0, Math.PI / 2, 0, 0), t); t.dispose(); } // 蕨手
  put(lathe([[0, 0], [0.09, 0], [0.1, 0.04], [0.06, 0.08], [0, 0.08]], 10), yr + 0.22);
  put(lathe([[0, 0], [0.07, 0.02], [0.09, 0.08], [0.07, 0.15], [0.03, 0.2], [0.012, 0.25], [0, 0.26]], 12), yr + 0.3); // 宝珠
}
export function tsukubai(S, M) { // 蹲踞: hollowed round bowl, bamboo spout on a stand, ladle, front and side stones, pebble sea
  const bowl = new THREE.LatheGeometry([[0, 0], [0.34, 0], [0.4, 0.12], [0.4, 0.42], [0.36, 0.46], [0.18, 0.46], [0.16, 0.42], [0.14, 0.3], [0, 0.28]].map(([r, y]) => new THREE.Vector2(r, y)), 18);
  S.g('stone').add(M, bowl); bowl.dispose();
  S.g('water').cyl(at(M, 0, 0.4, 0), 0.16, 0.16, 0.01, 16);
  const sea = new THREE.CylinderGeometry(0.95, 0.95, 0.04, 20); S.g('gravel').add(at(M, 0, -0.02, 0.1), sea); sea.dispose();
  for (const [x, z, s] of [[0, 0.75, 0.45], [-0.62, 0.15, 0.32], [0.6, 0.2, 0.3]]) S.g('stone').add(at(M, x, 0.06, z).multiply(new THREE.Matrix4().makeScale(s * 1.4, s * 0.35, s)), new THREE.SphereGeometry(0.5, 10, 6));
  // 筧: bamboo pipe on two crossed bamboo stakes
  S.g('bamboo').cyl(at(M, 0.55, 0.45, -0.55), 0.025, 0.025, 0.9, 8);
  S.g('bamboo').cyl(at(M, 0.32, 0.78, -0.32, 0, Math.PI / 4, Math.PI / 2 - 0.08), 0.028, 0.028, 0.75, 8);
  S.g('dark').cbox(at(M, 0.55, 0.82, -0.55), 0.07, 0.05, 0.07, 0.01);
  // 柄杓 resting across the bowl
  S.g('hinoki').cyl(at(M, -0.05, 0.5, 0, 0, 0, Math.PI / 2 - 0.05), 0.008, 0.008, 0.7, 6);
  S.g('hinoki').cyl(at(M, 0.27, 0.53, 0), 0.045, 0.04, 0.07, 12);
}
// ---------- temple bracketing (組物) for the 本堂 and 山門: 三斗組 on each column, 丸桁, 蟇股 between columns ----------
function kaerumataGeo() {
  return once('kaeru', () => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.quadraticCurveTo(-0.42, 0.04, -0.3, 0.12); s.quadraticCurveTo(-0.12, 0.2, -0.06, 0.36); s.lineTo(0.06, 0.36); s.quadraticCurveTo(0.12, 0.2, 0.3, 0.12); s.quadraticCurveTo(0.42, 0.04, 0.5, 0); s.lineTo(0.42, 0); s.quadraticCurveTo(0.2, 0.06, 0.06, 0.24); s.lineTo(-0.06, 0.24); s.quadraticCurveTo(-0.2, 0.06, -0.42, 0); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1, curveSegments: 6 }); return g; });
}
export function kumimono(S, M, xs, zFace, yTop, wood, span) { // M: building frame, columns at xs along x, front face at zFace, beam top at yTop
  for (const x of xs) {
    S.g(wood).cbox(at(M, x, yTop + 0.12, zFace + 0.16), 0.32, 0.22, 0.32, 0.03); // 大斗
    S.g(wood).add(at(M, x, yTop + 0.23, zFace + 0.16), (() => { const g = profileGeo([[-0.5, 0], [0.5, 0], [0.5, 0.06], [0.44, 0.14], [-0.44, 0.14], [-0.5, 0.06]], 0.16, 0.008); g.rotateY(Math.PI / 2); return g; })()); // 肘木
    for (const dx of [-0.38, 0, 0.38]) S.g(wood).cbox(at(M, x + dx, yTop + 0.44, zFace + 0.16), 0.2, 0.14, 0.22, 0.02); // 巻斗
    S.g(wood).add(at(M, x, yTop + 0.1, zFace), armGeo(0.75).clone()); // 尾垂木-like arm carrying the purlin out
    S.g('gold').cyl(at(M, x, yTop + 0.18, zFace + 0.74, Math.PI / 2, 0, 0), 0.05, 0.05, 0.02, 12); // metal cap on the arm end
  }
  S.g(wood).cyl(at(M, (xs[0] + xs[xs.length - 1]) / 2, yTop + 0.6, zFace + 0.55, 0, 0, Math.PI / 2), 0.13, 0.13, span, 16); // 丸桁
  for (let i = 1; i < xs.length; i++) { const cx = (xs[i - 1] + xs[i]) / 2; S.g(wood).add(at(M, cx, yTop + 0.02, zFace + 0.02).multiply(new THREE.Matrix4().makeScale(Math.min(1.2, (xs[i] - xs[i - 1]) * 0.5), 1, 1)), kaerumataGeo().clone()); } // 蟇股
}

// ---------- room furnishings: painted papers made once on canvases ----------
function canvasMat(w, h, draw, opts = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial(Object.assign({ map: t, roughness: 0.9, side: THREE.DoubleSide }, opts)); }
export function initRoomPapers() {
  if (MAT.karakami) return;
  MAT.karakami = canvasMat(512, 512, (g, W, H) => { // 唐紙: cream paper with a block-printed cloud-and-wave motif in mica
    g.fillStyle = '#e9e0cc'; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 2000; k++) { g.fillStyle = `rgba(150,130,100,${Math.random() * 0.06})`; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    g.strokeStyle = 'rgba(176,150,96,0.55)'; g.lineWidth = 3;
    for (let y = 32; y < H; y += 64) for (let x = (y / 64 % 2) * 32; x < W + 32; x += 64) { g.beginPath(); g.arc(x, y, 20, Math.PI, 0); g.arc(x + 12, y, 8, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(x - 6, y + 4, 12, 0.2, Math.PI - 0.2); g.stroke(); }
  });
  MAT.shojiP = canvasMat(256, 256, (g, W, H) => { // 障子紙: fibrous white paper with the kumiko grid shadow
    g.fillStyle = '#f3efe4'; g.fillRect(0, 0, W, H);
    for (let k = 0; k < 600; k++) { g.strokeStyle = `rgba(190,180,160,${Math.random() * 0.25})`; g.lineWidth = 0.6; const x = Math.random() * W, y = Math.random() * H, a = Math.random() * 6.28; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); g.stroke(); }
    g.fillStyle = 'rgba(90,70,50,0.75)'; for (let k = 0; k <= 4; k++) { g.fillRect(k * W / 4 - 3, 0, 6, H); } for (let k = 0; k <= 6; k++) g.fillRect(0, k * H / 6 - 3, W, 6);
  }, { emissive: 0x403a30 });
  MAT.kakejiku = canvasMat(256, 768, (g, W, H) => { // hanging scroll: brocade mount, ink mountains, one line of calligraphy
    g.fillStyle = '#5a4a3a'; g.fillRect(0, 0, W, H); g.fillStyle = '#7b5e3a'; g.fillRect(14, 60, W - 28, H - 140);
    g.fillStyle = '#efe6d2'; g.fillRect(30, 110, W - 60, H - 250);
    g.fillStyle = 'rgba(40,40,40,0.75)'; for (let k = 0; k < 3; k++) { g.beginPath(); const y0 = 520 - k * 60; g.moveTo(30, y0 + 40); for (let x = 30; x <= W - 30; x += 8) g.lineTo(x, y0 - Math.abs(Math.sin(x * 0.03 + k)) * (70 - k * 15) - Math.random() * 6); g.lineTo(W - 30, y0 + 40); g.closePath(); g.globalAlpha = 0.35 + k * 0.2; g.fill(); } g.globalAlpha = 1;
    g.fillStyle = '#1b1b1b'; g.font = '44px serif'; g.textAlign = 'center'; ['和', '敬', '清', '寂'].forEach((ch, i) => g.fillText(ch, W / 2 + 40, 170 + i * 52)); g.fillStyle = '#b3261e'; g.fillRect(W / 2 + 28, 390, 22, 22);
  });
  MAT.byobu = canvasMat(1024, 256, (g, W, H) => { // gold-leaf folding screen with pines and a stream
    for (let y = 0; y < H; y += 32) for (let x = 0; x < W; x += 32) { const k = 200 + Math.random() * 30; g.fillStyle = `rgb(${k},${k * 0.78},${k * 0.35})`; g.fillRect(x, y, 32, 32); }
    g.strokeStyle = 'rgba(40,90,140,0.8)'; g.lineWidth = 26; g.beginPath(); g.moveTo(0, 200); g.bezierCurveTo(300, 150, 600, 250, 1024, 190); g.stroke();
    for (const [x, s] of [[180, 1], [620, 0.8], [860, 1.1]]) { g.strokeStyle = '#3a2a1e'; g.lineWidth = 10 * s; g.beginPath(); g.moveTo(x, 230); g.quadraticCurveTo(x + 30, 150, x - 20, 60); g.stroke(); g.fillStyle = 'rgba(40,80,40,0.9)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x - 50 + k * 28, 70 + (k % 2) * 30, 40 * s, 14 * s, 0, 0, Math.PI * 2); g.fill(); } }
  }, { metalness: 0.5, roughness: 0.45 });
}
export function kamidana(S, F, x, y, z, dir) { // 神棚 on a wall bracket: shelf, little shrine, sakaki, shimenawa with paper streamers
  const X = v => x + dir * v;
  S.g('hinoki').cbox(at(F, X(0.2), y, z), 0.4, 0.03, 1.1, 0.004);
  for (const dz of [-0.45, 0.45]) S.g('hinoki').add(at(F, X(0.0), y - 0.03, z + dz, 0, dir > 0 ? 0 : Math.PI, 0), (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.36, 0); s.quadraticCurveTo(0.1, -0.05, 0, -0.28); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); g.rotateY(-Math.PI / 2); return g; })());
  const sh = at(F, X(0.2), y + 0.015, z, 0, dir > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
  S.g('hinoki').cbox(at(sh, 0, 0.09, 0), 0.42, 0.18, 0.2, 0.004); S.g('hinoki').cbox(at(sh, 0, 0.2, 0.02), 0.5, 0.025, 0.3, 0.004);
  for (const s of [-1, 1]) S.g('hinoki').cbox(at(sh, 0, 0.25, 0.02 + s * 0.07, s * 0.55, 0, 0), 0.52, 0.02, 0.16, 0.003); // little gabled roof
  S.g('brass').cyl(at(sh, 0, 0.09, 0.105, Math.PI / 2, 0, 0), 0.035, 0.035, 0.005, 12); // mirror
  for (const s of [-0.32, 0.32]) { S.g('ceramicW').cyl(at(sh, s, 0.05, 0.02), 0.025, 0.02, 0.1, 10); for (let k = 0; k < 6; k++) S.g('leafD').add(at(sh, s + rr(-0.03, 0.03), 0.12 + k * 0.02, 0.02, rr(-1, 1), rr(0, 6), 0), new THREE.CircleGeometry(0.03, 6)); }
  S.g('rope').cyl(at(F, X(0.42), y - 0.05, z, Math.PI / 2, 0, 0), 0.018, 0.018, 1.15, 8); // shimenawa
  for (const dz of [-0.3, 0, 0.3]) for (let k = 0; k < 3; k++) S.g('white').box(at(F, X(0.42), y - 0.1 - k * 0.05, z + dz + (k % 2 ? 0.02 : -0.02)), 0.004, 0.05, 0.05); // 紙垂
}
export function tokonoma(S, F, cx, y, zBack, w, dirZ = 1) { // alcove: raised board, post, scroll, a vase
  const Z = v => zBack + dirZ * v;
  S.g('dark').cbox(at(F, cx, y + 0.06, Z(0.32)), w, 0.12, 0.62, 0.008);
  S.g('cedarNew').cyl(at(F, cx - w / 2, y + 1.0, Z(0.62)), 0.06, 0.06, 2.0, 10); // 床柱
  S.g('cedarNew').cbox(at(F, cx, y + 1.95, Z(0.6)), w, 0.08, 0.06, 0.006); // 落掛
  const g = new THREE.PlaneGeometry(0.42, 1.25); if (dirZ < 0) g.rotateY(Math.PI); S.g('kakejiku').add(at(F, cx, y + 1.0, Z(0.03)), g); g.dispose();
  S.g('dark').cyl(at(F, cx, y + 0.36, Z(0.04), 0, 0, Math.PI / 2), 0.012, 0.012, 0.5, 8);
  const v = new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.08, 0.06], [0.04, 0.2], [0.05, 0.24]].map(([r, h]) => new THREE.Vector2(r, h)), 12); S.g('ceramicG').add(at(F, cx + w * 0.25, y + 0.12, Z(0.3)), v); v.dispose();
  for (let k = 0; k < 3; k++) S.g('stem').cyl(at(F, cx + w * 0.25 + (k - 1) * 0.03, y + 0.5, Z(0.3), 0, 0, (k - 1) * 0.3), 0.004, 0.004, 0.4, 4);
}
export function byobu(S, F, cx, y, z, w, h = 1.4) { // six-fold screen standing in a zig-zag
  const n = 6, pw = w / n; for (let k = 0; k < n; k++) { const a = (k % 2 ? 1 : -1) * 0.35, x = cx - w / 2 + (k + 0.5) * pw * Math.cos(0.35);
    const g = new THREE.PlaneGeometry(pw, h); const ua = g.attributes.uv; for (let i = 0; i < ua.count; i++) ua.setX(i, (k + ua.getX(i)) / n);
    const T = at(F, x, y + h / 2 + 0.03, z, 0, a, 0); S.g('byobu').add(T, g); g.dispose(); S.g('blackLacquer').cbox(at(T, 0, 0, -0.008), pw + 0.02, h + 0.04, 0.015, 0.003); }
}
// ---------- photo wall in the inns: the last photos you took in photo mode, framed ----------
const PH = { list: [], cv: null, tex: null };
function drawPhotoWall() {
  const g = PH.cv.getContext('2d'); g.fillStyle = '#efe6d2'; g.fillRect(0, 0, 1024, 512);
  for (let k = 0; k < 8; k++) { const x = (k % 4) * 256, y = Math.floor(k / 4) * 256; g.fillStyle = '#e4d8bd'; g.fillRect(x + 8, y + 8, 240, 240);
    const src = PH.list[PH.list.length - 1 - k]; if (src && PH.img[k] && PH.img[k].complete) { const im = PH.img[k]; const s = Math.max(240 / im.width, 240 / im.height); g.drawImage(im, x + 128 - im.width * s / 2, y + 128 - im.height * s / 2, im.width * s, im.height * s); }
    else { g.fillStyle = '#a89878'; g.font = '22px serif'; g.textAlign = 'center'; g.fillText(k === 0 ? '還沒有照片' : '', x + 128, y + 120); g.font = '16px serif'; g.fillText(k === 0 ? '用拍照模式拍了就會掛上來' : '', x + 128, y + 150); } }
  if (PH.tex) PH.tex.needsUpdate = true;
}
function loadPhotos() { try { PH.list = JSON.parse(localStorage.getItem('kyoto-photos') || '[]'); } catch (e) { PH.list = []; } PH.img = []; for (let k = 0; k < 8; k++) { const src = PH.list[PH.list.length - 1 - k]; if (!src) continue; const im = new Image(); im.onload = drawPhotoWall; im.src = src; PH.img[k] = im; } }
export function initPhotoWall() { if (MAT.photoWall) return; PH.cv = document.createElement('canvas'); PH.cv.width = 1024; PH.cv.height = 512; loadPhotos(); drawPhotoWall(); PH.tex = new THREE.CanvasTexture(PH.cv); PH.tex.colorSpace = THREE.SRGBColorSpace; MAT.photoWall = new THREE.MeshStandardMaterial({ map: PH.tex, roughness: 0.6 }); }
export function addPhoto(dataURL) { loadPhotos(); PH.list.push(dataURL); while (PH.list.length > 8) PH.list.shift(); try { localStorage.setItem('kyoto-photos', JSON.stringify(PH.list)); } catch (e) { PH.list.shift(); } loadPhotos(); if (PH.cv) drawPhotoWall(); }
export function photoFrames(S, F, x, y, z0, dir, n = 4) { // frames hung along a wall that runs in z (dir: which way the wall faces along x)
  initPhotoWall();
  for (let k = 0; k < n; k++) { const z = z0 - k * 0.62, X = x + dir * 0.03, h = 0.4, w = 0.5;
    const g = new THREE.PlaneGeometry(w, h); const ua = g.attributes.uv; const u0 = (k % 4) / 4, v0 = 1 - (Math.floor(k / 4) + 1) / 2; for (let i = 0; i < ua.count; i++) ua.setXY(i, u0 + (0.03 + ua.getX(i) * 0.94) / 4, v0 + (0.15 + ua.getY(i) * 0.7) / 2);
    g.rotateY(dir > 0 ? Math.PI / 2 : -Math.PI / 2); S.g('photoWall').add(at(F, X + dir * 0.006, y + (k % 2) * 0.06, z), g); g.dispose();
    for (const [dy, dz, hh, ww] of [[h / 2 + 0.02, 0, 0.04, w + 0.08], [-h / 2 - 0.02, 0, 0.04, w + 0.08], [0, w / 2 + 0.02, h, 0.04], [0, -w / 2 - 0.02, h, 0.04]]) S.g('dark').cbox(at(F, X, y + (k % 2) * 0.06 + dy, z + dz), 0.03, hh, ww, 0.005); }
}
