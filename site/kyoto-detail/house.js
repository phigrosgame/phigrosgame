// house: machiya / modern townhouse builder at two levels of detail
import { THREE, MAT, Sink, regInst, at, frameOf, rnd, rr, pick, chance, clamp, lerp, setSeed } from './core.js';
import { raisedLetters, carvedBoard, lightBox, neon, bracket, chain, SHOPS, mergeGeos } from './signs.js';
import { ramenInterior, wagashiInterior, roomQuad } from './interiors.js';
import { houseWear, houseWearCoarse } from './wear.js';
import { machiyaRooms, modernRooms } from './rooms.js';
let LV2 = false; // set while building the version with an open interior
import { houseClutter, PLACE, doorX } from './clutter.js';
import { eaveArms, kibana, ranma, hikite, toribusuma, oniRelief, drawKamon, drawWaveBand, crackleTexture, plankWall, clayHole } from './detail.js';

// ---------- shared instanced pieces ----------
export function initHouseParts() {
  regInst('pan', panTile(false), MAT.tile);
  regInst('panEave', panTile(true), MAT.tile);
  regInst('bamboo', bambooStick(), MAT.bamboo);
  regInst('plankY', new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: crackleTexture(), bumpMap: crackleTexture(), bumpScale: 2.5, roughness: 0.93 })); // 燒杉 boards
  regInst('rafter', (() => { const g = new THREE.BoxGeometry(0.06, 0.075, 1); return g; })(), MAT.cedar);
}
function panTile(eave) {
  // 桟瓦: S-shaped pan tile, width 0.30 across x, length 0.32 along z (+z = down slope)
  const W = 0.30, L = 0.32, NU = 14, NV = 3;
  const prof = u => u < 0.68 ? -0.026 * Math.sin(Math.PI * u / 0.68) : 0.022 * Math.sin(Math.PI * (u - 0.68) / 0.32);
  const P = [], N = [], U = [], I = [];
  const vert = (x, y, z) => { P.push(x, y, z); U.push(x + 0.5, z + 0.5); return P.length / 3 - 1; };
  // top surface
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const u = i / NU; vert(-W / 2 + u * W, prof(u), -L / 2 + j / NV * L); }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  // front lip (thickness) along the lower edge
  const t = eave ? 0.05 : 0.016; const base = P.length / 3;
  for (let i = 0; i <= NU; i++) { const u = i / NU; const y = prof(u); vert(-W / 2 + u * W, y, L / 2); vert(-W / 2 + u * W, y - t, L / 2 - 0.004); }
  for (let i = 0; i < NU; i++) { const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3; I.push(a, b, c, c, b, d); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  if (eave) { // 万十 bead on the trough part + round disc at the roll
    const bead = new THREE.CylinderGeometry(0.018, 0.018, W * 0.66, 10); bead.rotateZ(Math.PI / 2); bead.translate(-W / 2 + W * 0.33, -0.045, L / 2 + 0.005);
    const disc = new THREE.CylinderGeometry(0.045, 0.045, 0.02, 14); disc.rotateX(Math.PI / 2); disc.translate(-W / 2 + W * 0.84, -0.01, L / 2 + 0.01);
    const parts = [g, bead, disc], dx = -W / 2 + W * 0.84, dz = L / 2 + 0.021;
    const ring = new THREE.TorusGeometry(0.034, 0.0045, 3, 16); ring.translate(dx, -0.01, dz); parts.push(ring);
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; const b = new THREE.SphereGeometry(0.009, 6, 4); b.translate(dx + Math.cos(a) * 0.015, -0.01 + Math.sin(a) * 0.015, dz); parts.push(b); } // 巴
    g = mergeGeos(parts);
  }
  return g;
}
function bambooStick() {
  const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(new THREE.Vector3(0, 0.92 * Math.cos(t * Math.PI / 2) + 0.02, 0.04 + 0.44 * Math.sin(t * Math.PI / 2) * Math.sin(t * Math.PI / 2) ** 0.2)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.011, 6, false);
}

// ---------- style (decided once per plot, deterministic) ----------
const RECENT = [];
export function styleFor(p, idx) {
  setSeed(9000 + idx * 7919);
  const s = {};
  const special = p.kind === 'ramen' || p.kind === 'wagashi';
  s.type = special ? 'machiya2' : p.alley ? pick(['machiya1', 'machiya2low', 'machiya2low', 'nagaya']) : pick(['machiya2', 'machiya2', 'machiya2', 'machiya2', 'machiya2low', 'machiya2tall', 'machiya2tall', 'machiya1', 'modern3', 'modern3']);
  s.h1 = rr(2.7, 3.0); s.h2 = s.type === 'machiya2low' ? rr(1.8, 2.0) : s.type === 'machiya2tall' ? rr(2.5, 2.8) : rr(2.15, 2.4);
  s.shop = special || (!p.alley && chance(0.5)) || (p.bar);
  s.lower = s.type.startsWith('modern') ? pick(['glass', 'shutter']) : pick(['lattice', 'lattice', 'mix', 'plaster', 'koma']);
  s.upper = pick(['mushiko', 'mushiko', 'lattice', 'glass']);
  s.wall = pick(['stucco', 'stucco', 'clay', 'plaster', 'clayOchre', 'plasterGrey']);
  s.wood = pick(['cedar', 'dark', 'darkGrey', 'cedarNew', 'cedarNew', 'hinoki', 'bengara']);
  s.tile = chance(0.3) ? 'tileNew' : 'tile';
  s.setback = !special && !p.alley && chance(0.16) ? rr(0.9, 1.8) : 0;
  s.udatsu = s.type.startsWith('machiya2') && chance(0.25);
  s.tin = chance(0.22); s.ac = chance(0.4); s.monohoshi = s.type.startsWith('machiya2') && chance(0.18); s.antenna = chance(0.45);
  s.facade = pick(['painted', 'stucco', 'concrete', 'painted']);
  s.tileTint = rr(-0.06, 0.06);
  s.lift = (idx % 2) * 0.018; s.seed = 777 + idx * 31;
  { const nb = Math.max(2, Math.round(p.w / 1.75)); s.entrance = p.kind ? Math.floor(nb / 2) : Math.floor(rnd() * nb); } // fixed up front so doors, yards and walkers agree before the house is built
  let sh = pick(SHOPS); for (let k = 0; k < 8 && RECENT.includes(sh[0]); k++) sh = pick(SHOPS); RECENT.push(sh[0]); if (RECENT.length > 8) RECENT.shift(); s.name = sh[0]; s.font = sh[1]; // no two shops nearby with the same name
  s.signs = { board: chance(0.8), hang: chance(0.7), stand: chance(0.6), raised: chance(0.4) };
  if (p.kind === 'ramen') Object.assign(s, { name: '麺処 灯', font: 'serif', lower: 'shopRamen', upper: 'lattice', wood: 'dark', wall: 'clay', signs: { board: true, hang: true, stand: true, raised: false } });
  if (p.kind === 'wagashi') Object.assign(s, { name: '京菓子 小春堂', font: 'serif', lower: 'shopWagashi', upper: 'mushiko', wood: 'cedar', wall: 'stucco', signs: { board: true, hang: false, stand: true, raised: false } });
  if (p.bar) Object.assign(s, { name: pick(['スナック 夢', 'BAR', 'カラオケ', '居酒屋']), type: 'machiya2low', lower: 'barFront', signs: { neon: true } });
  return s;
}

// ---------- helpers ----------
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function slopeTiles(S, F, x0, x1, zTop, yTop, zEdge, yEdge, st, opts = {}) {
  const run = zEdge - zTop, rise = yTop - yEdge, len = Math.hypot(run, rise), a = Math.atan2(rise, run);
  // roof board under the tiles
  S.g('roofslab').box(at(F, (x0 + x1) / 2, (yTop + yEdge) / 2, (zTop + zEdge) / 2, a, 0, 0), x1 - x0, 0.05, len);
  if (opts.noTiles) return a;
  const R = new THREE.Matrix4().makeRotationX(a - 0.055);
  const base = st.tile === 'tileNew' ? 0.62 : 0.75;
  const nCols = Math.floor((x1 - x0 - 0.1) / 0.265);
  const off = (x1 - x0 - nCols * 0.265) / 2;
  for (let c = 0; c < nCols; c++) {
    const x = x0 + off + (c + 0.5) * 0.265;
    for (let s = 0.16, r = 0; s < len - 0.12; s += 0.235, r++) {
      const z = zEdge - s * Math.cos(a), y = yEdge + s * Math.sin(a) + 0.04 + (st.lift || 0);
      const M = at(F, x + rr(-0.004, 0.004), y, z).multiply(R);
      const k = clamp(base + st.tileTint + rr(-0.07, 0.07), 0.3, 1.1); const col = new THREE.Color(k, k * 1.01, k * 1.03);
      S.i(r === 0 && !opts.noEave ? 'panEave' : 'pan', M, col.getHex());
    }
  }
  return a;
}
function rafters(S, F, x0, x1, zWall, yWall, zEdge, yEdge, wood) {
  const run = zEdge - zWall, rise = yWall - yEdge, a = Math.atan2(rise, run), len = Math.hypot(run, rise);
  for (let x = x0 + 0.12; x < x1 - 0.05; x += 0.3) S.g(wood).cbox(at(F, x, (yWall + yEdge) / 2 - 0.09, (zWall + zEdge) / 2, a, 0, 0), 0.055, 0.07, len, 0.008);
  S.g(wood).cbox(at(F, (x0 + x1) / 2, yEdge - 0.08, zEdge - 0.02), x1 - x0, 0.14, 0.05, 0.01); // fascia (広小舞)
  S.g(wood).cbox(at(F, (x0 + x1) / 2, yEdge - 0.13, zEdge - 0.2), x1 - x0, 0.06, 0.18, 0.008); // 茅負
}
function gutter(S, F, x0, x1, y, z, downX, yGround) {
  // half-round copper/steel gutter with hangers and a round downpipe with elbows and clamps
  const g = new THREE.CylinderGeometry(0.06, 0.06, x1 - x0, 12, 1, true, Math.PI / 2, Math.PI); g.rotateZ(Math.PI / 2);
  S.g('metal').add(at(F, (x0 + x1) / 2, y, z), g); g.dispose();
  for (let x = x0 + 0.3; x < x1; x += 0.9) S.g('metal').cbox(at(F, x, y + 0.02, z - 0.02), 0.015, 0.012, 0.16, 0.003);
  // outlet + downpipe
  S.g('metal').cyl(at(F, downX, y - 0.08, z), 0.03, 0.03, 0.16, 10);
  S.g('metal').cyl(at(F, downX, y - 0.28, z - 0.15, -0.9, 0, 0), 0.03, 0.03, 0.42, 10);
  const yb = yGround + 0.15, ytop = y - 0.45; const zP = z - 0.42;
  S.g('metal').cyl(at(F, downX, (yb + ytop) / 2, zP), 0.032, 0.032, ytop - yb, 10);
  for (let yy = yb + 0.4; yy < ytop; yy += 0.9) { S.g('metal').cyl(at(F, downX, yy, zP), 0.04, 0.04, 0.03, 10); S.g('metal').cbox(at(F, downX, yy, zP - 0.05), 0.012, 0.02, 0.08, 0.002); }
  S.g('metal').cyl(at(F, downX, yb - 0.05, zP + 0.06, 0.8, 0, 0), 0.032, 0.032, 0.18, 10);
}
function inuyarai(S, F, x0, x1, base) {
  for (let x = x0 + 0.03; x < x1 - 0.02; x += 0.045) S.i('bamboo', at(F, x, base, 0));
  S.g('dark').cbox(at(F, (x0 + x1) / 2, base + 0.94, 0.05), x1 - x0 - 0.02, 0.035, 0.045, 0.006);
  S.g('blackMetal').cbox(at(F, (x0 + x1) / 2, base + 0.45, 0.28, 0.9, 0, 0), x1 - x0 - 0.04, 0.012, 0.02, 0.003);
}
function noren(S, F, x, y, z, w, h, text, bg, fg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 512); g.fillStyle = fg;
  const chars = [...text.replace(' ', '')]; const fs = Math.min(220, 430 / chars.length); g.font = `${fs}px JDSerif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  chars.forEach((ch, i) => g.fillText(ch, 256 + (i - (chars.length - 1) / 2) * fs * 1.08, 300 + Math.min(0, 200 - fs) * -0.05));
  g.globalAlpha = 0.25; g.fillRect(0, 0, 512, 26); g.globalAlpha = 1;
  let hsh = 0; for (const ch of text) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
  drawKamon(g, 256, 100, 52, hsh % 4, fg); g.globalAlpha = 0.55; drawWaveBand(g, 0, 452, 512, 56, fg); g.globalAlpha = 1;
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: 0.95 });
  const panels = chars.length >= 3 ? 3 : 2; const pw = w / panels; const parts = [];
  for (let k = 0; k < panels; k++) {
    const pg = new THREE.PlaneGeometry(pw - 0.015, h, 10, 12); const pa = pg.attributes.position, ua = pg.attributes.uv;
    for (let i = 0; i < pa.count; i++) { const X = pa.getX(i), Y = pa.getY(i); const t = (h / 2 - Y) / h; pa.setZ(i, Math.sin(X * 22 + k) * 0.01 * (0.3 + t) + t * t * 0.04); ua.setX(i, (k + ua.getX(i)) / panels); }
    pg.computeVertexNormals(); pg.applyMatrix4(at(F, x - w / 2 + pw * (k + 0.5), y - h / 2, z)); parts.push(pg);
  }
  S.obj(new THREE.Mesh(mergeGeos(parts), mat));
  S.g('dark').cyl(at(F, x, y + 0.01, z, 0, 0, Math.PI / 2), 0.017, 0.017, w + 0.25, 8);
  for (const sx of [-1, 1]) S.g('brass').cyl(at(F, x + sx * (w / 2 + 0.1), y + 0.01, z), 0.025, 0.025, 0.04, 8);
}
const lanternMats = {};
function lantern(S, F, x, y, z, text, color = '#b3261e', bg = '#f4e9d2', scale = 1) {
  const key = text + color + bg;
  if (!lanternMats[key]) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 512, 256); g.fillStyle = color; g.font = '150px JDSerif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 128, 132); g.fillText(text, 384, 132);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    lanternMats[key] = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffa040, emissiveMap: t, emissiveIntensity: 0.9, roughness: 0.9, side: THREE.DoubleSide });
  }
  const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector2(0.17 * Math.sin(Math.PI * (0.1 + 0.8 * t)) + 0.03, -0.25 + 0.5 * t)); }
  const lg = new THREE.LatheGeometry(pts, 28); lg.scale(scale, scale, scale);
  const m = new THREE.Mesh(lg, lanternMats[key]); m.applyMatrix4(at(F, x, y, z)); S.obj(m);
  for (let k = 1; k < 16; k += 1.5) { const t = k / 16; const r = (0.17 * Math.sin(Math.PI * (0.1 + 0.8 * t)) + 0.031) * scale; S.g('dark').add(at(F, x, y + (-0.25 + 0.5 * t) * scale, z, Math.PI / 2, 0, 0), new THREE.TorusGeometry(r, 0.0025, 3, 28)); }
  for (const sy of [-1, 1]) S.g('blackLacquer').cyl(at(F, x, y + sy * 0.26 * scale, z), 0.075 * scale, 0.075 * scale, 0.04 * scale, 16);
  S.g('steel').cyl(at(F, x, y + 0.34 * scale, z), 0.004, 0.004, 0.12, 4);
}

// ---------- main builder ----------
export function buildHouse(p, st, level) {
  const S = new Sink(); setSeed(st.seed); LV2 = level === 2;
  const base = Math.min(p.hS, p.hE), top = Math.max(p.hS, p.hE);
  const sb = st.setback;
  const O = p.S.clone().addScaledVector(p.n, -sb); O.y = base;
  const F = frameOf(O, p.d, p.n);
  const w = p.w, deep = p.depth - sb;
  const fl = top - base + 0.26; // floor level in local frame
  const modern = st.type.startsWith('modern');
  const storeys = st.type === 'machiya1' || st.type === 'nagaya' ? 1 : st.type === 'modern3' ? 3 : 2;
  const y1 = fl + st.h1; const yu = y1 + 0.35; const y2 = storeys === 1 ? y1 : modern ? fl + st.h1 + (storeys - 1) * 2.9 : yu + st.h2;
  const wood = st.wood, wall = st.wall;
  const ground = x => lerp(p.hS, p.hE, x / w) - base; // local ground height along the facade

  if (level === 0) { // ---------- coarse: keeps the silhouette, wood, lattice and roof colours ----------
    S.g('stone').box(at(F, w / 2, fl / 2 - 0.15, -deep / 2), w, fl + 0.3, deep);
    S.g('plaster').box(at(F, w / 2, (fl + y2) / 2, -deep / 2 - 0.3), w - 0.04, y2 - fl, deep - 0.6);
    if (modern) {
      if (!LV2) S.g(st.facade).box(at(F, w / 2, (fl + y2) / 2, -0.05), w, y2 - fl, 0.1);
  else { // open interior: leave holes in the ground floor for the shop glass and the door
    const gh = 2.55, gw0 = w - 1.4;
    S.g(st.facade).box(at(F, w / 2, (fl + gh + y2) / 2, -0.05), w, y2 - fl - gh, 0.1);
    const piers = st.lower === 'shutter' ? [[0, w - 1.0], [w - 0.2, w]] : [[0, 0.2], [gw0 + 0.2, w - 1.0], [w - 0.2, w]];
    for (const [a, b] of piers) if (b - a > 0.01) S.g(st.facade).box(at(F, (a + b) / 2, fl + gh / 2, -0.05), b - a, gh, 0.1);
  }
      S.g(st.lower === 'shutter' ? 'tin' : 'glass').box(at(F, w / 2 - 0.3, fl + 1.25, 0.01), w - 1.4, 2.3, 0.02);
      for (let f = 1; f < storeys; f++) { const fy = fl + f * 2.9; S.g('glass').box(at(F, w / 2, fy + 1.15, 0.01), w - 1.2, 1.8, 0.02); S.g('concrete').box(at(F, w / 2, fy - 0.08, 0.45), w - 0.1, 0.16, 1.0); S.g('aluminum').box(at(F, w / 2, fy + 1.0, 0.92), w - 0.1, 0.05, 0.05); S.g('aluminum').box(at(F, w / 2, fy + 0.55, 0.93), w - 0.1, 0.9, 0.005); }
      S.g('concrete').box(at(F, w / 2, y2 + 0.35, -deep / 2), w, 0.7, deep);
      houseWearCoarse(S, F, st, w, fl, y1, y2, true, storeys, ground);
      return S;
    }
    const h1 = st.h1;
    S.g(wood).box(at(F, w / 2, fl + h1 / 2, -0.12), w - 0.02, h1, 0.2);
    S.g('paperDim').box(at(F, w / 2, fl + 0.1 + (h1 - 0.36) / 2, 0.0), w - 0.1, h1 - 0.36, 0.01);
    for (let x = 0.04; x < w; x += 0.1) S.g(wood).box(at(F, x, fl + 0.1 + (h1 - 0.36) / 2, 0.02), 0.025, h1 - 0.36, 0.025);
    const nb = Math.max(2, Math.round(w / 1.75));
    for (let i = 0; i <= nb; i++) S.g(wood).box(at(F, i * w / nb, fl + h1 / 2, 0.06), 0.13, h1, 0.13);
    S.g(wood).box(at(F, w / 2, y1 - 0.12, 0.07), w, 0.24, 0.17);
    S.g('yakisugi').box(at(F, w / 2, fl + 0.25, 0.04), w, 0.5, 0.03);
    if (storeys > 1) {
      slopeTiles(S, F, -0.05, w + 0.05, -0.55, y1 + 0.5, 0.95, y1 + 0.05, st, { noTiles: true });
      S.g(st.tile).box(at(F, w / 2, y1 + 0.02, 0.95), w + 0.1, 0.1, 0.12);
      S.g(wall).box(at(F, w / 2, (yu + y2) / 2, -0.6), w - 0.02, y2 - yu, 0.08);
      for (const x of [0.07, w - 0.07]) S.g(wood).box(at(F, x, (yu + y2) / 2, -0.55), 0.14, y2 - yu, 0.14);
      S.g(wood).box(at(F, w / 2, y2 - 0.08, -0.55), w, 0.16, 0.14);
      const nwin = Math.max(1, Math.round(w / 2.6));
      for (let k = 0; k < nwin; k++) {
        const cx = (k + 0.5) * w / nwin, ww = Math.min(1.7, w / nwin - 0.6), wy = yu + (y2 - yu) * 0.5, wh = (y2 - yu) * 0.45;
        S.g(st.upper === 'mushiko' ? 'void' : st.upper === 'glass' ? 'glass' : 'paperDim').box(at(F, cx, wy, -0.55), ww, wh, 0.01);
        const step = st.upper === 'mushiko' ? 0.13 : st.upper === 'glass' ? 0.45 : 0.08;
        for (let x = -ww / 2; x <= ww / 2 + 0.01; x += step) S.g(st.upper === 'mushiko' ? wall : wood).box(at(F, cx + x, wy, -0.53), st.upper === 'mushiko' ? 0.06 : 0.03, wh, 0.04);
      }
    }
    roofCoarse(S, F, w, y2, deep, st);
    S.g(st.tile).box(at(F, w / 2, y2 - 0.3 + (deep / 2 + 0.75) * 0.45 - 0.2, -deep / 2), w + 0.5, 0.3, 0.3);
    S.g(st.tile).box(at(F, w / 2, y2 - 0.38, 0.75), w + 0.5, 0.08, 0.1);
    houseWearCoarse(S, F, st, w, fl, y1, y2, false, storeys, ground);
    return S;
  }

  // ---------- fine ----------
  // plinth, stepping with the slope
  S.g('stone').cbox(at(F, w / 2, (fl - 0.4) / 2 + 0.02, -0.02), w, fl + 0.36, 0.34, 0.02);
  S.g('curb').cbox(at(F, w / 2, fl - 0.03, 0.08), w, 0.06, 0.18, 0.012);
  const open = p.kind === 'ramen' || p.kind === 'wagashi' || LV2;
  if (open) S.g('plaster').box(at(F, w / 2, (y1 - 0.1 + y2) / 2, -deep / 2 - 0.4), w - 0.04, y2 - y1 + 0.1, deep - 0.8); // only the upper floor is solid
  else S.g('plaster').box(at(F, w / 2, (fl + y2) / 2, -deep / 2 - 0.4), w - 0.04, y2 - fl, deep - 0.8); // body mass
  for (const sx of [0.04, w - 0.04]) S.g(wall).box(at(F, sx, (fl + y2) / 2 + 0.1, -deep / 2), 0.08, y2 - fl + 0.2, deep); // side walls
  if (sb > 0) frontYard(S, F, w, sb, ground, fl, doorX(st, w));
  if (p.openS) sideWall(S, F, st, 0, -1, deep, fl, y1, y2, modern);
  if (p.openE) sideWall(S, F, st, w, 1, deep, fl, y1, y2, modern);

  if (modern) modernFront(S, F, p, st, w, fl, storeys, y2, ground);
  else {
    machiyaLower(S, F, p, st, w, fl, y1, ground);
    if (p.kind === 'ramen') ramenInterior(S, F, p, st, w, fl, y1, deep);
    if (p.kind === 'wagashi') wagashiInterior(S, F, p, st, w, fl, y1, deep);
    if (storeys > 1) {
      // 1F hisashi with tiles, rafters, gutter and downpipe
      const hz0 = -0.55, hy0 = y1 + 0.5, hz1 = 0.95, hy1 = y1 + 0.05;
      slopeTiles(S, F, -0.05, w + 0.05, hz0, hy0, hz1, hy1, st);
      rafters(S, F, -0.05, w + 0.05, hz0, hy0, hz1, hy1, wood);
      eaveArms(S, F, w, Math.max(2, Math.round(w / 1.75)), y1 - 0.24, 0.16, 0.82, wood); // 腕木 + 出桁 under the 1F eave
      gutter(S, F, 0, w, hy1 - 0.12, hz1 + 0.04, chance(0.5) ? 0.25 : w - 0.25, ground(0.25));
      machiyaUpper(S, F, p, st, w, yu, y2);
      if (st.udatsu) udatsu(S, F, st, w, y1, y2);
    }
    roofFine(S, F, w, y2, deep, st, storeys === 1, p.openS ? 0.3 : 0.01, p.openE ? 0.3 : 0.01);
    if (!modern) eaveArms(S, F, w, Math.max(2, Math.round(w / 2.4)), y2 - 0.6, storeys === 1 ? 0.16 : -0.5, 0.78, wood); // arms under the main eave
  }
  additions(S, F, p, st, w, fl, y1, y2, deep, modern, storeys, ground);
  shopSigns(S, F, p, st, w, fl, y1, y2, modern, storeys);
  houseClutter(S, F, p, st, w, ground, fl);
  if (!location.search.includes('nowear')) houseWear(S, F, p, st, w, fl, y1, yu, y2, deep, modern, storeys, ground);
  if (LV2 && p.kind !== 'ramen' && p.kind !== 'wagashi') {
    const nb = Math.max(2, Math.round(w / 1.75)), bay = w / nb, D = deep - 1.2;
    const W = (x, z) => new THREE.Vector3(x, 0, z).applyMatrix4(F);
    const rect = (x0, x1, z0, z1, y) => { const a = W(x0, z0), b = W(x1, z1); return { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), y: base + y }; };
    if (modern) { modernRooms(S, F, p, st, w, fl, deep); S.zones = [rect(w - 1.0, w - 0.2, -0.5, 0.6 + sb, fl), rect(0.25, w - 0.25, -D + 0.3, -0.4, fl)]; }
    else {
      const e = st.entrance, ex0 = e * bay + 0.12, ex1 = (e + 1) * bay - 0.12;
      machiyaRooms(S, F, p, st, w, fl, y1, deep, nb, e);
      S.zones = [rect(ex0, ex1, -0.5, 0.6 + sb, fl), rect(Math.max(0.25, ex0 - 0.05), Math.min(w - 0.25, ex1 + 0.05), -D + 0.8, -0.4, fl)];
      if (st.shop && /焼鳥|おでん|蕎麦|寿司|居酒屋|天ぷら|うどん|スナック|BAR|カラオケ|茶寮|喫茶|珈琲|甘味/.test(st.name)) S.zones.push(rect(0.25, w - 0.25, -D + 0.8, -0.4, fl));
      else S.zones.push(rect(0.25, w - 0.25, -D + 0.3, -0.55, fl + 0.42));
    }
    S.entrance = W(modern ? w - 0.6 : (st.entrance + 0.5) * bay, 0.8);
  }
  return S;
}

// exposed side wall (next to an alley, the canal, the plaza or a corner): boards, timber frame, small window
function sideWall(S, F, st, x0, dir, deep, fl, y1, y2, modern) {
  const xo = x0 + dir * 0.012; const zA = -deep + 0.25, zB = -0.05, L = zB - zA, zc = (zA + zB) / 2;
  if (modern) {
    S.g('painted').box(at(F, x0 + dir * 0.005, (fl + y2) / 2, zc), 0.02, y2 - fl, L);
    for (let y = fl + 2.9; y < y2; y += 2.9) S.g('concrete').cbox(at(F, xo, y, zc), 0.03, 0.12, L, 0.01);
    for (let f = 0; f * 2.9 + 1.0 < y2 - fl; f++) for (const wz of [zA + L * 0.3, zA + L * 0.72]) { const wy = fl + f * 2.9 + 1.5; S.g('glass').box(at(F, xo, wy, wz), 0.01, 1.0, 0.8); frameRect(S, at(F, xo + dir * 0.02, 0, 0, 0, dir * Math.PI / 2, 0), -wz * dir, wy, 0, 0.86, 1.06, 0.04, 'aluminum'); }
    S.g('metal').cyl(at(F, xo + dir * 0.05, (fl + y2) / 2, -0.4), 0.035, 0.035, y2 - fl, 10);
    return;
  }
  const h1 = y1 - fl;
  plankWall(S, F, zA, zB, fl - 0.15, fl + h1 * 0.84 + 0.15, xo, 'z', 0.2);
  for (let z = zA + 0.2; z < zB; z += 0.45) S.g('dark').cbox(at(F, xo + dir * 0.02, fl + h1 * 0.42, z), 0.02, h1 * 0.84 + 0.3, 0.03, 0.004);
  S.g(st.wall).box(at(F, x0 + dir * 0.005, (fl + h1 * 0.85 + y2) / 2, zc), 0.02, y2 - fl - h1 * 0.85, L);
  if (st.wall === 'clay' || rnd() < 0.3) for (let k = 0; k < 1 + Math.floor(rnd() * 2); k++) clayHole(S, F, x0 + dir * 0.016, fl + h1 * 0.85 + rr(0.4, Math.max(0.5, y2 - fl - h1 * 0.85 - 0.5)), rr(zA + 0.6, zB - 0.6), rr(0.25, 0.5), rr(0.2, 0.4), dir); // plaster fallen off, bamboo lattice showing
  const n = Math.max(2, Math.round(L / 1.8));
  for (let k = 0; k <= n; k++) S.g(st.wood).cbox(at(F, xo + dir * 0.025, (fl + y2) / 2, zA + k * L / n), 0.06, y2 - fl, 0.12, 0.01);
  for (const y of [y1 - 0.1, y2 - 0.08]) if (y > fl + 0.5) S.g(st.wood).cbox(at(F, xo + dir * 0.03, y, zc), 0.06, 0.14, L, 0.01);
  S.g(st.wood).cbox(at(F, xo + dir * 0.03, fl + h1 * 0.84 + 0.12, zc), 0.04, 0.05, L, 0.006);
  if (y2 - y1 > 1.2) { // small barred window with a little tiled hood
    const wz = zA + L * rr(0.3, 0.7), wy = (y1 + y2) / 2 + 0.1;
    S.g('void').box(at(F, xo + dir * 0.01, wy, wz), 0.01, 0.55, 0.8);
    for (let k = 0; k < 7; k++) S.g(st.wood).cbox(at(F, xo + dir * 0.04, wy, wz - 0.36 + k * 0.12), 0.025, 0.58, 0.025, 0.004);
    S.g(st.tile).cbox(at(F, xo + dir * 0.18, wy + 0.4, wz, 0, 0, dir * 0.35), 0.38, 0.04, 1.1, 0.008);
    S.g(st.tile).cyl(at(F, xo + dir * 0.34, wy + 0.33, wz, Math.PI / 2, 0, 0), 0.035, 0.035, 1.12, 8);
  }
  S.g('metal').cyl(at(F, xo + dir * 0.06, (fl + y2) / 2, -0.25), 0.032, 0.032, y2 - fl, 10);
}
function roofCoarse(S, F, w, y2, deep, st) {
  const zR = -deep / 2, rise = (deep / 2 + 0.75) * 0.45, yR = y2 + rise - 0.35;
  const a = Math.atan2(rise, deep / 2 + 0.75), len = Math.hypot(rise, deep / 2 + 0.75);
  S.g('roofslab').box(at(F, w / 2, (yR + y2 - 0.35) / 2, zR + (deep / 2 + 0.75) / 2, a, 0, 0), w + 0.5, 0.08, len);
  S.g('roofslab').box(at(F, w / 2, (yR + y2 - 0.35) / 2, zR - (deep / 2 + 0.75) / 2, -a, 0, 0), w + 0.5, 0.08, len);
}
function roofFine(S, F, w, y2, deep, st, low, oS = 0.3, oE = 0.3) { // oS/oE: side overhang (none where a neighbour abuts, so a lower roof never pokes into a taller house)
  const mx = (w + oE - oS) / 2, W2 = w + oS + oE;
  const zR = -deep / 2, run = deep / 2 + 0.85, rise = run * 0.45, yE = y2 - 0.3, yR = yE + rise;
  const zE = zR + run;
  slopeTiles(S, F, -oS, w + oE, zR, yR, zE, yE, st);
  rafters(S, F, -oS, w + oE, zE - 1.2, yE + 1.2 * rise / run, zE, yE, st.wood);
  // back slope: board only (rarely seen up close)
  const a = Math.atan2(rise, run), len = Math.hypot(rise, run);
  S.g('roofslab').box(at(F, mx, (yR + yE) / 2 + 0.03, zR - run / 2, -a, 0, 0), W2, 0.06, len);
  // ridge: shikkui band, noshi-gawara stack, round cap, oni at the ends
  S.g('stucco').cbox(at(F, mx, yR + 0.05, zR), W2, 0.1, 0.36, 0.01);
  for (let k = 0; k < 4; k++) S.g(st.tile).cbox(at(F, mx, yR + 0.13 + k * 0.045, zR), W2, 0.04, 0.3 - k * 0.025, 0.006);
  S.g(st.tile).cyl(at(F, mx, yR + 0.33, zR, 0, 0, Math.PI / 2), 0.09, 0.09, W2 + 0.02, 14);
  for (const sx of [-1, 1]) if ((sx < 0 ? oS : oE) > 0.1) oni(S, at(F, sx < 0 ? -oS - 0.03 : w + oE + 0.03, yR + 0.27, zR, 0, sx < 0 ? -Math.PI / 2 : Math.PI / 2, 0), st.tile);
  // gable ends: plaster triangle + barge boards + edge tiles (袖瓦)
  for (const gx of [0.02, w - 0.02]) {
    const tri = new THREE.Shape(); tri.moveTo(-deep / 2 - 0.2, 0); tri.lineTo(deep / 2 + 0.2, 0); tri.lineTo(0, rise * (deep / 2 + 0.2) / run); tri.closePath();
    const tg = new THREE.ShapeGeometry(tri); const ua = tg.attributes.uv; for (let i = 0; i < ua.count; i++) ua.setXY(i, ua.getX(i), ua.getY(i));
    S.g(st.wall).add(at(F, gx, yE + 0.02, zR, 0, gx < 1 ? -Math.PI / 2 : Math.PI / 2, 0), tg); tg.dispose();
    for (const sz of [-1, 1]) {
      if ((gx < 1 ? oS : oE) < 0.1) continue; // shared wall: no barge board
      const bx = gx < 1 ? -oS - 0.02 : w + oE + 0.02;
      S.g(st.wood).cbox(at(F, bx, (yR + yE) / 2 - 0.08, zR + sz * run / 2, sz * a, 0, 0), 0.05, 0.22, len + 0.1, 0.01);
      for (let s = 0.2; s < len - 0.15; s += 0.235) S.g(st.tile).cyl(at(F, bx + (gx < 1 ? 0.04 : -0.04), yR - s * Math.sin(a) + 0.08, zR + sz * s * Math.cos(a), Math.PI / 2 + sz * -a, 0, 0), 0.05, 0.05, 0.24, 8);
    }
  }
}
function oni(S, M, mat) { // 鬼瓦: rounded shield with horns, mon disc
  const s = new THREE.Shape(); s.moveTo(-0.18, -0.12); s.lineTo(0.18, -0.12); s.quadraticCurveTo(0.24, 0.12, 0.13, 0.26); s.lineTo(0.08, 0.2); s.quadraticCurveTo(0, 0.28, -0.08, 0.2); s.lineTo(-0.13, 0.26); s.quadraticCurveTo(-0.24, 0.12, -0.18, -0.12);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2, curveSegments: 6 });
  S.g(mat).add(at(M, 0, 0, -0.03), g); g.dispose();
  S.g(mat).cyl(at(M, 0, 0.05, 0.05, Math.PI / 2, 0, 0), 0.065, 0.065, 0.04, 16);
  S.g(mat).add(at(M, 0, 0.05, 0.075), new THREE.TorusGeometry(0.05, 0.008, 4, 16));
  oniRelief(S, M, mat); toribusuma(S, at(M, 0, 0.12, 0), mat);
}
function udatsu(S, F, st, w, y1, y2) { // firewall wing between houses at the 2F front, with its own little tiled roof
  for (const sx of [0.08, w - 0.08]) {
    S.g(st.wall).cbox(at(F, sx, (y1 + 0.45 + y2 + 0.2) / 2, 0.0), 0.16, y2 - y1 - 0.25, 1.0, 0.01);
    S.g(st.tile).cbox(at(F, sx, y2 + 0.28, 0.0), 0.34, 0.05, 1.2, 0.01);
    S.g(st.tile).cyl(at(F, sx, y2 + 0.33, 0, Math.PI / 2, 0, 0), 0.05, 0.05, 1.22, 10);
    S.g('dark').cbox(at(F, sx, y1 + 0.5, 0.0), 0.2, 0.08, 1.0, 0.01);
  }
}
function frontYard(S, F, w, sb, ground, fl, dx) {
  S.g('gravel').box(at(F, w / 2, ground(w / 2) + 0.03, sb / 2), w, 0.06, sb);
  // stepping stones from the gate to the door, plus a few loose ones
  for (let z = sb - 0.25; z > 0.25; z -= 0.42) S.g('slab').cbox(at(F, dx + rr(-0.06, 0.06), ground(dx) + 0.07, z, 0, rr(-0.2, 0.2), 0), 0.5, 0.07, 0.34, 0.03);
  for (let x = 0.4; x < w - 0.2; x += 0.62) if (Math.abs(x - dx) > 0.7) S.g('slab').cbox(at(F, x, ground(x) + 0.07, sb * 0.55, 0, rr(-0.1, 0.1), 0), 0.48, 0.07, 0.36, 0.015);
  // low bamboo fence (竹垣) at the street edge, open in front of the door with two gate posts
  const g0 = dx - 0.62, g1 = dx + 0.62;
  const seg = (a, b) => {
    if (b - a < 0.1) return;
    for (let x = a; x <= b + 0.01; x += Math.max(0.3, (b - a) / Math.ceil((b - a) / 0.9))) S.g('cedar').cbox(at(F, Math.min(x, b), ground(x) + 0.45, sb - 0.05), 0.06, 0.9, 0.06, 0.008);
    for (let x = a + 0.03; x < b - 0.02; x += 0.035) S.g('bamboo').cyl(at(F, x, ground(x) + 0.4, sb - 0.02), 0.012, 0.012, 0.75, 6);
    S.g('bamboo').cyl(at(F, (a + b) / 2, ground((a + b) / 2) + 0.8, sb, 0, 0, Math.PI / 2), 0.02, 0.02, b - a, 8);
    for (const y of [0.25, 0.55]) S.g('cedar').cyl(at(F, (a + b) / 2, ground((a + b) / 2) + y, sb + 0.005, 0, 0, Math.PI / 2), 0.012, 0.012, b - a, 6); // tie rails
  };
  seg(0.05, g0); seg(g1, w - 0.05);
  for (const gx of [g0, g1]) if (gx > 0.05 && gx < w - 0.05) { S.g('cedar').cbox(at(F, gx, ground(gx) + 0.6, sb - 0.05), 0.11, 1.2, 0.11, 0.015); S.g('dark').cbox(at(F, gx, ground(gx) + 1.22, sb - 0.05), 0.15, 0.04, 0.15, 0.01); }
}

// ---------- machiya ground floor ----------
function machiyaLower(S, F, p, st, w, fl, y1, ground) {
  const wood = st.wood; const h1 = y1 - fl;
  const nb = Math.max(2, Math.round(w / 1.75)); const bay = w / nb;
  for (let i = 0; i <= nb; i++) S.g(wood).cbox(at(F, i * bay, fl + h1 / 2, 0.06), 0.13, h1, 0.13, 0.012);
  S.g(wood).cbox(at(F, w / 2, y1 - 0.12, 0.07), w, 0.24, 0.17, 0.014);
  if (p.openS) kibana(S, F, 0, y1 - 0.12, 0.07, -1, wood); if (p.openE) kibana(S, F, w, y1 - 0.12, 0.07, 1, wood); // carved beam ends at the corners
  S.g(wood).cbox(at(F, w / 2, fl + 0.05, 0.07), w, 0.1, 0.15, 0.01);
  const entr = st.entrance;
  for (let i = 0; i < nb; i++) {
    const x0 = i * bay + 0.065, x1 = (i + 1) * bay - 0.065, bw = x1 - x0, cx = (x0 + x1) / 2, ph = h1 - 0.36;
    const kind = i === entr ? 'door' : st.lower === 'mix' ? (i % 2 ? 'plaster' : 'lattice') : st.lower === 'koma' ? 'lattice' : st.lower.startsWith('shop') || st.lower === 'barFront' ? (Math.abs(i - entr) === 1 ? 'shopGlass' : 'lattice') : st.lower;
    if (kind === 'door') entrance(S, F, p, st, x0, x1, fl, ph);
    else if (kind === 'lattice') {
      if (!LV2) S.g('paperDim').box(at(F, cx, fl + 0.1 + ph / 2, -0.14), bw, ph, 0.02);
      S.g(wood).cbox(at(F, cx, fl + 0.14, 0.02), bw, 0.07, 0.09, 0.01);
      S.g(wood).cbox(at(F, cx, fl + 0.1 + ph, 0.02), bw, 0.07, 0.09, 0.01);
      const ns = Math.floor(bw / 0.05);
      for (let s = 0; s < ns; s++) {
        const sx = x0 + (s + 0.5) * bw / ns; const short = s % 4 !== 0; const ytop = fl + 0.1 + ph, ybot = fl + 0.17 + (short ? ph * 0.2 : 0);
        S.g(wood).cbox(at(F, sx, (ytop + ybot) / 2, 0.02), 0.022, ytop - ybot, 0.034, 0.008);
      }
      S.g(wood).cbox(at(F, cx, fl + 0.17 + ph * 0.2, 0.02), bw, 0.035, 0.05, 0.006);
      S.g(wood).cbox(at(F, cx, fl + 0.1 + ph * 0.55, 0.0), bw, 0.03, 0.03, 0.004); // hidden rail
      if (st.lower === 'koma') { // 駒寄せ fence
        for (let x = x0 + 0.06; x < x1; x += 0.11) S.g(wood).cbox(at(F, x, fl + 0.45, 0.34), 0.04, 0.9, 0.04, 0.006);
        S.g(wood).cbox(at(F, cx, fl + 0.92, 0.34), bw, 0.06, 0.07, 0.01); S.g(wood).cbox(at(F, cx, fl + 0.06, 0.34), bw, 0.05, 0.07, 0.008);
      }
    } else if (kind === 'shopGlass') {
      if (!p.kind && !LV2) roomQuad(S, at(F, cx, fl + 0.1 + ph / 2, -0.16), bw, ph, 1);
      for (let k = 0; k < 2; k++) {
        const px = x0 + bw * (k + 0.5) / 2, pw = bw / 2 - 0.01;
        S.g('glassClear').box(at(F, px, fl + 0.12 + ph / 2, -0.08 - k * 0.04), pw - 0.06, ph - 0.06, 0.008);
        frameRect(S, F, px, fl + 0.12 + ph / 2, -0.08 - k * 0.04, pw, ph, 0.04, wood);
        S.g(wood).cbox(at(F, px, fl + 0.12 + ph * 0.25, -0.08 - k * 0.04), pw, 0.03, 0.035, 0.005);
      }

    } else { // plaster + yakisugi wainscot + inuyarai
      S.g(st.wall).box(at(F, cx, fl + (h1 - 0.24) / 2, -0.02), bw, h1 - 0.24, 0.04);
      plankWall(S, F, x0, x1, fl + 0.025, fl + 0.975, 0.005);
      for (let x = x0 + 0.08; x < x1; x += 0.18) S.g('dark').cbox(at(F, x, fl + 0.5, 0.025), 0.03, 0.95, 0.012, 0.003); // battens
      inuyarai(S, F, x0, x1, ground((x0 + x1) / 2));
      if (chance(0.55)) { const ww = Math.min(0.95, bw * 0.6), wy = fl + 1.75; roomQuad(S, at(F, cx, wy, 0.0), ww, 0.6, 1); for (let s = 0; s < 9; s++) S.g(wood).cbox(at(F, cx - ww / 2 + (s + 0.5) * ww / 9, wy, 0.04), 0.024, 0.62, 0.03, 0.004); frameRect(S, F, cx, wy, 0.04, ww + 0.08, 0.68, 0.05, wood); }
    }
  }
  // entrance step stone
  const ex = (entr + 0.5) * bay;
  S.g('stone').cbox(at(F, ex, ground(ex) + 0.08, 0.45, 0, rr(-0.04, 0.04), 0), bay * 0.7, 0.16, 0.5, 0.03);
}
function frameRect(S, F, cx, cy, z, w, h, t, mat) {
  S.g(mat).cbox(at(F, cx, cy + h / 2 - t / 2, z), w, t, t, t * 0.15); S.g(mat).cbox(at(F, cx, cy - h / 2 + t / 2, z), w, t, t, t * 0.15);
  S.g(mat).cbox(at(F, cx - w / 2 + t / 2, cy, z), t, h - 2 * t, t, t * 0.15); S.g(mat).cbox(at(F, cx + w / 2 - t / 2, cy, z), t, h - 2 * t, t, t * 0.15);
}
const PLAQ = {};
export function plaqueMat(open) {
  const k = open ? 'o' : 'c'; if (PLAQ[k]) return PLAQ[k];
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = open ? '#f4ecd8' : '#6b4a2e'; g.fillRect(0, 0, 64, 128); g.strokeStyle = open ? '#a3241b' : '#2a1a10'; g.lineWidth = 4; g.strokeRect(3, 3, 58, 122);
  g.fillStyle = open ? '#a3241b' : '#f1e6cf'; g.font = 'bold 30px JDSerif, serif'; g.textAlign = 'center'; (open ? '営業中' : '準備中').split('').forEach((ch, i) => g.fillText(ch, 32, 38 + i * 36));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; PLAQ[k] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }); return PLAQ[k];
}
function entrance(S, F, p, st, x0, x1, fl, ph) {
  const bw = x1 - x0, cx = (x0 + x1) / 2, wood = st.wood;
  const rh = ph > 2.25 ? 0.36 : 0; ph -= rh; // 欄間 band above the door
  if (rh) ranma(S, F, cx, fl + 0.06 + ph + rh / 2, -0.2, bw - 0.02, rh - 0.06, wood, st.seed);
  const openDoor = p.kind === 'ramen' || p.kind === 'wagashi' || LV2;
  if (!openDoor) roomQuad(S, at(F, cx, fl + ph / 2 + 0.06, -0.3), bw, ph, st.shop ? 1 : 2);
  S.g('steel').box(at(F, cx, fl + 0.005, -0.18), bw, 0.012, 0.03); // rail
  const S0 = S;
  for (let k = 0; k < 2; k++) {
    // with an interior behind it, the front panel is a separate object that slides open when someone walks up (see main.js doors)
    const slide = openDoor && k === 1; if (slide) S = new Sink();
    const px = slide ? x0 + bw * 0.75 - 0.02 : openDoor ? x0 + bw * 0.25 : x0 + bw * (k + 0.5) / 2 + (k ? -0.08 : 0), pw = bw / 2 + 0.02, z = -0.2 - k * 0.05;
    frameRect(S, F, px, fl + 0.06 + ph / 2, z, pw, ph, 0.05, wood);
    S.g(wood).box(at(F, px, fl + 0.4, z), pw - 0.1, 0.6, 0.02); // lower board
    S.g(st.shop ? 'glassClear' : 'paperGlow').box(at(F, px, fl + 0.06 + ph * 0.62, z), pw - 0.1, ph * 0.62, 0.006);
    const nl = Math.floor((pw - 0.1) / 0.09);
    for (let s = 1; s < nl; s++) S.g(wood).cbox(at(F, px - (pw - 0.1) / 2 + s * (pw - 0.1) / nl, fl + 0.06 + ph * 0.62, z + 0.012), 0.018, ph * 0.62, 0.02, 0.003);
    for (let s = 1; s < 4; s++) S.g(wood).cbox(at(F, px, fl + 0.06 + ph * 0.31 + s * ph * 0.155, z + 0.012), pw - 0.1, 0.018, 0.02, 0.003);
    S.g(wood).cbox(at(F, px, fl + 0.72, z), pw - 0.1, 0.04, 0.03, 0.005);
    hikite(S, F, px + (k ? -1 : 1) * (pw / 2 - 0.1), fl + 1.0, z + 0.016);
    if (slide) { const g = S.build(); S = S0; const c = new THREE.Vector3(px, fl + 1.0, 0.3).applyMatrix4(F); g.userData.door = { dir: p.d.clone(), open: -(bw * 0.5 - 0.04), at: c, s: 1 }; g.position.copy(p.d).multiplyScalar(g.userData.door.open); S.obj(g); }
  }
  if (st.shop && openDoor) { // opening-hours board hanging by the door: 営業中 / 準備中, switched by main.js with the time of day
    const g = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.015), plaqueMat(true)); g.position.copy(new THREE.Vector3(x1 - 0.2, fl + 1.45, 0.16).applyMatrix4(F)); g.quaternion.setFromRotationMatrix(F);
    g.userData.plaque = true; S.obj(g);
  }
  if (st.shop) {
    const [bg, fg] = p.kind === 'ramen' ? ['#8e1b17', '#f6ecdc'] : p.kind === 'wagashi' ? ['#f2ece0', '#2a3a55'] : pick([['#1c2a3f', '#f1e8d6'], ['#3a1f1a', '#f1e8d6'], ['#e9e1cf', '#1c2a3f'], ['#4e5e3e', '#f1e8d6']]);
    noren(S, F, cx, fl + ph + 0.02, 0.24, bw * 0.95, p.kind === 'ramen' ? 0.75 : 1.0, st.name.split(' ').pop(), bg, fg);
    lantern(S, F, x1 + 0.02, fl + ph - 0.45, 0.42, p.kind === 'ramen' ? '灯' : p.bar ? '酒' : st.name.slice(0, 1), p.kind === 'ramen' ? '#f6ecdc' : '#b3261e', p.kind === 'ramen' ? '#a3241b' : '#f4e9d2');
    S.g('blackMetal').cbox(at(F, x1 + 0.02, fl + ph - 0.05, 0.2), 0.03, 0.03, 0.42, 0.005);
  } else {
    S.g('hinoki').cbox(at(F, x1 + 0.12, fl + 1.55, 0.14), 0.09, 0.26, 0.02, 0.004); // nameplate
    lantern(S, F, x0 - 0.06, fl + ph - 0.2, 0.25, '宿', '#2a1d16', '#f4e9d2', 0.6);
  }
}

// ---------- machiya upper floor ----------
function machiyaUpper(S, F, p, st, w, yu, y2) {
  const wood = st.wood, h2 = y2 - yu, wall = st.wall;
  S.g(wall).box(at(F, w / 2, yu + h2 / 2, -0.6), w, h2, 0.06);
  for (const x of [0.07, w - 0.07]) S.g(wood).cbox(at(F, x, yu + h2 / 2, -0.55), 0.14, h2, 0.14, 0.012);
  S.g(wood).cbox(at(F, w / 2, y2 - 0.08, -0.55), w, 0.16, 0.14, 0.012);
  const nwin = Math.max(1, Math.round(w / 2.6));
  for (let k = 0; k < nwin; k++) {
    const cx = (k + 0.5) * w / nwin;
    if (st.upper === 'mushiko') {
      const ww = Math.min(1.7, w / nwin - 0.6), wh = Math.min(0.8, h2 * 0.42), wy = yu + h2 * 0.5;
      roomQuad(S, at(F, cx, wy, -0.562), ww, wh, 0);
      const nbar = Math.round(ww / 0.13);
      for (let s = 0; s <= nbar; s++) S.g(wall).cbox(at(F, cx - ww / 2 + s * ww / nbar, wy, -0.55), 0.065, wh + 0.02, 0.08, 0.028);
      S.g(wall).cbox(at(F, cx, wy + wh / 2 + 0.04, -0.54), ww + 0.14, 0.07, 0.1, 0.03); S.g(wall).cbox(at(F, cx, wy - wh / 2 - 0.04, -0.54), ww + 0.14, 0.07, 0.1, 0.03);
    } else {
      const ww = w / nwin - 0.5, wh = Math.min(1.3, h2 * 0.62), wy = yu + h2 * 0.52;
      if (st.upper === 'glass') roomQuad(S, at(F, cx, wy, -0.562), ww, wh, k % 2 ? 3 : 0); else S.g('paperDim').box(at(F, cx, wy, -0.562), ww, wh, 0.01);
      const ns = Math.floor(ww / (st.upper === 'glass' ? 0.45 : 0.075));
      for (let s = 0; s <= ns; s++) S.g(wood).cbox(at(F, cx - ww / 2 + s * ww / ns, wy, -0.54), st.upper === 'glass' ? 0.04 : 0.022, wh, 0.03, 0.004);
      frameRect(S, F, cx, wy, -0.54, ww + 0.08, wh + 0.08, 0.05, wood);
      if (st.upper !== 'glass' && rnd() < 0.3) sudare(S, F, cx, wy, ww, wh, -0.5);
      if (st.upper === 'glass') { // wooden balcony rail with balusters
        const by = wy - wh / 2 - 0.1;
        S.g(wood).cbox(at(F, cx, by + 0.42, -0.25), ww + 0.2, 0.05, 0.06, 0.008); S.g(wood).cbox(at(F, cx, by, -0.25), ww + 0.2, 0.04, 0.06, 0.006);
        for (let x = cx - ww / 2 - 0.08; x <= cx + ww / 2 + 0.09; x += 0.08) S.g(wood).cbox(at(F, x, by + 0.21, -0.25), 0.025, 0.42, 0.025, 0.005);
        S.g(wood).cbox(at(F, cx, by - 0.04, -0.4), ww + 0.2, 0.04, 0.35, 0.006);
        if (chance(0.5)) sudare(S, F, cx, wy, ww, wh);
      }
    }
  }
}
function sudare(S, F, cx, wy, ww, wh, z = -0.46) { // 簾: bamboo splints, brocade edging, rolled top, cords and tassels
  const hh = wh * rr(0.4, 0.9); const top = wy + wh / 2 + 0.02; const tape = pick(['cloth4', 'cloth3', 'awnP', 'cloth1']);
  for (let y = top - 0.04; y > top - hh; y -= 0.012) S.g('bamboo').box(at(F, cx, y + rr(-0.001, 0.001), z), ww + 0.06, 0.008, 0.004);
  S.g(tape).box(at(F, cx, top - 0.02, z + 0.004), ww + 0.08, 0.05, 0.004);
  for (const sx of [-1, 1]) S.g(tape).box(at(F, cx + sx * (ww / 2 + 0.035), top - hh / 2, z + 0.004), 0.025, hh, 0.004);
  S.g('bamboo').cyl(at(F, cx, top + 0.02, z, 0, 0, Math.PI / 2), 0.022, 0.022, ww + 0.1, 10); // rolled part
  for (const sx of [-0.3, 0.3]) { S.g('rope').box(at(F, cx + sx * ww, top - hh / 2, z + 0.006), 0.006, hh, 0.006); S.g('brass').cyl(at(F, cx + sx * ww, top + 0.06, z - 0.02), 0.008, 0.008, 0.04, 6); S.g(tape).cyl(at(F, cx + sx * ww, top - hh - 0.06, z + 0.006), 0.012, 0.02, 0.09, 6); }
  S.g('cedar').cbox(at(F, cx, top - hh, z), ww + 0.08, 0.02, 0.015, 0.003);
}

// ---------- modern townhouse ----------
function modernFront(S, F, p, st, w, fl, storeys, y2, ground) {
  const floorH = 2.9;
  if (!LV2) S.g(st.facade).box(at(F, w / 2, (fl + y2) / 2, -0.05), w, y2 - fl, 0.1);
  else { // open interior: leave holes in the ground floor for the shop glass and the door
    const gh = 2.55, gw0 = w - 1.4;
    S.g(st.facade).box(at(F, w / 2, (fl + gh + y2) / 2, -0.05), w, y2 - fl - gh, 0.1);
    const piers = st.lower === 'shutter' ? [[0, w - 1.0], [w - 0.2, w]] : [[0, 0.2], [gw0 + 0.2, w - 1.0], [w - 0.2, w]];
    for (const [a, b] of piers) if (b - a > 0.01) S.g(st.facade).box(at(F, (a + b) / 2, fl + gh / 2, -0.05), b - a, gh, 0.1);
  }
  S.g('concrete').cbox(at(F, w / 2, y2 + 0.35, -0.05), w, 0.7, 0.14, 0.01); // parapet
  S.g('aluminum').box(at(F, w / 2, y2 + 0.71, -0.05), w, 0.03, 0.16);
  // ground floor
  if (st.lower === 'shutter') {
    const sw = Math.min(3.2, w - 1.4);
    const g = new THREE.PlaneGeometry(sw, 2.4, 1, 60); const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getY(i) * Math.PI * 2 / 0.08) * 0.006); g.computeVertexNormals();
    S.g('tin').add(at(F, w / 2 - 0.4, fl + 1.2, 0.04), g); g.dispose();
    S.g('aluminum').cbox(at(F, w / 2 - 0.4, fl + 2.5, 0.08), sw + 0.1, 0.2, 0.2, 0.01);
    for (const sx of [-1, 1]) S.g('aluminum').cbox(at(F, w / 2 - 0.4 + sx * (sw / 2 + 0.03), fl + 1.2, 0.06), 0.06, 2.4, 0.08, 0.005);
    if (!LV2) aluDoor(S, F, w - 0.6, fl, 0.8);
  } else {
    const gw = w - 1.4;
    if (LV2) S.g('glassClear').box(at(F, gw / 2 + 0.2, fl + 1.3, 0.02), gw, 2.2, 0.01); else roomQuad(S, at(F, gw / 2 + 0.2, fl + 1.3, 0.02), gw, 2.2, 1);
    for (let x = 0.2; x <= gw + 0.21; x += gw / 3) S.g('aluminum').cbox(at(F, x, fl + 1.3, 0.04), 0.05, 2.2, 0.06, 0.006);
    S.g('aluminum').cbox(at(F, gw / 2 + 0.2, fl + 2.42, 0.04), gw, 0.06, 0.06, 0.006); S.g('aluminum').cbox(at(F, gw / 2 + 0.2, fl + 0.2, 0.04), gw, 0.06, 0.06, 0.006);
    if (!LV2) aluDoor(S, F, w - 0.6, fl, 0.8);
    // awning
    const ag = new THREE.PlaneGeometry(gw + 0.3, 0.9, 1, 30); const pa = ag.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getY(i) * Math.PI * 2 / 0.09) * 0.008); ag.computeVertexNormals();
    S.g('tin').add(at(F, gw / 2 + 0.2, fl + 2.75, 0.45, -1.15, 0, 0), ag); ag.dispose();
  }
  // upper floors: aluminum windows, balcony slab, railings
  for (let f = 1; f < storeys; f++) {
    const fy = fl + f * floorH;
    S.g('concrete').cbox(at(F, w / 2, fy - 0.08, 0.45), w - 0.1, 0.16, 1.0, 0.01); // balcony slab
    const ww = w - 1.2;
    roomQuad(S, at(F, w / 2, fy + 1.15, 0.006), ww, 1.8, f % 2 ? 3 : 0);
    frameRect(S, F, w / 2, fy + 1.15, 0.025, ww + 0.06, 1.86, 0.05, 'aluminum');
    S.g('aluminum').cbox(at(F, w / 2, fy + 1.15, 0.025), 0.04, 1.8, 0.05, 0.004);
    // railing: posts + many vertical bars
    S.g('aluminum').cbox(at(F, w / 2, fy + 1.0, 0.92), w - 0.1, 0.05, 0.05, 0.008);
    S.g('aluminum').cbox(at(F, w / 2, fy + 0.08, 0.92), w - 0.1, 0.03, 0.04, 0.005);
    for (let x = 0.1; x < w - 0.05; x += 0.11) S.g('aluminum').box(at(F, x, fy + 0.54, 0.92), 0.015, 0.9, 0.015);
    if (chance(0.6)) acUnit(S, at(F, rr(0.7, w - 0.9), fy + 0.0, 0.6));
    if (chance(0.5)) laundry(S, F, w / 2, fy + 1.9, 0.7, w - 1.2);
  }
}
function aluDoor(S, F, x, fl, dw) {
  S.g('glass').box(at(F, x, fl + 1.05, 0.02), dw, 2.0, 0.01); frameRect(S, F, x, fl + 1.05, 0.03, dw + 0.06, 2.06, 0.05, 'aluminum');
  S.g('steel').cbox(at(F, x - dw / 2 + 0.12, fl + 1.0, 0.07), 0.025, 0.35, 0.03, 0.006);
  S.g('white').cbox(at(F, x + dw / 2 + 0.25, fl + 1.2, 0.06), 0.28, 0.36, 0.1, 0.01); // mailbox
}

// ---------- additions: later changes that make each house different ----------
function acUnit(S, M) {
  S.g('white').cbox(at(M, 0, 0.32, 0), 0.8, 0.6, 0.3, 0.02);
  S.g('blackMetal').cyl(at(M, -0.12, 0.32, 0.152, Math.PI / 2, 0, 0), 0.22, 0.22, 0.004, 24);
  for (let r = 0.04; r < 0.22; r += 0.03) S.g('white').add(at(M, -0.12, 0.32, 0.158), new THREE.TorusGeometry(r, 0.0035, 3, 24));
  for (let k = 0; k < 4; k++) S.g('white').box(at(M, -0.12, 0.32, 0.16, 0, 0, k * Math.PI / 4), 0.44, 0.008, 0.008);
  for (let y = 0.1; y < 0.56; y += 0.03) S.g('white').box(at(M, 0.27, y, 0.152), 0.18, 0.006, 0.006);
  for (const sx of [-0.3, 0.3]) S.g('blackMetal').cbox(at(M, sx, 0.0, 0), 0.04, 0.04, 0.34, 0.006);
  S.g('white').tube([new THREE.Vector3(0.3, 0.2, -0.16).applyMatrix4(M), new THREE.Vector3(0.36, 0.15, -0.3).applyMatrix4(M), new THREE.Vector3(0.4, 0.8, -0.32).applyMatrix4(M)], 0.025, 6);
}
function laundry(S, F, cx, y, z, w) {
  S.g('steel').cyl(at(F, cx, y, z, 0, 0, Math.PI / 2), 0.012, 0.012, w, 6);
  const cols = [0xe8e2d4, 0x7a8ba3, 0xc9a7a0, 0x5d6b52, 0xf2f0ea, 0x3d4a66];
  for (let x = cx - w / 2 + 0.2; x < cx + w / 2 - 0.2; x += rr(0.32, 0.5)) {
    const cw = rr(0.25, 0.42), ch = rr(0.35, 0.7);
    const g = new THREE.PlaneGeometry(cw, ch, 3, 4); const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 15) * 0.015);
    g.computeVertexNormals();
    const back = g.clone(); back.scale(-1, 1, -1);
    const ck = 'cloth' + Math.floor(rnd() * 5); S.g(ck).add(at(F, x, y - ch / 2 - 0.02, z), g); S.g(ck).add(at(F, x, y - ch / 2 - 0.02, z - 0.004), back); back.dispose(); g.dispose();
    S.g('plastic').box(at(F, x, y - 0.01, z), 0.02, 0.05, 0.02);
  }
}
function additions(S, F, p, st, w, fl, y1, y2, deep, modern, storeys, ground) {
  if (st.ac && !modern) { // outdoor AC unit on a wall bracket under the eave or on the ground
    if (storeys > 1 && chance(0.5)) acUnit(S, at(F, chance(0.5) ? 0.6 : w - 0.6, y1 + 0.95, -0.2));
    else { let ax = w - 0.55; const dx = doorX(st, w); if (Math.abs(ax - dx) < 1.0) { ax = 0.55; PLACE.acDoor++; } if (Math.abs(ground(ax) + 0.02 - (fl - 0.24)) > 0.05) PLACE.acFloat++; acUnit(S, at(F, ax, ground(ax) + 0.02, 0.4)); }
  }
  if (st.tin && !modern) { // corrugated tin lean-to on the roof edge / balcony shed
    const tw = Math.min(2.6, w * 0.45), x = chance(0.5) ? tw / 2 + 0.2 : w - tw / 2 - 0.2;
    const g = new THREE.PlaneGeometry(tw, 1.8, 40, 1); const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * Math.PI * 2 / 0.076) * 0.009); g.computeVertexNormals();
    S.g(chance(0.5) ? 'rusty' : 'tin').add(at(F, x, y2 + 0.9, -deep / 2 - 0.4, -Math.PI / 2 + 0.12, 0, 0), g); g.dispose();
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.g('cedarNew').cbox(at(F, x + sx * (tw / 2 - 0.05), y2 + 0.5, -deep / 2 - 0.4 + sz * 0.8), 0.07, 0.9, 0.07, 0.008);
  }
  if (st.monohoshi && storeys > 1) { // 物干し台 on the roof
    const mx = rr(1.2, w - 1.2), mz = -deep / 2 + 1.0, my = y2 + 1.25;
    for (const sx of [-0.8, 0.8]) for (const sz of [-0.6, 0.6]) S.g('cedarNew').cbox(at(F, mx + sx, my - 0.4, mz + sz), 0.08, 1.6, 0.08, 0.01);
    S.g('cedarNew').box(at(F, mx, my + 0.35, mz), 1.8, 0.04, 1.4);
    for (let x = -0.85; x <= 0.86; x += 0.1) S.g('cedarNew').box(at(F, mx + x, my + 0.38, mz), 0.08, 0.02, 1.38);
    for (const sz of [-0.68, 0.68]) { S.g('cedarNew').cbox(at(F, mx, my + 1.15, mz + sz), 1.8, 0.05, 0.05, 0.008); for (const sx of [-0.85, 0, 0.85]) S.g('cedarNew').cbox(at(F, mx + sx, my + 0.76, mz + sz), 0.05, 0.8, 0.05, 0.006); }
    S.g('bamboo').cyl(at(F, mx, my + 1.6, mz, 0, 0, Math.PI / 2), 0.02, 0.02, 2.2, 8);
    for (const sx of [-0.9, 0.9]) S.g('cedarNew').cbox(at(F, mx + sx, my + 1.4, mz), 0.05, 0.5, 0.05, 0.006);
    if (chance(0.7)) laundry(S, F, mx, my + 1.58, mz, 1.8);
  }
  if (st.antenna) { // TV antenna mast with yagi elements and guy wires
    const ax = rr(0.8, w - 0.8), az = -deep / 2 - (modern ? 1 : 0.1), ay = modern ? y2 + 0.72 : y2 + (deep / 2 + 0.85) * 0.45 + 0.1;
    S.g('steel').cyl(at(F, ax, ay + 1.3, az), 0.022, 0.022, 2.6, 8);
    const yaw = rr(-0.4, 0.4);
    for (const h of [2.2, 2.55]) {
      S.g('steel').cyl(at(F, ax, ay + h, az, 0, yaw, Math.PI / 2), 0.008, 0.008, 1.4, 5);
      for (let k = -6; k <= 6; k++) S.g('aluminum').cyl(at(F, ax + Math.cos(yaw) * k * 0.1, ay + h, az - Math.sin(yaw) * k * 0.1, Math.PI / 2, yaw, 0), 0.004, 0.004, 0.42 - Math.abs(k) * 0.02, 4);
    }
    for (const [dx, dz] of [[0.9, 0.9], [-0.9, 0.9], [0, -1.2]]) { const a = new THREE.Vector3(ax, ay + 2.0, az).applyMatrix4(F), b = new THREE.Vector3(ax + dx, ay - 0.1, az + dz).applyMatrix4(F); S.g('wire').tube([a, a.clone().lerp(b, 0.5), b], 0.003, 3, false, 3); }
  }
}

// ---------- shop signage (step 5) ----------
function shopSigns(S, F, p, st, w, fl, y1, y2, modern, storeys) {
  const ground = x => lerp(p.hS, p.hE, x / w) - Math.min(p.hS, p.hE);
  if (!st.shop && !st.signs.neon) return;
  const name = st.name, font = st.font;
  if (st.signs.neon) { // bar alley: neon lettering on a dark board above the door
    const txt = name.split(' ').pop(), col = pick([0xff4f8b, 0x56d6ff, 0xffd35a, 0x9dff6a]);
    neon(S, at(F, w / 2, y1 + 0.95, -0.5), name, { size: [...name].length > 3 ? 0.3 : 0.48, color: col, font: 'sans' });
    // projecting neon sign under the eave, readable along the alley
    const nx = w - 0.3; S.g('blackMetal').cbox(at(F, nx, y1 - 0.12, 0.5), 0.04, 0.04, 0.9, 0.006);
    for (const sd of [1, -1]) neon(S, at(F, nx + sd * 0.012, y1 - 0.75, 0.55, 0, sd * Math.PI / 2, 0), txt, { size: [...txt].length > 1 ? 0.2 : 0.3, vertical: true, color: col, font: 'sans' });
    S.g('blackMetal').cbox(at(F, w - 0.35, ground(w - 0.35) + 0.04, 0.32), 0.3, 0.08, 0.22, 0.01);
    lightBox(S, at(F, w - 0.35, ground(w - 0.35) + 0.45, 0.32), name.split(' ').pop(), { vertical: true, w: 0.24, h: 0.68, d: 0.14, bg: '#1a1a1a', fg: '#ffd8e6', font: 'sans', glow: 0.9 });
    return;
  }
  if (modern) {
    if (st.signs.raised || chance(0.6)) raisedLetters(S, at(F, w / 2 - 0.4, fl + 2.95, 0.02), name, { font, size: 0.3, mat: pick(['brass', 'steel', 'white']), pins: true });
    if (st.signs.stand) standSign(S, F, w - 0.1, p, st);
    return;
  }
  if (st.signs.board && storeys > 1) { // carved wooden board on the 2F wall
    const bw = p.kind ? 'hinoki' : pick(['hinoki', 'cedarNew', 'dark']);
    const r = carvedBoard(S, at(F, w / 2, y1 + 0.95, -0.53), name, { font, size: p.kind ? 0.34 : 0.26, wood: bw, ink: bw === 'dark' ? 'gold' : pick(['gold', 'blackLacquer']), frame: 'dark', roof: p.kind === 'wagashi' });
    // two hanging hooks
    for (const sx of [-1, 1]) S.g('blackMetal').cyl(at(F, w / 2 + sx * r.w * 0.35, y1 + 0.95 + r.h / 2 + 0.06, -0.52), 0.006, 0.006, 0.1, 5);
  } else if (storeys === 1) carvedBoard(S, at(F, w / 2, y1 + 0.2, 0.2), name, { font, size: 0.22, wood: 'hinoki', frame: 'dark' });
  if (st.signs.hang && storeys > 1) { // projecting sign from the 2F wall on an iron bracket with chains
    const side = p.kind === 'ramen' ? w - 0.25 : (chance(0.5) ? 0.25 : w - 0.25);
    const BM = at(F, side, y1 + 1.15, -0.52, 0, 0, 0);
    const anchors = bracket(S, BM, 0.95);
    if (p.kind === 'ramen' || chance(0.4)) {
      // vertical light box hanging from the bracket, face perpendicular to the street
      const txt = p.kind === 'ramen' ? 'らーめん' : name.split(' ').pop();
      for (const a of anchors) chain(S, a, 0.12);
      lightBox(S, at(F, side, y1 + 0.32, -0.52 + 0.95 / 2, 0, Math.PI / 2, 0), txt, { vertical: true, w: 0.36, h: 1.25, d: 0.12, bg: p.kind === 'ramen' ? '#f7f1e6' : '#efe6d2', fg: p.kind === 'ramen' ? '#a3241b' : '#221a14' });
    } else {
      for (const a of anchors) chain(S, a, 0.1);
      const txt = name.split(' ').pop();
      for (const sd of [1, -1]) carvedBoard(S, at(F, side + sd * 0.019, y1 + 0.45, -0.52 + 0.95 / 2, 0, sd * Math.PI / 2, 0), txt, { font, size: 0.2, vertical: true, wood: 'cedarNew', frame: sd > 0 ? 'dark' : null });
    }
  }
  if (st.signs.stand) standSign(S, F, p.kind === 'wagashi' ? 0.6 : w - 0.35, p, st);
}
function standSign(S, F, x, p, st) { // 置き看板: vertical light box on a small base standing on the street
  const txt = p.kind === 'ramen' ? '餃子 定食' : p.kind === 'wagashi' ? '抹茶 団子' : st.name.split(' ').pop();
  const yb = lerp(p.hS, p.hE, x / p.w) - Math.min(p.hS, p.hE);
  S.g('blackMetal').cbox(at(F, x, yb + 0.05, 0.75), 0.42, 0.1, 0.32, 0.015);
  lightBox(S, at(F, x, yb + 0.85, 0.75, 0, rr(-0.5, 0.5), 0), txt, { vertical: true, w: 0.34, h: 1.3, d: 0.22, bg: p.kind === 'ramen' ? '#ffd23f' : '#f4efe4', fg: p.kind === 'ramen' ? '#9b1c14' : '#2a2a2a', font: p.kind === 'ramen' ? 'sans' : 'serif' });
}

// where people walk in and out: a point on the street in front of the entrance, the doorway, and a spot inside
export function entranceOf(p, st) {
  const sb = st.setback, O = p.S.clone().addScaledVector(p.n, -sb);
  const nb = Math.max(2, Math.round(p.w / 1.75)), bay = p.w / nb;
  const x = st.type.startsWith('modern') ? p.w - 0.6 : (st.entrance + 0.5) * bay;
  const at = z => O.clone().addScaledVector(p.d, x).addScaledVector(p.n, z);
  return { out: at(sb + 1.8), door: at(0.25), inside: at(-2.4), floor: Math.max(p.hS, p.hE) + 0.26 };
}
